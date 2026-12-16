# V132 · The alien tech deal and the Starhull Crawler (FUTURE phase 6, step 3) · agent ag_mech

Build: `w/ag_mech/index.html`, made by `python3 apply.py` from v131.html and src/mech.js. A copy is at `w/m132.html`.

The block is inserted once, right after the `window.__gal = {…};` statement and before `const _sjUpdateMissiles = updateMissiles;`. apply.py asserts that this anchor is unique. No base line is edited, and the lines around `window.__drive = {` are untouched (apply.py asserts that too). The export is `window.__mech`.

## Design

- **Unlock site.**
  - A hidden hangar sits by the UFO Crash Site (POI `ufo2`), 34 m east and 30 m north of it, facing the crater: an earth-covered bunker with a blast door and an apron.
  - Its prompt shows within 13 m of the apron, while standing or stopped.
  - The war-room bunker can take this over later with `window.__mech.setSite(fn)`. `fn` returns `{x, z, yaw, ax?, az?}`; `setSite(null)` restores the hangar.
- **Gating.**
  - Assembly needs five pieces of ONE UFO artifact set held in the haul now. It does not use the "ever completed" mask.
  - If several sets are complete, the cheapest one is used first.
  - It costs a **$60,000 assembly fee**, which is the sink.
  - It is refused while a built crawler is still waiting for a decision.
- **The model.** An original six-legged alien crawler (no franchise look):
  - a robot torso with a red visor and mandibles, and pauldrons with three bone spikes each;
  - five back spines, a segmented abdomen with copper bands, and a tail spike;
  - two arms with three blade claws each, and a chest cannon;
  - six tentacle legs, each a cubic curve from hip to foot, in a tripod gait driven by distance walked, plus an idle sway.
  - It is about 10 m tall and 12 m across.
  - It costs **3 draw calls**: a merged body, one MeshBasic glow mesh for the visor and cannon, and one InstancedMesh of 42 leg segments. It has 720 body triangles and 1,008 leg triangles, and no shadows.
  - The hangar is +1 draw call within 500 m.
- **Riding it** (CARS `crawler`, "Starhull Crawler", `hidden`, `secret`, vmax 30, mass 1.7, with its own Garage card `#car-crawler`):
  - It walks. Walking into a building face taller than the 3.2 m step makes it climb, pitched up the wall. At the top it pulls itself onto the roof and walks across. S climbs down. A leap jumps off a wall.
  - It steps onto car-height blocks, kerbs and posts. Traffic does not stop or push it.
  - Tall round SOLIDS, such as towers and the lighthouse, push it out.
  - It wades and does not swim. Dropped into the sea, it is back on a road after 1.5 s, like a car.
  - Floor clamp, NaN and fall-below-world rescue, and a reset on any jump of more than 25 m.
  - Respawn, teleport and placeOnRoad always reset it to the ground, level.
  - Damage is halved.
  - Frozen by a missile, it crawls (acceleration ×0.3, as a car).
  - It cannot enter a street race or the Grand Prix, because it walks over buildings: `rcEnter` and `gxCanEnter` refuse.
  - A reload puts you back in it (the `drv` flag in dd-mech).
- **The chest cannon.** It fires the bazooka's own rocket (`launchRocket`, the same 7 m blast through the bx/dm path, 110 damage to players), one shot every **3 s**, which is slower than the bazooka's 2.4 s reload. It stays quiet while any panel or menu is open.

## The choice and payouts (decided once per crawler)

