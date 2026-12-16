# V133 volcano gold rush (FUTURE phase 6, step 4)

Build: `apply.py` = `v132.html` + `src/volc.js` -> `index.html` (one block after `window.__mech = {...};`, before
`const _sjUpdateMissiles = updateMissiles;`, asserted unique anchor; nothing else in the file changes). Export `window.__volc`.

## Design

- **Mount Cinderback**: the natural peak at (2508, -644), about 89 m high and 2.6 km from the city. It is clear of the
  city, the airfield, the road, the UFO hangar and the carrier orbit. The ground is not changed, so `groundAt` matches v132
  and v132 peers walk on the same hill. It is dressed with:
  - a basalt crown painted in the `tColor` wrapper (radius about 165 m);
  - no trees inside the crown (a `terrainH` wrapper that is active only while `buildProps` runs);
  - one merged mesh for the crater rim, the boulders and the vent.
- **Schedule** (pure function of the shared clock, the one source for the volcano and the market):
  - 3 h slots; slot j erupts at minute `30 + floor(rnd2(j, 7151) * 121)`. That gives 8 eruptions a day, 1 to 5 h apart.
  - Each eruption runs: 10 min of rumble, then 4 min of lava (the flows advance 2 m/s), then 3 min of cooling.
  - The gold field then stays open until the next eruption buries it.
  - Market link: the stock `erup` row is retuned through `window.__stock.SKEV` (L = 3 h, p = 1, s = 2.5), and `skEvTick` is
    wrapped for that row. `skEvents('erup', a, b)` and Caldera Gold & Mining therefore react to exactly these eruptions.
- **Why this cadence**:
  - A random 90 min session sees an eruption half the time, and a 60 min session a third of the time.
  - Gold can be mined at any moment except the 17 min of rumble, lava and cooling. Fresh veins pay best (the yield halves
    every 45 min, with a 30% floor), so the race is real but nobody is locked out.
  - Rare enough to feel like an event; frequent enough to catch.
- **Shown**:
  - map triangle plus vein dots, with the label "Mount Cinderback · erupts in …";
  - a HUD countdown within 1.5 km;
  - a stock ticker line "VOLCANO: …";
  - toasts for the rumble, the eruption and the veins opening;
  - the Haul panel section with the next eruption time and the permit.
- **Visuals** (no shadows, no lights, no per-frame allocation):
  - lava ribbons: one mesh with a small shader that shows the front advancing, hot, then cooling to crust;
  - an additive glow sprite (fog off, stronger at night);
  - 72 preallocated ash points (36 in LIGHT);
  - one InstancedMesh for the veins (24 instances);
  - a camera shake near the volcano.
- **Lava** goes through the base `damage()`:
  - on foot 26/s, in a car 34/s, while cooling 8/s;
  - the crater pool 40/s during the eruption, 12/s while rumbling;
  - planes, jets and helicopters are immune.
- **Respawn safety**:
  - after any death, if the respawn point (beside the parked car) is in lava, you are put on the road;
  - 5 s of grace after a respawn and 3 s after a load.
- **Veins**:
  - The four flows are traced by steepest descent on the static terrain.
  - 6 veins per eruption: 4 at the flow toes and 2 halfway down. Each is placed on dry ground at least 10 m from the others.
  - Each vein holds 6.0 to 16.0 oz, worth $2,000/oz times the freshness factor, paid straight to cash.
- **Mining**: hold F, D-pad up or the touch button at a vein. It takes 5 s by hand, 2.5 s with the lunar drill out (Y), and
  1.5 s in the Starhull Crawler (10 m reach).
- **Payouts and limits**:
  - Each player mines each vein once per eruption (a mask per eruption id).
  - A fresh eruption is worth $72k to $192k (measured average $134,893).
  - **Sink**: a mining permit, $15,000 per eruption, at most 2 a UTC day and 6 a week (Monday 00:00 UTC).
  - Worst case is about $1.06M a week.
  - An eruption pump on Caldera Gold & Mining loses money after the 1.5% fees (sched.js).
- **Hooks**:
  - `window.__volc.setSite(fn)`: the private island's Volcano Lair can take the eruptions over. `fn() -> {x, z, y?, r?, h?}`,
    and `null` restores the coast volcano.
  - `gold()`: the gold refinery reads `raw` (tenths of an oz ever mined), its own `rf` counter, and the lots.
  - `vcWindows(a, b)`.

