// pay once. Two vcMine calls at once in one tab: paid once. After a reload the mined vein refuses and pays nothing; the permit is kept. An import (a save
// with an older dd-cash and dd-haul, set then a reload; and set live from another tab, a storage event) leaves dd-volc alone (device-local): the vein still
// refuses. Two permit calls at once: one fee. Permits: at most 2 a UTC day and 6 a week. A clock behind the ledger moves no money. An imported dd-cash is
// adopted and survives pagehide; the block has no unload handler and exactly two addCash calls (permit, vein). Every vein pays at most $32,000.
const H = require('./vh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearVolc(p); await H.setCash(p, 500000); await H.foot(p);
  const M = (f, a) => p.evaluate(f, a); const e = await H.nextE(p, H.VT0 + 3600000);
  await H.setT(p, e.a + 8 * 60000); await H.tick(p, 2);
  const two = await M(() => Promise.all([window.__volc.vcPermit(), window.__volc.vcPermit()])); await H.settle(p);
  ok(two.filter(q => q.ok).length === 1 && (await H.cash(p)) === 485000, 'two permit calls at once: one fee ($15,000)', two);
  await H.atVein(p, 0); const c0 = await H.cash(p);
  const both = await M(() => Promise.all([window.__volc.vcMine(0), window.__volc.vcMine(0)])); await H.settle(p); const c1 = await H.cash(p), got = both.filter(q => q.ok);
  ok(got.length === 1 && c1 - c0 === got[0].pay && got[0].pay > 0 && got[0].pay <= 32000, 'two vcMine(0) at once in one tab: paid once ($' + (got[0] && got[0].pay) + ')', both);
  const saveBefore = await M(() => ({ cash: localStorage.getItem('dd-cash'), haul: localStorage.getItem('dd-haul'), jobs: localStorage.getItem('dd-jobs') }));
  await H.reload(p); await H.foot(p); await H.atVein(p, 0); let a = await M(() => window.__volc.VC.act); let r = await M(() => window.__volc.vcMine(0)); await H.settle(p);
  ok(!a && !r.ok && /already/.test(r.why) && (await H.cash(p)) === c1 && (await H.rd(p)).pm[e.id], 'after a reload: vein 1 refuses, cash ' + c1 + ', the permit is kept', r);
  /* an import of the rest of the save from another tab (older dd-cash, dd-haul, dd-jobs: a storage event here), then a reload */
  { const q2 = await H.pageIn(p.ctx, null); await q2.evaluate(s => { const D = window.__drive; D.MONEY.v = +s.cash + 7; localStorage.setItem('dd-cash', String(+s.cash + 7)); if (s.haul) localStorage.setItem('dd-haul', s.haul); if (s.jobs) localStorage.setItem('dd-jobs', s.jobs); }, saveBefore); await q2.close(); }
  await H.tick(p, 3); const ci = await H.cash(p); r = await M(() => window.__volc.vcMine(0)); await H.settle(p);
  ok(ci === +saveBefore.cash + 7 && !r.ok && (await H.cash(p)) === ci, 'an imported save (dd-cash, dd-haul, dd-jobs) from another tab: the cash is adopted and vein 1 still refuses (dd-volc is device-local)', [ci, r]);
  await H.reload(p); await H.foot(p); await H.atVein(p, 0); r = await M(() => window.__volc.vcMine(0)); await H.settle(p);
  ok(!r.ok && (await H.cash(p)) === ci, 'and after a reload: still no second payout', r);
  /* permit caps: 2 a UTC day, 6 a week */
  const caps = await M(() => { const V = window.__volc, t0 = Date.now(), d0 = Math.floor(t0 / 864e5) * 864e5, res = [];
    const R = V.vcRd(); R.pm = {}; V.vcWr(R); const ws = V.vcWindows(d0, d0 + 864e5 - 1);
    const tryP = e => { const R = V.vcRd(); R.seen = 0; const why = V.vcPermitWhy(R, e.a - 5 * 60000, e); if (!why) { R.pm[e.id] = e.a; V.vcWr(R); } return why; };
    res.push(ws.map(tryP)); const w0 = (V.vcWk(t0) * V.VCWK + V.VCW0); const R2 = V.vcRd(); R2.pm = {}; V.vcWr(R2); const days = []; for (let d = 0; d < 7; d++) { const L = V.vcWindows(w0 + d * 864e5, w0 + (d + 1) * 864e5 - 1); days.push(L.slice(0, 2).map(tryP)); }
    const R3 = V.vcRd(); R3.pm = {}; V.vcWr(R3); return { day: res[0], wk: days }; });
  const day = caps.day, okDay = !day[0] && !day[1] && day.slice(2).every(w => /a day/.test(w)), flat = caps.wk.flat(), okWk = flat.filter(w => !w).length === 6 && flat.slice(6).every(w => /a week/.test(w));
  ok(okDay && okWk, 'permits: 2 a UTC day (' + day.filter(w => !w).length + ' of ' + day.length + ' eruptions), 6 a week', caps);
  /* a clock behind the ledger */
  await M(() => { const V = window.__volc, R = V.vcRd(); R.seen = Date.now() + 10 * 60000; V.vcWr(R); }); const c3 = await H.cash(p); await H.atVein(p, 1);
  const cb = [await M(() => window.__volc.vcMine(1)), await M(() => window.__volc.vcPermit())]; await H.settle(p);
  ok(cb.every(q => !q.ok && /clock/.test(q.why)) && (await H.cash(p)) === c3, 'a clock behind the ledger: mining and the permit refused', cb);
  await M(() => { const V = window.__volc, R = V.vcRd(); R.seen = 0; V.vcWr(R); });
  /* an imported dd-cash survives pagehide */
  { const q2 = await H.pageIn(p.ctx, null); await q2.evaluate(() => { window.__drive.MONEY.v = 123456; localStorage.setItem('dd-cash', '123456'); }); await q2.close(); }
  await H.tick(p, 3); const cI = await M(() => [localStorage.getItem('dd-cash'), window.__drive.MONEY.v]); await M(() => { dispatchEvent(new Event('pagehide')); }); const cA = await M(() => localStorage.getItem('dd-cash'));
  await H.reload(p); const cR = await M(() => [localStorage.getItem('dd-cash'), window.__drive.MONEY.v]);
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/volc.js'), 'utf8');
  ok(cI[0] === '123456' && cI[1] === 123456 && cA === '123456' && cR[0] === '123456' && cR[1] === 123456 && !/pagehide|beforeunload|unload'|visibilitychange/.test(src) && (src.match(/addCash\(/g) || []).length === 2,
    'an imported dd-cash is adopted, survives pagehide and a reload; the block has no unload handler and two addCash calls', [cI, cA, cR]);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
