#!/bin/bash
# syntax check: extract the inline scripts of index.html and run node --check on each
cd "$(dirname "$0")"; python3 - <<'PY'
import re, subprocess, sys
s = open('index.html', encoding='utf-8').read(); bad = 0
for i, m in enumerate(re.finditer(r'<script(?![^>]*src)[^>]*>(.*?)</script>', s, re.S)):
    open('/tmp/claude-0/s/495735431475/scratchpad/sk_chk.js', 'w').write(m.group(1))
    r = subprocess.run(['node', '--check', '/tmp/claude-0/s/495735431475/scratchpad/sk_chk.js'], capture_output=True, text=True)
    if r.returncode: bad += 1; print('script', i, r.stderr[:800])
print('SYNTAX OK' if not bad else 'SYNTAX FAIL'); sys.exit(1 if bad else 0)
PY
