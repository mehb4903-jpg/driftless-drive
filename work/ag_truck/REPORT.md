# ag_truck: the food truck (FUTURE phase 4)

Files:
- `src/truck.js`: the block (about 420 lines, 50 KB). Its header is `V127 the food truck`.
- `apply.py`: inserts the block into `w/v126.html` and writes `index.html`.
- `index.html`: the built page (1.6 MB).
- `t/*.js`: the tests. `t/shots/` holds the screenshots.

## Anchor
The block goes in **before `const _sjUpdateMissiles = updateMissiles;\n`**. `apply.py` checks three things:
- the anchor appears exactly once;
- it comes after `window.__race = {` and `window.__ufo = {`, so it sits after the V124 race block and the V126 UFO block;
- the base does not already contain `dd-truck` or `window.__truck`.

The anchor is far from `window.__drive = {`. The parallel agent inserts before the V126 header, so our edits do not touch the same lines.

No shared line is edited. All hooks are function reassignments made at block load, plus one additive CSS rule.

## What it does
**Buying**
- The truck costs **$45,000**.
- You buy it from the new **Truck** menu button, or at Velocity Motors (mall) under "Secret rides".
- It is a CARS entry `ftruck` (a box truck, mass 1.6, vmax 38, hidden from the garage list).
- Once you own it, it gets its own Garage card. "Drive it" sits in the panel.

**Customizing (Truck panel)**
- **Paint:** 8 colours at $400 each. Paint works by swapping the body geometry, which uses the same vertex-coloured `carMat`.
- **Menu:** tacos $38, burgers $44, fish & chips $52, ice cream $30. You cannot empty the menu.
- **Roof prop:** burger, hot dog, fish or cone, $2,000–2,500 each. They are built from primitives and merged into one mesh. Props you own are kept.
- **Upgrades** (3 levels each):

  | Upgrade | Effect | Prices |
  |---|---|---|
  | Grill | service 7.0 s → 3.9 s at level 2 | 6k / 15k / 32k |
  | Fridge | stock cap 30 → 105 per item | 4k / 10k / 24k |
  | Speaker | arrivals ×1.3 per level, longer queue | 5k / 12k / 28k |

**Serving**
- To open the window, stop the truck (under 1.5 m/s), or stand within 6.5 m of it while it is parked. Then press **F**, **D-pad up**, or tap the **prompt**.
- Customers walk up, queue at the hatch, and buy over time. They give up after 45 s.
- Customers are drawn as one InstancedMesh.
- The window closes, and the till is cashed out, when you:
  - drive off (more than 5 m);
  - walk more than 30 m away;
  - are wrecked;
  - start a job run or enter a race.

**Demand**
- Formula: `5/min × crowd × weather × (1 + 0.3 × speaker)`.
- Crowd (capped at 5):

  | Place | Crowd |
  |---|---|
  | Downtown | 1.2 |
  | Out of town | 0.8 |
  | Race start or finish line, while that race is in its lobby or running | +2 |
  | Casino door at night | +1.5 |
  | Mall door | +0.8 |
  | Crash scenes: each wreck within 100 m in the last 2 minutes | +0.6, max +1.5 |

- Busy spots also add a price surge (up to ×1.6) and bigger orders.
- Weather:
  - rain 0.55–0.6, storm 0.35–0.4, fog 0.85;
  - ice cream is hit harder in bad weather;
  - a heat wave raises ice cream ×2.6 and lowers the others slightly.
- Crowd spots appear on the map through the `drawMap` wrapper, which also adds the truck marker.

**Ingredients (the money sink)**
- Restocking costs per portion: taco $9, burger $11, fish $13, ice cream $6. `pay()` is taken before stock is added.
- **HAUL fish** can be turned into premium fish & chips lots, each with its own portion count and price.
- `haulTake(id)` removes the fish from HAUL **before** the lot is saved, and there is no way back.

**Earnings**, measured on the virtual clock in `t/serve.js`:

| Setup | $/min |
|---|---|
| No upgrades, downtown, sun | about 246 |
| Mid upgrades (2/2/2) | about 423 |
| Maxed | about 500 |
| Mid upgrades at a race line | about 1,536 |
| Every multiplier stacked | about 1,711 |

Restocking takes about 25% of revenue.

## Save keys and their classes
| Key | Class | Contents |
|---|---|---|
| `dd-truck` | STATE, newer wins by `t` | `{v, own, col, menu[4], prop, pr (props owned, bitmask), up[3], drv, t}`. A `storage` event adopts a newer copy. |
| `dd-ftill` | money-like, device-local, pay-once | `{v, st[4] stock, fish[{id,n,left,p}], open{tillId:$}, paid[last 80 ids], tot, n}` |
| `dd-ftlock` | lock heartbeat | Used **only** if `navigator.locks` is missing. |
| sessionStorage `dd-ftab` | per-tab id | Used for till ids and the lock. |

**How a cash-out pays once**
1. Re-read `dd-ftill`.
2. Move every open till id into `paid` and delete it from `open`.
3. **Save first.**
4. Call `addCash` once.

