# GitHub-only features: the contract for the artifact session

You maintain the **source-of-truth artifact** of Chaos Coast. The GitHub copy (`mehb4903-jpg/driftless-drive`, branch `main`,
one big `index.html`) is rebuilt from every artifact version by a **three-way merge**:

```
git merge-file -p  index.html(ours = GitHub)  <previous artifact>(base)  <new artifact>(theirs)
```

(raw artifact files are the page body saved by the Artifact tool; the one-line `<!doctype html><html><head>...<body>` wrapper and
the trailing `</body></html>` are ignored). Everything below lives only on the GitHub side. A change of yours that touches the
**same or adjacent lines** as GitHub-only code becomes a conflict hunk that someone must resolve by hand, and a careless resolution
silently drops a feature on GitHub, the Android app and the Chromebook file. So: keep your edits off these lines, or put your
change on its own new line next to them.

## Checklist before you publish

1. Run the preflight on your draft (needs `git`, `python3`, `node`):
   ```
   git clone -q https://github.com/mehb4903-jpg/driftless-drive /tmp/dd && cd /tmp/dd
   python3 tools/preflight.py /path/to/draft.html /path/to/previous_published_version.html
   ```
   The base is the artifact version **main last merged** (`tools/last_merged_base.txt` names it, with a label and the sha256 of
   its body; usually your previous publish). `RESULT: OK` + exit 0 = no collision found. Any `HARD:` line (every conflict hunk
   is HARD) = fix your draft (usually: undo an edit of a line GitHub also changed) or agree it with the GitHub side and rerun
   with `--allow-conflicts`. Details: `tools/preflight_README.md`.
2. Did you **edit a hotspot line** (section "Merge hotspots")? Prefer adding a new line beside it.
3. Did you add a **localStorage key**? Classify it (section "Save keys") in your release notes.
4. Did you use a **new room method / capability call**? It must be in "Room API the shim implements", or ask first.
5. New **presence fields**? Total top-level keys must stay <= 64 (GitHub already adds its own, see below) and the JSON < 4 KiB.
6. New **fixed overlay / panel**? Check the z-index map and the phone layout (568x320 is the smallest supported landscape).
7. Do **not** rename: `window.__drive`, `NET`, `NET.room`, `NET.now`, `CAS`, `TVP`, `GPS`, `toggleTravel`, `toggleMap`,
   `toggleFoot`, `atkHit`, `ATK`, `prCap`, `renderer`, the DOM ids listed below, or the `dd-*` keys.

## How GitHub tags its code

Most GitHub-only lines carry a `GitHub-only` comment (`grep -n "GitHub-only" index.html`). The preflight checks that every such
line, and every pattern in `tools/github_only_markers.json`, survives the merge. Lines without the tag are listed below.

## The features, what they hang on, and what you must not touch

### 1. Multiplayer: PeerJS shim instead of the artifact `room` capability
- GitHub has no `claude.use('room')`. A PeerJS mesh (`mesh(code, Peer, opts)`, `join(code, opts)`, `joinNamed(name, Peer, opts)`,
  `probe(codes)`, `SERVERS`) builds an object with the same surface, and the game code sees it only as `NET.room`.
- **Room API the shim implements** (the frozen `api` object in `mesh()`): `code, id, invite(), presence(patch), peers(),
  onPeers(cb, onDead), onConnection(cb, onDead), connected(), clockOffset(), clockCalibrated(), clock(), emit(topic, data),
  on(topic, cb), close(), leave(), join(name), debug()`; named rooms add `name` and have no `join`.
  `peers()` entries look like `{ peer, by, isMe, sameTab, kind: 'viewer', guest: false, presence, updatedAt }`.
  Your code currently uses `NET.room.presence/peers/clock/join`, `room.onPeers/onConnection/invite/code`, and on the casino room
  (`CAS.rm`) `presence/peers/leave`. **Any other method = ask GitHub to add it to the shim first** (preflight: HARD).
- Shared clock: `NET.now: () => NET.room && NET.room.clock ? ...` (line `const NET = { ... now: ...`). Keep using `NET.now()`
  for anything all players must agree on (casino, heists, carrier position `NET.clk()`); never `Date.now()` for shared timing.
