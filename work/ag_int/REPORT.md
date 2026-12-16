# ag_int: V127 integration of the business block (ag_biz) and the food truck (ag_truck)

**Build:** `python3 ag_int/apply.py [m127.html] [ag_int/index.html]`. The defaults are `../m127.html` and `index.html`.

The script inserts `src/glue.js` (90 lines) right after the truck block's last line (`... setCar: i => setCar(i), netUpdate: dt => netUpdate(dt) };`) and before `const _sjUpdateMissiles = updateMissiles;`. It asserts:
- that combined anchor appears exactly once;
- the truck's end line appears exactly once;
- the order is `window.__biz`, then `window.__truck`, then the anchor;
- the glue is not already there.

No shared line, block source, m*.html or v*.html file was edited. Every hook is a function reassignment, a new listener or one new `<style>`. The result is `ag_int/index.html` (md5 `844621f5…`, 1.65 MB, and its script compiles).

**Tests:** these are in `ag_int/t/`. A baseline run on `m127.html` writes its screenshots as `m127-*.png`, so it does not overwrite the glue build's shots. `ih.js` is a harness on its own (pages on any file, a mock room, `Date.now` tied to the virtual clock, and a reload that keeps the clock). Run them with `FILE=/abs/page.html node t/<x>.js`. Screenshots go to `t/shots/`.

## Results by check

| check | test | m127.html (no glue) | ag_int/index.html |
|---|---|---|---|
| 1 truck parked at a business site | t/park.js | 21 FAIL, 16 PASS | ALL PASS (37) |
| 2 mixed-version room (v126 + new) | t/mp.js | ALL PASS (9) | ALL PASS (9) |
| 3 import / fresh-device payouts | t/imp.js | 4 FAIL, 12 PASS | ALL PASS (16) |
| 4 cross-tab dd-cash listener | t/cash.js | 2 FAIL, 5 PASS (the vault part is skipped: m127 has no `vkAnswer` export) | ALL PASS (9) |
| 5 touch menu scroll | t/menu.js | 10 FAIL, 6 PASS | ALL PASS (16) |

### 1. Truck parked at a business site

**Before the glue, on m127.** The truck was owned and stopped inside lot_mall, with $864 pending:
- **Two prompts.** `#bzP` and `#ftP` were both shown in the same spot. Neither yield function knew about the other block's prompt.
- **F always collected.** The biz capture listener is registered first and calls `stopImmediatePropagation`, so F could never open the truck's window at a shared site.
- **D-pad up did two things.** It collected *and* opened the serving window: the truck's `readInput` wrapper runs `ftDo()` and then calls the biz wrapper, which has its own edge state and runs `bzDo()`.
- **A tap hit whichever button was on top**, which was `#ftP`.
- **O or the Business menu button opened the business panel over the open truck panel.** `bzBusy` never saw `FT.pan`. The reverse case was already blocked, because `ftBusy` goes through the biz `fiBusy` wrapper.
- **The same happened at lot_race and ice_beach.**

The 21 failures include the knock-on effects of these: for example, the truck never opened, so "serving sells" failed too.

**The priority I chose:**
- **In the truck** (stopped, or serving), the truck owns the spot.
- **On foot**, the business owns it while it has something to do (for sale, or at least $100 pending, `GL.min`).
- **On foot with less than $100 pending**, the truck's prompt shows instead. Without this, F next to your own truck would be a dead "Collect · $0" key. The business prompt comes back once $100 has built up.

You can still collect from inside the truck: O opens the business panel, and its Collect button works there.

**After the glue** (park.js, all pass), one prompt shows at each spot, and each of the following does exactly one thing.

*In the truck:*
- F opens the window; F again opens the truck panel; F closes it. None of these collect.

*Panels (never two at once):*
- With the truck panel open, O does nothing and the menu Business button does nothing.
- With the business panel open, the menu Truck button does nothing, and F closes only the business panel.

*Collect while serving:*
- Panel Collect in the truck pays once. The till is kept and serving continues.
- On foot, F collects $864 once, with no panel; the truck prompt then comes back and F opens the truck panel.

*Pad:*
- D-pad up in the truck opens only the window, with no horn. Again opens only the truck panel; B closes it.
- Inside the open truck panel the D-pad only moves its focus: no collect, no second panel.
- Inside the business panel (opened with O in the truck) the D-pad only moves its focus: no truck panel, and the window is unchanged.
- On foot, D-pad up collects once and opens nothing.

*Touch* (844×390, a real `touchscreen.tap`):
- In the truck, a tap opens only the window.
- On foot, a tap collects once.

*Other shared spots:* lot_race and ice_beach show one prompt each way.

