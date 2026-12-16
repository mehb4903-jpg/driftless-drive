# ag_gp: the Coast Grand Prix (V130 draft, FUTURE phase 6 step 1)

Build: `python3 apply.py` (v129.html + src/gp.js -> index.html). Block inserted right after the `window.__stock = {…};` statement and before
`const _sjUpdateMissiles = updateMissiles;` (anchor asserted unique; the `window.__drive = {` line and its neighbours asserted untouched). Export `window.__gp`.
Internal prefix `gx` / `GXS` (`GX` is the base's noise-gradient table, `GP`/`gp*` are the base gamepad names).

## Design
- **Course:** the coast highway, southbound lane, North Beach (z −2420, past the river bridge) to South Harbour (z 3000) through downtown on the main
  avenue: 5.4 km, 27 gates (built with the race block's `rcBuild({hw})`). Gates are checked against the path driven each frame (a fast car at a low
  frame rate cannot skip one). Finishes must pass the race block's `rcCheck` (pace within the car's stock top speed × upgrades × slack).
- **Schedule (pure function of NET.now = Date.now, so every player agrees):** a round every 2 h on the even UTC hours, 84 a week; each round is OPEN
  for 30 min (starts until minute 27), settles at minute 36. Week = Monday 00:00 UTC to Monday 00:00 UTC.
  Why 2 h / 30 min: a window is open 25% of the time, so a 45-minute session overlaps one about 60% of the time and a 90-minute session always does;
  the panel, the boards and a toast show the next opening. A shorter cycle would make the weekly table a grind; a longer one misses most sessions.
- **The field:** ten seeded pro drivers (original names). A pro's time in round k = course time at their pace × a weekly form (±2.5%) × a day factor (±5%),
  all from `rnd2` on the round / week ids, so the round order, bet results and the pros' table are identical on every device (tested in another time
  zone and locale). Over 420 rounds 9 of 10 pros win some; the weekly winning pro scores 73–125 (best 5 of 6 nominated rounds each).
- **You** race the pros' times (ghost cars show them). Your place = 1 + pros faster than you. Other players' points and times arrive in presence
  and are shown, never paid on: no peer can push your payout down.
- **Money (ladder):** entry $15,000 a round (sink), max 8 starts a week; purse P1 $40k, P2 $25k, P3 $15k, P4 $8k, P5 $5k; points 25-18-15-12-10-8-6-4-2-1,
  best 5 count. Week end: champion $600,000 + the GP Trophy car, P2 $250,000, P3 $100,000 (ties go to the human after countback).
  Worst case for the house: 8 wins (+$200k net) + $600k = $800k a week from racing; with the bet cap below about **$1.0M a week** in all (top of the ladder). Bets: on the fastest pro of the
  next round, open 90 min before it, close when it opens, odds from 400 seeded draws less a 10% cut (×1.05..×10), at most $5,000 a round and $25,000 a week
  (EV 0.9 or less: a sink). Results are seeded, so a player who reads the code could compute them. Measured over 20 weeks, someone betting $5k on the true
  winner of all 84 rounds would have made $1.4M to $2.6M a week with the first draft (cap ×20, no weekly cap). With the weekly cap and ×10 the worst case is
  5 × $5k × 9 = **$225k a week**, so a perfect week of racing and betting stays near $1.0M. The weekly stake is kept in the ledger (`bw: [week, staked]`).
- **Tie-ins (only while a round is open):** `bzRaceLive` wrapper adds the start/finish as a race crowd (the North/South Beach stands get the live race
  bonus through bzBonus, capped by the core); `ftCrowd` wrapper +1.5 "Grand Prix crowd" within 200 m of either end; owned billboards earn a sponsor
  premium (+50% of their rate through bzBonus, capped) and keep their NPC advertiser; unsold billboard faces show "COAST GRAND PRIX · ROUND n LIVE" (and a countdown in the
  45 min before), never over a player's ad. Grandstands, checkered gantries and a crowd at both ends.

## Saves
| key | class | contents |
|---|---|---|
| `dd-gp` | MONEY-LIKE, device-local, never synced or imported | `{ v, ent [open entries {k, at, car, vm, sp, ft, dq}], res [[k, pos, pts, purse, ft]], bets [{id, k, on, amt, odds}], paid [e:k, r:k, b:id, w:week], wp [[week, pos, pay]], bw [week, staked that week], seen, fee, won, bt, log }` |
| `dd-unlock` (existing, synced) | STATE | gains `gptrophy: 1` when you win a week (via the base `unlock()`) |

