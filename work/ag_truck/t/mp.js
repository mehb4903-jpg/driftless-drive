// multiplayer presence: two pages in a mock room. A drives its food truck: A's presence carries ftk (8 chars) only while in the truck;
// B sees the truck in A's paint and roof prop, and the serving hatch while A serves. Bad ftk values fall back to stock paint. Cash, stock and haul stay local.
const H = require('./th.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch();
  const A = await H.open(br, { room: 'pa' }), B = await H.open(br, { room: 'pb' });
  await H.wipe(A); await H.wipe(B);
  const sync = async () => { const [pa, pb] = await Promise.all([A.evaluate(() => [window.__myPres, window.__vt]), B.evaluate(() => [window.__myPres, window.__vt])]);
    await Promise.all([B.evaluate(([pr, vt]) => { if (pr) window.__peers.pa = { peer: 'pa', sameTab: false, kind: 'viewer', presence: pr, updatedAt: vt }; }, pa), A.evaluate(([pr, vt]) => { if (pr) window.__peers.pb = { peer: 'pb', sameTab: false, kind: 'viewer', presence: pr, updatedAt: vt }; }, pb)]); };
  const step = async n => { for (let i = 0; i < n; i++) { await Promise.all([H.tick(A, 1), H.tick(B, 1)]); await sync(); } };
  const remA = () => B.evaluate(() => { const r = [...window.__drive.NET.rem.values()][0]; if (!r || !r.mesh) return null; const u = r.mesh.userData; return { car: r.carId, ftk: r.pres && r.pres.ftk, col: u.ftCol, dk: u.ftDk, deco: !!u.ftDeco, srv: !!(u.ftSrv && u.ftSrv.visible) }; });
  await step(8);
  ok(await A.evaluate(() => window.__myPres && !('ftk' in window.__myPres)), 'no truck: no ftk key in the presence');
  await H.own(A); await A.evaluate(() => { window.__truck.ftPaint(3); window.__truck.ftProp(1); });
  const o = await A.evaluate(() => window.__truck.ftLoad()); ok(o.own && o.prop === 1, 'A owns the truck with paint ' + o.col + ' and the burger on the roof', o);
  await H.own(B); const cashB = await H.cash(B), recB = await B.evaluate(() => JSON.stringify(window.__truck.ftLoad())), haulB = (await H.haul(B)).items.length, tillB = await B.evaluate(() => localStorage.getItem('dd-ftill'));
  await step(4); ok(await A.evaluate(() => !('ftk' in window.__myPres)), 'owning it but driving another car: still no ftk');
  await H.drive(A, H.SPOT[0], H.SPOT[1], 0); await H.at(B, H.SPOT[0] + 10, H.SPOT[1] + 25, 0); await step(10);
  let pr = await A.evaluate(() => window.__myPres); ok(pr.c === 'ftruck' && typeof pr.ftk === 'string' && pr.ftk === o.col.slice(1) + '01' && JSON.stringify({ ftk: pr.ftk }).length <= 20, 'A in the truck: presence carries ftk ' + pr.ftk + ' (' + JSON.stringify({ ftk: pr.ftk }).length + ' B with the key)');
  let r = await remA(); ok(r && r.car === 'ftruck' && r.col === o.col && r.dk === o.col + 1 && r.deco && !r.srv, 'B sees A\'s truck in A\'s paint with the roof prop, hatch shut', r);
  await H.tick(A, 30); ok(await A.evaluate(() => { const X = window.__truck; X.ftRestock(0); return X.ftServe(true); }), 'A restocks and opens the window'); await step(6);
  pr = await A.evaluate(() => window.__myPres); r = await remA();
  ok(pr.ftk && pr.ftk[6] === '1' && r && r.srv, 'A serves: ftk says 1 and B sees the open hatch and awning', [pr.ftk, r]);
  await H.shot(B, 'mp-b-sees-truck.png');
  // draw calls on B for A's truck dressing: deco +1, serve +1
  const dc = await B.evaluate(() => { const D = window.__drive, u = [...D.NET.rem.values()][0].mesh.userData; D.draw(); const on = D.ri().calls; const v = [u.ftDeco.visible, u.ftSrv.visible]; u.ftDeco.visible = false; u.ftSrv.visible = false; D.draw(); const off = D.ri().calls; u.ftDeco.visible = v[0]; u.ftSrv.visible = v[1]; return { on, off, sh: u.ftDeco.castShadow || u.ftSrv.castShadow }; });
  ok(dc.on - dc.off >= 1 && dc.on - dc.off <= 2 && !dc.sh, 'remote truck dressing: +' + (dc.on - dc.off) + ' draw calls, no shadows', dc);
  await A.evaluate(() => window.__truck.ftServe(false)); await step(6);
  r = await remA(); ok(r && !r.srv && (await A.evaluate(() => window.__myPres.ftk))[6] === '0', 'A closes the window: B\'s hatch shuts', r);
  // bad ftk: stock paint, no prop
  const stock = await B.evaluate(() => window.__truck.FTPAINT[0][1]);
  for (const bad of ['zzzzzz01', 'ff000019', 'ff00002', 12345678, '<b>x</b>', 'ff0000011', null]) {
    await B.evaluate(b => { const p = window.__peers.pa; p.presence = Object.assign({}, p.presence, { ftk: b }); }, bad); await H.tick(B, 2);
    r = await remA(); ok(r && r.car === 'ftruck' && r.col === stock && r.dk === stock + 0 && !r.srv, 'bad ftk ' + JSON.stringify(bad) + ' -> stock paint, no prop', r); }
  // A leaves the truck: ftk goes
  await A.evaluate(() => window.__drive.setCar(0)); await step(6);
  ok(await A.evaluate(() => !('ftk' in window.__myPres)), 'A drives another car: ftk leaves the presence');
  ok(await H.cash(B) === cashB && await B.evaluate(() => JSON.stringify(window.__truck.ftLoad())) === recB && (await H.haul(B)).items.length === haulB && await B.evaluate(() => localStorage.getItem('dd-ftill')) === tillB, 'B\'s cash, truck, till and haul are untouched by A');
  await H.drive(A); await A.evaluate(() => window.__truck.ftServe(true)); await step(3);
  const sz = await A.evaluate(() => JSON.stringify(window.__myPres).length); console.log('presence size A (in the truck, serving)', sz);
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
