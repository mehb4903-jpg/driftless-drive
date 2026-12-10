/* ───────────── the Supersonic Jet: a Copycat shape (hidden CARS 'sjet') ─────────────
   An original grey delta with twin canted fins. It flies on the light aircraft's flight model (CAR.plane: throttle lever, pitch,
   bank, rudder) with its own numbers swapped into PL, and adds a VTOL hover mode (H, LB+RB, the Hover button): morphing on the
   ground starts in hover. Nose cannon with heat (X, pad X, Gun), homing missiles with a ~1 s lock in a forward cone, 2 then a reload
   (B, D-pad up, Msl), flares that break locks (N, D-pad down, Flare), afterburner (Shift) and a sonic boom when it passes Mach.
   Everything other players see goes through the experimental-weapons fx path: 30 lock / missile, 31 cannon burst, 32 flares,
   33 sonic boom. Damage uses the paths every weapon uses: dmgNpc, dmgPoliceCar, hitPerson, NET.dm and explode(). */
CARS.push({ id: 'sjet', name: 'Supersonic Jet', type: 'sjet', color: '#9aa2ab', accel: 30, vmax: 99, grip: 8, driftGrip: 2.2, offDrag: 0.25, mass: 1.1, plane: true, sjet: true, morph: true, secret: true, hidden: true, blurb: 'Delta-wing fighter. H hovers, X cannon, B missile, N flares, Shift afterburner.' });
const MORPH_EXTRA = [['sjet', 'Supersonic Jet'], ['sub', 'Submarine'], ['speedboat', 'Speedboat']];   // morph cards for vehicles outside the garage list; a card shows only while its CARS entry exists
const SJ = { hover: true, heat: 0, hot: false, gunT: 0, burst: 0, burstT: 0, ammo: 2, reload: 0, mCool: 0, cand: null, lockT: 0, lockSent: null, msl: [], flareT: 0, flCool: 0, flares: [], warnT: 0, warnTxt: '',
  boomArm: true, vapor: 0, fuel: 100, ab: false, glide: false, gpPrev: [], pp: 0, pr: 0, hudT: 0, witT: 0, scanT: 0, cands: [], plk: null, padKey: '',
  fired: 0, hits: 0, rounds: 0, gunHits: 0, booms: 0, rBooms: 0, rMsl: 0, rBursts: 0, rFlares: 0, warned: 0, MACH: 85, LOCK: 1.0 };
const PL0 = Object.assign({}, PL), PLJ = { vfly: 58, vstall: 46, vmax: 76, vne: 99, thrust: 26 }; PLJ.cd = PLJ.thrust / (PLJ.vmax * PLJ.vmax);
const sjAbMat = new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false });
const sjFanMat = new T.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
const sjVapMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide });
const sjAbGeo = new T.ConeGeometry(0.27, 2.4, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, 1.2), sjFanGeo = new T.CircleGeometry(0.55, 16).rotateX(Math.PI / 2), sjVapGeo = new T.CylinderGeometry(0.9, 3.5, 6, 22, 1, true).rotateX(-Math.PI / 2);
const sjMslGeo = (() => { const b = new GB(), w = C('#e9ecef'), g = C('#6b737c'); b.box(-0.12, 0.12, -0.12, 0.12, -1.0, 1.1, w); b.hex([[-0.12, -0.12, -1.0], [0.12, -0.12, -1.0], [0.12, 0.12, -1.0], [-0.12, 0.12, -1.0], [-0.02, -0.02, -1.45], [0.02, -0.02, -1.45], [0.02, 0.02, -1.45], [-0.02, 0.02, -1.45]], g);
  b.box(-0.4, 0.4, -0.02, 0.02, 0.75, 1.1, g); b.box(-0.02, 0.02, -0.4, 0.4, 0.75, 1.1, g); return b.geo(); })();
