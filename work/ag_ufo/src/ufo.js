/* ── V126 UFO nights, photo jobs and the night market (agent ag_ufo, FUTURE phase 3b) ──
   UFO events: worked out from the shared clock (NET.now()) like the weather, no network. Time is cut into 30 min slots; slot k's event starts at a seeded
   0..10 min into it and lasts 2..3 min, so events come 20..40 min apart and every player sees the same one. A saucer hovers over a seeded spot on the
   highway or at a downtown junction with its beam down: traffic near it is lifted away (each player's own traffic), two seeded passers-by float up, and
   4..5 artifacts drop around the site as glowing pickups (the same ones for everyone). Each player claims each one once: the key slot:piece is saved, then the
   item goes into the HAUL (k 'ufo', t = set-piece). Pickups stay out for 15 min after the event starts.
   Artifacts: 4 sets x 5 pieces ($2k..$50k). 'dd-ufo' = { v, got [claim keys, this slot and the last], seen [4 piece masks, ever collected], done (mask of sets
   ever held complete), cmp [times each set was completed], sold [complete sets sold], n }. Set completion is kept for the crawler mech (window.__ufo.ufSets()).
   Photo jobs: the Coast Chronicle's board (a newsstand downtown, or the Jobs panel) has three assignments per 20 min window, seeded from the clock: crash scenes,
   the UFO, wanted players, race finishes, rare catches. P (pad: hold Y, touch Camera) brings up the viewfinder on the game camera; Space/F/Enter (pad A,
   touch Shoot) takes the photo. It is graded on framing (subject near the centre), distance and rarity. Then: turn it in for the assignment ($200..$15k x photo
   rank, once per assignment) or keep it in the HAUL (k 'photo') to sell at the night market. 'dd-news' = { v, acc (the assignment you hold), paid (last 80:
   'p:'+assignment), shot (last 60 subject keys already filed or kept: one photo per wreck, event, player or catch), pend (the photo waiting for a choice:
   metadata only), n }. The image itself goes only to 'dd-photos' (the album, last 4). Pay: the key and the cleared pend are saved, then rep, then addCash.
   Night market: open after dark (from tod), at a spot by the docks (four, two per harbour: the highway bridges only cross wet river valleys) picked per night (floor(NET.now() / 540000), one game day),
   with four buyers paying 1.2..2x for fish, salvage, artifacts and photos, the same prices for everyone. Sales go through haulSellAt(id, mult, 'night'), once
   per item; a complete artifact set sold together gets x1.5 on top (folded into the mult, so it is still one payout per item).
   Presence: none. Draw calls: UFO event +3 (saucer, beam, one InstancedMesh), market +3 (stalls, lights, sign). Tests: window.__ufo. */
const UFK = 'dd-ufo', NWK = 'dd-news', UFP = 30 * 60000, UFJ = 10 * 60000, UFKEEP = 15 * 60000, UFH = 34, UFSETX = 1.5, NWWIN = 20 * 60000, NMDAY = 540000;
const UFSETS = [
  { id: 'relay', n: 'Grey Relay', col: '#7fe8ff', b: 2000, p: ['Antenna Lens', 'Pulse Coil', 'Static Prism', 'Relay Ring', 'Beacon Core'] },
  { id: 'garden', n: 'Drift Garden', col: '#8dff7a', b: 3500, p: ['Spore Jar', 'Glass Seedpod', 'Root Lantern', 'Hollow Bloom', 'Mother Cell'] },
  { id: 'hull', n: 'Hull Fragments', col: '#c99bff', b: 6000, p: ['Skin Plate', 'Gravity Washer', 'Fold Bolt', 'Lattice Strut', 'Null Drive'] },
  { id: 'pilot', n: 'Pilot\'s Effects', col: '#ffd23a', b: 12000, p: ['Star Chart', 'Tiny Boots', 'Humming Comb', 'Mirror Badge', 'Pilot\'s Locket'] }];
const UFPM = [1, 1.3, 1.7, 2.4, 3.6], UFPW = [38, 27, 18, 11, 6], UFSW = [40, 30, 20, 10];
const NWKIND = {
  crash: { n: 'Crash scene', b: 700, r: 1, d: [5, 35], w: 30 }, fish: { n: 'Rare catch', b: 1400, r: 2, d: [2.5, 14], w: 18 }, race: { n: 'Race finish', b: 2200, r: 2, d: [6, 60], w: 18 },
  wanted: { n: 'Wanted driver', b: 3200, r: 3, d: [6, 70], w: 16 }, ufo: { n: 'UFO sighting', b: 6000, r: 4, d: [20, 160], w: 18 } };
