// cheat: A hosts a $2,000 Downtown Dash, B and C join, D bets $1,000 on B. Mid-race B reports an impossible time (every split 1 s apart),
// C reports a finish with a checkpoint skipped, and a stranger 'z' (not on the grid) reports a finish and later poses as a host with a forged result.
// Every page rejects B and C, ignores z, and agrees A won; A alone is paid the pot (3 fees less 10%), D's bet on B loses. Also unit checks of rcCheck.
const H = require('./mh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = await H.world(br, ['a', 'b', 'c', 'd']); const [A, B, C, D] = ['a', 'b', 'c', 'd'].map(t => W.get(t));
  // unit checks of the finish check on one page
  const u = await A.evaluate(() => { const X = window.__race; X.rcRoutes(); const R = X.RCR[0], n = R.cps.length, ok = [], legit = R.cps.map((c, i) => Math.round(c.s / 30 * 1000) + 1 + i);
    ok.push(X.rcCheck(R, legit, legit[n - 1], 'hatch', 300));
    ok.push(!X.rcCheck(R, legit.slice(0, n - 1), legit[n - 2], 'hatch', 300));                                    // a checkpoint skipped
    ok.push(!X.rcCheck(R, legit.map((v, i) => (i + 1) * 1000), n * 1000, 'hatch', 300));                       // impossible time
    ok.push(!X.rcCheck(R, legit.map((v, i) => i === 3 ? legit[5] : v), legit[n - 1], 'hatch', 300));           // out of order
    ok.push(!X.rcCheck(R, legit, legit[n - 1], 'nosuchcar', 300));
    const fly = window.__drive.CARS.find(c => c.plane || c.heli || c.sjet); ok.push(!fly || !X.rcCheck(R, legit, legit[n - 1], fly.id, 300));   // not a ground car
    const v = window.__drive.CARS.find(c => c.id === 'hatch'), vb = v.base ? v.base.vmax : v.vmax, t = Math.ceil(R.lc / (vb * 1.36 * 1.15 * 1.3) * 1000);
    const fast = R.cps.map((c, i) => Math.round(t * (i + 1) / n)); ok.push(!X.rcCheck(R, fast, fast[n - 1], 'hatch', 99999));   // a claimed top speed beyond full upgrades is capped
    return ok; });
  ok(u.every(Boolean), 'rcCheck: legit passes; skipped, impossible, out-of-order, unknown car, flying car and an inflated top speed all fail', u);
  for (const [i, p] of [A, B, C].entries()) await H.toStart(p, 0, i);
  await D.evaluate(() => { const X = window.__race, D = window.__drive; X.rcRoutes(); const q = X.rcAt(X.RCR[0], 600, 0); D.teleport(q[0], q[1], q[2]); });
  await W.step(5); const c0 = {}; for (const p of W.P) c0[p.tag] = (await H.st(p)).cash;
  ok(await A.evaluate(() => window.__race.rcStartLobby(0, 1)), 'A opens a $2,000 lobby'); await W.step(6);
  ok(await B.evaluate(() => window.__race.rcJoin(0)) && await C.evaluate(() => window.__race.rcJoin(0)), 'B and C join'); await W.step(12);
  ok(!!(await D.evaluate(() => window.__race.rcBet(0, 'b', 1000))), 'D bets $1,000 on B');
  let s; for (let i = 0; i < 40; i++) { await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st)); if (s.every(x => x.T[0].ph === 1)) break; }
  ok(s.slice(0, 3).every(x => x.ent && x.ent.lk === 1), 'all three locked in');
  const rid = s[0].T[0].rid;
  // the stranger z: copies D's presence, says it raced and finished fast (it is not on the grid)
  const fakeR = await A.evaluate(rid => { const R = window.__race.RCR[0], n = R.cps.length, sp = R.cps.map((c, i) => Math.round(c.s / 30 * 1000) + 1 + i); return [0, rid, 2, 'hatch', 300, n, Math.round(R.L), sp, sp[n - 1], 0, 1]; }, rid);
  const dp = await D.evaluate(() => JSON.stringify(window.__myPres));
  const inject = async (rc) => { for (const p of W.P) await p.evaluate(([dp, rc]) => { const o = JSON.parse(dp); o.n = 'Zed'; o.rc = rc; window.__peers.z = { peer: 'z', sameTab: false, kind: 'viewer', presence: o, updatedAt: window.__vt }; }, [dp, rc]); };
  await inject({ r: fakeR });
  for (const [p, v] of [[A, 25], [B, 30], [C, 27]]) await p.evaluate(v => { window.__race.RC.auto = v; }, v);
  await W.step(30, 0.1);
  // B forges an impossible time, C a finish with a checkpoint skipped
  await B.evaluate(() => { const X = window.__race, M = X.RC.me, n = X.RCR[0].cps.length; M.sp = Array.from({ length: n }, (v, i) => (i + 1) * 1000); M.p = n; M.ft = n * 1000; });
  await C.evaluate(() => { const X = window.__race, M = X.RC.me, R = X.RCR[0], n = R.cps.length; M.sp = R.cps.slice(0, n - 1).map((c, i) => Math.round(c.s / 20 * 1000) + 1 + i); M.p = n; M.ft = M.sp[n - 2]; });
  await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st));
  console.log('rej', JSON.stringify(s.map(x => [x.id, x.T[0].rej, x.T[0].fin])));
  ok(s.every(x => x.T[0].rej.includes('b') && x.T[0].rej.includes('c')), 'every page rejects B (impossible time) and C (skipped checkpoint)');
  ok(s.every(x => !x.T[0].fin.some(q => q[0] === 'z') && !x.T[0].ack.includes('z')), 'z is ignored everywhere: not on the grid');
  for (let i = 0; i < 200; i++) { await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st)); if (s.every(x => x.done.length)) break; }
  await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st));
  console.log('done', JSON.stringify(s.map(x => [x.id, x.done, x.T[0].res])));
  const ord = s.map(x => JSON.stringify((x.done.find(q => q[0] === rid) || [])[1]));
  ok(ord.every(o => o === '["a"]'), 'all four pages agree: A wins, B and C are out, z is not there', ord);
  const d = {}; for (const x of s) d[x.id] = x.cash - c0[x.id]; console.log('cash changes', JSON.stringify(d));
  ok(d.a === -2000 + 5400 && d.b === -2000 && d.c === -2000, 'only A is paid the pot ($5,400); the cheaters lose their fees');
  ok(d.d === -1000, 'D\'s bet on the cheater B loses');
  // z now poses as a higher-epoch host of the same race with a forged result: nothing changes
  const fakeH = await A.evaluate(rid => { const X = window.__race, T = X.RC.T[0], s = T.s; return [0, rid, s.e + 50, 7, 2, 0, Math.round(s.el * 10), s.ti, s.sd, ['a', 'b', 'c', 'z'], 1, 0, [], [], [['z', 60000], ['c', 61000], ['b', 1000]]]; }, rid);
  for (let i = 0; i < 20; i++) { fakeH[3] = 8 + i; await inject({ h: [fakeH] }); await W.step(1, 0.1); }
  const s2 = await Promise.all(W.P.map(H.st));
  ok(s2.every((x, i) => x.cash === s[i].cash), 'a forged result after the fact pays nobody and refunds nothing');
  ok(s2.every(x => JSON.stringify((x.done.find(q => q[0] === rid) || [])[1]) === '["a"]'), 'the recorded result stays A');
  ok(s2.every(x => !x.hist.Zed && (!x.hist.PB || x.hist.PB[0] === 0) && x.hist.PA && x.hist.PA[0] === 1), 'history counts A\'s win only (no z, no win for B)');
  for (const p of W.P) await p.evaluate(() => { delete window.__peers.z; });
  await H.shot(B, 'cheat-b.png');
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5)); await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