**How it works:** the two blocks gate F, D-pad up and the tap on their own `.act`. The glue makes the two `.act` values exclusive, which fixes all three inputs at once.
- `bzYield` uses pure state: the truck's spot and the business's need.
- `ftYield` uses `BZ.act`. That is safe because `bzFrame` runs before `ftFrame` in the same frame (`morphFrame` order).
- `bzBusy` adds `FT.pan`.

**Trade-off:** at a site that is *for sale*, the business prompt always wins on foot. There, the truck's window opens from inside the truck or from the Truck panel.

### 2. Mixed-version multiplayer

**Setup:** three pages in one mock room:
- A on the merged page buys, paints, drives and serves in the truck (presence `c: 'ftruck'`, `ftk: '2f6fd101'` then `…11`).
- B on `v126.html` is the old client.
- C on the merged page is a new client.

**What B (v126) does:**
- **No page errors.** v126's `netBuild` falls back to `CARS[1]` for an unknown id, so A is drawn as a **Coupe** at A's spot (`shots/mp-v126-sees-truck.png`; the player list says "Coupe · 20 m").
- **It redraws A** after A gets out and back in.
- **It ignores the `ftk` key.**

C sees the dressed truck with the hatch open (`shots/mp-m127-sees-truck.png`).

I checked every other place in v126 that looks up the remote car id. Only `ccRemote` (null-safe) and `rcCheck` do. `rcCheck(…, 'ftruck', …)` on v126 returns `false` without throwing (`rcGroundCar(undefined)` is `!!c`).

**Gameplay gap, no error:** a merged-build player who races *in the food truck* has the finish rejected by v126 peers (a `console.warn` on the host, so it is not counted there). New peers accept it. I made no fix, because nothing errors and renaming the id for old peers would break the new ones. **Android 0.9.6 could not be run here.** If its `netBuild` has the same fallback, it behaves like v126. That is not verified.

### 3. Import and fresh-device double payout

I could not find the importer in the page. I simulated an import three ways:
- set the keys, then reload (the virtual clock is kept);
- set the keys live in the same tab (no storage event);
- set them from a second tab (a storage event).

**Fresh device.** `dd-biz` holds lot_mall bought 9 h ago, and there is no `dd-bizc`. All three ways give pending $0, and `lc` is set 2–6 s after first sight. One hour later it pays one hour's income (about $865), not ten. **This already worked on m127**, through the fresh path in `bzCalc` plus `bzAdopt`.

**Fresh device with a truck.** `dd-truck` has `own: 1` and upgrades; there is no `dd-ftill`. The truck is owned, the till is $0, there is no stock, and cash-out pays $0. There is nothing to pay twice: the truck has no sale or refund, and stock and tills are device-local.

**Sell on this device, then an older dd-biz that still owns it** (m127 bugs, fixed):
- **The refund did not pay again at once,** because `'s:id:at'` is in `dd-bizc.paid`. But `bzSell` returned before removing the ownership, so **the sold business stayed owned and kept earning**, on top of the 50% refund.
- **That protection did not last.** `paid` is a ring of 120 ids that collects share. After 125 collects the sale id had fallen out, and selling the restored record **paid $15,000 again**. The loop "sell, import the old save, collect, sell" was bounded only by those 120 collects.

**An imported level change** (m127 bug, fixed). An upgrade to lv 5 bought on another device, imported over a clock that had run 5 h at lv 1 here, repriced those 5 h after the fact: $3,339 became $10,131. Up to 10 h could be repriced.

**Fix:** a device-local `dd-bizg = { v, sold: [sale ids, last 400], lv: { id: the level this device's clock runs at } }`. `glFix()` enforces it at boot, every 5 s (through `bzAdopt`), and before every collect, sell, upgrade and add-on:
- **A business sold on this device that comes back is dropped.** Its sale id is checked against `sold` and against `dd-bizc.paid`, so sales made before the glue are covered. `dd-biz` is saved with a newer `ts`, so the sale also wins the next sync.
- **A level that changed outside a local upgrade** banks what was earned at the old level and restarts the level clock, the same way `bzUpgrade` does.

After the fix, the business does not come back (with reload or live), the refund pays 0 even after 125 collects, and the imported upgrade gives $3,339 → $3,341.

**Action for the coordinator:** add `dd-bizg` to the importer and sync list of device-local keys, next to `dd-bizc`. It must never be imported, synced or max-merged.

**Truck save older than the open till.** An older `dd-truck` with `own: 0` arrives while a $312 till is open. The till is kept (no lock is held, so nothing pays). Once the newer record is back, the till pays once: $312, then $0, then $0 after a reload. **No change was needed.**