const NWKS = Object.keys(NWKIND), NWGR = ['D', 'C', 'B', 'A', 'S'], NWGT = [0, 0.35, 0.55, 0.75, 0.9];
const NMCATS = [['fish', 'Fish'], ['salvage', 'Salvage'], ['ufo', 'Artifacts'], ['photo', 'Photos']];
const NMBUY = ['Old Mae', 'Captain Ruiz', 'The Collector', 'Dot & Dash', 'Mister Pike', 'Juno Vance', 'Salt Pete', 'Madame Orbit'];
const UF = { ready: false, boot: false, rec: null, ev: null, cache: new Map(), toastK: -1, liftK: -1, liftN: 0, liftT: 2, fullT: 0, saucer: null, beam: null, box: null, act: null, gpPrev: [], errs: 0, age: 0, sub: [], trophy: null, wseq: 0, uiT: 0, mapK: '' };
const NW = { rec: null, cam: false, camT: 0, best: null, res: false, img: '', kiosk: null, pan: false, fi: 0, sig: '', rt: null, buf: null, cv: null, hintT: 0 };
const NM = { spots: null, key: '', spot: null, mesh: null, glow: null, sign: null, stalls: [], pan: false, fi: 0, sig: '' };
const ufNow = () => NET.now();
/* ── saves (written through from memory, like HAUL and JB.rec) ── */
function ufLoad() {
  if (UF.rec) return UF.rec; let o = null; try { o = JSON.parse(localStorage.getItem(UFK) || 'null'); } catch (e) { o = null; } if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  const I = (v, a, b, d) => Number.isInteger(v) ? clamp(v, a, b) : d, A4 = (v, hi) => [0, 1, 2, 3].map(i => I(Array.isArray(v) ? v[i] : 0, 0, hi, 0));
  UF.rec = { v: 1, got: Array.isArray(o.got) ? o.got.filter(x => typeof x === 'string' && /^\d{1,9}:\d$/.test(x)).slice(-40) : [], seen: A4(o.seen, 31), done: I(o.done, 0, 15, 0), cmp: A4(o.cmp, 1e6), sold: A4(o.sold, 1e6), n: I(o.n, 0, 1e9, 0) };
  return UF.rec;
}
function ufSave() { const o = ufLoad(); try { localStorage.setItem(UFK, JSON.stringify(o)); } catch (e) { /* storage unavailable: memory still has it */ } }
function nwLoad() {
  if (NW.rec) return NW.rec; let o = null; try { o = JSON.parse(localStorage.getItem(NWK) || 'null'); } catch (e) { o = null; } if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  const S = (v, n) => Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.length <= 64).slice(-n) : [];
  const acc = o.acc && typeof o.acc === 'object' && typeof o.acc.id === 'string' && NWKIND[o.acc.k] && Number.isFinite(o.acc.m) && Number.isFinite(o.acc.until) ? { id: o.acc.id.slice(0, 32), k: o.acc.k, m: clamp(o.acc.m, 0.5, 1.5), until: o.acc.until } : null;
  const p = o.pend, pend = p && typeof p === 'object' && typeof p.id === 'string' && NWKIND[p.k] && typeof p.sk === 'string' && Number.isFinite(p.sc) && Number.isFinite(p.val) ?
    { id: p.id.slice(0, 32), k: p.k, sk: p.sk.slice(0, 48), sc: clamp(p.sc, 0, 1), gr: clamp(p.gr | 0, 0, 4), d: Number.isFinite(p.d) ? p.d : 0, r: clamp(p.r | 0, 0, 4), val: clamp(Math.round(p.val), 0, 1e6),
      aid: typeof p.aid === 'string' ? p.aid.slice(0, 32) : '', pay: Number.isFinite(p.pay) ? clamp(Math.round(p.pay), 0, 15000) : 0, at: Number.isFinite(p.at) ? p.at : 0 } : null;
  NW.rec = { v: 1, acc, paid: S(o.paid, 80), shot: S(o.shot, 60), pend, n: Number.isInteger(o.n) ? clamp(o.n, 0, 1e9) : 0 }; return NW.rec;
}
function nwSave() { const o = nwLoad(); o.paid = o.paid.slice(-80); o.shot = o.shot.slice(-60); try { localStorage.setItem(NWK, JSON.stringify(o)); } catch (e) { /* memory still has it */ } NW.sig = ''; }
/* ── the UFO schedule: a pure function of the shared clock ── */
function ufSite(seed) {                                    // a spot on the highway (outside the city, not on a bridge) or a downtown junction: static world functions only
  const R = fiRng(seed);
  for (let t = 0; t < 80; t++) {
    if (R() < 0.55) { const z = (R() * 2 - 1) * 2500, x = roadX(z) + (R() - 0.5) * 8;
      if (inCity(x, z, 90) || bridgeAt(z) > 0.02 || terrainH(x, z, 5) < 1.5 || nmSpots().some(s => Math.hypot(s.x - x, s.z - z) < 450)) continue; return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, nm: 'the highway' }; }
    const bi = 3 + Math.floor(R() * 15), bj = 3 + Math.floor(R() * 15); if (bi === 10) continue;
    return { x: -CITY.E + bi * CITY.P, z: -CITY.E + bj * CITY.P, nm: 'downtown', city: 1 };
  }
  return { x: -CITY.E + 6 * CITY.P, z: -CITY.E + 6 * CITY.P, nm: 'downtown', city: 1 };
}
function ufEvent(k) {                                      // slot k -> { k, a, b (ms), x, z, nm, drops [{ i, s, p, x, z, t, v }], peds }
  let e = UF.cache.get(k); if (e) return e;
  const R = fiRng(fiHash(k, 5150)), a = k * UFP + Math.floor(R() * UFJ), dur = 120000 + Math.floor(R() * 60000), s = ufSite(fiHash(k, 5151)), n = 4 + (R() < 0.5 ? 1 : 0), drops = [];
  for (let i = 0; i < n; i++) { const si = fiPick(UFSW, R()), pi = fiPick(UFPW, R()), an = R() * TAU, rd = 6 + R() * 20, S = UFSETS[si], v = Math.round(Math.min(50000, S.b * UFPM[pi] * (1 + 0.15 * R())) / 10) * 10, lat = (R() - 0.5) * 9;
    const arm = Math.floor(an / TAU * 4) % 4, ax = [1, 0, -1, 0][arm], az = [0, 1, 0, -1][arm], x = s.city ? s.x + ax * rd - az * lat : s.x + Math.cos(an) * rd, z = s.city ? s.z + az * rd + ax * lat : s.z + Math.sin(an) * rd;   /* downtown: along the four streets */
    drops.push({ i, s: si, p: pi, x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, t: a + 15000 + Math.round(i * (dur - 35000) / n), v }); }
  const peds = [0, 1].map(i => ({ t: a + 22000 + i * 45000 + Math.floor(R() * 8000), ox: (R() - 0.5) * 8, oz: (R() - 0.5) * 8, c: Math.floor(R() * 6) }));
  e = { k, a, b: a + dur, x: s.x, z: s.z, nm: s.nm, drops, peds }; if (UF.cache.size > 12) UF.cache.clear(); UF.cache.set(k, e); return e;
}
function ufAt(ms) { const k = Math.floor(ms / UFP); for (const j of [k, k - 1]) { const e = ufEvent(j); if (ms >= e.a && ms < e.a + UFKEEP) return e; } return null; }   /* the site that is live at ms (event on, or pickups still out) */
function ufNext(ms) { const k = Math.floor(ms / UFP); for (const j of [k, k + 1]) { const e = ufEvent(j); if (e.a > ms) return e; } return ufEvent(k + 2); }
const ufOn = (e, ms) => !!e && ms >= e.a && ms < e.b;
function ufSaucer(e, ms) {                                  // { x, y, z, beam } while the event is on, else null
  if (!ufOn(e, ms)) return null; const g = ufGround(e.x, e.z), ta = (ms - e.a) / 1000, tb = (e.b - ms) / 1000, up = Math.max(0, 1 - Math.min(ta, tb) / 9);
  return { x: e.x + Math.sin(ta * 0.21) * 2.5, y: g + UFH + 260 * up * up, z: e.z + Math.cos(ta * 0.17) * 2.5, g, beam: up < 0.05 };
}
function ufGround(x, z) { return groundAt(x, z, terrainH(x, z, 5) + 3); }
/* ── artifacts: claiming, sets ── */
const ufKey = (e, d) => e.k + ':' + d.i;
function ufHeld(s) { const L = haulList('ufo'), m = new Map(); for (const it of L) { const q = /^([a-z]+)-(\d)$/.exec(it.t); if (!q) continue; const si = UFSETS.findIndex(S => S.id === q[1]); if (si === s && !m.has(+q[2])) m.set(+q[2], it.id); } return m; }   /* piece -> one item id */
function ufSets() { const o = ufLoad(); return UFSETS.map((S, s) => { const h = ufHeld(s); return { id: S.id, n: S.n, seen: o.seen[s], held: h.size, full: h.size === 5, done: !!(o.done & (1 << s)), times: o.cmp[s], sold: o.sold[s] }; }); }
function ufClaim(e, d) {                                    // -> the haul id, or null (taken already, or the haul is full). The key is saved before the item goes in.
  const o = ufLoad(), key = ufKey(e, d); if (o.got.includes(key)) return null;
  if (HAUL.slots() >= HAUL.CAP) { if (UF.fullT <= 0) { UF.fullT = 5; toast('Your haul is full (' + HAUL.CAP + '/' + HAUL.CAP + '): sell something first'); } return null; }
  const S = UFSETS[d.s], before = ufHeld(d.s).size; o.got.push(key); o.got = o.got.filter(x => +x.split(':')[0] >= e.k - 1).slice(-40); o.seen[d.s] |= 1 << d.p; o.n++; ufSave();
  const id = haulAdd({ k: 'ufo', t: S.id + '-' + d.p, n: S.p[d.p] + ' · ' + S.n, r: d.p, val: d.v, sd: e.k, src: 'ufo' }); if (!id) return null;
  const after = ufHeld(d.s).size; personSound(P.x, P.z, 0.45, 2200 + 200 * d.p);
  if (after === 5 && before < 5) { o.done |= 1 << d.s; o.cmp[d.s]++; ufSave(); toast('Set complete: ' + S.n + '! Sold together at the night market it pays ×' + UFSETX); }
  else toast('Artifact: ' + S.p[d.p] + ' (' + S.n + ' ' + after + '/5) · ' + $$(d.v));
  return id;
}
/* ── abductions: your own traffic near the beam floats up and is gone (updateHeld owns cars flagged ufL) ── */
{ const _uh = updateHeld; updateHeld = function (n, dt) { if (!n.ufL) return _uh(n, dt); try { ufLiftStep(n, dt); } catch (e) { n.ufL = null; n.mode = 5; n.vyF = 0; } }; }
function ufLiftStep(n, dt) {
  const sp = ufSaucer(UF.ev, ufNow()); if (!sp) { n.ufL = null; n.mode = 5; n.vyF = 0; return; }   /* the saucer left: it drops */
  const k = 1 - Math.exp(-1.6 * dt); n.x += (sp.x - n.x) * k; n.wz += (sp.z - n.wz) * k; n.y += 5.5 * dt; n.yaw += dt * 1.1; n.speed = 0;
  if (n.y > sp.y - 3.5) { n.ufL = null; n.live = false; n.mode = 0; n.wreck = false; n.mesh.visible = false; return; }
  n.z = n.wz; n.mesh.position.set(n.x, n.y, n.wz); n.mesh.rotation.set(Math.sin(time * 1.7) * 0.15, n.yaw, Math.cos(time * 1.3) * 0.15);
}
function ufAbduct(dt, e, sp) {
  if (UF.liftK !== e.k) { UF.liftK = e.k; UF.liftN = 0; UF.liftT = 3; }
  if (!sp || !sp.beam || UF.liftN >= 3 || (UF.liftT -= dt) > 0) return; UF.liftT = 6;
  for (const n of npcs) { if (!n.live || n.mode !== 0 || n.pup || n.ufL || Math.hypot(n.x - sp.x, n.wz - sp.z) > 26 || n.y > sp.y - 6) continue;
    n.ufL = { t: 0 }; n.mode = 4; n.speed = 0; n.stun = 0; if (n.marker) n.marker.visible = false; UF.liftN++; if (Math.hypot(P.x - n.x, P.z - n.wz) < 120) personSound(n.x, n.wz, 0.3, 500); break; }
}
/* ── the meshes: the saucer (one merged mesh), the beam, and one InstancedMesh for pickups, passers-by, the rim lights and the newsstand ── */
const UFDUM = new T.Object3D(), UFCOL = new T.Color(), UFMAX = 96;
function ufMeshes() {
  if (UF.box) return;
  const b = new GB(), hull = C('#9aa3ab'), dk = C('#3a4048'), rim = C('#cfd6dc'), dome = C('#5fd8e8'), glow = C('#bfffe9');
  prism(b, 0, 0, -1.6, 0, 3, 12, 28, dk); prism(b, 0, 0, 0, 1.0, 12, 12.4, 28, rim); prism(b, 0, 0, 1.0, 2.6, 12.4, 6, 28, hull); prism(b, 0, 0, 2.6, 4.6, 5.2, 4.2, 20, dome); prism(b, 0, 0, 4.6, 5.8, 4.2, 1.4, 20, dome);
  prism(b, 0, 0, -2.2, -1.6, 2.4, 3, 16, glow); prism(b, 0, 0, -2.3, -2.2, 0.01, 2.4, 16, glow);
  const m = new T.Mesh(b.geo(), carMat); m.castShadow = m.receiveShadow = false; m.visible = false; m.frustumCulled = false; scene.add(m); UF.saucer = m;
  const bm = new T.Mesh(new T.CylinderGeometry(2.4, 14, 1, 28, 1, true).translate(0, -0.5, 0), new T.MeshBasicMaterial({ color: 0x9dffcf, transparent: true, opacity: 0.2, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  bm.visible = false; bm.renderOrder = 3; bm.frustumCulled = false; bm.castShadow = false; scene.add(bm); UF.beam = bm;
  UF.box = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffffff }), UFMAX);
  for (let i = 0; i < UFMAX; i++) UF.box.setColorAt(i, UFCOL.set(0xffffff)); UF.box.frustumCulled = false; UF.box.castShadow = UF.box.receiveShadow = false; UF.box.count = 0; UF.box.visible = false; scene.add(UF.box);
}
const UFPED = ['#c8463a', '#3d6fb8', '#e9e6dc', '#c9a23a', '#4f9a6a', '#5b4a8a'];
function ufDraw() {
  ufMeshes(); let n = 0; const B = UF.box, cam = camera.position, now = ufNow(), e = UF.ev, out = fiOut3();
  const put = (x, y, z, sx, sy, sz, col, yaw) => { if (n >= UFMAX) return; UFDUM.position.set(x, y, z); UFDUM.rotation.set(0, yaw || 0, 0); UFDUM.scale.set(sx, sy, sz); UFDUM.updateMatrix(); B.setMatrixAt(n, UFDUM.matrix); B.setColorAt(n, UFCOL.set(col)); n++; };
  const sp = out && e ? ufSaucer(e, now) : null, near = sp && Math.hypot(sp.x - cam.x, sp.z - cam.z) < 2500;
  UF.saucer.visible = !!near; UF.beam.visible = !!(near && sp.beam);
  if (near) { UF.saucer.position.set(sp.x, sp.y, sp.z); UF.saucer.rotation.y = time * 0.6;
    if (sp.beam) { UF.beam.position.set(sp.x, sp.y - 1.6, sp.z); UF.beam.scale.y = Math.max(2, sp.y - 1.6 - sp.g); UF.beam.material.opacity = 0.16 + 0.06 * Math.sin(time * 7); }
    for (let i = 0; i < 12; i++) { const a = time * 1.4 + i / 12 * TAU; put(sp.x + Math.cos(a) * 12.2, sp.y + 0.5, sp.z + Math.sin(a) * 12.2, 0.7, 0.5, 0.7, (i + Math.floor(time * 4)) % 3 ? '#9dffcf' : '#ff5ad1', -a); }
    for (const q of e.peds) { const f = (now - q.t) / 12000; if (f < 0 || f > 1 || !sp.beam) continue; const gx = e.x + q.ox * (1 - f), gz = e.z + q.oz * (1 - f), y = sp.g + 0.1 + (sp.y - 3 - sp.g) * f * f, yaw = f * 9;
      put(gx, y + 0.95, gz, 0.42, 0.7, 0.26, UFPED[q.c], yaw); put(gx, y + 0.4, gz, 0.3, 0.6, 0.22, '#2b3440', yaw); put(gx, y + 1.5, gz, 0.24, 0.26, 0.24, '#e0b48a', yaw); } }
  if (out && e) { const o = ufLoad(), pul = 1 + 0.15 * Math.sin(time * 5);
    for (const d of e.drops) { if (now < d.t || o.got.includes(ufKey(e, d)) || Math.hypot(d.x - cam.x, d.z - cam.z) > 400) continue;
      const g = ufGround(d.x, d.z), f = clamp((now - d.t) / 2500, 0, 1), s0 = ufSaucer(e, d.t) || { y: g + UFH }, y = f < 1 ? s0.y - 2 + (g + 0.9 - s0.y + 2) * f * f : g + 0.9 + 0.2 * Math.sin(time * 2.4 + d.i), col = UFSETS[d.s].col;
      put(d.x, y, d.z, 0.55 * pul, 0.55 * pul, 0.55 * pul, col, time * 1.5 + d.i); if (f >= 1) put(d.x, g + 5, d.z, 0.1, 9, 0.1, col); } }
  if (out) { const k = nwKiosk(); if (k && Math.hypot(k.x - cam.x, k.z - cam.z) < 260) { const c = Math.cos(k.yaw), s = Math.sin(k.yaw), at = (f, r, y, sx, sy, sz, col) => put(k.x + c * r + s * f, k.y + y, k.z - s * r + c * f, sx, sy, sz, col, k.yaw);
    at(0, 0, 0.6, 1.8, 1.2, 1.1, '#c8463a'); at(0, 0, 1.25, 1.9, 0.1, 1.2, '#f2f2ee'); at(0.2, 0, 1.75, 1.7, 0.9, 0.2, '#e9e6dc'); at(0, 0, 2.3, 2.1, 0.14, 1.5, '#2b3440');
    for (let i = 0; i < 4; i++) at(-0.58, -0.6 + i * 0.4, 1.33, 0.3, 0.05, 0.4, ['#ffd23a', '#e9e6dc', '#35c9ff', '#ff8a3d'][i]); at(0.31, 0, 1.95, 1.2, 0.3, 0.05, '#16171a'); } }
  B.count = n; B.visible = n > 0; if (n) { B.instanceMatrix.needsUpdate = true; if (B.instanceColor) B.instanceColor.needsUpdate = true; }
}
function ufStep(dt) {
  UF.fullT -= dt; const now = ufNow(), e = ufAt(now); UF.ev = e; if (!e) return; const sp = ufSaucer(e, now);
  if (UF.toastK !== e.k && ufOn(e, now) && started && UF.age > 2 && fiOut3()) { UF.toastK = e.k; toast('Strange lights over ' + e.nm + '! A UFO is on the map'); }
  if (sp) ufAbduct(dt, e, sp);
  if (!fiOut3() || HP.dead > 0 || RIDE || !started) return; const o = ufLoad(), rr = CAR.foot ? 2.4 : 3.6;
  for (const d of e.drops) { if (now < d.t + 2500 || o.got.includes(ufKey(e, d))) continue; if (Math.hypot(P.x - d.x, P.z - d.z) > rr) continue; if (Math.abs(P.y - ufGround(d.x, d.z)) > 4) continue; ufClaim(e, d); }
}
/* ── the newsstand: a kiosk on a downtown curb ── */
function nwKiosk() { if (!NW.kiosk) { const c = jbCurb(11, 9, 2, 0.72); NW.kiosk = { x: c.x - Math.sin(c.yaw) * 1.4, z: c.z - Math.cos(c.yaw) * 1.4, yaw: c.yaw, rx: c.rx, rz: c.rz, y: groundAt(c.x, c.z, CITY.y + 4) }; } return NW.kiosk; }
/* ── photo jobs: the board, subjects, grading, the camera ── */
function nwBoard(ms) {                                     // the three assignments of the 20 min window at ms (the same for everyone)
  const w = Math.floor(ms / NWWIN), R = fiRng(fiHash(w, 8080)), ks = [], a0 = w * NWWIN, a1 = (w + 2) * NWWIN;   /* a UFO assignment only when an event falls inside its time */
  let ufo = false; for (let j = Math.floor(a0 / UFP); j <= Math.floor(a1 / UFP); j++) { const e = ufEvent(j); if (e.a < a1 - 60000 && e.b > a0) ufo = true; }
  if (ufo) ks.push('ufo'); const pool = NWKS.filter(k => k !== 'ufo');
  for (let t = 0; ks.length < 3 && t < 30; t++) { const k = pool[fiPick(pool.map(q => NWKIND[q].w), R())]; if (!ks.includes(k)) ks.push(k); }
  return ks.map((k, i) => ({ id: 'a' + w + '-' + i, k, m: Math.round((0.85 + 0.3 * R()) * 100) / 100, until: (w + 2) * NWWIN }));
}
function nwSubjects() {                                    // [{ k, sk, x, y, z, m }] what is newsworthy right now
  const L = [], now = ufNow(), e = UF.ev, sp = e ? ufSaucer(e, now) : null;
  if (sp) L.push({ k: 'ufo', sk: 'u' + e.k, x: sp.x, y: sp.g + 20, z: sp.z, m: 1 });
  for (const n of npcs) { if (!n.live || !n.wreck) { if (n.ufWid) n.ufWid = null; continue; } if (!n.ufWid) n.ufWid = 'c' + (++UF.wseq).toString(36) + Math.floor(now / 1000 % 1e6).toString(36); if (Math.hypot(n.x - P.x, n.wz - P.z) < 200) L.push({ k: 'crash', sk: n.ufWid, x: n.x, y: n.y + 0.8, z: n.wz, m: 1 }); }
  for (const r of NET.rem.values()) { if (!r.init || !r.pres || !r.pred || !r.mesh || !r.mesh.visible) continue; const w = r.pres.wl, lv = Array.isArray(w) && Number.isFinite(w[0]) ? clamp(Math.round(w[0]), 0, 3) : 0, id = String(r.id).slice(0, 16);
    if (lv > 0) L.push({ k: 'wanted', sk: 'w' + id + ':' + Math.floor(now / 300000), x: r.pred.x, y: r.pred.y + 1, z: r.pred.z, m: 1 + 0.4 * (lv - 1) });
    if (r.pres.w === 1) L.push({ k: 'crash', sk: 'x' + id + ':' + Math.floor(now / 120000), x: r.pred.x, y: r.pred.y + 0.8, z: r.pred.z, m: 1.2 }); }
  try { const X = window.__race; if (X) for (const T of X.RC.T) { if (!T.s || T.s.ph !== 1) continue; const R = X.RCR[T.ro]; if (!R || !R.cps || !R.cps.length) continue; const f = R.cps[R.cps.length - 1];
    const near = (x, z) => Math.hypot(x - f.x, z - f.z) < 70;
    for (const q of X.RC.npcs || []) { if (!Number.isFinite(q.s)) continue; const a = X.rcAt(R, q.s, q.lat || 0); if (near(a[0], a[1])) L.push({ k: 'race', sk: 'r' + T.s.rid, x: a[0], y: groundAt(a[0], a[1], 200) + 0.8, z: a[1], m: 1 }); }
    for (const r of NET.rem.values()) if (r.init && r.pred && T.s.ent && T.s.ent.includes(r.id) && near(r.pred.x, r.pred.z)) L.push({ k: 'race', sk: 'r' + T.s.rid, x: r.pred.x, y: r.pred.y + 0.8, z: r.pred.z, m: 1 }); } } catch (err) { /* races optional */ }
  if (UF.trophy && now < UF.trophy.until) L.push({ k: 'fish', sk: UF.trophy.sk, x: P.x, y: P.y + 1.2, z: P.z, m: 1 + 0.5 * (UF.trophy.r - 2) }); else UF.trophy = null;
  for (const q of UF.sub) L.push(q);                       /* test hook */
  return L;
}
const NWV = new T.Vector3(), NWF = new T.Vector3();
function nwGrade(q) {                                      // -> { sc, f, ds, d } (null: not in the frame)
  NWV.set(q.x, q.y, q.z); camera.getWorldDirection(NWF); const dx = q.x - camera.position.x, dy = q.y - camera.position.y, dz = q.z - camera.position.z, d = Math.hypot(dx, dy, dz);
  if (dx * NWF.x + dy * NWF.y + dz * NWF.z <= 0) return null; NWV.project(camera); if (Math.abs(NWV.x) > 1 || Math.abs(NWV.y) > 1 || NWV.z > 1) return null;
  const K = NWKIND[q.k], off = Math.hypot(NWV.x, NWV.y) / Math.SQRT2, f = clamp(1 - Math.max(0, off - 0.06) / 0.6, 0, 1), d1 = K.d[1] * (fiWx() === 'fog' ? 0.6 : 1);
  const ds = d < K.d[0] ? clamp(d / K.d[0], 0, 1) : d <= d1 ? 1 : clamp(1 - (d - d1) / (1.5 * d1), 0, 1);
  return { sc: Math.round((0.55 * f + 0.45 * ds) * 1000) / 1000, f, ds, d };
}
function nwBest() { let best = null; for (const q of nwSubjects()) { const g = nwGrade(q); if (!g || g.sc < 0.15) continue; const v = g.sc * (1 + 0.08 * NWKIND[q.k].r); if (!best || v > best.v) best = { q, g, v }; } return best; }
const nwGr = sc => { let i = 0; for (let j = 0; j < NWGT.length; j++) if (sc >= NWGT[j]) i = j; return i; };
const nwRank = () => { try { return jbRank(jbLoad().rep.photo || 0); } catch (e) { return 1; } };
function nwPay(k, m, sc, sm) { return clamp(Math.round(NWKIND[k].b * m * (0.35 + 0.65 * sc) * sm * jbMult(nwRank())), 200, 15000); }
function nwVal(k, sc, sm) { return clamp(Math.round(NWKIND[k].b * 0.45 * (0.35 + 0.65 * sc) * sm * jbMult(nwRank()) / 10) * 10, 100, 9000); }
function nwAcc() { const o = nwLoad(); if (o.acc && ufNow() >= o.acc.until) { o.acc = null; nwSave(); toast('Your photo assignment ran out'); } return o.acc; }
function nwTake(a) {
  const o = nwLoad(); if (!a || !NWKIND[a.k]) return false; if (o.paid.includes('p:' + a.id)) { toast('You already filed that one'); return false; }
  if (ufNow() >= a.until) return false; o.acc = { id: a.id, k: a.k, m: a.m, until: a.until }; nwSave(); toast('Assignment: ' + NWKIND[a.k].n + ' · P (pad: hold Y) brings up the camera'); return true;
}
function nwDrop() { const o = nwLoad(); if (!o.acc) return; o.acc = null; nwSave(); toast('Assignment dropped'); }
function ufBusy() { return _fiBusy0() || FI.st > 0 || NW.pan || NM.pan || NW.res; }
function nwCamOK() { return started && !ufBusy() && fiOut3() && HP.dead <= 0 && !RIDE && !mapOpen; }
function nwCam(on) {
  if (on && !nwCamOK()) { if (started && !fiOut3()) toast('No photos here'); return false; }
  NW.cam = !!on; NW.camT = 0; document.documentElement.classList.toggle('nwCamOn', !!on); $('nwVf').hidden = !on; $('nwCtl').hidden = !on || !touchMode; if (on) { NW.hintT = 0; nwVfDraw(); } return true;
}
function nwCapture(cap) {                                 // the game camera into a small print (jpeg data url), as msPhoto reads its render target
  try { const W = 384, H = clamp(Math.round(W * innerHeight / Math.max(1, innerWidth)), 160, 520);
    if (!NW.rt || NW.rt.width !== W || NW.rt.height !== H) { if (NW.rt) NW.rt.dispose(); NW.rt = new T.WebGLRenderTarget(W, H); NW.rt.texture.encoding = renderer.outputEncoding; NW.buf = new Uint8Array(W * H * 4); NW.cv = document.createElement('canvas'); NW.cv.width = W; NW.cv.height = H; }
    const prev = renderer.getRenderTarget(); renderer.setRenderTarget(NW.rt); renderer.clear(); renderer.render(scene, camera); renderer.readRenderTargetPixels(NW.rt, 0, 0, W, H, NW.buf); renderer.setRenderTarget(prev);
    const pg = NW.cv.getContext('2d'), img = pg.createImageData(W, H); for (let y = 0; y < H; y++) img.data.set(NW.buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); pg.putImageData(img, 0, 0);
    const cv = document.createElement('canvas'); cv.width = W + 20; cv.height = H + 52; const g = cv.getContext('2d'), F = '"Barlow Condensed", Arial Narrow, sans-serif';
    g.fillStyle = '#f4efe2'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(NW.cv, 10, 10); g.fillStyle = '#1a1a1a'; g.textAlign = 'left'; g.font = '700 18px ' + F; g.fillText('COAST CHRONICLE', 12, H + 32);
    g.textAlign = 'right'; g.font = '600 14px ' + F; g.fillStyle = '#6a6f78'; g.fillText(cap, W + 8, H + 32); return cv.toDataURL('image/jpeg', 0.78);
  } catch (e) { console.error('photo', e); return ''; }
}
function nwShoot() {                                       // grade the frame, keep the print in memory and the photo's record in the save; the card asks what to do with it
  if (!NW.cam) return null; const best = nwBest(), o = nwLoad(), now = ufNow(), acc = nwAcc(); nwCam(false); personSound(P.x, P.z, 0.2, 3000);
  if (!best) { o.pend = null; nwSave(); NW.img = nwCapture('NO STORY'); nwRes(true); return null; }
  const q = best.q, gr = nwGr(best.g.sc), K = NWKIND[q.k], aid = acc && acc.k === q.k && !o.paid.includes('p:' + acc.id) ? acc.id : '';
  o.n++; o.pend = { id: 'f' + o.n.toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36), k: q.k, sk: q.sk, sc: best.g.sc, gr, d: Math.round(best.g.d), r: K.r, val: nwVal(q.k, best.g.sc, q.m), aid, pay: aid ? nwPay(q.k, acc.m, best.g.sc, q.m) : 0, at: now };
  nwSave(); NW.img = nwCapture(K.n.toUpperCase() + ' · ' + NWGR[gr]); nwRes(true); return o.pend;
}
function nwAlbum(w) { if (!NW.img) return; try { const L = msPhotos(); L.unshift({ u: NW.img, w }); try { localStorage.setItem('dd-photos', JSON.stringify(L.slice(0, 4))); } catch (e) { localStorage.setItem('dd-photos', JSON.stringify(L.slice(0, 1))); } } catch (e) { /* the album is full: the photo still counts */ } }
function nwTurnIn() {                                      // once per assignment: the key and the cleared photo are saved, then rep, then the cash
  const o = nwLoad(), p = o.pend; if (!p || !p.aid || !o.acc || o.acc.id !== p.aid || o.paid.includes('p:' + p.aid) || o.shot.includes(p.sk) || ufNow() >= o.acc.until) return 0;
  const pay = clamp(p.pay | 0, 200, 15000), xp = 6 + 3 * p.gr + 2 * p.r, r0 = nwRank(); o.paid.push('p:' + p.aid); o.shot.push(p.sk); o.pend = null; o.acc = null; nwSave();
  const j = jbLoad(); j.rep.photo = Math.min(1e6, (j.rep.photo || 0) + xp); jbSave(); addCash(pay); nwAlbum('Press · ' + NWKIND[p.k].n);
  const r1 = nwRank(); toast('Filed: ' + NWKIND[p.k].n + ' (' + NWGR[p.gr] + ') · ' + $$(pay) + ' · +' + xp + ' rep'); if (r1 > r0) setTimeout(() => toast('Photo rank ' + r1 + '! Pay ×' + jbMult(r1).toFixed(2)), 1600);
  personSound(P.x, P.z, 0.3, 2600); return pay;
}
function nwKeep() {                                        // into the haul (k 'photo'), once per subject; the save first, then the item
  const o = nwLoad(), p = o.pend; if (!p || o.shot.includes(p.sk)) return null; if (HAUL.slots() >= HAUL.CAP) { toast('Your haul is full'); return null; }
  o.shot.push(p.sk); o.pend = null; nwSave();
  const id = haulAdd({ k: 'photo', t: p.k, n: 'Photo · ' + NWKIND[p.k].n + ' · ' + NWGR[p.gr], r: p.r, val: p.val, src: 'press' }); nwAlbum('Press · ' + NWKIND[p.k].n);
  if (id) toast('Kept: ' + NWKIND[p.k].n + ' photo (' + $$(p.val) + '). Night market buyers pay more'); return id;
}
function nwDiscard() { const o = nwLoad(); o.pend = null; nwSave(); nwRes(false); }
/* ── the night market ── */
function nmNightness() { const a = (tod - 0.25) * TAU, x = Math.cos(a), y = Math.sin(a) * 0.9, l = Math.hypot(x, y, 0.45); return 1 - sstep(-0.12, 0.1, y / l); }
const nmOpen = () => nmNightness() >= 0.5;
const nmNight = ms => Math.floor(ms / NMDAY);
function nmSpots() {                                       // by the docks at both harbours, and under highway bridges on dry ground: static world functions only
  if (NM.spots) return NM.spots; const out = [];
  for (const [id, nm] of [['harbourN', 'North Harbour'], ['harbourS', 'South Harbour']]) { const p = POI.find(q => q.id === id); if (!p) continue; const s = Math.sign(p.z) || 1; let c = 0;
    for (const [dx, dz, w] of [[32, -22, 'east docks'], [30, -30, 'east docks'], [-30, -40, 'container yard'], [44, -40, 'east docks'], [-46, -30, 'container yard'], [-40, -52, 'container yard']]) { const x = p.x + dx, z = p.z + s * dz, t = terrainH(x, z, 5);
      if (c >= 2 || out.some(q => Math.hypot(q.x - x, q.z - z) < 30)) continue;
      if (t > 0.6 && t < p.h + 4 && [[9, 0], [-9, 0], [0, 9], [0, -9]].every(d => Math.abs(terrainH(x + d[0], z + d[1], 5) - t) < 1.6)) { out.push({ x, z, nm: nm + ' ' + w, yaw: Math.atan2(p.z - z, p.x - x) }); c++; } } }   /* the entrance faces the harbour */
  NM.spots = out; return out;
}
function nmSpotOf(nid) { const L = nmSpots(); return L.length ? L[fiHash(nid, 6061) % L.length] : null; }
function nmPrices(nid) {                                   // { fish: { m, who }, ... } for the night (1.2..2.0, seeded by the night)
  const R = fiRng(fiHash(nid, 6060)), o = {}, used = new Set();
  for (const [c] of NMCATS) { let w = Math.floor(R() * NMBUY.length); for (let t = 0; used.has(w) && t < 8; t++) w = (w + 1) % NMBUY.length; used.add(w); o[c] = { m: Math.round((1.2 + 0.8 * R()) * 100) / 100, who: NMBUY[w] }; }
  return o;
}
function nmGround(x, z) { return groundAt(x, z, terrainH(x, z, 5) + 2); }
function nmDispose() { for (const k of ['mesh', 'glow', 'sign']) { const m = NM[k]; if (!m) continue; scene.remove(m); m.geometry.dispose(); if (k !== 'mesh') { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } NM[k] = null; } NM.stalls = []; }
function nmBuild(sp) {
  nmDispose(); NM.spot = sp; if (!sp) return; const b = new GB(), gl = new GB(), wood = C('#7a5532'), dk = C('#2e2a26'), cloth = ['#7d3cbf', '#2f7fbf', '#2a9d55', '#c8463a', '#d9a23a'];
  const cx = sp.x, cz = sp.z, yc = nmGround(cx, cz), lamps = [];
  for (let i = 0; i < 5; i++) { const th = sp.yaw + Math.PI * (0.35 + i * 0.325), sx = cx + Math.cos(th) * 8, sz = cz + Math.sin(th) * 8, y = nmGround(sx, sz), ux = -Math.sin(th), uz = Math.cos(th), rx = Math.cos(th), rz = Math.sin(th), col = C(cloth[i]);
    b.obox(sx, y, y + 1.0, sz, ux, uz, 1.5, 0.5, wood); b.obox(sx + rx * 0.9, y + 2.45, y + 2.6, sz + rz * 0.9, ux, uz, 1.75, 1.05, col);
    for (const g of [-1, 1]) b.obox(sx + ux * g * 1.45 + rx * 0.9, y, y + 2.5, sz + uz * g * 1.45 + rz * 0.9, ux, uz, 0.06, 0.06, dk);
    b.obox(sx + rx * 1.1, y, y + 1.05, sz + rz * 1.1, ux, uz, 0.22, 0.16, C('#2b3440')); b.obox(sx + rx * 1.1, y + 1.05, y + 1.65, sz + rz * 1.1, ux, uz, 0.25, 0.15, col); b.obox(sx + rx * 1.1, y + 1.65, y + 1.92, sz + rz * 1.1, ux, uz, 0.12, 0.12, C('#d9a47a'));
    const goods = [['#9fb3c8', '#c9d0d8', '#e2b33c'], ['#8a9098', '#c9a24a', '#b87333'], ['#7fe8ff', '#8dff7a', '#ffd23a'], ['#f4efe2', '#e9e6dc', '#c9d0d8'], ['#e2483a', '#ffd23a', '#e9a23a']][i];
    for (let j = 0; j < 3; j++) { const o = (j - 1) * 0.8; if (i === 2) gl.obox(sx + ux * o, y + 1.0, y + 1.3, sz + uz * o, ux, uz, 0.15, 0.15, C(goods[j])); else b.obox(sx + ux * o, y + 1.0, y + 1.2, sz + uz * o, ux, uz, 0.3, 0.22, C(goods[j])); }
    for (const g of [-1, 1]) lamps.push([sx + ux * g * 1.6 - rx * 0.1, y + 2.4, sz + uz * g * 1.6 - rz * 0.1]);
    gl.obox(sx - rx * 0.15, y + 2.3, y + 2.42, sz - rz * 0.15, ux, uz, 1.7, 0.04, col);
    NM.stalls.push({ x: sx, z: sz, y, c: i < 4 ? NMCATS[i][0] : 'food' }); }
  const warm = [C('#ffd27a'), C('#ff9f5a'), C('#fff0b8'), C('#ff6ad5'), C('#7fe8ff')];
  for (let i = 0; i < lamps.length; i++) { const a = lamps[i], q = lamps[(i + 1) % lamps.length]; if (i % 2 === 0 && i + 1 < lamps.length) continue;
    for (let j = 0; j <= 6; j++) { const f = j / 6, x = a[0] + (q[0] - a[0]) * f, z = a[2] + (q[2] - a[2]) * f, y = a[1] + (q[1] - a[1]) * f - 0.9 * Math.sin(f * Math.PI); gl.box(x - 0.09, x + 0.09, y - 0.09, y + 0.09, z - 0.09, z + 0.09, warm[(i + j) % warm.length]); } }
  for (const a of lamps) gl.box(a[0] - 0.14, a[0] + 0.14, a[1] - 0.2, a[1] + 0.1, a[2] - 0.14, a[2] + 0.14, warm[0]);
  const ex = cx + Math.cos(sp.yaw) * 10.5, ez = cz + Math.sin(sp.yaw) * 10.5, ey = nmGround(ex, ez), ux = -Math.sin(sp.yaw), uz = Math.cos(sp.yaw);
  for (const g of [-1, 1]) b.obox(ex + ux * g * 2.9, ey, ey + 4.2, ez + uz * g * 2.9, ux, uz, 0.1, 0.1, dk);
  const m = new T.Mesh(b.geo(), propMat); m.castShadow = false; m.receiveShadow = true; scene.add(m); NM.mesh = m;
  const g2 = new T.Mesh(gl.geo(), new T.MeshBasicMaterial({ vertexColors: true })); g2.castShadow = g2.receiveShadow = false; scene.add(g2); NM.glow = g2;
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const g = cv.getContext('2d'); g.fillStyle = '#1b0f2a'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#ff6ad5'; g.lineWidth = 6; g.strokeRect(5, 5, 502, 86);
  g.fillStyle = '#ffd27a'; g.font = '700 58px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('NIGHT MARKET', 256, 50, 480);
  const sg = new T.Mesh(new T.PlaneGeometry(5.6, 1.05), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), side: T.DoubleSide })); sg.position.set(ex, ey + 3.7, ez); sg.rotation.y = Math.PI / 2 - sp.yaw; sg.castShadow = false; scene.add(sg); NM.sign = sg;
}
function nmStep() {
  const nid = nmNight(ufNow()), sp = nmSpotOf(nid), key = sp ? nid + ':' + sp.x + ':' + sp.z : '';
  const open = nmOpen() && fiOut3() && !!sp, near = open && Math.hypot(sp.x - camera.position.x, sp.z - camera.position.z) < 500;
  if (near && (!NM.mesh || NM.key !== sp.x + ':' + sp.z)) { NM.key = sp.x + ':' + sp.z; nmBuild(sp); }
  for (const k of ['mesh', 'glow', 'sign']) if (NM[k]) NM[k].visible = near;
  if (!near && NM.mesh && Math.hypot(NM.spot.x - P.x, NM.spot.z - P.z) > 900) nmDispose(), NM.key = '';
  if (NM.pan && !nmHere()) { nmPanel(false); toast(nmOpen() ? 'You left the market' : 'The night market is packing up'); }
  return key;
}
function nmHere() { const sp = nmSpotOf(nmNight(ufNow())); return !!sp && nmOpen() && fiOut3() && Math.hypot(P.x - sp.x, P.z - sp.z) < 14; }
function nmMult(it) { const pr = nmPrices(nmNight(ufNow()))[it.k]; return pr ? pr.m : 0; }
function nmCan() { return nmHere() && !_fiBusy0() && !(FI.st > 0); }   /* sales only at the stalls, after dark, and not mid-job, mid-race or with the rod out */
function nmSell(id) { if (!nmCan()) return 0; const it = haulList().find(q => q.id === id); if (!it) return 0; const m = nmMult(it); if (!(m > 0)) return 0; return haulSellAt(id, m, 'night'); }
function nmSellSet(s) {                                    // the five pieces of a complete set, each at the night's artifact price x1.5 (each still pays once by its id)
  if (!nmCan()) return 0; const h = ufHeld(s); if (h.size < 5) return 0; const m = Math.min(5, nmPrices(nmNight(ufNow())).ufo.m * UFSETX); let t = 0;
  for (const id of h.values()) t += haulSellAt(id, m, 'night');
  if (t > 0) { const o = ufLoad(); o.sold[s]++; ufSave(); toast('Sold the ' + UFSETS[s].n + ' set for ' + $$(t) + ' (set bonus ×' + UFSETX + ')'); personSound(P.x, P.z, 0.4, 2800); }
  return t;
}
function nmSellAll() { if (!nmCan()) return 0; let t = 0, c = 0; for (let s = 0; s < UFSETS.length; s++) if (ufHeld(s).size === 5) { t += nmSellSet(s); c += 5; }
  for (const it of haulList()) { if (!NMCATS.some(q => q[0] === it.k)) continue; const a = nmSell(it.id); if (a > 0) { t += a; c++; } }
  if (c) toast('Sold ' + c + ' items for ' + $$(t)); return t; }
