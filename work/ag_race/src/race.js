/* ── V124 street races and race betting (agent ag_race, FUTURE phase 2) ──
   Routes: four fixed routes built from checkpoints. Downtown Dash and Harbour Run go point to point; Eastside Loop and the Speedway Oval are 2-lap circuits.
   Each start line is a lobby (a flag on the map). The first racer there hosts it: they pick the stake and the seed, and others nearby join during its 20 s countdown.
   At 3 s the host locks the grid. With one racer the race is against three NPC drivers and a podium pays a purse (× racing rank). With more, the winner takes the pot.
   Network: main presence key rc = { h: [hosted race], r: my racer state } (a netSend proxy, like jb/ms/vt). The host election follows casTable: the live host with the
   highest epoch wins, ties go to the lowest id. If its host goes quiet mid-race, a racer takes the race over (epoch + 1). A lobby whose host goes quiet is called off.
   Results: each racer reports its own splits (one per checkpoint) and its finish time. Every client checks them (all checkpoints in order, and no segment or total
   faster than the car's stock top speed allows) and orders the valid ones by time, ties by id. Each client pays only itself, from fees it saw acknowledged in presence.
   Saves: 'dd-race' = { v, ent (my entry: rid, ro, fee, ti, rank, lk, solo, at), bets [open bets], paid (last 80 keys), hist { name: [wins, races] }, hs (rids counted), n }.
   Money (device-local): the entry is saved and then the fee leaves. An entry closes once (key 'e:'+rid) as a refund, a purse, the pot or nothing; a bet closes once ('b:'+id).
   Refunds: a lobby that is called off or that you leave; a solo race the page left. Never a multiplayer race after the lock: by then your fee is in the pot (a DNF).
   Tests: window.__race. */
const RCK = 'dd-race', RCTIER = [500, 2000, 5000, 10000, 25000], RCTIERR = [1, 1, 2, 4, 6], RCBET = [100, 500, 1000, 2500, 5000], RCBETCAP = 10000, RCCUT = 0.1;
const RCLOBBY = 20, RCLOCK = 3, RCRAD = 14, RCNPCV = 52, RCPURSE = [1.6, 0.9, 0.4], RCTOPV = [29, 32, 35, 38, 41], RCUPG = 1.36, RCSLACK = 1.15, RCNOS = 1.35;
const RCNPC = [{ n: 'Vex', k: 1.03, c: '#e2483a' }, { n: 'Nitro Nina', k: 1.0, c: '#35c9ff' }, { n: 'Duke', k: 0.96, c: '#f2c230' }, { n: 'Kiko', k: 1.01, c: '#7ee04b' }, { n: 'Big Lou', k: 0.94, c: '#a77bff' }, { n: 'Mags', k: 0.99, c: '#ff8a3d' }];
const RCWX = { sun: 'Clear skies', rain: 'Rain · less grip', storm: 'Storm · less grip', fog: 'Fog · short sight lines', heat: 'Heat wave' };
const RCR = [
  { id: 'dash', n: 'Downtown Dash', loop: 0, laps: 1, w: 9, g: [[3, 16], [3, 13], [6, 13], [6, 10], [9, 10], [9, 6]] },
  { id: 'east', n: 'Eastside Loop', loop: 1, laps: 2, w: 9, g: [[16, 14], [15, 14], [15, 11], [17, 11], [17, 14]] },
  { id: 'harb', n: 'Harbour Run', loop: 0, laps: 1, w: 10, hw: [1300, 2900] },
  { id: 'oval', n: 'Speedway Oval', loop: 1, laps: 2, w: 13, ov: 1 }];
const RC = { T: RCR.map((R, ro) => ({ ro, s: rcBlank(), host: null, rh: new Map(), maxE: 0, hbT: 0, seenAt: 0, fin: new Map(), rej: new Set(), ack: new Set(), names: new Map(), fe: 0 })),
  rec: null, me: null, npcs: [], done: new Map(), act: null, pan: false, resOn: false, pro: -1, bro: -1, ti: 1, bi: 1, fi: 0, rdy: 0, age: 0, frz: null, gpPrev: [], arch: null, cars: null,
  peers: [], uiT: 0, sig: '', cdT: 0, lastGo: '', saveT: 0, errs: 0, auto: 0, lx: null, lz: null, built: false, toasted: new Set(), res: null };