| Choice | Pay | Rules |
|---|---|---|
| Government | first sale ever: max($450,000, 3.6 × pieces' value); later: max($150,000, 3.6 ×) | safe; at most one sale per calendar week (Monday 00:00 UTC) and 72 h after the previous sale |
| Night market | 1.65 × the government price, capped at $1,000,000 | only after dark (`nmOpen()`). The buyer is fixed when the crawler is built (`rnd2(seed, 9101)`; a reload never rerolls): 55 % pay in full, 25 % pay 55 %, 20 % are a sting (pay $0, the crawler is seized, Wanted ★★★, and the week's tier is not used) |
| Keep | – | base `unlock('crawler')`; one kept crawler at a time |

- **Examples.** The pilot set (pieces worth $120,000) pays $450,000 to the government the first time, then $432,000. The night market pays up to $713,000. The relay set pays the $150,000 floor.
- 3.6 × always beats selling the same five pieces at the night market, whose best case is 2.0 × 1.5 = 3.0 ×.

## Money: dd-mech (the only new key)

- **Class.** dd-mech is **device-local and money-like; never max-merge it.** Preflight's only warning is this unclassified key.
- **Ledger.** `{v, used[], mk{id, at, set, val, sd, st built|sold|kept|seized, how, pay}, paid['a:id','s:id','k:id'], done['F','W<wk>'], last, seen, fee, won, n, drv, log}`. It is validated on every read and falls back to memory.
- **Every step runs inside the Web Lock `'dd-stocks'`** (a copy of V129 skLocked):
  - It is refused when storage is shared but Web Locks are missing, or when the lock request fails.
  - It adopts the stored dd-cash first (`skCash()`).
  - A clock more than 2 minutes behind `seen` moves no money.
  - The ledger is written first, then the cash moves.
- **addCash calls.** There are exactly two: the fee and the payout. Nothing is written on pagehide.
- **Spent pieces.**
  - Their ids stay in `used[]`.
  - `haulSellAt` (and `HAUL.haulSellAt`) and `ufHeld` are wrapped, so an older dd-haul or a stale tab cannot sell or rebuild with them.
  - The haul is refreshed (`FI.rec = null`) inside the lock.
- **Decided crawlers.** A decided crawler is also marked `m:<id>` in dd-haul's own `paid` list, so an older dd-mech imported on its own cannot sell or keep that crawler again.
- **drv flag.** The "riding it" flag (`drv`) is also written inside the lock.

## Controls (checked against every existing binding)

| Action | Keyboard | Pad | Touch |
|---|---|---|---|
| Walk / climb | W/S, A/D | triggers, stick | base Gas / Brake / stick (the stick also walks and climbs, as on foot) |
| Leap (also off a wall) | Space / E | A | Leap (#cwPad) or base Drift |
| Chest cannon | X | X | Cannon (#cwPad) |
| Get out / in | Z | B | base Get out |
| Respawn | R | D-pad down | base Back to road |
| At the hangar: open the Crawler section | F | D-pad up | the #cwP prompt button |

- The F and D-pad up hooks at the hangar take priority over auto-drive and the horn, as gal does; elsewhere both keep their v131 meaning.
- The Copycat never offers the crawler, because the entry is hidden.
- The Haul panel (bag) has a "Alien tech · the crawler" section: per-set progress, Assemble, Sell to the government, Night market, and Keep.
- New z-index values: none (it reuses 4, 8 and 9).

## Presence

No new field: there are still 48 keys, with a maximum of 728 B.
- Peers see the walk from the existing `vel`. The legs animate from the signed speed in a `netUpdate` wrapper, and the tag is raised to +10.2 m.
- Wall climbing comes through the existing `q`.
- v131 peers fall back to CARS[1] (a Coupe) for the `crawler` id and throw nothing; this is verified.

## Wrapped functions (reassignment only)

makeCar, stepPlayer, netSend, updateCamera, getOut, setCar, rcEnter, gxCanEnter, respawn, teleport, placeOnRoad, damage, drawMap, fiPanDraw, haulSellAt (and HAUL.haulSellAt), ufHeld, msHorn, readInput, netUpdate, morphFrame.
Capture-phase keydown handlers: F at the hangar, and X in the crawler.

## Tests (t/, harness t/mk.js = ag_mall2/t/mh.js with OLD = v131.html)

smoke 14, gate 13, pay 24, tabs 9, move 23, pad 22, phone 22, draw 7, mixed 11, compat 9: all pass. shots.js writes shots/crawler_walk.png, shots/crawler_climb.png and shots/crawler_hangar.png (deviceScaleFactor 2).
These suites are in runall.sh (backup: runall.sh.bak131).

**Full runall on the final build** ($S/rmech.txt): 122 suites, and 121 passed.
- The one failure was ag_mech/t/move ("dropped into deep sea"). The test checked too early: base `respawn()` waits 380 ms of real time in a `setTimeout`, and the virtual ticks can finish first. I fixed the test (it now waits 700 ms of real time) without changing the build, and it passed three times in a row.
- An earlier full run, before the last build change, had other failures. ag_biz/t/tabs and ag_gp/t/pad were flakes: they passed when rerun on both v131 and this build. ag_int/t/mp was the known goto-timeout flake.
- That run also found a real problem: ag_gal/t/phone failed at 568x320, because the crawler section pushed the galleon permit button 0.4 px off the screen. The crawler section now goes above the galleon section, and ag_gal/t/phone passes 30/30.

## Notes for the coordinator

- dd-mech is device-local and money-like (never max-merge).
- The `m:` marks in dd-haul's `paid` list are a cross-key dependency. That list keeps only the last 160 entries, so a very old mark can eventually roll off; the ledger still holds the sale.
- The cannon has unlimited ammo; at half damage, the crawler's 170 HP takes about four bazooka hits. This is a PvP balance call.
- The crawler skips `netCollide`: it can stand inside other cars, and neither side is pushed.
- Assembly always consumes the cheapest complete set; the player cannot choose.
- The hangar mesh has no collision.
- A v131 peer sees a Coupe standing vertical while the crawler is on a wall.
- Base issue (also in v131): at 568×320 the base Gas button sits below the screen. In the crawler the stick walks it there.
- Auto-drive and the horn still work in the crawler.