- Second room: `NET.room.join('driftless-casino')` in `casRoom(now)` -> GitHub `joinNamed`. Room names must match
  `/^[a-z0-9]+(?:-[a-z0-9]+)+$/` (letters/digits with at least one hyphen, <= 40 chars). It REJECTS with `{code:'server'}` when
  offline; the casino must fall back to solo (`casSolo()`), never hang.
- Servers menu: room code default `'srv1'` (`if (!code) { code = 'srv1'; ...`), six public rooms `srv1..srv6`. Do not change the
  `#room=` hash handling block around it.
- GitHub has no `window.claude` at all. Your two capability lines are replaced there:
  `let db = null, user = null; try { if (window.claude && window.claude.use) { db = await window.claude.use('db'); user = ... } }`
  (leaderboard; GitHub removed it and keeps scores via `LB`/`bl:` presence and the accounts code) and
  `let room = null; try { room = window.claude && window.claude.use ? await window.claude.use('room') : null; }` (-> the PeerJS
  shim through the Servers menu). Do not edit these two lines; a new `claude.use(...)` capability, or new code that relies on
  `db`/`user` being non-null, needs GitHub work first (preflight flags a newly used capability name only).

### 2. Accounts (Firebase), native-app sign-in, Import / Copy save
- Firebase compat SDK from `https://www.gstatic.com/firebasejs/10.12.2/...`, config `driftless-drive-server-calls`; the Android app
  (Capacitor, `NATIVE`) signs in through `https://mehb4903-jpg.github.io/driftless-drive/native-auth.html` and a deep link.
  All of this is in the script blocks at the end of the file (after `window.__drive = {...}`): do not move or reorder the last
  `<script>` blocks, add your scripts above them.
- `keepPaid(M, A, B)` (twice: accounts sync and Import): the `dd-xam` refund flags `pr`, `cr` are OR-ed, a paid refund can never
  be paid twice by importing or syncing an older save.
- The **save KEYS whitelists** (twice, identical shape):
  `const SETS = [...], STATE = [...], NUM = ..., KEYS = [...SETS, ...STATE, 'dd-unlock', ...NUM, 'dd-car', 'dd-name', 'dd-lap', 'dd-laps', 'dd-qs'];`

### 3. Save keys (every `dd-*` key MUST be in exactly one class)
| class | keys | merge rule |
|---|---|---|
| synced SETS | dd-poi dd-guns dd-ward dd-attown dd-homes | union |
| synced STATE | dd-fit dd-att dd-upg dd-dec dd-inv dd-furn dd-sat dd-mine dd-atk dd-xam dd-xunlock | newer wins (+ keepPaid for dd-xam) |
| synced NUM | dd-cash dd-armour dd-rockets dd-xheists | max on first sign-in and on Import 'add', else newer wins; capped (cash 1e9) |
| synced other | dd-unlock dd-car dd-name dd-lap dd-laps dd-qs | newer wins |
| device-local | dd-casino (casino escrow + paid list), dd-casbet, dd-noads, dd-wreck (V114 daily wreck chests, money-like), dd-wheel (V115 prize-wheel escrow), dd-vault (V118 home vault state), dd-bank (V121 loan), dd-pawn (V121 pawn receipts), dd-photos, dd-volc (V133 volcano gold rush; money-like), dd-mech (V132 Starhull Crawler; money-like), dd-gal (V131 galleon and relic; money-like), dd-gp (V130 Grand Prix; money-like), dd-stocks (V129 stock market; money-like) and dd-stockn, dd-mallu and dd-mallr (V128 mall units, raid ledger; money-like), dd-biz, dd-truck, dd-bizc, dd-ftill, dd-bizg (V127 businesses and food truck; ownership not synced until a per-site newest-ts merge exists; dd-ftlock/dd-ftab/dd-ftruck are device-only), dd-ufo and dd-news (V126 UFO artifacts, photo jobs; money-like), dd-haul (V125 fishing and salvage haul, money-like), dd-race (V124 race fees and bets, money-like), dd-jobs (V123 job ranks, money-like), dd-mall2 (V121 mall cosmetics; not synced yet) | never exported, never imported, never synced |
| device-only | dd-gfx (graphics level), dd-acct*, dd-auth-nonce, dd-mesh-<code> | never leaves the device |

