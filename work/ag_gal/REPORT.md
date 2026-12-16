# Phase 6.2: the sunken galleon (V131 draft) + the #fiPan phone fix

Build: `apply.py` = v130.html + `src/gal.js` -> `index.html` (copied to `w/m131.html`). One block, inserted after `window.__gp = {...};` and before
`const _sjUpdateMissiles = updateMissiles;` (unique anchor, asserted). The `window.__drive = {` line and its neighbours are untouched. The block exports `window.__gal`.
Prefix gn/GN, because `gl` belongs to the glue block.

## Design
- **Site.** The deep channel off South Harbour, centre about (-150, 3760), radius 110 m, sea floor about -60 m. It is on the map canvas and inside the
  edge-of-map limit (4160). Each window moves the wreck to a seeded spot inside the circle, chosen where the floor and its 15 m neighbours are deeper than -52 to -55 m. The wreck also gets a seeded heading and list.
- **Schedule (deterministic, from wxAt).** The day splits into 8 h cycles. Cycle c starts its window at c*8h + rnd2(c,7311)*240 min. The window is the first
  `wxSpell` storm that starts after that time and inside the cycle, and it lasts the whole spell (6-12 min). In 4 weeks of testing, every cycle had a window: 3 a day, 21 a week. id = (spell start / 60000) in base 36.
  The schedule is identical in every time zone and locale, and on every page.
- **Gating.** Opening the hold needs all four of:
  - diving rank 10 (jobs rep, 1000 xp);
  - a whole treasure map, i.e. all fragments, which the haul turns into a 'map' item at 4 frags;
  - a galleon storm that is up now, checked against the window, not WX.k;
  - a $25,000 salvage permit for that storm, which can be bought ahead.
  Opening the hold spends the chart, which is then unusable for digging.
- **The dive.** This is real swimming with the existing ocean, air, tank and blackout systems. The Rebreather gives 150 s of air, rated to 90 m.
  - There are six chests: the Captain's strongbox on the stern deck at about -52 m, and five in the hold at about -59 m.
  - Swim to a chest, press F or D-pad up (or tap the prompt), and hold position for 2.5 s to pry it open.
  - You can carry two chests per trip. The gold banks when you surface.
  - Death, a blackout, a teleport (a jump of more than 30 m horizontally or 12 m vertically in one frame), or leaving the water/foot all drop the carry. The chest stays shut and can be pried again.
  - The test trips took about 60 s each. Three trips (196 s) fit the shortest storm.
- **Payouts.**
  - **"The Mother Lode"** (once per player ever): strongbox $100,000 plus 5 x $60,000, $400,000 in total. The strongbox also gives one legendary relic, picked by seed from 6 relics (for example "Sun-Disk of the Tide Kings"), each with a lab appraisal range of $200k-$800k.
  - **"The weekly hoard"** (repeatable, smaller): 6 x $25,000 = $150,000. Rules:
    - at most once per calendar week (weeks start Monday 00:00 UTC);
    - not within 72 h of the last opening;
    - needs a fresh map and a fresh permit.
  - **Sinks:** the $25k permit for every storm, and the forfeited chart dig ($10k-$100k).
- **The relic** is stored in dd-gal (`rel {id: gal-xxxx, t, n, at, sd, idf}`) and shown in the Haul panel. The hooks for the salvage lab and the volcano are
  `__gal.relic()`, `__gal.relicId()`, `GNREL[].lab` and `GNTIER`.

## Money / save rules
- **Key:** `dd-gal` is device-local and money-like. Never sync or max-merge it. This is the only new key, and the only preflight warning.
- **Ledger:** `paid[]` holds `p:<window>` for permits and `c:<claim>:<chest>` for chests. `mu[]` lists the chart ids spent, `done[]` the finished tiers, and `cl` the open claim. The ledger is written before cash in every step.
- **Locks:** every dd-cash writer (permit, open, bank) runs inside a copy of V129 `skLocked` on lock 'dd-stocks' and adopts the stored dd-cash first. It refuses when storage is shared but there are no Web Locks, or when the lock request fails. It runs unlocked only with memory-only storage.
- **No new pagehide/unload writer.** There are exactly 2 `addCash` calls, and there is a 999,999,999 cap check.
- **The spent chart:** `fiMaps` and `fiDigPay` are wrapped so the chart stays spent even if an old dd-haul is restored or another tab still has it cached.

