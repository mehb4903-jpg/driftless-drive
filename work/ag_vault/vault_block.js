/* ───────────── home vaults (V115): your cash is kept in the safe at your home; break in, crack it, and the owner's own game pays ─────────────
   MONEY.v is what is in your safe (addCash saves dd-cash at once). The safe is in your most expensive home or, with none, in your own slot
   at the Starter Apartments (the corner of the park downtown). Another player can break in and crack it, only while you are online: the
   robber's game posts a claim (presence vt.k, keyed by a robbery id) and YOUR game decides. It pays only if it saw the robber stand at your
   safe long enough (each stay backs one claim; 5 s away forgets it) and you are not on the 10-minute cover after a robbery. Then it takes
   30%, sends 28% back through vt.p (credited once by the robber's game, by robbery id) and the other 2% is gone. Every claim is answered.
   SafeHaus Security in the mall (unit 23) sells: cameras (an alert with the name, and a live feed: K), an alarm (you hear it anywhere; the
   robber gets two stars), laser tripwires (alert, one more dial), a reinforced door (two dials at the door, one more at the safe), a
   ceiling turret and a guard dog (they hurt whoever is cracking the safe, sent by the owner's game through NET.dm; the dog also speeds the dial).
   Saved: dd-vault { id, d, cd, ans, got, pend, n }, written in the same call that changes it, and again on pagehide.
   Presence vt = { i: vault id, h: home id or 'apt', d: defenses, c: cover until, p: [[robber id, robbery id, paid, code]], k: [victim id, robbery id, 0|1] } */
const VKC = { CUT: 0.30, PAY: 0.28, COOL: 600000, AWAY: 5000, RV: 3.2, RR: 1.8, WAIT: 45000, KEEP: 600000, LOCK: 30000 };
const VKD = [
  { b: 1, cat: 'Cameras', name: 'Security cameras', price: 15000, blurb: 'Two cameras on your safe. You are told who is breaking in and can watch them live (K, or Cameras at your safe).' },
  { b: 2, cat: 'Alarms', name: 'Alarm system', price: 10000, blurb: 'A siren on your safe. You hear it wherever you are, and the robber has the police after them (two stars).' },
  { b: 4, cat: 'Lasers', name: 'Laser tripwires', price: 25000, blurb: 'Red beams across the room in front of the safe. Crossing them warns you, and the robber has one more dial to crack.' },
  { b: 8, cat: 'Doors', name: 'Reinforced door', price: 40000, blurb: 'A steel door and a plated safe: two dials to get through the door and one more on the safe, so a robber must stay longer.' },
  { b: 16, cat: 'Turrets', name: 'Ceiling turret', price: 120000, blurb: 'Shoots whoever is cracking your safe, about two health a second. It leaves your guests alone.' },
  { b: 32, cat: 'Guard dogs', name: 'Guard dog', price: 60000, blurb: 'Bites whoever is cracking your safe and rattles them: the dial spins faster.' }];
const vkStr = (v, n) => typeof v === 'string' && v.length > 0 && v.length <= n && /^[a-z0-9.]+$/.test(v);
const VK = (() => {
  const o = store('dd-vault', {}), A = v => Array.isArray(v) ? v : [];
  const id = vkStr(o.id, 16) && o.id.length >= 6 && !o.id.includes('.') ? o.id : Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  return { id, d: Number.isInteger(o.d) ? o.d & 63 : 0, cd: num(o.cd) ? o.cd : 0, n: Number.isInteger(o.n) && o.n >= 0 ? o.n : 0,
    ans: A(o.ans).filter(a => Array.isArray(a) && a.length === 5 && vkStr(a[0], 16) && vkStr(a[1], 40) && Number.isInteger(a[2]) && Number.isInteger(a[3]) && num(a[4])).slice(-40),
    got: A(o.got).filter(q => vkStr(q, 40)).slice(-60), pend: Array.isArray(o.pend) && o.pend.length === 4 && vkStr(o.pend[0], 16) && vkStr(o.pend[1], 40) && num(o.pend[2]) ? o.pend : null,
    game: null, act: null, panel: false, cam: -1, claim: null, myAt: '', myIn: 0, out: null, prev: [], stay: new Map(), seen: new Map(), hit: new Map(), open: new Map(), lock: new Map(),
    alertT: 0, alertWho: '', spots: new Map(), errs: 0, hudT: 0 };
})();
function vkSave() { keep('dd-vault', { id: VK.id, d: VK.d, cd: VK.cd, n: VK.n, ans: VK.ans, got: VK.got, pend: VK.pend }); }
vkSave();
function vkFlush() { vkSave(); try { localStorage.setItem('dd-cash', String(MONEY.v)); } catch (e) { /* storage unavailable */ } }
addEventListener('pagehide', vkFlush); document.addEventListener('visibilitychange', () => { if (document.hidden) vkFlush(); });
const vkNeed = d => 1000 * (3 + 2.5 * (2 + (d & 8 ? 1 : 0) + (d & 4 ? 1 : 0)));          // the shortest stay at the safe the owner's game accepts
function vkHome() { let best = null; for (const h of HOUSES) if (HOME.own.has(h.id) && (!best || h.def.price > best.def.price)) best = h; return best; }
const vkHomeId = () => { const h = vkHome(); return h ? h.id : 'apt'; };
function vkSlot(id) { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h % 6; }
/* the Starter Apartments: a one-storey block in the north-west corner of the park, six wall safes in its hall (one slot per player) */
const VKAPT = (() => { const c = blkC(CITY_RES.park), x0 = c[0] - 48, x1 = c[0] - 26, z0 = c[1] - 49, z1 = c[1] - 38, y = CITY.y + 0.18;
  return { x0, x1, z0, z1, y, dx: (x0 + x1) / 2, top: y + 3.6, sz: z1 - 0.7, sx: [0, 1, 2, 3, 4, 5].map(k => x0 + 2.5 + k * 3.6) }; })();