`dd-cash` max-merging is a deliberate, capped legacy exception; do not add new keys to NUM. Rules: a new key you add is **not** synced or exported on GitHub until it is classified, so say which class it is. Anything that
holds or can turn into money (escrows, pending payouts, bets, refund flags) must **never** be max-merged or imported: put it in
device-local, or make it a paid-once flag merged with OR. The casino escrow `dd-casino` must stay device-local: importing an old
save with an open hand would pay it twice (tested by `tests/compat/casino_import.js`). Same for `dd-wreck` (the V114 daily
wreck chests): an imported/synced copy could re-open a chest already paid today (tested by `tests/compat/wreck_import.js`).

### 4. GPS waypoint (map crosshair + floating Set waypoint)
- `gpsCentre()` (world point under the crosshair, through zoom and pan), `gpsFrame(dt)` (called from the frame loop: line
  `  gpsFrame(dt);`), the `GPS` object (`__gps.GPS`), DOM `#gpsBar`, `#gpsSet`, `#gpsClear`, `#gpsCross`, `.mapclip`, `#mapCanvas`,
  `#mapX`. Map taps and drags never set a route; only Set waypoint / Enter does.
- `gpsGraph()` skips every grid street piece that `trShut(axis, line, idx, d)` closes (V112: the two east-west pieces inside the
  mall blocks [12,6..8]), so routes go round the mall and a waypoint on/under it snaps to the nearest open road. If the artifact
  shuts more streets, extend `trShut`, not the GPS. Test: `tests/compat/gps.js` (route across the mall).
- Keep the map markup (`#map` ... `.mapclip` ... `#mapCanvas`) and its CSS block intact; add new map controls on new lines.

### 5. TV through a hole in the canvas + Skip ad
- The YouTube iframe `#tvFrame` sits **behind** the canvas (`#tvFrame{position:fixed;...;z-index:-1;...}`); the `TVHOLE` mesh
  writes alpha 0 where the screen is, so the page shows through. Requires ALL of:
  - the renderer line, exactly: `try { renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: !ULTRA && !LOWPC, alpha: true, powerPreference: 'high-performance' }); }`
    and the device-detection block above it (`ULTRA`, `LOWPC`, `LIGHT`, `prCap`). **Do not edit this line**: a change to
    antialias/powerPreference conflicts with `alpha: true` (preflight: HARD).
  - the composite shader ending `float a=texture2D(tS,vUv).a; gl_FragColor=vec4(c*a,a); }` (alpha passthrough);
  - the body/page background not painted over the canvas area; no opaque full-screen element between canvas and iframe.
  - `TVP` state (`TVP.vis`, `TVP.ifr`, `TVP.ready`), `#tvRemote` (z 31) and the Skip-ad button.

### 6. Combat / police extras (unmarked lines, keep them)
- Lock-ons also target on-foot players; El Blick bleeding: `NET.oil = { targetId, seq, at: NET.now(), h }` + `toast(... ' is bleeding')`
  for on-foot targets; freeze `NET.frz = {...}`.
- Police-car freeze: `if (c.frz > 0) { c.frz -= dt; c.sp = 0; }` in the cop update; cop lock-on cone widening.
- Bazooka one-shot of the armored truck: `if (ATK.vis) { ... if (d < BOOMR + 3) atkHit(ATK_HP, 'boom'); }`.
- On-foot camera scaling, the hill fix, on-foot lock-ons, the cop lock-on cone widening and the phone `#tExit` (Get out / in)
  handling are small unmarked edits inside shared functions. The exact inventory of every GitHub-side line is
  `diff <last merged raw artifact, wrapper stripped> index.html` (`--out DIR` of the preflight writes `theirs.html` for that);
  any line in that diff is GitHub-only, and editing the same line in the artifact is a conflict (preflight: HARD).
- **Victim-side rule for new hit messages**: effects on another player are applied by the VICTIM when it reads your presence
  (`targetId === NET.me` + a `seq` it has not seen, e.g. `NET.oilSeen`); never mutate a remote player's state locally.

