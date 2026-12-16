# ag_stock: FUTURE phase 5 (the coast stock market)

Files: `src/stock.js` (one block, 303 lines), `apply.py` (build), `index.html` (built from `../v128.html`, 1755727 bytes), `chk.sh` (syntax check), `t/*.js` (tests, harness `t/sh.js` on top of `ag_mall2/t/mh.js` / `ag_play4/h4.js`), `t/all.sh` (runs every test twice), `t/shots/` (screenshots).
Build: `cd ag_stock && python3 apply.py && bash chk.sh`. v128.html is not modified; no shared line edited; no git, nothing published.

## Anchor
The block goes right after the V128 mall2 export statement, i.e. after
`  probe: { roadX, hwAt, halfOf, bridgeAt, terrainH, groundAt, inCity, riverDist, fiOut3, OC_EARTH } };` (the last line of `window.__mall2 = { ... };`)
and before `const _sjUpdateMissiles = updateMissiles;`. apply.py asserts: the combined anchor occurs exactly once, the mall2 tail line once,
order `__biz` < `__truck` < `__int` < `__mall2` < anchor, no `window.__stock` before, exactly one after.
The block must come after mall2 because it wraps `bzBusy` after mall2 did, and its busy rule (`_skBz0`) includes mall2's panel and raids.

## Companies (neutral names; the block has no "Rampage" or "Chaos Coast" anywhere, checked by price.js)
| ticker | name | tied to | base price |
|---|---|---|---|
| VLM | Velocity Motors | the car dealer (name used in code): crashes sell cars | $120 |
| CGC | Coastline Gaming | runs the casino: big wins cost it | $85 |
| HRT | Harbor Retail Trust | owns the mall: robberies and shoplifting hurt | $60 |
| SBP | Seaboard Petroleum | coast oil: heat and storms | $140 |
| CIN | Coast Insurance | storms and UFO abductions mean claims | $95 |
| CGM | Caldera Gold & Mining | gold under the old volcano | $45 |

## Design: one shared market, no presence
- **Price = pure function of the shared clock.** Tick k = floor(NET.now() / 60 s); `NET.now` is `Date.now` in the game (the weather uses the same clock).
  `log price = base walk + event term`, clamped to 0.4x..2.6x the base and rounded to cents.
  - Base walk: seeded, smooth value noise in 5 octaves (8 min, 45 min, 4 h, 1 day, 1 week; amplitudes 0.012..0.14) per company. O(1) for any tick, no history to replay, bounded by construction.
  - Event term: `E(k) = sum over j < 180 of signal(k-j) * 0.98^j` (half-life ~34 min), times 0.01, clamped to ±0.35. Computed by direct summation every time, so a price never depends on which window or cache produced it (no recursion drift between pages).
- **Event signals come only from shared schedules**, so they are the same for every player:
  - the weather schedule `wxAt(ms)` (never `WX.k`, never the forced weather): rain / fog / storm = crash weather (VLM up); storms = claims (CIN down) and shut rigs (SBP up); heat sells fuel (SBP up) and ice cream at the mall;
  - the UFO schedule (`ufEvent` / `ufOn`): an abduction visit is a claim on CIN;
  - seeded one-off events on the clock (`SKEV`): highway pile-ups (VLM +), casino jackpots (CGC −), mall shoplifting waves and armed robberies (HRT −), volcano tremors / venting (CGM +) and empty surveys (CGM −), rig repairs (SBP +). They show in the panel's "Coast news".
  - There is no volcano in the game yet; the gold events are this block's own seeded volcano schedule. Phase 6 can line its eruptions up with `window.__stock.skEvents('erup', a, b)`.
  - Street races are hosted by players (no shared schedule), so races are not in the price.
