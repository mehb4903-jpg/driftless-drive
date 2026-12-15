// mp: two pages. A picks up a fare: A's presence carries a small jb, B sees A's passenger and the TAXI sign on A's car; then a delivery box;
// when A's job ends B's marker goes. Fares and money stay local: B's jobs and cash do not move. Bad jb values are ignored.
const H = require('./jh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch();
  const A = await H.page(br, { room: 'pa' }), B = await H.page(br, { room: 'pb' }); await H.start(A); await H.start(B);
  const sync = async () => { const [pa, pb] = await Promise.all([A.evaluate(() => [window.__myPres, window.__vt]), B.evaluate(() => [window.__myPres, window.__vt])]);
    await Promise.all([B.evaluate(([pr, vt]) => { if (pr) window.__peers.pa = { peer: 'pa', sameTab: false, kind: 'viewer', presence: pr, updatedAt: vt }; }, pa), A.evaluate(([pr, vt]) => { if (pr) window.__peers.pb = { peer: 'pb', sameTab: false, kind: 'viewer', presence: pr, updatedAt: vt }; }, pb)]); };
  const step = async n => { for (let i = 0; i < n; i++) { await Promise.all([H.tick(A, 1), H.tick(B, 1)]); await sync(); } };
  await H.ground(A); await H.ground(B); const c = await H.fareHere(A, 'std'); await H.at(A, c.rx, c.rz); await B.evaluate(([x, z]) => window.__drive.teleport(x + 30, z, -Math.PI / 2), [c.rx, c.rz]);
  await step(10); ok(await A.evaluate(() => window.__myPres && !('jb' in window.__myPres)), 'no job: no jb key in the presence');
  const cashB = await H.cash(B);
  await H.pressF(A); await step(12);
  const pr = await A.evaluate(() => window.__myPres); ok(Array.isArray(pr.jb) && pr.jb[0] === 1 && JSON.stringify(pr.jb).length <= 14, 'A\'s presence carries jb ' + JSON.stringify(pr.jb) + ' (' + JSON.stringify(pr.jb).length + ' B)');
  let v = await B.evaluate(() => { const e = window.__jobs.JB.rem.get('pa'); if (!e) return null; const g = e.g; let mesh = 0, spr = 0; g.traverse(o => { if (o.isMesh) mesh++; if (o.isSprite) spr++; }); return { vis: g.visible, mesh, spr, x: g.matrix.elements[12], z: g.matrix.elements[14] }; });
  const ap = await A.evaluate(() => [window.__drive.P.x, window.__drive.P.z]);
  ok(v && v.vis && v.mesh >= 1 && v.spr === 1 && Math.hypot(v.x - ap[0], v.z - ap[1]) < 4, 'B sees A\'s passenger and the TAXI sign on A\'s car', v);
  ok(await B.evaluate(() => !window.__jobs.jbLoad().run && window.__jobs.JB.fares.every(f => !f.m || f.m.parent)) && await H.cash(B) === cashB, 'B has no job and no cash from A\'s fare');
  await B.evaluate(() => window.__drive.draw()); await B.screenshot({ path: __dirname + '/shots/mp-b-sees-taxi.png' });
  await A.evaluate(() => window.__jobs.jbFail('test')); await step(6);
  ok(await B.evaluate(() => !window.__jobs.JB.rem.get('pa')), 'A\'s job ends: B\'s marker goes');
  // a delivery box
  await A.evaluate(() => { const J = window.__jobs, d = J.jbDepots()[1]; J.jbStart('delivery', 'pkg', d, { x: d.x + 500, z: d.z }); }); await step(6);
  v = await B.evaluate(() => { const e = window.__jobs.JB.rem.get('pa'); return e ? { k: e.k, vis: e.g.visible } : null; }); ok(v && v.k.startsWith('2,1,') && v.vis, 'B sees A\'s package job', v);
  await A.evaluate(() => window.__jobs.jbFail('test'));
  // garbage jb is ignored
  ok(await B.evaluate(() => { const J = window.__jobs; return [[1, 9, 1], [3, 0, 0], [1, 0], 'x', [1, 0, 1000], [2, 4, 999.5], { a: 1 }].every(q => J.jbOk(q) === null) && !!J.jbOk([2, 4, 999]); }), 'bad jb values are refused');
  await B.evaluate(() => { const pr = Object.assign({}, window.__peers.pa.presence, { jb: [1, 99, 5] }); window.__peers.pa.presence = pr; }); await Promise.all([H.tick(A, 1), H.tick(B, 1)]);
  ok(await B.evaluate(() => !window.__jobs.JB.rem.get('pa')), 'an out-of-range variant shows nothing');
  const sz = await A.evaluate(() => JSON.stringify(window.__myPres).length); console.log('presence size A', sz);
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3));
  await br.close(); H.done(); })();