### 7. Presence (the single most-merged line)
- `netSend` builds `NET.room.presence({ v: 1, xw: xwOut(), n: NET.name, col: NET.color, ..., bl: LB.mine.length ? LB.mine[0].t : 0, c: CAR.id, ... })`
  over two physical lines. GitHub adds `bl:` (best lap). Today: 48 top-level keys; limit 64 keys per message and ~4 KiB JSON.
- To add a field: add it at the **end** of the object, on the second line, or better on a new line (`const extra = {...}` merged
  in). Never reformat or reorder the existing keys. Same for `netUpdate`'s per-peer read lines (`const ol = s.oil; ...`).
- Presence is a full snapshot, rate-limited to ~18/s (`gap < 55`); keep big arrays sliced (`dm: [...NET.dm].slice(-6)`).

### 8. Casino / poker (V102+)
- `casRoom(now)`, `casTable(T, dt, peers, now)`, `casSolo()`, `CAS.rm`, `CAS.T[*].host` (`'me'|'local'|peer id`), `T.resumeT`,
  `T.lastNow`, `pkResume(T)`, `casLoad()`, `casBack()`, `CASL`.
- **GitHub-only `casTable` resume guard** (V110): GitHub's line is
  `if (T.lastNow && now - T.lastNow > 3000) { if (T.host === 'me') T.host = null; T.resumeT = now; } T.lastNow = now;`
  (any stalled machine, host or not, records `resumeT`), where the artifact has `if (T.host === 'me' && T.lastNow && ...)`.
  Do not edit this line again; if you must change the resume logic, add a new line after it and tell the GitHub side.
- Host election (highest epoch, ties lowest id), the 3 s stale rule and the joiner grace must keep working when the named room
  rejects (solo tables, AI only). Bets/escrow follow the save-key rules (dd-casino device-local).

### 9. Ads (Android app only), PWA, Ultralight, perf
- `window.DDADS = {...}` (twice: web stub + native), `adFree()` (`dd-noads`), casino busy gate, `__drive.ATKx()` used by the ad
  code to avoid interrupting the armored-truck event. Keep `ATK`/`ATKx` on `window.__drive`.
- PWA: `<link rel="manifest" href="manifest.webmanifest">`, icons, `navigator.serviceWorker.register('sw.js')` (https only),
  `#bInstall` with `beforeinstallprompt`/`appinstalled`, `#bFull` fullscreen. Keep the `<head>` as GitHub has it (your head
  lines are merged as body lines; do not add a second `<title>`).
- Ultralight: `const LIGHT = (() => {...dd-gfx...})()`, `html.lite`, `if (LIGHT) prCap = 1;`, adaptive resolution
  (`__drive.LOW()`), `#fps` readout, `GFXQ`, `#bGfx`. All the `if (LIGHT) ...` lines are tagged GitHub-only.

### 10. Travel, name, debug hook, Chromebook build
- `toggleTravel(v)` calls `rebuildTravel()` (Travel lists only owned homes). Do not rewrite `toggleTravel` on its line.
- The name is **Chaos Coast** everywhere on GitHub (`<title>Chaos Coast</title>`, toasts, invite text). Old name strings that come
  in from your side are overridden; do not reintroduce another name in new strings if you can avoid it.
- `window.__drive = { ... }` is one long line; GitHub appends extras at its end (`isTouch`, `setTouchMode`, `prCap: () => prCap`,
  `LOW`, `GFXQ`, `ATKx`, ...). Add your new entries at the **start** of the object or on a separate `Object.assign(window.__drive, {...})`
  line, never in the middle or the end.
- `tools/build_chromebook.py` and `tools/inline_libs.py` replace exact strings in `index.html` (e.g. `<meta charset="utf-8">\n`,
  the three.js and PeerJS `<script src>` tags, the manifest/icon links, the invite-link builder) and fail loudly when a count
  changes. Keep script tags for three.js r128 (cdnjs) and peerjs@1.5.4 (jsdelivr) byte-identical.

