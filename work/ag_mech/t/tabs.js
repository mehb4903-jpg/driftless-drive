// two tabs of one player (one context, shared localStorage), both at the hangar. Both assemble at once with one set: one crawler, one fee, the pieces
// taken once. Both sell at once: paid once; both show the stored cash. A tab with a stale MONEY.v adopts the stored cash first. A tab whose cached haul
// still lists the spent pieces cannot build with them. Without Web Locks (storage shared): assembly, sale and keep are refused, cash and dd-mech unchanged,
// the panel says so. A failing lock request is refused too.
const H = require('./mk'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br);
  const A = await H.pageIn(ctx, 'A'); await H.clearKeys(A); await H.start(A, H.VT0); await H.clearMech(A); const B = await H.pageIn(ctx, 'B'); await H.start(B, H.VT0);
  const both = (f, a) => Promise.all([A, B].map(x => x.evaluate(f, a)));
  const cashSt = () => both(() => [window.__drive.MONEY.v, +localStorage.getItem('dd-cash')]);
  const same = s => s.every(q => q[0] === s[0][1] && q[1] === s[0][1]);
  for (const x of [A, B]) { await H.foot(x); await H.atSite(x); }
  await H.setCash(A, 300000); await B.waitForTimeout(150); await H.giveSet(A, 3); await both(() => { window.__fish.FI.rec = null; });
  const ab = await both(() => window.__mech.cwAssemble()); await A.waitForTimeout(250); await H.tick(A, 2); await H.tick(B, 2); let st = await cashSt();
  const ufo = await A.evaluate(() => { window.__fish.FI.rec = null; return window.__haul.haulList('ufo').length; });
  ok(ab.filter(r => r.ok).length === 1 && st[0][1] === 240000 && same(st) && ufo === 0 && (await H.rd(A)).used.length === 5, 'both tabs assemble at once with one set: one crawler, one $60,000 fee, the pieces taken once', [ab, st, ufo]);
  /* both sell at once */
  const sb = await both(() => window.__mech.cwSell('gov')); await A.waitForTimeout(250); await H.tick(A, 2); await H.tick(B, 2); st = await cashSt();
  ok(sb.filter(r => r.ok).length === 1 && st[0][1] === 690000 && same(st), 'both tabs sell at once: paid once ($450,000); both show the stored cash', [sb, st]);
  /* a stale MONEY.v */
  await H.giveSet(A, 0); await both(() => { window.__fish.FI.rec = null; }); const stored = +await A.evaluate(() => localStorage.getItem('dd-cash')); await B.evaluate(() => { window.__drive.MONEY.v = 5; });
  const r = await B.evaluate(() => window.__mech.cwAssemble()); await B.waitForTimeout(150); await H.tick(B, 2); st = await cashSt();
  ok(r.ok && st[1][0] === stored - 60000 && st[1][1] === stored - 60000, 'a tab with a stale MONEY.v adopts the stored cash before the fee: ' + stored + ' - 60000', [r, st]);
  /* B's cached haul still lists the spent relay pieces */
  const spent = (await H.rd(A)).used; await B.evaluate(ids => { const F = window.__fish; F.FI.rec = null; const h = F.haulLoad(); ids.forEach((id, i) => { if (!h.items.some(q => q.id === id)) h.items.push({ id, k: 'ufo', t: (i < 5 ? 'pilot-' : 'relay-') + (i % 5), n: 'x', r: 1, val: 2000, at: 0 }); }); }, spent);
  const g = await B.evaluate(() => [window.__mech.cwSetFor(), window.__mech.ufHeld(0).size, window.__mech.ufHeld(3).size]); ok(g[0] < 0 && g[1] === 0 && g[2] === 0, 'a stale cached haul with the spent pieces: no set to build or sell', g);
  await B.evaluate(() => { window.__fish.FI.rec = null; });
  /* B switches cars while A sells: the drv flag is written inside the lock, the sale is kept */
  { await A.evaluate(() => { const M = window.__mech, R = M.cwRd(); R.done = []; R.last = 0; M.cwWr(R); }); const ra = { ok: (await H.rd(A)).mk.st === 'built' };   /* the relay crawler B built above waits; the first-sale tier is reopened */
    const sw = await Promise.all([A.evaluate(() => window.__mech.cwSell('gov')), B.evaluate(() => { const D = window.__drive, M = window.__mech; D.unlock(M.CWCAR.id); D.setCar(M.CWI); D.setCar(1); D.setCar(M.CWI); return 1; })]); await A.waitForTimeout(300); await H.tick(A, 2); await H.tick(B, 2);
    const R = await H.rd(A); ok(ra.ok && sw[0].ok && R.paid.includes('s:' + R.mk.id) && R.done.includes('F') && R.drv === 1, 'B switches cars while A sells: the sale (s:id, F) and B\'s drv flag both kept', [ra, sw[0], R.paid.slice(-3), R.done, R.drv]); }
  /* no Web Locks */
  for (const x of [A, B]) await x.evaluate(() => { try { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); } catch (e) {} });
  const m0 = await A.evaluate(() => localStorage.getItem('dd-mech')), c1 = (await cashSt())[0][1];
  const nl = await Promise.all([A.evaluate(() => window.__mech.cwSell('gov')), B.evaluate(() => window.__mech.cwKeep()), A.evaluate(() => window.__mech.cwAssemble())]); await H.tick(A, 2);
  ok(nl.every(q => !q.ok && /Web Locks/.test(q.why)) && (await cashSt())[0][1] === c1 && (await A.evaluate(() => localStorage.getItem('dd-mech'))) === m0, 'no Web Locks with shared storage: sale, keep and assembly refused; cash and dd-mech unchanged', nl.map(q => q.why));
  await A.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(A, 3); ok(/closed here/.test(await A.evaluate(() => document.getElementById('cwSec').textContent)), 'the panel says the deal is closed here'); await A.evaluate(() => window.__haul.panel(false));
  /* a lock request that fails */
  await A.evaluate(() => { Object.defineProperty(navigator, 'locks', { value: { request: () => Promise.reject(new Error('no')) }, configurable: true }); });
  const lf = await A.evaluate(() => window.__mech.cwSell('gov')); ok(!lf.ok && /lock failed/.test(lf.why) && (await cashSt())[0][1] === c1, 'a failing lock request is refused', lf);
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
