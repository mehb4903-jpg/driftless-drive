// draw calls: everything of ours on vs off (the decoration on the truck, the open hatch, the queue). Driving: +1; serving with a queue: <= +3; no shadow casting.
// The whole food truck serving vs a stock box truck at the same spot: <= +4. Away from the truck (another car): +0.
const H = require('./th.js'), ok = H.ok;
const meas = p => p.evaluate(() => { const D = window.__drive, X = window.__truck, m = X.ftModel(), u = m ? m.userData : {}, ms = [u.ftDeco, u.ftSrv, X.FT.cust].filter(Boolean);
  D.draw(); const on = D.ri().calls, v = ms.map(q => q.visible); ms.forEach(q => q.visible = false); D.draw(); const off = D.ri().calls; ms.forEach((q, i) => q.visible = v[i]);
  return { d: on - off, on, off, vis: ms.filter(q => q.visible).length, sh: ms.some(q => q.castShadow) }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.wipe(p); await p.evaluate(() => window.__drive.setTod(0.5)); await H.own(p);
  await H.at(p, ...H.SPOT); await H.tick(p, 4); let m = await meas(p); ok(m.d === 0 && m.vis === 0, 'not in the truck, none parked: +0', m);
  await H.drive(p, ...H.SPOT); await p.evaluate(() => { const X = window.__truck; X.ftProp(1); const t = X.tmLoad(true); t.st = [300, 300, 0, 0]; X.tmSave(t); }); await H.tick(p, 4);
  m = await meas(p); ok(m.d === 1 && m.vis === 1 && !m.sh, 'driving the truck (decoration + burger): +' + m.d, m);
  await H.key(p, 'KeyF'); await H.tick(p, 300, 1 / 10); const q = await p.evaluate(() => window.__truck.FT.srv.q.length);
  m = await meas(p); ok(m.d <= 3 && m.vis === 3 && !m.sh, 'serving with ' + q + ' in line: +' + m.d + ' (' + m.off + ' -> ' + m.on + ')', m);
  const fullT = m.on; await H.shot(p, 'draw-serving.png');
  // the same spot in a stock box truck
  await p.evaluate(() => window.__truck.ftServe(false)); await p.evaluate(() => { const D = window.__drive; D.setCar(D.CARS.findIndex(c => c.id === 'ttruck')); }); await H.at(p, ...H.SPOT); await H.tick(p, 4);
  const box = await p.evaluate(() => { const D = window.__drive; D.draw(); return D.ri().calls; });
  ok(fullT - box <= 4, 'the food truck serving vs a stock box truck here: +' + (fullT - box) + ' (' + box + ' -> ' + fullT + ')');
  // parked and serving on foot: still on the parked truck
  await p.evaluate(() => window.__truck.ftDriveIt()); await H.at(p, ...H.SPOT); await p.evaluate(() => window.__truck.ftServe(true)); await H.tick(p, 30, 1 / 10); await p.evaluate(() => window.__drive.getOut(true)); await H.tick(p, 60, 1 / 10);
  m = await meas(p); ok(m.d <= 3 && !m.sh, 'parked, serving on foot: +' + m.d, m);
  await p.evaluate(() => window.__truck.ftServe(false)); await H.tick(p, 3); m = await meas(p); ok(m.d <= 1, 'window closed: +' + m.d + ' (the decoration)', m);
  // far away in another car: our meshes are not drawn
  await p.evaluate(() => window.__drive.setCar(1)); await H.at(p, -1800, 900, 0); await H.tick(p, 4); m = await meas(p); ok(m.d === 0, 'far away in another car: +0', m);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