const sjFlareGeo = new T.SphereGeometry(0.35, 8, 6), sjFlareMat = new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 1, blending: T.AdditiveBlending, depthWrite: false });
const sjTrGeo = new T.BoxGeometry(0.06, 0.06, 1).translate(0, 0, -0.5), sjTrMat = new T.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false });
const _sjV = new T.Vector3(), _sjU = new T.Vector3(), _sjO = new T.Vector3(), _sjE = new T.Euler(0, 0, 0, 'YXZ'), _sjQ = new T.Quaternion();
function sjModel(b, gs, hd, tl, col, wh, noW) {      // nose at -z, y = 0 is the ground under the wheels. Gear points match GEAR so the light aircraft's gear rig folds it
  const dk = C('#4a5058'), lt = C('#bcc3cb'), ink = C('#1c1f24'), noz = C('#3a3d42');
  b.hex([[-0.62, 1.05, -3.6], [0.62, 1.05, -3.6], [0.72, 1.05, 4.2], [-0.72, 1.05, 4.2], [-0.5, 2.0, -3.6], [0.5, 2.0, -3.6], [0.6, 1.9, 4.2], [-0.6, 1.9, 4.2]], col);           // fuselage
  b.hex([[-0.08, 1.42, -6.7], [0.08, 1.42, -6.7], [0.62, 1.05, -3.6], [-0.62, 1.05, -3.6], [-0.06, 1.58, -6.7], [0.06, 1.58, -6.7], [0.5, 2.0, -3.6], [-0.5, 2.0, -3.6]], col);      // long pointed nose
  b.box(-0.04, 0.04, 1.46, 1.54, -7.3, -6.7, ink);                                                                                                                     // pitot probe
  b.box(-0.3, 0.3, 1.99, 2.03, -5.0, -4.55, dk);                                                                                                                       // anti-glare panel
  gs.hex([[-0.2, 1.86, -4.6], [0.2, 1.86, -4.6], [0.46, 1.98, -1.9], [-0.46, 1.98, -1.9], [-0.06, 2.06, -4.5], [0.06, 2.06, -4.5], [0.28, 2.56, -2.6], [-0.28, 2.56, -2.6]], cGlass);   // bubble canopy
  b.hex([[-0.46, 1.95, -1.9], [0.46, 1.95, -1.9], [0.3, 1.9, 3.7], [-0.3, 1.9, 3.7], [-0.28, 2.5, -1.9], [0.28, 2.5, -1.9], [0.14, 2.06, 3.7], [-0.14, 2.06, 3.7]], col);        // spine
  for (const g of [-1, 1]) {
    b.hex([[g * 0.6, 1.1, -2.6], [g * 1.06, 1.1, -2.6], [g * 1.0, 1.1, 1.2], [g * 0.6, 1.1, 1.2], [g * 0.6, 1.78, -2.6], [g * 1.06, 1.72, -2.6], [g * 0.95, 1.7, 1.2], [g * 0.6, 1.8, 1.2]], col);   // intake trunk
    b.box(Math.min(g * 0.62, g * 1.04), Math.max(g * 0.62, g * 1.04), 1.14, 1.7, -2.66, -2.56, ink);                                                                    // intake mouth
    b.hex([[g * 0.64, 1.28, -1.8], [g * 5.2, 1.28, 3.0], [g * 5.2, 1.28, 3.75], [g * 0.64, 1.28, 3.95], [g * 0.64, 1.42, -1.8], [g * 5.2, 1.36, 3.0], [g * 5.2, 1.36, 3.75], [g * 0.64, 1.42, 3.95]], col);   // delta wing
    b.hex([[g * 0.6, 1.36, -3.9], [g * 0.66, 1.36, -3.9], [g * 1.6, 1.36, -1.2], [g * 0.6, 1.36, -1.2], [g * 0.6, 1.44, -3.9], [g * 0.66, 1.44, -3.9], [g * 1.6, 1.42, -1.2], [g * 0.6, 1.44, -1.2]], col);    // leading-edge extension
    b.box(Math.min(g * 5.1, g * 5.32), Math.max(g * 5.1, g * 5.32), 1.22, 1.4, 2.3, 3.9, dk);                                                                            // wingtip rail
    b.hex([[g * 0.48, 1.9, 1.7], [g * 0.6, 1.9, 1.7], [g * 0.6, 1.9, 4.25], [g * 0.48, 1.9, 4.25], [g * 1.12, 3.55, 3.45], [g * 1.22, 3.55, 3.45], [g * 1.22, 3.55, 4.5], [g * 1.12, 3.55, 4.5]], col);   // canted fin
    b.box(Math.min(g * 1.1, g * 1.24), Math.max(g * 1.1, g * 1.24), 3.5, 3.6, 3.45, 4.5, dk);                                                                          // fin cap
    b.hex([[g * 0.7, 1.26, 3.3], [g * 2.7, 1.26, 4.5], [g * 2.7, 1.26, 5.05], [g * 0.7, 1.26, 5.05], [g * 0.7, 1.36, 3.3], [g * 2.7, 1.32, 4.5], [g * 2.7, 1.32, 5.05], [g * 0.7, 1.36, 5.05]], col);    // tailplane
    b.box(Math.min(g * 0.16, g * 0.64), Math.max(g * 0.16, g * 0.64), 1.16, 1.74, 4.2, 4.9, noz);                                                                      // engine nozzle
    b.box(Math.min(g * 0.24, g * 0.56), Math.max(g * 0.24, g * 0.56), 1.24, 1.66, 4.9, 4.92, C('#ff8a3d'));                                                             // hot nozzle ring
    b.box(Math.min(g * 1.6, g * 3.4), Math.max(g * 1.6, g * 3.4), 1.42, 1.44, 2.0, 2.6, lt);                                                                             // a light panel line on each wing
    hd.box(Math.min(g * 5.2, g * 5.34), Math.max(g * 5.2, g * 5.34), 1.24, 1.36, 2.2, 2.3, cWhite); tl.box(Math.min(g * 1.14, g * 1.22), Math.max(g * 1.14, g * 1.22), 3.6, 3.68, 4.4, 4.52, cWhite);
  }
  if (!noW) { b.box(-0.07, 0.07, 0.3, 1.15, -2.37, -2.23, cSteelL); for (const g of [-1, 1]) b.hex([[g * 0.5, 0.85, 0.12], [g * 0.5, 0.85, 0.28], [g * 0.6, 0.95, 0.28], [g * 0.6, 0.95, 0.12], [g * 1.25, 0.34, 0.12], [g * 1.25, 0.34, 0.28], [g * 1.35, 0.44, 0.28], [g * 1.35, 0.44, 0.12]], cSteelL); }   // gear legs (baked on other players' copies)
  wh(-0.16, 0.3, -2.3, 0.3, 0.1); wh(0.16, 0.3, -2.3, 0.3, 0.1); wh(-1.3, 0.34, 0.2, 0.34, 0.12); wh(1.3, 0.34, 0.2, 0.34, 0.12);
  return 6.0;
}
const _sjCarParts = carPartsC;
carPartsC = function (type, col, noW, sepGlass) {
  if (type !== 'sjet') return _sjCarParts(type, col, noW, sepGlass);
  const b = new GB(), gs = sepGlass ? new GB() : b, hd = new GB(), tl = new GB(), W = [], wh = (x, y, z, r, hw) => { W.push([x, y, z, r, hw]); if (!noW) wheel(b, x, y, z, r, hw); };
  const halfLen = sjModel(b, gs, hd, tl, col, wh, noW); return { body: b, glass: sepGlass ? gs : null, head: hd, tail: tl, wheels: W, halfLen };
};
function sjAttach(m) {                              // afterburner flames, lift-fan glow and the vapour cone, kept on the model (a parked jet keeps them)
  if (!m || m.userData.sj) return m && m.userData.sj; const ch = m.userData.chassis || m, o = { ab: [], fan: [], vap: null };
  for (const g of [-1, 1]) { const f = new T.Mesh(sjAbGeo, sjAbMat); f.position.set(g * 0.4, 1.45, 4.9); f.visible = false; ch.add(f); o.ab.push(f); }
  for (const z of [-1.4, 2.6]) { const f = new T.Mesh(sjFanGeo, sjFanMat); f.position.set(0, 1.02, z); f.visible = false; ch.add(f); o.fan.push(f); }
  o.vap = new T.Mesh(sjVapGeo, sjVapMat.clone()); o.vap.position.set(0, 1.55, 1.2); o.vap.visible = false; o.vap.renderOrder = 3; ch.add(o.vap);
  m.userData.sj = o; return o;
}
/* -- hooks into the vehicle code -- */
const _sjSetCar = setCar;
setCar = function (i) {
  const was = !!(CAR && CAR.sjet); _sjSetCar(i);
  if (CAR.sjet) {
    const pr = playerModel.userData.prop; if (pr && pr.parent) { pr.parent.remove(pr); playerModel.userData.prop = null; }   // no propeller on a jet
    sjAttach(playerModel); SJ.ammo = 2; SJ.reload = 0; SJ.heat = 0; SJ.hot = false; SJ.cand = null; SJ.lockT = 0; SJ.hover = true; SJ.boomArm = true; SJ.fuel = 100; SJ.glide = false; P.air = false;
  } else if (was) { SJ.cand = null; SJ.lockT = 0; SJ.ab = false; }
  sjUI();
};
const _sjVehUI = vehUI;
vehUI = function () { _sjVehUI(); sjUI(); };
function sjUI() {
  for (const el of document.querySelectorAll('.sjet-only')) el.hidden = !CAR.sjet;
  const h = $('sjHud'); if (h) h.hidden = !CAR.sjet; if (!CAR.sjet) { const l = $('sjLock'); if (l) l.hidden = true; const p = $('sjPad'); if (p) p.hidden = true; }
}
const _sjStepPlayer = stepPlayer;
stepPlayer = function (dt) {
  const want = CAR.sjet ? PLJ : PL0; if (SJ.plk !== want) { Object.assign(PL, want); SJ.plk = want; }   // the jet flies the aircraft model with its own numbers
  if (CAR.sjet && SJ.hover && !SIT.on && !(CAS.on && CAS.want) && !inSpace(P.x)) { hcStep(dt); netBeamPull(dt); return sjHover(dt); }
  _sjStepPlayer(dt);
  if (CAR.sjet) sjJet(dt); else if (SJ.glide) sjGlide(dt);
};
function sjHin() {                                  // hover controls: W/S or the stick move, A/D yaw, Q/E slide, Space or Up climbs, Shift or Down sinks
  const z = { fw: 0, st: 0, yaw: 0, up: 0 }; if (!started || HP.dead > 0 || NET.wasPulled || xLocked() || MM.on) return z;
  const gp = GP.pad, dz = v => { v = v || 0; return Math.abs(v) < 0.14 ? 0 : Math.sign(v) * (Math.abs(v) - 0.14) / 0.86; }, V = i => gp && gp.buttons[i] ? gp.buttons[i].value : 0;
  z.fw = clamp((keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + touch.sy - (gp ? dz(gp.axes[1]) : 0), -1, 1);
  z.yaw = inp.steer; z.st = -inp.roll * 0.8;
  z.up = clamp((inp.jump || keys.ArrowUp || touch.g || V(7) > 0.3 ? 1 : 0) - (inp.boost || keys.ArrowDown || touch.b || V(6) > 0.3 ? 1 : 0), -1, 1);
  if (XS.stall) z.up = Math.min(z.up, 0);
  return z;
}
function sjHover(dt) {                              // VTOL: lift fans hold it up; it yaws, slides and climbs slowly, and sits down on its gear
  const I = sjHin(), landed = P.grounded;
  if (!landed) P.heading -= I.yaw * 1.5 * dt; else if (Math.hypot(P.vx, P.vz) > 1) P.heading -= I.yaw * 0.5 * dt;
  const fx = -Math.sin(P.heading), fz = -Math.cos(P.heading), rx = Math.cos(P.heading), rz = -Math.sin(P.heading);
  if (!landed || I.up > 0) { P.vx += (fx * I.fw + rx * I.st) * 13 * dt; P.vz += (fz * I.fw + rz * I.st) * 13 * dt; }
  const sp = Math.hypot(P.vx, P.vz); if (sp > 26) { const k = Math.exp(-1.4 * dt); P.vx *= k; P.vz *= k; }          // jet-flight speed bleeds off after a switch
  const dr = Math.exp(-(landed ? 6 : I.fw || I.st ? 0.45 : 1.3) * dt); P.vx *= dr; P.vz *= dr;
  P.vy += (I.up * 11 - P.vy) * (1 - Math.exp(-3 * dt));
  P.x += P.vx * dt; P.z += P.vz * dt; P.y += P.vy * dt; P.vf = P.vx * fx + P.vz * fz; P.odo += Math.hypot(P.vx, P.vz) * dt;
  staticHits(); netCollide();
  if (P.frozenT > 0) { P.frozenT -= dt; const fd = Math.exp(-2.2 * dt); P.vx *= fd; P.vz *= fd; }
  P.gy = groundAt(P.x, P.z, P.y + 0.6); const floor = Math.max(P.gy, FLOAT_Y);
  if (P.y <= floor) { P.y = floor; if (P.vy < 0) P.vy = 0; P.grounded = I.up <= 0; } else P.grounded = false;
  if (P.y > 1600) { P.y = 1600; P.vy = Math.min(P.vy, 0); }
  { const now = P.grounded && Math.abs(P.y - HC.y) < 0.35 && onDeck(P.x, P.z); if (now && !P.onHC) { P.vx -= HC.vx; P.vz -= HC.vz; } else if (!now && P.onHC) { P.vx += HC.vx; P.vz += HC.vz; } P.onHC = now; }
  P.air = false; P.drift = P.slip = 0; P.surf = 1; P.waterT = 0; SJ.ab = false;
  SJ.fuel = Math.min(100, SJ.fuel + 7 * dt);
}
function sjJet(dt) {                                // after the aircraft step: afterburner and the ceiling
  SJ.ab = !!(inp.boost && SJ.fuel > 1 && P.fwd > 0.2 && HP.dead <= 0 && !XS.stall);
  if (SJ.ab) { if (P.air) _sjV.set(0, 0, -1).applyQuaternion(P.q); else _sjV.set(-Math.sin(P.heading), 0, -Math.cos(P.heading)); P.vx += _sjV.x * 24 * dt; P.vy += _sjV.y * 24 * dt; P.vz += _sjV.z * 24 * dt; SJ.fuel -= 11 * dt; }
  else SJ.fuel = Math.min(100, SJ.fuel + 7 * dt);
  if (P.y > 1600) { P.y = 1600; P.vy = Math.min(P.vy, 0); }
}
function sjGlide(dt) {                              // morphed out of an aircraft high up: drift down gently instead of dropping like a stone
  if (P.grounded || CAR.foot || CAR.plane || CAR.heli || CAR.ufo || CAR.boat || CAR.sub || HP.dead > 0) { SJ.glide = false; return; }
  if (P.vy < -9) P.vy = -9; const sp = Math.hypot(P.vx, P.vz); if (sp > 30) { const k = Math.exp(-1.2 * dt); P.vx *= k; P.vz *= k; }
  SJ.glideT = (SJ.glideT || 0) - dt; if (SJ.glideT <= 0) { SJ.glideT = 0.15; puffAt(P.x, P.y + 2.2, P.z, 0xf3dcff); }
}
function sjToggle(to) {                             // hover <-> jet flight
  if (!CAR.sjet || HP.dead > 0) return false; const want = to === undefined ? !SJ.hover : !!to; if (want === SJ.hover) return false;
  if (!want) {                                      // to jet flight: from the air it starts at flying speed, so it never drops out of the sky
    SJ.hover = false; P.throttle = Math.max(P.throttle, 1); P.fwd = 1; P.rev = 0;
    if (!P.grounded) { _sjE.set(clamp(P.pitch, -0.3, 0.3), P.heading, P.roll * 0.3, 'YXZ'); P.q.setFromEuler(_sjE); P.wx = P.wy = P.wz = 0; P.air = true;
      const fx = -Math.sin(P.heading), fz = -Math.cos(P.heading), v = Math.max(PLJ.vstall * 1.12, P.vx * fx + P.vz * fz); P.vx = fx * v; P.vz = fz * v; P.vy = Math.max(P.vy, 0.5); }
    toast('Jet flight');
  } else {
    if (P.air) { _sjV.set(0, 0, -1).applyQuaternion(P.q); if (Math.hypot(_sjV.x, _sjV.z) > 0.2) P.heading = Math.atan2(-_sjV.x, -_sjV.z); _sjE.setFromQuaternion(P.q, 'YXZ'); SJ.pp = clamp(_sjE.x, -0.4, 0.4); SJ.pr = clamp(_sjE.z, -0.5, 0.5); }
    SJ.hover = true; P.air = false; P.vy = clamp(P.vy, -12, 12); P.wx = P.wy = P.wz = 0; toast('Hover mode');
  }
  hit(1); return true;
}
/* -- the Copycat turning into (or out of) the jet -- */
const _sjMorphTo = morphTo;
morphTo = function (id, quiet) {
  const prev = CAR, alt = P.y - P.gy, wasAir = !CAR.foot && !P.grounded && alt > 2.5, sp = Math.hypot(P.vx, P.vy, P.vz);
  const ok = _sjMorphTo(id, quiet); if (!ok || prev === CAR) return ok;
  if (CAR.sjet) {
    if (wasAir && sp > PLJ.vstall) { SJ.hover = true; P.air = false; sjToggle(false); }   // fast and high: straight into jet flight
    else { SJ.hover = true; P.air = false; P.vy = clamp(P.vy, -4, 4); if (!wasAir) P.vx = P.vz = 0; }   // on the ground or slow: hover, which is the take-off
  } else if (wasAir && !(CAR.plane || CAR.heli || CAR.ufo || CAR.boat || CAR.sub || CAR.jet)) {
    P.air = false; P.pitch = clamp(P.pitch, -0.3, 0.3); P.roll = 0; SJ.glide = true; SJ.glideT = 0;   // a ground shape in mid-air glides down safely
    const s = Math.hypot(P.vx, P.vz); if (s > 35) { P.vx *= 35 / s; P.vz *= 35 / s; } P.vy = Math.max(P.vy, -6);
    if (!quiet) setTimeout(() => toast('Gliding down'), 900);
  }
  return ok;
};
const _sjMorphPick = morphPick;
morphPick = function (id) {                          // the submarine card goes through subEnter, which also finds deep water
  if (id === 'sub' && typeof subEnter === 'function' && CARS.some(c => c.id === 'sub')) {
    if ((MORPH.as || 'copycat') === 'sub') { morphOpen(false); return; }
    if (MORPH.cool > 0) { toast('Shapeshift recharging: ' + Math.ceil(MORPH.cool) + ' s'); return; }
    morphOpen(false); subEnter(); return;
  }
  return _sjMorphPick(id);
};
function mmExtras() {                               // MORPH_EXTRA plus any later CARS entry flagged morphCard: 'Label'
  const out = []; for (const [id, label] of MORPH_EXTRA) if (CARS.some(c => c.id === id)) out.push([id, label]);
  for (const c of CARS) if (c.morphCard && !out.some(q => q[0] === c.id)) out.push([c.id, String(c.morphCard)]); return out;
}
const _sjMmBuild = mmBuild;
mmBuild = function () {
  _sjMmBuild(); MM.exN = CARS.length; const ex = mmExtras();
  for (let i = MM.items.length - 1; i >= 0; i--) { const it = MM.items[i]; if (it.id && it.id !== 'copycat' && ex.some(q => q[0] === it.id)) { it.el.remove(); MM.items.splice(i, 1); } }   // no doubles in Every vehicle
  if (!ex.length) return;
  const body = $('mmBody'), h = document.createElement('div'); h.className = 'mmSec'; h.textContent = 'Special'; const g = document.createElement('div'); g.className = 'mmGrid'; body.append(h, g);
  for (const [id, label] of ex) { const b = document.createElement('button'); b.type = 'button'; b.className = 'mmC'; b.dataset.id = id; const im = document.createElement('img'); im.alt = ''; const t = document.createElement('span'); t.textContent = label; b.append(im, t);
    b.addEventListener('click', e => { e.preventDefault(); morphPick(id); }); g.appendChild(b); MM.items.push({ el: b, id, im, key: '' }); }
};
const _sjMorphOpen = morphOpen;
morphOpen = function (v) { if (MM.built && MM.exN !== CARS.length && !MM.on) MM.built = false; return _sjMorphOpen(v); };   // a vehicle added or removed since: rebuild the cards
/* -- other players' jets: afterburner glow and fan glow on their copy -- */
const _sjNetBuild = netBuild;
netBuild = function (r, carId) { _sjNetBuild(r, carId); if (r.car && r.car.sjet) sjAttach(r.mesh); };
function sjRemoteFrame(dt) {
  for (const r of NET.rem.values()) { if (!r.init || !r.car || !r.car.sjet || !r.mesh) continue; const o = r.mesh.userData.sj || sjAttach(r.mesh), sp = r.sv.length();
    const hov = sp < 30, fl = 0.8 + Math.random() * 0.4; for (const f of o.ab) { f.visible = !hov; if (f.visible) f.scale.set(1, 1, (sp > 78 ? 1.6 : 0.6) * fl); }
    for (const f of o.fan) f.visible = hov && r.pos.y - groundAt(r.pos.x, r.pos.z, r.pos.y + 0.6) > 0.4;
    if (o.vap.userData.t > 0) { o.vap.userData.t -= dt; o.vap.visible = o.vap.userData.t > 0; o.vap.material.opacity = 0.4 * Math.min(1, o.vap.userData.t); } }
}
/* -- weapons -- */
function sjCanFire() { return CAR.sjet && started && HP.dead <= 0 && !xNoFire() && !MM.on && !SHOP.on && !CAS.on && !HACK.on && !respawning && !inMall(P.x); }
function sjNose(fwd) { const q = playerMesh.quaternion; _sjV.set(0, 0, -1).applyQuaternion(q); if (fwd) fwd.copy(_sjV); return _sjV; }
function sjHeat() { if (SJ.witT > 0) return; SJ.witT = 1; if (!inMall(P.x) && witnessed(P.x, P.z)) wantedAtLeast(1); }   // firing where police can see, like any gun
const SJTR = []; for (let i = 0; i < 10; i++) { const m = new T.Mesh(sjTrGeo, sjTrMat); m.visible = false; m.userData.t = 0; m.frustumCulled = false; scene.add(m); SJTR.push(m); } let sjTrI = 0;
function sjTracer(ox, oy, oz, ex, ey, ez) { const m = SJTR[sjTrI = (sjTrI + 1) % SJTR.length], d = Math.hypot(ex - ox, ey - oy, ez - oz) || 1; m.position.set(ox, oy, oz); _sjO.set(ex, ey, ez); m.lookAt(_sjO); m.rotateY(Math.PI); m.scale.set(1, 1, d); m.userData.t = 0.09; m.visible = true; }
function sjGunSound(far) { if (!AC || !soundOn) return; const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'square'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.05); g.gain.setValueAtTime(0.07 * (far || 1), t); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.06); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.07); }
function sjRound() {                                // one cannon round: hitscan along the nose, damage through the usual paths
  const q = playerMesh.quaternion, d = sjNose(), sp = 0.012; let dx = d.x + (Math.random() - 0.5) * sp, dy = d.y + (Math.random() - 0.5) * sp, dz = d.z + (Math.random() - 0.5) * sp; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
  _sjO.set(0.32, 1.45, -6.4).applyQuaternion(q); const ox = P.x + _sjO.x, oy = P.y + _sjO.y, oz = P.z + _sjO.z, RNG = 300;
  let ht = RNG, hit = null; for (const t of xTargets()) { const cx = t.x - ox, cy = t.y - oy, cz = t.z - oz, tt = cx * dx + cy * dy + cz * dz; if (tt <= 0 || tt > ht) continue; const R = t.R + 0.5; if (cx * cx + cy * cy + cz * cz - tt * tt < R * R) { ht = tt; hit = t; } }
  if (!hit) for (let s = 4; s < RNG; s += 4) if (worldHit(ox + dx * s, oy + dy * s, oz + dz * s) || oy + dy * s < groundAt(ox + dx * s, oz + dz * s, oy + dy * s + 1) - 0.2) { ht = s; break; }
  if (hit) { SJ.gunHits++; MYHIT = performance.now();
    if (hit.ven) hit.ven.hit(hit); else if (hit.atk) atkHit(6, 'gun', true); else if (hit.pc) dmgPoliceCar(hit.pc, 12); else if (hit.n) dmgNpc(hit.n, 16); else if (hit.pp) hitPerson(hit, 34, ox, oz); else if (hit.r) NET.dm.set(hit.r.id, (NET.dm.get(hit.r.id) || 0) + 6); }
  const ex = ox + dx * ht, ey = oy + dy * ht, ez = oz + dz * ht; if (hit || ht < RNG) puffAt(ex, ey, ez, 0x6a6a6a);
  sjTracer(ox, oy, oz, ex, ey, ez); sjGunSound(); SJ.rounds++; SJ.last = [ox, oy, oz, ex, ey, ez];
}
function sjGunFrame(dt, held) {
  SJ.gunT -= dt; SJ.burstT -= dt;
  if (held && !SJ.hot && sjCanFire()) {
    while (SJ.gunT <= 0) { SJ.gunT += 0.1; sjRound(); SJ.burst++; SJ.heat += 0.055; if (SJ.heat >= 1) { SJ.heat = 1; SJ.hot = true; toast('Cannon overheated'); break; } }
    if (SJ.burstT <= 0 && SJ.burst > 0) { SJ.burstT = 0.25; const L = SJ.last; xFx(31, [L[0], L[1], L[2], L[3], L[4], L[5], Math.min(6, SJ.burst)]); SJ.burst = 0; sjHeat(); peoplePanic(P.x, P.z, 40); }
  } else { SJ.gunT = Math.max(SJ.gunT, 0); SJ.heat = Math.max(0, SJ.heat - dt * (SJ.hot ? 0.45 : 0.4)); if (SJ.hot && SJ.heat < 0.2) SJ.hot = false;
    if (SJ.burst > 0 && SJ.last) { const L = SJ.last; xFx(31, [L[0], L[1], L[2], L[3], L[4], L[5], Math.min(6, SJ.burst)]); SJ.burst = 0; } }
}
function sjCands() {                                // what the seeker can see: traffic, other players, police and armed people
  const c = SJ.cands; c.length = 0; for (const n of npcs) if (n.live && n.mode < 4) c.push(n);
  const now = NET.now(); for (const r of NET.rem.values()) if (r.init && r.tgt && r.pres && r.pres.w !== 1 && !(r.sjFlT && now - r.sjFlT < 2500)) c.push(r.tgt);
  for (const t of copTargets()) c.push(t); return c;
}
function sjLockFrame(dt) {
  const el = $('sjLock'); if (!CAR.sjet || !started || HP.dead > 0) { SJ.cand = null; SJ.lockT = 0; if (el) el.hidden = true; return; }
  SJ.scanT -= dt; if (SJ.scanT <= 0) { SJ.scanT = 0.5; sjCands(); }
  const d = sjNose(); let best = null, bs = 0.92; const hl = Math.hypot(d.x, d.z) || 1;
  const now = NET.now(); for (const n of SJ.cands) { if (!n.live || n.mode >= 4 || (n.player && n.r.sjFlT && now - n.r.sjFlT < 2500)) continue; const dx = n.x - P.x, dy = n.y + 1 - P.y - 1.4, dz = n.wz - P.z, dd = Math.hypot(dx, dy, dz); if (dd < 10 || dd > 450) continue;
    const dot = (dx * d.x + dy * d.y + dz * d.z) / dd, sc = dot - dd * 0.0001 + (n.player ? 0.01 : 0); if (dot > 0.92 && sc > bs) { bs = sc; best = n; } }
  if (best && best !== SJ.cand && !canSee(P.x, P.y + 1.5, P.z, best.x, best.y + 1, best.wz)) best = null;   // no lock through buildings
  if (best && best === SJ.cand) SJ.lockT += dt; else { SJ.cand = best; SJ.lockT = 0; SJ.lockSent = null; }
  if (best && SJ.lockT >= SJ.LOCK && best.player && SJ.lockSent !== best) { SJ.lockSent = best; xFx(30, [0, P.x, P.y, P.z, 0, 0, 0, best.x, best.y, best.wz], best.r.id); }   // tell them they are locked
  if (!el) return;
  if (best) { _sjO.set(best.x, best.y + 1, best.wz).project(camera); const on = _sjO.z < 1; el.hidden = !on;
    if (on) { el.style.transform = 'translate(' + ((_sjO.x * 0.5 + 0.5) * innerWidth).toFixed(1) + 'px,' + ((-_sjO.y * 0.5 + 0.5) * innerHeight).toFixed(1) + 'px)'; const lk = SJ.lockT >= SJ.LOCK; el.classList.toggle('locked', lk); el.firstChild.textContent = lk ? 'Locked' : 'Locking'; } }
  else el.hidden = true;
}
function sjMissile() {
  if (!sjCanFire() || SJ.ammo <= 0 || SJ.mCool > 0) { if (CAR.sjet && SJ.ammo <= 0) toast('Missiles reloading'); return false; }
  SJ.ammo--; SJ.mCool = 0.35; if (SJ.ammo <= 0) SJ.reload = 4; SJ.fired++;
  const q = playerMesh.quaternion, side = SJ.fired & 1 ? 1 : -1, t = SJ.lockT >= SJ.LOCK ? SJ.cand : null, d = sjNose();
  _sjO.set(side * 2.4, 1.1, 0.6).applyQuaternion(q); const m = new T.Mesh(sjMslGeo, carMat), fl = new T.Mesh(sjAbGeo, sjAbMat); fl.scale.set(0.6, 0.6, 0.7); fl.position.z = 1.1; m.add(fl); scene.add(m);
  m.position.set(P.x + _sjO.x, P.y + _sjO.y, P.z + _sjO.z);
  const v = { m, vx: P.vx + d.x * 25, vy: P.vy + d.y * 25 - 1, vz: P.vz + d.z * 25, target: t, life: 6, arm: 0.25, dx: 0, dy: 0, dz: 0 }; SJ.msl.push(v);
  const tx = t ? t.x : m.position.x + d.x * 300, ty = t ? t.y : m.position.y + d.y * 300, tz = t ? t.wz : m.position.z + d.z * 300;
  xFx(30, [1, m.position.x, m.position.y, m.position.z, v.vx, v.vy, v.vz, tx, ty, tz], t && t.player ? t.r.id : undefined);
  SJ.witT = 0; sjHeat();
  if (AC && soundOn) { const tt = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(700, tt); o.frequency.exponentialRampToValueAtTime(120, tt + 0.5); g.gain.setValueAtTime(0.13, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + 0.55); o.connect(g); g.connect(master); o.start(tt); o.stop(tt + 0.6); }
  return true;
}
function sjMslFrame(dt) {
  if (SJ.mCool > 0) SJ.mCool -= dt; if (SJ.ammo <= 0 && CAR.sjet) { SJ.reload -= dt; if (SJ.reload <= 0) { SJ.ammo = 2; SJ.reload = 0; } }
  for (let i = SJ.msl.length - 1; i >= 0; i--) {
    const q = SJ.msl[i], m = q.m; q.life -= dt; q.arm -= dt; let t = q.target, done = q.life <= 0, boom = false;
    if (t && t.player && t.r.sjFlT && NET.now() - t.r.sjFlT < 2500) { q.target = t = null; if (q.decoy) { q.dx = q.decoy[0]; q.dy = q.decoy[1]; q.dz = q.decoy[2]; q.dec = true; } }   // flares: it goes for the decoy
    let sp = Math.min(140, Math.hypot(q.vx, q.vy, q.vz) + 70 * dt);
    let ax = null, ay = 0, az = 0; if (t && t.live) { ax = t.x; ay = t.y + 0.9; az = t.wz; } else if (q.dec) { ax = q.dx; ay = q.dy; az = q.dz; }
    if (ax !== null) { const dx = ax - m.position.x, dy = ay - m.position.y, dz = az - m.position.z, d = Math.hypot(dx, dy, dz) || 1, k = 1 - Math.exp(-4.5 * dt), s0 = Math.hypot(q.vx, q.vy, q.vz) || 1;
      q.vx = q.vx / s0 + (dx / d - q.vx / s0) * k; q.vy = q.vy / s0 + (dy / d - q.vy / s0) * k; q.vz = q.vz / s0 + (dz / d - q.vz / s0) * k;
      if (d < 4.5 && q.arm <= 0) { if (q.dec) done = true; else { boom = true; SJ.hits++; } } }
    const l = Math.hypot(q.vx, q.vy, q.vz) || 1; q.vx *= sp / l; q.vy *= sp / l; q.vz *= sp / l;
    m.position.x += q.vx * dt; m.position.y += q.vy * dt; m.position.z += q.vz * dt; _sjO.set(m.position.x + q.vx, m.position.y + q.vy, m.position.z + q.vz); m.lookAt(_sjO); m.rotateY(Math.PI);
    if (!boom && !done && !t && q.arm <= 0) for (const n of SJ.cands) { if (n.live && Math.hypot(n.x - m.position.x, n.y + 0.9 - m.position.y, n.wz - m.position.z) < 3.2) { boom = true; SJ.hits++; break; } }   // unguided shots can still hit
    if (!boom && !done && q.arm <= 0 && (m.position.y < Math.max(groundAt(m.position.x, m.position.z, m.position.y + 2), -0.5) || worldHit(m.position.x, m.position.y, m.position.z))) boom = true;
    if (boom) explode(m.position.x, m.position.y, m.position.z, true);
    else if (done) puffAt(m.position.x, m.position.y, m.position.z, 0xbfbfbf);
    if (boom || done) { scene.remove(m); SJ.msl.splice(i, 1); }
  }
}
function sjFlares() {
  if (!CAR.sjet || !started || HP.dead > 0 || SJ.flCool > 0) return false; SJ.flCool = 3.5; SJ.flareT = 2.5; SJ.warnT = 0;
  sjFlareFx(P.x, P.y + 1, P.z, P.vx, P.vz); xFx(32, [P.x, P.y + 1, P.z, P.vx, P.vz]); toast('Flares');
  for (const f of XFX) if (f.sjIn && f.tid === String(NET.me)) f.decoy = [P.x - P.vx * 0.5, P.y - 3, P.z - P.vz * 0.5];   // the missiles we can see coming swing away
  return true;
}
function sjFlareFx(x, y, z, vx, vz) {
  const root = new T.Group(); scene.add(root); const fs = [];
  for (let k = 0; k < 8; k++) { const m = new T.Mesh(sjFlareGeo, sjFlareMat.clone()); m.position.set(x, y, z); root.add(m); const a = (k / 8 - 0.5) * 2.4; fs.push({ m, vx: vx * 0.3 + Math.sin(a) * 14, vy: 4 - (k % 3) * 2, vz: vz * 0.3 + Math.cos(a) * 6 }); }
  xAdd({ root, max: 3, kill: () => { scene.remove(root); for (const f of fs) f.m.material.dispose(); }, step(dt, age) { for (const f of fs) { f.vy -= 9 * dt; const k = Math.exp(-1.2 * dt); f.vx *= k; f.vz *= k; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; f.m.material.opacity = Math.max(0, 1 - age / 2.8); f.m.scale.setScalar(0.8 + Math.random() * 0.6); if (Math.random() < dt * 6) puffAt(f.m.position.x, f.m.position.y, f.m.position.z, 0xe8e8e8); } return age < 2.8; } });
}
/* -- the sonic boom: a shock ring, a flash of vapour cone, the double crack and a shake; everyone near hears it -- */
let sjNoise = null;
function sjBoomSound(vol) {
  if (!AC || !soundOn || vol <= 0.01) return; if (!sjNoise) { const n = AC.sampleRate * 0.8; sjNoise = AC.createBuffer(1, n, AC.sampleRate); const d = sjNoise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5); }
  for (const dl of [0, 0.13]) { const t = AC.currentTime + dl, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = sjNoise; f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(90, t + 0.6); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6 * vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + 0.8); }
}
function sjBoom(x, y, z, hd, mine) {
  const g = new T.Group(); g.position.set(x, y + 1.4, z); g.rotation.set(0, hd, 0, 'YXZ'); scene.add(g);
  const ring = new T.Mesh(new T.TorusGeometry(1, 0.08, 6, 40), xMat(0xffffff, true)); g.add(ring);                             // ring faces along the flight path
  const shell = new T.Mesh(new T.SphereGeometry(1, 20, 12), new T.MeshBasicMaterial({ color: 0xdfefff, transparent: true, opacity: 0.25, depthWrite: false, side: T.DoubleSide })); g.add(shell);
  xAdd({ root: g, max: 2, kill: () => { scene.remove(g); ring.geometry.dispose(); ring.material.dispose(); shell.geometry.dispose(); shell.material.dispose(); },
    step(dt, age) { const s = 4 + age * 70; ring.scale.setScalar(s); ring.material.opacity = Math.max(0, 0.9 - age / 1.3); shell.scale.setScalar(s * 0.85); shell.material.opacity = Math.max(0, 0.22 - age / 5); return age < 1.4; } });
  const dist = Math.hypot(x - P.x, y - P.y, z - P.z); shake = Math.min(1, shake + (mine ? 0.55 : Math.max(0, 0.8 - dist / 500))); sjBoomSound(mine ? 0.9 : Math.max(0, 1 - dist / 700)); rumble(mine ? 6 : 3);
  if (mine) { SJ.vapor = 1.3; SJ.booms++; } else SJ.rBooms++;
}
/* -- what other players send: 30 lock or missile, 31 cannon burst, 32 flares, 33 sonic boom. Numbers are checked by xwIn; places by distance here -- */
const sjNear = (r, x, z, m) => !r || Math.hypot(r.pred.x - x, r.pred.z - z) < m;
XPLAY[30] = (v, t0, id, r, mine) => {
  if (mine || v.length < 10) return; if (!sjNear(r, v[1], v[3], 160)) { XNET.rejected++; return; }
  const me = id === String(NET.me);
  if (v[0] === 0) { if (me) { SJ.warnT = 2.5; SJ.warnTxt = 'Missile lock'; SJ.warned++; if (AC && soundOn) for (let k = 0; k < 3; k++) { const tt = AC.currentTime + k * 0.12, o = AC.createOscillator(), g = AC.createGain(); o.frequency.value = 1500; g.gain.setValueAtTime(0.06, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + 0.08); o.connect(g); g.connect(master); o.start(tt); o.stop(tt + 0.1); } } return; }
  if (me) { SJ.warnT = 4; SJ.warnTxt = 'Missile incoming'; SJ.warned++; toast(CAR.sjet ? 'Missile incoming: N for flares' : 'Missile incoming'); }
  SJ.rMsl++; const m = new T.Mesh(sjMslGeo, carMat), fl = new T.Mesh(sjAbGeo, sjAbMat); fl.scale.set(0.6, 0.6, 0.7); fl.position.z = 1.1; m.add(fl); m.position.set(v[1], v[2], v[3]); scene.add(m);
  const q = { vx: v[4], vy: v[5], vz: v[6] };
  xAdd({ root: m, sjIn: true, tid: id, max: 6.5, kill: () => scene.remove(m), step(dt, age) {
    let ax = v[7], ay = v[8], az = v[9]; if (this.decoy) { ax = this.decoy[0]; ay = this.decoy[1]; az = this.decoy[2]; } else if (id && id === String(NET.me)) { ax = P.x; ay = P.y + 0.9; az = P.z; } else if (id) { const rr = NET.rem.get(id); if (rr) { ax = rr.pred.x; ay = rr.pred.y + 0.9; az = rr.pred.z; } }
    const dx = ax - m.position.x, dy = ay - m.position.y, dz = az - m.position.z, d = Math.hypot(dx, dy, dz) || 1, k = 1 - Math.exp(-4.5 * dt), s0 = Math.hypot(q.vx, q.vy, q.vz) || 1, sp = Math.min(140, s0 + 70 * dt);
    q.vx = q.vx / s0 + (dx / d - q.vx / s0) * k; q.vy = q.vy / s0 + (dy / d - q.vy / s0) * k; q.vz = q.vz / s0 + (dz / d - q.vz / s0) * k; const l = Math.hypot(q.vx, q.vy, q.vz) || 1; q.vx *= sp / l; q.vy *= sp / l; q.vz *= sp / l;
    m.position.x += q.vx * dt; m.position.y += q.vy * dt; m.position.z += q.vz * dt; _sjU.set(m.position.x + q.vx, m.position.y + q.vy, m.position.z + q.vz); m.lookAt(_sjU); m.rotateY(Math.PI);
    return d > 4 && age < 6; } });
};
XPLAY[31] = (v, t0, id, r, mine) => {
  if (mine || v.length < 7) return; if (!sjNear(r, v[0], v[2], 60) || Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]) > 320) { XNET.rejected++; return; }
  SJ.rBursts++; const n = clamp(v[6] | 0, 1, 6), far = Math.max(0.1, 1 - Math.hypot(v[0] - P.x, v[2] - P.z) / 300);
  for (let k = 0; k < n; k++) setTimeout(() => { const j = () => (Math.random() - 0.5) * 1.2; sjTracer(v[0], v[1], v[2], v[3] + j(), v[4] + j(), v[5] + j()); sjGunSound(far); }, k * 45);
  puffAt(v[3], v[4], v[5], 0x6a6a6a);
};
XPLAY[32] = (v, t0, id, r, mine) => {
  if (mine || v.length < 5) return; if (!sjNear(r, v[0], v[2], 60)) { XNET.rejected++; return; }
  SJ.rFlares++; sjFlareFx(v[0], v[1], v[2], v[3], v[4]); if (!r) return; r.sjFlT = NET.now();
  if (SJ.cand && SJ.cand.player && SJ.cand.r === r) { SJ.cand = null; SJ.lockT = 0; SJ.lockSent = null; }   // their flares break our lock
  for (const q of SJ.msl) if (q.target && q.target.player && q.target.r === r) q.decoy = [v[0] - v[3] * 0.5, v[1] - 3, v[2] - v[4] * 0.5];
  for (const q of MSL.list) if (q.target === r.tgt) q.target = null;                                         // and the helicopter's freeze missiles lose them too
  if (MSL.cand === r.tgt) { MSL.cand = null; MSL.lockT = 0; }
};
XPLAY[33] = (v, t0, id, r, mine) => {
  if (mine || v.length < 4) return; if (!sjNear(r, v[0], v[2], 220)) { XNET.rejected++; return; }
  sjBoom(v[0], v[1], v[2], v[3], false); if (r && r.mesh && r.car && r.car.sjet) { const o = sjAttach(r.mesh); o.vap.userData.t = 1.2; o.vap.visible = true; }
};
/* -- HUD, reticle, warning and the touch buttons, built here so the page markup stays as it was -- */
(() => {
  const st = document.createElement('style');
  st.textContent = '#sjHud{font:600 13px var(--display,system-ui);letter-spacing:.08em;text-transform:uppercase;color:#cfe9ff;margin-top:6px;white-space:nowrap}#sjHud[hidden]{display:none}' +
    '#sjHud u{display:block;height:4px;width:120px;margin:3px auto 0;background:rgba(255,255,255,.16);border-radius:2px;overflow:hidden}#sjHud s{display:block;height:100%;width:0;background:#7fe8ff}#sjHud s.hot{background:#ff5a3a}' +
    '.is-touch #sjHud{font-size:10px;margin-top:2px}.is-touch #sjHud u{width:90px}' +
    '#sjLock{position:fixed;left:0;top:0;width:64px;height:64px;margin:-32px 0 0 -32px;border:2px dashed rgba(255,196,77,.85);border-radius:8px;pointer-events:none;z-index:3}#sjLock[hidden]{display:none}#sjLock.locked{border-style:solid;border-color:#ff5a3a;box-shadow:0 0 12px rgba(255,90,58,.6)}' +
    '#sjLock span{position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:4px;font:600 12px var(--display,system-ui);letter-spacing:.12em;text-transform:uppercase;color:#ffc44d;white-space:nowrap}#sjLock.locked span{color:#ff7a5a}' +
    '#sjWarn{position:fixed;left:50%;top:26%;transform:translateX(-50%);font:700 20px var(--display,system-ui);letter-spacing:.16em;text-transform:uppercase;color:#ff4a3a;text-shadow:0 0 10px rgba(255,60,40,.7),0 1px 3px #000;pointer-events:none;z-index:6}#sjWarn[hidden]{display:none}' +
    '#sjPad{display:none}.is-touch #sjPad:not([hidden]){display:grid;position:fixed;z-index:4;gap:6px;pointer-events:none}' +
    '#sjPad button{width:46px;height:46px;padding:0;border-radius:50%;background:rgba(10,14,20,.42);border:1px solid rgba(255,196,77,.55);color:#ffd27a;font:600 9px var(--display,system-ui);letter-spacing:.04em;text-transform:uppercase;pointer-events:auto;touch-action:none;box-shadow:0 2px 8px rgba(0,0,0,.25)}' +
    '#sjPad button.on{background:rgba(255,196,77,.35);transform:scale(.92)}#sjPad #tSjG.hot{border-color:#ff5a3a;color:#ff8a6a}';
  document.head.appendChild(st);
  const hud = document.createElement('div'); hud.id = 'sjHud'; hud.hidden = true; hud.innerHTML = '<span></span><u><s></s></u>'; const sp = document.querySelector('.speed'); (sp || document.body).appendChild(hud);
  const lk = document.createElement('div'); lk.id = 'sjLock'; lk.hidden = true; lk.innerHTML = '<span>Locking</span>'; document.body.appendChild(lk);
  const wn = document.createElement('div'); wn.id = 'sjWarn'; wn.hidden = true; wn.setAttribute('role', 'status'); document.body.appendChild(wn);
  const pad = document.createElement('div'); pad.id = 'sjPad'; pad.hidden = true; pad.setAttribute('role', 'group'); pad.setAttribute('aria-label', 'Jet weapons');
  for (const [id, label, aria] of [['tSjG', 'Gun', 'Cannon (hold)'], ['tSjM', 'Msl', 'Fire missile'], ['tSjF', 'Flare', 'Flares'], ['tSjH', 'Hover', 'Hover or jet flight']]) { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = label; b.setAttribute('aria-label', aria); pad.appendChild(b); }
  document.body.appendChild(pad);
  holdable($('tSjG'), () => { touch.sjg = 1; if (auto && started) setAuto(false); }, () => { touch.sjg = 0; });
  $('tSjM').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); sjMissile(); });
  $('tSjF').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); sjFlares(); });
  $('tSjH').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); sjToggle(); });
  const ref = document.querySelector('.cc-only'); if (ref && ref.parentNode) for (const [k, txt] of [['X', 'Jet: hold for the nose cannon (it overheats)'], ['B', 'Jet: fire a missile (hold the nose on a target 1 s to lock)'], ['N', 'Jet: flares, they break missile locks'], ['H', 'Jet: hover (VTOL) or jet flight'], ['Shift', 'Jet: afterburner']]) {
    const b = document.createElement('b'); b.className = 'sjet-only'; b.hidden = true; b.textContent = k; const s = document.createElement('span'); s.className = 'sjet-only'; s.hidden = true; s.textContent = txt; ref.parentNode.append(b, s); }
})();
addEventListener('keydown', e => { if (e.repeat || !started || !CAR.sjet || (e.target && e.target.tagName === 'INPUT') || MM.on || SHOP.on || CAS.on || HACK.on || ORB.on || mapOpen) return;
  if (e.code === 'KeyB') sjMissile(); else if (e.code === 'KeyN') sjFlares(); else if (e.code === 'KeyH') sjToggle(); });
