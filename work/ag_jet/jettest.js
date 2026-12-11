// Supersonic Jet, single page (desktop 1280x720): hover take-off and landing, mode switch, cannon, missile lock and hit, flares,
// sonic boom, morphing back in mid-air, morph menu cards (jet, submarine, speedboat, a stub entry), wanted heat.
const H = require('./h');
const D_ = 'window.__drive';
(async () => {
  const br = await H.chromium.launch(); const p = await H.page(br); await H.start(p, 1796953657000);   /* fixed clock: same traffic every run (see vtprobe.js) */ await H.copycat(p);
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => { const D = window.__drive; D.teleport(1300, 344, 0); }); await H.tick(p, 10);
  /* 1. morph on the ground: hover mode, no propeller */
  let r = await ev(() => { const D = window.__drive, ok = D.morphTo('sjet'); return { ok, car: D.car(), hover: D.SJ.hover, g: D.P.grounded, dead: D.HP.dead, prop: !!D.pm().userData.prop, sj: !!D.pm().userData.sj, as: D.MORPH.as, pad: !!document.getElementById('sjPad') }; });
  H.ok(r.ok && r.car === 'sjet' && r.as === 'sjet', 'Copycat morphs into the Supersonic Jet', r);
  H.ok(r.hover && r.g && r.dead === 0, 'on the ground it starts in hover mode, standing on its gear', r);
  H.ok(!r.prop && r.sj, 'no propeller; afterburner/fan/vapour parts attached', r);
  await H.tick(p, 20); await H.shot(p, 'sj-hover-ground.png');
  /* 2. hover take-off */
  await p.keyboard.down('Space'); await H.tick(p, 75); await p.keyboard.up('Space');
  r = await ev(() => { const D = window.__drive; return { alt: D.P.y - D.P.gy, air: D.P.air, g: D.P.grounded, gear: D.P.gear, fans: D.pm().userData.sj.fan[0].visible }; });
  H.ok(r.alt > 12 && !r.g && !r.air, 'hover: Space climbs straight up (VTOL take-off)', r);
  H.ok(r.gear > 0.9, 'gear stays down while hovering (slow)', r);
  await H.tick(p, 30);
  r = await ev(() => { const D = window.__drive; return { alt: D.P.y - D.P.gy, vy: D.P.vy }; });
  H.ok(r.alt > 12 && Math.abs(r.vy) < 1.5, 'hover: hands off it holds its height', r);
  await H.shot(p, 'sj-hover-air.png');
  /* yaw and slide */
  r = await ev(() => { const D = window.__drive; return D.P.heading; });
  await p.keyboard.down('KeyA'); await H.tick(p, 20); await p.keyboard.up('KeyA');
  let r2 = await ev(() => window.__drive.P.heading);
  H.ok(r2 - r > 0.4, 'hover: A yaws left', { before: r, after: r2 });
  await p.keyboard.down('KeyQ'); await H.tick(p, 20); await p.keyboard.up('KeyQ');
  r = await ev(() => { const D = window.__drive, P = D.P, sl = P.vx * Math.cos(P.heading) - P.vz * Math.sin(P.heading); return { sl, sp: Math.hypot(P.vx, P.vz) }; });
  H.ok(r.sl < -2 && r.sp < 30, 'hover: Q slides left, slowly', r);
  await p.keyboard.down('KeyW'); await H.tick(p, 60); await p.keyboard.up('KeyW');
  r = await ev(() => { const D = window.__drive, P = D.P; return { vf: P.vf, sp: Math.hypot(P.vx, P.vz) }; });
  H.ok(r.vf > 8 && r.sp < 30, 'hover: W moves forward, capped well below jet speed', r);
  /* landing */
  await p.keyboard.down('ShiftLeft'); await H.tick(p, 150); await p.keyboard.up('ShiftLeft'); await H.tick(p, 10);
  r = await ev(() => { const D = window.__drive; return { g: D.P.grounded, alt: D.P.y - D.P.gy, hp: D.HP.v, max: D.HP.max, dead: D.HP.dead, gear: D.P.gear }; });
  H.ok(r.g && r.alt < 0.3 && r.hp === r.max && r.dead === 0 && r.gear > 0.95, 'hover: Shift sinks it and it lands on its gear, no damage', r);
  /* 3. mode switch: climb, H = jet flight */
  await ev(() => { const D = window.__drive; D.teleport(1300, 344, 0); D.P.y += 60; D.P.vy = 0; D.P.vx = D.P.vz = 0; D.P.grounded = false; }); await H.tick(p, 5);
  r = await ev(() => { const D = window.__drive; const y0 = D.P.y; return { y0 }; });
  await p.keyboard.press('KeyH'); await H.tick(p, 2);
  r2 = await ev(() => { const D = window.__drive, P = D.P; return { hover: D.SJ.hover, air: P.air, sp: Math.hypot(P.vx, P.vy, P.vz), thr: P.throttle }; });
  H.ok(!r2.hover && r2.air && r2.sp > 46, 'H: switches to jet flight at flying speed', r2);
  await H.tick(p, 90);
  r2 = await ev(() => { const D = window.__drive, P = D.P; return { y: P.y, sp: Math.hypot(P.vx, P.vy, P.vz), gear: P.gear, ab: D.pm().userData.sj.ab[0].visible }; });
  H.ok(r2.y > r.y0 - 15, 'after the switch it flies on, it does not drop out of the sky', { y0: r.y0, y: r2.y });
  H.ok(r2.sp > 55 && r2.gear < 0.1 && r2.ab, 'jet flight: accelerates, gear folds away, engines glow', r2);
  /* 4. sonic boom with the afterburner (high up, level) */
  await ev(() => { const D = window.__drive, P = D.P; P.y = 500; P.q.set(0, 0, 0, 1); P.heading = 0; P.vx = 0; P.vz = -70; P.vy = 0; D.SJ.booms = 0; }); await H.tick(p, 2);
  await p.keyboard.down('ShiftLeft');
  let boomAt = -1; for (let i = 0; i < 40 && boomAt < 0; i++) { await H.tick(p, 5); boomAt = await ev(() => window.__drive.SJ.booms > 0 ? 1 : -1); }
  r = await ev(() => { const D = window.__drive, P = D.P; return { booms: D.SJ.booms, sp: Math.hypot(P.vx, P.vy, P.vz), vap: D.pm().userData.sj.vap.visible, sent: D.XNET.f.filter(e => e[0] === 33).length, fuel: D.SJ.fuel, ab: D.SJ.ab }; });
  H.ok(r.booms === 1 && r.sp >= 85, 'afterburner pushes it past Mach 1 (85 m/s): one sonic boom', r);
  H.ok(r.vap && r.sent === 1, 'vapour cone shows and the boom goes out as fx 33', r);
  await H.shot(p, 'sj-sonic-boom.png');
  await H.tick(p, 60);
  r = await ev(() => { const D = window.__drive, P = D.P; return { sp: Math.hypot(P.vx, P.vy, P.vz), booms: D.SJ.booms }; });
  H.ok(r.sp <= 99.5 && r.booms === 1, 'top speed held at 99 m/s; no repeat boom while supersonic', r);
  await p.keyboard.up('ShiftLeft');
  /* 5. back to hover, speed bleeds off */
  await p.keyboard.press('KeyH'); await H.tick(p, 150);
  r = await ev(() => { const D = window.__drive, P = D.P; return { hover: D.SJ.hover, sp: Math.hypot(P.vx, P.vz), air: P.air, alt: P.y - P.gy }; });
  H.ok(r.hover && !r.air && r.sp < 27 && r.alt > 100, 'H again: back to hover, the speed bleeds off and it stays up', r);
  /* 6. cannon damage on a traffic car */
  const aimAt = async (dist, ny) => ev(([dist, ny]) => { const D = window.__drive, P = D.P; let n = D.SJ._tn; if (n && (n.mode === 6 || !n.live)) return { hp: n.hp, mode: n.mode }; if (!n) { n = D.npcs.filter(q => q.live && q.mode < 4 && q.type !== 'truck' && q.y > 0.5 && Math.abs(q.x) < 3000 && Math.abs(q.x - D.roadX(q.wz)) < 12 && !D.npcs.some(o => o !== q && o.live && Math.hypot(o.x - q.x, o.wz - q.wz) < 12)).sort((a, b) => Math.hypot(a.x - P.x, a.wz - P.z) - Math.hypot(b.x - P.x, b.wz - P.z))[0]; if (!n) n = D.npcs.filter(q => q.live && q.mode < 4 && q.type !== 'truck' && q.y > 0.5).sort((a, b) => Math.hypot(a.x - P.x, a.wz - P.z) - Math.hypot(b.x - P.x, b.wz - P.z))[0]; if (n) n._hp0 = n.hp == null ? 100 : n.hp; D.SJ._tn = n; }
    if (n) for (const o of D.npcs) if (o !== n && o.live && Math.hypot(o.x - n.x, o.wz - n.wz) < 160) { o.wz += 1500; o.x = D.roadX(o.wz); }   /* test only: clear other traffic away from the target */
    if (!n) return null; n.speed = 0; const G = D.groundAt, py = n.y - 0.4 + (ny || 0); let best = null;
    for (let k = 0; k < 16 && !best; k++) { const a = n.yaw + Math.PI * (k % 2 ? -1 : 1) * Math.ceil(k / 2) / 8, fx = -Math.sin(a), fz = -Math.cos(a), sx = n.x - fx * dist, sz = n.wz - fz * dist; let clear = true;   /* a spot with clear air between the nose and the car (the country road is hilly) */
      for (let s = 0; s <= dist - 6; s += 3) { const x = sx + fx * s, z = sz + fz * s, y = py + 1.45 + (n.y + 0.8 - py - 1.45) * s / dist; if (G(x, z, y + 1) > y - 0.8) { clear = false; break; } } if (clear) best = [a, sx, sz]; }
    if (!best) best = [n.yaw, n.x + Math.sin(n.yaw) * dist, n.wz + Math.cos(n.yaw) * dist]; P.heading = best[0];
    P.x = best[1]; P.z = best[2]; P.y = py; P.vx = P.vz = P.vy = 0; P.grounded = false; D.SJ.pp = 0; D.SJ.pr = 0; return { hp: n.hp, mode: n.mode }; }, [dist, ny]);
  await ev(() => { const D = window.__drive; D.teleport(D.roadX(-2600), -2600, 0); D.P.y += 20; }); await H.tick(p, 90);
  if (process.env.DBG) console.log(JSON.stringify(await ev(() => { const D = window.__drive; return D.npcs.filter(q => q.live).map(q => [q.x|0, q.wz|0, q.y.toFixed(1), q.mode, q.type, D.roadX(q.wz)|0]).slice(0, 30); }), null, 0), await ev(() => [window.__drive.P.x, window.__drive.P.z]));
  let st = await aimAt(45, 0); H.ok(!!st, 'found a traffic car to shoot', st);
  await ev(() => { window.__drive.keys.KeyX = true; window.__drive.SJ.gunHits = 0; window.__drive.SJ.heat = 0; window.__drive.SJ.hot = false; });
  for (let i = 0; i < 15; i++) { await aimAt(45, 0); await H.tick(p, 1); }
  r = await ev(() => { const D = window.__drive, n = D.SJ._tn || {}; return { hits: D.SJ.gunHits, hp0: n._hp0, hp: n.hp == null ? 100 : n.hp, mode: n.mode, heat: D.SJ.heat, rounds: D.SJ.rounds, burst: D.XNET.f.filter(e => e[0] === 31).length }; });
  H.ok(r.hits > 0 && (r.hp < r.hp0 || r.mode === 6), 'cannon rounds hit and damage the traffic car', r);
  H.ok(r.heat > 0 && r.burst > 0, 'cannon builds heat and sends its burst as fx 31', r);
  await H.shot(p, 'sj-cannon.png');
  for (let i = 0; i < 20; i++) { await aimAt(45, 0); await H.tick(p, 3); }
  r = await ev(() => { const D = window.__drive, n = D.SJ._tn || {}; return { hot: D.SJ.hot, heat: D.SJ.heat, mode: n.mode, hp: n.hp }; });
  H.ok(r.hot, 'held down for 2 s the cannon overheats', r);
  H.ok(r.mode === 6 || r.hp <= 0, 'the car is wrecked', r);
  await ev(() => { window.__drive.keys.KeyX = false; }); await H.tick(p, 3);
  r = await ev(() => { const S = window.__drive.SJ; S.heat = 1; S.hot = true; return { hot: S.hot, heat: S.heat, r0: S.rounds }; }); await ev(() => { window.__drive.keys.KeyX = true; }); await H.tick(p, 5); await ev(() => { window.__drive.keys.KeyX = false; });
  r2 = await ev(() => window.__drive.SJ.rounds);
  H.ok(r.hot && r2 === r.r0, 'while overheated it will not fire', { r, r2 });
  await H.tick(p, 90); r = await ev(() => ({ hot: window.__drive.SJ.hot, heat: window.__drive.SJ.heat }));
  H.ok(!r.hot && r.heat < 0.2, 'it cools down and can fire again', r);
  /* 7. missile lock (~1 s) and hit */
  await ev(() => { window.__drive.SJ._tn = null; window.__drive.SJ.hits = 0; });
  st = await aimAt(110, 18); H.ok(!!st, 'found a car for the missile', st);
  let lk = null; for (let i = 0; i < 40; i++) { await aimAt(110, 18); await H.tick(p, 1); lk = await ev(() => { const D = window.__drive; return { dbg: [D.SJ.lockT.toFixed(2), D.SJ.cand && D.SJ.cand.x.toFixed(1), D.SJ.cand && [D.SJ.cand.wz, D.SJ.cand.y, D.SJ.cand.mode, D.SJ.cand.type, !!D.SJ.cand.player].join(), D.SJ._tn.x.toFixed(1), D.SJ._tn.wz.toFixed(1), D.P.z.toFixed(1), D.SJ.hover, D.P.y.toFixed(1), D.SJ._tn.y.toFixed(1)], t: D.SJ.lockT, c: D.SJ.cand === D.SJ._tn, el: !document.getElementById('sjLock').hidden, cls: document.getElementById('sjLock').className }; }); if (process.env.DBG) console.log(JSON.stringify(lk.dbg)); if (lk.t >= 1) break; }
  H.ok(lk.t >= 1 && lk.el && /locked/.test(lk.cls), 'holding the nose on it locks on in about 1 s, reticle says Locked', lk);
  await H.shot(p, 'sj-lock.png');
  await p.keyboard.press('KeyB');
  r = await ev(() => { const D = window.__drive; return { n: D.SJ.msl.length, ammo: D.SJ.ammo, tgt: !!(D.SJ.msl[0] && D.SJ.msl[0].target && (window.__mt = D.SJ.msl[0].target) && D.SJ.msl[0].target === D.SJ.cand), fx: D.XNET.f.filter(e => e[0] === 30 && e[3] === 1).length }; });
  H.ok(r.n === 1 && r.ammo === 1 && r.tgt && r.fx === 1, 'B fires a homing missile at the lock (fx 30 sent)', r);
  for (let i = 0; i < 40; i++) { await H.tick(p, 2); if (await ev(() => window.__drive.SJ.msl.length === 0)) break; }
  r = await ev(() => { const D = window.__drive, n = window.__mt || {}; return { hits: D.SJ.hits, mode: n.mode, hp: n.hp, booms: D.BOOMS().length }; });
  H.ok(r.hits === 1 && (r.mode === 6 || r.hp <= 0), 'the missile hits and the explosion wrecks the car', r);
  await p.keyboard.press('KeyB'); await H.tick(p, 12); await p.keyboard.press('KeyB'); await H.tick(p, 1);
  r = await ev(() => ({ ammo: window.__drive.SJ.ammo, rl: window.__drive.SJ.reload, f: window.__drive.SJ.fired }));
  H.ok(r.ammo === 0 && r.rl > 0 && r.f === 2, 'two missiles, then a reload (a third press does nothing)', r);
  await H.tick(p, 130); r = await ev(() => window.__drive.SJ.ammo); H.ok(r === 2, 'after the reload both missiles are back', r);
  /* 8. flares break an incoming lock */
  r = await ev(() => { const D = window.__drive, P = D.P; D.NET.me = 'me1'; D.XPLAY[30]([0, P.x + 50, P.y + 5, P.z + 50, 0, 0, 0, P.x, P.y, P.z], window.__vt, 'me1', null, false);
    const warn = !document.getElementById('sjWarn').hidden || D.SJ.warnT > 0;
    D.XPLAY[30]([1, P.x + 120, P.y + 5, P.z + 120, -40, 0, -40, P.x, P.y, P.z], window.__vt, 'me1', null, false); return { warn, warned: D.SJ.warned, rm: D.SJ.rMsl }; });
  await H.tick(p, 1);
  r2 = await ev(() => ({ w: !document.getElementById('sjWarn').hidden, txt: document.getElementById('sjWarn').textContent }));
  H.ok(r.warned === 2 && r.rm === 1 && r2.w && /incoming/i.test(r2.txt), 'a lock and a launch at us show the warning', { r, r2 });
  await H.shot(p, 'sj-warning.png');
  await p.keyboard.press('KeyN'); await H.tick(p, 1);
  r = await ev(() => { const D = window.__drive; return { cool: D.SJ.flCool, sent: D.XNET.f.filter(e => e[0] === 32).length }; });
  await H.tick(p, 6); await H.shot(p, 'sj-flares.png');
  H.ok(r.cool > 0 && r.sent === 1, 'N drops flares (fx 32 sent)', r);
  await H.tick(p, 120);
  r = await ev(() => { const D = window.__drive; return { hp: D.HP.v, max: D.HP.max, w: !document.getElementById('sjWarn').hidden }; });
  H.ok(!r.w, 'flares cleared the warning; the decoyed missile went away', r);
  /* 9. wanted heat: firing where the police can see */
  r = await ev(() => { const D = window.__drive; D.clearWanted(true); D.WANTED.lv = 0; const o = D.PSTN.offs[0]; D.teleport(D.PSTN.x + 25, D.PSTN.z + 25, 0); return { n: D.PSTN.offs.length }; });
  await H.tick(p, 40);
  await ev(() => { const D = window.__drive; D.P.y = D.P.gy + 3; D.SJ.hot = false; D.SJ.heat = 0; D.keys.KeyX = true; }); await H.tick(p, 8); await ev(() => { window.__drive.keys.KeyX = false; }); await H.tick(p, 2);
  r = await ev(() => { const D = window.__drive; return { lv: D.WANTED.lv, wit: D.witnessed(D.P.x, D.P.z) }; });
  H.ok(r.lv >= 1, 'firing the cannon where officers can see raises the wanted level', r);
  await ev(() => { const D = window.__drive; D.clearWanted(true); D.WANTED.lv = 0; });
  /* 10. morph back in mid-air: from hover and from supersonic flight */
  await ev(() => { const D = window.__drive; D.teleport(1300, 344, 0); }); await H.tick(p, 10);
  await ev(() => { const D = window.__drive; D.P.y = D.P.gy + 60; D.P.vy = 0; D.P.grounded = false; D.MORPH.cool = 0; }); await H.tick(p, 3);
  r = await ev(() => { const D = window.__drive; return { ok: D.morphTo('copycat'), car: D.car(), glide: D.SJ.glide }; });
  let minV = 0, dead = false, land = false; for (let i = 0; i < 60 && !land; i++) { await H.tick(p, 5); const s = await ev(() => { const D = window.__drive; return { vy: D.P.vy, g: D.P.grounded, dead: D.HP.dead }; }); minV = Math.min(minV, s.vy); dead = dead || s.dead > 0; land = s.g; }
  r2 = await ev(() => { const D = window.__drive; return { hp: D.HP.v, max: D.HP.max, dead: D.HP.dead, car: D.car() }; });
  H.ok(r.ok && r.car === 'copycat' && r.glide, 'morph back to the true form from hover at 60 m: it glides', r);
  H.ok(land && !dead && minV > -9.6 && r2.dead === 0, 'it comes down gently (no faster than 9 m/s) and survives the landing', { land, dead, minV, r2 });
  await ev(() => { const D = window.__drive; D.MORPH.cool = 0; D.morphTo('sjet'); D.MORPH.cool = 0; D.P.y = D.P.gy + 150; D.P.grounded = false; D.sjToggle(false); const P = D.P; P.vx = 0; P.vz = -95; }); await H.tick(p, 3);
  r = await ev(() => { const D = window.__drive, P = D.P; return { sp: Math.hypot(P.vx, P.vy, P.vz), hover: D.SJ.hover, ok: (D.MORPH.cool = 0, D.morphTo('copycat')), glide: D.SJ.glide, air: D.P.air }; });
  minV = 0; dead = false; land = false; for (let i = 0; i < 120 && !land; i++) { await H.tick(p, 5); const s = await ev(() => { const D = window.__drive; return { vy: D.P.vy, g: D.P.grounded, dead: D.HP.dead, resp: D.P.waterT }; }); minV = Math.min(minV, s.vy); dead = dead || s.dead > 0; land = s.g; }
  r2 = await ev(() => { const D = window.__drive; return { dead: D.HP.dead, car: D.car(), sp: Math.hypot(D.P.vx, D.P.vz) }; });
  H.ok(r.ok && r.glide && !r.air && r.sp > 80, 'morph back from near-Mach flight at 150 m', r);
  H.ok(land && !dead && r2.dead === 0, 'it glides down and lands without being wrecked', { land, dead, minV, r2 });
  /* morphing into the jet while flying fast starts in jet flight */
  await ev(() => { const D = window.__drive; D.teleport(1300, 344, 0); }); await H.tick(p, 5);
  r = await ev(() => { const D = window.__drive; D.MORPH.cool = 0; D.morphTo('heli'); D.P.y = D.P.gy + 120; D.P.vx = 0; D.P.vz = -60; D.P.grounded = false; D.MORPH.cool = 0; D.morphTo('sjet'); return { car: D.car(), hover: D.SJ.hover, air: D.P.air }; });
  await H.tick(p, 30); r2 = await ev(() => { const D = window.__drive; return { alt: D.P.y - D.P.gy, dead: D.HP.dead }; });
  H.ok(r.car === 'sjet' && !r.hover && r.air && r2.alt > 100, 'morphing into the jet at 60 m/s in the air starts in jet flight and keeps flying', { r, r2 });
  /* 11. the morph menu: Supersonic Jet, Submarine and Speedboat cards; a stub entry shows up; the sub card morphs */
  await ev(() => { const D = window.__drive; D.MORPH.cool = 0; D.morphTo('copycat'); D.MORPH.cool = 0; D.teleport(0, -500, 0); }); await H.tick(p, 60);
  r = await ev(() => { const D = window.__drive; D.morphOpen(true); const ids = D.MM.items.filter(i => i.id).map(i => i.id), cnt = id => ids.filter(q => q === id).length; const sec = [...document.querySelectorAll('#mmBody .mmSec')].map(e => e.textContent);
    return { on: D.MM.on, sjet: cnt('sjet'), sub: cnt('sub'), boat: cnt('speedboat'), cop: cnt('cop'), heli: cnt('heli'), sec, labels: [...document.querySelectorAll('#mmBody .mmC[data-id] span')].map(e => e.textContent) }; });
  H.ok(r.on && r.sjet === 1 && r.sub === 1 && r.boat === 1 && r.cop === 1 && r.heli === 1, 'menu: one card each for Supersonic Jet, Submarine, Speedboat (no doubles), old cards kept', r);
  H.ok(r.labels.join() === 'Supersonic Jet,Submarine,Speedboat' && r.sec.includes('Special'), 'cards are labelled and grouped under Special', r);
  for (let i = 0; i < 40; i++) await H.tick(p, 1);
  r = await ev(() => { const it = window.__drive.MM.items.find(i => i.id === 'sjet'); return { src: (it.im.getAttribute('src') || '').slice(0, 22) }; });
  H.ok(/^data:image\/png/.test(r.src), 'the jet card gets its picture', r);
  await p.screenshot({ path: H.path.join(H.OUT, 'sj-menu.png') });
  r = await ev(() => { const D = window.__drive; D.MORPH.cool = 0; document.querySelector('#mmBody .mmC[data-id="sub"]').click(); return { car: D.car(), sub: !!D.CARS.find(c => c.id === D.car()).sub, as: D.MORPH.as, on: D.MM.on }; });
  await H.tick(p, 30);
  H.ok(r.sub && r.as === 'sub' && !r.on, 'the Submarine card morphs into the submarine (via subEnter)', r);
  r = await ev(() => { const D = window.__drive; D.MORPH.cool = 0; D.morphOpen(true); document.querySelector('#mmBody .mmC[data-id="speedboat"]').click(); return { car: D.car(), as: D.MORPH.as }; });
  await H.tick(p, 30);
  H.ok(r.car === 'speedboat' && r.as === 'speedboat', 'the Speedboat card morphs into the speedboat', r);
  r = await ev(() => { const D = window.__drive; D.MORPH.cool = 0; D.morphOpen(true); document.querySelector('#mmBody .mmC[data-id="sjet"]').click(); return { car: D.car(), hover: D.SJ.hover }; });
  H.ok(r.car === 'sjet' && r.hover, 'the Supersonic Jet card morphs into the jet', r);
  r = await ev(() => { const D = window.__drive, C = D.CARS, si = C.findIndex(c => c.id === 'sub'), sub = C.splice(si, 1)[0]; C.push(Object.assign({}, C.find(c => c.id === 'coupe'), { id: 'stubx', name: 'Stub', hidden: true, morphCard: 'Stub ride' }));
    D.MORPH.cool = 0; D.morphOpen(true); const ids = D.MM.items.filter(i => i.id).map(i => i.id); const res = { sub: ids.includes('sub'), stub: ids.includes('stubx') }; D.morphOpen(false);
    C.splice(C.findIndex(c => c.id === 'stubx'), 1); C.splice(si, 0, sub); D.morphOpen(true); res.back = D.MM.items.some(i => i.id === 'sub') && !D.MM.items.some(i => i.id === 'stubx'); D.morphOpen(false); return res; });
  H.ok(!r.sub && r.stub && r.back, 'cards follow CARS: no sub entry = no card; a stub entry flagged morphCard gets one; restored after', r);
  H.ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 5));
  await br.close(); H.done();
})();
