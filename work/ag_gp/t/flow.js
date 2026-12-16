// race flow: a closed round refuses entries; an open round takes the $15,000 entry once (ledger first), puts you on the grid (3 s hold), the autopilot
// drives the 28 gates, the finish is saved; nothing is paid before the round settles (36 min after it opens); then the place among the seeded pros,
// the points and the purse are paid once; a reload pays nothing again; a reload mid-run is a DNF (no refund, no second entry); a slow run places lower;
// starts close at 27 min; 8 starts a week at most; "back to road" mid-run returns you to the last gate.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearGp(p); await H.setCash(p, 100000);
  const K = H.K0;
  await H.setT(p, K * H.SLOT - 600000); await H.tick(p, 2); let r = await H.enter(p); ok(!r.ok && /opens in/.test(r.why), 'closed: entry refused (' + r.why + ')');
  const a = await H.race(p, 55, K); ok(a.r.ok && a.run.ft > 0 && !a.run.dq, 'entered and finished round ' + K + ' in ' + (a.run.ft / 1000).toFixed(2) + ' s', a);
  let R = await H.rd(p); ok((await H.cash(p)) === 85000 && R.paid.includes('e:' + K) && R.ent.length === 1 && R.ent[0].ft === a.run.ft && R.ent[0].sp.length >= 25, 'the fee left once ($85,000), the entry and the finish are in the ledger', R.ent);
  r = await H.enter(p); ok(!r.ok && /already/.test(r.why), 'a second entry to the same round is refused (' + r.why + ')');
  await H.settle(p); ok((await H.cash(p)) === 85000 && (await H.rd(p)).ent.length === 1, 'nothing is paid before the round settles');
  const exp = await p.evaluate(([k, ft]) => { const f = window.__gp.gxField(k), pos = f.filter(q => q.t < ft).length + 1; return { pos, pts: window.__gp.GXPTS[pos - 1], pay: window.__gp.GXPURSE[pos - 1] || 0, pro1: f[0].t }; }, [K, a.run.ft]);
  await H.setT(p, K * H.SLOT + H.SLOT * 0 + 36 * 60000 + 1000); const s1 = await H.settle(p); await H.tick(p, 2);
  R = await H.rd(p); const c1 = await H.cash(p);
  ok(c1 === 85000 + exp.pay && R.res.length === 1 && R.res[0][1] === exp.pos && R.res[0][2] === exp.pts && R.paid.includes('r:' + K) && !R.ent.length, 'settled once: P' + exp.pos + ' (' + exp.pts + ' pts, ' + exp.pay + '); the best pro did ' + exp.pro1, [s1, R.res, c1]);
  await H.settle(p); await H.reload(p); await H.tick(p, 30); await H.settle(p); ok((await H.cash(p)) === c1 && (await H.rd(p)).res.length === 1, 'a reload and more settles pay nothing again');
  // a reload mid-run: DNF, no refund, no second entry
  await H.setT(p, H.openAt(K + 1)); await H.tick(p, 2); r = await H.enter(p); await H.tick(p, 14, 0.25); await p.evaluate(() => { window.__gp.GXS.auto = 55; }); await H.tick(p, 40, 0.25);
  const mid = await p.evaluate(() => window.__gp.GXS.run.p); await H.reload(p); await H.tick(p, 4); r = await H.enter(p);
  ok(mid >= 2 && !r.ok && /already/.test(r.why) && (await H.cash(p)) === c1 - 15000, 'reload mid-run (gate ' + mid + '): no second entry, no refund (' + r.why + ')');
  await H.setT(p, (K + 1) * H.SLOT + 36 * 60000 + 1000); await H.settle(p); R = await H.rd(p); const rr = R.res.find(q => q[0] === K + 1);
  ok(rr && rr[1] === 0 && rr[2] === 0 && rr[3] === 0 && (await H.cash(p)) === c1 - 15000, 'that round settles as a DNF: 0 points, no purse', rr);
  // a slow run
  const b = await H.race(p, 40, K + 2); await H.setT(p, (K + 2) * H.SLOT + 36 * 60000 + 1000); await H.settle(p); R = await H.rd(p); const rs = R.res.find(q => q[0] === K + 2);
  const e2 = await p.evaluate(([k, ft]) => window.__gp.gxField(k).filter(q => q.t < ft).length + 1, [K + 2, b.run.ft]);
  ok(b.run.ft > a.run.ft && rs && rs[1] === e2 && rs[1] > 1, 'a slow run (' + (b.run.ft / 1000).toFixed(1) + ' s) places P' + (rs && rs[1]), rs);
  // late starts and the weekly limit
  await H.setT(p, H.openAt(K + 3, 28 * 60000)); r = await H.enter(p); ok(!r.ok && /closed/.test(r.why), 'starts close at 27 min (' + r.why + ')');
  const wk = await p.evaluate(k => window.__gp.gxWkOfK(k), K); const ks = []; for (let j = 4; ks.length < 6; j++) { const k = K + j; if (await p.evaluate(([k, w]) => window.__gp.gxWkOfK(k) === w, [k, wk])) ks.push(k); }
  const K2 = ks.pop(); await H.seedRes(p, ks.map(k => [k, 5, 10, 5000, 120000]));
  await H.setT(p, H.openAt(K2)); r = await H.enter(p); ok(!r.ok && /8 starts/.test(r.why), 'the 9th start of a week is refused (' + r.why + ')');
  // back to road returns to the last gate
  await p.evaluate(() => { const R = window.__gp.gxRd(); R.res = R.res.slice(0, 3); window.__gp.gxWr(R); }); r = await H.enter(p);
  if (r.ok) { await H.tick(p, 14, 0.25); await p.evaluate(() => { window.__gp.GXS.auto = 55; }); await H.tick(p, 30, 0.25); await p.evaluate(() => { window.__gp.GXS.auto = 0; window.__drive.teleport(500, 500, 0); });
    const g = await p.evaluate(() => { const G = window.__gp, M = G.GXS.run; M.as = undefined; return M.p; }); await p.evaluate(() => { const M = window.__gp.GXS.run; M.rs = 1; window.__gp.GXS.lx = 500; window.__gp.GXS.lz = 500; }); await H.tick(p, 2);
    await H.key(p, 'KeyR'); await H.tick(p, 2);
    const q = await p.evaluate(() => { const G = window.__gp, M = G.GXS.run, R = G.gxRoute(), c = R.cps[M.p - 1], P = window.__drive.P; return { d: Math.hypot(P.x - c.x, P.z - c.z), dq: M.dq, p: M.p }; });
    ok(q.d < 20 && !q.dq, 'back to road mid-run puts you at the last gate (' + q.d.toFixed(1) + ' m), still racing', q); }
  else ok(false, 'entry for the respawn check', r);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
