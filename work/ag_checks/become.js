// become.js: A uses the Mind Remote on a person and a car. A's body stays (trance shell) where A stood, no portals, B sees the shell; on release A is back and the shell is gone.
const H = require('../ag_jet/h.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch();
  const A = await H.page(br, { room: 'pa' }), B = await H.page(br, { room: 'pb' }); await H.start(A); await H.start(B);
  const sync = async () => { const [pa, pb] = await Promise.all([A.evaluate(() => [window.__myPres, window.__vt]), B.evaluate(() => [window.__myPres, window.__vt])]);
    await Promise.all([B.evaluate(([pr, vt]) => { if (pr) window.__peers.pa = { peer: 'pa', sameTab: false, kind: 'viewer', presence: pr, updatedAt: vt }; }, pa), A.evaluate(([pr, vt]) => { if (pr) window.__peers.pb = { peer: 'pb', sameTab: false, kind: 'viewer', presence: pr, updatedAt: vt }; }, pb)]); };
  const step = async n => { for (let i = 0; i < n; i++) { await Promise.all([H.tick(A, 1), H.tick(B, 1)]); await sync(); } };
  for (const P of [A, B]) await P.evaluate(() => { const D = window.__drive; D.setAuto(false); if (!D.foot()) D.getOut(true); });
  await A.evaluate(() => window.__drive.teleport(1300, 344, 0)); await B.evaluate(() => window.__drive.teleport(1306, 344, 0)); await step(15);
  const arm = () => A.evaluate(() => { const D = window.__drive, M = window.__mc; D.OWN.add(M.XG.mind); D.XC[M.XG.mind].n = 1; D.GUN.cool = 0; D.setGun(M.XG.mind); M.MC.imm = 0; });
  const aimAt = (tx, ty, tz) => A.evaluate(([tx, ty, tz]) => { const D = window.__drive; for (let k = 0; k < 4; k++) { const a = D.xRay(1, 0).a, dx = tx - a.ox, dz = tz - a.oz; D.AIM.yaw = Math.atan2(-dx, -dz); D.P.heading = D.AIM.yaw; D.AIM.pitch = Math.atan2(ty - a.oy, Math.hypot(dx, dz)); for (let i = 0; i < 4; i++) D.tick(1 / 30); } const a = D.xRay(1, 0).a, dx = tx - a.ox, dz = tz - a.oz; D.AIM.yaw = Math.atan2(-dx, -dz); D.AIM.pitch = Math.atan2(ty - a.oy, Math.hypot(dx, dz)); }, [tx, ty, tz]);
  const portals = P => P.evaluate(() => { let n = 0; (typeof window.__drive.scene === 'function' ? window.__drive.scene() : window.__drive.scene).traverse(o => { if (o.geometry && o.geometry.type === 'TorusGeometry' && o.geometry.parameters.radius === 1.1) n++; }); return n; });
  // a person
  await arm(); const start = await A.evaluate(() => [window.__drive.P.x, window.__drive.P.z]);
  const who = await A.evaluate(() => { const D = window.__drive, a = D.spawnActor('bt1', 1300 + 8, D.P.y, 344 - 2, 0, 4242, { st: 1, hp: 50 }); for (let i = 0; i < 3; i++) D.tick(1 / 30); return a ? [a.x, a.y, a.z] : null; });
  ok(!!who, 'a person stands nearby');
  await aimAt(who[0], who[1] + 1, who[2]); const p0 = await portals(A); await A.evaluate(() => { window.__drive.GUN.cool = 0; window.__mc.mcFire(); }); await step(3);
  let r = await A.evaluate(([sx, sz]) => { const D = window.__drive, M = window.__mc.MC, o = M.mo, sh = o && o.sh; return { k: o && o.k, at: [+(D.P.x - sx).toFixed(1), +(D.P.z - sz).toFixed(1)], sh: !!(sh && sh.parent), shAt: sh ? [+(sh.position.x - sx).toFixed(1), +(sh.position.z - sz).toFixed(1)] : null }; }, start);
  ok(r.k === 1 && r.sh && Math.hypot(...r.shAt) < 0.5 && Math.hypot(...r.at) > 3, 'A becomes the person; A\'s body stays where A stood ' + JSON.stringify(r));
  ok((await portals(A)) === p0, 'no portal flash on A');
  await step(5); r = await B.evaluate(() => { const g = window.__mc.MCSH.get('pa'); return g ? { on: !!g.parent, x: g.position.x, z: g.position.z } : null; });
  ok(r && r.on && Math.hypot(r.x - start[0], r.z - start[1]) < 0.6, 'B sees A\'s body standing where A was ' + JSON.stringify(r));
  await A.evaluate(() => window.__mc.mcEndMo('test')); await step(5);
  r = await A.evaluate(([sx, sz]) => { const D = window.__drive; let n = 0; (typeof D.scene === 'function' ? D.scene() : D.scene).traverse(o => { if (o.userData && o.userData.mcShell) n++; }); return { back: Math.hypot(D.P.x - sx, D.P.z - sz), shells: n }; }, start);
  ok(r.back < 0.5 && r.shells === 0, 'A snaps back into the body; the shell is gone ' + JSON.stringify(r));
  ok(await B.evaluate(() => !window.__mc.MCSH.get('pa')), 'B no longer sees a shell');
  // a person again, and this time the link runs out on its own (20 s)
  await arm(); const who2 = await A.evaluate(() => { const D = window.__drive, a = D.spawnActor('bt2', D.P.x + 8, D.P.y, D.P.z - 2, 0, 4343, { st: 1, hp: 50 }); for (let i = 0; i < 3; i++) D.tick(1 / 30); return a ? [a.x, a.y, a.z] : null; });
  const st3 = await A.evaluate(() => [window.__drive.P.x, window.__drive.P.z]);
  if (who2) { await aimAt(who2[0], who2[1] + 1, who2[2]); await A.evaluate(() => { window.__drive.GUN.cool = 0; window.__mc.mcFire(); }); await step(3);
    const k = await A.evaluate(() => window.__mc.MC.mo && window.__mc.MC.mo.k); for (let i = 0; i < 22; i++) await step(30);
    r = await A.evaluate(([sx, sz]) => { const D = window.__drive; let n = 0; (typeof D.scene === 'function' ? D.scene() : D.scene).traverse(o => { if (o.userData && o.userData.mcShell) n++; }); return { mo: !!window.__mc.MC.mo, back: Math.hypot(D.P.x - sx, D.P.z - sz), shells: n }; }, st3);
    ok(k === 1 && !r.mo && r.back < 0.5 && r.shells === 0, 'after 20 s A is back in the body and the shell is gone ' + JSON.stringify(r)); }
  // a car
  await arm(); let car = null; for (let t = 0; t < 6 && !car; t++) { car = await A.evaluate(() => { const D = window.__drive, P = D.P; const c = D.npcs.filter(n => n.live && n.mode < 4 && n.type !== 'walker'); if (!c.length) return null; const n = c[0]; n.speed = 0; D.teleport(n.x + 12, n.wz, 0); for (let i = 0; i < 6; i++) D.tick(1 / 30); n.speed = 0; return [n.x, n.y, n.wz]; }); if (!car) await step(30); }
  if (car) { const st2 = await A.evaluate(() => [window.__drive.P.x, window.__drive.P.z]); await aimAt(car[0], car[1] + 1, car[2]); await A.evaluate(() => { window.__drive.GUN.cool = 0; window.__mc.mcFire(); }); await step(3);
    r = await A.evaluate(([sx, sz]) => { const o = window.__mc.MC.mo; return { k: o && o.k, sh: !!(o && o.sh && o.sh.parent), d: o && o.sh ? Math.hypot(o.sh.position.x - sx, o.sh.position.z - sz) : -1 }; }, st2);
    ok(r.k === 2 && r.sh && r.d < 0.6, 'A becomes the car; A\'s body stays put ' + JSON.stringify(r)); await A.evaluate(() => window.__mc.mcEndMo('test')); await step(3); }
  else console.log('SKIP no traffic car near (car case)');
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors ' + JSON.stringify(A.errs.concat(B.errs).slice(0, 2)));
  await br.close(); H.done(); })();