A till that has already been paid is never paid again.

**Two tabs**
- Because localStorage can be stale between tabs, only the tab that holds the Web Lock `dd-ftruck` writes anything money-like: sales, restock, fish and cash-out.
- The other tab's panel says "open in another tab".
- The lock is dropped when a tab is hidden and not serving.

**Other save rules**
- Nothing in this block writes on `pagehide`, and it never writes `dd-cash`. (The base's own `vkFlush` writes dd-vault and dd-cash on pagehide. That is pre-existing.)
- When the game starts with an unpaid till from a previous session, a toast offers to cash it out.

## Presence
- `ftk` is an 8-character string: `'rrggbb' + serving(0/1) + prop(0..4)`. It is **18 B** including its key.
- It is sent only while you drive your own truck, through a `netSend` proxy built once per room (the jb/fh/rc pattern). The key `ft` was avoided because it is the outfit key.
- Receivers check it against `/^[0-9a-f]{6}[01][0-4]$/`. A remote `ftruck` is repainted and given the prop and the open hatch. A bad value falls back to stock paint with no prop.
- The test measured a peak presence of 734–762 B in total.

## Wrapped functions
Each wrapper is a reassignment that calls the original:
- `setCar`
- `readInput`
- `msHorn`
- `morphFrame` (runs `ftFrame`)
- `drawMap`
- `netSend`
- `netUpdate`
- `msStock` (Velocity Motors row)
- `fiBusy` (true while our panel is open)
- `fiYield`
- `ufYield`
- `nwCam` (refuses while our panel is open)
- `jbFrame`
- `rcFrame` (null `JB.act`/`RC.act` while our panel is open)

**Busy guards**
- Our prompt and panel hold back while any of these is true: `msBusy()`, the original `fiBusy()`, fishing, dead, riding, or a UFO camera or panel.
- Our prompt gives way to every other prompt, except the fishing-spot prompt, which gives way to ours.
- One capture `keydown` listener is used only while our panel is open, or for F at our prompt.

## Controls
- **Keyboard:**
  - **F** at the truck opens the window; F again opens the panel.
  - In the panel: Esc, F or Backspace closes it; arrows or WASD move the focus; Enter or Space clicks.
  - A `.keys` hint line is added.
- **Pad:**
  - **D-pad up** at the prompt does the same as F.
  - In the panel: D-pad moves the focus, A clicks, B closes.
  - While serving in the truck, the handbrake holds whenever there is no throttle.
  - The horn is silenced near our prompt.
- **Touch:**
  - the `#ftP` prompt button;
  - menu → **Truck**;
  - the panel's sticky row (Close window / Close) stays reachable at 844×390 and 568×320.
- **Pre-existing bug fixed:** at 568×320 the touch menu overflowed, and the Races entry was already off-screen in v126. A scroll rule was added: `@media (max-height:520px){.is-touch .tools.open .tmenu{max-height:calc(100vh - 92px);overflow-y:auto}}`.

## Draw calls (t/drawcalls.js, t/mp.js)
| State | Draw calls |
|---|---|
| Driving the truck (decoration and prop merged into 1 mesh) | +1 |
| Serving (+ hatch/awning/menu board mesh, + queue InstancedMesh) | +3 |
| Window closed | +1 |
| Far away | +0 |
| Remote truck (dressed and serving) | +2 |

None of these meshes casts shadows.

## Tests
Run with `FILE=<abs path to index.html> node t/<name>.js`.

| Test | Result | Covers |
|---|---|---|
| t/buy.js | ALL PASS (24) | buy, paint, menu, prop, upgrades, everything persists across a reload, Garage card, Velocity Motors |
| t/serve.js | ALL PASS (27) | serving on the virtual clock, queue, grill/fridge/speaker effects, earnings |
| t/demand.js | ALL PASS (17) | crowds at race line, casino at night, mall and crash; weather via `__wx.wxForce`: ice cream share 24% in sun vs 54% in heat, 60 orders in sun vs 30 in rain |
| t/fish.js | ALL PASS (14) | HAUL fish become premium lots and leave HAUL; refused when not owned or no lock |
| t/till.js | ALL PASS (24) | pays once across a reload and across two tabs; no pagehide writes of our keys |
| t/busy.js | ALL PASS (30) | msBusy, fiBusy, UFO camera, jobs, races, shops, dead |
| t/phone.js | ALL PASS (51) | 844×390 and 568×320, plus screenshots |
| t/drawcalls.js | ALL PASS (8) | draw calls |
| t/pad.js | ALL PASS (13) | gamepad smoke test |
| t/mp.js | ALL PASS (19) | presence |

`t/smoke.js` is a development helper that prints state. It is not a test.

**Regression suites run against `index.html`:** all pass, 21 of 21 files.
- ag_ufo: busy 23, drawcalls 6, inputs 41, market 16, more 12, phone 63, photo 30, pickup 16, sched 16
- ag_fish: api 12, flow 49, inputs 28, mp 14, phone 36, world 43
- ag_jobs: flow 47, horn 5, merged 7, mp 9, phone 22, reload 24
