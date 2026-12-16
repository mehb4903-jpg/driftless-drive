# V129 draft (m129): triage of four failures from the full sequential run

All runs used copies outside the agent folders (`scratchpad/run/m129.html`, `scratchpad/run/v128.html`) with `FILE=`. v128.html and the m*/v* files were not edited. m129 was rebuilt with `python3 ag_stock/apply.py`, then `cp ag_stock/index.html m129.html`. No git and nothing published.

| # | test | class | root cause | fix |
|---|---|---|---|---|
| 4 | ag_stock/t/tabs "no locks: no money created" | **(a) real stock bug** (and one **(b)** found along the way) | Without Web Locks, two tabs read and write `dd-stocks` / `dd-cash` at the same time, and the last write wins | stock.js: no lock means no trade and no dividend, whenever storage is shared between tabs. Also added a dd-cash re-read listener (b). |
| 2 | ag_mall2/t/rob "A reloaded after answering" | (c) test flake, also on v128 | NPC shoplifter fires on the first frames after a reload, before the harness turns shoplifters off | `ag_mall2/t/mh.js`: `ML.slT = 1e9` before the `go` click |
| 3 | ag_mall2/t/compat "newer dd-mallu (jeweller) imported + reload" | (c) test flake, also on v128 | same as 2 | same fix |
| 1 | ag_jobs/t/flow "paid id recorded; rep +15" | (c) test flake, also on v128 | the test teleports onto a random drop point. A traffic car there can hit the car (`hits` 1, so no clean bonus), and can also knock it off the drop. The clock came from the wall clock. | `ag_jobs/t/flow.js`: fixed clock and sun; the rep is checked against the run's recorded hits; teleport again if knocked off the drop; the "another hit" check clears the 0.8 s hit cooldown |

## 4. Money created by two tabs without Web Locks (the important one)
- **Reproduced first try** on m129: `no locks: ... cash 293641, worth 8651.40, fees in ledger 221` gave cash + shares **302,271.16 > 300,000**. In that run 21 orders reported success, but the ledger held only $221 of fees (20 locked orders leave about $430). The other writes were lost.
- **Stress run** (two tabs, 4 simultaneous orders a round, `navigator.locks` removed): **+$1,309** after 20 rounds. With the ledger taken into account, the excess reached $2,055.
- **Cause:** `skLocked` ran the money step directly when `navigator.locks` was missing, and also in the `.catch` of a failed lock request. Each tab then read a stale `dd-stocks` / `dd-cash` and wrote back over the other tab. For example, a sale in A is undone by B's buy, which was built on the old holding, so the shares come back while the sale's cash stays. This mechanism is inferred from the lost ledger writes and the excess; the individual stale reads were not logged.
- **Fix (stock.js):**
  - Storage is checked first. If localStorage is unavailable (memory only), each tab is on its own, so the step runs as before.
  - If storage is shared and there are no Web Locks, every trade and every dividend settlement is refused with `this browser has no Web Locks, so trading is off here (...)`.
  - If storage is shared and a lock request throws or rejects, the step is refused (`the market lock failed: try again`). It is never run unlocked.
  - The panel shows a "Trading is off" line when locks are missing. A rejected request shows only as the order-refused toast.
  - **Coordinator:** the market is now unusable in a browser with no Web Locks (Chrome 69+, Firefox 96+ and Safari 15.4+ have them).
  - Dividends are not lost, only deferred. Once locks are back, the period is paid once (div.js checks this).
- **No-lock path after the fix:** tabs.js gets 24 of 24 orders refused, with cash 300,000 and `dd-stocks` byte-identical. A 20-round stress run created $0.00.
- **With-locks path is exact.** tabs.js now checks it exactly instead of within ±24: stored cash = start + the sum of the orders' own `net` + `dv` (293,290 = 293,290); holdings = the sum of their signed shares; ledger fees = the sum of their fees (430). A two-tab stress run checked the same exact sums at every 10th round: **exact over 396 orders in 100 rounds, both idle and under 4 CPU spinners**. The −$106 against the ledger is the intended rounding: cost is rounded up and gross is rounded down, about $0.27 an order.
- **(b) older bug found while looping tabs.js** (1 of 10 runs: `MONEY.v` 292,221 in A against 293,290 stored):
  - The V127 dd-cash `storage` listener (biz block) sets `MONEY.v = e.newValue`. A storage event can arrive after the tab has written a newer dd-cash itself, and then MONEY.v goes back to the older value. The next plain `addCash` or `vkFlush` writes that stale value back, which loses or creates money.
  - Demo with a dispatched (synthetic) late event: on v128 it takes MONEY.v from 5000 to 123, and `addCash(10)` then stores **133**. On m129 MONEY.v stays at 5000, and `addCash(10)` stores 5010. The natural case was seen 1 time in 10 tabs.js runs, with a stale MONEY.v of 292,221 against 293,290 stored.
  - **Fix:** stock.js registers a second `storage` listener after V127's. It re-reads the stored dd-cash, which is never older than MONEY.v. It does no writes, so it is clearly safe.
  - tabs.js has a new deterministic check for it.
  - **Coordinator:** the proper fix is to have the V127 listener read `localStorage.getItem('dd-cash')` instead of `e.newValue`. The stock wrapper can then go.