## Merge hotspots (lines that conflicted before; do not reformat)
presence line(s) in `netSend`; `netUpdate` remote read lines (`oil`, `frz`, ...); the `runFrame(now, dt, last0, draw)` call list
and the frame loop (`frame()` -> `DTMAX.paused` -> `runFrame`); the `window.__drive =` line; the map markup and `#gpsBar` CSS; the
weapon bar / quick slots / HUD CSS (`#wbar`, `#qbar`, `.is-touch ...` media blocks); `toggleTravel`; the gun-hit lines (`xh.classList.add('hit')`, in `fireGun` and the on-foot hit code); the renderer line; `casTable`.

## z-index map (fixed elements)
| z | elements |
|---|---|
| -1 | `#tvFrame` (behind the canvas, GitHub) |
| 0 | `#c` canvas |
| 1-7 | `#knob` 1, `#gpsBar` 2, `.is-touch #mapX` 2, `.is-touch #tExit` 4 (GitHub), `.is-touch #qbar` 4, `#fps` 5 (GitHub), `.is-touch .tools` 5, `#venHud` 6, `#venGame` 7 |
| 20 | `#atkHud`, `#wbar` (40 on touch) |
| 30-31 | `#toast` 30 (touch), `#plBar` 30, `#atkUI` `#mineUI` `#tvRemote`(GitHub) 31 |
| 35-45 | `#orb` 35, `#morph` 38 (Copycat menu, artifact V111; opens only in a car, closes for map/casino/shop), `#shop` `#hack` 40, `#cas` 41, `#nflash` 45 |
| 4 | `.is-touch #tMorph` (Copycat Morph button, placed left of `#tExit` in JS) |
| 59-60 | `#mcLock` 59 (Mind Remote lockout frame, artifact V113: full-screen but `pointer-events:none`, so it never blocks `#bInstall`/`#tExit`/`#gpsSet`/`#cas`/the Bag/the map), `#mcHud` 60 (no pointer events). Both made in JS by `mcHudEl()`; DDADS `busy()` lists `'mcLock'` (GitHub-only: no ad while you are mind-controlled) |

GitHub-only buttons in the HUD tool rows: `#bInstall`, `#bFull`, `#bGfx`, `#tExit`, `#gpsSet`, `#gpsClear`, `#tvRemote`.
A new panel: use a z in the band of its peers, make it `hidden` by default, test 568x320 / 667x375 / 851x393 landscape on touch
(`.is-touch`), and keep it clear of `#mini`, `#mainPlate`, `#qbar`, `#tExit` and the stick (`tests/compat/overlap.js` checks).

### Copycat (V111) GitHub-only additions
- `DDADS` `busy()` list includes `'morph'` (no ad while the morph menu is open) and, since V113, `'mcLock'` (no ad during the Mind Remote lockout).
- Touch ghost-click guard: since V112 this lives in the artifact (three capture-phase lines after
  `$('morph').addEventListener('click', ...)`, `MM.tapT` / `MM.pdIn`, 600 ms window). The GitHub-only `MM.ghostT` copy was
  dropped in the V112 merge; do not re-add it. GitHub keeps ONE tagged line two lines below the artifact's three (after the
  `Object.assign(window.__drive, { casDoor: ...` line): `MM.tapId` + a document `pointerup` listener restart the 600 ms window
  when the Morph finger lifts, because on a slow phone/sandbox the click arrives ~1.9 s after the pointerdown (menu build) and
  the artifact's window alone let it through. If the artifact measures from pointerup itself, drop that line. Tests: `tests/compat/copycat.js`, `tests/compat/copycat_touch.js`.

## New multiplayer messages
- Ride presence (there is no other channel GitHub relays reliably; `emit/on` exist but are unused so far). <= 64 top-level keys,
  JSON < 4 KiB per message, numbers rounded (`r2`, `r4`).
- One-shot events: `{ targetId, seq: NET.seq, at: NET.now(), ... }`; the victim applies it once per `peer:seq`.
- Never trust a peer for money: payouts are computed locally from seeds/clock (`casBack`) and recorded in device-local state.

## Version bookkeeping
`tools/last_merged_base.txt` names the raw artifact file that `main` last merged (e.g. `artifact-61120224-1796505649-d541.html`).
The GitHub merge updates it after each merge. When you run the preflight without a base it uses that name, looked up next to
your draft and in `--base-dir` directories.
