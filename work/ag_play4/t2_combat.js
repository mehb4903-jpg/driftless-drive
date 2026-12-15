// 2. combat: C shoots D (on foot) until D is down; A and B watch D drop and respawn. Then C shoots B's car.
const H = require('./h4.js'), ok = H.ok;
const aimFire = (p, tag, n) => p.evaluate(([tag, n]) => { const D = window.__drive; let shots = 0;
  for (let i = 0; i < n; i++) { const r = D.NET.rem.get(tag); if (!r || r.pres.w === 1) break; D.GUN.cool = 0; D.GUN.rl = 0; D.GUN.ammo[D.GUN.i] = 5;
    for (let k = 0; k < 3; k++) { const c = D.cam().position, dx = r.pred.x - c.x, dz = r.pred.z - c.z, dy = r.pred.y + 1.0 - c.y; D.AIM.yaw = Math.atan2(-dx, -dz); D.AIM.pitch = Math.atan2(dy, Math.hypot(dx, dz)); D.P.heading = D.AIM.yaw; window.__vt += 33; D.tick(1 / 30); }
    const c = D.cam().position, dx = r.pred.x - c.x, dz = r.pred.z - c.z, dy = r.pred.y + 1.0 - c.y; D.AIM.yaw = Math.atan2(-dx, -dz); D.AIM.pitch = Math.atan2(dy, Math.hypot(dx, dz));
    D.GUN.bloom = 0; D.fireGun(); shots++; }
  return { shots, dm: [...D.NET.dm] }; }, [tag, n]);
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  for (const t of ['a', 'b', 'c', 'd']) await W.add(t);
  const [X, Z] = [1300, 344];
  await H.onFoot(W.get('a'), X, Z + 12); await H.onFoot(W.get('b'), X + 6, Z + 12); await H.onFoot(W.get('c'), X, Z); await H.onFoot(W.get('d'), X, Z - 12, Math.PI);
  for (const p of W.P) await p.evaluate(() => { const D = window.__drive; D.OWN.add(3); D.setGun(3); D.MONEY.v = 0; });
  await W.step(20);
  const dBefore = await H.me(W.get('d'));
  let r = await aimFire(W.get('c'), 'd', 1); await W.step(4);
  let d1 = await H.me(W.get('d')); console.log('after 1 shot', JSON.stringify(r), JSON.stringify(d1));
  ok(d1.ph < dBefore.ph, 'D takes damage from C (' + dBefore.ph + ' -> ' + d1.ph + ')');
  const hpSeen = async () => Promise.all(['a', 'b', 'c'].map(t => W.get(t).evaluate(() => { const r = window.__drive.NET.rem.get('d'); return r && r.hpv; })));
  console.log('others see D hp', await hpSeen());
  for (let i = 0; i < 6; i++) { const q = await H.me(W.get('d')); if (q.dead > 0) break; await aimFire(W.get('c'), 'd', 1); await W.step(4); }
  const dd = await H.me(W.get('d')); console.log('D', JSON.stringify(dd));
  ok(dd.dead > 0, 'D is down');
  await W.step(3);
  const sw = await hpSeen(); console.log('others see D hp', sw); ok(sw.every(v => v === 0), 'A, B, C all see D at 0 health');
  // C keeps shooting the downed D: no damage should go through (w:1 excluded)
  const dmBefore = await W.get('c').evaluate(() => window.__drive.NET.dm.get('d'));
  await W.get('c').evaluate(() => { const D = window.__drive, r = D.NET.rem.get('d'); D.GUN.cool = 0; D.GUN.ammo[D.GUN.i] = 5; D.fireGun(); });
  ok(await W.get('c').evaluate(() => window.__drive.NET.dm.get('d')) === dmBefore, 'a downed player is not a target');
  for (let i = 0; i < 12; i++) await W.step(30);   // 12 s
  const dr = await H.me(W.get('d')); console.log('D after respawn', JSON.stringify(dr));
  ok(dr.dead <= 0, 'D respawned');
  await W.step(10);
  const sv = await Promise.all(['a', 'b', 'c'].map(t => W.get(t).evaluate(() => { const r = window.__drive.NET.rem.get('d'); return r && { hp: r.hpv, x: +r.pos.x.toFixed(1), z: +r.pos.z.toFixed(1), c: r.carId, vis: r.mesh.visible }; })));
  console.log('others see D', JSON.stringify(sv), 'D at', dr);
  ok(sv.every(s => s && s.hp > 50 && Math.hypot(s.x - dr.x, s.z - dr.z) < 3 && s.c === (dr.foot ? 'foot' : s.c)), 'others see D back with health at the respawn spot');
  // D shot again after respawn: does damage still apply (cumulative dm)?
  const d2 = await H.me(W.get('d'));
  await H.onFoot(W.get('d'), X, Z - 12, Math.PI); await W.step(10);
  const d3 = await H.me(W.get('d')); await aimFire(W.get('c'), 'd', 1); await W.step(5); const d4 = await H.me(W.get('d'));
  console.log('D after respawn shot', d3, d4); ok(d4.ph < d3.ph || d4.hp < d3.hp, 'shots after the respawn still hurt');
  // C shoots B in a car
  await W.get('b').evaluate(([x, z]) => { const D = window.__drive; if (D.foot()) D.getIn(); D.setCar(1); D.teleport(x + 10, z, 0); }, [X, Z]); await W.step(15);
  const b0 = await H.me(W.get('b')); await aimFire(W.get('c'), 'b', 3); await W.step(5); const b1 = await H.me(W.get('b'));
  console.log('B car', b0, b1); ok(b1.hp < b0.hp, 'C damages B\'s car');
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