const SJLBL = [['tPU', 'Thr +', 'Climb'], ['tPD', 'Thr \u2212', 'Down'], ['tPF', 'Full', 'Sink'], ['tPB', 'Brake', 'Rise']];
function sjPadLabels(h) { if (SJ.lbl === h) return; SJ.lbl = h; for (const [id, a, b] of SJLBL) { const el = $(id); if (el) el.textContent = h ? b : a; } }   // the aircraft pad, relabelled while hovering
function sjPadPlace() {                             // the four touch buttons: the first spot near the pad that covers nothing else
  const pad = $('sjPad'), show = touchMode && CAR.sjet && started && !MM.on && HP.dead <= 0 && !CAS.on && !SHOP.on;
  if (pad.hidden === show) pad.hidden = !show; if (!show) { SJ.padKey = ''; if (!CAR.sjet) sjPadLabels(false); return; }
  const key = innerWidth + 'x' + innerHeight + (SJ.hover ? 'h' : 'j'); if (key === SJ.padKey) return; $('tSjH').textContent = SJ.hover ? 'Jet' : 'Hover'; sjPadLabels(SJ.hover);
  const obs = []; const add = el => { if (el && el.getClientRects().length) { const r = el.getBoundingClientRect(); if (r.width && r.height) obs.push(r); } };
  for (const id of ['stick', 'thr', 'tExit', 'tMorph', 'mini', 'qbar', 'vit']) add($(id)); add(document.querySelector('.speed')); for (const b of document.querySelectorAll('#pad button')) add(b);
  let pl = 1e9, pt = 1e9, pr = 0, pb = 0; for (const b of document.querySelectorAll('#pad button')) { if (!b.getClientRects().length) continue; const r = b.getBoundingClientRect(); pl = Math.min(pl, r.left); pt = Math.min(pt, r.top); pr = Math.max(pr, r.right); pb = Math.max(pb, r.bottom); }
  if (pl > innerWidth) { pl = innerWidth - 16; pr = innerWidth - 16; pt = innerHeight - 16; pb = innerHeight - 16; }
  const B = 46, G = 6, cand = [[4, 1, pr - (4 * B + 3 * G), pt - B - 10], [1, 4, pl - B - 10, pb - (4 * B + 3 * G)], [2, 2, pl - (2 * B + G) - 10, pb - (2 * B + G)], [2, 2, pr - (2 * B + G), pt - (2 * B + G) - 10], [4, 1, pl - (4 * B + 3 * G) - 10, pb - B], [1, 4, pr - B, pt - (4 * B + 3 * G) - 10]];
  let pick = cand[0];
  for (const c of cand) { const w = c[0] * B + (c[0] - 1) * G, h = c[1] * B + (c[1] - 1) * G, x = c[2], y = c[3];
    if (x < 8 || y < 56 || x + w > innerWidth - 8 || y + h > innerHeight - 4) continue;
    if (obs.some(o => x < o.right + 4 && x + w > o.left - 4 && y < o.bottom + 4 && y + h > o.top - 4)) continue; pick = c; break; }
  pad.style.gridTemplateColumns = 'repeat(' + pick[0] + ',' + B + 'px)'; pad.style.left = Math.round(pick[2]) + 'px'; pad.style.top = Math.round(pick[3]) + 'px'; SJ.padKey = key;
}
function sjPadInput() {                             // controller: X cannon, D-pad up missile, D-pad down flares, LB + RB hover / jet
  const gp = GP.pad, prev = SJ.gpPrev; if (!gp) { prev.length = 0; return false; }
  const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ok = started && CAR.sjet && !MM.on && !SHOP.on && !CAS.on && !HACK.on && !ORB.on && !mapOpen;
  if (ok) { if (B(12) && !prev[12]) sjMissile(); if (B(13) && !prev[13]) sjFlares(); if (B(4) && B(5) && !(prev[4] && prev[5])) sjToggle(); }
  for (let i = 0; i < 16; i++) prev[i] = B(i); return ok && B(2);
}
function sjFrame(dt) {
  if (SJ.witT > 0) SJ.witT -= dt; if (SJ.flCool > 0) SJ.flCool -= dt; if (SJ.flareT > 0) SJ.flareT -= dt; if (SJ.warnT > 0) SJ.warnT -= dt;
  for (const m of SJTR) if (m.visible) { m.userData.t -= dt; if (m.userData.t <= 0) m.visible = false; }
  sjMslFrame(dt); sjRemoteFrame(dt);
  const padFire = sjPadInput();
  { const w = $('sjWarn'), on = SJ.warnT > 0 && started && HP.dead <= 0; if (w.hidden === on) w.hidden = !on; if (on && w.textContent !== SJ.warnTxt) w.textContent = SJ.warnTxt; }
  if (!CAR.sjet || !started) { sjLockFrame(dt); sjPadPlace(); return; }
  const o = sjAttach(playerModel), sp = Math.hypot(P.vx, P.vy, P.vz);
  if (SJ.hover) {                                   // the aircraft pose code leans it to the ground; in hover it tilts with its motion instead
    const kk = 1 - Math.exp(-dt * 4), sl = P.vx * Math.cos(P.heading) - P.vz * Math.sin(P.heading), fl = P.grounded ? 0 : 1;
    SJ.pp += ((P.grounded ? P.gPitch || 0 : clamp(-P.vf * 0.012, -0.28, 0.28)) - SJ.pp) * kk; SJ.pr += (clamp(-sl * 0.015 - inp.steer * 0.18, -0.35, 0.35) * fl - SJ.pr) * kk;
    P.pitch = SJ.pp; P.roll = SJ.pr; playerMesh.position.set(P.x, P.y, P.z); playerMesh.rotation.set(SJ.pp, P.heading, SJ.pr);
  }
  { const fl = 0.8 + Math.random() * 0.4, on = !SJ.hover && HP.dead <= 0, len = SJ.ab ? 1.7 : 0.25 + 0.6 * (P.fwd || 0);
    for (const f of o.ab) { f.visible = on && len > 0.2; if (f.visible) { f.scale.set(SJ.ab ? 1.25 : 0.8, SJ.ab ? 1.25 : 0.8, len * fl); } } sjAbMat.color.setHex(SJ.ab ? 0xffa040 : 0x6fb8ff);
    for (const f of o.fan) { f.visible = SJ.hover && HP.dead <= 0 && (!P.grounded || inp.jump); if (f.visible) f.scale.setScalar(0.8 + Math.random() * 0.35); } }
  if (sp >= SJ.MACH && SJ.boomArm && !SJ.hover && HP.dead <= 0) { SJ.boomArm = false; sjBoom(P.x, P.y, P.z, P.heading, true); xFx(33, [P.x, P.y, P.z, P.heading]); }
  else if (sp < SJ.MACH - 6) SJ.boomArm = true;
  { const tr = sp > SJ.MACH - 4 && sp < SJ.MACH + 5 && !SJ.hover; if (SJ.vapor > 0) SJ.vapor -= dt; const a = Math.max(SJ.vapor > 0 ? Math.min(1, SJ.vapor) * 0.45 : 0, tr ? 0.18 : 0); o.vap.visible = a > 0.01; if (o.vap.visible) { o.vap.material.opacity = a; o.vap.scale.set(1, 1, 0.9 + Math.random() * 0.2); } }
  sjGunFrame(dt, !!(keys.KeyX || touch.sjg || padFire));
  sjLockFrame(dt); sjPadPlace();
  SJ.hudT -= dt; if (SJ.hudT <= 0) { SJ.hudT = 0.1; const h = $('sjHud'); if (h.hidden) h.hidden = false;
    const t = (SJ.hover ? 'Hover' : 'M' + (sp / SJ.MACH).toFixed(2) + (SJ.ab ? ' AB' : '')) + (touchMode ? '' : ' · Msl ' + (SJ.ammo > 0 ? '◆'.repeat(SJ.ammo) : 'reload') + ' · Flr ' + (SJ.flCool > 0 ? '..' : 'ok'));
    if (h.firstChild.textContent !== t) h.firstChild.textContent = t; const s = h.querySelector('s'); s.style.width = Math.round(SJ.heat * 100) + '%'; s.classList.toggle('hot', SJ.hot); $('tSjG').classList.toggle('hot', SJ.hot); }
}
const _sjUpdateMissiles = updateMissiles;
updateMissiles = function (dt) { _sjUpdateMissiles(dt); sjFrame(dt); };