const vkSpotC = new Map();
function vkSpot(hid, vid) {
  if (hid === 'apt') { const k = vkSlot(vid || ''), key = 'apt' + k; let s = vkSpotC.get(key); if (!s) vkSpotC.set(key, s = { key, x: VKAPT.sx[k], z: VKAPT.sz, y: VKAPT.y, f: -1, h: null, name: 'Starter Apartments' }); return s; }
  let s = vkSpotC.get(hid); if (s) return s; const h = HOUSES.find(q => q.id === hid); if (!h) return null;
  s = { key: hid, x: h.in.x1 - 0.65, z: h.in.z0 + 0.6, y: h.in.y, f: 1, h, name: h.def.name }; vkSpotC.set(hid, s); return s;
}
const vkMySpot = () => vkSpot(vkHomeId(), VK.id);
function vtOk(s) {                                       // another player's vault presence, strictly checked
  if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
  if (!vkStr(s.i, 16) || s.i.length < 6 || s.i.includes('.') || !(s.h === 'apt' || HOUSES.some(h => h.id === s.h)) || !Number.isInteger(s.d) || s.d < 0 || s.d > 63 || !num(s.c)) return null;
  const p = Array.isArray(s.p) ? s.p.slice(0, 6).filter(q => Array.isArray(q) && q.length === 4 && vkStr(q[0], 16) && vkStr(q[1], 40) && Number.isInteger(q[2]) && q[2] >= 0 && q[2] <= 1e12 && Number.isInteger(q[3]) && q[3] >= 0 && q[3] <= 9) : [];
  const k = Array.isArray(s.k) && s.k.length === 3 && vkStr(s.k[0], 16) && vkStr(s.k[1], 40) && (s.k[2] === 0 || s.k[2] === 1) ? s.k : null;
  return { i: s.i, h: s.h, d: s.d, c: s.c, p, k };
}
function vkPeers() { const out = []; for (const r of NET.rem.values()) { if (!r.init || !r.pres) continue; if (r.vkP !== r.pres) { r.vkP = r.pres; r.vt = vtOk(r.pres.vt); } if (r.vt && r.vt.i !== VK.id) out.push(r); } return out; }
function vtOut() { return VK.out; }
function vkOut(now) {
  const p = VK.ans.filter(a => now - a[4] < VKC.KEEP).slice(-4).map(a => [a[0], a[1], a[2], a[3]]), g = VK.game, c = VK.claim;
  const k = c ? [c.v, c.rid, c.t ? 1 : 0] : g && g.kind === 'safe' ? [g.tg.vt.i, g.rid, 0] : 0;
  return { i: VK.id, h: vkHomeId(), d: VK.d, c: VK.cd > now ? Math.round(VK.cd) : 0, p: p.length ? p : 0, k };
}
VK.out = vkOut(Date.now());

