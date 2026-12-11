// two players in a mock room: B sees A's jet, the lock warning, the missile and its explosion, the cannon, flares breaking a lock, the sonic boom
const H = require('./h');
(async () => {
  const br = await H.chromium.launch();
  const A = await H.page(br, { room: 'pa', ctx: { viewport: { width: 960, height: 540 } } }), B = await H.page(br, { room: 'pb', ctx: { viewport: { width: 960, height: 540 } } });
  await H.start(A); await H.start(B);
  const sync = async () => { const [pa, pb] = await Promise.all([A.evaluate(() => [window.__myPres, window.__vt]), B.evaluate(() => [window.__myPres, window.__vt])]);
    await Promise.all([B.evaluate(([pr, vt]) => { if (pr) window.__peers.pa = { peer: 'pa', sameTab: false, kind: 'viewer', presence: pr, updatedAt: vt }; }, pa), A.evaluate(([pr, vt]) => { if (pr) window.__peers.pb = { peer: 'pb', sameTab: false, kind: 'viewer', presence: pr, updatedAt: vt }; }, pb)]); };
  const step = async (n, each) => { for (let i = 0; i < n; i++) { if (each) await each(); await Promise.all([H.tick(A, 1), H.tick(B, 1)]); await sync(); } };
  await H.copycat(A); await B.evaluate(() => { const D = window.__drive; D.setAuto(false); });
  await A.evaluate(() => window.__drive.teleport(1300, 344, 0)); await B.evaluate(() => { const D = window.__drive; D.teleport(1300, 344 - 160, 0); D.setAuto(false); });
  await step(12);
  await A.evaluate(() => { const D = window.__drive; D.morphTo('sjet'); D.P.y += 25; D.P.grounded = false; }); await step(12);
  let r = await B.evaluate(() => { const D = window.__drive, q = D.NET.rem.get('pa'); return q ? { car: q.carId, sj: !!(q.mesh && q.mesh.userData.sj), cc: !!q.cc, y: q.pos.y } : null; });
  H.ok(r && r.car === 'sjet' && r.sj && r.cc, 'B sees A as the Supersonic Jet (model with glow parts, Copycat puff)', r);
  const aim = (dist, dy) => A.evaluate(([dist, dy]) => { const D = window.__drive, P = D.P, q = D.NET.rem.get('pb'); if (!q) return false; P.heading = 0; P.x = q.pred.x; P.z = q.pred.z + dist; P.y = q.pred.y + dy; P.vx = P.vy = P.vz = 0; P.grounded = false; D.SJ.pp = D.SJ.pr = 0; return true; }, [dist, dy]);
  /* lock warning */
  await B.evaluate(() => { window.__drive.SJ.warned = 0; });
  await step(45, () => aim(120, 12));
  r = await A.evaluate(() => { const D = window.__drive, c = D.SJ.cand; return { t: D.SJ.lockT, pl: !!(c && c.player), id: c && c.r && c.r.id }; });
  H.ok(r.t >= 1 && r.pl && r.id === 'pb', 'A locks on to B in about 1 s', r);
  r = await B.evaluate(() => ({ w: window.__drive.SJ.warned, txt: document.getElementById('sjWarn').textContent }));
  H.ok(r.w >= 1 && /lock/i.test(r.txt), 'B gets the missile lock warning', r);
  /* missile: B sees it come and is hit by the explosion */
  const hp0 = await B.evaluate(() => window.__drive.HP.v);
  await A.evaluate(() => window.__drive.sjMissile()); await step(4, () => aim(120, 12));
  r = await B.evaluate(() => ({ m: window.__drive.SJ.rMsl, txt: document.getElementById('sjWarn').textContent }));
  H.ok(r.m === 1 && /incoming/i.test(r.txt), 'B sees the missile launched at them (and the incoming warning)', r);
  await H.shot(B, 'sj-room-b-missile.png');
  for (let i = 0; i < 30; i++) { await step(2); if (await A.evaluate(() => window.__drive.SJ.msl.length === 0)) break; }
  await step(6);
  r = await B.evaluate(() => ({ hp: window.__drive.HP.v, dead: window.__drive.HP.dead, booms: window.__drive.BOOMS().length }));
  const ah = await A.evaluate(() => window.__drive.SJ.hits);
  H.ok(ah === 1 && (r.hp < hp0 || r.dead > 0), 'the missile hits: B takes the explosion damage', { ah, hp0, r });
  H.ok(r.booms > 0, 'B sees the explosion', r);
  await B.evaluate(() => { const D = window.__drive; D.HP.dead = 0; D.HP.v = D.HP.max; D.teleport(1300, 344 - 160, 0); }); await step(20);
  /* cannon */
  const hp1 = await B.evaluate(() => window.__drive.HP.v);
  await A.evaluate(() => { window.__drive.SJ.heat = 0; window.__drive.SJ.hot = false; window.__drive.keys.KeyX = true; });
  await step(8, () => aim(60, 1)); await A.evaluate(() => { window.__drive.keys.KeyX = false; }); await step(6);
  r = await B.evaluate(() => ({ b: window.__drive.SJ.rBursts, hp: window.__drive.HP.v }));
  const gh = await A.evaluate(() => window.__drive.SJ.gunHits);
  H.ok(r.b > 0, 'B sees the cannon bursts', r);
  H.ok(gh > 0 && r.hp < hp1, 'cannon rounds damage B through the shared damage path', { gh, hp1, r });
  /* flares: B becomes a jet too and drops flares; A's lock breaks and its missile goes for the decoy */
  await B.evaluate(() => { const D = window.__drive; D.HP.dead = 0; D.HP.v = D.HP.max; D.UNL.copycat = 1; D.setCar(D.CARS.findIndex(c => c.id === 'copycat')); D.setAuto(false); D.MORPH.cool = 0; D.teleport(1300, 344 - 160, 0); }); await step(5);
  await B.evaluate(() => { const D = window.__drive; D.morphTo('sjet'); }); await step(10);
  await step(40, () => aim(140, 12));
  r = await A.evaluate(() => ({ t: window.__drive.SJ.lockT, pl: !!(window.__drive.SJ.cand && window.__drive.SJ.cand.player) }));
  H.ok(r.t >= 1 && r.pl, 'A locks on to B (now a jet)', r);
  await A.evaluate(() => { const D = window.__drive; D.SJ.ammo = 2; D.SJ.mCool = 0; D.sjMissile(); }); await step(3, () => aim(140, 12));
  const hp2 = await B.evaluate(() => window.__drive.HP.v);
  await B.evaluate(() => window.__drive.sjFlares()); await step(3, () => aim(140, 12));
  r = await A.evaluate(() => { const D = window.__drive, q = D.SJ.msl[0]; return { cand: !!(D.SJ.cand && D.SJ.cand.player), lt: D.SJ.lockT, dec: !!(q && q.dec), tgt: !!(q && q.target), fl: D.SJ.rFlares }; });
  H.ok(r.fl === 1 && !r.cand && r.dec && !r.tgt, "B's flares break A's lock and pull A's missile onto the decoy", r);
  await H.shot(B, 'sj-room-b-flares.png');
  await step(30); r = await B.evaluate(() => window.__drive.HP.v);
  H.ok(r === hp2, 'the decoyed missile does not hurt B', { hp2, r });
  r = await A.evaluate(() => { const D = window.__drive; return D.SJ.cand && D.SJ.cand.player ? D.SJ.lockT : 0; }); H.ok(r < 1, 'A cannot relock B straight away while the flares burn', r);
  /* sonic boom near B */
  await A.evaluate(() => { const D = window.__drive, P = D.P, q = D.NET.rem.get('pb'); D.sjToggle(false); P.q.set(0, 0, 0, 1); P.heading = 0; P.x = q.pred.x + 20; P.z = q.pred.z + 300; P.y = q.pred.y + 60; P.vx = 0; P.vy = 0; P.vz = -80; D.keys.ShiftLeft = true; });
  for (let i = 0; i < 30; i++) { await step(2); if (await A.evaluate(() => window.__drive.SJ.booms > 0)) break; }
  await step(4); await A.evaluate(() => { window.__drive.keys.ShiftLeft = false; });
  r = await B.evaluate(() => ({ rb: window.__drive.SJ.rBooms, vap: (() => { const q = window.__drive.NET.rem.get('pa'); return !!(q && q.mesh.userData.sj.vap.visible); })() }));
  const ab = await A.evaluate(() => window.__drive.SJ.booms);
  H.ok(ab === 1 && r.rb === 1, 'B hears and sees A\'s sonic boom (fx 33)', { ab, r });
  H.ok(r.vap, "B sees the vapour cone on A's jet", r);
  await H.shot(B, 'sj-room-b-boom.png');
  r = await B.evaluate(() => window.__drive.XNET.rejected); H.ok(r === 0, 'no fx were rejected', r);
  H.ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors on either page', A.errs.concat(B.errs).slice(0, 5));
  await br.close(); H.done();
})();
