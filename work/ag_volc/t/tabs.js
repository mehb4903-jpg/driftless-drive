// two tabs of one player (one context, shared localStorage). Both mine the same vein at once: paid once, MONEY.v = stored dd-cash in both. Both buy the
// permit at once: one fee. A tab whose cached ledger (display copy) still shows the vein unmined cannot mine it again. A tab with a stale MONEY.v adopts
// the stored cash before paying. Without Web Locks (storage shared): permit and mining are refused, cash and dd-volc unchanged, the panel says so.
// A failing lock request is refused too.
const H = require('./vh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br);
  const A = await H.pageIn(ctx, 'A'); await H.clearKeys(A); await H.start(A, H.VT0); await H.clearVolc(A); const B = await H.pageIn(ctx, 'B'); await H.start(B, H.VT0);
  const both = (f, a) => Promise.all([A, B].map(x => x.evaluate(f, a)));
  const cashSt = () => both(() => [window.__drive.MONEY.v, +localStorage.getItem('dd-cash')]);
  const same = s => s.every(q => q[0] === s[0][1] && q[1] === s[0][1]);
  await H.setCash(A, 200000); await B.waitForTimeout(200); await H.tick(B, 2);
  const e = await H.nextE(A, H.VT0 + 3600000);
  await both(t => { window.__vt = t; }, e.a + 8 * 60000); await H.tick(A, 2); await H.tick(B, 2);
  const pr = await Promise.all([A.evaluate(() => window.__volc.vcPermit()), B.evaluate(() => window.__volc.vcPermit())]); await A.waitForTimeout(200); await H.tick(A, 2); await H.tick(B, 2);
  let st = await cashSt(); ok(pr.filter(r => r.ok).length === 1 && st[0][1] === 185000 && same(st), 'both tabs buy the permit at once: one fee', [pr, st]);
  await H.foot(A); await H.foot(B); await H.atVein(A, 0); await H.atVein(B, 0);
  const c0 = st[0][1]; const mn = await Promise.all([A.evaluate(() => window.__volc.vcMine(0)), B.evaluate(() => window.__volc.vcMine(0))]); await A.waitForTimeout(200); await H.tick(A, 2); await H.tick(B, 2); st = await cashSt();
  const pay = mn.reduce((s, r) => s + (r.pay || 0), 0);
  ok(mn.filter(r => r.ok).length === 1 && pay > 0 && st[0][1] === c0 + pay && same(st) && (await H.rd(A)).lots.length === 1, 'both tabs mine vein 1 at once: paid once ($' + pay + '); both show the stored cash', [mn, st]);
  /* B's display cache still shows the vein unmined */
  await B.evaluate(() => { const V = window.__volc, R = V.vcRd(); R.ms = {}; V.VC.mem = R; V.VC.rdS = localStorage.getItem('dd-volc'); });
  const c1 = (await cashSt())[0][1]; const rb = await B.evaluate(() => window.__volc.vcMine(0)); await B.waitForTimeout(150); await H.tick(B, 2);
  ok(!rb.ok && /already/.test(rb.why) && (await cashSt())[0][1] === c1, 'a tab whose cached ledger still shows vein 1 unmined: refused (the stored ledger decides)', rb);
  /* a stale MONEY.v */
  await H.atVein(A, 1); await B.evaluate(() => { window.__drive.MONEY.v = 999999; }); const stored = +await A.evaluate(() => localStorage.getItem('dd-cash'));
  await A.evaluate(() => { window.__drive.MONEY.v = 5; }); const r = await A.evaluate(() => window.__volc.vcMine(1)); await A.waitForTimeout(150); await H.tick(A, 2); await H.tick(B, 2); st = await cashSt();
  ok(r.ok && r.pay > 0 && st[0][1] === stored + r.pay && st[0][0] === stored + r.pay, 'a tab with a stale MONEY.v adopts the stored cash before paying: ' + stored + ' + ' + (r.pay | 0), [r, st, stored]);
  /* no Web Locks */
  for (const x of [A, B]) await x.evaluate(() => { try { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); } catch (e) {} });
  await H.atVein(A, 2); await H.atVein(B, 3);
  const g0 = await A.evaluate(() => localStorage.getItem('dd-volc')), c2 = (await cashSt())[0][1];
  const nl = await Promise.all([A.evaluate(() => window.__volc.vcMine(2)), B.evaluate(() => window.__volc.vcMine(3)), A.evaluate(() => window.__volc.vcPermit())]); await H.tick(A, 2);
  ok(nl.every(q => !q.ok && /Web Locks/.test(q.why)) && (await cashSt())[0][1] === c2 && (await A.evaluate(() => localStorage.getItem('dd-volc'))) === g0, 'no Web Locks with shared storage: mining and the permit are refused; cash and dd-volc unchanged', nl.map(q => q.why));
  await A.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(A, 3); ok(/closed here/.test(await A.evaluate(() => (document.getElementById('vcSec') || {}).textContent || '')), 'the panel says the volcano is closed here'); await A.evaluate(() => window.__haul.panel(false));
  /* a lock request that fails */
  await A.evaluate(() => { Object.defineProperty(navigator, 'locks', { value: { request: () => Promise.reject(new Error('no')) }, configurable: true }); });
  const lf = await A.evaluate(() => window.__volc.vcMine(2)); ok(!lf.ok && /lock failed/.test(lf.why) && (await cashSt())[0][1] === c2, 'a failing lock request is refused', lf);
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