/* the safes (one in every home and six at the apartments) and the apartment block */
{ const b = new GB(), gl = new GB(), body = C('#3a3f46'), face = C('#4c535c'), gold = C('#c9a23a'), dk = C('#16181b');
  const safe = (x, y, z, f) => { b.box(x - 0.45, x + 0.45, y, y + 1.1, z - 0.4, z + 0.4, body); b.box(x - 0.38, x + 0.38, y + 0.08, y + 1.02, z + f * 0.4 - 0.02, z + f * 0.4 + 0.02, face);
    b.box(x - 0.09, x + 0.09, y + 0.62, y + 0.8, z + f * 0.42 - 0.02, z + f * 0.42 + 0.02, gold); b.box(x + 0.16, x + 0.3, y + 0.5, y + 0.54, z + f * 0.43 - 0.02, z + f * 0.43 + 0.02, gold); b.box(x - 0.45, x + 0.45, y, y + 0.06, z - 0.4, z + 0.4, dk); SOLIDS.push([x, z, 0.45, y + 1.1]); };
  for (const h of HOUSES) { const s = vkSpot(h.id); if (s) safe(s.x, s.y, s.z, s.f); }
  const A = VKAPT, y = A.y, top = A.top, wall = C('#d9cdb4'), trim = C('#5a4a3a'), W = (x0, x1, z0, z1) => { b.box(x0, x1, y, top, z0, z1, wall); BOXES.push([x0, x1, z0, z1, top]); };
  b.box(A.x0 - 0.3, A.x1 + 0.3, y - 0.3, y + 0.05, A.z0 - 0.3, A.z1 + 0.3, C('#8d8a84')); flatQ(b, A.x0 + 0.25, A.x1 - 0.25, A.z0 + 0.25, A.z1 - 0.25, y + 0.07, C('#a8794a'));
  W(A.x0, A.dx - 1.4, A.z0, A.z0 + 0.25); W(A.dx + 1.4, A.x1, A.z0, A.z0 + 0.25); b.box(A.dx - 1.4, A.dx + 1.4, y + 2.6, top, A.z0, A.z0 + 0.25, wall);
  W(A.x0, A.x0 + 0.25, A.z0, A.z1); W(A.x1 - 0.25, A.x1, A.z0, A.z1); W(A.x0, A.x1, A.z1 - 0.25, A.z1);
  for (const xx of [A.x0 + 4, A.x1 - 4]) gl.box(xx - 1.2, xx + 1.2, y + 1, y + 2.2, A.z0 - 0.03, A.z0 + 0.01, C('#3f5a74'));
  b.box(A.x0 - 0.3, A.x1 + 0.3, top, top + 0.35, A.z0 - 0.3, A.z1 + 0.3, trim); b.box(A.x0 + 0.25, A.x1 - 0.25, top - 0.1, top, A.z0 + 0.25, A.z1 - 0.25, C('#efece4'));
  for (let i = 0; i < 4; i++) gl.box(A.x0 + 3 + i * 5.3 - 0.6, A.x0 + 3 + i * 5.3 + 0.6, top - 0.15, top - 0.1, (A.z0 + A.z1) / 2 - 0.6, (A.z0 + A.z1) / 2 + 0.6, C('#fff6dc'));
  for (let k = 0; k < 6; k++) { safe(A.sx[k], y + 0.07, A.sz, -1); gl.box(A.sx[k] - 0.5, A.sx[k] + 0.5, y + 2.05, y + 2.3, A.z1 - 0.27, A.z1 - 0.25, C(['#c8463a', '#3d6fb8', '#c9a23a', '#4f9a6a', '#5b4a8a', '#d9783a'][k])); }
  flatQ(b, A.dx - 1, A.dx + 1, A.z0 - 3, A.z0, y + 0.06, C('#b7b4aa'));
  const m = new T.Mesh(b.geo(), propMat); m.castShadow = true; m.receiveShadow = true; scene.add(m); scene.add(new T.Mesh(gl.geo(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
  const sg = mallSign('STARTER APARTMENTS', 6, 0.8, '#2b3440', '#fff6e0'); sg.position.set(A.dx, y + 3.05, A.z0 - 0.05); sg.rotation.y = Math.PI; scene.add(sg);
  const sg2 = mallSign('TENANT SAFES', 3.6, 0.5, '#2b3440', '#e9c86a'); sg2.position.set(A.dx, y + 2.7, A.z1 - 0.28); sg2.rotation.y = Math.PI; scene.add(sg2);
}
/* SafeHaus Security's showroom (mall unit 23): cameras on the back wall, a turret on a plinth, laser posts, a steel door */
{ const U = MALLP.units[22], y = MALLI.y, sd = U.sd, xa = U.hx + sd * 8, zm = U.zm, D = d => xa + sd * d, b = new GB(), gl = new GB(), dk = C('#22262b'), st = C('#8a9098'), red = C('#ff2b2b');
  const bx = (d0, d1, y0, y1, za, zb, c, g) => (g || b).box(Math.min(D(d0), D(d1)), Math.max(D(d0), D(d1)), y + y0, y + y1, za, zb, c);
  for (let i = 0; i < 5; i++) { const zc = zm - 6 + i * 3; bx(17.2, 17.55, 2.4, 2.65, zc - 0.25, zc + 0.25, C('#e9e6dc')); bx(17.3, 17.55, 2.65, 2.9, zc - 0.05, zc + 0.05, dk); bx(17.15, 17.2, 2.48, 2.56, zc - 0.05, zc + 0.05, red, gl); }
  bx(4, 5.6, 0, 0.9, zm - 6.8, zm - 5.2, dk); bx(4.5, 5.1, 0.9, 1.5, zm - 6.3, zm - 5.7, st); bx(3.4, 4.6, 1.12, 1.26, zm - 6.07, zm - 5.93, dk);   // a turret
  BOXES.push([Math.min(D(4), D(5.6)), Math.max(D(4), D(5.6)), zm - 6.8, zm - 5.2, y + 1.5]);
  for (const zc of [zm + 4, zm + 7.5]) bx(3.5, 3.7, 0, 1.7, zc - 0.1, zc + 0.1, dk); for (const yy of [0.4, 0.9, 1.4]) bx(3.58, 3.62, yy, yy + 0.03, zm + 4, zm + 7.5, red, gl);   // laser posts
  bx(6.5, 6.8, 0, 2.4, zm + 4, zm + 5.6, C('#6b7078')); bx(6.45, 6.5, 1.1, 1.3, zm + 5.2, zm + 5.4, C('#c9a23a'));   // a steel door
  const m = new T.Mesh(b.geo(), propMat); m.receiveShadow = false; scene.add(m); scene.add(new T.Mesh(gl.geo(), new T.MeshBasicMaterial({ vertexColors: true })));
}
/* the defenses you see at a safe: built from what its online owners have (and yours), turret and dog move when someone is cracking it */
const vkRedMat = new T.MeshBasicMaterial({ color: 0xff2020, transparent: true, opacity: 0.7, depthWrite: false });
function vkDefBuild(s, bits) {
  const g = new T.Group(), b = new GB(), y = s.y, f = s.f, x = s.x, z = s.z, dk = C('#1d2026'), st = C('#8a9098'), wh = C('#e9e6dc'), out = { g, bits, tur: null, dog: null, las: [] };
  const top = s.h ? s.h.in.y + (s.h.def.style === 'villa' || s.h.def.style === 'modern' ? 3.6 : 3.2) : VKAPT.top - 0.2;
  const x0 = s.h ? s.h.in.x0 : VKAPT.x0 + 0.3, x1 = s.h ? s.h.in.x1 : VKAPT.x1 - 0.3, zf = s.h ? s.h.in.z1 : VKAPT.z0 + 0.3;
  if (bits & 1) { b.box(x0 + 0.05, x0 + 0.4, top - 0.35, top - 0.15, zf - 0.4, zf - 0.05, wh); b.box(x - 0.15, x + 0.15, top - 0.3, top - 0.1, z + f * 0.6, z + f * 0.9, wh); }
  if (bits & 2) b.box(x - 0.2, x + 0.2, y + 1.6, y + 1.9, z - f * 0.42 - 0.05, z - f * 0.42 + 0.05, C('#c0392b'));
  if (bits & 8) { b.box(x - 0.47, x + 0.47, y + 0.05, y + 1.07, z + f * 0.43 - 0.025, z + f * 0.43 + 0.025, st); b.box(x - 0.09, x + 0.09, y + 0.62, y + 0.8, z + f * 0.46 - 0.02, z + f * 0.46 + 0.02, C('#c9a23a')); }
  if (bits & 4) { const lz = z + f * 2.1, la = Math.max(x0 + 0.1, x - 2.4), lb = Math.min(x1 - 0.1, x + 2.4); for (const px of [la, lb]) b.box(px - 0.05, px + 0.05, y, y + 1.7, lz - 0.05, lz + 0.05, dk);
    for (const yy of [0.35, 0.9, 1.45]) { const m = new T.Mesh(new T.BoxGeometry(lb - la, 0.025, 0.025), vkRedMat); m.position.set((la + lb) / 2, y + yy, lz); g.add(m); out.las.push(m); } }
  if (bits & 16) { const tx = x - 1.3, tz = z + f * 0.9; b.box(tx - 0.08, tx + 0.08, top - 0.4, top, tz - 0.08, tz + 0.08, dk); const tur = new T.Group(); tur.position.set(tx, top - 0.5, tz);
    const hd = new T.Mesh(new T.BoxGeometry(0.36, 0.26, 0.36), new T.MeshLambertMaterial({ color: 0x2b3038 })), br = new T.Mesh(new T.BoxGeometry(0.07, 0.07, 0.6), new T.MeshLambertMaterial({ color: 0x111214 }));
    br.position.z = -0.4; tur.add(hd, br); const fl = new T.Mesh(new T.SphereGeometry(0.09, 6, 4), new T.MeshBasicMaterial({ color: 0xffd76a })); fl.position.z = -0.75; fl.visible = false; tur.add(fl); tur.userData.fl = fl; g.add(tur); out.tur = tur; }
  if (bits & 32) { const dog = new T.Group(), fur = new T.MeshLambertMaterial({ color: 0x6b4a2f }), dkm = new T.MeshLambertMaterial({ color: 0x2b2018 }), bx = (w, h, d, px, py, pz, m) => { const q = new T.Mesh(new T.BoxGeometry(w, h, d), m); q.position.set(px, py, pz); dog.add(q); return q; };
    bx(0.28, 0.28, 0.75, 0, 0.5, 0, fur); const hd = bx(0.24, 0.24, 0.3, 0, 0.72, -0.45, fur); bx(0.12, 0.1, 0.16, 0, 0.66, -0.66, dkm); bx(0.06, 0.12, 0.05, -0.08, 0.88, -0.4, dkm); bx(0.06, 0.12, 0.05, 0.08, 0.88, -0.4, dkm);
    for (const [lx, lz] of [[-0.1, -0.28], [0.1, -0.28], [-0.1, 0.28], [0.1, 0.28]]) bx(0.08, 0.38, 0.08, lx, 0.19, lz, fur); bx(0.05, 0.05, 0.3, 0, 0.62, 0.45, fur).rotation.x = -0.6;
    dog.position.set(x - 1.45, y, z + f * 0.45); dog.userData.hd = hd; g.add(dog); out.dog = dog; SOLIDS.push(out.dsol = [x - 1.45, z + f * 0.45, 0.3, y + 0.8]); }   /* beside the safe, clear of where you stand to crack it */
  g.add(new T.Mesh(b.geo(), propMat)); scene.add(g); return out;
}
function vkDefDrop(e) { scene.remove(e.g); e.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); if (e.dsol) { const i = SOLIDS.indexOf(e.dsol); if (i >= 0) SOLIDS.splice(i, 1); } }
function vkSpotsFrame(peers, now, dt) {
  const want = new Map(), mine = vkMySpot(); if (mine && VK.d) want.set(mine.key, { s: mine, bits: VK.d, hot: null });
  for (const r of peers) { const s = vkSpot(r.vt.h, r.vt.i); if (!s || !r.vt.d) continue; const w = want.get(s.key); if (w) w.bits |= r.vt.d; else want.set(s.key, { s, bits: r.vt.d, hot: null }); }
  for (const r of peers) if (r.vt.k) { const v = r.vt.k[0], o = v === VK.id ? { h: vkHomeId(), i: VK.id } : peers.map(q => q.vt).find(q => q.i === v); if (!o) continue; const s = vkSpot(o.h, o.i), w = s && want.get(s.key); if (w) w.hot = r.pos; }
  const g = VK.game, c = VK.claim; if ((g && g.kind === 'safe') || c) { const s = (g && g.kind === 'safe' ? g.tg : c).spot, w = s && want.get(s.key); if (w) w.hot = { x: P.x, y: P.y, z: P.z }; }
  for (const [k, e] of VK.spots) { const w = want.get(k); if (!w || w.bits !== e.bits) { vkDefDrop(e); VK.spots.delete(k); } }
  for (const [k, w] of want) { let e = VK.spots.get(k); if (!e) VK.spots.set(k, e = vkDefBuild(w.s, w.bits));
    const t = now / 1000, hot = w.hot;
    for (const m of e.las) m.material.opacity = 0.45 + 0.25 * Math.sin(t * 9);
    if (e.tur) { const tu = e.tur; if (hot) { tu.rotation.y = Math.atan2(-(hot.x - tu.position.x), -(hot.z - tu.position.z)); tu.userData.fl.visible = (now % 1600) < 90; } else { tu.rotation.y += dt * 0.6; tu.userData.fl.visible = false; } }
    if (e.dog) { const dg = e.dog; if (hot) { dg.rotation.y = Math.atan2(-(hot.x - dg.position.x), -(hot.z - dg.position.z)); dg.userData.hd.position.y = 0.72 + Math.abs(Math.sin(t * 14)) * 0.06; } else dg.userData.hd.position.y = 0.72; } }
}

/* the owner's side: watch who stands at your safe, answer every claim, alert, and let the turret and the dog bite */
function vkDwell(st, now) { if (!st || st.in == null) return 0; return (st.out != null ? st.out : now) - st.in; }
function vkVictim(peers, now) {
  const s = vkMySpot(); if (!s) return;
  for (const r of peers) {
    const p = r.pres.p, vid = r.vt.i; let st = VK.stay.get(vid); if (!st) VK.stay.set(vid, st = { in: null, out: null });
    const inside = vec(p, 3) && Math.hypot(p[0] - s.x, p[2] - s.z) < VKC.RV && Math.abs(p[1] - s.y) < 2.5 && r.pres.w !== 1;
    if (inside) { if (st.in == null || st.out != null && now - st.out > VKC.AWAY) st.in = now; st.out = null; }
    else if (st.in != null) { if (st.out == null) st.out = now; else if (now - st.out > VKC.AWAY) st.in = st.out = null; }
    st.inside = inside;
    const k = r.vt.k; if (!k || k[0] !== VK.id || k[1].indexOf(vid + '.') !== 0) continue; const rid = k[1];
    if (!VK.seen.has(rid)) { VK.seen.set(rid, now); vkAlert(r, s, now); if (VK.seen.size > 80) VK.seen.delete(VK.seen.keys().next().value); }
    const done = VK.ans.some(a => a[1] === rid);
    if (!done && (VK.d & 48) && inside && r.car && r.car.foot && r.pres.w !== 1) {          // the turret and the dog: damage goes out through NET.dm, the robber's game applies it
      let h = VK.hit.get(r.id); if (!h) VK.hit.set(r.id, h = { t: now, d: now });
      if ((VK.d & 16) && now - h.t >= 1600) { h.t = now; NET.dm.set(r.id, (NET.dm.get(r.id) || 0) + 3); personSound(s.x, s.z, 0.25, 900); }
      if ((VK.d & 32) && now - h.d >= 2500) { h.d = now; NET.dm.set(r.id, (NET.dm.get(r.id) || 0) + 5); personSound(s.x, s.z, 0.2, 260); }
    } else VK.hit.delete(r.id);
    if (k[2] === 1 && !done) vkAnswer(r, rid, st, now);
  }
}
function vkAnswer(r, rid, st, now) {                     // one synchronous call: the ledger first, then the money
  const dwell = vkDwell(st, now), need = vkNeed(VK.d), nm = r.name || 'Someone'; let code = 0, debit = 0, pay = 0;
  if (VK.cd > now) code = 1; else if (dwell < need) code = 2; else if (MONEY.v <= 0) code = 3;
  else { const v = MONEY.v; debit = Math.round(v * VKC.CUT); pay = Math.min(debit, Math.round(v * VKC.PAY)); VK.cd = now + VKC.COOL; }
  VK.ans.push([r.vt.i, rid, pay, code, now]); if (VK.ans.length > 40) VK.ans.splice(0, VK.ans.length - 40);
  st.in = st.inside ? now : null; st.out = null;                                                    // each stay at the safe backs one claim
  vkSave(); if (debit > 0) addCash(-debit); VK.out = vkOut(now);
  if (code === 0) { toast(nm + ' robbed your safe: -' + $$(debit)); alarmSound(); }
  else if (VK.d & 7) toast(nm + ' failed to open your safe');
}
function vkAlert(r, s, now) {
  if (!(VK.d & 7)) return; VK.alertT = now + 30000; VK.alertWho = r.name || 'Someone';
  toast((VK.d & 1 ? VK.alertWho : 'Someone') + ' is breaking into your safe at ' + s.name + (VK.d & 1 ? (touchMode ? '' : ' · K to watch') : ''));
  if (VK.d & 2) alarmSound(); else personSound(P.x, P.z, 0.3, 1800);
}

/* the robber's side: prompts at doors and safes, the crack, the claim, and collecting what the owner's game sends */
function vkTargets(peers, now) {                         // online owners whose safe or door you are at
  const safe = [], door = [];
  for (const r of peers) { const s = vkSpot(r.vt.h, r.vt.i); if (!s) continue;
    if (Math.hypot(P.x - s.x, P.z - s.z) < VKC.RR && Math.abs(P.y - s.y) < 2) safe.push({ r, vt: r.vt, spot: s });
    const h = s.h; if (!h || HOME.own.has(h.id)) continue;
    if (h.id === 'bunk') { if (!inBunk(P.x, P.z) && BUNK.mouth && Math.hypot(P.x - BUNK.mouth[0], P.z - BUNK.mouth[1]) < 5 && Math.abs(P.y - BUNK.y) < 5) door.push({ r, vt: r.vt, spot: s, h }); }
    else if (h.lobby) { if (Math.hypot(P.x - h.lobby[0], P.z - (h.lobby[1] + 1.2)) < 2.6 && Math.abs(P.y - h.ringY) < 3) door.push({ r, vt: r.vt, spot: s, h }); }
    else if (!VK.open.has(h.id) && h.door && Math.hypot(P.x - h.door[0], P.z - (h.door[1] + 0.9)) < 1.7 && Math.abs(P.y - h.in.y) < 2) door.push({ r, vt: r.vt, spot: s, h }); }
  const ok = t => !(t.vt.c > now) && !((VK.lock.get(t.vt.i) || 0) > now);
  return { safe: safe.find(ok) || safe[0] || null, door: door.find(ok) || door[0] || null };
}
function vkRobber(peers, now) {
  for (const r of peers) for (const q of r.vt.p) {                                                   // what owners' games sent us: credited once per robbery id
    if (q[0] !== VK.id || q[1].indexOf(VK.id + '.') !== 0 || VK.got.includes(q[1])) continue;
    VK.got.push(q[1]); if (VK.got.length > 60) VK.got.splice(0, VK.got.length - 60); const mine = VK.claim && VK.claim.rid === q[1]; if (mine) VK.claim = null; if (VK.pend && VK.pend[1] === q[1]) VK.pend = null;
    vkSave(); const nm = r.name || 'their';
    if (q[3] === 0 && q[2] > 0) { addCash(q[2]); personSound(P.x, P.z, 0.6, 2600); toast('+' + $$(q[2]) + ' from ' + nm + '\'s safe'); wantedAtLeast(r.vt.d & 3 ? 2 : 1); }
    else toast(q[3] === 1 ? nm + '\'s safe is covered after a robbery' : q[3] === 2 ? 'The safe stayed shut: you were not at it long enough' : q[3] === 3 ? nm + '\'s safe is empty' : 'The safe stayed shut');
  }
  const c = VK.claim; if (!c) return;
  const r = peers.find(q => q.vt.i === c.v);
  if (!c.t) {                                                                                       // hold the claim until our own stay clearly covers the owner's minimum
    if (VK.myAt !== c.spot.key) { VK.claim = null; toast('You left the safe'); return; }
    if (now - VK.myIn >= vkNeed(c.d) + 1500) { c.t = now; VK.pend = [c.v, c.rid, now, c.name]; vkSave(); }
  } else if (now - c.t > VKC.WAIT) { VK.claim = null; VK.pend = null; vkSave(); toast((r ? r.name : c.name) + '\'s safe did not answer'); }
}
function vkRid() { VK.n++; vkSave(); return VK.id + '.' + VK.n.toString(36) + (Date.now() % 1296).toString(36); }
function vkStart(kind, tg) {
  const now = NET.now(); if (VK.game || VK.claim) return;
  if (tg.vt.c > now) { toast((tg.r.name || 'Their') + ' safe is covered after a robbery · ' + vkClock(tg.vt.c - now)); return; }
  const lk = VK.lock.get(tg.vt.i) || 0; if (lk > now) { toast('The lock is jammed · ' + Math.ceil((lk - now) / 1000) + ' s'); return; }
  const d = tg.vt.d, dials = kind === 'door' ? 1 + (d & 8 ? 1 : 0) : 2 + (d & 8 ? 1 : 0) + (d & 4 ? 1 : 0);
  VK.game = { kind, tg, dials, d: 0, hits: 0, ang: 0, sp: 1.6 * (d & 32 && kind === 'safe' ? 1.3 : 1), tgt: Math.PI * (0.6 + Math.random() * 0.8), miss: 0, pause: 0, rid: kind === 'safe' ? vkRid() : null, t: 0 };
  $('vkUI').hidden = false; $('vkTt').textContent = kind === 'door' ? 'Breaking in · ' + (tg.r.name || 'their') + '\'s ' + tg.spot.name : 'Cracking ' + (tg.r.name || 'their') + '\'s safe';
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false;
  if (kind === 'safe') { if (d & 4) { toast('You crossed a laser tripwire'); wantedAtLeast(1); } if (d & 2) { alarmSound(); wantedAtLeast(2); } if (d & 1) toast('You are on camera'); }
  else if (d & 2) alarmSound();
  vkDraw();
}
function vkPress() { const g = VK.game; if (!g || g.pause > 0) return; const diff = Math.abs(wrapPi(g.ang - g.tgt));
  if (diff < 0.55) { g.hits++; personSound(P.x, P.z, 0.3, 1400); g.tgt = g.ang + Math.PI * (0.6 + Math.random() * 0.8); g.sp *= -1.04;
    if (g.hits >= 3) { g.d++; g.hits = 0; g.pause = 0.7; g.sp = (g.d % 2 ? -1 : 1) * Math.abs(g.sp) * 1.06; if (g.d >= g.dials) { vkDone(true); return; } } }
  else { g.miss++; shake = Math.min(1, shake + 0.15); personSound(P.x, P.z, 0.3, 200); if (g.miss >= 4) { vkDone(false); return; } }
  vkDraw(); }
function vkCancel(msg) { if (!VK.game) return; VK.game = null; $('vkUI').hidden = true; if (msg) toast(msg); }
function vkDone(ok) {
  const g = VK.game, tg = g.tg, now = NET.now(); VK.game = null; $('vkUI').hidden = true;
  if (!ok) { VK.lock.set(tg.vt.i, now + VKC.LOCK); toast('Four misses: the lock jammed for 30 s'); if (tg.vt.d & 2) { alarmSound(); wantedAtLeast(2); } return; }
  if (g.kind === 'door') { vkBreakIn(tg.h); return; }
  VK.claim = { v: tg.vt.i, rid: g.rid, spot: tg.spot, d: tg.vt.d, name: tg.r.name || 'Their', t: 0 }; personSound(P.x, P.z, 0.5, 900); toast('Dial set. Hold still while it opens');
  VK.out = vkOut(now);
}
function vkBreakIn(h) {
  const now = NET.now(); personSound(P.x, P.z, 0.5, 300);
  if (h.id === 'bunk') { bunkGo(true); return; }
  if (h.lobby) { homeGo(h, true); return; }
  VK.open.set(h.id, now + 120000); const i = BOXES.indexOf(h.doorBox); if (i >= 0) BOXES.splice(i, 1); if (h.doorM) h.doorM.visible = false; toast('The door is open');
}
function vkDoors(now) {                                  // broken doors close again once you are out; non-owners leave the penthouse and the bunker the same way they came
  for (const [hid, t] of VK.open) { const h = HOUSES.find(q => q.id === hid); if (!h) { VK.open.delete(hid); continue; }
    if (HOME.own.has(hid)) { VK.open.delete(hid); continue; }
    const inside = P.x > h.in.x0 - 0.5 && P.x < h.in.x1 + 0.5 && P.z > h.in.z0 - 0.5 && P.z < h.in.z1 + 0.6 && Math.abs(P.y - h.in.y) < 3;
    if (now > t && !inside) { if (!BOXES.includes(h.doorBox)) BOXES.push(h.doorBox); if (h.doorM) h.doorM.visible = true; VK.open.delete(hid); } }
  if (!started || RIDE || HP.dead > 0 || !CAR.foot) return;
  const pent = HOUSES.find(q => q.id === 'pent'); if (pent && !HOME.own.has('pent') && pent.elev && Math.hypot(P.x - pent.elev[0], P.z - pent.elev[1]) < 1.1 && Math.abs(P.y - pent.in.y) < 2 && !homeBusy) homeGo(pent, false);
  if (BUNK.h && !HOME.own.has('bunk') && inBunk(P.x, P.z) && P.x < BUNKI.x - 42 && !bunkBusy) bunkGo(false);
}
const vkClock = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function vkPrompt(peers, now) {
  VK.act = null; const bp = $('vkP');
  if (started && CAR.foot && !RIDE && HP.dead <= 0 && !VK.game && !VK.panel && VK.cam < 0 && !SHOP.on && !HACK.on && !CAS.on && !SIT.on && !MINE.game && !ATK.game && !PLACE.on) {
    const t = vkTargets(peers, now), mine = vkMySpot(), key = touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')';
    const st = tg => tg.vt.c > now ? 'cool' : (VK.lock.get(tg.vt.i) || 0) > now ? 'lock' : null;
    if (VK.claim) VK.act = null;
    else if (t.safe) VK.act = { k: st(t.safe) || 'crack', tg: t.safe };
    else if (t.door) VK.act = { k: st(t.door) || 'door', tg: t.door };
    else if (mine && Math.hypot(P.x - mine.x, P.z - mine.z) < VKC.RR && Math.abs(P.y - mine.y) < 2) VK.act = { k: 'own' };
    if (!VK.act && VK.alertT > now && (VK.d & 1)) VK.act = { k: 'watch' };
    const a = VK.act;
    if (a) { const nm = a.tg ? (a.tg.r.name || 'Their') : '';
      bp.textContent = a.k === 'crack' ? 'Crack ' + nm + '\'s safe' + key : a.k === 'door' ? 'Break in · ' + nm + '\'s home' + key : a.k === 'own' ? 'Your safe · ' + $$(MONEY.v) + key
        : a.k === 'watch' ? 'Intruder · watch the cameras' + (touchMode ? '' : '  (K)') : a.k === 'cool' ? nm + '\'s safe · covered ' + vkClock(a.tg.vt.c - now) : 'Lock jammed · ' + Math.ceil(((VK.lock.get(a.tg.vt.i) || 0) - now) / 1000) + ' s';
      bp.classList.toggle('off', a.k === 'cool' || a.k === 'lock'); bp.classList.toggle('watch', a.k === 'watch'); }
  }
  bp.hidden = !VK.act; if (VK.act && VK.act.k !== 'watch') $('homeP').hidden = true;
}
function vkKey(tap) {                                    // F or D-pad up (through homeKey), or a tap on the prompt (tap = true)
  const a = VK.act; if (!a || (a.k === 'watch' && !tap)) return false;   /* the camera alert is K or a tap: F stays with shops, ATMs and the rest */
  if (a.k === 'crack') vkStart('safe', a.tg); else if (a.k === 'door') vkStart('door', a.tg); else if (a.k === 'own') vkPanel(true); else if (a.k === 'watch') vkFeed(0);
  else if (a.k === 'cool') toast((a.tg.r.name || 'Their') + '\'s safe is covered after a robbery · ' + vkClock(a.tg.vt.c - NET.now()));
  else toast('The lock is jammed'); return true;
}
function vkGameFrame(dt, now) {
  const mine = VK.game && VK.game.kind === 'safe' ? VK.game.tg.spot : VK.claim ? VK.claim.spot : null;
  if (mine && CAR.foot && Math.hypot(P.x - mine.x, P.z - mine.z) < VKC.RR + 0.4 && Math.abs(P.y - mine.y) < 2) { if (VK.myAt !== mine.key) { VK.myAt = mine.key; VK.myIn = now; } } else { VK.myAt = ''; VK.myIn = 0; }
  const g = VK.game; if (!g) return;
  const sp = g.kind === 'safe' ? g.tg.spot : null, gone = !NET.rem.has(g.tg.r.id);
  if (!CAR.foot || HP.dead > 0 || RIDE) { vkCancel('You stopped cracking'); return; }
  g.goneT = gone ? (g.goneT || 0) + dt : 0; if (g.goneT > 3) { vkCancel('The owner went offline'); return; }   /* a peer list that blinks for a frame is not someone leaving */
  if (sp && Math.hypot(P.x - sp.x, P.z - sp.z) > VKC.RR + 0.6) { vkCancel('You left the safe'); return; }
  if (g.pause > 0) g.pause -= dt; else g.ang += g.sp * dt; g.t += dt; vkDraw();
}
function vkDraw() {
  const g = VK.game; if (!g) return; const cv = $('vkCv'), x = cv.getContext('2d'), n = g.dials, w = 330 / n, r = Math.min(40, w / 2 - 8); x.clearRect(0, 0, 330, 120);
  for (let k = 0; k < n; k++) { const cx = w * (k + 0.5), cy = 58, act = k === g.d, done = k < g.d; x.lineWidth = 6; x.strokeStyle = done ? '#3fbf6a' : act ? '#4a5a68' : '#2b3440'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.stroke();
    if (act) { x.strokeStyle = '#3fbf6a'; x.beginPath(); x.arc(cx, cy, r, g.tgt - 0.45, g.tgt + 0.45); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(g.ang) * (r - 4), cy + Math.sin(g.ang) * (r - 4)); x.stroke(); }
    x.fillStyle = done ? '#3fbf6a' : '#e9e6dc'; x.font = '600 13px sans-serif'; x.textAlign = 'center'; x.fillText(done ? 'SET' : act ? g.hits + '/3' : '', cx, cy + 5); }
  $('vkInfo').textContent = 'Dial ' + Math.min(g.d + 1, n) + ' of ' + n + ' · misses ' + g.miss + '/4' + (g.kind === 'safe' && g.tg.vt.d & 32 ? ' · the dog is on you' : '');
}
/* your own safe: what is in it, its defenses, the cover timer; and the camera feed */
function vkPanel(on) {
  VK.panel = !!on; const el = $('vkSafe'); el.hidden = !on; if (!on) return; const s = vkMySpot(), now = NET.now();
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false;
  $('vkSt').textContent = 'Your safe · ' + (s ? s.name : ''); $('vkSc').textContent = $$(MONEY.v);
  $('vkSd').innerHTML = ''; for (const q of VKD) { const li = document.createElement('li'); li.textContent = (VK.d & q.b ? '✓ ' : '— ') + q.name; if (!(VK.d & q.b)) li.className = 'no'; $('vkSd').appendChild(li); }
  $('vkSn').textContent = (VK.cd > now ? 'Covered after a robbery for ' + vkClock(VK.cd - now) + '. ' : '') + 'Robbers can only crack it while you are online. Defenses are sold at SafeHaus Security in the mall.';
  $('vkSc2').hidden = !(VK.d & 1);
}
function vkCams() {
  const s = vkMySpot(); if (!s) return [];
  if (s.h) { const I = s.h.in, top = I.y + 2.6; return [{ p: [I.x0 + 0.5, top, I.z1 - 0.5], t: [s.x, I.y + 0.7, s.z] }, { p: [s.x - 0.4, top, s.z + 0.8], t: [(I.x0 + I.x1) / 2, I.y + 0.9, I.z1] }]; }
  return [{ p: [VKAPT.x0 + 0.6, VKAPT.top - 0.5, VKAPT.z0 + 0.6], t: [s.x, s.y + 0.7, s.z] }, { p: [s.x, VKAPT.top - 0.5, s.z - 0.8], t: [VKAPT.dx, s.y + 0.9, VKAPT.z0] }];
}
function vkFeed(i) {
  if (i < 0 || !(VK.d & 1)) { if (VK.cam >= 0) camSnap = true; VK.cam = -1; $('vkCam').hidden = true; return; }
  const n = vkCams().length; if (!n) return; VK.cam = ((i % n) + n) % n; $('vkCam').hidden = false; VK.panel = false; $('vkSafe').hidden = true;
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false; vkFeedHud();
}
function vkFeedHud() { const s = vkMySpot(); $('vkCt').textContent = 'CAM ' + (VK.cam + 1) + ' · ' + (s ? s.name : '') + ' · LIVE'; }
function vkFeedCam() {                                   // after updateCamera: look through the chosen camera, with anyone near it shown even if far from you
  const c = vkCams()[VK.cam]; if (!c) { vkFeed(-1); return; } const s = vkMySpot(), pg = s && s.h && POI.find(q => q.id === s.h.id); if (pg) pg.grp.visible = true;   /* the home itself, even from across the map */
  camera.position.set(c.p[0], c.p[1], c.p[2]); camera.lookAt(c.t[0], c.t[1], c.t[2]);
  for (const r of NET.rem.values()) if (r.init && r.mesh && r.pres && r.pres.rd !== 1 && Math.hypot(r.pos.x - c.p[0], r.pos.z - c.p[2]) < 40) { r.mesh.visible = true; r.tag.visible = true; }
  const t = new Date(NET.now()); $('vkCc').textContent = String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0') + ':' + String(t.getSeconds()).padStart(2, '0');
}
function vkPad(gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), e = i => B(i) && !VK.prev[i];
  if (VK.game) { if (e(0) || e(2) || e(7)) vkPress(); else if (e(1)) vkCancel('You stopped'); }
  else if (VK.cam >= 0) { if (e(1) || e(3)) vkFeed(-1); else if (e(4) || e(14)) vkFeed(VK.cam - 1); else if (e(5) || e(15)) vkFeed(VK.cam + 1); }
  else if (VK.panel) { if (e(1)) vkPanel(false); else if (e(0) && (VK.d & 1)) vkFeed(0); }
  VK.prev = gp.buttons.map((q, i) => B(i)); }