## Keys and classes

- `dd-volc`: device-local, money-like, never synced, imported or max-merged.
  - Contents: `{ v, pm (permits by eruption id), ms (mined mask by eruption id), raw, rf, lots (<= 80), won, fee, seen, n, log }`.
  - The ledger is written first, then the cash, inside the Web Lock `dd-stocks`, with `dd-cash` adopted first.
  - Shared storage without locks, or a failed lock request, is refused.
  - A clock more than 2 min behind `seen` moves no money. Nothing is written on pagehide.
- Preflight's only warning names `dd-volc`. The merge table (`docs/GITHUB_ONLY.md` and `tools/github_only_markers.json`)
  should list it under device-local.

## Presence

- `vc: [eruption minute % 1e6, mined mask]` (16 to 17 B). It is sent only once you have mined the current eruption, and is
  sanitized on read (integers, mask < 64, the current eruption).
- It is used only for the "N got here first" count and never pays.
- Measured 49 of 64 keys at most, under 741 B. v132 peers ignore it.

## Wrapped functions

`skEvTick`, `skTicker`, `tColor`, `terrainH` (only while `buildProps` runs), `buildProps`, `drawMap`, `fiPanDraw`, `fiYield`,
`msHorn`, `readInput`, `morphFrame`, `netSend` (presence proxy).

Listeners:
- `storage`, `blur`;
- capture-phase `keydown` and `keyup` for F (only at a vein: it stops the base F auto-drive toggle and repeats are ignored);
- pointer listeners on `#vcP`.

## Controls

- **Keyboard**: hold F at a vein. F does what it did before everywhere else.
- **Gamepad**: hold D-pad up at a vein (no auto-drive toggle, no horn). In the Haul panel, D-pad and A buy the permit.
- **Touch**: hold the "Hold to mine" button. The progress shows on the button.
- **Permit**: no new key. It is bought in the Haul panel (I, or the Haul menu button). At a vein without a permit, the
  prompt opens the panel.
- Bindings checked: the crawler's X cannon and F hangar, galleon F/D-pad up, fishing/jobs D-pad, and the horn.

## Draw calls (measured, camera aimed at the summit)

| Situation | Extra draw calls |
|---|---|
| Town, idle | +0 |
| Town, mid-eruption | +2 (glow, ash) |
| Near, field open | +4 (crown, crust, smoke, veins) |
| Near, mid-eruption | +4 (crown, lava, glow, ash) |

Triangles: crown 456, lava 296, veins 24 x 8.

## Screenshots (shots/, deviceScaleFactor 2)

`volcano-idle.png`, `volcano-erupting.png`, `vein-mining.png` (shots.js); also `draw-near-erupt.png`,
`phone-568x320.png`, `phone-844x390.png`.

## Tests (t/, harness vh.js on ag_mall2/t/mh.js)

| Suite | Checks |
|---|---|
| smoke | 14 |
| sched | 7 |
| veins | 5 |
| flow | 19 |
| pay | 9 |
| tabs | 8 |
| lava | 14 |
| pad | 11 |
| phone | 18 |
| draw | 8 |
| mixed | 14 |
| compat | 12 |
| shots (not in runall) | 5 |

All pass. They were added to `$S/runall.sh` (backup `runall.sh.bak132`).

Full run on the final build (md5 f6526db7…): all 134 suites pass (`$S/rvolc.txt`), so nothing needed a rerun on v132. Also:
- the `ag_stock` suites (price, smoke, trade, div, busy) and the suites that cover the wrapped paths pass;
- the syntax check is OK;
- the forbidden-token grep finds 0;
- preflight prints RESULT OK, and its only warning is the new key `dd-volc`.

## Decisions for the coordinator

1. Classify `dd-volc` as device-local (money-like) in the GitHub merge table.
2. Caldera Gold & Mining prices now differ from v132 peers near eruptions. Over 3 days: mean 0.74%, max 7.3%, and no level
   shift. Prices are per device, so nothing breaks, but a mixed room sees slightly different quotes until everyone updates.
3. Restoring an older copy of `dd-volc` on the same device (a manual localStorage edit) could re-pay veins of the still-open
   eruption. This is the same exposure as the other device-local ledgers.