/* ── prompts ── */
const _fiBusy0 = fiBusy;
{ fiBusy = function () { return _fiBusy0() || NW.cam || NW.pan || NM.pan || NW.res; }; }   /* no fishing prompt behind our panels or the viewfinder */
{ const _fy = fiYield; fiYield = function () { return !!UF.act || _fy(); }; }               /* fish yields to the newsstand and the market (we do not yield back: no flicker) */
const UFPROMPTS = ['ocAct', 'shopP', 'casP', 'atmP', 'gateP', 'safeP', 'homeP', 'moonP', 'atkP', 'venP', 'camP', 'jbP', 'rcP'];
function ufYield() {
  try { if (window.__jobs && window.__jobs.JB.act) return true; if (window.__race && window.__race.RC.act) return true; } catch (e) { /* optional */ }
  if (OC.near || SHOPNEAR) return true; if (FI.act && FI.act.k !== 'fish') return true;
  for (const id of UFPROMPTS) { const el = $(id); if (el && !el.hidden && el.style.display !== 'none') return true; } return false;
}
function ufPrompt() {
  let act = null; const sl = Math.hypot(P.vx, P.vz);
  if (!ufBusy() && !NW.cam && !ufYield() && fiOut3() && (CAR.foot || (jbGround() && sl < 4))) {
    const k = nwKiosk(); if (Math.hypot(P.x - k.x, P.z - k.z) < (CAR.foot ? 3.4 : 7)) act = { k: 'news', t: 'Newsstand · photo assignments' };
    else if (nmHere() && NM.mesh) act = { k: 'market', t: 'Night market' };
  }
  UF.act = act; const b = $('ufP'); b.hidden = !act || mapOpen; if (act && !b.hidden) { const t = act.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; }
}
function ufDo() { const a = UF.act; if (!a || ufBusy()) return false; if (a.k === 'news') { nwPanel(true); return true; } if (a.k === 'market') { nmPanel(true); return true; } return false; }
/* ── panels: assignments, the photo card, the market (one focus list each, like the Haul panel) ── */
function ufPanOpen() { return NW.pan || NM.pan || NW.res; }
function ufPanPrep() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false; }
function nwPanel(on) { NW.pan = !!on; $('nwPan').hidden = !on; NW.sig = ''; if (on) { if (NW.cam) nwCam(false); ufPanPrep(); NW.fi = 0; ufPanDraw(); } }
function nmPanel(on) { NM.pan = !!on; $('nmPan').hidden = !on; NM.sig = ''; if (on) { if (NW.cam) nwCam(false); ufPanPrep(); NM.fi = 0; ufPanDraw(); } }
function nwRes(on) { NW.res = !!on; $('nwRes').hidden = !on; NW.sig = ''; if (on) { ufPanPrep(); NW.fi = 0; ufPanDraw(); } else NW.img = ''; }
function ufBtn(txt, fn, cls, dis) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fiB' + (cls ? ' ' + cls : ''); b.textContent = txt; if (dis) b.disabled = true; b.addEventListener('click', ev => { ev.stopPropagation(); fn(); NW.sig = NM.sig = ''; ufPanDraw(); }); return b; }
const ufMk = (box, tag, cls, txt) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt !== undefined) el.textContent = txt; box.appendChild(el); return el; };
const ufLeft = ms => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
function ufPanDraw() {
  const now = ufNow();
  if (NW.res) { const o = nwLoad(), p = o.pend, acc = o.acc, sig = JSON.stringify([p, acc && acc.id, NW.img.length, haulSlots()]); if (sig !== NW.sig) { NW.sig = sig; const box = $('nwRB'); box.textContent = '';
      const im = $('nwImg'); if (NW.img) { if (im.src !== NW.img) im.src = NW.img; im.hidden = false; } else im.hidden = true;
      if (!p) { ufMk(box, 'div', 'fiH', 'No story'); ufMk(box, 'div', 'fiI', 'Nothing newsworthy in the frame: a crash, the UFO, a wanted driver, a race finish or a rare catch. Centre it and mind the distance.'); const r = ufMk(box, 'div', 'fiRow'); r.appendChild(ufBtn('Discard', () => nwDiscard(), 'sec')); }
      else { const K = NWKIND[p.k], dup = o.shot.includes(p.sk); ufMk(box, 'div', 'fiH', K.n + ' · grade ' + NWGR[p.gr]); ufMk(box, 'div', 'fiI', Math.round(p.sc * 100) + '% · ' + p.d + ' m · ' + ['', 'uncommon', 'rare', 'very rare', 'once in a blue moon'][p.r] + (dup ? ' · the desk already has this story' : ''));
        const r = ufMk(box, 'div', 'fiRow'); const can = !!(p.aid && acc && acc.id === p.aid && !dup && !o.paid.includes('p:' + p.aid) && now < acc.until);
        if (p.aid || (acc && acc.k === p.k)) r.appendChild(ufBtn('Turn in · ' + $$(p.pay), () => { if (nwTurnIn() > 0) nwRes(false); }, '', !can));
        r.appendChild(ufBtn('Keep · ' + $$(p.val), () => { if (nwKeep()) nwRes(false); }, 'sec', dup || haulSlots() >= HAUL.CAP)); r.appendChild(ufBtn('Discard', () => nwDiscard(), 'sec'));
        if (!p.aid) ufMk(box, 'div', 'fiI', acc ? 'Your assignment is a ' + NWKIND[acc.k].n.toLowerCase() + ': keep this one to sell at the night market.' : 'No assignment for it: keep it to sell at the night market, or take an assignment at the newsstand.'); }
      ufFocus('nwRes', NW, 0); } }
  if (NW.pan) { const o = nwLoad(), acc = nwAcc(), bd = nwBoard(now), sig = JSON.stringify([acc, bd.map(a => a.id), o.paid.slice(-6), nwRank(), Math.floor(now / 10000)]); if (sig !== NW.sig) { NW.sig = sig; const box = $('nwB'); box.textContent = '';
      const r = nwRank(); ufMk(box, 'div', 'fiI', 'Photo rank ' + r + ' · pay ×' + jbMult(r).toFixed(2) + ' · Camera: ' + (touchMode ? 'the Camera button' : GP.pad ? 'hold Y' : 'P') + ', then ' + (touchMode ? 'Shoot' : GP.pad ? 'A' : 'Space or F'));
      if (acc) { ufMk(box, 'div', 'fiH', 'On assignment: ' + NWKIND[acc.k].n + ' · ' + ufLeft(acc.until - now) + ' left'); const rw = ufMk(box, 'div', 'fiRow'); rw.appendChild(ufBtn('Drop it', () => nwDrop(), 'sec')); }
      ufMk(box, 'div', 'fiH', 'Assignments · new ones in ' + ufLeft(NWWIN - now % NWWIN)); const ul = ufMk(box, 'ul', 'fiL');
      for (const a of bd) { const K = NWKIND[a.k], done = o.paid.includes('p:' + a.id), li = document.createElement('li'), dot = document.createElement('i'), nm = document.createElement('span'), v = document.createElement('b');
        dot.style.background = FIRCOL[K.r]; nm.textContent = K.n + (a.k === 'ufo' ? ' · ' + ufWhen(now) : ''); v.textContent = 'to ' + $$(nwPay(a.k, a.m, 1, a.k === 'fish' ? 2 : a.k === 'wanted' ? 1.8 : 1)); li.append(dot, nm, v);
        li.appendChild(ufBtn(done ? 'Filed' : acc && acc.id === a.id ? 'Taken' : 'Take', () => nwTake(a), 'sm', done || (acc && acc.id === a.id))); ul.appendChild(li); }
      ufMk(box, 'div', 'fiI fiFt', 'Crash scenes: any wreck. UFO: the saucer and its beam. Wanted: another player with stars. Race finish: racers near the line. Rare catch: land a rare fish, put the rod away, then shoot yourself with it (60 s).');
      ufFocus('nwPan', NW, 0); } }
  if (NM.pan) { const nid = nmNight(now), pr = nmPrices(nid), sp = nmSpotOf(nid), L = haulList().filter(q => NMCATS.some(c => c[0] === q.k)), sets = UFSETS.map((S, s) => ufHeld(s).size), sig = JSON.stringify([nid, L.map(q => q.id), MONEY.v]);
    if (sig !== NM.sig) { NM.sig = sig; const box = $('nmB'); box.textContent = ''; $('nmT').textContent = 'Night market · ' + (sp ? sp.nm : '');
      const g = ufMk(box, 'div', 'nmBuy'); for (const [c, nm] of NMCATS) { const d = ufMk(g, 'div', 'nmBy'); ufMk(d, 'b', '', nm + ' ×' + pr[c].m.toFixed(2)); ufMk(d, 'small', '', pr[c].who); }
      for (let s = 0; s < UFSETS.length; s++) if (sets[s] === 5) { const t = [...ufHeld(s).values()].reduce((a, id) => { const it = L.find(q => q.id === id); return a + (it ? Math.round(haulValue(it) * Math.min(5, pr.ufo.m * UFSETX)) : 0); }, 0);
        const rw = ufMk(box, 'div', 'fiRow'); rw.appendChild(ufBtn('Sell the ' + UFSETS[s].n + ' set · ' + $$(t), () => nmSellSet(s))); }
      if (!L.length) ufMk(box, 'div', 'fiI', 'Nothing to sell. Buyers here take fish, salvage, UFO artifacts and press photos.');
      const ul = ufMk(box, 'ul', 'fiL');
      for (const it of L) { const li = document.createElement('li'), dot = document.createElement('i'), nm = document.createElement('span'), v = document.createElement('b'), off = Math.round(haulValue(it) * pr[it.k].m);
        dot.style.background = it.k === 'ufo' ? (UFSETS.find(S => it.t.startsWith(S.id + '-')) || UFSETS[0]).col : FIRCOL[it.r]; nm.textContent = it.n; v.textContent = $$(off); li.append(dot, nm, v); const id = it.id;
        li.appendChild(ufBtn('Sell', () => { const p = nmSell(id); if (p) { toast('Sold for ' + $$(p)); personSound(P.x, P.z, 0.3, 2600); } }, 'sm')); ul.appendChild(li); }
      if (L.length > 1) { const tot = L.reduce((a, q) => a + Math.round(haulValue(q) * pr[q.k].m), 0), rw = ufMk(box, 'div', 'fiRow'); rw.appendChild(ufBtn('Sell everything · from ' + $$(tot), () => nmSellAll())); }
      ufMk(box, 'div', 'fiI fiFt', 'Prices change every night. Sets: ' + UFSETS.map((S, s) => S.n + ' ' + sets[s] + '/5').join(' · '));
      ufFocus('nmPan', NM, 0); } }
}
function ufWhen(now) { const e = UF.ev; if (e && ufOn(e, now)) return 'now, over ' + e.nm; const n = ufNext(now); return 'next in ' + ufLeft(n.a - now); }
function ufFocL(id) { return [...$(id).querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null); }
function ufFocus(id, S, d) { const L = ufFocL(id); if (!L.length) return; S.fi = ((S.fi + d) % L.length + L.length) % L.length; L.forEach((b, i) => b.classList.toggle('foc', i === S.fi)); try { L[S.fi].scrollIntoView({ block: 'nearest' }); } catch (e) { /* optional */ } }
function ufTop() { return NW.res ? ['nwRes', NW] : NW.pan ? ['nwPan', NW] : NM.pan ? ['nmPan', NM] : null; }
function ufNav(d) { const t = ufTop(); if (t) ufFocus(t[0], t[1], d); }
function ufClick() { const t = ufTop(); if (!t) return; const b = ufFocL(t[0])[t[1].fi]; if (b) b.click(); }
function ufClose() { if (NW.res) nwDiscard(); else if (NW.pan) nwPanel(false); else if (NM.pan) nmPanel(false); }
/* ── the viewfinder ── */
function nwVfDraw() {
  const b = nwBest(), acc = nwLoad().acc, now = ufNow(); NW.best = b; let t = 'Nothing newsworthy in view', c = '';
  if (b) { const K = NWKIND[b.q.k], g = b.g; t = K.n + ' · ' + Math.round(g.d) + ' m · ' + (g.f < 0.6 ? 'centre it' : g.d < K.d[0] ? 'back off' : g.ds < 0.9 ? 'get closer' : 'good shot') + ' · ' + NWGR[nwGr(g.sc)]; c = g.sc >= 0.75 ? 'ok' : 'mid'; }
  const T1 = $('nwVfT'); if (T1.textContent !== t) T1.textContent = t; $('nwVf').className = c;
  const a = acc ? 'Assignment: ' + NWKIND[acc.k].n + ' · ' + ufLeft(acc.until - now) : 'No assignment: photos can still be kept and sold'; const A1 = $('nwVfA'); if (A1.textContent !== a) A1.textContent = a;
  const h = touchMode ? 'Shoot · Close' : GP.pad ? 'A shoot · B close' : 'Space / F shoot · Esc close'; const H1 = $('nwVfH'); if (H1.textContent !== h) H1.textContent = h;
}
/* ── the map: the UFO site, the newsstand, the market at night ── */
function ufMap(g, k, labels) {
  const now = ufNow(), e = UF.ev, F = (12 / k) + 'px sans-serif';
  if (e) { const on = ufOn(e, now), o = ufLoad(), left = e.drops.filter(d => now >= d.t && !o.got.includes(ufKey(e, d))).length;
    if (on || left) { g.beginPath(); g.arc(mpx(e.x), mpy(e.z), Math.max(30 / MS, 7 / k), 0, TAU); g.lineWidth = 2.5 / k; g.strokeStyle = on ? '#9dffcf' : '#5fd8a8'; g.setLineDash(on ? [] : [4 / k, 3 / k]); g.stroke(); g.setLineDash([]);
      if (labels) { g.font = F; g.fillStyle = '#c8ffe6'; g.fillText(on ? 'UFO!' : 'UFO site · ' + left + ' artifact' + (left === 1 ? '' : 's'), mpx(e.x) + 10 / k, mpy(e.z) + 4 / k); } } }
  const kk = nwKiosk(); g.fillStyle = '#c8463a'; g.fillRect(mpx(kk.x) - 4 / k, mpy(kk.z) - 4 / k, 8 / k, 8 / k); g.lineWidth = 1.5 / k; g.strokeStyle = '#0e161e'; g.strokeRect(mpx(kk.x) - 4 / k, mpy(kk.z) - 4 / k, 8 / k, 8 / k);
  if (labels) { g.font = F; g.fillStyle = '#ffd0c8'; g.fillText('Newsstand', mpx(kk.x) + 7 / k, mpy(kk.z) + 4 / k); }
  if (nmOpen()) { const sp = nmSpotOf(nmNight(now)); if (sp) { g.beginPath(); g.arc(mpx(sp.x), mpy(sp.z), 6 / k, 0, TAU); g.fillStyle = '#ff6ad5'; g.fill(); g.lineWidth = 1.5 / k; g.strokeStyle = '#0e161e'; g.stroke(); if (labels) { g.font = F; g.fillStyle = '#ffc8ef'; g.fillText('Night market', mpx(sp.x) + 9 / k, mpy(sp.z) + 4 / k); } } }
}
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (UF.ready && (MAPW || fiOut3())) ufMap(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
/* ── the Jobs panel: photo jobs are live (the row is redrawn here; the panel's own lines are untouched) ── */
function nwJobRow() {
  const L = $('jbL'); if (!L) return; const i = JBJOBS.findIndex(q => q[0] === 'photo'), li = L.children[i]; if (!li) return; const xp = jbLoad().rep.photo || 0, r = jbRank(xp), nx = r < 10 ? JBREPT[r] : null, acc = nwLoad().acc;
  li.className = ''; li.textContent = ''; const h = document.createElement('div'); h.className = 'jbN'; h.textContent = 'Photo jobs · rank ' + r + ' · ×' + jbMult(r).toFixed(2); li.appendChild(h);
  const bar = document.createElement('u'), fill = document.createElement('s'); fill.style.width = (nx ? Math.round(100 * (xp - JBREPT[r - 1]) / (nx - JBREPT[r - 1])) : 100) + '%'; bar.appendChild(fill); li.appendChild(bar);
  const s = document.createElement('div'); s.className = 'jbS'; s.textContent = (nx ? xp + ' / ' + nx + ' rep to rank ' + (r + 1) : xp + ' rep · top rank') + ' · ' + (acc ? 'on: ' + NWKIND[acc.k].n : 'the newsstand downtown, or here'); li.appendChild(s);
  const b = document.createElement('button'); b.type = 'button'; b.id = 'nwJb'; b.className = 'jbB'; b.textContent = 'Assignments'; b.style.cssText = 'min-height:36px;padding:4px 12px;font-size:13px;margin-top:4px';
  b.addEventListener('click', ev => { ev.stopPropagation(); jbPanel(false); nwPanel(true); }); li.appendChild(b);
}
{ const _jp = jbPanel; jbPanel = function (on) { const v = _jp(on); try { if (on) nwJobRow(); } catch (e) { /* the jobs panel must open */ } return v; }; }
/* ── other prompts keep quiet while the viewfinder or one of our panels is up ── */
{ const _jf = jbFrame; jbFrame = function (dt) { const r = _jf(dt); try { if (NW.cam || ufPanOpen()) { JB.act = null; $('jbP').hidden = true; } } catch (e) { /* jobs must run */ } return r; }; }
{ const _rf = rcFrame; rcFrame = function (dt) { const r = _rf(dt); try { if (NW.cam || ufPanOpen()) { const X = window.__race; if (X) X.RC.act = null; const b = $('rcP'); if (b) b.hidden = true; } } catch (e) { /* races must run */ } return r; }; }
{ const _fl = fiLanded; fiLanded = function (ok, why) { const r = _fl(ok, why); try { const q = FI.res; if (ok && q && q.ok && q.r >= 2 && q.id) { UF.trophy = { sk: 'f' + q.id, r: q.r, until: ufNow() + 60000 }; setTimeout(() => toast('A ' + FIRAR[q.r].toLowerCase() + ' catch! Put the rod away and take its photo (P) within a minute'), 2400); } } catch (e) { /* optional */ } return r; }; }
/* ── input: the pad (hold Y: camera, a tap of Y still changes the view; D-pad down stays crouch/back-to-road; in the viewfinder A shoots, B closes; in our panels the D-pad moves, A picks, B closes) ── */
{ const _ri = readInput; readInput = function (dt) {
  if (!UF.ready || !started) return _ri(dt);
  const gp = gpPick(); if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !UF.gpPrev[i], sup = [];
    if (ufPanOpen()) { if (ed(12) || ed(14)) ufNav(-1); if (ed(13) || ed(15)) ufNav(1); if (ed(0)) ufClick(); if (ed(1)) ufClose(); sup.push(0, 1, 2, 3, 12, 13, 14, 15); }
    else if (NW.cam) { if (ed(0)) nwShoot(); else if (ed(1) || ed(3)) nwCam(false); sup.push(0, 1); if (B(3)) UF.yHold = true; }
    else if (UF.yT != null) { if (B(3)) { UF.yT += dt; sup.push(3); if (UF.yT >= 0.45) { UF.yT = null; UF.yHold = true; nwCam(true); } } else { UF.yT = null; nextCam(); } }   /* a tap: the base's view change, on release */
    else if (ed(3) && !PLACE.on && !CAR.plane && !CAR.sjet && !onMoon(P.x) && !(VCH.on && VCH.on.id === 'club') && nwCamOK()) { UF.yT = 0; sup.push(3); }
    else if (ed(12) && UF.act && !ufBusy()) { ufDo(); sup.push(12); UF.padT = performance.now(); }
    else if (ed(0) && window.__jobs && window.__jobs.JB.pan) { jbPanel(false); nwPanel(true); sup.push(0); }
    if (UF.yHold) { if (B(3)) sup.push(3); else UF.yHold = false; }   /* the hold that opened or closed the camera is not also a view change */
    UF.gpPrev = gp.buttons.map((q, i) => B(i)); for (const i of sup) if (B(i)) gpPrev[i] = true;
  } else { UF.gpPrev = []; UF.yT = null; UF.yHold = false; }
  if (ufPanOpen()) { inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; return; }
  _ri(dt);
  if (NW.cam) { inp.jump = 0; inp.hb = 0; }
}; }
{ const _mh = msHorn; msHorn = function () { if (UF.act || ufPanOpen() || performance.now() - (UF.padT || -1e9) < 400) return; return _mh(); }; }   /* D-pad up at our prompts is not the horn */
/* ── the per-frame step ── */
function ufFrame(dt) {
  UF.age += dt; if (!started) { $('ufP').hidden = true; $('nwCamB').hidden = true; return; }
  UF.ready = true; if (!UF.boot) { UF.boot = true; ufLoad(); const o = nwLoad(); if (o.pend) { NW.img = ''; nwRes(true); } }
  ufStep(dt); nmStep(); ufPrompt();
  if (NW.cam) { if (!nwCamOK()) nwCam(false); else if ((NW.camT -= dt) <= 0) { NW.camT = 0.15; nwVfDraw(); } }
  const cb = $('nwCamB'); cb.hidden = !touchMode || NW.cam || !nwCamOK() || !!UF.act;
  if (ufPanOpen() && (UF.uiT -= dt) <= 0) { UF.uiT = 0.5; ufPanDraw(); }
  ufDraw();
}
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { ufFrame(dt); } catch (e) { UF.errs++; if (UF.errs < 4) console.error('ufo', e); } }; }
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'ufCss';
  css.textContent = '#ufP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#0e161e;background:#9dffcf;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}#ufP[hidden]{display:none}html.menuOn #ufP,html.menuOn #nwCamB,html.menuOn #nwCtl{display:none!important}'
    + '#nwCamB{position:fixed;right:max(16px,env(safe-area-inset-right,0px));top:calc(50% + 30px);z-index:5;min-width:56px;height:44px;padding:0 12px;border-radius:22px;border:1px solid rgba(255,255,255,.35);background:rgba(14,22,30,.72);color:#fff;font:700 15px var(--display,sans-serif);letter-spacing:.06em;text-transform:uppercase;touch-action:manipulation}#nwCamB[hidden]{display:none}#nwCamB:active{background:#2f7fbf}'
    + '@media (orientation:landscape) and (max-height:520px){#nwCamB{right:auto;left:max(16px,env(safe-area-inset-left,0px));top:auto;bottom:calc(140px + env(safe-area-inset-bottom,0px))}}html.uiPanel #nwCamB{display:none}'
    + '#nwVf{position:fixed;inset:0;pointer-events:none;z-index:7;--vc:#f2f2ee}#nwVf[hidden]{display:none}#nwVf.ok{--vc:#5cff8a}#nwVf.mid{--vc:#ffd23a}'
    + '#nwVf i{position:absolute;width:44px;height:44px;border:3px solid var(--vc);opacity:.9}#nwVf .a{left:12%;top:16%;border-right:0;border-bottom:0}#nwVf .b{right:12%;top:16%;border-left:0;border-bottom:0}#nwVf .c{left:12%;bottom:18%;border-right:0;border-top:0}#nwVf .d{right:12%;bottom:18%;border-left:0;border-top:0}'
    + '#nwVf u{position:absolute;left:50%;top:50%;width:38px;height:38px;margin:-19px 0 0 -19px;border:2px solid var(--vc);border-radius:50%;opacity:.85}#nwVf u::after{content:"";position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;background:var(--vc);border-radius:50%}'
    + '#nwVf div{position:absolute;left:50%;transform:translateX(-50%);max-width:calc(100vw - 32px);box-sizing:border-box;background:rgba(14,22,30,.82);color:#e9e6dc;border-radius:6px;padding:4px 10px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '#nwVfT{top:calc(16% + 10px);font:700 15px var(--display);letter-spacing:.06em;text-transform:uppercase;color:var(--vc)!important}#nwVfA{top:calc(16% + 42px);font-size:12px;opacity:.9}#nwVfH{bottom:calc(18% + 10px);font-size:12px;opacity:.85}.is-touch #nwVfH{display:none}'
    + '#nwVf b{position:absolute;left:12%;right:12%;top:16%;bottom:18%;border:1px solid rgba(255,255,255,.18)}'
    + '#nwCtl{position:fixed;left:50%;bottom:calc(18% - 56px);transform:translateX(-50%);display:flex;gap:10px;z-index:8;pointer-events:auto}#nwCtl[hidden]{display:none}#nwCtl button{font:700 16px var(--display);letter-spacing:.08em;text-transform:uppercase;border:0;border-radius:8px;min-height:52px;min-width:88px;padding:8px 14px;cursor:pointer;touch-action:manipulation}#nwShoot{background:#5cff8a;color:#0e161e;min-width:132px!important}#nwX{background:#3a4450;color:#e9e6dc}'
    + '@media (max-height:520px){#nwVf .a,#nwVf .b{top:20%}#nwVf b{top:20%;bottom:22%}#nwVf .c,#nwVf .d{bottom:22%}#nwVfT{top:calc(20% + 6px);font-size:13px}#nwVfA{display:none}#nwCtl{bottom:8px}#nwCtl button{min-height:46px}}'
    + '@media (orientation:portrait){.is-touch #nwCtl{left:auto;right:max(16px,env(safe-area-inset-right,0px));transform:none;bottom:calc(28px + env(safe-area-inset-bottom,0px))}}html.nwCamOn #mini,html.nwCamOn.is-touch #pad,html.nwCamOn.is-touch #qbar,html.nwCamOn.is-touch #wbar,html.nwCamOn.is-touch #tExit,html.nwCamOn.is-touch #tMorph{visibility:hidden!important}'
    + '#nwPan,#nmPan,#nwRes{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(440px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.95);border:1px solid #9dffcf;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif);scroll-padding-bottom:64px}'
    + '#nmPan{border-color:#ff6ad5}#nwRes{border-color:#f4efe2}#nwPan[hidden],#nmPan[hidden],#nwRes[hidden]{display:none}#nwPan .fiT{color:#9dffcf}#nmPan .fiT{color:#ff6ad5}#nwRes .fiT{color:#f4efe2}#nwB,#nmB,#nwRB{display:flex;flex-direction:column;gap:7px}'
    + '#nwImg{display:block;max-width:100%;max-height:min(34vh,300px);margin:0 auto;border-radius:3px;box-shadow:0 4px 12px rgba(0,0,0,.5)}#nwImg[hidden]{display:none}'
    + '#nwPan>.fiRow:last-child,#nmPan>.fiRow:last-child,#nwRes>.fiRow:last-child{position:sticky;bottom:-12px;margin:0 -12px -12px;padding:6px 0 8px;background:rgb(14,22,30);border-radius:0 0 10px 10px}#nwRB .fiRow{flex-wrap:wrap}'
    + '.nmBuy{display:grid;grid-template-columns:1fr 1fr;gap:5px}.nmBy{background:rgba(255,106,213,.1);border-radius:6px;padding:4px 8px;display:flex;flex-direction:column}.nmBy b{font:700 14px var(--display);letter-spacing:.05em;text-transform:uppercase;color:#ffd27a}.nmBy small{font-size:11.5px;opacity:.8}'
    + '@media (max-height:520px){#nwPan,#nmPan,#nwRes{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);padding:8px;gap:5px}#nwImg{max-height:28vh}.nmBuy{grid-template-columns:1fr 1fr 1fr 1fr}#nwPan>.fiRow:last-child,#nmPan>.fiRow:last-child,#nwRes>.fiRow:last-child{bottom:-8px;margin:0 -8px -8px;padding:4px 0 6px}}'
    + '@media (max-height:360px){#nwPan .fiFt,#nmPan .fiFt{display:none}#nwImg{max-height:24vh}}'
    + '@media (orientation:portrait){.is-touch #ufP{bottom:auto;top:30%;font-size:15px}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<button id="ufP" type="button" data-touch-ctl hidden>Newsstand</button>');
  add('<button id="nwCamB" type="button" data-touch-ctl hidden aria-label="Camera">Camera</button>');
  add('<div id="nwVf" hidden><b></b><i class="a"></i><i class="b"></i><i class="c"></i><i class="d"></i><u></u><div id="nwVfA"></div><div id="nwVfT"></div><div id="nwVfH"></div></div>');
  add('<div id="nwCtl" data-touch-ctl hidden><button id="nwShoot" type="button">Shoot</button><button id="nwX" type="button">Close</button></div>');
  add('<div id="nwPan" data-dock role="dialog" aria-label="Photo assignments" hidden><div class="fiT">Coast Chronicle · assignments</div><div id="nwB"></div><div class="fiRow"><button id="nwPx" class="fiB sec" type="button">Close</button></div></div>');
  add('<div id="nwRes" data-dock role="dialog" aria-label="Your photo" hidden><div class="fiT">Your photo</div><img id="nwImg" alt="Your photo" hidden><div id="nwRB"></div><div class="fiRow"><button id="nwRx" class="fiB sec" type="button">Close</button></div></div>');
  add('<div id="nmPan" data-dock role="dialog" aria-label="Night market" hidden><div class="fiT" id="nmT">Night market</div><div id="nmB"></div><div class="fiRow"><button id="nmPx" class="fiB sec" type="button">Close</button></div></div>');
  const on = (id, f) => $(id).addEventListener('click', ev => { ev.stopPropagation(); f(); ev.currentTarget.blur(); });
  on('ufP', () => ufDo()); on('nwPx', () => nwPanel(false)); on('nmPx', () => nmPanel(false)); on('nwRx', () => nwDiscard()); on('nwX', () => nwCam(false));
  const fast = (id, f) => { let t = -1e9; $(id).addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); t = performance.now(); f(); });   /* acts on touch-down; a click without one (keyboard, assistive tech) acts too */
    $(id).addEventListener('click', ev => { ev.stopPropagation(); if (performance.now() - t > 700) f(); }); };
  fast('nwShoot', () => nwShoot()); fast('nwCamB', () => nwCam(true));
  for (const id of ['nwPan', 'nmPan', 'nwRes', 'nwCtl']) for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $(id).addEventListener(ev, e => e.stopPropagation(), { passive: true });
  const k = document.querySelector('.keys'); if (k) { const b = document.createElement('b'), s = document.createElement('span'); b.textContent = 'P'; s.textContent = 'Camera: photo jobs (Space or F shoots)'; k.append(b, s); }
}
addEventListener('keydown', e => {                          /* capture: our panels take the keys while open; the viewfinder takes Space/F/Enter (shoot) and Esc/P; F at our prompts; P opens the camera */
  if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
  if (ufPanOpen()) { const take = ['Escape', 'KeyF', 'Backspace', 'KeyP', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter', 'NumpadEnter', 'Space'];
    if (!take.includes(c)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (c === 'Escape' || c === 'KeyF' || c === 'Backspace' || c === 'KeyP') ufClose(); else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(c)) ufNav(-1); else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(c)) ufNav(1); else ufClick(); return; }
  if (!started) return;
  if (NW.cam) { if (c === 'Space' || c === 'KeyF' || c === 'Enter' || c === 'NumpadEnter') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) nwShoot(); return; }
    if (c === 'Escape' || c === 'KeyP') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) nwCam(false); return; } return; }
  if (c === 'KeyF' && !e.repeat && !e.defaultPrevented && UF.act && !ufBusy() && !ufYield()) { e.preventDefault(); e.stopImmediatePropagation(); ufDo(); return; }
  if (c === 'KeyP' && !e.repeat && !SIT.on) { if (window.__jobs && window.__jobs.JB.pan) return; e.preventDefault(); nwCam(true); return; }
  if ((c === 'Enter' || c === 'NumpadEnter') && !e.repeat && window.__jobs && window.__jobs.JB.pan && !(document.activeElement && document.activeElement.tagName === 'BUTTON' && $('jbPan').contains(document.activeElement))) { e.preventDefault(); e.stopImmediatePropagation(); jbPanel(false); nwPanel(true); }
}, true);
window.__ufo = { UF, NW, NM, UFSETS, UFP, UFKEEP, NWKIND, NWWIN, NMDAY, ufLoad, ufSave, ufEvent, ufAt, ufNext, ufOn, ufSaucer, ufSite, ufClaim, ufHeld, ufSets, ufStep, ufDraw, ufAbduct, ufYield, ufBusy, ufPrompt, ufDo, ufPanDraw, ufNav, ufClick, ufClose,
  nwLoad, nwSave, nwKiosk, nwBoard, nwSubjects, nwGrade, nwBest, nwPay, nwVal, nwTake, nwDrop, nwAcc, nwCam, nwShoot, nwTurnIn, nwKeep, nwDiscard, nwPanel, nwRes, nwJobRow, nwCapture,
  nmNightness, nmOpen, nmNight, nmSpots, nmSpotOf, nmPrices, nmHere, nmMult, nmSell, nmSellSet, nmSellAll, nmPanel, nmStep,
  fiLanded: (ok, why) => fiLanded(ok, why), fiBusy: () => fiBusy(), fiYield: () => fiYield(), jbPanel: v => jbPanel(v), msHorn: () => msHorn() };