function vkKeyDown(e) {                                  // first in the keydown handler: the crack, the feed and the safe panel have the keyboard while open
  if (VK.game) { e.preventDefault(); if (!e.repeat) { if (e.code === 'Escape' || e.code === 'Backspace') vkCancel('You stopped'); else if (['KeyF', 'Space', 'Enter', 'NumpadEnter', 'KeyX'].includes(e.code)) vkPress(); } return true; }
  if (VK.cam >= 0) { e.preventDefault(); if (!e.repeat) { if (['Escape', 'KeyK', 'Backspace', 'KeyF'].includes(e.code)) vkFeed(-1); else if (['ArrowLeft', 'KeyA', 'KeyQ'].includes(e.code)) vkFeed(VK.cam - 1); else if (['ArrowRight', 'KeyD', 'KeyE', 'Space', 'Enter'].includes(e.code)) vkFeed(VK.cam + 1); } return true; }
  if (VK.panel) { e.preventDefault(); if (!e.repeat) { if (['Escape', 'KeyF', 'Backspace'].includes(e.code)) vkPanel(false); else if (['Enter', 'Space', 'KeyK'].includes(e.code) && (VK.d & 1)) vkFeed(0); } return true; }
  if (e.code === 'KeyK' && !e.repeat && started && !SIT.on && !SHOP.on && !HACK.on && !CAS.on && !ORB.on && !ATK.game && !MINE.game && !(typeof MM !== 'undefined' && MM.on)) { if (VK.d & 1) vkFeed(0); else toast('No cameras on your safe. SafeHaus Security in the mall sells them'); return true; }
  return false;
}
function secStock(cat) {                                 // SafeHaus Security's counter
  const q = VKD.find(x => x.cat === cat); if (!q) return [{ name: 'Coming soon', right: '', dim: true }];
  const s = vkMySpot(), where = s ? s.name : 'your home', own = !!(VK.d & q.b);
  const rows = [{ name: q.name, right: own ? 'Installed' : $$(q.price), blurb: q.blurb + ' Installed at your safe (' + where + ').' + (own ? ' You have it.' : ''),
    buy: () => { if (VK.d & q.b) { toast(q.name + ' is already installed'); return; } if (!pay(q.price, q.name)) return; VK.d |= q.b; vkSave(); VK.out = vkOut(NET.now()); toast(q.name + ' installed at ' + where); } }];
  if (q.b === 1 && own) rows.push({ name: 'Watch the camera feed', right: 'Live', blurb: 'Look through your cameras now. K opens them anywhere.', buy: () => { closeShop(); vkFeed(0); } });
  return rows;
}
/* the screens: prompt, status line, the crack panel, your safe, the camera feed (all made here) */
{ const css = document.createElement('style'); css.id = 'vkCss';
  css.textContent = '#vkP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#0e161e;background:#e2b33c;border:0;border-radius:6px;padding:9px 16px;min-height:42px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#vkP.off{background:#8a9098}#vkP.watch{bottom:calc(26% + 58px);background:#ff6a4a}#vkP[hidden]{display:none}'
    + '#vkHud{position:fixed;left:50%;bottom:calc(26% + 112px);transform:translateX(-50%);font:600 14px var(--display);letter-spacing:.06em;text-transform:uppercase;color:#ffe08a;background:rgba(14,22,30,.85);border:1px solid #c9a23a;border-radius:6px;padding:5px 12px;white-space:nowrap;max-width:calc(100vw - 32px);overflow:hidden;text-overflow:ellipsis;pointer-events:none;z-index:9}#vkHud[hidden]{display:none}'
    + '.vkPan{position:fixed;left:50%;bottom:max(16px,calc(14% + env(safe-area-inset-bottom,0px)));transform:translateX(-50%);width:min(380px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.94);border:1px solid #e2b33c;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif)}.vkPan[hidden]{display:none}'
    + '.vkT{font:700 16px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#ffe08a;text-align:center}#vkCv{width:100%;height:auto;max-height:34vh;touch-action:none}.vkH{font-size:12px;opacity:.75;text-align:center;line-height:1.35}'
    + '.vkRow{display:flex;gap:10px;width:100%;justify-content:center}.vkB{font:700 16px var(--display);letter-spacing:.08em;text-transform:uppercase;background:#e2b33c;color:#0e161e;border:0;border-radius:8px;padding:10px 18px;min-height:48px;min-width:96px;cursor:pointer;touch-action:manipulation}.vkB.sec{background:#3a4450;color:#e9e6dc}#vkHit{flex:1;min-height:56px;font-size:18px}'
    + '#vkSc{font:700 26px var(--display);color:#7ee04b}#vkSd{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:2px 14px;width:100%;font-size:13px}#vkSd li.no{opacity:.45}'
    + '#vkCam{position:fixed;inset:0;z-index:30;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between;background:repeating-linear-gradient(0deg,rgba(0,0,0,.13) 0 2px,transparent 2px 4px),radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.55));padding:max(10px,env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) max(12px,env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));box-sizing:border-box}#vkCam[hidden]{display:none}'
    + '#vkCam .vkBar{display:flex;justify-content:space-between;align-items:center;gap:10px;font:700 15px ui-monospace,Menlo,monospace;color:#e9ffe9;text-shadow:0 1px 2px #000}#vkCam .vkBar button{pointer-events:auto}#vkCam .rec{color:#ff3b3b}'
    + '@media (max-height:520px){.vkPan{bottom:auto;top:8px;padding:8px;gap:5px}#vkCv{max-height:28vh}.vkH{display:none}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<button id="vkP" type="button" hidden>Safe</button>'); add('<div id="vkHud" hidden></div>');
  add('<div id="vkUI" class="vkPan" data-dock role="dialog" aria-label="Safe cracking" hidden><div class="vkT" id="vkTt">Cracking the safe</div><canvas id="vkCv" width="330" height="120"></canvas><div id="vkInfo" class="vkH"></div>'
    + '<div class="vkRow"><button id="vkHit" class="vkB" type="button">Set pin</button><button id="vkX" class="vkB sec" type="button">Stop</button></div><div class="vkH">Set each pin when the needle crosses the green: three pins a dial. Four misses jam the lock. Space or F, A on a controller, or tap Set pin. Esc or B stops.</div></div>');
  add('<div id="vkSafe" class="vkPan" data-dock role="dialog" aria-label="Your safe" hidden><div class="vkT" id="vkSt">Your safe</div><div id="vkSc">$0</div><ul id="vkSd"></ul><div id="vkSn" class="vkH"></div>'
    + '<div class="vkRow"><button id="vkSc2" class="vkB" type="button">Cameras</button><button id="vkSx" class="vkB sec" type="button">Close</button></div></div>');
  add('<div id="vkCam" data-modal role="dialog" aria-label="Camera feed" hidden><div class="vkBar"><span><span class="rec">● REC</span> <span id="vkCt">CAM 1</span></span><span id="vkCc"></span></div>'
    + '<div class="vkBar"><button id="vkCp" class="vkB sec" type="button" aria-label="Previous camera">◀ Cam</button><button id="vkCx" class="vkB" type="button">Close</button><button id="vkCn" class="vkB sec" type="button" aria-label="Next camera">Cam ▶</button></div></div>');
  const on = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); f(); e.currentTarget.blur(); });
  on('vkP', () => vkKey(true)); on('vkHit', vkPress); on('vkX', () => vkCancel('You stopped')); on('vkSc2', () => vkFeed(0)); on('vkSx', () => vkPanel(false));
  on('vkCx', () => vkFeed(-1)); on('vkCp', () => vkFeed(VK.cam - 1)); on('vkCn', () => vkFeed(VK.cam + 1));
  $('vkHit').addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { e.preventDefault(); e.stopPropagation(); VK.tapT = performance.now(); vkPress(); } });   /* touch: on the press itself, no click delay */
  $('vkHit').addEventListener('click', e => { if (performance.now() - (VK.tapT || -1e9) < 700) e.stopImmediatePropagation(); }, true);   /* and not again on the click that follows (a plain MouseEvent on iOS) */
  for (const id of ['vkUI', 'vkSafe']) for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $(id).addEventListener(ev, e => e.stopPropagation(), { passive: true });
}
function vaultFrame(dt) {
  try {
    const now = NET.now(), peers = vkPeers();
    if (VK.pend && !VK.claim && now - VK.pend[2] < 120000) VK.claim = { v: VK.pend[0], rid: VK.pend[1], spot: null, d: 0, name: String(VK.pend[3] || 'Their'), t: VK.pend[2] };   // posted before a reload: keep asking
    else if (VK.pend && !VK.claim) { VK.pend = null; vkSave(); }
    vkGameFrame(dt, now); vkVictim(peers, now); vkRobber(peers, now); vkDoors(now); vkPrompt(peers, now); vkSpotsFrame(peers, now, dt);
    const hud = $('vkHud'), c = VK.claim; let ht = '';
    if (c && !c.t) ht = 'Opening the safe… ' + Math.max(1, Math.ceil((vkNeed(c.d) + 1500 - (now - VK.myIn)) / 1000)) + ' s'; else if (c) ht = 'Waiting for ' + c.name + '\'s safe…';
    else if (VK.alertT > now) ht = 'Break-in at your safe' + (VK.d & 1 ? ' · ' + VK.alertWho : '');
    if (hud.textContent !== ht) hud.textContent = ht; hud.hidden = !ht || VK.cam >= 0;
    VK.out = vkOut(now);
  } catch (err) { VK.errs++; if (VK.errs < 4) console.error('vault', err); }
}
