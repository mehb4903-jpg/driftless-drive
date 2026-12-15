# ag_biz: FUTURE phase 4a, businesses (passive income)

Build: `python3 apply.py [base] [out]`. The default base is `../v126.html` and the default output is `index.html`.

The script inserts `src/biz.js` (one block, ~300 lines) right before the V126 header:
`/* ── V126 UFO nights, photo jobs and the night market (agent ag_ufo, FUTURE phase 3b) ──`.
It asserts that this anchor appears exactly once. No shared line is edited.

Syntax check: `node --check` on the extracted scripts passes.

## What it adds

There are 7 businesses. Each has a fixed site, and each site was checked by `t/world.js`: dry ground, off the streets, clear of solids, and at least 25 m from every other prompt spot.

| id | business | where | price | upkeep/hr | base $/hr (lv 1) | mid (lv 3) net, sun, day |
|---|---|---|---|---|---|---|
| ice_park | Ice cream stand | Central Park (-44, -76) | $6,500 | $90 | 520 | ~$1,570 |
| dog_look | Hot dog stand | Lookout Park (194, 314) | $6,000 | $90 | 480 | ~$1,440 |
| ice_beach | Ice cream stand | South Beach (0, 3021), near the Harbour Run finish | $8,000 | $110 | 560 | ~$1,470 |
| dog_beach | Hot dog stand | North Beach (222, -2539) | $7,500 | $110 | 520 | ~$1,090 |
| wash | Car wash (+ Repair bay add-on $12,000) | by the Halfway Diner (95, -565) | $24,000 | $220 | 1,000 | ~$1,460 (×2 after rain) |
| lot_mall | Parking lot | Mall & casino car park (256, -136) | $30,000 | $180 | 900 | ~$1,580 |
| lot_race | Parking lot | the Speedway (-1228, -560) | $26,000 | $180 | 800 | ~$1,380 |

**Levels.** There are levels 1–5:
- income × `BZLV` = [1, 1.35, 1.75, 2.2, 2.75];
- upkeep × `BZUPK` = [1, 1.15, 1.3, 1.5, 1.7];
- each upgrade costs price × `BZUPC` = [0.5, 0.8, 1.2, 1.8].

**Income range.** Mid-level incomes sit at about $1k–$2k/hr in plain weather and up to about $3–4k/hr in their best weather. The highest is about $8k/hr: a maxed ice cream stand in a heat wave with crowds.

**A full set at mid level.** It makes about $8–10k/hr net. Because accrual stops 10 h after a collect, one collect a day returns about $80–100k, which is the "tens of thousands per day" target.

**Rates.** I biased the rates low because the two income targets only agree at the low end. Everything is far below the 1e9 cash cap.

### The model (`ratePerHr(ms)` is a pure function of the clock)

**Weather.** This is `bzWx(ms)`, which is `WXS.force` or `wxAt(ms)`, so `__wx.wxForce` is respected.

| | sun | heat | fog | rain | storm |
|---|---|---|---|---|---|
| ice cream | ×1 | ×1.9 | ×0.6 | ×0.3 | ×0.15 |
| hot dogs | ×1 | ×0.8 | ×1.35 (cold) | ×0.55 | ×0.45 |
| car wash | ×1 | ×1.05 | ×0.9 | ×0.35 | ×0.2 |
| parking (taxi surge) | ×1 | ×1 | ×0.95 | ×1.3 | ×1.3 |

The car wash also gets ×2 during a dry spell whose previous spell was rain or a storm (`wxSpell(ms).prev`).

**Time of day.** Night is the last 140 s of the game's 540 s day, on the shared clock:
- ice cream ×0.55;
- hot dogs ×1.15;
- car wash ×0.6;
- parking ×0.65, but ×1.6 on top of that for the mall lot (the casino).

**Crowds.** Crowds are static by proximity, with the multiplier starting at 1 and adding:
- within 600 m of a race start or finish line: +0.3;
- within 700 m of the mall: +0.3 by day, +0.5 at night (the casino);
- within 450 m of the club, at night: +0.4;
- a park: +0.25 by day;
- a beach: +0.35 by day, −0.35 at night.

**Live extras (bucket `bn`).** These are capped at min($8k, $2,500 × hours since the last collect) (`BZBNHR`), so a crash farm, frequent collects or two tabs cannot outrun about $2.5k/hr of extras. They stop at the 10 h cap:
- Race crowd: while a race lobby or race is running, read from `window.__race`. Stands and lots within 600 m of its start or finish line earn +60% of their rate; other lots earn +30%. It is credited once a second and flushed to the save every 10 s.
- Repair bay: your own crash earns $150 × level multiplier. This comes through a `hit(s)` wrapper, with s ≥ 5, in a car, and a 1.5 s cooldown. A traffic wreck earns $80 × level multiplier, through a `wreckNpc(n)` wrapper.