function rcBlank() { return { rid: '', e: 0, hb: 0, ph: -1, tl: 0, el: 0, ti: 0, sd: 0, ent: [], lk: 0, npc: 0, nn: [], np: [], res: null }; }
/* ── the save: written through from memory, like CASREC and JB.rec ── */
function rcLoad() {
  if (RC.rec) return RC.rec; let o = null; try { o = JSON.parse(localStorage.getItem(RCK) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  const ent = o.ent && typeof o.ent === 'object' && typeof o.ent.rid === 'string' && Number.isInteger(o.ent.fee) && o.ent.fee > 0 && Number.isInteger(o.ent.ro) && RCR[o.ent.ro] ? o.ent : null;
  const bets = Array.isArray(o.bets) ? o.bets.filter(b => b && typeof b.id === 'string' && typeof b.rid === 'string' && Number.isInteger(b.amt) && b.amt > 0 && Number.isFinite(b.odds) && Number.isInteger(b.ro) && RCR[b.ro]).slice(-20) : [];
  const hist = {}; if (o.hist && typeof o.hist === 'object') for (const k of Object.keys(o.hist).slice(-60)) { const v = o.hist[k]; if (Array.isArray(v) && v.length === 2 && v.every(Number.isInteger)) hist[k] = v; }
  RC.rec = { v: 1, ent, bets, paid: Array.isArray(o.paid) ? o.paid.filter(x => typeof x === 'string').slice(-80) : [], hist, hs: Array.isArray(o.hs) ? o.hs.filter(x => typeof x === 'string').slice(-40) : [], n: Number.isInteger(o.n) ? o.n : 0 };
  return RC.rec;
}
function rcSave() { const o = rcLoad(); try { localStorage.setItem(RCK, JSON.stringify(o)); } catch (e) { /* storage unavailable: memory still has it */ } }
const rcId = () => Math.floor(Math.abs(NET.now())).toString(36) + '-' + Math.floor(Math.random() * 2e9).toString(36);
const rcFmt = ms => { const t = Math.max(0, ms) / 1000; return Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0'); };
const rcWx = () => { try { return (typeof WX !== 'undefined' && WX && WX.k) || 'sun'; } catch (e) { return 'sun'; } };
function rcRep(xp) {                                        // racing rep goes into dd-jobs, exactly as the jobs block writes it
  if (!(xp > 0)) return; const o = jbLoad(), r0 = jbRank(o.rep.racing || 0); o.rep.racing = Math.min(1e6, (o.rep.racing || 0) + xp); jbSave();
  const r1 = jbRank(o.rep.racing); if (r1 > r0) setTimeout(() => toast('Racing rank ' + r1 + '! Purses ×' + jbMult(r1).toFixed(2)), 1800);
}
/* ── routes: waypoints, a smoothed path (2 m samples) with a speed profile, and the checkpoints in race order ── */
const RCG = i => -CITY.E + i * CITY.P;
function rcBuild(R) {
  if (R.X) return R; let W = [];
  if (R.g) { const pts = R.g.map(q => [RCG(q[0]), RCG(q[1])]); if (R.loop) pts.push(pts[0]);
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 240 - 1e-6)); for (let k = 0; k < n; k++) W.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    if (!R.loop) W.push(pts[pts.length - 1]); R.cpI = W.map((q, i) => i).filter(i => i > 0); }
  else if (R.hw) { for (let z = R.hw[0]; z <= R.hw[1] + 1e-6; z += 20) { const d1 = roadDX(z), len = Math.sqrt(1 + d1 * d1), off = -laneOff(1, hwAt(z)); W.push([roadX(z) + off / len, z - off * d1 / len]); }   /* the southbound lane */
    R.cpI = W.map((q, i) => i).filter(i => i > 0 && (i % 10 === 0 || i === W.length - 1)); }
  else { const pts = RW.pts.map(q => [q.x, q.z]); if (Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1) pts.pop(); W = pts; R.cpI = []; for (let k = 1; k < 8; k++) R.cpI.push(Math.round(k * W.length / 8)); }
  R.W = W; const P0 = [], add = (x, z) => { const l = P0[P0.length - 1]; if (!l || Math.hypot(x - l[0], z - l[1]) > 0.5) P0.push([x, z]); };
  const pts = R.loop ? W.concat([W[0]]) : W;
  for (let i = 0; i < pts.length; i++) { const B = pts[i], A = pts[i - 1], Cc = pts[i + 1]; if (!A || !Cc) { add(B[0], B[1]); continue; }   /* corners rounded with a quadratic curve */
    const ab = Math.hypot(B[0] - A[0], B[1] - A[1]), bc = Math.hypot(Cc[0] - B[0], Cc[1] - B[1]), u = [(B[0] - A[0]) / ab, (B[1] - A[1]) / ab], v = [(Cc[0] - B[0]) / bc, (Cc[1] - B[1]) / bc];
    if (u[0] * v[0] + u[1] * v[1] > 0.995) { add(B[0], B[1]); continue; }
    const t = Math.min(16, ab * 0.45, bc * 0.45), T1 = [B[0] - u[0] * t, B[1] - u[1] * t], T2 = [B[0] + v[0] * t, B[1] + v[1] * t];
    for (let k = 0; k <= 8; k++) { const f = k / 8, a = (1 - f) * (1 - f), b = 2 * f * (1 - f), c = f * f; add(a * T1[0] + b * B[0] + c * T2[0], a * T1[1] + b * B[1] + c * T2[1]); } }
  const X = [], Z = [], S = []; let acc = 0;
  for (let i = 0; i < P0.length - 1; i++) { const a = P0[i], b = P0[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2));
    for (let k = 0; k < n; k++) { X.push(a[0] + (b[0] - a[0]) * k / n); Z.push(a[1] + (b[1] - a[1]) * k / n); S.push(acc + l * k / n); } acc += l; }
  X.push(P0[P0.length - 1][0]); Z.push(P0[P0.length - 1][1]); S.push(acc);
  R.X = Float32Array.from(X); R.Z = Float32Array.from(Z); R.S = Float32Array.from(S); R.Lp = acc; R.L = acc * R.laps;
  const N = X.length, V = new Float32Array(N), hd = i => { const a = clamp(i, 0, N - 2); return Math.atan2(X[a + 1] - X[a], Z[a + 1] - Z[a]); };
  for (let i = 0; i < N; i++) { const a = Math.max(0, i - 3), b = Math.min(N - 1, i + 3), ds = Math.max(1, S[b] - S[a]), k = Math.abs(wrapPi(hd(b) - hd(a))) / ds; V[i] = k > 1e-4 ? Math.min(60, Math.sqrt(8.5 / k)) : 60; }
  for (let pass = 0; pass < (R.loop ? 2 : 1); pass++) for (let i = N - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] * V[i + 1] + 2 * 9 * (S[i + 1] - S[i])));   /* braking ahead of corners */
  if (R.loop) V[N - 1] = V[0]; R.V = V;
  const near = (x, z) => { let bi = 0, bd = 1e18; for (let i = 0; i < N; i++) { const d = (X[i] - x) ** 2 + (Z[i] - z) ** 2; if (d < bd) { bd = d; bi = i; } } return S[bi]; };
  const cpS = new Map(R.cpI.map(j => [j, near(W[j][0], W[j][1])])); R.cps = [];
  for (let l = 0; l < R.laps; l++) { for (const j of R.cpI) R.cps.push({ j, s: l * R.Lp + cpS.get(j), x: W[j][0], z: W[j][1] }); if (R.loop) R.cps.push({ j: 0, s: (l + 1) * R.Lp, x: W[0][0], z: W[0][1] }); }
  R.lcs = R.cps.map((c, k) => { const p = k ? R.cps[k - 1] : { x: W[0][0], z: W[0][1] }; return Math.max(0, Math.hypot(c.x - p.x, c.z - p.z) - 2 * RCRAD); });   /* the shortest a car can go between checkpoints */
  R.lc = R.lcs.reduce((a, b) => a + b, 0); R.maxT = R.L / 8 + 60; R.sh = Math.atan2(-(X[3] - X[0]), -(Z[3] - Z[0]));
  return R;
}
function rcRoutes() { if (!RC.built) { RC.built = true; for (const R of RCR) rcBuild(R); } return RCR; }
function rcAt(R, s, lat) {                                  // [x, z, heading] on the path at distance s, lat metres to the right
  let x, z, h; const N = R.X.length;
  if (R.loop) s = ((s % R.Lp) + R.Lp) % R.Lp;
  if (s <= 0) { h = R.sh; x = R.X[0] - Math.sin(h) * s; z = R.Z[0] - Math.cos(h) * s; }
  else if (s >= R.S[N - 1]) { const i = N - 2; h = Math.atan2(-(R.X[i + 1] - R.X[i]), -(R.Z[i + 1] - R.Z[i])); x = R.X[N - 1]; z = R.Z[N - 1]; }
  else { let lo = 0, hi = N - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.S[m] <= s) lo = m; else hi = m; }
    const f = (s - R.S[lo]) / Math.max(1e-6, R.S[hi] - R.S[lo]); x = R.X[lo] + (R.X[hi] - R.X[lo]) * f; z = R.Z[lo] + (R.Z[hi] - R.Z[lo]) * f; h = Math.atan2(-(R.X[hi] - R.X[lo]), -(R.Z[hi] - R.Z[lo])); }
  if (lat) { x += Math.cos(h) * lat; z -= Math.sin(h) * lat; } return [x, z, h];
}
function rcVp(R, s) { const N = R.X.length; if (R.loop) s = ((s % R.Lp) + R.Lp) % R.Lp; if (s <= 0) return R.V[0]; const i = Math.min(N - 1, Math.max(0, Math.round(s / Math.max(1, R.Lp) * (N - 1)))); return R.V[i]; }
function rcProg(R, p, x, z) {                               // metres along the race: passed checkpoints plus the way to the next one
  if (p >= R.cps.length) return R.L; const c = R.cps[p], base = p ? R.cps[p - 1].s : 0, seg = c.s - base; return base + clamp(seg - Math.hypot(x - c.x, z - c.z), -20, seg);
}
function rcSlot(R, k) { const back = 9 + 7 * Math.floor(k / 2), lat = k % 2 ? 3 : -3, q = rcAt(R, -back, lat); return { x: q[0], z: q[1], h: R.sh, s: -back, lat }; }
/* ── checking a finish: every checkpoint in order, and nothing faster than the car can go (its stock top speed with full upgrades, × 1.15) ── */
const rcGroundCar = c => !!c && !c.foot && !c.plane && !c.heli && !c.ufo && !c.sjet && !c.boat && !c.sub;
function rcCheck(R, sp, ft, carId, vm10) {
  if (!Array.isArray(sp) || sp.length !== R.cps.length || !Number.isInteger(ft) || ft <= 0 || sp[sp.length - 1] !== ft) return false;
  for (let i = 0; i < sp.length; i++) if (!Number.isInteger(sp[i]) || sp[i] <= (i ? sp[i - 1] : 0)) return false;
  const c = CARS.find(q => q.id === carId); if (!rcGroundCar(c)) return false;
  const vb = c.base ? c.base.vmax : c.vmax, vm = clamp(Number.isFinite(vm10) ? vm10 / 10 : vb, vb, vb * RCUPG);
  if (R.lc / (ft / 1000) > vm * RCSLACK) return false;
  for (let i = 0; i < sp.length; i++) if (R.lcs[i] / ((sp[i] - (i ? sp[i - 1] : 0)) / 1000) > vm * RCSLACK * RCNOS) return false;
  return true;
}
const rcNpcOk = (R, ft) => Number.isInteger(ft) && ft > 0 && R.lc / (ft / 1000) <= RCNPCV * RCSLACK;
const rcAnyOk = (R, ft) => Number.isInteger(ft) && ft > 0 && R.lc / (ft / 1000) <= 78 * RCUPG * RCSLACK;   /* a finish we only know from the host: the fastest car there is */
/* ── presence: rc = { h: [[ro, rid, e, hb, ph, tl×10, el×10, ti, seed, entrants, locked, npc, npc names, npc metres, results]], r: [ro, rid, ack, car, vmax×10, cps, metres, splits, finish, dq, ready] } ── */
const RCID = v => typeof v === 'string' && v.length > 0 && v.length <= 64;
const RCINT = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
function rcHUn(a) {
  if (!Array.isArray(a) || a.length !== 15) return null; const [ro, rid, e, hb, ph, tl, el, ti, sd, ent, lk, npc, nn, np, res] = a;
  if (!RCINT(ro, 0, RCR.length - 1) || typeof rid !== 'string' || !/^[a-z0-9-]{4,24}$/.test(rid) || !RCINT(e, 0, 1e6) || !RCINT(hb, 0, 1e6) || !RCINT(ph, 0, 3) || !RCINT(tl, 0, 1200) || !RCINT(el, 0, 36000) || !RCINT(ti, 0, RCTIER.length - 1) || !RCINT(sd, 0, 2147483647)) return null;
  if (!Array.isArray(ent) || ent.length > 8 || !ent.every(RCID) || new Set(ent).size !== ent.length || !RCINT(lk, 0, 1) || !RCINT(npc, 0, 1)) return null;
  if (!Array.isArray(nn) || nn.length > 3 || !nn.every(k => RCINT(k, 0, RCNPC.length - 1)) || !Array.isArray(np) || np.length > 3 || !np.every(v => RCINT(v, -200, 100000))) return null;
  if (res !== null && (!Array.isArray(res) || res.length > 12 || !res.every(q => Array.isArray(q) && q.length === 2 && RCID(q[0]) && RCINT(q[1], 1, 3600000)))) return null;
  return { ro, rid, e, hb, ph, tl: tl / 10, el: el / 10, ti, sd, ent, lk, npc, nn, np, res };
}
function rcRUn(a) {
  if (!Array.isArray(a) || a.length !== 11) return null; const [ro, rid, ak, car, vm, p, d, sp, ft, dq, rdy] = a;
  if (!RCINT(ro, 0, RCR.length - 1) || typeof rid !== 'string' || !/^[a-z0-9-]{4,24}$/.test(rid) || !RCINT(ak, 0, 2) || typeof car !== 'string' || car.length > 24 || !RCINT(vm, 0, 2000) || !RCINT(p, 0, 200) || !RCINT(d, -200, 100000)) return null;
  if (!Array.isArray(sp) || sp.length > 100 || !sp.every(v => RCINT(v, 1, 3600000)) || !RCINT(ft, 0, 3600000) || !RCINT(dq, 0, 1) || !RCINT(rdy, 0, 1)) return null;
  return { ro, rid, ak, car, vm, p, d, sp, ft, dq, rdy };
}
function rcPack(T) { const s = T.s; return [T.ro, s.rid, s.e, s.hb, s.ph, Math.round(clamp(s.tl, 0, 120) * 10), Math.round(clamp(s.el, 0, 3600) * 10), s.ti, s.sd, s.ent.slice(0, 8), s.lk, s.npc, s.nn.slice(0, 3), s.np.slice(0, 3).map(v => Math.round(clamp(v, -200, 100000))), s.res ? s.res.slice(0, 12) : null]; }
function rcOut() {
  try { const h = RC.T.filter(T => T.host === 'me' && T.s.ph >= 0 && T.s.rid).map(rcPack), e = rcLoad().ent, M = RC.me, o = {};
    if (h.length) o.h = h.slice(0, 2);
    if (e && M && M.rid === e.rid) { const R = RCR[e.ro]; o.r = [e.ro, e.rid, e.lk ? 2 : 1, M.car || CAR.id, Math.round(clamp((M.vm || CAR.vmax || 0) * 10, 0, 2000)), M.p, Math.round(clamp(M.go ? rcProg(R, M.p, P.x, P.z) : 0, -200, 100000)), M.sp.slice(0, 100), M.ft, M.dq ? 1 : 0, RC.rdy ? 1 : 0]; }
    return o.h || o.r ? o : null; } catch (e) { return null; }
}
function rcPeers() {
  const out = []; for (const r of NET.rem.values()) { if (!r.init || !r.pres) continue; const q = r.pres.rc; if (!q || typeof q !== 'object' || Array.isArray(q)) continue;
    out.push({ id: r.id, n: r.name || 'Driver', h: Array.isArray(q.h) ? q.h.slice(0, 2).map(rcHUn).filter(Boolean) : [], r: rcRUn(q.r) }); }
  return out;
}
{ const _ns = netSend; let rr = null, px = null; netSend = function () { const r = NET.room; if (!r) return _ns(); try { if (rr !== r) { rr = r; px = Object.create(r, { presence: { value: o => { const v = rcOut(); if (v) o.rc = v; return r.presence(o); } } }); } NET.room = px; } catch (e) { return _ns(); } try { return _ns(); } finally { if (NET.room === px) NET.room = r; } }; }   /* V124: presence carries rc (proxy built once per room, like jb, ms and vt) */
/* ── who runs each race: the live host with the highest epoch (ties: lowest id), as casTable ── */
function rcFresh(T, rid) { if (T.s.rid !== rid) { T.fin = new Map(); T.rej = new Set(); T.ack = new Set(); T.names = new Map(); T.fe = 0; T.lent = null; } }
const rcEnt = T => T.lent || T.s.ent;   /* the grid as first seen locked: a later host cannot rewrite who raced */
const rcMineIn = T => { const e = rcLoad().ent; return !!(e && e.ro === T.ro && e.rid === T.s.rid && e.lk); };
function rcElect(T, dt, peers) {
  const s = T.s, me = myId(), now = NET.now(); let best = null;
  for (const p of peers) for (const q of p.h) { if (q.ro !== T.ro) continue; let h = T.rh.get(p.id); if (!h || h.hb !== q.hb || h.e !== q.e) { h = { hb: q.hb, e: q.e, at: now }; T.rh.set(p.id, h); }
    T.maxE = Math.max(T.maxE, q.e); if (q.ph === 2 && q.res) rcDoneSeen(T, q);
    if (now - h.at < 3000 && (!best || q.e > best.q.e || (q.e === best.q.e && p.id < best.id))) best = { id: p.id, q }; }   /* a host whose heartbeat stopped is not live */
  if (T.host === 'me' && best && (best.q.e > s.e || (best.q.e === s.e && best.id < me))) { T.host = null; if (s.ph === 0 && best.q.rid !== s.rid) { s.ph = 3; rcDoneSet(s.rid, { ab: 1, ro: T.ro }); } }   /* someone newer runs it: hand over */
  if (T.host !== 'me' && best) { const q = best.q; rcFresh(T, q.rid);
    if (q.rid !== s.rid || q.ph !== s.ph || T.host !== best.id || Math.abs(q.tl - s.tl) > 1.2) s.tl = q.tl; else s.tl = Math.max(0, s.tl - dt);
    if (q.rid !== s.rid || q.ph !== s.ph || Math.abs(q.el - s.el) > 1.2) s.el = q.el; else if (s.ph === 1) s.el += dt;
    T.host = best.id; T.seenAt = now; Object.assign(s, { rid: q.rid, e: q.e, hb: q.hb, ph: q.ph, ti: q.ti, sd: q.sd, ent: q.ent.slice(), lk: q.lk, npc: q.npc, nn: q.nn.slice(), np: q.np.slice(), res: q.res }); return; }
  if (T.host && T.host !== 'me') {                         // the host we followed went quiet
    if (s.ph === 1 && rcMineIn(T)) { T.host = 'me'; s.e = Math.max(T.maxE, s.e) + 1; T.maxE = s.e; T.hbT = 0; if (s.npc) rcNpcInit(T); toast('The host left: you run the race now'); return; }   /* a racer takes the race over: same race, epoch + 1 */
    if (s.ph <= 1 && now - T.seenAt > (s.ph === 1 ? 8000 : 3000)) { if (s.rid) rcDoneSet(s.rid, { ab: 1, ro: T.ro }); s.ph = 3; s.tl = 30; T.host = null; }   /* called off */
    else if (s.ph >= 2) T.host = null;
  }
  if (!T.host && s.ph >= 2) { s.tl -= dt; if (s.tl <= 0) { T.s = rcBlank(); rcFresh(T, ''); } }
}
function rcStartLobby(ro, ti) {                             // become the host of a fresh lobby (a first claim starts clean, as the BJ-1 fix)
  const T = RC.T[ro], s = T.s; if (rcLive(T)) return false; ti = clamp(ti | 0, 0, RCTIER.length - 1); const rid = rcId();
  if (jbRankOf('racing') < RCTIERR[ti]) { toast('The ' + $$(RCTIER[ti]) + ' stake needs racing rank ' + RCTIERR[ti]); return false; }
  if (!rcEnter(ro, rid, ti)) return false;
  rcFresh(T, rid); T.s = { rid, e: Math.max(T.maxE, s.e) + 1, hb: 0, ph: 0, tl: RCLOBBY, el: 0, ti, sd: 1 + Math.floor(Math.random() * 2147483646), ent: [myId()], lk: 0, npc: 0, nn: [], np: [], res: null };
  const sd = T.s.sd, pick = []; for (let i = 0; pick.length < 3 && i < 20; i++) { const k = (Math.imul(sd + i * 977, 2654435761) >>> 0) % RCNPC.length; if (!pick.includes(k)) pick.push(k); } T.s.nn = pick;
  T.maxE = T.s.e; T.host = 'me'; T.hbT = 0; RC.npcs = []; return true;
}
const rcLive = T => T.s.ph >= 0 && T.s.ph <= 1 && T.host && (T.host !== 'me' || !!T.s.rid);
function rcEnter(ro, rid, ti) {                             // pay the entry fee: the entry is saved first, then the cash leaves
  const o = rcLoad(), fee = RCTIER[ti]; if (o.ent) { toast('You are already in a race'); return false; }
  if (MONEY.v < fee) { toast('Not enough cash for the ' + $$(fee) + ' entry fee'); return false; }
  o.ent = { rid, ro, fee, ti, rank: jbRankOf('racing'), lk: 0, solo: 0, at: NET.now() }; rcSave(); addCash(-fee); RC.me = null; return true;
}
function rcJoin(ro) {
  const T = RC.T[ro], s = T.s; if (!(T.host && T.host !== 'me' && s.ph === 0 && !s.lk && s.tl > RCLOCK + 0.5)) { toast('Too late: the grid is set'); return false; }
  if (s.ent.length >= 8) { toast('The grid is full'); return false; } if (jbRankOf('racing') < RCTIERR[s.ti]) { toast('That stake needs racing rank ' + RCTIERR[s.ti]); return false; }
  return rcEnter(ro, s.rid, s.ti);
}
function rcLeave() {                                        // before the lock only: you get your fee back
  const o = rcLoad(), e = o.ent; if (!e || e.lk) return false; const T = RC.T[e.ro];
  if (T.host === 'me' && T.s.rid === e.rid && T.s.ph === 0) { T.s.ph = 3; T.s.tl = 30; T.s.lk = 0; rcDoneSet(e.rid, { ab: 1, ro: e.ro }); }   /* the host walking away calls the lobby off */
  rcClose(e, 'refund', 'You left the lobby: ' + $$(e.fee) + ' refunded'); return true;
}
/* ── the host runs the lobby, the grid lock, the NPCs and the final result ── */
function rcRun(T, dt, peers) {
  const s = T.s, me = myId(), now = NET.now(), R = RCR[T.ro]; if (s.ph < 0) return;
  if (now - T.hbT > 1000) { T.hbT = now; s.hb = (s.hb + 1) % 1e6; }
  const e = rcLoad().ent, mine = !!(e && e.rid === s.rid);
  if (s.ph === 0) { s.tl -= dt;
    if (!s.lk) { if (!mine) { s.ph = 3; s.tl = 30; rcDoneSet(s.rid, { ab: 1, ro: T.ro }); return; }
      const ask = [me]; for (const p of peers) if (p.r && p.r.ro === T.ro && p.r.rid === s.rid && p.r.ak >= 1 && ask.length < 8 && !ask.includes(p.id)) ask.push(p.id); s.ent = ask;
      if (s.tl <= RCLOCK) { const rdy = id => id === me ? !!RC.rdy : !!((peers.find(p => p.id === id) || {}).r || {}).rdy; s.ent = s.ent.filter(rdy);
        if (!s.ent.includes(me)) { s.ph = 3; s.tl = 30; rcDoneSet(s.rid, { ab: 1, ro: T.ro }); toast('You left the start line: the race is off'); return; }
        s.lk = 1; s.npc = s.ent.length === 1 ? 1 : 0; if (s.npc) rcNpcInit(T); } }
    if (s.lk && s.tl <= 0) { s.ph = 1; s.el = 0; s.tl = 0; T.fe = 0; } return; }
  if (s.ph === 1) { s.el += dt; if (s.npc) rcNpcStep(T, dt);
    const st = rcEnt(T).map(id => { if (id === me) { const M = RC.me; return M && M.rid === s.rid && (M.ft || M.dq) ? 1 : mine ? 0 : 1; }
      const p = peers.find(q => q.id === id); if (!p) return 1; if (T.fin.has(id) || T.rej.has(id)) return 1; return p.r && p.r.rid === s.rid && p.r.dq ? 1 : 0; });   /* 1: finished, out or gone */
    if (st.every(v => v) || (T.fe && s.el > T.fe + 45) || s.el > R.maxT) rcSettle(T); return; }
  s.tl -= dt; if (s.tl <= 0) { T.s = rcBlank(); T.host = null; rcFresh(T, ''); }
}
function rcSettle(T) {
  const s = T.s, R = RCR[T.ro]; if (s.npc) for (const n of RC.npcs) if (!n.ft) n.ft = Math.round((s.el + Math.max(0, R.L - n.s) / Math.max(25, n.v)) * 1000);   /* the NPCs still out there finish at their pace */
  rcNpcPub(T); s.res = rcVerdict(T).slice(0, 12); s.ph = 2; s.tl = 120;
}
/* ── NPC racers: spline following with a speed profile, and rubber-banding toward the human ── */
function rcNpcInit(T) {
  const s = T.s, R = RCR[T.ro], nh = s.ent.length; RC.npcs = s.nn.map((k, i) => { const sl = rcSlot(R, nh + i), q = s.np[i]; return { k, i, s: Number.isFinite(q) && s.ph === 1 ? q : sl.s, v: 0, lat: sl.lat, lane: [2.5, -2.5, 0][i], ft: 0 }; });
  if (s.ph === 1 && Array.isArray(s.res)) for (const [id, ft] of s.res) { const n = RC.npcs.find(q => 'npc:' + q.k === id); if (n) n.ft = ft; }
}
function rcNpcStep(T, dt) {
  const s = T.s, R = RCR[T.ro], M = RC.me, me = M && M.rid === s.rid && M.go && !M.dq ? (M.ft ? R.L : rcProg(R, M.p, P.x, P.z)) : null, top = RCTOPV[s.ti] || 32;
  for (const n of RC.npcs) { if (n.ft) { n.s += n.v * dt; continue; }
    const rb = me === null ? 1 : clamp(1 + (me - n.s) / 600, 0.88, 1.12), tgt = Math.min(rcVp(R, n.s + 10), top * RCNPC[n.k].k) * rb;
    n.v += clamp(tgt - n.v, -10 * dt, 6 * dt); n.v = Math.max(0, n.v); n.s += n.v * dt; n.lat += (n.lane - n.lat) * Math.min(1, dt * 0.5);
    if (n.s >= R.L) { n.ft = Math.max(1, Math.round((s.el - (n.s - R.L) / Math.max(1, n.v)) * 1000)); T.fe = T.fe || s.el; } }
  rcNpcPub(T);
}
function rcNpcPub(T) { T.s.np = RC.npcs.map(n => Math.round(Math.min(n.s, RCR[T.ro].L + 50))); }
/* ── results: valid finishes (seen in presence and checked here) plus what the host reports for the NPCs, by time, ties by id ── */
function rcScan(T, peers) {
  const s = T.s, R = RCR[T.ro], me = myId(); if (!s.rid || s.ph < 0) return; if (s.lk && !T.lent) T.lent = s.ent.slice(); const ent = rcEnt(T);
  for (const p of peers) { if (ent.includes(p.id)) T.names.set(p.id, p.n); const r = p.r; if (!r || r.ro !== T.ro || r.rid !== s.rid || !ent.includes(p.id)) continue;
    if (r.ak === 2 && s.lk) T.ack.add(p.id);
    if (r.ft > 0 && !T.fin.has(p.id) && !T.rej.has(p.id)) { if (rcCheck(R, r.sp, r.ft, r.car, r.vm)) { T.fin.set(p.id, r.ft); T.fe = T.fe || s.el; } else { T.rej.add(p.id); if (T.host === 'me' || rcLoad().ent) console.warn('race: finish rejected for', p.n); } } }
  const e = rcLoad().ent, M = RC.me; T.names.set(me, NET.name);
  if (e && e.rid === s.rid && e.lk && ent.includes(me)) T.ack.add(me);
  if (M && M.rid === s.rid && M.ft && !T.fin.has(me) && !T.rej.has(me)) { if (rcCheck(R, M.sp, M.ft, M.car, Math.round(M.vm * 10))) { T.fin.set(me, M.ft); T.fe = T.fe || s.el; } else T.rej.add(me); }
}
function rcVerdict(T) {
  const s = T.s, R = RCR[T.ro], out = [], seen = new Set(), ent = rcEnt(T);
  for (const [id, ft] of T.fin) if (ent.includes(id)) { out.push([id, ft]); seen.add(id); }
  if (s.npc) { const host = T.host === 'me'; if (host) for (const n of RC.npcs) { if (n.ft && rcNpcOk(R, n.ft)) { out.push(['npc:' + n.k, n.ft]); seen.add('npc:' + n.k); } } }
  if (Array.isArray(s.res)) for (const [id, ft] of s.res) { if (seen.has(id) || T.rej.has(id)) continue; seen.add(id);
    if (id.startsWith('npc:')) { if (s.npc && s.nn.includes(+id.slice(4)) && rcNpcOk(R, ft)) out.push([id, ft]); } else if (ent.includes(id) && rcAnyOk(R, ft)) out.push([id, ft]); }
  return out.sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
}
const rcName = (T, id) => id.startsWith('npc:') ? (RCNPC[+id.slice(4)] || { n: 'NPC' }).n : id === myId() ? NET.name : T.names.get(id) || 'Driver';
function rcDoneSet(rid, d) { if (!rid || RC.done.has(rid)) return; RC.done.set(rid, d); if (RC.done.size > 30) RC.done.delete(RC.done.keys().next().value); }
function rcDoneSeen(T, q) {                            // a result from any host (also one that is no longer the current race on this route)
  if (RC.done.has(q.rid)) return; if (T.s.rid === q.rid) return;   /* the current race is settled by rcObserve with our own checks */
  const R = RCR[T.ro], v = q.res.filter(([id, ft]) => id.startsWith('npc:') ? q.npc && rcNpcOk(R, ft) : q.ent.includes(id) && rcAnyOk(R, ft)).slice().sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1));
  rcDoneSet(q.rid, { ro: T.ro, v, ent: q.ent.slice(), npc: q.npc, nn: q.nn.slice(), names: [], late: 1 });
}
function rcObserve(T) {                                     // the race we follow settled or was called off: remember it once, count it in the history
  const s = T.s; if (!s.rid || RC.done.has(s.rid) && !(s.ph === 2 && RC.done.get(s.rid).late)) return;
  if (s.ph === 3) { rcDoneSet(s.rid, { ab: 1, ro: T.ro }); return; }
  if (s.ph !== 2 || !s.res) return; const e = rcLoad().ent, M = RC.me, R = RCR[T.ro];
  if (e && e.rid === s.rid && M && M.rid === s.rid && M.go && !M.ft && !M.dq && M.el < R.maxT && !(T.fe && s.el - T.fe > 40)) return;   /* still racing it: a result that comes too soon (a lying host) waits */
  const ent = rcEnt(T), v = rcVerdict(T), field = ent.concat(s.npc ? s.nn.map(k => 'npc:' + k) : []);
  RC.done.delete(s.rid); rcDoneSet(s.rid, { ro: T.ro, v, ent: ent.slice(), npc: s.npc, nn: s.nn.slice(), ack: ent.filter(id => T.ack.has(id)).length, names: field.map(id => [id, rcName(T, id)]) });
  const o = rcLoad(); if (!o.hs.includes(s.rid)) { o.hs.push(s.rid); o.hs = o.hs.slice(-40);   /* win history per racer name: the odds come from it */
    for (const [id, nm] of field.map(id => [id, rcName(T, id)])) { const h = o.hist[nm] || [0, 0]; h[1]++; if (v.length && v[0][0] === id) h[0]++; delete o.hist[nm]; o.hist[nm] = h; }
    const ks = Object.keys(o.hist); for (const k of ks.slice(0, Math.max(0, ks.length - 60))) delete o.hist[k]; rcSave(); }
}
/* ── my entry: lock, green light, checkpoints, the finish, and the payout (once, by race id) ── */
function rcClose(e, kind, msg, amt, xp) {
  const o = rcLoad(), k = 'e:' + e.rid; if (o.ent && o.ent.rid === e.rid) o.ent = null; RC.frz = null;
  if (o.paid.includes(k)) { rcSave(); return 0; }
  o.paid.push(k); o.paid = o.paid.slice(-80); if (kind === 'pay') o.n++; rcSave();             /* the paid key is saved before any cash moves */
  if (xp) rcRep(xp); const a = kind === 'refund' ? e.fee : kind === 'pay' ? Math.max(0, Math.round(amt || 0)) : 0; if (a > 0) addCash(a);
  if (msg) toast(msg); return a;
}
function rcGrid(T) {                                        // the lock: everyone on the grid, held until the green light
  const R = RCR[T.ro], k = T.s.ent.indexOf(myId()), sl = rcSlot(R, Math.max(0, k)); if (auto) setAuto(false);
  teleport(sl.x, sl.z, sl.h); RC.frz = sl; RC.lx = sl.x; RC.lz = sl.z; if (RC.pan) rcPanel(false);
}
function rcMine(dt) {
  const o = rcLoad(), e = o.ent; if (!e) { RC.me = null; RC.frz = null; return; }
  const T = RC.T[e.ro], s = T.s, R = RCR[e.ro], me = myId();
  if (!RC.me || RC.me.rid !== e.rid) RC.me = { rid: e.rid, ro: e.ro, p: 0, sp: [], ft: 0, dq: 0, el: 0, go: false, car: '', vm: 0, lost: 0, rs: 0 };
  const M = RC.me, d = RC.done.get(e.rid);
  if (d && d.ab) { rcClose(e, 'refund', 'The race was called off: ' + $$(e.fee) + ' refunded'); return; }
  if (d && d.v) { rcResult(T, e, d); return; }
  if (s.rid !== e.rid || s.ph < 0) { M.lost += dt; if (M.lost > 8 && RC.age > 8) { if (!e.lk || e.solo) rcClose(e, 'refund', 'The race was lost: ' + $$(e.fee) + ' refunded'); else rcClose(e, 'dnf', 'Lost touch with the race: DNF'); } return; }
  M.lost = 0;
  if (s.lk && !e.lk) { if (s.ent.includes(me)) { e.lk = 1; e.solo = s.npc; rcSave(); rcGrid(T); } else { rcClose(e, 'refund', 'You weren\'t on the start line: ' + $$(e.fee) + ' refunded'); return; } }   /* the lock is saved before our ack goes out */
  if (!M.go && e.lk && (s.ph === 1 || (s.lk && s.tl <= 0))) { M.go = true; M.el = 0; M.car = CAR.id; M.vm = CAR.vmax || 0; RC.frz = null; RC.cdT = 1.2; RC.lx = P.x; RC.lz = P.z; }
  if (RC.frz) { P.x = RC.frz.x; P.z = RC.frz.z; P.heading = RC.frz.h; P.vx = P.vz = 0; if (auto) setAuto(false); }
  if (!M.go || M.ft || M.dq) return;
  M.el += dt;
  const why = HP.dead > 0 ? 'Wrecked: out of the race' : CAR.foot ? 'You left your car: out of the race' : !jbGround() || CAR.id !== M.car ? 'Not in that: out of the race' : MC.vic || MC.mo || MC.ctl ? 'Out of the race' : RC.lx !== null && Math.hypot(P.x - RC.lx, P.z - RC.lz) > 80 && !M.rs ? 'You left the course: out of the race' : '';
  RC.lx = P.x; RC.lz = P.z; M.rs = 0;
  if (why) { M.dq = 1; toast(why); return; }
  const c = R.cps[M.p]; if (c && Math.hypot(P.x - c.x, P.z - c.z) < RCRAD) { const t = Math.max(Math.round(M.el * 1000), (M.sp[M.sp.length - 1] || 0) + 1); M.sp.push(t); M.p++;
    if (M.p >= R.cps.length) { M.ft = t; toast('Finished in ' + rcFmt(t)); } else if (R.loop && c.j === 0) toast('Lap ' + (Math.floor(M.p / (R.cps.length / R.laps)) + 1) + ' of ' + R.laps); }
}
function rcResult(T, e, d) {
  const me = myId(), v = d.v, pos = v.findIndex(q => q[0] === me); let pay = 0;
  if (e.solo) { if (pos >= 0 && pos < 3) pay = Math.round(e.fee * RCPURSE[pos] * jbMult(e.rank || 1)); }
  else if (pos === 0) pay = Math.floor(e.fee * Math.max(1, d.ack || 1) * (1 - RCCUT));   /* the pot: every fee acknowledged in presence, less the house's 10% */
  const xp = pos >= 0 ? (10 + (pos < 3 ? 5 : 0) + (pos === 0 ? 10 : 0)) * (e.solo ? 1 : 2) : 0;
  const got = rcClose(e, pay > 0 ? 'pay' : 'lose', null, pay, xp);
  RC.res = { ro: e.ro, rid: e.rid, v, names: new Map(d.names || []), me, pay: got, fee: e.fee, solo: e.solo, xp, pos }; rcResShow(true);
  toast(pos === 0 ? 'You win! ' + (got ? '+' + $$(got) : '') : pos > 0 ? 'P' + (pos + 1) + (got ? ' · ' + $$(got) : '') : 'DNF');
}
/* ── bets: placed in the countdown, closed at the green light, paid once by bet id when the result is in, refunded once if the race is off ── */
function rcField(T) {
  const s = T.s, hum = rcEnt(T).slice(), out = hum.map(id => ({ id, nm: rcName(T, id) }));
  if (s.lk ? s.npc : hum.length === 1) for (const k of s.nn) out.push({ id: 'npc:' + k, nm: RCNPC[k].n, npc: 1 });
  return out;
}
function rcOdds(names, nm) {                                // from each racer's win history on this device (equal odds without any), less the house's cut
  const o = rcLoad(), p = names.map(n => { const h = o.hist[n] || [0, 0]; return (h[0] + 1) / (h[1] + 2); }), tot = p.reduce((a, b) => a + b, 0), i = names.indexOf(nm);
  if (i < 0 || !(tot > 0)) return 0; return Math.max(1.05, Math.floor((1 - RCCUT) / (p[i] / tot) * 100) / 100);
}
function rcBet(ro, on, amt) {
  const T = RC.T[ro], s = T.s, o = rcLoad(); amt = Math.round(amt);
  if (s.ph !== 0 || s.tl <= 0.5 || !s.rid) { toast('Bets are closed: the race has started'); return null; }
  if (o.ent && o.ent.rid === s.rid) { toast('You cannot bet on a race you are in'); return null; }
  const field = rcField(T), f = field.find(x => x.id === on); if (!f) { toast('No such racer'); return null; }
  const sum = o.bets.filter(b => b.rid === s.rid).reduce((a, b) => a + b.amt, 0); if (!(amt > 0) || sum + amt > RCBETCAP) { toast('Bets on one race are capped at ' + $$(RCBETCAP)); return null; }
  if (o.bets.length >= 20) { toast('Too many open bets'); return null; } if (MONEY.v < amt) { toast('Not enough cash'); return null; }
  const odds = rcOdds(field.map(x => x.nm), f.nm), b = { id: rcId(), rid: s.rid, ro, on, nm: f.nm, amt, odds, at: NET.now(), go: 0 };
  o.bets.push(b); rcSave(); addCash(-amt); toast($$(amt) + ' on ' + f.nm + ' at ×' + odds.toFixed(2)); return b;
}
function rcBetClose(b, amt, msg) {
  const o = rcLoad(), k = 'b:' + b.id; o.bets = o.bets.filter(x => x.id !== b.id); if (o.paid.includes(k)) { rcSave(); return 0; }
  o.paid.push(k); o.paid = o.paid.slice(-80); rcSave(); if (amt > 0) addCash(amt); if (msg) toast(msg); return amt;
}
function rcBets(dt) {
  const o = rcLoad(); for (const b of o.bets.slice()) {
    const T = RC.T[b.ro], s = T.s, d = RC.done.get(b.rid);
    if (d && d.ab) { rcBetClose(b, b.amt, 'Race called off: your ' + $$(b.amt) + ' bet is refunded'); continue; }
    if (d && d.v) { const fld = (d.ent || []).concat(d.npc ? (d.nn || []).map(k => 'npc:' + k) : []); if (!fld.includes(b.on)) { rcBetClose(b, b.amt, b.nm + ' did not race: ' + $$(b.amt) + ' refunded'); continue; }
      const win = d.v.length > 0 && d.v[0][0] === b.on, pay = win ? Math.round(b.amt * b.odds) : 0; rcBetClose(b, pay, win ? b.nm + ' won! Your bet pays ' + $$(pay) : b.nm + ' lost: bet lost'); continue; }
    if (s.rid === b.rid && s.ph >= 0) { b.lost = 0;
      if (s.lk || s.ph >= 1) { if (!rcField(T).some(x => x.id === b.on)) { rcBetClose(b, b.amt, b.nm + ' is not on the grid: ' + $$(b.amt) + ' refunded'); continue; } if (!b.go) { b.go = 1; rcSave(); } } continue; }
    b.lost = (b.lost || 0) + dt; if (b.lost < 10 || RC.age < 20) continue;
    if (!b.go) rcBetClose(b, b.amt, 'The race never started: ' + $$(b.amt) + ' refunded');
    else if (NET.now() - b.at > 15 * 60000) rcBetClose(b, 0, 'The race result never came: bet lost');
  }
}
/* ── a reload: a lobby (or a solo race) the page left is refunded once; a multiplayer race after the lock is a DNF (the fee is in the pot) ── */
{ const o = rcLoad(), e = o.ent; if (e) { if (o.paid.includes('e:' + e.rid)) { o.ent = null; rcSave(); } else if (!e.lk || e.solo) rcClose(e, 'refund', null); else rcClose(e, 'dnf', null);
  RC.boot = e.lk && !e.solo ? 'Your race was left mid-way: DNF' : 'Race left: ' + $$(e.fee) + ' refunded'; } }
