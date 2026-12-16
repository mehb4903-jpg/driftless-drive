# ag_mall2: FUTURE phase 4b (mall units, coast-road billboards, panel touch scroll)

Files: `src/mall2.js` (one block, ~330 lines), `apply.py` (build), `index.html` (built from `../v127.html`, ~1.715 MB), `chk.sh` (syntax check), `t/*.js` (tests, harness `t/mh.js` on top of `ag_play4/h4.js`), `t/shots/` (screenshots).
Build: `cd ag_mall2 && python3 apply.py && bash chk.sh`. v127.html is not modified; no shared line edited; no git, nothing published.

## Anchor
The block goes right after the glue block (so `window.__biz`, `window.__truck`, `window.__int` exist), i.e. before
`const _sjUpdateMissiles = updateMissiles;`, matched together with the glue's last line
`{ const css = document.createElement('style'); css.id = 'glCss'; ... document.head.appendChild(css); }`.
apply.py asserts: the combined anchor occurs exactly once, the glue's last line once, order `__biz` < `__truck` < `__int` < anchor, no `window.__mall2` before, exactly one after.

## What it adds
1. **Mall units**: the two empty units (unit 1 = `MALLP.units[0]`, unit 13 = `[12]`) can be leased ($40,000 / $36,000) as a Coffee bar, Phone repair, Jeweller or Toy store (rate, upkeep, weather and night profile differ; e.g. Jeweller $1,375/hr day, $2,002/hr night, upkeep $230). Each is a business in the shared core: `bizRegister` (`mesh:false`), accrual in 1-min cells, 10 h cap, upkeep, collect in person at the counter, upgrade/sell from the Business panel. A def is registered only when owned (boot or buy), so existing Business-panel counts are unchanged for non-owners.
   - **Robbery by other players** (vault rules): robber stays 8 s at the counter (12 s with an alarm), posts a claim keyed by raid id; the **victim's** game decides from the stay it observed, answers every claim (codes: ok / cover / stay too short / empty / guard / alarm / not owned), writes its ledger first, then takes 25% of pending (10% with a floor safe; cap $6,000 / $2,500) by banking the running part bzUpgrade-style — the collect clock `lc` never moves. Robber gets 80% of the take, credited once by raid id (clamped to $20,000). Owner must be online and present in the room; 15 min cover per unit; claims expire after 45 s.
   - **SafeHaus "Shop security"** (new category on SHOPDEF[22] and in our panel): alarm $9,000 (+$60/hr; alert, longer stay, 30% of raids scared off), guard $18,000 (+$140/hr; stops 45% of raids, halves shoplifting chance), floor safe $14,000 (+$50/hr; smaller cut/cap). Fitting banks what was earned at the old upkeep first (past never repriced).
   - **NPC shoplifters** (solo, no presence): seeded 20-min slots (22% chance, less with security) take 5% of pending, max $300 ($150 with safe), once per slot id.
