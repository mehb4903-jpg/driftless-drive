// mixed-version room: A and C on this build, B on v131.html (OLD). A rides the crawler and walks, climbs a wall, fires the cannon. B (v131) draws A with
// the CARS[1] fallback (a Coupe) and throws nothing; C draws a crawler whose legs move while A walks, its tag above the body, and sees the climb in the
// pose (pitched up the wall). Nobody's presence grows (no new field); presence stays under 960 B / 64 keys; reloads in the room; no errors anywhere.
const H = require('./mk'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  await W.add('a'); await W.add('b', { file: process.env.OLD }); await W.add('c'); const [A, B, C] = ['a', 'b', 'c'].map(t => W.get(t));
  ok(await B.evaluate(() => !window.__mech && !!window.__gal), 'B runs v131 (no crawler block)');
  for (const p of [A, C]) await H.clearMech(p); for (const p of W.P) { await H.foot(p); } await H.at(A, 0, 420, 0); await H.at(B, 6, 450, 0); await H.at(C, -6, 450, 0);
  const k0 = await Promise.all(W.P.map(p => p.evaluate(() => Object.keys(window.__myPres || {}).sort().join())));
  await H.ride(A); await W.step(12, 0.1);
  const bs = await B.evaluate(() => { const r = [...window.__drive.NET.rem.values()].find(q => q.name === 'PA'); return r && { id: r.carId, car: r.car && r.car.id, mesh: !!r.mesh }; });
  ok(bs && bs.id === 'crawler' && bs.car === 'coupe' && bs.mesh, 'B (v131) shows A\'s crawler with its CARS[1] fallback (a Coupe), no error', bs);
  const legs = () => C.evaluate(() => { const r = [...window.__drive.NET.rem.values()].find(q => q.name === 'PA'); if (!r || !r.mesh || !r.mesh.userData.cw) return null; const a = r.mesh.userData.cw.legs.instanceMatrix.array; let s = 0; for (let i = 0; i < a.length; i += 7) s += a[i] * (i % 13 + 1); return { s, tag: r.tag.position.y - r.pos.y, car: r.carId, pitch: new (r.mesh.rotation.constructor)().setFromQuaternion(r.mesh.quaternion, 'YXZ').x }; });
  const l0 = await legs(); await H.keyDown(A, 'KeyW', true); await W.step(15, 1 / 30); const l1 = await legs(); await W.step(5, 1 / 30); const l2 = await legs(); await H.keyDown(A, 'KeyW', false); await W.step(10, 1 / 30);
  ok(l0 && l0.car === 'crawler' && l0.tag > 9 && Math.abs(l1.s - l0.s) > 1e-3 && Math.abs(l2.s - l1.s) > 1e-3, 'C (this build) draws a crawler whose legs move while A walks; the name tag sits above it (+' + (l0 && l0.tag.toFixed(1)) + ' m)', [l0, l1, l2]);
  /* A climbs a wall: C sees the pose */
  const w = await A.evaluate(() => { const D = window.__drive, M = window.__mech; for (const arr of D.CITY.boxes) { if (!arr) continue; for (const q of arr) { if (q[4] < 26 || q[4] > 60 || q[1] - q[0] < 16 || q[3] - q[2] < 16) continue; const x = q[0] - 8, z = (q[2] + q[3]) / 2, g = D.groundAt(x, z, 100); if (g > 9 || M.cwBoxAt(x, z, g, M.CWR)) continue; return { x, z }; } } return null; });
  await H.at(A, w.x, w.z, -Math.PI / 2); await H.at(C, w.x - 30, w.z, -Math.PI / 2); await H.keyDown(A, 'KeyW', true); for (let i = 0; i < 30; i++) { await W.step(1, 1 / 15); if (await A.evaluate(() => window.__mech.CW.m === 'w' && window.__drive.P.y > 14)) break; } await H.keyDown(A, 'KeyW', false); await W.step(10, 1 / 30);
  const lc = await legs(); ok(lc && Math.abs(lc.pitch) > 1.2, 'C sees A climbing: the remote crawler is pitched up the wall (' + (lc && lc.pitch.toFixed(2)) + ' rad)', lc);
  /* the cannon in the room */
  await A.evaluate(() => { window.__mech.CW.m = 'g'; window.__mech.CW.wall = null; }); await H.at(A, 0, 420, 0); await W.step(4, 0.1); const f = await A.evaluate(() => window.__mech.cwFire()); await W.step(30, 1 / 30);
  ok(f, 'A fires the chest cannon in the room'); 
  const k1 = await Promise.all(W.P.map(p => p.evaluate(() => Object.keys(window.__myPres || {}).sort().join()))); ok(JSON.stringify(k0) === JSON.stringify(k1) && k1[0] === k1[1], 'no presence field added on any page; A\'s keys equal B\'s (v131)');
  await W.reload('b'); await W.step(10, 0.1); await W.reload('a'); await W.step(10, 0.1);
  ok(await A.evaluate(() => window.__mech.isCw()), 'A reloads into the crawler (dd-mech drv)');
  for (const [nm, p] of [['B (v131)', B], ['C', C]]) { const seen = await p.evaluate(() => [...window.__drive.NET.rem.values()].map(r => r.name + ':' + r.carId)); ok(seen.length === 2 && seen.includes('PA:crawler'), nm + ' sees the other two, A as the crawler id', seen); }
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => [window.__presMax, window.__presKeys]))); console.log('presence max / keys', JSON.stringify(pm)); ok(pm.every(x => x[0] < 960 && x[1] <= 64), 'presence under 960 B / 64 keys', pm);
  const errs = W.errs(); ok(errs.length === 0, 'no page errors on A, B (v131) or C', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