## Keys / pad / touch
- No new key binding, menu button, pad combo or presence field (48 of 64 keys).
- **F at a chest** (capture keydown) and **D-pad up at a chest** (readInput wrapper, which sets the edge in gpPrev/FI/OC so auto-drive does not toggle and the horn does not sound).
- **The Haul panel** (I, the bHaul button, or the tackle stall) carries a "Sunken galleon" section with the status and the permit button. A pad can reach it with D-pad down + A.
- **#gnP** is a tap prompt (data-touch-ctl). **#gnHud** shows the carry and the countdown, and hides while the prompt shows.
- The prompt is blocked while bzBusy(), BZ.pan or fiBusy() is true (any panel, the GP, the market).

## Wrapped functions
fiMaps, fiDigPay, ocWashUp, msHorn, readInput, morphFrame, drawMap and fiPanDraw.

## #fiPan bug (cause + fix)
**Cause.** Pressing I is a real key press, so it calls `setTouchMode(false)`. In desktop mode the UIP dock counts `#tools` and `.speed` as obstacles, and on a 320 px screen `.speed` sits below the screen (top about 1294). `freeRect` pushes obstacle tops as y2 candidates without clamping them to the area bottom. The result is y2 about 1286, so max-height is 1048. The bHaul tap path stays in touch mode and was fine.

**Fix.** `gnClampDock()` runs in our block on every `[data-ui-dock]` element. If top + max-height > innerHeight - 6, it clamps max-height to fit and sets overflow-y auto. When there is less than min(content, 200) px of room, it lifts top first. It runs from a MutationObserver (data-ui-dock and hidden attributes), on resize, and every 0.15 s.

**Result.** With probe130 at 568x320 (jobs -> close -> I), the panel is at top 6 / bottom 314 / max-height 308 and scrolls. v130 gives 1048 with bottom 582-822.

## Tests (ag_gal/t, all on index.html)
| suite | result |
|---|---|
| smoke | 14 |
| sched | 9 |
| gate | 26 |
| flow | 21 |
| pay | 12 |
| tabs | 11 |
| compat | 11 |
| pad | 10 |
| phone | 30 |
| draw | 6 |
| mixed | 11 |

All pass.
- **Draw calls:** +0 away from the site and outside a window; +1 at the surface (one merged mesh, 780 triangles); +2 under water (plus one InstancedMesh, 18 x 12 triangles); no shadows.
- **Mixed room:** presence max 755 B, 48 keys.
- **The full runall** results are in the final report.

## Full regression
`runall.sh` (backup at runall.sh.bak130, plus the 11 ag_gal suites) ran on the final index.html and wrote `$S/rgal.txt`.
- It ran 112 suites and ended with DONE.
- The awk summary printed nothing: 0 failures. ag_int/t/mp also passed.
- Preflight printed RESULT OK. Its only warning is that dd-gal is not in the key table. Its class is device-local and money-like.
- The syntax check passed, and the private-token count is 0.

## Decisions for the coordinator
1. Gold goes straight to cash, not into haul items.
2. The relic lives in dd-gal, not dd-haul, so it cannot be sold and is not synced.
3. "All fragments" is read as one whole chart, and opening the hold spends it.
4. Three galleon storms a day (8 h cycles), not every storm.
5. A $25k permit is needed for every storm, including return trips on an open claim.
6. A weekly claim expires at the end of its week.
7. Weekly hoard net is $150k − $25k × trips.
8. gnClampDock clamps every docked panel. The root cause is base UIP.freeRect (y2 not clamped to the area bottom), so a base fix could replace it later.
9. Base behaviours left unchanged:
   - vkFlush writes MONEY.v on pagehide.
   - JB.rec is cached per tab, so a second tab that is not yet rank 10 refuses until reload.
10. The F capture handler only fires while the chest prompt is up (stopImmediatePropagation). That the base F action is suppressed is not asserted separately.