- **Your own doings never move the price.** Your wrecks (`wreckOut`), casino payouts of $10k+ (`casCash`) and mall raids / shoplifted tills (read from mall2's `dd-mallr` ledger) only nudge a small local "your view" number per company, shown separately ("not in the price"), plus a news line marked "your view only". So the pump is exactly 0: your actions cannot raise the price you sell at at all, let alone by more than the fee (trade.js checks it through the real hooks).
- **Trading:** at the current tick's shared price; fee 1.5%, minimum $10, on every buy and every sell (a money sink); at most 2,000 shares per company; a sale that would push cash over 999,999,999 is refused. Largest possible position at the cap is 2,000 x 2.6 x the sum of base prices = ~$2.8M, far under 1e9.
- **Dividends:** every 4 h each company may pay (seeded 45% chance, 0.2–0.6% of the price at the period start) on the **fewest** shares held through that whole period, so shares bought mid-period earn nothing for it (no dividend capture). Paid once per id `d:CO:period`, at most 6 periods caught up.
- **Value charts:** a 90-minute sparkline per company and a 90-minute chart of your holdings' value (2D canvases in the panel).
- **Ticker:** one 3.4 m plane with a 1024x64 CanvasTexture on the downtown newsstand kiosk roof, facing the street, scrolling the six prices. Visible only within 140 m (+1 draw call there, +0 elsewhere).

### Balance and known limits (for the coordinator)
- The base walk is bounded and mean-reverting, so patient buy-low/sell-high pays. A 90-day simulation (price.js) of "buy 2,000 at ≤ 0.85x base, sell at ≥ 1.15x base" on all six made **~$70k per week** with up to ~$0.93M tied up (18 round trips in 90 days, fees included). That is about 7%/week on the capital, well below a mall unit (~$1k/hr for $40k). Tighten with `SKMAX`, `SKFEE` or the octave amplitudes if this is too generous.
- Prices are deterministic from the clock, so someone who reads the code can predict them. The position cap bounds what that is worth (the strategy above is close to the best a patient player gets).
- Device-clock tampering: a clock more than 2 min behind the last trade/dividend time (`seen`) cannot trade. A clock moved forward can trade at future prices (same class as every other `Date.now` system in the game); after that, `seen` is in the future and trading stays locked until real time catches up. A brand-new save with a backdated clock can buy at past prices once.

## Save keys
| key | class | shape | rules |
|---|---|---|---|
| `dd-stocks` (new) | **MONEY-LIKE, device-local, never synced/imported** | `{v, h:{CO:shares}, cb:{CO:cost}, lo:{CO:[period, fewest]}, tx:[trade ids], dp:[dividend ids], seen, fee, dv, log}` | every write is a fresh read-modify-write inside the Web Lock `dd-stocks` (V129: with no Web Locks and storage shared between tabs, every trade and dividend is refused; see REPORT129.md), with `dd-cash` adopted from storage first. **Buy:** the new position and its id are saved, then `addCash(-cost)`. **Sell:** the smaller holding and the sale id are saved, then `addCash(+net)`. **Dividends:** the ids are saved, then `addCash`. Each pair runs in one synchronous task, so a reload cannot split it. Ids dedupe double taps; one order in flight per tab. Bounded lists (200 trades, 400 dividends, 12 log lines); junk is dropped on read. |
| `dd-stockn` (new) | cosmetic, device-local | `{ls:{CO:[view, t]}, news:[[t, text]]}` | your local "view" (decays, half-life 30 min) and your own news lines. Never money, never in a price. Kept apart from `dd-stocks` so a cosmetic write can never put back stale holdings. |
| `dd-cash` (existing) | money | | read (adopted) before every money step; written only through `addCash`. No `pagehide`/`unload` handler in this block. |
| Web Lock `dd-stocks` | | | serialises money steps across tabs. |

**Coordinator action:** if any save export/transfer/cloud-import path is added or exists in the merge, add `dd-stocks` (and `dd-stockn`) to its never-import list, like `dd-mallr`.

## Presence
None. The market needs no network: every client computes the same prices from the clock (mixed.js: A and C see identical prices; A's presence keys are unchanged versus a v128 client, 48 keys, peak 779 B).

## Wrapped functions (reassignment only)
`bzBusy` (+ our panel; `window.__biz.bzBusy` re-pointed), `fiBusy`, `ufBusy` (no fishing / newsstand / night-market prompt or action under our panel), `ftYield` (truck prompt yields; `window.__truck.ftYield` re-pointed), `jbFrame`, `rcFrame` (job / race prompts hidden while our panel is open), `msHorn` (no horn under the panel or right after our pad press), `msEmoMenu` (no LB+RB emote menu under the panel), `readInput` (pad: L3+R3 opens, panel navigation, input held, every other block's pad edge memory synced so nothing fires under the panel or on the B that closed it), `morphFrame` (our frame), `wreckOut` and `casCash` (local "your view" only). Our busy rule for opening is `_skBz0() || BZ.pan`, where `_skBz0` is `bzBusy` as wrapped by the core, the glue and mall2 (it includes `msBusy`, death, riding, the rod, a job run or race entry, the Jobs/Haul/Race/UFO/Truck/Mall panels, mall raids). If any of those opens over ours, ours closes the next frame (one panel at a time). Exports `window.__stock`.

## Controls
- **U** opens/closes the market (free key: A–T, V–Z are all taken). **Market** button in the touch menu. **Controller: click both sticks (L3+R3)** (Y, Back, Start, LB+RB, D-pad are all taken; L3 alone is boost and R3 alone is reload/morph, which are suppressed for the combo).
- In the panel: arrows / WASD / D-pad move the focus (it follows the button's tag, so a redraw after a trade never jumps to another company), Enter / Space / A press, 1 / 2 / 3 or X set the amount (x1 / x10 / x100), Esc / U / F / Backspace / B or the sticky Close row close. The panel takes every other key while open, except F-keys and Ctrl/Cmd/Alt combinations.
- The panel fits at 844x390, 568x320 and 390x844 with a sticky row (x1 x10 x100 Close), scrolls by finger (passive touchmove listener that stops the base's cancel while something can scroll, as in ag_mall2), `overscroll-behavior:contain`.

## Tests (`FILE=$PWD/index.html node t/<x>.js`, one at a time; `bash t/all.sh` runs all twice)
| test | covers | result |
|---|---|---|
| smoke.js | boot, 6 companies, neutral names, U opens/closes, buy + sell with fee | ALL PASS (8) |
| price.js | two pages, same mocked clock, 3 times: identical prices and 90-tick series; an hour later differs; inside a **scheduled** storm (found with `wxSpell`, caches cleared): `wxForce(null/sun/storm/heat)` all give the same price, and a second page with a forced storm agrees; event term direction across the storm (CIN −7.2 → −11.2, VLM +6.7 → +8.1, SBP up); pile-up / jackpot / mall robbery and shoplifting / volcano signals; a UFO visit is a CIN claim; 90-day bounds and the threshold-strategy simulation; no forbidden names in the block | ALL PASS (19) |
| trade.js | min fee $10, 1.5% fee, sell gross − fee, fees tracked; 2,000 limit; selling what you lack; no cash; 1e9 cap; double tap = one order; same id twice = one trade; clock 10 min back refused; holdings survive reload; Enter twice on the 5th company buys it twice (focus by tag); Sell click; **no pump**: after a real wreck (`damage` → `wreckOut`), a real $50k `casCash` and 3 mall raids the price is unchanged and buy-1,000-then-sell loses exactly two fees; only "your view" moved | ALL PASS (25) |
| div.js | bought mid-period: nothing; sold 30 / bought 50: fewest 70 paid (70 x $0.50 = $35) once; id in ledger; second run, reload: nothing; **two tabs** racing 4 settle calls with Web Locks: paid once, MONEY.v = stored dd-cash in both tabs; V129: with `navigator.locks` removed nothing settles, and with locks back the deferred dividend is paid once | ALL PASS (11) |
| tabs.js | two tabs sell the same 100 at once: one sale, one credit; a tab with a stale MONEY.v adopts stored cash before buying; 12 rounds of simultaneous mixed orders in both tabs with Web Locks: stored cash, holdings and fees equal the orders' own results exactly; V129: without Web Locks all 24 orders refused, cash and dd-stocks unchanged; a late dd-cash storage event cannot roll MONEY.v back; reload after a sale: the same sale id refused; no pagehide and no direct dd-cash write in the block | ALL PASS (13) |
| busy.js | U, the menu button and `skPanel(true)` refused over: the map, Business, Mall & ads, Truck, Jobs, Haul, assignment board, viewfinder, a taxi run, `CAS.on`; with the market open: bzBusy / fiBusy / ufBusy / ftYield true, billboard prompt hidden, O / L / I / J / M do nothing, W does not move you, Ctrl+R not swallowed; a panel opened over ours closes ours | ALL PASS (28) |
| pad.js | in a car L3+R3 opens (no horn, no morph menu, still in the car); D-pad walks to CIN's Buy; A twice buys 20 CIN only; X cycles the amount; stick/trigger held; B closes and you stay in the car; under the panel D-pad up does not open the newsstand board or collect a business; closed, it collects again | ALL PASS (14) |
| draw.js | away +0; near the newsstand +1 (ticker, no shadows, 1024x64 canvas); it scrolls; the open panel adds no draw calls; away again +0 | ALL PASS (6) |
| phone.js | 844x390, 568x320, 390x844: the Market menu button by tap opens; fits, no sideways scroll; sticky row on screen at top and bottom; buttons ≥ 36 px; chart + 6 sparklines; a CDP finger drag scrolls the panel (0 → 81 px); tap x100; tap Buy buys 100; tap Close | ALL PASS (33) |
| mixed.js | A, C new + B v128 in one room: no errors, B sees both, no new presence key, same prices on A and C, reloads | ALL PASS (7) |

Final build: `t/all.sh` ran every test twice in a row, and all 20 runs gave ALL PASS (see `t/summary.txt`).

Web Locks on `file://` in headless Chromium: available and working (div.js probes it), so the default runs exercise the lock path; div.js and tabs.js also run the no-lock path by removing `navigator.locks`.

Screenshots looked at: `t/shots/phone-568x320-panel.png` (docked right by the game's `data-dock` rule, sticky row and first company visible, scrolls), `phone-844x390-bottom.png` (news + trades, sticky row at the bottom), `phone-390x844-panel.png`, `draw-ticker.png` (ticker on the kiosk roof, readable from the street).

## Regression suites (copies in `scratchpad/regr_stock/`, FILE = this index.html, one at a time; outputs in `regr_stock/out/`)
- ag_biz/t: api 13, busy 24, draw 10, flow 36, pad 14, phone 39, tabs 10, world 18, wx 12. All pass.
- ag_truck/t: busy 30, buy 24, demand 17, drawcalls 8, fish 14, mp 19, pad 13, phone 51, serve 27, till 24. All pass. smoke (a probe with no asserts) has no errors.
- ag_int/t: park 37, mp 9, imp 16, cash 9, menu 16. All pass. fishloop (diagnostic): 33/240 misses (13.8%), the same known old-test rate as v127/m128, 0 page errors.
- ag_mall2/t: smoke 8, unit 22, rob 21, sec 13, ads 21, mixed 8, touch 22, draw 9, pad 13, phone 33, world 14, tabs2 64. All pass.
  - compat: 15/16 in the suite run. The failing check ("newer dd-mallu (jeweller) imported + reload": pending 1389 → 1344) is a **pre-existing flake**. Rerun 3x each: this build passed 2/3, **unmodified v128.html also failed 1/3** with the same numbers. Likely a shoplifter slot firing in the frames before the harness sets `ML.slT = 1e9` after the reload (the device id is random each run). Not caused by this block, which never touches dd-biz/dd-bizc/dd-mallu.
- ag_ufo/t/busy 23, ag_jobs/t/horn 5, ag_games/t/play 39. All pass.

## Notes / findings
- Without Web Locks, two tabs racing on stale cross-process localStorage collapse onto one stored write: a doubled settle wrote the same cash value twice (paid once), and a lost trade is undone together with its cash (no money created; tabs.js checks cash + shares ≤ start). A late storage event can leave one tab's `MONEY.v` display stale (the V127 dd-cash listener applies events out of order). This block re-adopts the stored cash before every money step. With Web Locks, which `file://` Chromium has and the artifact origin should have, everything matches exactly.
- Advisor-driven fixes before the test suite: pad B on the closing frame reached the base (toggleFoot). It is now suppressed. Focus moved after a trade (index-based). It is now tag-based, and buttons are no longer disabled while an order is in flight. The panel swallowed Ctrl/Cmd/Alt combos. They now pass.
- The ticker was first placed facing away (mirrored text); it now faces the street, on the kiosk roof.