/* ── the per-frame step ── */
const rcBusy = () => jbBusy() || CAR.foot || !jbGround() || !!jbLoad().run;   /* also: mind control, casino, shops, dead, riding (jbBusy), the jet (jbGround) */
function rcFrame(dt) {
  RC.age += dt; if (!started) { $('rcP').hidden = true; $('rcHud').hidden = true; $('rcCd').hidden = true; return; }
  if (RC.boot && RC.age > 1) { toast(RC.boot); RC.boot = null; }
  rcRoutes(); const peers = RC.peers = NET.room ? rcPeers() : [];
  const e = rcLoad().ent; RC.rdy = e && !rcBusy() && Math.hypot(P.x - RCR[e.ro].W[0][0], P.z - RCR[e.ro].W[0][1]) < 45 ? 1 : 0;
  for (const T of RC.T) { try { rcElect(T, dt, peers); rcScan(T, peers); if (T.host === 'me') rcRun(T, dt, peers); rcObserve(T); } catch (err) { RC.errs++; if (RC.errs < 4) console.error('race', err); } }
  rcMine(dt); rcBets(dt); rcAutoDrive(dt); rcPrompt(); rcHud(dt); rcPad(); rcDraw();
  if (RC.pan && (RC.uiT -= dt) <= 0) { RC.uiT = 0.25; rcPanDraw(); }
  for (const T of RC.T) { const s = T.s; if (s.ph === 0 && !s.lk && T.host && T.host !== 'me' && !RC.toasted.has(s.rid) && !(e && e.rid === s.rid)) { RC.toasted.add(s.rid); toast('Street race lobby open: ' + RCR[T.ro].n + ' · bets in the Races menu'); } }
}
function rcAutoDrive(dt) {                                  // test hook: drive the route at RC.auto m/s (the checks still apply)
  const M = RC.me; if (!RC.auto || !M || !M.go || M.ft || M.dq) return; const R = RCR[M.ro];
  M.as = M.as === undefined ? rcProg(R, M.p, P.x, P.z) : M.as; M.as += RC.auto * dt; const q = rcAt(R, M.as, 0);
  P.x = q[0]; P.z = q[1]; P.heading = q[2]; P.vx = -Math.sin(q[2]) * RC.auto; P.vz = -Math.cos(q[2]) * RC.auto; P.y = groundAt(q[0], q[1], P.y + 4) + 0.05;
}
function rcPrompt() {
  const e = rcLoad().ent; let act = null;
  if (!rcBusy() && !(window.__jobs && window.__jobs.JB.act) && Math.hypot(P.vx, P.vz) < 6 && !(e && e.lk)) for (const R of RCR) { const d = Math.hypot(P.x - R.W[0][0], P.z - R.W[0][1]); if (d > 30) continue;
    const T = RC.T[RCR.indexOf(R)], s = T.s, lob = s.ph === 0 && !s.lk && T.host; act = { ro: RCR.indexOf(R), t: (e && e.rid === s.rid ? 'Race lobby · ' + Math.ceil(s.tl) + ' s' : lob ? 'Join the race · ' + R.n : 'Street race · ' + R.n) }; break; }
  RC.act = act; const b = $('rcP'); b.hidden = !act || RC.pan || RC.resOn; if (act) { const t = act.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; }
}
function rcPad() {                                          // D-pad up at a race prompt opens the race panel (the horn and auto-drive stay out of it)
  const gp = GP.pad; if (!gp) { RC.gpPrev = []; return; } const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
  if (!RC.pan && !RC.resOn && B(12) && !RC.gpPrev[12] && RC.act && !rcBusy() && !(window.__jobs && window.__jobs.JB.act)) { rcPanel(true, RC.act.ro); if (auto) setAuto(false); RC.padT = performance.now(); }
  RC.gpPrev = gp.buttons.map((q, i) => B(i));
}
/* ── HUD: position, lap, time and an arrow to the next checkpoint; the countdown ── */
function rcStand(T) {                                       // [{ id, prog, ft }] best first
  const s = T.s, R = RCR[T.ro], me = myId(), out = [];
  for (const id of rcEnt(T)) { if (id === me) { const M = RC.me; out.push({ id, ft: M && M.ft || 0, dq: M && M.dq, pr: M && M.go ? (M.ft ? R.L : rcProg(R, M.p, P.x, P.z)) : -50 }); continue; }
    const p = RC.peers.find(q => q.id === id), r = p && p.r && p.r.rid === s.rid ? p.r : null; out.push({ id, ft: T.fin.get(id) || 0, dq: !p || (r && r.dq) || T.rej.has(id), pr: r ? (r.ft ? R.L : r.d) : -50 }); }
  if (s.npc) s.nn.forEach((k, i) => { const n = T.host === 'me' ? RC.npcs[i] : null; out.push({ id: 'npc:' + k, ft: n ? n.ft : 0, pr: n ? n.s : (s.np[i] || 0) }); });
  return out.sort((a, b) => (!!a.dq - !!b.dq) || ((a.ft ? 0 : 1) - (b.ft ? 0 : 1)) || (a.ft && b.ft ? a.ft - b.ft : b.pr - a.pr));
}
function rcHud(dt) {
  const e = rcLoad().ent, M = RC.me, hud = $('rcHud'), cd = $('rcCd'); let txt = '', ang = null, big = '';
  if (e && M && !mapOpen) { const T = RC.T[e.ro], s = T.s, R = RCR[e.ro];
    if (s.rid === e.rid) { if (!e.lk) txt = 'Lobby · ' + R.n + ' · starts in ' + Math.max(0, Math.ceil(s.tl)) + ' s · ' + s.ent.length + (s.ent.length === 1 ? ' racer' : ' racers');
      else if (!M.go) { txt = R.n + ' · get ready'; big = String(Math.max(1, Math.ceil(s.tl))); }
      else { const st = rcStand(T), pos = st.findIndex(q => q.id === myId()) + 1, per = R.cps.length / R.laps, lap = Math.min(R.laps, Math.floor(M.p / per) + 1);
        txt = (M.dq ? 'Out' : 'P' + pos + '/' + st.length) + (R.laps > 1 ? ' · Lap ' + lap + '/' + R.laps : '') + ' · ' + rcFmt(M.ft || M.el * 1000) + (M.ft ? ' · finished' : '');
        const c = R.cps[M.p]; if (c && !M.ft && !M.dq) { const dx = c.x - P.x, dz = c.z - P.z, f = [-Math.sin(P.heading), -Math.cos(P.heading)], r = [Math.cos(P.heading), -Math.sin(P.heading)]; ang = Math.atan2(dx * r[0] + dz * r[1], dx * f[0] + dz * f[1]); } } } }
  if (RC.cdT > 0) { RC.cdT -= dt; big = 'GO'; }
  hud.hidden = !txt; if (txt) { const t = $('rcHt'); if (t.textContent !== txt) t.textContent = txt; const a = $('rcAr'); a.hidden = ang === null; if (ang !== null) a.style.transform = 'rotate(' + ang.toFixed(3) + 'rad)'; }
  cd.hidden = !big; if (big && cd.textContent !== big) cd.textContent = big;
}
/* ── the world: one InstancedMesh of arches (checkpoints and start lines) and one of NPC cars, nothing else (≤ 2 draw calls) ── */
const RCDUMMY = new T.Object3D(), RCCOL = new T.Color();
function rcMeshes() {
  if (RC.arch) return; const ag = new T.TorusGeometry(1, 0.05, 6, 28, Math.PI), am = new T.MeshBasicMaterial({ color: 0xffffff });
  RC.arch = new T.InstancedMesh(ag, am, 8); for (let i = 0; i < 8; i++) RC.arch.setColorAt(i, RCCOL.set(0xffffff));   /* the colour buffer is sized by count: fill it before count drops */
  RC.arch.frustumCulled = false; RC.arch.count = 0; RC.arch.visible = false; RC.arch.castShadow = RC.arch.receiveShadow = false; scene.add(RC.arch);
  const cp = carParts('sport', C('#f4f4f4'), false, false, 2), cg = cp.body.geo(); RC.cars = new T.InstancedMesh(cg, carMat, 4); for (let i = 0; i < 4; i++) RC.cars.setColorAt(i, RCCOL.set(0xffffff));
  RC.cars.frustumCulled = false; RC.cars.count = 0; RC.cars.visible = false; scene.add(RC.cars);
}
function rcDraw() {
  rcMeshes(); const out = !(inMall(P.x) || inBank(P.x, P.z) || inSpace(P.x) || onMoon(P.x) || inBunk(P.x, P.z)); let n = 0; const e = rcLoad().ent, M = RC.me;
  const arch = (R, x, z, h, col, sc) => { if (n >= 8) return; RCDUMMY.position.set(x, groundAt(x, z, 120) - 0.2, z); RCDUMMY.rotation.set(0, h, 0); RCDUMMY.scale.setScalar(R.w * (sc || 1)); RCDUMMY.updateMatrix(); RC.arch.setMatrixAt(n, RCDUMMY.matrix); RC.arch.setColorAt(n, RCCOL.set(col)); n++; };
  if (out && e && M && e.lk && !M.ft && !M.dq) { const R = RCR[e.ro]; for (let k = M.p; k < Math.min(R.cps.length, M.p + 2); k++) { const c = R.cps[k], q = rcAt(R, c.s, 0); arch(R, c.x, c.z, q[2], k === R.cps.length - 1 ? 0xffffff : k === M.p ? 0x5cff8a : 0xffb020, k === M.p ? 1 : 0.92); } }
  else if (out) for (const R of RCR) if (Math.hypot(P.x - R.W[0][0], P.z - R.W[0][1]) < 700) arch(R, R.W[0][0], R.W[0][1], R.sh, RC.T[RCR.indexOf(R)].s.ph === 0 ? 0x5cff8a : 0xffd23a);
  RC.arch.count = n; RC.arch.visible = n > 0; if (n) { RC.arch.instanceMatrix.needsUpdate = true; RC.arch.instanceColor.needsUpdate = true; }
  let m = 0; if (out) for (const T of RC.T) { const s = T.s; if (!s.npc || s.ph < 0 || s.ph > 2) continue; const R = RCR[T.ro];
    for (let i = 0; i < s.nn.length && m < 4; i++) { const sv = T.host === 'me' && RC.npcs[i] ? RC.npcs[i].s : s.np[i], lat = T.host === 'me' && RC.npcs[i] ? RC.npcs[i].lat : [2.5, -2.5, 0][i]; if (!Number.isFinite(sv)) continue;
      const q = rcAt(R, Math.min(sv, R.L + 30), lat); if (Math.hypot(q[0] - camera.position.x, q[1] - camera.position.z) > 900) continue;
      RCDUMMY.position.set(q[0], groundAt(q[0], q[1], 120), q[1]); RCDUMMY.rotation.set(0, q[2], 0); RCDUMMY.scale.setScalar(1); RCDUMMY.updateMatrix(); RC.cars.setMatrixAt(m, RCDUMMY.matrix); RC.cars.setColorAt(m, RCCOL.set(RCNPC[s.nn[i]].c)); m++; } }
  RC.cars.count = m; RC.cars.visible = m > 0; if (m) { RC.cars.instanceMatrix.needsUpdate = true; RC.cars.instanceColor.needsUpdate = true; }
}
/* ── the map: start lines (flags), and your route with its next checkpoint ── */
function rcMap(g, k, labels) {
  rcRoutes(); const e = rcLoad().ent, M = RC.me;
  for (const R of RCR) { const x = mpx(R.W[0][0]), y = mpy(R.W[0][1]), a = 5 / k, s = RC.T[RCR.indexOf(R)].s;
    g.fillStyle = '#f6f2e4'; g.fillRect(x - a, y - a, 2 * a, 2 * a); g.fillStyle = '#16171a'; g.fillRect(x - a, y - a, a, a); g.fillRect(x, y, a, a); g.lineWidth = 1.5 / k; g.strokeStyle = s.ph === 0 || s.ph === 1 ? '#5cff8a' : '#0e161e'; g.strokeRect(x - a, y - a, 2 * a, 2 * a);
    if (labels) { g.font = (12 / k) + 'px sans-serif'; g.fillStyle = '#f6f2e4'; g.fillText(R.n + (s.ph === 0 ? ' · lobby' : s.ph === 1 ? ' · racing' : ''), x + 8 / k, y + 4 / k); } }
  if (!(e && M && e.lk)) return; const R = RCR[e.ro];
  g.beginPath(); for (let i = 0; i < R.X.length; i += 4) { const X = mpx(R.X[i]), Y = mpy(R.Z[i]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } if (R.loop) g.closePath(); g.lineWidth = 2.5 / k; g.strokeStyle = 'rgba(255,176,32,.85)'; g.stroke();
  const c = R.cps[Math.min(M.p, R.cps.length - 1)]; let x = c.x, z = c.z;
  if (!labels) { const Rr = 26 * MS / k, dx = x - P.x, dz = z - P.z, l = Math.hypot(dx, dz); if (l > Rr) { x = P.x + dx / l * Rr; z = P.z + dz / l * Rr; } }
  g.beginPath(); g.arc(mpx(x), mpy(z), 6 / k, 0, TAU); g.fillStyle = '#5cff8a'; g.fill(); g.lineWidth = 2 / k; g.strokeStyle = '#0e161e'; g.stroke();
}
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (MAPW || !(inMall(P.x) || inBank(P.x, P.z) || inSpace(P.x) || onMoon(P.x) || inBunk(P.x, P.z))) rcMap(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
/* ── the race panel: the lobby at this start line, the stake, the entrants, and bets on the races you are not in ── */
function rcPanel(on, ro) {
  RC.pan = !!on; $('rcPan').hidden = !on; if (!on) { RC.sig = ''; return; }
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false;
  if (Number.isInteger(ro)) RC.pro = ro; else { const e = rcLoad().ent; RC.pro = e ? e.ro : RC.act ? RC.act.ro : -1; }
  RC.fi = 0; RC.sig = ''; rcPanDraw();
}
function rcBtn(txt, fn, cls, dis) { const b = document.createElement('button'); b.type = 'button'; b.className = 'rcB' + (cls ? ' ' + cls : ''); b.textContent = txt; if (dis) b.disabled = true; b.addEventListener('click', ev => { ev.stopPropagation(); fn(); RC.sig = ''; rcPanDraw(); }); return b; }
function rcPanDraw() {
  if (!RC.pan) return; rcRoutes(); const o = rcLoad(), e = o.ent, ro = RC.pro, me = myId();
  const bt = RC.T.filter(T => T.s.ph === 0 && T.s.rid && !(e && e.rid === T.s.rid) && T.s.tl > 0.5 && (T.host !== 'me'));
  if (!bt.some(T => T.ro === RC.bro)) RC.bro = bt.length ? bt[0].ro : -1;
  const sig = JSON.stringify([ro, e && [e.rid, e.lk], RC.T.map(T => [T.s.rid, T.s.ph, T.s.lk, T.s.ent, Math.ceil(T.s.tl), T.host === 'me']), RC.ti, RC.bi, RC.bro, o.bets.map(b => b.id), MONEY.v, rcWx()]);
  if (sig === RC.sig) return; RC.sig = sig;
  const box = $('rcBody'); box.textContent = ''; const add = (tag, cls, txt) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt !== undefined) el.textContent = txt; box.appendChild(el); return el; };
  if (ro >= 0) { const R = RCR[ro], T = RC.T[ro], s = T.s, mine = !!(e && e.rid === s.rid && s.rid);
    $('rcTt').textContent = R.n;
    add('div', 'rcI rcSub', (R.loop ? R.laps + ' laps · ' : 'Sprint · ') + (R.L / 1000).toFixed(1) + ' km · ' + (RCWX[rcWx()] || 'Clear skies'));
    const live = rcLive(T) && T.host !== 'me', lobby = s.ph === 0 && !!s.rid;
    add('div', !mine && !lobby && s.ph !== 1 ? 'rcI rcHelp' : 'rcI', mine ? (e.lk ? 'On the grid' : 'You are in · starts in ' + Math.max(0, Math.ceil(s.tl)) + ' s · stay by the start line') : lobby && live ? 'Lobby open · ' + $$(RCTIER[s.ti]) + ' entry · starts in ' + Math.max(0, Math.ceil(s.tl)) + ' s' : s.ph === 1 ? 'A race is on here · ' + rcFmt(s.el * 1000) : 'No race here yet. Pick a stake: alone you race three NPC drivers for a purse; with others, the winner takes the pot (less 10%).');
    if (lobby || s.ph === 1) { const ul = add('ul', 'rcL'); for (const q of rcField(T)) { const li = document.createElement('li'); li.textContent = q.nm + (q.id === me ? ' (you)' : '') + (q.npc ? ' · NPC' + (s.lk ? '' : ' (if solo)') : ''); ul.appendChild(li); } }
    if (mine && !e.lk) { const r = add('div', 'rcRow'); r.appendChild(rcBtn('Leave · refund ' + $$(e.fee), () => rcLeave(), 'sec')); }
    else if (!e && lobby && live) { const r = add('div', 'rcRow'); r.appendChild(rcBtn('Join · ' + $$(RCTIER[s.ti]), () => { if (rcJoin(ro)) toast('You are in: stay by the start line'); }, '', s.tl <= RCLOCK + 0.5)); }
    else if (!e && !rcLive(T)) { const near = Math.hypot(P.x - R.W[0][0], P.z - R.W[0][1]) < 30, rk = jbRankOf('racing');
      const r = add('div', 'rcRow rcTier'); r.appendChild(rcBtn('−', () => { RC.ti = Math.max(0, RC.ti - 1); }, 'sec sm')); const sp = document.createElement('span'); sp.className = 'rcV'; sp.textContent = $$(RCTIER[RC.ti]) + (rk < RCTIERR[RC.ti] ? ' · rank ' + RCTIERR[RC.ti] : ''); r.appendChild(sp); r.appendChild(rcBtn('+', () => { RC.ti = Math.min(RCTIER.length - 1, RC.ti + 1); }, 'sec sm'));
      const r2 = add('div', 'rcRow'); r2.appendChild(rcBtn(near ? 'Start race · ' + $$(RCTIER[RC.ti]) : 'Drive to the start line', () => { if (rcBusy()) { toast('Not now'); return; } if (rcStartLobby(ro, RC.ti)) toast('Lobby open: 20 s for others to join'); }, '', !near || rk < RCTIERR[RC.ti] || MONEY.v < RCTIER[RC.ti])); }
  } else $('rcTt').textContent = 'Street races';
  add('div', 'rcH', 'Bets');
  if (RC.bro < 0) add('div', 'rcI', 'No lobby is open to bet on right now. Start lines are the flags on the map.');
  else { const T = RC.T[RC.bro], s = T.s, fld = rcField(T), names = fld.map(q => q.nm), mineB = o.bets.filter(b => b.rid === s.rid), tot = mineB.reduce((a, b) => a + b.amt, 0);
    if (bt.length > 1) { const r = add('div', 'rcRow'); r.appendChild(rcBtn(RCR[RC.bro].n + ' ▸', () => { const i = bt.findIndex(q => q.ro === RC.bro); RC.bro = bt[(i + 1) % bt.length].ro; }, 'sec')); }
    add('div', 'rcI', RCR[RC.bro].n + ' · bets close in ' + Math.max(0, Math.ceil(s.tl)) + ' s · your bets ' + $$(tot) + ' of ' + $$(RCBETCAP));
    const r = add('div', 'rcRow rcTier'); r.appendChild(rcBtn('−', () => { RC.bi = Math.max(0, RC.bi - 1); }, 'sec sm')); const sp = document.createElement('span'); sp.className = 'rcV'; sp.textContent = 'Stake ' + $$(RCBET[RC.bi]); r.appendChild(sp); r.appendChild(rcBtn('+', () => { RC.bi = Math.min(RCBET.length - 1, RC.bi + 1); }, 'sec sm'));
    const ul = add('div', 'rcBL'); for (const q of fld) { const od = rcOdds(names, q.nm); ul.appendChild(rcBtn(q.nm + ' · ×' + od.toFixed(2), () => rcBet(RC.bro, q.id, RCBET[RC.bi]), 'bet', tot + RCBET[RC.bi] > RCBETCAP || MONEY.v < RCBET[RC.bi])); }
    for (const b of mineB) add('div', 'rcI', 'Your bet: ' + $$(b.amt) + ' on ' + b.nm + ' at ×' + b.odds.toFixed(2)); }
  const others = o.bets.filter(b => RC.bro < 0 || b.rid !== RC.T[RC.bro].s.rid); if (others.length) add('div', 'rcI', 'Open bets: ' + others.map(b => $$(b.amt) + ' on ' + b.nm).join(', '));
  rcFocus(0);
}
function rcFoc() { const host = RC.resOn ? $('rcRes') : $('rcPan'); return [...host.querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null); }
function rcFocus(d) { const L = rcFoc(); if (!L.length) return; RC.fi = ((RC.fi + d) % L.length + L.length) % L.length; L.forEach((b, i) => b.classList.toggle('foc', i === RC.fi)); try { L[RC.fi].scrollIntoView({ block: 'nearest' }); } catch (e) {} }
function rcClick() { const L = rcFoc(), b = L[RC.fi]; if (b) b.click(); }
/* ── the results screen ── */
function rcResShow(on) {
  RC.resOn = !!on; $('rcRes').hidden = !on; if (!on || !RC.res) return; const q = RC.res, R = RCR[q.ro], ol = $('rcRl'); ol.textContent = '';
  $('rcRt').textContent = 'Results · ' + R.n;
  q.v.forEach(([id, ft], i) => { const li = document.createElement('li'); if (id === q.me) li.className = 'me'; const a = document.createElement('b'), t = document.createElement('span');
    a.textContent = (i + 1) + '. ' + (q.names.get(id) || (id.startsWith('npc:') ? (RCNPC[+id.slice(4)] || {}).n : id === q.me ? NET.name : 'Driver')) + (id === q.me ? ' (you)' : ''); t.textContent = rcFmt(ft); li.append(a, t); ol.appendChild(li); });
  if (q.pos < 0) { const li = document.createElement('li'); li.className = 'me'; li.textContent = NET.name + ' (you) · DNF'; ol.appendChild(li); }
  $('rcRs').textContent = (q.pay > 0 ? (q.solo ? 'Purse ' : 'Pot ') + $$(q.pay) : 'No pay') + ' · entry ' + $$(q.fee) + (q.xp ? ' · +' + q.xp + ' racing rep' : '');
  RC.fi = 0; rcFocus(0);
}
/* ── the Jobs panel: racing now counts (its line is drawn here, the panel's own lines are untouched) ── */
function rcJobRow() {
  const L = $('jbL'), i = JBJOBS.findIndex(j => j[0] === 'racing'), li = L && L.children[i]; if (!li) return; const xp = jbLoad().rep.racing || 0, r = jbRank(xp), nx = r < 10 ? JBREPT[r] : null;
  li.className = ''; li.textContent = ''; const h = document.createElement('div'); h.className = 'jbN'; h.textContent = 'Street racing · rank ' + r + ' · ×' + jbMult(r).toFixed(2); li.appendChild(h);
  const bar = document.createElement('u'), fill = document.createElement('s'); fill.style.width = (nx ? Math.round(100 * (xp - JBREPT[r - 1]) / (nx - JBREPT[r - 1])) : 100) + '%'; bar.appendChild(fill); li.appendChild(bar);
  const s = document.createElement('div'); s.className = 'jbS'; s.textContent = (nx ? xp + ' / ' + nx + ' rep to rank ' + (r + 1) : xp + ' rep · top rank') + ' · race at the start lines (flags on the map) · ' + RCTIER.map((v, k) => (r >= RCTIERR[k] ? '✓ ' : '🔒 ' + RCTIERR[k] + ' ') + $$(v)).join(', '); li.appendChild(s);
}
{ const _jp = jbPanel; jbPanel = function (on) { const v = _jp(on); try { if (on) rcJobRow(); } catch (e) { /* the jobs panel must open */ } return v; }; }
/* ── wrappers: the horn, jobs and resets keep out of a race ── */
{ const _mh = msHorn; msHorn = function () { if (RC.act || RC.pan || RC.resOn || performance.now() - (RC.padT || -1e9) < 400) return; return _mh(); }; }   /* D-pad up at a race prompt opens the panel instead of honking */
{ const _jf = jbFrame; jbFrame = function (dt) { const r = _jf(dt); try { if (rcLoad().ent && window.__jobs) { window.__jobs.JB.act = null; $('jbP').hidden = true; } } catch (e) { /* jobs must run */ } return r; }; }   /* no job pick-ups while you are entered in a race */
{ const _rs = respawn; respawn = function (turnBack) { const M = RC.me, e = rcLoad().ent; if (M && e && M.go && !M.ft && !M.dq && !turnBack) { const R = RCR[e.ro], c = M.p ? R.cps[M.p - 1] : rcSlot(R, 0), q = M.p ? rcAt(R, c.s, 0) : [c.x, c.z, c.h]; teleport(q[0], q[1], q[2]); M.rs = 1; RC.lx = P.x; RC.lz = P.z; M.as = undefined; toast('Back to the last checkpoint'); return; } return _rs(turnBack); }; }
{ const _ri = readInput; readInput = function (dt) {        /* a race panel open: the pad moves its focus (B closes it, without leaving the car); on the grid: no input */
  if (RC.pan || RC.resOn) { const gp = GP.pad = gpPick(); if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !gpPrev[i];
      if (ed(12) || ed(14)) rcFocus(-1); if (ed(13) || ed(15)) rcFocus(1); if (ed(0)) rcClick(); if (ed(1)) { if (RC.resOn) rcResShow(false); else rcPanel(false); } gpPrev = gp.buttons.map((q, i) => B(i)); }
    inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; return; }
  _ri(dt); if (RC.frz) inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; }; }
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { rcFrame(dt); } catch (e) { RC.errs++; if (RC.errs < 4) console.error('race', e); } }; }
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'rcCss';
  css.textContent = '#rcP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#0e161e;background:#5cff8a;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}#rcP[hidden]{display:none}html.menuOn #rcP{display:none!important}'
    + '#rcHud{position:fixed;right:max(16px,env(safe-area-inset-right,0px));top:calc(100px + env(safe-area-inset-top,0px));display:flex;align-items:center;gap:8px;font:600 14px var(--display);letter-spacing:.06em;text-transform:uppercase;color:#eaffef;background:rgba(14,22,30,.85);border:1px solid #ffb020;border-radius:6px;padding:4px 12px;white-space:nowrap;max-width:calc(100vw - 32px);overflow:hidden;pointer-events:none;z-index:9;box-sizing:border-box}.is-touch #rcHud{top:calc(56px + env(safe-area-inset-top,0px))}#rcHud[hidden]{display:none}'
    + '#rcAr{display:inline-block;width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-bottom:16px solid #5cff8a;flex:none}#rcAr[hidden]{display:none}#rcHt{overflow:hidden;text-overflow:ellipsis}'
    + '#rcCd{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);font:700 88px var(--display);color:#ffd23a;text-shadow:0 4px 18px rgba(0,0,0,.6);pointer-events:none;z-index:9}#rcCd[hidden]{display:none}'
    + '#rcPan,#rcRes{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(400px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.95);border:1px solid #5cff8a;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif)}#rcPan[hidden],#rcRes[hidden]{display:none}#rcPan,#rcRes{scroll-padding-bottom:64px}#rcPan>.rcRow:last-child,#rcRes>.rcRow:last-child{position:sticky;bottom:-12px;margin:0 -12px -12px;padding:6px 0 8px;background:rgb(14,22,30);border-radius:0 0 10px 10px}'
    + '#rcBody{display:flex;flex-direction:column;gap:7px}.rcT{font:700 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#5cff8a;text-align:center}.rcH{font:700 15px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#ffd23a;margin-top:4px}.rcI{font-size:12.5px;opacity:.85;line-height:1.35;text-align:center}'
    + '.rcL{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:4px;justify-content:center}.rcL li{background:rgba(255,255,255,.07);border-radius:5px;padding:3px 8px;font-size:12.5px}.rcRow{display:flex;gap:10px;justify-content:center;align-items:center}.rcV{font:700 16px var(--display);letter-spacing:.05em;min-width:120px;text-align:center}'
    + '.rcBL{display:grid;grid-template-columns:1fr 1fr;gap:6px}.rcB{font:700 15px var(--display);letter-spacing:.08em;text-transform:uppercase;background:#5cff8a;color:#0e161e;border:0;border-radius:8px;padding:8px 14px;min-height:44px;min-width:96px;cursor:pointer}.rcB.sec{background:#3a4450;color:#e9e6dc}.rcB.sm{min-width:44px;padding:8px 10px}.rcB.bet{background:#ffd23a;min-width:0;font-size:13px;padding:6px 8px}.rcB:disabled{opacity:.45;cursor:default}.rcB.foc{outline:3px solid #fff;outline-offset:1px}'
    + '#rcRl{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}#rcRl li{display:flex;justify-content:space-between;gap:10px;background:rgba(255,255,255,.05);border-radius:5px;padding:4px 8px}#rcRl li.me{background:rgba(92,255,138,.18)}#rcRs{text-align:center;font:600 14px var(--display);letter-spacing:.05em;color:#ffd23a}'
    + '@media (max-height:520px){#rcPan,#rcRes{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);padding:8px;gap:5px}#rcBody{gap:5px}.rcBL{grid-template-columns:1fr 1fr 1fr}.rcI{font-size:11.5px}#rcHud{font-size:12px}#rcCd{font-size:64px}#rcPan>.rcRow:last-child,#rcRes>.rcRow:last-child{bottom:-8px;margin:0 -8px -8px;padding:4px 0 6px}}@media (max-height:360px){#rcPan .rcSub,#rcPan .rcHelp{display:none}#rcRl{gap:2px}#rcRl li{padding:1px 8px;font-size:13px}#rcRes .rcT{font-size:15px}#rcRs{font-size:12.5px}}@media (max-width:700px) and (orientation:landscape){.is-touch #rcHud{top:calc(104px + env(safe-area-inset-top,0px))}}'
    + '@media (orientation:portrait){.is-touch #rcP{bottom:auto;top:30%;font-size:15px}.is-touch #rcHud{max-width:calc(100vw - 150px)}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<button id="rcP" type="button" data-touch-ctl hidden>Race</button>'); add('<div id="rcHud" hidden><i id="rcAr" hidden></i><span id="rcHt"></span></div>'); add('<div id="rcCd" hidden></div>');
  add('<div id="rcPan" data-dock role="dialog" aria-label="Street races" hidden><div class="rcT" id="rcTt">Street races</div><div id="rcBody"></div><div class="rcRow"><button id="rcX" class="rcB sec" type="button">Close</button></div></div>');
  add('<div id="rcRes" data-dock role="dialog" aria-label="Race results" hidden><div class="rcT" id="rcRt">Results</div><ol id="rcRl"></ol><div id="rcRs"></div><div class="rcRow"><button id="rcRx" class="rcB" type="button">Close</button></div></div>');
  const on = (id, f) => $(id).addEventListener('click', ev => { ev.stopPropagation(); f(); ev.currentTarget.blur(); });
  on('rcP', () => { if (RC.act && !rcBusy()) rcPanel(true, RC.act.ro); }); on('rcX', () => rcPanel(false)); on('rcRx', () => rcResShow(false));
  for (const id of ['rcPan', 'rcRes']) for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $(id).addEventListener(ev, e => e.stopPropagation(), { passive: true });
  const b = document.createElement('button'); b.id = 'bRace'; b.type = 'button'; b.textContent = 'Races'; $('tMenu').appendChild(b); b.addEventListener('click', ev => { rcPanel(!RC.pan); ev.currentTarget.blur(); });
}
addEventListener('keydown', e => {                          /* capture: F opens the race panel only while a race prompt is up (a job prompt goes first); the panel takes the arrows, Enter, Esc */
  if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
  if (RC.pan || RC.resOn) { const take = ['Escape', 'KeyF', 'Backspace', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter', 'NumpadEnter', 'Space'];
    if (!take.includes(c)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (c === 'Escape' || c === 'KeyF' || c === 'Backspace') { if (RC.resOn) rcResShow(false); else rcPanel(false); } else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(c)) rcFocus(-1); else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(c)) rcFocus(1); else rcClick(); return; }
  if (c === 'KeyF' && !e.repeat && !e.defaultPrevented && RC.act && !rcBusy() && !vkBusyKey() && !(window.__jobs && window.__jobs.JB.act)) { e.preventDefault(); e.stopImmediatePropagation(); rcPanel(true, RC.act.ro); }
}, true);
window.__race = { RC, RCR, RCK, RCTIER, RCTIERR, RCBET, RCBETCAP, RCCUT, RCNPC, RCRAD, rcLoad, rcSave, rcRoutes, rcBuild, rcAt, rcProg, rcSlot, rcCheck, rcOdds, rcVerdict, rcStand, rcField, rcStartLobby, rcJoin, rcLeave, rcEnter, rcBet, rcPanel, rcResShow, rcOut, rcPeers, rcHUn, rcRUn, rcBusy, rcFocus, rcClick, rcRep, rcJobRow,
  jbPanel: v => jbPanel(v), respawn: () => respawn(), msHorn: () => msHorn(), busy: () => rcBusy() };
