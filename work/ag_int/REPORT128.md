# V128 pre-publish checks (m128 = ag_mall2/index.html)

Nothing was published and git was not touched. `v127.html` was not edited. `ag_fish/t/flowdbg.js` was deleted.
`m128.html` was rebuilt once, after the Task 3 fix: `python3 ag_mall2/apply.py`, `chk.sh` SYNTAX OK, then copied over `m128.html`. The new md5 is `8a976abe…`.

## Task 1: fishing flake ("a fish landed with a full haul is let go")

**Verdict: an old test flake, not caused by mall2.** It affects both builds equally.

**Test:** `ag_int/t/fishloop.js` (`FILE=… [N=240] [FIX=1] node t/fishloop.js`).
- It boots one page and fills the haul to 24 slots, as flow.js lines 52–53 do.
- It repeats the line-59 sequence 240 times: `H.pier`, `fiStart`, set `bx`/`bz`, `fiReelInit`, `prog=0.999`, `ten=cwin`, 3 ticks.
- `Date.now` and `NET.now` are mocked to a new virtual time on each iteration. These times cover a full 2 h weather block and many 540 s day cycles.
- Weather is forced to sun on even iterations and left natural on odd ones.
- `Math.random` (also used as `FI.rnd`) is seeded per iteration.
- Every miss is logged in full.

**Results** (pre-fix draft and v127, same seeds, so this is a paired comparison):

| build | misses | by rarity (runs / misses) |
|---|---|---|
| v127 | 33/240 (13.8%) | r0 145/0, r1 63/16, r2 30/15, r3 2/2 |
| m128 | 33/240 (13.8%) | r0 146/0, r1 62/16, r2 30/15, r3 2/2 |

- The misses fell on the same iterations on both builds.
- In every miss `FI.res` is null and `st` stays 6. It is never a wrong result and never a fiBusy/mall2 stop (`ML.pan`/`ML.raid`/`ML.act` were all off), and there were 0 page errors.
- The earlier record of 0 failures in 10 runs on v127 is expected about 23% of the time at a 13.8% miss rate.

**Cause:**
- `fiReelInit` sets `cwin = 0.5`, and the test then sets `ten = cwin = 0.5`.
- On the first reel step, `cwin` becomes `0.5 + amp·sin(rt·spd + ph)`. `ph` is a random phase (`FI.rnd()·TAU`), and `amp = 0.08 + 0.04r`.
- On the same step `ten` drops by 0.02, because F is not held.
- For a fish of rarity 1 or higher, the distance can exceed the half-window `hw = (0.11 + 0.025·rod)(1 − 0.08r)`, and `prog` then falls instead of reaching 1. Three ticks are not enough to land the fish, so there is no result. A common fish (r0) never misses.

**Test fix** (`ag_fish/t/flow.js` line 59): after `fiReelInit`, add `X.FI.ph = 0; X.FI.surgeT = 9;`, so the window starts where `ten` is and no surge occurs.
- With the same change in the loop (`FIX=1`): 0/240 misses on both v127 and m128.

## Task 2: jobs flake

- **Loop on m128** (a copy at `scratchpad/jloop/jobs/t`, FILE env): 8 of 8 runs passed (ALL PASS 47). The failure was not reproduced on the wall-clock start.
- **Cause:** `ag_jobs/t/flow.js` calls `H.start(p)` with no `vt`, so the virtual clock and the weather follow the real `Date.now()`.
  - Check "the crate gives 2 wanted stars" loads the crate after `setWx(null)`, so the run locks whatever the natural weather is.
  - The jobs block gives `wantedAtLeast(run.wx === 'fog' ? 1 : 2)`.
  - Fog takes 16.3% of the clock (measured over 30 days with `wxAt`), so the check fails whenever a run starts in a fog spell.
- **Confirmed with a fixed clock** (`flowvt.js`, `VT` set to a fog spell and to a sun spell):

  | build | fog | sun |
  |---|---|---|
  | m128 | 1 FAIL (exactly that check), 46 PASS | ALL PASS 47 |
  | v127 | 1 FAIL (exactly that check), 46 PASS | ALL PASS 47 |

  This is an **old test flake**, not mall2.
- **Test fix** (`ag_jobs/t/flow.js` line 67): `await setWx('sun');` before the first crate load. With the fog clock, m128 now gives ALL PASS (47).

## Task 3: two owner tabs (ag_mall2/t/tabs2.js)

**Setup:**
- Two tabs of one player run in one browser context, so they share localStorage. dd-cash is adopted across tabs by the biz listener.
- Each tab has its own presence with the same m2 device id.
- All pages tick concurrently, using `h4` `Q.step` with `Promise.all`.

