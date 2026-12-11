// mcwheel.js: the real Mind Remote (gun 18) on the casino guard opens the wheel console; the console closes with the link;
// a pick from the console rigs the next spin and ends the link; afterwards the remote still takes people and cars.
const H = require('./h.js'), ok = H.ok;
(async () => {
  const br = await H.browser(), p = await H.page(br); await H.start(p);
  const arm = () => p.evaluate(() => { const D = window.__drive, M = window.__mc; D.OWN.add(M.XG.mind); D.XC[M.XG.mind].n = 1; D.GUN.cool = 0; D.setGun(M.XG.mind); });
  const aimAt = (tx, ty, tz) => p.evaluate(([tx, ty, tz]) => { const D = window.__drive;
    for (let k = 0; k < 4; k++) { const a = D.xRay(1, 0).a, dx = tx - a.ox, dz = tz - a.oz; D.AIM.yaw = Math.atan2(-dx, -dz); D.P.heading = D.AIM.yaw; D.AIM.pitch = Math.atan2(ty - a.oy, Math.hypot(dx, dz)); for (let i = 0; i < 4; i++) D.tick(1 / 30); D.AIM.yaw = Math.atan2(-dx, -dz); }
    const a = D.xRay(1, 0).a, dx = tx - a.ox, dz = tz - a.oz; D.AIM.yaw = Math.atan2(-dx, -dz); D.AIM.pitch = Math.atan2(ty - a.oy, Math.hypot(dx, dz)); return D.xRay(1, 0).a; }, [tx, ty, tz]);
  const st = () => p.evaluate(() => { const D = window.__drive, M = window.__mc, c = D.cam().position, g = D.CAS.guard; return { mo: M.MC.mo ? M.MC.mo.k : 0, rigOn: D.WHEEL.rigOn, panel: !!document.getElementById('whRig') && !document.getElementById('whRig').hidden, rig: D.WHEEL.rig, camG: Math.hypot(c.x - g.x, c.z - g.z), log: M.MC.log.slice(-4), foot: D.foot(), px: D.P.x - D.MALLI.x, pz: D.P.z - D.MALLI.z }; });
  const toGuard = async () => { await H.goCasino(p, 39.5, -130.5, 0); await arm(); const g = await p.evaluate(() => window.__drive.CAS.guard); const a = await aimAt(g.x, g.y + 1.1, g.z);
    return p.evaluate(a => !!window.__mc.mcGuardHit(a, 45), a); };
  ok(await toGuard(), 'from the door (X+39.5, Z-130.5) the guard is in clear sight (mcGuardHit)');
  await p.evaluate(() => window.__mc.mcFire()); await H.tick(p, 3); let s = await st();
  ok(s.mo === 3 && s.rigOn && s.panel, 'Mind Remote on the guard: guard link, console open ' + JSON.stringify(s.log));
  ok(s.camG < 1, 'the view is from the guard\'s chair (camera ' + s.camG.toFixed(2) + ' m from him)');
  await p.evaluate(() => { window.__mc.MC.mo.t = 0.05; }); await H.tick(p, 5); s = await st();
  ok(s.mo === 0 && !s.rigOn && !s.panel, 'the link runs out: the console closes with it');
  ok(Math.abs(s.px - 39.5) < 1.5 && Math.abs(s.pz + 130.5) < 1.5, 'you are still standing at the door ' + s.px.toFixed(1) + ',' + s.pz.toFixed(1));
  // fire, pick a prize from the console with the keyboard: the rig is set and the link ends
  ok(await toGuard(), 'aim again'); await p.evaluate(() => window.__mc.mcFire()); await H.tick(p, 2);
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await H.tick(p, 2); s = await st();
  ok(s.mo === 0 && !s.rigOn && s.rig === 1, 'pick $250K on the console: rigged, link over ' + JSON.stringify(s));
  // fire, Esc: closes and ends the link; then the remote is free again (no "Not now")
  ok(await toGuard(), 'aim a third time'); await p.evaluate(() => window.__mc.mcFire()); await H.tick(p, 2); await p.keyboard.press('Escape'); await H.tick(p, 2); s = await st();
  ok(s.mo === 0 && !s.rigOn && s.rig === 1, 'Esc on the console: closed, link over, rig kept');
  // rigged spin after all that
  await H.goCasino(p, 0, -101.6, 0); await p.evaluate(() => { const D = window.__drive; D.MONEY.v = 45000; D.addCash(0); }); await H.tick(p, 2); await p.keyboard.press('KeyF');
  await H.tick(p, 300); ok(await p.evaluate(() => window.__drive.MONEY.v === 250000), 'the rigged spin pays $250,000');
  // a person
  await H.goCasino(p, -3, -100, 0); await arm();
  const who = await p.evaluate(() => { const D = window.__drive, M = D.MALLI, a = D.spawnActor('mcwt1', M.x - 3, M.y, M.z - 108, 0, 4242, { st: 1, hp: 50 }); for (let i = 0; i < 3; i++) D.tick(1 / 30); return a ? [a.x, a.y, a.z] : null; });
  ok(!!who, 'a person stands in the casino');
  if (who) { await aimAt(who[0], who[1] + 1.0, who[2]); await p.evaluate(() => { window.__drive.GUN.cool = 0; window.__mc.mcFire(); }); await H.tick(p, 2); s = await st();
    ok(s.mo === 1 && !s.rigOn, 'the remote still takes a person ' + JSON.stringify(s.log));
    await p.evaluate(() => window.__mc.mcEndMo('test')); await H.tick(p, 2); }
  // a traffic car
  await arm();
  const car = await p.evaluate(() => { const D = window.__drive; D.warp(D.P.z * 0 + 300); for (let i = 0; i < 60; i++) D.tick(1 / 30); if (!D.foot()) D.getOut(true); for (let i = 0; i < 10; i++) D.tick(1 / 30);
    const n = D.npcs.filter(n => n.live && n.mode !== 4 && n.mode !== 5 && n.mode !== 6 && n.mode !== 9).sort((a, b) => Math.hypot(a.x - D.P.x, a.wz - D.P.z) - Math.hypot(b.x - D.P.x, b.wz - D.P.z))[0]; if (!n) return null;
    D.teleport(n.x + 9, n.wz, Math.PI / 2); for (let i = 0; i < 4; i++) D.tick(1 / 30); n.speed = 0; return D.npcs.indexOf(n); });
  ok(car !== null, 'a traffic car nearby');
  if (car !== null) { await arm(); const n = await p.evaluate(i => { const q = window.__drive.npcs[i]; q.speed = 0; return [q.x, q.y, q.wz]; }, car); await aimAt(n[0], n[1] + 0.8, n[2]);
    await p.evaluate(i => { const D = window.__drive; D.npcs[i].speed = 0; D.GUN.cool = 0; window.__mc.mcFire(); }, car); await H.tick(p, 2); s = await st();
    ok(s.mo === 2, 'the remote still takes a car ' + JSON.stringify(s.log)); await p.evaluate(() => window.__mc.mcEndMo('test')); }
  ok(p.errs.length === 0, 'no page errors ' + JSON.stringify(p.errs.slice(0, 3)));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
