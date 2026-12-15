/* ── V123 jobs: rep ranks per job, taxi fares, deliveries (agent ag_jobs) ──
   Saves: 'dd-jobs' = { v, rep: {taxi, delivery, photo, fishing, diving, racing} (xp), run (the open job, saved the moment it starts), paid (last 40 run ids), n }.
   Device-local and money-like: a run pays once by its id (paid id written first, then addCash), like casSettle's o.paid and the vault ledger.
   A reload mid-job resumes it (within 15 minutes) or ends it with no pay. Presence: jb = [job 1|2, variant, seed] while carrying, else absent. */
const JBK = 'dd-jobs', JBJOBS = [['taxi', 'Taxi'], ['delivery', 'Deliveries'], ['photo', 'Photo jobs'], ['fishing', 'Fishing'], ['diving', 'Salvage diving'], ['racing', 'Street racing']];
const JBREPT = [0, 30, 80, 150, 240, 350, 480, 630, 800, 1000];          // xp needed for ranks 1..10
const JBVARS = {
  taxi: [{ id: 'std', n: 'Fare', r: 1, m: 1 }, { id: 'rush', n: 'Rush fare', r: 3, m: 1.3, par: 0.7 }, { id: 'limo', n: 'Limo fare', r: 5, m: 5, nice: 1 }, { id: 'vip', n: 'VIP fare', r: 5, m: 5, nice: 1, vip: 1 }],
  delivery: [{ id: 'pizza', n: 'Pizza', r: 1, m: 1, par: 0.8 }, { id: 'pkg', n: 'Package', r: 1, m: 1.2 }, { id: 'ice', n: 'Ice cream', r: 2, m: 1.1, heat: 1.5 }, { id: 'frag', n: 'Fragile cargo', r: 3, m: 1.8, frag: 1 }, { id: 'crate', n: 'Don\'t-ask crate', r: 6, m: 3, crate: 1 }]
};
const JBPAY = { taxi: { a: 150, b: 0.6, lo: 200, hi: 5000 }, delivery: { a: 220, b: 0.8, lo: 300, hi: 8000 } };
const JBNICE = new Set(['hound', 'jet', 'copycat', 'coupe']);
const JBDEP = [{ vr: 'pizza', n: 'Tony\'s Slices', b: [10, 4], s: 2, col: '#e2483a' }, { vr: 'pkg', n: 'Coast Parcel Depot', b: [5, 9], s: 1, col: '#c9a23a' }, { vr: 'ice', n: 'Frosty\'s Ice Cream', b: [8, 9], s: 1, col: '#8fd8ff' },
  { vr: 'frag', n: 'Fine Art Freight', b: [14, 9], s: 3, col: '#c77dff' }, { vr: 'crate', n: 'Bunker loading bay', bunk: 1, col: '#5d7a3a' }];
