// 5. supersonic jet: A flies, B is the target, C stands 4 m from B, D 70 m away. Lock, missile, explosion, cannon, flares, sonic boom.
const H = require('./h4.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  for (const t of ['a', 'b', 'c', 'd']) await W.add(t);
  const [A, B, C, Dd] = ['a', 'b', 'c', 'd'].map(t => W.get(t));
  await A.evaluate(() => { const D = window.__drive; D.UNL.copycat = 1; const i = D.CARS.findIndex(c => c.id === 'copycat'); if (D.foot()) D.getIn && D.getIn(); D.setCar(i); D.setAuto(false); D.MORPH.cool = 0; D.teleport(1300, 344, 0); });
  await B.evaluate(() => { const D = window.__drive; D.setAuto(false); if (D.foot()) D.getIn(); D.setCar(1); D.teleport(1300, 184, 0); });
  await H.onFoot(C, 1304, 184); await H.onFoot(Dd, 1300, 114);
  await W.step(12);
  await A.evaluate(() => { const D = window.__drive; D.morphTo('sjet'); D.P.y += 25; D.P.grounded = false; }); await W.step(12);
  const sees = await Promise.all([B, C, Dd].map(p => p.evaluate(() => { const q = window.__drive.NET.rem.get('a'); return q && q.carId; }))); ok(sees.every(c => c === 'sjet'), 'B, C, D see A as the jet ' + sees);
  const aim = (dist, dy) => A.evaluate(([dist, dy]) => { const D = window.__drive, P = D.P, q = D.NET.rem.get('b'); if (!q) return false; P.heading = 0; P.x = q.pred.x; P.z = q.pred.z + dist; P.y = q.pred.y + dy; P.vx = P.vy = P.vz = 0; P.grounded = false; D.SJ.pp = D.SJ.pr = 0; return true; }, [dist, dy]);
  for (let i = 0; i < 45; i++) { await aim(120, 12); await W.step(1); }
  let r = await A.evaluate(() => { const D = window.__drive, c = D.SJ.cand; return { t: D.SJ.lockT, id: c && c.r && c.r.id }; }); console.log('lock', r);
  ok(r.t >= 1 && r.id === 'b', 'A locks on to B');
  const warn = await Promise.all([B, C, Dd].map(p => p.evaluate(() => window.__drive.SJ.warned))); ok(warn[0] >= 1 && warn[1] === 0 && warn[2] === 0, 'only B gets the lock warning ' + warn);
  const hp0 = await Promise.all([B, C, Dd].map(H.me));
  await A.evaluate(() => window.__drive.sjMissile()); for (let i = 0; i < 4; i++) { await aim(120, 12); await W.step(1); }
  const ms = await Promise.all([B, C, Dd].map(p => p.evaluate(() => window.__drive.SJ.rMsl))); ok(ms.every(n => n === 1), 'B, C, D all see the missile ' + ms);
  for (let i = 0; i < 30; i++) { await W.step(2); if (await A.evaluate(() => window.__drive.SJ.msl.length === 0)) break; }
  await W.step(6);
  const hp1 = await Promise.all([B, C, Dd].map(H.me)); const booms = await Promise.all([B, C, Dd].map(p => p.evaluate(() => window.__drive.BOOMS().length)));
  console.log('hp before', JSON.stringify(hp0), 'after', JSON.stringify(hp1), 'booms', booms, 'A hits', await A.evaluate(() => window.__drive.SJ.hits));
  ok(hp1[0].hp < hp0[0].hp || hp1[0].dead > 0, 'B is hit');
  ok(hp1[1].ph < hp0[1].ph || hp1[1].dead > 0, 'C (4 m from B, on foot) takes blast damage');
  ok(hp1[2].ph === hp0[2].ph, 'D (70 m away) is unhurt');
  ok(booms.every(n => n > 0), 'all watchers see the explosion ' + booms);
  // sonic boom past everyone
  await A.evaluate(() => { const D = window.__drive, P = D.P, q = D.NET.rem.get('c'); D.sjToggle(false); P.q.set(0, 0, 0, 1); P.heading = 0; P.x = q.pred.x + 20; P.z = q.pred.z + 300; P.y = q.pred.y + 60; P.vx = 0; P.vy = 0; P.vz = -80; D.keys.ShiftLeft = true; });
  for (let i = 0; i < 30; i++) { await W.step(2); if (await A.evaluate(() => window.__drive.SJ.booms > 0)) break; }
  await W.step(4); await A.evaluate(() => { window.__drive.keys.ShiftLeft = false; });
  const rb = await Promise.all([B, C, Dd].map(p => p.evaluate(() => window.__drive.SJ.rBooms))); ok(rb.every(n => n === 1), 'B, C, D get the sonic boom ' + rb);
  // flares seen by all
  await A.evaluate(() => window.__drive.sjFlares()); await W.step(4);
  const fl = await Promise.all([B, C, Dd].map(p => p.evaluate(() => window.__drive.SJ.rFlares))); console.log('flares', fl);
  ok(fl.every(n => n >= 1), 'B, C, D see the flares ' + fl);
  // cannon at D
  await A.evaluate(() => { const D = window.__drive; D.SJ.heat = 0; D.SJ.hot = false; D.keys.KeyX = true; });
  for (let i = 0; i < 8; i++) { await A.evaluate(() => { const D = window.__drive, P = D.P, q = D.NET.rem.get('d'); P.heading = 0; P.q.set(0, 0, 0, 1); P.x = q.pred.x; P.z = q.pred.z + 60; P.y = q.pred.y + 1; P.vx = P.vy = P.vz = 0; P.grounded = false; }); await W.step(1); }
  await A.evaluate(() => { window.__drive.keys.KeyX = false; }); await W.step(6);
  const bu = await Promise.all([B, C, Dd].map(p => p.evaluate(() => window.__drive.SJ.rBursts))); console.log('bursts', bu);
  ok(bu[2] > 0, 'D sees the cannon');
  const xr = await Promise.all(W.P.map(p => p.evaluate(() => window.__drive.XNET.rejected))); console.log('fx rejected', xr);
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