**Cases:**
- **(a)** The owner has 2 live tabs, and there are 4 raids (each tab answers in turn).
- **(a')** The owner's first tab is frozen, as a background tab would be: its stale presence stays in the room and is listed first.
- **(b)** Ads with the owner on 2 tabs (2 ads), and with the buyer on 2 tabs (offer from B1, then from B2).
- **(b')** Ads with the owner's first tab frozen, and with the buyer's first tab frozen.

**Checks:**
- one answer or ad entry in the shared ledger;
- the unit's pending falls by the take once (allowing for income accrued meanwhile), and the collect clock is unchanged;
- the robber's `rg` grows by 1 and its cash by `pay` once;
- `MONEY.v` and stored dd-cash in **every** tab of each side change exactly once.

**Findings:**
- **No double-pay on either path.** Every answer, accept, pay and credit re-reads `dd-mallr`/`dd-bizc` and dedupes by id, so the second tab skips it.
  - (a): 4 raids, each with one ledger entry, the till debited once (e.g. 2139 → 1606, take 535) and the robber +428 once. Owner cash was untouched in both tabs.
  - (b): ad 2400 each time: buyer −2400 once and owner +2400 once in every tab.
- **Bug found, fixed: a lost payout when an owner tab is stale.**
  - The robber (`mlRobber`) and the ad buyer (`mlBuyer`) looked only at the *first* peer with the owner's id.
  - With the owner's first tab in the background, the live tab answered, but the robber never saw it.
  - Pre-fix (a'): the till was debited $535 and $451, and the robber got $0 ("Raid on PA's till: no answer") on 2 of 2 raids.
  - Pre-fix (b'): the ad stuck at accepted/unpaid (owner `ao` st 1, buyer `ab` st 0). No money moved.
- **Fix** (`ag_mall2/src/mall2.js`, two lines):
  - `mlRobber` picks, among all peers with the victim's id, the one carrying the `r` answer for this raid id.
  - `mlBuyer` picks, among all peers with the owner's id, the one carrying the `b` answer for this offer, preferring c=3 then c=1.
  - Nothing else changed.

| build | tabs2.js |
|---|---|
| pre-fix | 5 FAIL, 59 PASS (the robber-credit fails in (a') and 3 in (b')) |
| post-fix | ALL PASS (64) |

**Residual risks, not fixed:**
- **Truly simultaneous tabs.** Two owner tabs that read the ledger in the same instant, before either write reaches the other tab, could both answer. tabs2.js does not force this. It is the same class as the "lost update" in the ag_int report: a localStorage re-read is not a lock.
- **Stale tab first in the robber's view.** `mlRobTarget`/`mlRobStart` still read the cover and security flags from the first matching owner tab. A stale tab can only cause a refused or "on alert" raid, and no money moves.
- **A stay can back two claims across tabs.** Each owner tab keeps its own `ML.stay`, and only the answering tab resets it after a claim ("each stay backs one claim"). A robber refused for a short stay (code 2) could re-claim with a new raid id and be judged by the other tab's longer stay. This is a rule bypass, not a double payment.

## Regression on the rebuilt m128 (md5 8a976abe…)

The suites were run one at a time. Outputs are in `scratchpad/regr128/out/`. Fish flow, jobs flow and cash were run from copies, so the shots of other folders were not overwritten.

All suites exited 0, with no FAIL lines, and every count matches ag_mall2/REPORT.md:

| suite | result |
|---|---|
| ag_mall2/t rob | ALL PASS (21) |
| ag_mall2/t ads | ALL PASS (21) |
| ag_mall2/t sec | ALL PASS (13) |
| ag_mall2/t mixed, with B = v127 | ALL PASS (8) |
| ag_mall2/t mixed, with `OLD=v126.html` | ALL PASS (8) |
| ag_mall2/t smoke | ALL PASS (8) |
| ag_mall2/t unit | ALL PASS (22) |
| ag_mall2/t compat | ALL PASS (16) |
| ag_mall2/t touch | ALL PASS (22) |
| ag_mall2/t draw | ALL PASS (9) |
| ag_mall2/t pad | ALL PASS (13) |
| ag_mall2/t phone | ALL PASS (33) |
| ag_mall2/t world | ALL PASS (14) |
| ag_mall2/t tabs2 (new) | ALL PASS (64) |
| ag_fish/t/flow (with the line-59 fix) | ALL PASS (49) |
| ag_jobs/t/flow (with the line-67 fix) | ALL PASS (47) |
| ag_int/t/cash | ALL PASS (9) |

## Files changed

- `ag_mall2/src/mall2.js`: `mlRobber` and `mlBuyer` peer lookup (two lines). It was rebuilt into `ag_mall2/index.html` and `m128.html`.
- `ag_fish/t/flow.js` line 59, and `ag_jobs/t/flow.js` line 67: the test fixes.
- New: `ag_int/t/fishloop.js`, `ag_mall2/t/tabs2.js` (and its output, `ag_mall2/t/tabs2.out`).
- Deleted: `ag_fish/t/flowdbg.js`.
- **For the coordinator:** `ag_mall2/REPORT.md` was not edited. Its test table can take a tabs2.js row (64 checks), and its Wrapped/Notes section can note the multi-tab peer lookup.