## 2 and 3. mall2 rob / compat: shoplifter on reload (test flake, older)
- **Frequency:** rob failed 4 of 5 runs on m129 and 2 of 9 on v128. compat failed on run 3 on v128. The gap between the two rob rates is not explained beyond the random device id that seeds the slots; the samples are small.
- **Evidence (rob, v128):** the owner's ledger logged `A shoplifter took $59 at Mall unit 1` one 1/30 s tick after the reload. Pending was 1097 = 1156 − 59.
- **Evidence (compat, v128, old harness):** `A shoplifter took $35` right after the reload. Pending went 1389 → 1354.
- **Cause:** a reloaded page boots with `ML.slT = 0`. `mh.js start()` ticks 5 frames before it sets `slT = 1e9`, so `mlShoplift` catches up a seeded slot. Whether a slot hits depends on the random device id, which is why it flakes. This is game behaviour as designed, and the harness turned it off too late.
- **Fix:** in `ag_mall2/t/mh.js start()`, set `ML.slT = 1e9` in the first evaluate, before the `go` click, with the same `__mlShop` guard. unit.js still sets `slT = 0` itself after its reload.
- **After the fix:** compat ran 10/10 on v128 and 10/10 on m129. rob ran 10/10 on v128 and 10/10 on m129.

## 1. jobs flow: rep +10 instead of +15 (test flake, older)
- **What the failure says:** rep 10 means `hits ≥ 1` at the drop (+10 base, no speed bonus because of the teleport, no clean bonus).
- **Scans that passed:** 8 hourly clocks, 40 clocks 37 s apart, forced rain / fog / storm / heat (4 each), 60 repeated fares in one page, and 20 runs under CPU load. The load runs did show a different flake once: `another hit: value 56% -> 56%`, a call that landed inside the 0.8 s hit cooldown.
- **Reproduced while looping the hardened test** (m129, run 3 of 10): `to [4,796]`, `hits 1`, no drop prompt, which caused 7 follow-on FAILs.
- **Same on v128:** teleporting a fare to (4,796) at the same clock gives `hits 1`, the car moves 0.5 m, and there is no prompt. The hit comes from `stepPlayer → npcs` (a traffic car at the drop, line 6531 of v128). A second teleport gets the prompt.
- **Cause:** the destination is random (`Math.random`), and the clock was the wall clock, so traffic at the drop varied from run to run.
- **Fix (flow.js):**
  - `H.start(p, 1767225600000 + 13 h)` and `wxForce('sun')`.
  - `finishAt` teleports again (up to 3 times) when there is no drop prompt.
  - The rep is checked as `(tp ? 10 : 15) + (hits ? 0 : 5)`, from the run's recorded hits, the same way the pay check already uses `expectPay(f.r)`.
  - The "another hit" check clears `JB.hitCd` and compares against the hits just before.
- **After the fix:** the final flow.js (with the re-teleport) passed 10/10 on m129 and 5/5 on v128. A copy with the first fare's drop forced to (4,796) gives ALL PASS (47) on both files, with `rep +10 (... 1 hit(s) on the way: no clean bonus)`.

## Files changed
- `ag_stock/src/stock.js`:
  - `skLocked` refuses without a lock (`skShared`, `skCanLock`, `SKNOLOCK`);
  - the panel note;
  - the dd-cash re-read listener;
  - header comment.
- `ag_stock/index.html` and `m129.html` rebuilt.
- `ag_stock/t/tabs.js`: exact checks with locks; no-locks expects every order refused and nothing changed; the late-storage-event check.
- `ag_stock/t/div.js`: no-locks expects nothing paid; locks back pays once.
- `ag_stock/REPORT.md`: one line on the no-lock rule.
- `ag_mall2/t/mh.js`: shoplifters off before the first frame.
- `ag_jobs/t/flow.js`: as above.
- Debug scripts are only in `scratchpad/run/` (stress.js, fares.js, drop.js, late.js). Originals are saved there as `*.orig`.

## Final run on the rebuilt m129 (one at a time)
All 25 suites passed, 484 checks, 0 FAIL. The last stock.js edit only reordered checks inside `skLocked` (storage first). After that edit:
- all of ag_stock/t ran again: 10/10 suites ALL PASS;
- all of ag_mall2/t ran again: 13/13 ALL PASS;
- ag_int/t/cash ran again: ALL PASS (9);
- tabs.js was looped 10/10.

The per-suite counts below match on both runs:

- `ag_stock/smoke`: ALL PASS (8)
- `ag_stock/price`: ALL PASS (19)
- `ag_stock/trade`: ALL PASS (25)
- `ag_stock/div`: ALL PASS (11)
- `ag_stock/tabs`: ALL PASS (13)
- `ag_stock/busy`: ALL PASS (28)
- `ag_stock/pad`: ALL PASS (14)
- `ag_stock/draw`: ALL PASS (6)
- `ag_stock/phone`: ALL PASS (33)
- `ag_stock/mixed`: ALL PASS (7)
- `ag_mall2/ads`: ALL PASS (21)
- `ag_mall2/compat`: ALL PASS (16)
- `ag_mall2/draw`: ALL PASS (9)
- `ag_mall2/mixed`: ALL PASS (8)
- `ag_mall2/pad`: ALL PASS (13)
- `ag_mall2/phone`: ALL PASS (33)
- `ag_mall2/rob`: ALL PASS (21)
- `ag_mall2/sec`: ALL PASS (13)
- `ag_mall2/smoke`: ALL PASS (8)
- `ag_mall2/tabs2`: ALL PASS (64)
- `ag_mall2/touch`: ALL PASS (22)
- `ag_mall2/unit`: ALL PASS (22)
- `ag_mall2/world`: ALL PASS (14)
- `ag_jobs/flow`: ALL PASS (47)
- `ag_int/cash`: ALL PASS (9)
