// lava: dangerous only through the existing damage(). Mid-eruption a car on a fresh flow loses health (car rate); on foot the vent pool and the flows hurt;
// the flow front advances (a point beyond it is safe); while cooling the flows hurt less, the pool only rumbles low; once the field opens nothing hurts.
// Respawn safety: dying in lava with the parked car in the lava puts you back on the road, out of the lava, with full health and no repeat death;
// a reload in the lava gives 3 s, a respawn 5 s, to walk out. Planes are not burnt. Far from the volcano: never lava.
const H = require('./vh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearVolc(p); await H.setCash(p, 1000);
  const M = (f, a) => p.evaluate(f, a); const e = await H.nextE(p, H.VT0 + 3600000);
  const pin = (x, z) => M(([x, z]) => { const D = window.__drive, V = window.__volc; D.P.x = x; D.P.z = z; D.P.y = V.vcH(x, z) + 0.3; D.P.vx = D.P.vy = D.P.vz = 0; }, [x, z]);
  async function stay(x, z, secs) { await M(([x, z]) => window.__drive.teleport(x, z, 0), [x, z]); for (let k = 0; k < Math.round(secs * 10); k++) { await pin(x, z); await H.tick(p, 1, 0.1); } }
  const hp = () => M(() => { const V = window.__volc.D; return { car: V.HP().v, foot: V.PH().v, dead: V.HP().dead, inL: window.__volc.VC.inLava, foot1: window.__drive.foot() }; });
  const flowPt = (k) => M(([id, k]) => { const V = window.__volc, e = V.vcById(id), F = V.vcFlows(e), f = F.flows.reduce((a, b) => b.P.length > a.P.length ? b : a); const q = f.P[Math.min(k, f.P.length - 1)]; return { x: q[0], z: q[1], d: q[2] }; }, [e.id, k]);
  const S = await M(() => { const s = window.__volc.vcSite(); return { x: s.x, z: s.z }; });
  /* mid-eruption, in the car on a fresh flow */
  await H.setT(p, e.a + 3 * 60000); const q = await flowPt(4); await M(() => { window.__volc.VC.age = 9; window.__volc.VC.grace = 0; });
  const h0 = await hp(); await stay(q.x, q.z, 1.5); let h1 = await hp();
  ok(!h0.foot1 && h1.inL > 0 && h1.car < h0.car && h0.car - h1.car > 30, 'mid-eruption a car on a flow (' + Math.round(q.d) + ' m down it) is burnt: ' + Math.round(h0.car - h1.car) + ' hp in 1.5 s', [h0, h1]);
  ok(await M(() => window.__volc.VC.lavaToastT > 0), 'a lava toast was shown');
  /* a plane over the flow is not burnt */
  { const r = await M(([x, z]) => { const D = window.__drive, V = window.__volc, c = V.D.car(), o = c.plane; c.plane = true; const before = V.D.HP().v; V.vcLavaStep(0.5, Date.now()); const after = V.D.HP().v; c.plane = o; return [before, after, V.VC.inLava]; }, [q.x, q.z]); ok(r[0] === r[1] && r[2] === 0, 'a plane over the lava is not burnt', r); }
  /* a point beyond the front is safe early on */
  await H.setT(p, e.a + 20000); const far = await flowPt(30); const lv = await M(([x, z]) => window.__volc.vcLavaAt(x, z, window.__volc.vcH(x, z) + 0.3, Date.now()), [far.x, far.z]);
  ok(far.d > 60 && lv === 0, '20 s into the eruption a point ' + Math.round(far.d) + ' m down the flow is not reached yet', [far, lv]);
  /* on foot: the vent pool and the flows */
  await H.setT(p, e.a + 2 * 60000); await H.foot(p); await M(() => { window.__volc.D.PH().v = window.__volc.D.PH().max; window.__volc.VC.grace = 0; });
  let f0 = await hp(); await stay(S.x + 3, S.z + 3, 1); let f1 = await hp();
  ok(f1.inL >= 30 && f0.foot - f1.foot > 20, 'on foot in the vent pool mid-eruption: ' + Math.round(f0.foot - f1.foot) + ' hp in 1 s', [f0, f1]);
  await M(() => { window.__volc.D.PH().v = window.__volc.D.PH().max; }); const q2 = await flowPt(5); f0 = await hp(); await stay(q2.x, q2.z, 1); f1 = await hp();
  ok(f1.inL > 0 && f0.foot - f1.foot > 15, 'on foot on a flow mid-eruption: ' + Math.round(f0.foot - f1.foot) + ' hp in 1 s', [f0, f1]);
  /* cooling: less */
  await H.setT(p, e.a + 5 * 60000); await M(() => { window.__volc.D.PH().v = window.__volc.D.PH().max; }); f0 = await hp(); await stay(q2.x, q2.z, 1); f1 = await hp();
  ok(f1.inL > 0 && f1.inL < 20 && f0.foot - f1.foot > 2 && f0.foot - f1.foot < 15, 'while cooling the flow still hurts, less: ' + Math.round(f0.foot - f1.foot) + ' hp in 1 s', [f0, f1]);
  /* once the field opens: nothing */
  await H.setT(p, e.a + 8 * 60000); await M(() => { window.__volc.D.PH().v = window.__volc.D.PH().max; }); f0 = await hp(); await stay(q2.x, q2.z, 1); await stay(S.x + 3, S.z + 3, 1); f1 = await hp();
  ok(f1.inL === 0 && f1.foot === f0.foot, 'once the gold field opens the flows and the pool are safe', [f0, f1]);
  /* rumble: only the pool, low */
  const e2 = await H.nextE(p, e.a + 60000); await H.setT(p, e2.a - 5 * 60000); const rp = await M(([sx, sz, x, z]) => { const V = window.__volc, n = Date.now(); return [V.vcPhase(n).ph, V.vcLavaAt(sx + 3, sz + 3, V.vcH(sx + 3, sz + 3) + 0.3, n), V.vcLavaAt(x, z, V.vcH(x, z) + 0.3, n)]; }, [S.x, S.z, q2.x, q2.z]);
  ok(rp[0] === 'rumble' && rp[1] > 0 && rp[1] < 20 && rp[2] === 0, 'rumbling: the vent pool simmers (' + rp[1] + '/s), the flanks are safe', rp);
  /* far away: never */
  const fa = await M(() => { const V = window.__volc, e = V.vcCur(Date.now()); let n = 0; for (let t = e.a; t < e.a + 10 * 60000; t += 30000) for (const [x, z] of [[0, 0], [300, -400], [2508 + 400, -644]]) n += V.vcLavaAt(x, z, 0, t); return n; });
  ok(fa === 0, 'far from the volcano (town, the coast road, 400 m off the summit): never lava');
  /* respawn safety: the parked car sits in the lava, you die on foot there */
  await H.setT(p, e2.a + 60000); await H.tick(p, 2);
  await M(([x, z]) => { const D = window.__drive; D.teleport(x, z, 0); }, [S.x + 4, S.z + 2]); await H.tick(p, 3);
  const parked = await M(() => { const D = window.__drive; if (D.foot()) return 'foot'; D.getOut(true); return 'out'; }); await H.tick(p, 4);
  await M(() => { window.__volc.VC.grace = 0; }); const c0 = await H.cash(p);
  let died = false; for (let k = 0; k < 80 && !died; k++) { await pin(S.x + 3, S.z + 3); await H.tick(p, 1, 0.1); died = (await hp()).dead > 0; }
  ok(died, 'standing in the erupting vent pool kills you (the base death: down, 25% dropped)', await hp());
  const parkIn = await M(([x, z]) => { const D = window.__drive, V = window.__volc, K = D.park(); if (!K) return null; K.model.position.set(x, V.vcH(x, z), z); return V.vcLavaAt(x - 2.2, z, V.vcH(x, z) + 0.3, Date.now()); }, [S.x + 5, S.z]);
  let pulled = false; for (let k = 0; k < 120; k++) { await H.tick(p, 1, 0.1); if (!pulled) pulled = /Pulled out/.test(await M(() => document.getElementById('toast').textContent)); }
  const after = await M(([sx, sz]) => { const D = window.__drive, V = window.__volc; return { x: D.P.x, z: D.P.z, dS: Math.hypot(D.P.x - sx, D.P.z - sz), lava: V.vcLavaAt(D.P.x, D.P.z, D.P.y, Date.now()), ph: V.D.PH().v, dead: V.D.HP().dead, grace: V.VC.grace }; }, [S.x, S.z]);
  for (let k = 0; k < 100; k++) await H.tick(p, 1, 0.1); const after2 = await hp();
  ok(after.dead === 0 && after.lava === 0 && after2.dead === 0 && after2.foot >= after.ph && parkIn > 0 && pulled, 'the parked car sits in the vent pool; after the respawn you are out of the lava (' + Math.round(after.dS) + ' m from the vent), alive, and not killed again', [parkIn, pulled, after, after2]);
  /* reload grace: reload standing in the pool, 3 s without damage */
  await M(([x, z]) => { const D = window.__drive; D.teleport(x, z, 0); }, [S.x + 3, S.z + 3]); await H.foot(p); await pin(S.x + 3, S.z + 3);
  await H.reload(p); await H.foot(p); await M(() => { window.__volc.D.PH().v = window.__volc.D.PH().max; });
  const g = []; for (let k = 0; k < 20; k++) { await pin(S.x + 3, S.z + 3); await H.tick(p, 1, 0.1); } g.push(await hp());
  ok(g[0].foot === (await M(() => window.__volc.D.PH().max)) || g[0].inL === 0, 'right after a reload in the lava: a grace of 3 s', g);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