**Out of contract, noted only:** if an importer ever restored the device-local keys (`dd-bizc`, `dd-ftill`) from an older copy, their paid lists would go back with them, and old collects or tills could pay again. FUTURE.md says those keys are never imported. Keep it that way.

### 4. The biz block's cross-tab dd-cash listener

**It only adopts.** With a `Storage.prototype.setItem` spy in tab A, tab B setting `dd-cash` to 4321 makes A's `MONEY.v` and HUD read $4,321, and A makes **no write**. A junk value or a removed key is ignored.

**The risk** comes from ledgers that live in memory. The casino keeps its record in `CASREC`, the prize wheel in `WHREC`, and the vault in `VK` (`ans`, `cd`). The base has the line `if (casLoad().open) casSettle(true);`, and `wheelFrame` has a similar line, so **a second tab that boots while a bet or spin is open settles it from storage**. The first tab later settles its own memory copy as well.

- **Before the listener (v126):** the second credit was hidden, because the first tab wrote its stale `MONEY.v` back (last writer wins). `OLD=1 node t/cash.js` shows that v126 pays once.
- **With the listener (m127):** both credits stick. Measured:

  | case | result | correct |
  |---|---|---|
  | $500 roulette bet | ends at **$11,500** | $10,500 |
  | prize wheel spin | ends at **$75,000** | $65,000 |
  | one robbery claim answered by two tabs of the victim (`vkAnswer`) | takes 30% twice: $100,000 → **$49,000** | $70,000 |

  **How these were measured:**
  - The casino and wheel cases run the real boot-settle path in a second tab.
  - The vault case is synthetic: a direct `vkAnswer` call in each tab with a made-up dwell. m127 does not export `vkAnswer`, so its number comes from a test-only copy, `scratchpad/m127_vkexp.html`, which is m127 plus one export line and lives outside `ag_int`.

  These are clearly broken, so I fixed them in the glue. Each settle (`casSettle`, `wheelPay`, `vkAnswer`) now re-reads its key first. It skips a hand, spin or claim that storage says another tab already settled, and adopts the stored record (and the vault's cooldown). A storage event on `dd-casino` or `dd-wheel` does the same at once, so a later write-through from the stale tab cannot restore the open hand. After the fix: $10,500, $65,000 and $70,000.

**Risks I left alone:**
- **Lost update.** Two tabs that both call `addCash` within one storage-event delay still lose one update. This is pre-existing and smaller than before.
- **A frozen background tab** that misses events can still write a stale value from `vkFlush` on `visibilitychange`. This is pre-existing.
- **An import in the same tab** fires no storage event there. FUTURE.md's rule "never write dd-cash on pagehide over an imported value" still depends on the importer setting `MONEY.v` as well.
- **The casino's own paid list does not guard blackjack, roulette or baccarat.** `casSettle` filters the key out and then pushes it back. Only poker checks it. The glue check uses the key in *storage*.

### 5. The duplicate CSS and the touch menu

**The two rules:**
- **Biz:** `.is-touch .tools.open .tmenu`, applied always, with `max-height: 100vh - 64px - safe area`.
- **Truck:** the same selector inside `@media (max-height:520px)`, with `100vh - 92px`.

Both apply at 568×320 and 844×390. The truck's rule comes later in the file, so its max-height wins there (228 px and 298 px). Above 520 px the biz rule applies. Each gives `overflow-y:auto`, and the duplication is harmless.

**The real bug** is pre-existing (v126 has the same line):

```js
document.addEventListener('touchmove', e => { if (!(e.target.closest && e.target.closest('.cars,.tvin'))) e.preventDefault(); }, { passive: false });
```

It cancels every finger drag, so neither rule could actually scroll the menu by touch. On m127:
- **568×320:** Business, Races and Truck could not be reached (scrollTop stayed 0 after 36 drags), so tapping Business or Truck did nothing.
- **844×390:** Truck was cut off.
- **Both sizes:** the long Business (676 px) and Truck (557 px) panels could not be scrolled by touch either.

The blocks' own phone tests passed because they scroll with `scrollIntoView` from JS.

**Fix:** a passive `touchmove` listener on `#tMenu`, `#bzPan` and `#ftPan` stops the event before it reaches the document, but only while that element can scroll. The browser then scrolls it natively. That base listener is the only `touchmove` listener in the file, so nothing else is affected. I also added `overscroll-behavior:contain` on the two panels.

**After the fix, with real touch drags:**
- 568×320: 2 drags reach all 15 entries; tapping Business and Truck opens each panel; both panels scroll.
- 844×390: 1 drag reaches all 15 entries; the rest is the same.

The test uses CDP `Input.dispatchTouchEvent` drags. `synthesizeScrollGesture` scrolls nothing in this headless build, even on a plain page.

**Screenshots I checked** (`t/shots`, all from the glue build):
- `menu-568x320-top.png` / `-bottom.png` (scrolled: Business, Races, Truck visible);
- `menu-844x390-*`;
- `menu-*-bzPan-scrolled.png`, `menu-*-ftPan-scrolled.png`;
- `park-touch-foot.png` (one yellow "Collect · Parking lot · $864" beside the truck);
- `park-touch-truck.png` (one orange "Serving · 0 in line · till $0");
- `mp-v126-sees-truck.png` (v126 lists A as a Coupe and draws a coupe);
- `mp-m127-sees-truck.png` (blue truck with the burger on the roof, listed as Food Truck).

**A cosmetic point, not fixed:** the `.keys` hint now lists two F lines, "F Auto-drive" (the base) and "F At your food truck…" (the truck block).

**Pre-existing, not fixed:** other scrollable panels (for example the jobs and fishing panels) have the same touch-drag problem. I left them alone to keep the change in scope. Adding their ids to the same loop would fix them.

## Fixes (all in ag_int/src/glue.js)

1. **One prompt, one action.**
   - `bzYield`: yields while the truck panel is open, and at the truck's spot when you are in the truck, or on foot with less than $100 pending.
   - `ftYield`: yields to `BZ.act`.
   - `bzBusy`: adds `FT.pan`.
2. **Imports.** The device-local `dd-bizg` (sold tombstones and the per-business clock level), enforced by `glFix()`.
3. **Memory ledgers versus the dd-cash listener.** `casSettle`, `wheelPay` and `vkAnswer` re-read storage before paying. Storage events on `dd-casino` and `dd-wheel` are adopted.
4. **Touch scrolling** of `#tMenu`, `#bzPan` and `#ftPan`.

## Functions wrapped (reassignment, each calls the original)

- **Biz block:**
  - `bzBusy`, `bzYield`;
  - `bzAdopt` (glFix before and after);
  - `bzCollect`, `bzUpgrade`, `bzAddon`, `bzBuy`, `bzSell` (glFix first; `bzSell` also refuses a dropped record and records the tombstone);
  - the `window.__biz` entries were re-pointed to the wrappers.
- **Truck block:** `ftYield` (and `window.__truck.ftYield`).
- **Base:**
  - `casSettle`;
  - `wheelPay` (and `window.__drive.wheelPay`);
  - `vkAnswer`.
- **New listeners:**
  - `storage` for `dd-bizg`, `dd-casino` and `dd-wheel`;
  - passive `touchmove` on `#tMenu`, `#bzPan` and `#ftPan`.
- **New style:** `#glCss`.
- **New export:** `window.__int` (`GL`, `glTruckSpot`, `glBizWants`, `GLK`, `glRd`, `glFix`, `casSettle`, `vkAnswer`, `glCasDone`, `glWhDone`).
- **New save key:** `dd-bizg` (device-local, never synced or imported).
- **Presence:** nothing added.

## Test results on ag_int/index.html (md5 844621f5…)

I ran copies of the suites from `scratchpad/regr_int/`, so the other agents' `t/shots` folders were not overwritten. They were run one at a time.

| suite | results |
|---|---|
| ag_biz/t | api 13, busy 24, draw 10, flow 36, pad 14, phone 39, tabs 10, world 18, wx 12: **all pass** |
| ag_truck/t | busy 30, buy 24, demand 17, drawcalls 8, fish 14, mp 19, pad 13, phone 51, serve 27, till 24: **all pass** |
| ag_ufo/t/busy.js | 23: **all pass** |
| ag_jobs/t/horn.js | 5: **all pass** |
| ag_int/t | park 37, mp 9, imp 16, cash 9, menu 16: **all pass** |

**Extra suites for code the glue wraps outside the two blocks** (casino, wheel, vault, touch). I ran each on both builds:

| suite | m127.html | ag_int/index.html |
|---|---|---|
| ag_play4/t5_bj.js (4 players at blackjack, disconnects mid-hand) | 11 pass | 11 pass |
| ag_play4/t7_vault.js (vault robbery, disconnects) | 15 pass | 15 pass |
| ag_games/t inputs, phone, play | 36, 26, 39 pass | 36, 26, 39 pass |
| ag_games/t/engine.js | 15 pass | 1 fail, then 15 pass on 3 of 3 reruns |
| ag_ui/uiprobe.js (all UI states at 5 viewports) | 0 failures | 0 failures |

The engine.js failure is its Monte Carlo slot-return check (40,000 `Math.random` spins, 0.9115 against 0.952 ± 0.04). It is statistical noise: the glue does not touch the slots.