2. **Billboards**: six spots beside the main coast highway (3 north of town, 3 south), $14k-$28k, busier = dearer and better NPC rent (e.g. bb_n1 $24,000, $540/hr net). Registered as businesses; NPC advertisers (fictional names) pay rent. **Player ads**: another player buys 1 h on your board for their business name (offer -> owner's game accepts, ledger first -> buyer pays once by id -> owner credited once by id on "paid"; refused if the board is busy; offer to an absent owner expires; buyer can withdraw unpaid). Faces: 3 shared 512x256 CanvasTextures assigned to the 3 nearest boards, text via `fillText` only. No real ads, URLs or ad code.
3. **Touch-scroll fix**: passive `touchmove` listener on `#jbPan, #fiPan, #nmPan, #nwPan, #rcPan, #cas, #shop, #mlPan` that stops propagation (so the base's document-level `preventDefault` does not run) while the touch is over something that can scroll; plus `overscroll-behavior:contain`. Same approach as the glue's fix for `#tMenu/#bzPan/#ftPan`.

## Save keys
| key | class | shape | rules |
|---|---|---|---|
| `dd-biz` (existing) | STATE | via `bizRegister`/`bzBuy`/`bzSell` | ownership, newer wins (unchanged core) |
| `dd-bizc` (existing) | device-local clocks | via the core | lc/seg/bank as the core does |
| `dd-mallu` (new) | **STATE**, newer wins by `ts` | `{v, ts, u:{id:{at, ty, sec}}}` | shop type + security, tied to the dd-biz buy time `at`; a record with another `at` is ignored; an import/sync that changes ty/sec banks first, then switches (no repricing of the past) |
| `dd-mallr` (new) | **MONEY-LIKE, device-local**, never synced/imported | `{v, id, n, g, ra, cd, rp, rg, sl, ao, ab, log}` | every payout is keyed by id and the id is written here **before** `addCash` (raid answers `ra`, raids credited `rg`, shoplifter slots `sl`, ads sold `ao`, ads bought `ab`); bounded lists; junk is cleaned |

No `pagehide` handler; `dd-cash` is never written by this block except through `addCash`.
**Coordinator action:** if any save export/transfer/cloud-import path is added or exists in the merge, add `dd-mallr` to its never-import list (it is device-local like the vault ledger).

## Presence
One key `m2`, a string: device id (4) + owned mask (2 hex: units bits 0-1, boards bits 2-7) + security (2 hex, +8 = covered) + at most one message, rotating every 350 ms:
`R vid rid u` (raid claim), `r rid code amt36` (answer), `B oid rid b text` (ad offer), `b rid code` (ad answer), `k rid` (paid), `x rid` (withdrawn), `A b oid text` (live ad).
Sizes: idle 8 chars; worst case measured 39 B; whole presence peak 771 B with 48 top-level keys (budget 960 B / 64 keys). Chained through a `netSend` proxy (presence object gets `m2`).
**Peer text is untrusted**: every message is regex-validated; ad text must equal its own sanitised form (`[A-Za-z0-9 &'.!-]`, max 14 chars, whole value max 32), otherwise ignored; text only reaches canvases (`fillText`) and DOM via `textContent`. v126/v127 peers ignore the unknown key (mixed-room test).

## Wrapped functions (reassignment only)
`bzBuy` (mall units need a shop type -> opens our panel; writes dd-mallu/g after buy), `bzWorth` (+security), `bzSell` (clears dd-mallu/g), `bzBusy` (+our panel/raid), `bzHere` (mall units: at the till, inside the mall where `fiOut3()` is false), `bzPrompt` (Collect prompt inside the mall), `fiBusy`, `fiYield`, `ftYield`, `jbFrame`, `rcFrame` (yield to our prompt/panel), `msHorn` (no horn on D-pad up at our prompt/panel), `shopStock` (SafeHaus "Shop security"), `readInput` (pad in our panel, input held), `drawMap` (markers), `netSend` (presence proxy), `morphFrame` (runs our frame). `window.__biz`/`window.__truck` entries re-pointed to the wrapped versions. Exports `window.__mall2`.

## Controls
- At a billboard / empty unit / someone's till: **F**, **D-pad up**, or **tap** the prompt (lease / rent / rob). At your own till: Collect through the business prompt (F / D-pad up / tap).
- **L** or menu button **"Mall & ads"** opens the panel (units, security, billboards, buy an ad with a text box). Panel: arrows / D-pad move, Enter / A press, Esc / B / sticky Close row close. Keys typed into the ad box do not reach the game.
- Respects `msBusy` and the existing busy rules (`bzBusy` includes our panel and an active raid; our prompt yields to jobs/race/UFO/truck/fish prompts).

## Tests (`FILE=$PWD/index.html node t/<x>.js`, one at a time)
RESULTS_PLACEHOLDER

## Notes / findings
- Billboard bb_s3 was first sited 16 m from a South Harbour night-market spot (world.js caught it); moved to z=3050 (110 m clear).
- The seeded hash (FNV-1a) was badly skewed for ids differing only at the end (~25% of devices would never get shoplifters); a murmur finaliser was added (now 0% never, median 8.75% vs the 8.8% target).
- At 568x320 the base fish/haul panel gets a large inline max-height from its own placement code (v127 too), so it can extend ~10 px past the bottom edge; not changed (base layout).
- The till prompt and draw calls: away +0; at a board +2 (frame + face; at most +4 with 3 faces); in the mall with 2 units +1..3.