## Save keys and their classes

### `dd-biz`: STATE, newer wins
`{ v, ts, o: { id: { lv, ad, at, bid } } }`
- `lv` is the level (0..4), `ad` is the add-on bought, `at` is the time it was bought, and `bid` is the buy id.
- `ts` is bumped on every write; a sync layer should keep the higher `ts`.
- Ids that are not registered yet (later blocks) are kept on load and save.

### `dd-bizc`: MONEY-LIKE, device-local
`{ v, b: { id: { lc, seg, bank, bn } }, paid: [last 120 ids], n }`
- `lc` is the last collect (Date.now() ms), `seg` is the start of the current level, `bank` is income banked at an older level, and `bn` holds the live extras.
- `paid` holds the collect ids `id + ':' + lc` and the sale ids `'s:' + id + ':' + at`.

### How the money moves
- **Pending income.** Pending = `bank + bn + max(0, ∫ (rate × BZLV[lv] − upkeep × BZUPK[lv]) dt)` over `[max(lc, seg), min(now, lc + 10 h)]`. It is summed in 1-minute cells fixed to the absolute clock, so every tab and every reload gets the same number, and it keeps building while the game is closed. There is no per-frame accumulator.
- **Fresh reads.** Every buy, upgrade, add-on, sale and collect re-reads both keys from localStorage. Nothing is cached in memory, so a second tab is never stale. Each one writes the save first and only then calls `addCash`, the existing spend path, once.
- **Collect.** A collect works only in person. It saves the paid id and the new `lc`/`seg` (and clears `bank`/`bn`), then calls `addCash(pending)`. A double tap, a reload or a second tab pays 0. So does putting an old record back: that collect id is already paid.
- **Upgrade.** An upgrade banks the old level's income first and then restarts `seg` at now. This means a later upgrade never pays retroactively.
- **Buy.** Buying starts the clock at now (no free income). A re-buy after a sale starts from zero. Buying something you already own is refused, so it is recorded once.
- **Sell.** Selling refunds 50% of the price plus upgrades plus the add-on, once (the sale id is saved first).
  - If you sell while standing at the business, it collects first.
  - Selling remotely loses the uncollected income. The panel warns on the second tap.
  - Sell needs two taps.
- **Ownership on a device with no clock.** If you own a business (by `dd-biz`) but this device has no clock for it (another device, or a cleared key), the clock starts now. Nothing is back-paid (`bzAdopt`, checked every 5 s).
- **dd-cash.** I never write `dd-cash` myself, and nothing of mine runs on pagehide.
- **Presence.** None added.

### Behaviour change to flag: a `storage` listener for `dd-cash`
I added one `storage` event listener for `dd-cash`. When another tab changes `dd-cash`, this tab adopts the new value into `MONEY.v` and the HUD.

**Why.** The existing `vkFlush` writes this tab's `MONEY.v` to `dd-cash` on pagehide. In the two-tab test, money collected in tab A was wiped when tab B reloaded, because B wrote its stale value over A's. This listener is a new line rather than an edited one, and it affects all systems.

**What to check.** Look at this at merge time. If it is not wanted, remove it, and `t/tabs.js` "tab B reloaded" will fail. That failure is the pre-existing bug coming back.

**4-player harness.** I checked whether this sync breaks the 4-player harness. It does not: `ag_play4/h4.js` gives each player a new browser context, so their localStorage, and their cash, stay separate.

## Wrapped functions

