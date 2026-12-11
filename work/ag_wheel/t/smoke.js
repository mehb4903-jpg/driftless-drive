// smoke: the start screen loads with no page errors; the casino builds; screenshots of the wheel, the floor and the security room.
const H = require('./h.js');
(async () => {
  const br = await H.browser(), p = await H.page(br);
  await p.evaluate(() => new Promise(r => setTimeout(r, 1500)));
  await p.screenshot({ path: H.path.join(H.OUT, 'shot_start.png') });
  H.ok(p.errs.length === 0, 'start screen: no page errors ' + JSON.stringify(p.errs.slice(0, 3)));
  await H.start(p); await H.goCasino(p, 0, -95, 0);
  const st = await p.evaluate(() => { const D = window.__drive; return { foot: D.foot(), slots: D.CASSLOTS.length, face: !!D.WHEEL.face, pad: !!D.WHEEL.pad, guard: D.CAS.guard, err: D.WHEEL.err || '' }; });
  H.ok(st.foot && st.slots >= 70 && st.slots <= 80 && st.face && st.pad && st.guard && st.guard.yaw === -Math.PI / 2, 'casino built: ' + JSON.stringify(st));
  const shot = async (name, set) => { await p.evaluate(set); await p.evaluate(() => { const D = window.__drive; D.tick(1 / 30); }); await p.evaluate(set); await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: H.path.join(H.OUT, name) }); };
  await H.tick(p, 30);
  await shot('shot_wheel.png', () => { const D = window.__drive, M = D.MALLI, c = D.cam(); c.position.set(M.x + 3, M.y + 4.2, M.z - 92); c.lookAt(M.x + 2, M.y + 4.5, M.z - 107); });
  await shot('shot_overview.png', () => { const D = window.__drive, M = D.MALLI, c = D.cam(); c.position.set(M.x - 40, M.y + 8.6, M.z - 84); c.lookAt(M.x + 10, M.y + 2, M.z - 118); });
  await shot('shot_security.png', () => { const D = window.__drive, M = D.MALLI, c = D.cam(); c.position.set(M.x + 30, M.y + 3.0, M.z - 118); c.lookAt(M.x + 42, M.y + 2.2, M.z - 130); });
  await shot('shot_secin.png', () => { const D = window.__drive, M = D.MALLI, c = D.cam(); c.position.set(M.x + 38.5, M.y + 2.4, M.z - 129.5); c.lookAt(M.x + 50, M.y + 1.4, M.z - 135); });
  await shot('shot_slots.png', () => { const D = window.__drive, M = D.MALLI, c = D.cam(); c.position.set(M.x - 40, M.y + 2.6, M.z - 100); c.lookAt(M.x - 52, M.y + 1.6, M.z - 118); });
  await shot('shot_cage.png', () => { const D = window.__drive, M = D.MALLI, c = D.cam(); c.position.set(M.x - 14, M.y + 3.0, M.z - 122); c.lookAt(M.x, M.y + 2.4, M.z - 138); });
  await p.evaluate(() => window.__drive.wheelRigOpen()); await shot('shot_rig.png', () => {}); await p.evaluate(() => window.__drive.wheelRigClose());
  const calls = {}; for (const [n, v] of [['wheel', [3, 4.2, -92, 2, 4.5, -107]], ['floor', [-40, 8.6, -84, 10, 2, -118]], ['hall', [-26, 1.6, -60, -26, 1.6, -100]]]) { await p.evaluate(v => { const D = window.__drive, M = D.MALLI, c = D.cam(); D.tick(1 / 30); c.position.set(M.x + v[0], M.y + v[1], M.z + v[2]); c.lookAt(M.x + v[3], M.y + v[4], M.z + v[5]); D.draw(); }, v); calls[n] = await p.evaluate(() => window.__drive.ri()); }
  console.log('DRAWCALLS', JSON.stringify(calls));
  const ri = await p.evaluate(() => window.__drive.ri()); console.log('render info (security inside view)', JSON.stringify(ri));
  H.ok(p.errs.length === 0, 'no page errors after the casino visit ' + JSON.stringify(p.errs.slice(0, 3)));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
