// mixed-version room: A and C on this build, B on v129.html (OLD). A has a finish in the open round and points this week: its presence carries gx
// (<= 40 B), C lists A's time and points (display only), B (v129) runs with no error. A forged peer (bad types, a time faster than any car, too many points,
// another week) is dropped by the sanitizer; a peer name with markup is shown as text. Payouts never depend on peers: C's round settles the same with or
// without A. Reloads in the room; presence stays under 960 B / 64 keys.
const H = require('./gh'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  await W.add('a'); await W.add('b', { file: process.env.OLD }); await W.add('c'); const [A, B, C] = ['a', 'b', 'c'].map(t => W.get(t));
  ok(await B.evaluate(() => !window.__gp && !!window.__stock), 'B runs v129 (no Grand Prix block)');
  for (const p of [A, C]) await H.clearGp(p);
  const k = H.K0; for (const p of W.P) await H.setT(p, H.openAt(k, 5 * 60000)); await W.step(3, 0.1);
  const wk = await A.evaluate(k => window.__gp.gxWkOfK(k), k), k0 = await A.evaluate(w => window.__gp.gxK(window.__gp.gxWkStart(w)), wk);
  await H.seedRes(A, [[k0 + 1, 1, 25, 40000, 110000], [k0 + 2, 2, 18, 25000, 112000]]); const ftA = await H.seedEnt(A, k, 52); await W.step(12, 0.1);
  const gx = await A.evaluate(() => window.__myPres && window.__myPres.gx); const sz = JSON.stringify({ gx }).length - 2;
  ok(Array.isArray(gx) && gx[1] === 43 && gx[3] === Math.round(ftA / 100) && sz <= 40, 'A sends gx ' + JSON.stringify(gx) + ' (' + sz + ' B)', gx);
  const pc = await C.evaluate(() => window.__gp.gxPeers()); ok(pc.length === 1 && pc[0].pts === 43 && pc[0].ft === Math.round(ftA / 100) * 100, 'C sees A: 43 pts and the round time', pc);
  await C.evaluate(() => window.__gp.gxPanel(true)); await W.step(4, 0.1); const txt = await C.evaluate(() => document.getElementById('gxB').textContent);
  ok(/PA \(player\)/.test(txt) && /43 pts/.test(txt), 'C\'s panel lists A as a player row (display only)'); await C.evaluate(() => window.__gp.gxPanel(false));
  // forged peers
  await C.evaluate(([w, k]) => { const P = (id, n, gx) => { window.__peers[id] = { peer: id, sameTab: false, kind: 'viewer', presence: Object.assign({}, window.__peers.a.presence, { n, gx }), updatedAt: window.__vt }; };
    P('f1', 'X', ['a', 1, 2, 3]); P('f2', 'Y', [w % 10000, 999, k % 100000, 10]); P('f3', 'Z', [(w + 1) % 10000, 50, k % 100000, 1000]); P('f4', '<img src=x onerror=alert(1)>', [w % 10000, 30, k % 100000, 5]); P('f5', 'V', [w % 10000, 20, k % 100000, 1, 9]); }, [wk, k]);
  await H.tick(C, 6, 0.2); const pf = await C.evaluate(() => window.__gp.gxPeers());
  const f4 = pf.find(q => /img/.test(q.n)); ok(pf.length === 2 && f4 && f4.ft === 0 && !/[<>=]/.test(f4.n) && f4.pts === 30, 'forged peers: bad types, 999 points, another week and 5 fields dropped; a too-fast time ignored; markup stripped from the name', pf);
  await C.evaluate(() => window.__gp.gxPanel(true)); await H.tick(C, 3); ok(await C.evaluate(() => !document.querySelector('#gxPan img')), 'no markup reaches the panel'); await C.evaluate(() => { window.__gp.gxPanel(false); for (const id of ['f1', 'f2', 'f3', 'f4', 'f5']) delete window.__peers[id]; });
  // C's own round settles independent of peers
  const ftC = await H.seedEnt(C, k, 53); for (const p of W.P) await H.setT(p, k * H.SLOT + 36 * 60000 + 1000); await W.step(3, 0.1); await H.settle(C); await W.step(2, 0.1);
  const rc = (await H.rd(C)).res.find(r => r[0] === k), want = await C.evaluate(([k, ft]) => window.__gp.gxField(k).filter(q => q.t < ft).length + 1, [k, ftC]);
  ok(rc && rc[1] === want, 'C\'s place is against the seeded pros only (P' + want + '), A\'s faster time does not push it down', rc);
  await W.reload('b'); await W.step(10, 0.1); await W.reload('a'); await W.step(10, 0.1);
  const RA = await H.rd(A); ok(RA.res.length + RA.ent.length === 3, 'A keeps its results and its entry across a reload in the mixed room', RA);
  const seen = await B.evaluate(() => [...window.__drive.NET.rem.values()].map(r => r.name)); ok(seen.length === 2, 'B (v129) sees A and C', seen);
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => [window.__presMax, window.__presKeys]))); console.log('presence max / keys', JSON.stringify(pm)); ok(pm.every(x => x[0] < 960 && x[1] <= 64), 'presence under 960 B / 64 keys', pm);
  const errs = W.errs(); ok(errs.length === 0, 'no page errors on A, B (v129) or C', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