const JB = { rec: null, fares: [], dep: null, act: null, spT: 0, saveT: 0, hitCd: 0, gpPrev: [], pan: false, vis: null, beacon: null, rem: new Map(), tex: new Map(), errs: 0, last: null };
function jbLoad() {
  if (JB.rec) return JB.rec; let o = null; try { o = JSON.parse(localStorage.getItem(JBK) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const rep = {}; for (const [k] of JBJOBS) rep[k] = Number.isFinite(o.rep && o.rep[k]) ? Math.max(0, Math.min(1e6, Math.floor(o.rep[k]))) : 0;
  JB.rec = { v: 1, rep, run: o.run && typeof o.run === 'object' && typeof o.run.id === 'string' ? o.run : null, paid: Array.isArray(o.paid) ? o.paid.filter(x => typeof x === 'string').slice(-40) : [], n: Number.isInteger(o.n) ? o.n : 0 }; return JB.rec;
}
function jbSave() { const o = jbLoad(); try { localStorage.setItem(JBK, JSON.stringify(o)); } catch (e) { /* storage unavailable: memory still has it */ } }
const jbRank = xp => { let r = 1; for (let i = 1; i < 10; i++) if (xp >= JBREPT[i]) r = i + 1; return r; };
const jbMult = r => 1 + 1.5 * (Math.max(1, Math.min(10, r)) - 1) / 9;
const jbRankOf = j => jbRank(jbLoad().rep[j] || 0);
function jbWx() { try { return (typeof WX !== 'undefined' && WX && WX.k) || 'sun'; } catch (e) { return 'sun'; } }   /* the weather agent's global; read at runtime only */
const jbVar = (j, id) => (JBVARS[j] || []).find(v => v.id === id) || JBVARS[j][0];
function jbPar(j, vr, d) { const v = jbVar(j, vr); return (25 + d / 11) * (v.par || 1); }
/* the pay formula (see NOTES): base by distance × rank × variant × weather × (1 + speed bonus + tip) × fragile value, clamped to the job's range */
function jbPay(r) {
  const P0 = JBPAY[r.j], v = jbVar(r.j, r.vr), base = P0.a + P0.b * r.d, rank = jbMult(r.rank || 1);
  const wx = r.j === 'taxi' ? (r.wx === 'rain' || r.wx === 'storm' ? 1.5 : 1) : (v.heat && r.wx === 'heat' ? v.heat : 1);
  const sp = 0.3 * clamp((r.par - r.t) / r.par, 0, 1), tip = 0.2 * Math.max(0, 1 - (v.vip ? 0.5 : 0.25) * (r.hits | 0)), fv = v.frag ? clamp(r.fv == null ? 1 : r.fv, 0.2, 1) : 1;
  return clamp(Math.round(base * rank * v.m * wx * (1 + sp + tip) * fv), P0.lo, P0.hi);
}
const jbGround = () => !CAR.foot && !CAR.plane && !CAR.heli && !CAR.ufo && !CAR.sjet && !CAR.boat && !CAR.sub;
const jbNice = () => JBNICE.has(CAR.id) || (!CAR.foot && carLook(CAR.id).tint === 'limo');
const jbBusy = () => !started || SHOP.on || CAS.on || HACK.on || SIT.on || mapOpen || WHEEL.rigOn || !!MC.vic || !!MC.mo || !!MC.ctl || MINE.game || ATK.game || VK.game || respawning || ORB.on || HP.dead > 0 || !!RIDE || (typeof MM !== 'undefined' && MM.on);
function jbCurb(bi, bj, side, f) {                         // a spot on the sidewalk 9.6 m into block (bi, bj), facing the road on that side
  const x0 = -CITY.E + bi * CITY.P, z0 = -CITY.E + bj * CITY.P, W = CITY.P, ins = 9.6, a = 15 + f * (W - 30);
  const o = side === 0 ? [x0 + a, z0 + ins, 0, 0, -1] : side === 1 ? [x0 + W - ins, z0 + a, -Math.PI / 2, 1, 0] : side === 2 ? [x0 + a, z0 + W - ins, Math.PI, 0, 1] : [x0 + ins, z0 + a, Math.PI / 2, -1, 0];
  return { x: o[0], z: o[1], yaw: o[2], rx: o[0] + o[3] * 6, rz: o[1] + o[4] * 6 };
}
function jbRandCurb(cx, cz, dmin, dmax) {
  for (let i = 0; i < 40; i++) { const bi = Math.floor(Math.random() * 20), bj = Math.floor(Math.random() * 20); if (!pedOK(bi, bj)) continue;
    const c = jbCurb(bi, bj, Math.floor(Math.random() * 4), Math.random()), d = Math.hypot(c.x - cx, c.z - cz); if (d >= dmin && d <= dmax) return c; }
  return null;
}
function jbDepots() {
  if (JB.dep && JB.dep.every(d => d.x || d.z)) return JB.dep;
  JB.dep = JBDEP.map(q => { let c; if (q.bunk) { const o = BUNK.out || [0, 0]; c = { x: o[0] - 6, z: o[1], yaw: Math.PI / 2, rx: o[0] - 6, rz: o[1] }; } else c = jbCurb(q.b[0], q.b[1], q.s, 0.5); return Object.assign({}, q, c, { m: null }); }); return JB.dep;
}
/* ── the world: fares at the curb, depot stalls, the destination beacon ── */
function jbSprite(txt, bg, fg) {
  const k = txt + bg; let t = JB.tex.get(k); if (!t) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const g = cv.getContext('2d'); g.fillStyle = bg; g.fillRect(4, 8, 248, 48); g.fillStyle = fg; g.font = '700 32px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 33, 236); t = new T.CanvasTexture(cv); JB.tex.set(k, t); }
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthWrite: false })); s.scale.set(3.2, 0.8, 1); s.renderOrder = 5; return s;
}
function jbFareModel(f) {
  const g = new T.Group(), ov = f.vr === 'vip' || f.vr === 'limo' ? { sh: C('#16171a'), pa: C('#16171a') } : null, m = makePerson(f.seed, false, ov); g.add(m); posePerson(m, 0, 0, 0, 0); m.userData.aR.rotation.set(-2.7, 0, 0.25);   /* hailing */
  const lab = f.vr === 'vip' ? ['VIP', '#e2b33c', '#16171a'] : f.vr === 'limo' ? ['LIMO', '#e2b33c', '#16171a'] : f.vr === 'rush' ? ['TAXI · RUSH', '#ffd23a', '#16171a'] : ['TAXI', '#ffd23a', '#16171a'];
  const s = jbSprite(lab[0], lab[1], lab[2]); s.position.set(0, 2.5, 0); g.add(s); g.position.set(f.x, f.y, f.z); g.rotation.y = f.yaw; scene.add(g); return g;
}
function jbDropFare(f) { if (f.m) { f.m.traverse(o => { if (o.isSprite) o.material.dispose(); }); disposePerson(f.m); f.m = null; } }
function jbAddFare(c, vr) { const f = Object.assign({ vr, seed: 1 + Math.floor(Math.random() * 9e5), y: groundAt(c.x, c.z, CITY.y + 4) }, c); f.m = jbFareModel(f); JB.fares.push(f); return f; }
function jbPickVr() { const r = jbRankOf('taxi'), u = Math.random(); if (r >= 5 && u < 0.2) return 'limo'; if (r >= 5 && u < 0.3) return 'vip'; if (r >= 3 && u < 0.55) return 'rush'; return 'std'; }
function jbFares(dt) {
  if ((JB.spT -= dt) > 0) return; JB.spT = 1;
  for (let i = JB.fares.length - 1; i >= 0; i--) { const f = JB.fares[i]; if (Math.hypot(f.x - P.x, f.z - P.z) > 750) { jbDropFare(f); JB.fares.splice(i, 1); } }
  const run = jbLoad().run; if (run || !inCity(P.x, P.z, -20) || inMall(P.x) || JB.fares.length >= 4) return;
  const c = jbRandCurb(P.x, P.z, 120, 450); if (c && JB.fares.every(f => Math.hypot(f.x - c.x, f.z - c.z) > 80)) jbAddFare(c, jbPickVr());
}
function jbDepotModels() {
  for (const d of jbDepots()) { const near = Math.hypot(d.x - P.x, d.z - P.z) < 600 && (d.x || d.z);
    if (near && !d.m) { const g = new T.Group(), b = new GB(), col = C(d.col); b.box(-1.6, 1.6, 0, 1.1, -0.6, 0.6, C('#e9e6dc')); b.box(-1.8, 1.8, 2.3, 2.45, -1.1, 0.9, col); b.box(-1.7, -1.55, 0, 2.3, -0.9, -0.75, C('#2c2f36')); b.box(1.55, 1.7, 0, 2.3, -0.9, -0.75, C('#2c2f36'));
      const m = new T.Mesh(b.geo(), carMat); m.castShadow = true; g.add(m); const s = jbSprite(d.n.toUpperCase(), d.col, '#0e161e'); s.position.set(0, 3.4, 0); s.scale.set(4.4, 1.1, 1); g.add(s);
      const bx = d.x - Math.sin(d.yaw) * 2.2, bz = d.z - Math.cos(d.yaw) * 2.2; g.position.set(bx, groundAt(bx, bz, (d.bunk ? 200 : CITY.y) + 50), bz); g.rotation.y = d.yaw + Math.PI; scene.add(g); d.m = g; d.m.visible = !d.bunk || jbRankOf('delivery') >= 6; }
    else if (!near && d.m) { scene.remove(d.m); d.m.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isSprite) o.material.dispose(); }); d.m = null; }
    else if (d.m) d.m.visible = !d.bunk || jbRankOf('delivery') >= 6; }
}
function jbBeacon(run) {
  if (!JB.beacon) { const g = new T.Group(), mt = new T.MeshBasicMaterial({ color: 0x5cff8a, transparent: true, opacity: 0.32, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
    const cy = new T.Mesh(new T.CylinderGeometry(3.2, 3.2, 60, 20, 1, true), mt); cy.position.y = 30; g.add(cy); const ring = new T.Mesh(new T.RingGeometry(9, 10.5, 40).rotateX(-Math.PI / 2), mt); ring.position.y = 0.15; g.add(ring); JB.beacon = g; scene.add(g); }
  JB.beacon.visible = !!run && !inMall(P.x); if (run) JB.beacon.position.set(run.to[0], groundAt(run.to[0], run.to[1], CITY.y + 50), run.to[1]);
}
/* your passenger or cargo, and the job sign, on a car (yours or another player's): a group that follows the car's chassis */
function jbCarVis(j, vi, seed, mine) {
  const g = new T.Group(), v = JBVARS[j === 1 ? 'taxi' : 'delivery'][vi] || JBVARS.taxi[0]; g.matrixAutoUpdate = false;
  if (j === 1) { const dg = new GB(), L = lookOf(seed); sitMan(dg, 0, 0, 0, 0, -1, v.nice ? C('#16171a') : L.sh, L.pa, L.sk, L.ha, L.cap, {}); const geo = dg.geo(); geo.scale(0.36, 0.36, 0.36); const m = new T.Mesh(geo, carMat); m.position.set(0.42, 1.0, 0.32); g.add(m); }
  else { const b = new GB(), col = C(v.crate ? '#5d6b3a' : v.frag ? '#c77dff' : v.id === 'ice' ? '#8fd8ff' : v.id === 'pizza' ? '#e2483a' : '#b08a52'); b.box(-0.35, 0.35, 0.9, 1.45, 0.6, 1.3, col); const m = new T.Mesh(b.geo(), carMat); g.add(m); }
  if (mine) { scene.add(g); return g; }   /* your own car: the sign is for the others; you have the HUD line */
  const s = jbSprite(v.vip ? 'VIP' : v.nice ? 'LIMO' : j === 1 ? 'TAXI' : v.n.toUpperCase(), j === 1 ? '#ffd23a' : '#e2b33c', '#16171a'); s.position.set(0, 2.9, 0); s.scale.set(2.6, 0.65, 1); g.add(s);
  scene.add(g); return g;
}
function jbFreeVis(g) { if (!g) return; scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isSprite) o.material.dispose(); }); }
function jbFollow(g, model, on) { g.visible = !!(on && model); if (!g.visible) return; const ch = model.userData && model.userData.chassis || model; ch.updateWorldMatrix(true, false); g.matrix.copy(ch.matrixWorld); g.matrixWorldNeedsUpdate = true; }
/* ── starting, carrying, finishing ── */
function jbNewId() { return Date.now().toString(36) + '-' + Math.floor(Math.random() * 2e9).toString(36); }
function jbStart(j, vr, from, to, extra) {
  const o = jbLoad(); if (o.run) return null; const d = Math.hypot(to.x - from.x, to.z - from.z), rank = jbRankOf(j);
  const run = Object.assign({ id: jbNewId(), j, vr, from: [Math.round(from.x), Math.round(from.z)], to: [Math.round(to.rx != null ? to.rx : to.x), Math.round(to.rz != null ? to.rz : to.z)], d: Math.round(d), rank, wx: jbWx(), par: Math.round(jbPar(j, vr, d)), t: 0, hits: 0, fv: 1, seed: (extra && extra.seed) || 1 + Math.floor(Math.random() * 9e5), t0: Date.now() }, extra || {});
  o.run = run; jbSave(); return run;                                                            /* saved the moment it starts */
}
function jbFinish() {                                       // pay once by id: the paid id is written first, then the cash moves
  const o = jbLoad(), r = o.run; if (!r) return 0; o.run = null;
  if (o.paid.includes(r.id)) { jbSave(); return 0; }
  const pay = jbPay(r), v = jbVar(r.j, r.vr), r0 = jbRankOf(r.j), sp = (r.par - r.t) / r.par;
  const xp = (10 + (sp > 0.1 ? 5 : 0) + ((r.hits | 0) === 0 ? 5 : 0)) * (v.nice || v.crate ? 2 : 1);
  o.paid.push(r.id); o.paid = o.paid.slice(-40); o.rep[r.j] = (o.rep[r.j] || 0) + xp; o.n++; jbSave();
  addCash(pay); JB.last = { id: r.id, pay, xp };
  const r1 = jbRankOf(r.j); toast((r.j === 'taxi' ? 'Fare paid ' : 'Delivered: ') + $$(pay) + (r.wx === 'rain' && r.j === 'taxi' ? ' (rain surge)' : '') + ' · +' + xp + ' rep');
  if (r1 > r0) setTimeout(() => toast((r.j === 'taxi' ? 'Taxi' : 'Delivery') + ' rank ' + r1 + '! Pay ×' + jbMult(r1).toFixed(2)), 1600);
  return pay;
}
function jbFail(why) { const o = jbLoad(); if (!o.run) return; o.run = null; jbSave(); toast(why || 'The job is off'); }
function jbAcceptFare(f) {
  const v = jbVar('taxi', f.vr); if (v.nice && !jbNice()) { toast(v.n + 's only ride in a nicer car (Coupe, Hellhound, Jet Roadster, Copycat or limo tint)'); return false; }
  const to = jbRandCurb(f.x, f.z, 250, 2200); if (!to) return false; const run = jbStart('taxi', f.vr, f, to, { seed: f.seed }); if (!run) return false;
  jbDropFare(f); JB.fares.splice(JB.fares.indexOf(f), 1); toast(v.n + ': ' + (run.d / 1000).toFixed(1) + ' km · get there by the green beacon'); return true;
}
function jbLoadCargo(dp) {
  const v = jbVar('delivery', dp.vr), r = jbRankOf('delivery'); if (r < v.r) { toast(v.n + ' needs delivery rank ' + v.r + ' (you are rank ' + r + ')'); return false; }
  const to = jbRandCurb(dp.x, dp.z, dp.bunk ? 300 : 300, dp.bunk ? 4000 : 2000); if (!to) return false; const run = jbStart('delivery', dp.vr, dp, to); if (!run) return false;
  if (v.crate) { const fog = run.wx === 'fog'; wantedAtLeast(fog ? 1 : 2); toast('Don\'t ask what\'s in it' + (fog ? ' · the fog keeps you hidden' : '') + ' · ' + (run.d / 1000).toFixed(1) + ' km'); }
  else toast(v.n + ' loaded · ' + (run.d / 1000).toFixed(1) + ' km' + (v.heat && run.wx === 'heat' ? ' · heat wave +50%' : ''));
  return true;
}
function jbDo() {                                           // F, D-pad up or a tap on the prompt
  const a = JB.act; if (!a || jbBusy()) return false;
  if (a.k === 'fare') return jbAcceptFare(a.f); if (a.k === 'load') return jbLoadCargo(a.dp); if (a.k === 'drop') return jbFinish() > 0; return false;
}
function jbOnHit(s) {                                       // a crash while carrying: hits cut the tip, fragile cargo loses value
  const r = jbLoad().run; if (!r || !started || CAR.foot || RIDE || !(s >= 4) || JB.hitCd > 0) return; JB.hitCd = 0.8;
  const v = jbVar(r.j, r.vr); r.hits = (r.hits | 0) + 1; if (v.frag) r.fv = Math.max(0.2, (r.fv == null ? 1 : r.fv) * (1 - Math.min(0.3, 0.06 + s / 60)));
  jbSave(); toast(v.frag ? 'Fragile cargo damaged · value ' + Math.round(r.fv * 100) + '%' : r.j === 'taxi' ? (v.vip ? 'Your VIP is furious · tip cut' : 'Your fare didn\'t like that · tip cut') : 'Careful with the ' + v.n.toLowerCase());
}
{ const _h = hit; hit = function (s) { try { jbOnHit(s); } catch (e) { /* jobs must never break the crash */ } return _h(s); }; }
/* ── the per-frame step: prompts, timers, failures, visuals ── */
function jbFrame(dt) {
  const o = jbLoad(), run = o.run; JB.hitCd = Math.max(0, JB.hitCd - dt);
  if (!started) { $('jbP').hidden = true; $('jbHud').hidden = true; return; }
  jbFares(dt); jbDepotModels(); jbBeacon(run);
  if (JB.resumed && run && run.id === JB.resumed) { JB.resumed = null; toast('Job resumed: ' + jbVar(run.j, run.vr).n + ' · follow the green beacon'); }
  if (run) { run.t += dt; if ((JB.saveT -= dt) <= 0) { JB.saveT = 2; jbSave(); }
    if (HP.dead > 0) jbFail(run.j === 'taxi' ? 'Your fare ran off' : 'The cargo is lost'); else if (!CAR.foot && !jbGround()) jbFail(run.j === 'taxi' ? 'Your fare won\'t ride in that. The job is off' : 'The cargo stayed behind. The job is off');
    else if (run.t > run.par * 3 + 60) jbFail(run.j === 'taxi' ? 'Your fare gave up and got out' : 'Too late: the delivery was cancelled'); }
  const r2 = o.run, sp = Math.hypot(P.vx, P.vz); let act = null;
  if (!jbBusy() && jbGround() && sp < 4) {
    if (r2) { if (Math.hypot(P.x - r2.to[0], P.z - r2.to[1]) < 12) act = { k: 'drop', t: r2.j === 'taxi' ? 'Drop off your fare' : 'Deliver the ' + jbVar(r2.j, r2.vr).n.toLowerCase() }; }
    else { let best = 10, f0 = null; for (const f of JB.fares) { const d = Math.hypot(f.x - P.x, f.z - P.z); if (d < best) { best = d; f0 = f; } }
      if (f0) { const v = jbVar('taxi', f0.vr); act = { k: 'fare', f: f0, t: v.nice && !jbNice() ? v.n + ' · needs a nicer car' : 'Pick up ' + v.n.toLowerCase(), off: v.nice && !jbNice() }; }
      else for (const dp of jbDepots()) { if (!(dp.x || dp.z) || Math.hypot(dp.rx - P.x, dp.rz - P.z) > 14) continue; const v = jbVar('delivery', dp.vr), r = jbRankOf('delivery'); if (dp.bunk && r < 6) continue;
        act = { k: 'load', dp, t: r < v.r ? v.n + ' · rank ' + v.r : 'Load ' + v.n.toLowerCase() + ' · ' + dp.n, off: r < v.r }; break; } }
  }
  JB.act = act; const bp = $('jbP'); bp.hidden = !act; if (act) { const t = act.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (bp.textContent !== t) bp.textContent = t; bp.classList.toggle('off', !!act.off); }
  const hud = $('jbHud'); hud.hidden = !r2 || mapOpen; if (r2) { const v = jbVar(r2.j, r2.vr), d = Math.hypot(P.x - r2.to[0], P.z - r2.to[1]), left = Math.max(0, r2.par - r2.t);
    const txt = v.n + ' · ' + (d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m') + ' · ' + (left > 0 ? Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') : 'late') + (v.frag ? ' · value ' + Math.round((r2.fv == null ? 1 : r2.fv) * 100) + '%' : ' · tip ' + Math.round(100 * Math.max(0, 1 - (v.vip ? 0.5 : 0.25) * (r2.hits | 0))) + '%');
    if (hud.textContent !== txt) hud.textContent = txt; }
  jbPadFrame(); jbVisFrame(dt);
}
function jbPadFrame() {
  const gp = GP.pad; if (!gp) { JB.gpPrev = []; return; } const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
  if (B(12) && !JB.gpPrev[12] && JB.act && !jbBusy()) { jbDo(); setTimeout(() => { if (auto) setAuto(false); }, 0); }   /* D-pad up is interact; in a car it also flips auto-drive, so undo that (as the boats do) */
  JB.gpPrev = gp.buttons.map((q, i) => B(i));
}
function jbVisFrame() {
  const r = jbLoad().run, j = r && r.j === 'taxi' ? 1 : r ? 2 : 0, key = r ? r.id : '';
  if (!JB.vis || JB.vis.key !== key) { if (JB.vis) jbFreeVis(JB.vis.g); JB.vis = r ? { key, g: jbCarVis(j, JBVARS[r.j].findIndex(v => v.id === r.vr), r.seed, true) } : null; }
  if (JB.vis) jbFollow(JB.vis.g, playerModel, !CAR.foot && !RIDE);
  const seen = new Set();
  for (const rr of NET.rem.values()) { if (!rr.init || !rr.mesh || !rr.pres) continue; const q = jbOk(rr.pres.jb); if (!q) continue; seen.add(rr.id); const k = q.join(',');
    let e = JB.rem.get(rr.id); if (!e || e.k !== k) { if (e) jbFreeVis(e.g); e = { k, g: jbCarVis(q[0], q[1], q[2]) }; JB.rem.set(rr.id, e); }
    jbFollow(e.g, rr.mesh, rr.mesh.visible && rr.car && !rr.car.foot); }
  for (const [id, e] of JB.rem) if (!seen.has(id)) { jbFreeVis(e.g); JB.rem.delete(id); }
}
function jbOut() { const r = jbLoad().run; if (!r) return null; const vi = JBVARS[r.j].findIndex(v => v.id === r.vr); return [r.j === 'taxi' ? 1 : 2, Math.max(0, vi), (r.seed | 0) % 1000]; }
function jbOk(v) { return Array.isArray(v) && v.length === 3 && v.every(Number.isInteger) && (v[0] === 1 || v[0] === 2) && v[1] >= 0 && v[1] < JBVARS[v[0] === 1 ? 'taxi' : 'delivery'].length && v[2] >= 0 && v[2] < 1000 ? v : null; }
{ const _ns = netSend; let rr = null, px = null; netSend = function () { const r = NET.room; if (!r) return _ns(); try { if (rr !== r) { rr = r; px = Object.create(r, { presence: { value: o => { const v = jbOut(); if (v) o.jb = v; return r.presence(o); } } }); } NET.room = px; } catch (e) { return _ns(); } try { return _ns(); } finally { if (NET.room === px) NET.room = r; } }; }   /* V123: presence carries jb (proxy built once per room, like vt and ms) */
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { jbFrame(dt); } catch (e) { JB.errs++; if (JB.errs < 4) console.error('jobs', e); } }; }
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (MAPW || !(inMall(P.x) || inBank(P.x, P.z) || inSpace(P.x) || onMoon(P.x) || inBunk(P.x, P.z))) jbMap(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
function jbMap(g, k, labels) {
  const dot = (x, z, rad, col, sq) => { g.beginPath(); if (sq) g.rect(mpx(x) - rad / k, mpy(z) - rad / k, 2 * rad / k, 2 * rad / k); else g.arc(mpx(x), mpy(z), rad / k, 0, TAU); g.fillStyle = col; g.fill(); g.lineWidth = 1.5 / k; g.strokeStyle = '#0e161e'; g.stroke(); };
  const run = jbLoad().run;
  if (!run) { for (const f of JB.fares) dot(f.x, f.z, 4.5, f.vr === 'vip' || f.vr === 'limo' ? '#e2b33c' : '#ffd23a');
    const r = jbRankOf('delivery'); for (const d of jbDepots()) if ((d.x || d.z) && (!d.bunk || r >= 6)) dot(d.x, d.z, 4.5, d.col, true); }
  else { let x = run.to[0], z = run.to[1];
    if (!labels) { const R = 26 * MS / k, dx = x - P.x, dz = z - P.z, l = Math.hypot(dx, dz); if (l > R) { x = P.x + dx / l * R; z = P.z + dz / l * R; } }   /* minimap: pinned to the edge, pointing the way */
    g.beginPath(); g.arc(mpx(x), mpy(z), 7 / k, 0, TAU); g.fillStyle = '#5cff8a'; g.fill(); g.lineWidth = 2.5 / k; g.strokeStyle = '#0e161e'; g.stroke();
    if (labels) { g.font = (13 / k) + 'px sans-serif'; g.fillStyle = '#eaffef'; g.fillText(run.j === 'taxi' ? 'Drop-off' : 'Delivery', mpx(x) + 9 / k, mpy(z) + 4 / k); } }
}
/* ── the Jobs panel (from the menu) ── */
function jbPanel(on) {
  JB.pan = !!on; const el = $('jbPan'); el.hidden = !on; if (!on) return; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false;
  const o = jbLoad(), L = $('jbL'); L.innerHTML = '';
  for (const [j, name] of JBJOBS) { const li = document.createElement('li'), vs = JBVARS[j], xp = o.rep[j] || 0, r = jbRank(xp);
    const h = document.createElement('div'); h.className = 'jbN'; h.textContent = name + (vs ? ' · rank ' + r + ' · ×' + jbMult(r).toFixed(2) : ''); li.appendChild(h);
    const s = document.createElement('div'); s.className = 'jbS';
    if (!vs) { s.textContent = 'Coming soon'; li.className = 'soon'; }
    else { const nx = r < 10 ? JBREPT[r] : null; s.textContent = (nx ? xp + ' / ' + nx + ' rep to rank ' + (r + 1) : xp + ' rep · top rank') + ' · ' + vs.map(v => (r >= v.r ? '✓ ' : '🔒 ' + v.r + ' ') + v.n).join(', ');
      const bar = document.createElement('u'), fill = document.createElement('s'); fill.style.width = (nx ? Math.round(100 * (xp - JBREPT[r - 1]) / (nx - JBREPT[r - 1])) : 100) + '%'; bar.appendChild(fill); li.appendChild(bar); }
    li.appendChild(s); L.appendChild(li); }
  const r = o.run; $('jbCur').textContent = r ? 'On the job: ' + jbVar(r.j, r.vr).n + ' · ' + (r.d / 1000).toFixed(1) + ' km' : 'Taxi fares wait at the curb downtown (yellow on the map). Deliveries load at the depots (squares). Rain brings surge pricing.';
  $('jbCx').hidden = !r;
}
{ const css = document.createElement('style'); css.id = 'jbCss';
  css.textContent = '#jbP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#0e161e;background:#ffd23a;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}#jbP.off{background:#8a9098}#jbP[hidden]{display:none}html.menuOn #jbP{display:none!important}'
    + '#jbHud{position:fixed;right:max(16px,env(safe-area-inset-right,0px));top:calc(100px + env(safe-area-inset-top,0px));font:600 14px var(--display);letter-spacing:.06em;text-transform:uppercase;color:#eaffef;background:rgba(14,22,30,.85);border:1px solid #5cff8a;border-radius:6px;padding:4px 12px;white-space:nowrap;max-width:calc(100vw - 32px);overflow:hidden;text-overflow:ellipsis;pointer-events:none;z-index:9;box-sizing:border-box}.is-touch #jbHud{top:calc(56px + env(safe-area-inset-top,0px))}#jbHud[hidden]{display:none}'
    + '#jbPan{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.95);border:1px solid #ffd23a;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif)}#jbPan[hidden]{display:none}'
    + '#jbPan .jbT{font:700 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#ffd23a;text-align:center}#jbL{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}#jbL li{background:rgba(255,255,255,.05);border-radius:6px;padding:6px 8px}#jbL li.soon{opacity:.5}'
    + '.jbN{font:700 15px var(--display);letter-spacing:.05em;text-transform:uppercase}.jbS{font-size:12px;opacity:.8;line-height:1.35}#jbL u{display:block;height:5px;background:#2b3440;border-radius:3px;margin:3px 0}#jbL u s{display:block;height:100%;background:#ffd23a;border-radius:3px}'
    + '#jbCur{font-size:12px;opacity:.8;text-align:center;line-height:1.35}.jbRow{display:flex;gap:10px;justify-content:center}.jbB{font:700 15px var(--display);letter-spacing:.08em;text-transform:uppercase;background:#ffd23a;color:#0e161e;border:0;border-radius:8px;padding:8px 18px;min-height:44px;min-width:96px;cursor:pointer}.jbB.sec{background:#3a4450;color:#e9e6dc}.jbB[hidden]{display:none}'
    + '@media (max-height:520px){#jbPan{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);padding:8px;gap:5px}#jbL{display:grid;grid-template-columns:1fr 1fr;gap:4px}#jbL li{padding:4px 6px}.jbS{font-size:11px}#jbHud{font-size:12px}}'
    + '@media (orientation:portrait){.is-touch #jbP{bottom:auto;top:30%;font-size:15px}.is-touch #jbHud{max-width:calc(100vw - 150px)}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<button id="jbP" type="button" data-touch-ctl hidden>Job</button>'); add('<div id="jbHud" hidden></div>');
  add('<div id="jbPan" data-dock role="dialog" aria-label="Jobs" hidden><div class="jbT">Jobs</div><ul id="jbL"></ul><div id="jbCur"></div><div class="jbRow"><button id="jbCx" class="jbB sec" type="button">Quit job</button><button id="jbX" class="jbB" type="button">Close</button></div></div>');
  const on = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(); e.currentTarget.blur(); });
  on('jbP', () => { const a = JB.act; if (a && a.off) jbDo() || toast(a.t); else jbDo(); }); on('jbX', () => jbPanel(false)); on('jbCx', () => { jbFail('You quit the job. No pay'); jbPanel(true); });
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $('jbPan').addEventListener(ev, e => e.stopPropagation(), { passive: true });
  const b = document.createElement('button'); b.id = 'bJobs'; b.type = 'button'; b.textContent = 'Jobs'; $('tMenu').appendChild(b); b.addEventListener('click', e => { jbPanel(!JB.pan); e.currentTarget.blur(); });
}
addEventListener('keydown', e => {                          /* capture: F takes a job (instead of auto-drive) only while a job prompt is up; the Jobs panel has Esc/F */
  if (e.target && e.target.tagName === 'INPUT') return;
  if (JB.pan) { if (['Escape', 'KeyF', 'Backspace'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) jbPanel(false); } return; }
  if (e.code === 'KeyF' && !e.repeat && JB.act && !jbBusy() && !vkBusyKey()) { e.preventDefault(); e.stopImmediatePropagation(); if (JB.act.off) toast(JB.act.t); else jbDo(); }
}, true);
function vkBusyKey() { return VK.game || VK.cam >= 0 || VK.panel || ATK.game || MINE.game || ORB.on || (typeof MM !== 'undefined' && MM.on); }
/* a reload mid-job: resume it if it is fresh, else end it with no pay (the id stays unpaid, and an unpaid id never pays later) */
{ const o = jbLoad(); if (o.run) { const r = o.run, ok = r.id && JBVARS[r.j] && Number.isFinite(r.d) && Array.isArray(r.to) && Number.isFinite(r.t) && Date.now() - (r.t0 || 0) < 15 * 60000 && Date.now() >= (r.t0 || 0) && !o.paid.includes(r.id);
  if (!ok) { o.run = null; jbSave(); } else JB.resumed = r.id; } }
window.__jobs = { JB, JBVARS, JBREPT, JBPAY, JBDEP, jbLoad, jbSave, jbRank, jbMult, jbPay, jbPar, jbStart, jbFinish, jbFail, jbDo, jbBusy, jbGround, jbNice, jbCurb, jbAddFare, jbAcceptFare, jbLoadCargo, jbDepots, jbOnHit, jbOut, jbOk, jbPanel, jbWx, jbRankOf, hit: s => hit(s), autoOn: () => auto };