Every dd-gp write is a fresh read inside the Web Lock `dd-stocks` (shared with the market: one cash step at a time across tabs), dd-cash adopted first
(`skCash`), the ids written before `addCash`. Storage shared + no Web Locks, or a failed lock request: refused (panel says so). A clock 2 min behind
`seen` moves no money. No dd-cash write of its own, no pagehide/unload handler. No refund after an entry (a reload mid-run is a DNF).

## Presence
`gx = [week % 1e4, best-5 points, round % 1e5, your time this round in 0.1 s]`, 25 B measured, ≤ 27 B worst case; sent only when you have points or a time.
Received: array of 4 integers, this week only, points ≤ 125, a time only for the current round and not faster than the fastest car allows; names stripped
to `[\w .'!&-]`, 16 chars, rendered with textContent. v129 peers ignore it.

## Wrapped (reassignment only)
netSend (presence proxy), bzRaceLive, ftCrowd (re-exported on __truck), mlBoardText (re-exported on __mall2), drawMap, bzBusy (re-exported on __biz),
fiBusy, ufBusy, ftYield (re-exported), jbFrame, rcFrame, msHorn, msEmoMenu, skPanel (re-exported on __stock: the market will not open over the Grand Prix),
respawn (back to the last gate mid-run), readInput, morphFrame. New CARS entry `gptrophy` (hidden from the base card list, own garage card; type sport,
gold livery, vmax 70 ≤ 78).

## Controls
- Keyboard `.` (Period: no other binding uses it), menu button "Grand Prix", controller **LB + RB together in a road car** (unused there; on foot it is the
  emote menu, in the jet hover, so it is limited to road cars). In the panel: arrows / D-pad move, Enter / A press, X cycles the stake, Esc / `.` / B / Close.
- First choice D-pad down + Y was dropped: D-pad down is "back to road" in a car.
- Phone: menu button, panel scrolls by finger, sticky Close, ≥ 36 px buttons; the race runs on the normal touch pedals; HUD clear of them.

## Tests (t/, `bash t/all.sh`)
smoke 11, sched 11, flow 14, pay 18, tabs 8, compat 13, pad 14, phone 33, draw 7, mixed 11 — all pass.
Draw calls (measured): +0 away; +2 near an end while open (merged stands mesh + crowd InstancedMesh), +1 when closed; during your run +3 near the start
(stands, crowd, ghosts + gate InstancedMesh) and +1 mid-course (ghosts + gate); +0 with the panel open.

## Full run on the final build (`runall.sh index.html rgp.txt`, 101 suites)
96 ALL PASS; ag_ui/uiprobe TOTAL FAILURES 0; ag_stores stores 55/55, mp 11/11; ag_int/t/mp printed nothing in the run (rerun: 9/9 on this build
and on v129, a one-off flake); 1 failure: ag_mall2/t/touch.
- Fixed during the runs: ag_mall2/t/ads "after the hour A's board is back to NPC ads". The GP face replaced the NPC ad on a board the player owns
  (the test clock reaches 16:0x UTC, an open round). Now only unsold boards carry the GP face; owned boards keep their advertiser and get the sponsor premium.
- Fixed after review: bets had no weekly cap (see Money). Added $25k/week and odds ≤ ×10, with a pay.js test.
- **Open, for the coordinator: ag_mall2/t/touch at 568x320, fiPan with the test filler.** It passes on v129 and fails on this build every time. The
  base dock pass (UIP, `dock`/`freeRect`) docks #fiPan at top 216 px with a max-height about three times the 320 px screen on both builds:
  966 px (v129) against 1048 px here in the test's sequence, and 987 against 1069 in another sequence (each one stable). v129 passes only because the
  test's 900 px filler (1018 px of content) exceeds 966. The #tools menu column runs off the bottom of the screen (bottom 838 px on v129, 898 px here):
  the Grand Prix button adds 60 px of it. About 22 px more of the difference comes from elsewhere in this block and was not bisected. How the docker
  arrives at a height taller than the screen was not identified. The same test's real full-bag Haul panel check passes, and the Grand Prix menu button is reachable: one finger drag scrolls #tMenu,
  then a real tap opens the panel (the same as the Market button on v129). The cure is in base code (the dock pass, or the menu column's height),
  which this block does not edit. The next menu button from any block will trip this test too.
Syntax OK. Preflight: RESULT OK (only warning: dd-gp is not in the save-key table; class it device-local, money-like). Final build: ../m130.html (cmp equal).