All are reassignments in the block, so no shared line is edited. Most are blocking guards or prompt glue:
- `hit` (your crashes, for the repair bay);
- `wreckNpc` (traffic wrecks);
- `drawMap` (map markers);
- `fiBusy` (busy while our panel is open, so the fishing prompt and the UFO block's `_fiBusy0`/ufBusy see it);
- `fiYield` (fishing yields to our prompt);
- `jbFrame` and `rcFrame` (their prompts are hidden while our panel is open);
- `msHorn` (no horn from D-pad up at our prompt or in the panel);
- `readInput` (the pad: D-pad up at the prompt; in the panel the D-pad moves, A presses, B closes; driving input is held while the panel is open);
- `morphFrame` (`bzFrame` runs each frame).

There is also a capture-phase `keydown` listener and a `storage` listener (see above).

**Busy rule (`bzBusy`).** It returns true for any of:
- `msBusy()`;
- dead;
- `RIDE`;
- the fish block's own `fiBusy` (jobs run, Jobs/Haul/race panels, race entry, vault);
- `FI.st > 0` (rod out);
- the UFO block's camera, board, card or market.

**Prompt priority.** Our prompt yields to the job, race and UFO prompts, the fish block's non-fishing prompts (markets, the dig), the ocean, the shops and the `FIPROMPTS` list. The plain Fish prompt yields to ours, so at the beach stands, Collect shows even when you face the water (`t/world.js`).

**Per-frame cost.** The prompt, the map labels and the live step read the saves through a 1 s display cache (`bzView`, `bzPendV`). Every mutation reads fresh. The panel's redraw signature leaves out the pending amount (it refreshes every 20 s), so a button is not replaced while you are tapping it.

## Controls

- **On site** (stand within 4.5 m on foot, or a slow ground vehicle within 9–10 m). The prompt `#bzP` offers one of two things:
  - "Collect · name · $X": collects there.
  - "name for sale · $X": opens the panel with Buy focused.

  It is triggered by **F**, **D-pad up** (auto-drive stays off, no horn) or **a tap** on the prompt (touch).
- **Panel** `#bzPan`. Opened with **O**, the **Business** button in the menu (`#tMenu`, from JS), or the prompt.
  - Each row shows the pending $, a cap bar ("cap in 6h 12m"), the level, the current $/hr and the add-on.
  - The buttons are Collect (only when you are there), Upgrade $, the add-on $, Sell $ (two taps) and Buy $.
  - Keys: arrows/WASD move, Enter/Space press, Esc/F/O close. Pad: D-pad, A, B.
  - Close sits in a sticky bottom row (like `#jbPan>.jbRow`). The panel is `data-dock`, so the V117 phone docking applies.
- **Map.** Owned sites are gold circles with a $; for sale is a dark circle in the kind's colour. On the big map they are labelled with the pending $.
- **Touch menu.** The touch menu now scrolls when its rows outgrow the screen. At 568×320, with Business added, it has 7 rows and the last row ended below the screen until the scroll was added. With v126's 13 buttons the 7th row (Races) should already have overflowed, but I measured that on my build only, not on v126.

## Draw calls

Static sites are merged per group with the shared `propMat` and no shadows:
- downtown: 4 sites in 1 mesh;
- South Beach;
- North Beach;
- the Speedway.

A group is hidden more than about 420 m past its extent. Measured: +0 away from all sites, and +1 at each site. There are 1,632 triangles in total.

Businesses registered later get their own group mesh on the next frame. Moving ones (with `pos` as a function) draw nothing; their block draws them.

## Tests (`t/`, Playwright; run with `FILE=/abs/index.html node t/<x>.js`)

`bh.js` is the harness, built on `ag_jet/h.js`. It mocks `Date.now` to the virtual clock `window.__vt` from an init script, so the clock survives reloads and two tabs can share it.

| test | checks | result |
|---|---|---|
| flow.js | the extras' hourly bound (a 60-crash farm stops at $2,500/hr; crashes right after a collect earn 0); buy (prompt → panel → Enter), recorded once, accrual 1 h / 2 h, the 10 h cap (same at 11 h and 30 h), upkeep = gross − 10 × $90, collect by F, paid id + clock saved before dd-cash, double tap, reload, away = no collect, upgrade banks the old level, repair bay crashes (+150, cooldown, NPC +80), race crowd at the Speedway lot, sell 50% once, re-buy from zero, panel rows, map marker | ALL PASS (36) |
| wx.js | heat/rain/storm/fog ratios for ice cream and hot dogs, night, parking surge, casino at night, car wash in rain, after-rain ×2 (real schedule), crowds, the 1 h integral under each forced spell, the mid-level range | ALL PASS (12) |
| tabs.js | two tabs, one profile: same pending, A collects, B pays 0 (API, F, again), dd-cash untouched, B reload shows A's cash, sell once across tabs, old record restored = no pay | ALL PASS (10) |
| busy.js | rod out, taxi run, Jobs panel, Haul panel, race entry, UFO board, viewfinder, photo card, map: no prompt, no collect, no panel, O does nothing, the prompt comes back; our panel open hides the newsstand prompt, makes fishing busy and silences the horn, while its own Upgrade still works; yield order | ALL PASS (24) |
| phone.js | 844×390, 568×320, 390×844, touch: prompt on screen, 44 px, clear of the HUD and controls, a tap collects; Business menu button reachable; panel on screen; Close (sticky) and the last row tappable with 12 rows; screenshots in t/shots | ALL PASS (39) |
| draw.js | +0 away, +1 at each of the 7 sites, 1 shared material, no shadows; screenshots | ALL PASS (10) |
| pad.js | gamepad: in a car at the wash D-pad up collects and auto-drive stays off; on foot it collects with no horn, a second press pays nothing; for sale it opens the panel on Buy; D-pad focus; driving input held; A buys; B closes; keyboard O, arrows, Esc | ALL PASS (14) |
| api.js | register API: unknown ids kept, bad defs refused, a throwing or wild rate clamped, a moving food truck (pos function) accrues, prompts where it is, collects at its new spot; late registrants get a mesh; panel lists them; ownership without a device clock starts now | ALL PASS (13) |
| world.js | each site: dry, off streets, clear of solids/boxes, ≥ 25 m from depots, newsstand, market docks, race starts and grids, fishing spots, ATMs; our prompt shows at all 7 (beaches also facing the water, with no Fish prompt over it) | ALL PASS (18) |

**Regressions.** The existing suites were run on `ag_biz/index.html`. Copies were run from `scratchpad/regr/` so their screenshots stayed out of the other agents' folders. See the results below.

All of these were run on the final `index.html` (md5 e0806113…), one suite at a time:

| suite | results |
|---|---|
| ag_ufo | busy 23, drawcalls 6, inputs 41, market 16, more 12, phone 63, photo 30, pickup 16, sched 16: **all pass** |
| ag_jobs | flow 47, horn 5, merged 7, mp 9, phone 22, reload 24: **all pass** |
| ag_fish | api 12, flow 49, inputs 28, mp 14, phone 36, world 43: **all pass** |

My own 9 suites were also rerun on that same build: 176 checks, all pass.

## The `window.__biz` register API (for the food truck, mall units and billboards)

Register from a later block at boot time or later. The panel, prompt, map, accrual, cap, upkeep, buy, upgrade, sell and collect all work with no further code.

```js
window.__biz.bizRegister({
  id: 'truck',                 // /^[a-z][a-z0-9_-]{1,23}$/, unique; the key in dd-biz / dd-bizc
  name: 'Food truck', where: 'wherever you park it',
  kind: 'truck',               // free text (built-in kinds ice/dog/wash/lot get built-in meshes)
  price: 20000,                // clamped to 100..5e6
  upkeepPerHr: 150,            // × BZUPK[level]
  ratePerHr: ms => 1100,       // $/hr at level 1 at time ms (Date.now() ms, may be in the past: keep it PURE, a function of ms only).
                               // Multiplied by BZLV[level]. Throws count as 0, the result is clamped to 0..1e5.
                               // Helpers: __biz.bzWx(ms) (weather incl. forced), bzNight(ms), bzAfterRain(ms), bzCrowd(def, ms).
  pos: () => ({ x, z, yaw }),  // or a plain {x, z, yaw}. A function = it moves: no built-in mesh, prompt follows it.
  rad: 4.5, radCar: 9,         // collect radius on foot / in a slow ground vehicle
  col: '#7ee04b',              // map and list colour
  grp: 'mygroup',              // static sites with the same grp are merged into one mesh
  build: (gb, pos) => {},      // optional: add your geometry to the shared GB (propMat, vertex colours); mesh: false to draw nothing
  addon: { id: 'x', n: 'Menu board', price: 5000 },   // optional one-off add-on (shown as a button; id 'repair' gets crash income)
  info: ms => 'parked at the races',                  // optional extra text in the panel row
  blurb: 'shown on the for-sale row' });
```

**Other exports:**
- Reads:
  - `bzState()` (STATE) and `bzLocal()` (MONEY-LIKE): fresh reads;
  - `bzCalc(id, now)` returns `{ owned, pend, cap, capAt, lv, ad, rec }`;
  - `bzPending(id, now)`;
  - `bizList()`.
- Mutations (each pays or charges once):
  - `bzBuy(id)`;
  - `bzUpgrade(id)`;
  - `bzAddon(id)`;
  - `bzSell(id)`;
  - `bzCollect(id)`: in person and not busy only.
- Live-only income: `bzBonus(id, $)` adds to the capped `bn` bucket (at most `BZBNHR` = $2,500 per hour since the last collect, and $8k in all). Use it for things like "the truck is parked at a live race", credited while online.
- State and UI: `bzBusy()`, `bzHere(id)`, `bzPanel(on, focusId)`, `BZ` (state; `BZ.pan` is the panel-open flag that the busy guards should check).

**Notes for the next agent:**
- **Mall units.** These will need robbery and SafeHaus. Use `bzBonus` for event income. For a robbery loss, take from `bn`/`bank` with the same fresh-read, save-then-act pattern. Do not touch `lc`, or the cap timing breaks.
- **Billboards.** Other players buying ads for their own businesses needs presence. Chain it through the `netSend` proxy like `jb`, and keep it tiny.
- **Food truck at crowds.** Live crowd income should go through `bzBonus`. Its static `ratePerHr` should not depend on where the truck currently is (it must stay pure over past times).
