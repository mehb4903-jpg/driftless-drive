// screenshots of the crawler (deviceScaleFactor 2): walking in the city, climbing a tower wall, and waiting at the hangar by the UFO Crash Site.
const H = require('./mk'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a', { vp: { width: 1280, height: 720 }, ctx: { deviceScaleFactor: 2 } }); await H.clearMech(p);
  await p.addStyleTag({ content: '.keys,#toast{display:none!important}' }); await p.evaluate(() => window.__drive.setTodRaw(0.42)); await H.at(p, 0, 420, 0); await H.ride(p);
  await H.keyDown(p, 'KeyW', true); await H.tick(p, 70); await H.keyDown(p, 'KeyW', false); await H.tick(p, 3); ok(await p.evaluate(() => window.__drive.P.z < 400), 'it walked down the street');
  await p.evaluate(() => { window.__mech.CW.camOk = false; }); await H.tick(p, 2); await H.shot(p, 'crawler_walk.png'); ok(true, 'shots/crawler_walk.png');
  /* a wall */
  const w = await p.evaluate(() => { const D = window.__drive, M = window.__mech; for (const arr of D.CITY.boxes) { if (!arr) continue; for (const q of arr) { if (q[4] < 28 || q[4] > 50 || q[1] - q[0] < 14 || q[3] - q[2] < 14) continue; const x = q[0] - 7, z = (q[2] + q[3]) / 2, g = D.groundAt(x, z, 100); if (g > 9 || M.cwBoxAt(x, z, g, M.CWR)) continue; return { x, z, top: q[4] }; } } return null; });
  await H.at(p, w.x, w.z, -Math.PI / 2); await H.keyDown(p, 'KeyW', true); await H.tick(p, 50); await H.keyDown(p, 'KeyW', false); await H.tick(p, 5);
  await p.evaluate(() => { window.__mech.CW.camOk = false; }); await H.tick(p, 2); await H.shot(p, 'crawler_climb.png'); ok(await p.evaluate(() => window.__mech.CW.m === 'w'), 'shots/crawler_climb.png (on the wall)');
  /* the hangar */
  await H.foot(p); const s = await H.atSite(p); await p.evaluate(() => { const M = window.__mech, R = M.cwRd(); R.mk = { id: 'cw-abcdef', at: Date.now(), set: 3, val: 120000, sd: 5, st: 'built', how: '', pay: 0 }; M.cwWr(R); });
  await p.evaluate(s => { const D = window.__drive; D.teleport(s.ax + Math.sin(s.yaw) * 26 + 7, s.az + Math.cos(s.yaw) * 26, s.yaw + 0.25); }, s); await H.tick(p, 8); await H.shot(p, 'crawler_hangar.png'); ok(true, 'shots/crawler_hangar.png');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
