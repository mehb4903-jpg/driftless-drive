#!/usr/bin/env bash
# Chaos Coast compat smoke tests (GitHub-only features). Usage:
#   FILE=path/to/index.html tests/compat/run_all.sh [--quick]     # serves a COPY of FILE on 127.0.0.1:$PORT
#   URL=http://host/index.html tests/compat/run_all.sh [--quick]  # tests a page that is already served
# env: THREE_JS (three.js r128 min file; get one: npm pack three@0.128.0 && tar xzf three-0.128.0.tgz -> package/build/three.min.js)
#      PEERJS_JS (peerjs@1.5.4 dist/peerjs.min.js, only for the Chromebook build test; npm pack peerjs@1.5.4)
#      PORT (default 8131), SHOTS (screenshot dir), T (per-test timeout seconds, default 480)
# --quick: page load + TV hole + GPS (desktop) + phone overlaps (about 4-5 minutes on a ~1 FPS sandbox). Needs node with playwright + chromium.
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"; ROOT="$(cd "$HERE/../.." && pwd)"
QUICK=0; [ "${1:-}" = "--quick" ] && QUICK=1
export PORT="${PORT:-8131}"; T="${T:-480}"
export THREE_JS="${THREE_JS:-/tmp/claude-0/-home-user/75e75ac5-9336-513b-8bd2-dfae2633196c/scratchpad/pkgs/three/package/build/three.min.js}"
PEERJS_JS="${PEERJS_JS:-$(dirname "$(dirname "$(dirname "$THREE_JS")")")/../peerjs/package/dist/peerjs.min.js}"
[ -f "$THREE_JS" ] || { echo "THREE_JS not found: $THREE_JS (see header)"; exit 2; }
WORK="$(mktemp -d)"; SRV=""
cleanup() { [ -n "$SRV" ] && kill "$SRV" 2>/dev/null; rm -rf "$WORK"; }; trap cleanup EXIT
if [ -z "${URL:-}" ]; then
  FILE="${FILE:-$ROOT/index.html}"; [ -f "$FILE" ] || { echo "FILE not found: $FILE"; exit 2; }
  export FILE="$(cd "$(dirname "$FILE")" && pwd)/$(basename "$FILE")"
  cp "$FILE" "$WORK/index.html"
  if curl -s -o /dev/null "http://127.0.0.1:$PORT/"; then echo "port $PORT is already in use: set PORT to a free port"; exit 2; fi
  (cd "$WORK" && exec python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1) & SRV=$!
  export URL="http://127.0.0.1:$PORT/index.html"
  for i in $(seq 1 40); do curl -s -o /dev/null "$URL" && break; sleep 0.25; done
fi
echo "compat tests on $URL (quick=$QUICK)"
TESTS=("load.js" "tv.js" "gps.js desktop" "overlap.js")
[ $QUICK = 0 ] && TESTS+=("gps.js phone" "weaponbar.js" "import_refund.js" "account_refund.js" "freeze.js" "casino_import.js" "lowpc.js" "copycat.js" "copycat_touch.js" "wreck_import.js" "ocean.js" "chromebook")
fail=0; summary=""
for t in "${TESTS[@]}"; do
  log="$WORK/$(echo "$t" | tr ' /' '__').log"; start=$(date +%s)
  if [ "$t" = chromebook ]; then
    if [ -z "${FILE:-}" ] || [ ! -f "$PEERJS_JS" ]; then summary+="SKIP chromebook (needs FILE and PEERJS_JS)\n"; continue; fi
    ( python3 "$ROOT/tools/build_chromebook.py" "$FILE" "$WORK/cb0.html" test && python3 "$ROOT/tools/inline_libs.py" "$WORK/cb0.html" "$THREE_JS" "$PEERJS_JS" "$WORK/cb.html" \
      && CBFILE="$WORK/cb.html" timeout "$T" node "$HERE/chromebook.js" ) >"$log" 2>&1
  else
    (cd "$HERE" && timeout "$T" node $t) >"$log" 2>&1
  fi
  rc=$?; secs=$(( $(date +%s) - start ))
  if [ $rc = 0 ] && grep -q '^SKIP' "$log" && ! grep -q '^PASS' "$log"; then line="SKIP $t ($(grep '^SKIP' "$log" | head -1))"
  elif [ $rc = 0 ] && ! grep -q '^FAIL' "$log"; then line="PASS $t (${secs}s)"; else fail=1; line="FAIL $t (${secs}s, rc=$rc)"; fi
  echo "$line"; summary+="$line\n"
  if [ "${line%% *}" = FAIL ]; then det="$(grep -E '^FAIL|exception|Error' "$log" | head -5 | cut -c1-300 | sed 's/^/     /')"; echo "$det"; summary+="$det\n"; fi
done
echo; echo "== summary"; echo -e "$summary" | grep -v '^$'
exit $fail
