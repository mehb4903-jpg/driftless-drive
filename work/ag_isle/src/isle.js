/* ── V134 the private island, tiers 1-2 and the builder (agent ag_isle, FUTURE phase 7 step 1) ──
   Three island plots lie in deep water off three corners of the coast: Pelican Key (north-west), Coral Key (north-east) and Sunset Key (south-east). Each is a
   bare rock (a flat plateau about 3 m above the sea, a sand shore, the sea floor around it) that every V134 player sees; owning one is per player.
   1. Tiers (each paid once by id 't1' / 't2', ledger first, then the cash, then the STATE): Rock ($5M: a dock, a tent, a visitor desk, a 30 m build circle) and
      Retreat ($25M more: a villa, a helipad, a beach with palms, a 54 m build circle, and the bunker dig flag; the bunker itself is the next slice: hooks below).
   2. Getting there: by boat (tie up at the dock: F, D-pad up or the prompt), by the speedboat (take one at your dock), by air (land on the plateau or the
      helipad), and by the island ferry, a Travel menu entry once you own an island (it drops you on foot at your dock).
   3. The builder (on your own island, on foot; ',' / the Island menu button / L3 + D-pad up / the island desk prompt opens the panel): a starter catalogue of
      mansion rooms (stack up to 3 floors), terrace slabs, glass walls, an infinity pool, a rooftop bar (on a room), a beach club, a fishing pier (from the shore
      over the water), mini golf, a stunt ramp, furniture from the home system (free placement), and four terraform presets (raise, lower, beach, lagoon).
      Grid (2 m, 90 degrees) or free placement (0.5 m, 15 degrees; furniture and the leisure pieces). Each piece costs money once (the sink); picking a piece up puts
      it in your island stock, and placing from stock is free (so removing never refunds cash and an old layout can never mint money).
   4. Earnings (modest): the island visitor desk is a business (bizRegister 'isle_fees', registered while you own an island): $120/hr per leisure point
      (beach club 3, mini golf 2, rooftop bar 2, pool 1, pier 1, ramp 1), at most $1,500/hr, upkeep $60/hr, collected in person at the desk, 10 h cap as every
      business. The rate the clock runs at is kept device-local (dd-islep.g): a layout change banks what was earned and restarts the clock. Not sold, not upgraded.
   5. Saves: 'dd-isle'  STATE (newer wins by ts): { v, ts, own: { pl, t, at } | null }.
            'dd-islel' STATE (newer wins by ts): { v, ts, L } with L the compact layout (see ilEnc): 'I' + base64url bytes [1, n, n x 4 bytes, m, m x (type, count)].
            'dd-islep' MONEY-LIKE, device-local, never synced or imported: { v, paid (tier ids), pl, spent, n, seen, g, pend, log }. Every money step runs inside the
            Web Lock 'dd-stocks' (V129 skLocked) with dd-cash adopted first; storage shared but no Web Locks, or a failed lock request: refused; a clock more than
            2 min behind 'seen' moves no money; nothing is written when the page hides. A tier the ledger paid for but the STATE lost (an old import) is restored free.
   6. Multiplayer: presence il = [plot, tier, layout hash] (at most 22 B) while you own an island. The layout itself goes through a named room, 'driftless-isle'
      (the casino's pattern), joined only while an island owner and someone near that island are both online; its presence carries { v, pl, t, h, L }. A peer's
      layout is shown only if its hash matches their il, decoded with hard caps and range checks; without the room their island shows the bare tier model.
      Your own island wins on your plot; on another plot the owner nearest to it is shown.
   Draw calls: an island in view adds at most 3 (opaque, glass, water) plus 2 while building (ghost, grid). No shadows, no lights. Tests: window.__isle. */
const ILK = 'dd-isle', ILLK = 'dd-islel', ILPK = 'dd-islep', ILBACK = 120000, ILCAP = 999999999, ILH = 3.2, ILFL = 3.4, ILFEEPT = 120, ILFEECAP = 1500, ILFEEUP = 60, ILFEEID = 'isle_fees';
const ILSITES = [{ id: 'nw', n: 'Pelican Key', x: -3600, z: -3560, dx: 1, dz: 0, ph: 0.7 }, { id: 'ne', n: 'Coral Key', x: 3560, z: -3520, dx: -1, dz: 0, ph: 2.1 }, { id: 'se', n: 'Sunset Key', x: 3560, z: 3560, dx: -1, dz: 0, ph: 4.3 }];
const ILTIER = [null, { n: 'Rock', price: 5000000, br: 30, cap: 30 }, { n: 'Retreat', price: 25000000, br: 54, cap: 90 }];
const ILTF = 8, ILPEERMAX = 120, ILROOM = 'driftless-isle';
/* the catalogue: index = the type byte in the compact layout (never reorder; 32..47 are kept for the money buildings of later slices) */
const ILCAT = [
  { k: 'rm', n: 'Room module', c: 'Mansion', w: 8, d: 8, h: ILFL, p: 400000, cap: 24, grid: 1, stack: 1, solid: 1, onRoom: 1 },
  { k: 'fl', n: 'Terrace slab', c: 'Mansion', w: 8, d: 8, h: 0.25, p: 120000, cap: 24, grid: 1, onRoom: 1 },
  { k: 'gw', n: 'Glass wall', c: 'Mansion', w: 8, d: 0.3, h: ILFL, p: 90000, cap: 32, grid: 1, solid: 1, onRoom: 1 },
  { k: 'ip', n: 'Infinity pool', c: 'Mansion', w: 12, d: 6, h: 1, p: 1200000, cap: 3, grid: 1, leis: 1 },
  { k: 'rb', n: 'Rooftop bar', c: 'Mansion', w: 6, d: 6, h: 3, p: 650000, cap: 4, grid: 1, onRoom: 2, needRoom: 1, leis: 2 },
  { k: 'bc', n: 'Beach club', c: 'Leisure', w: 12, d: 8, h: 4.5, p: 1500000, cap: 2, free: 1, leis: 3 },
  { k: 'fp', n: 'Fishing pier', c: 'Leisure', w: 3, d: 20, h: 1.2, p: 600000, cap: 2, grid: 1, pier: 1, leis: 1 },
  { k: 'mg', n: 'Mini golf', c: 'Leisure', w: 12, d: 10, h: 0.5, p: 900000, cap: 2, free: 1, leis: 2 },
  { k: 'sr', n: 'Stunt ramp', c: 'Toys', w: 6, d: 12, h: 3.5, p: 250000, cap: 4, grid: 1, ramp: 1, leis: 1 },
  { k: 'tr', n: 'Raise land', c: 'Terraform', w: 18, d: 18, h: 0, p: 80000, cap: ILTF, tf: 1, r: 9 },
  { k: 'tl', n: 'Lower land', c: 'Terraform', w: 18, d: 18, h: 0, p: 80000, cap: ILTF, tf: 2, r: 9 },
  { k: 'tb', n: 'Beach', c: 'Terraform', w: 24, d: 24, h: 0, p: 150000, cap: ILTF, tf: 3, r: 12 },
  { k: 'tg', n: 'Lagoon', c: 'Terraform', w: 20, d: 20, h: 0, p: 300000, cap: ILTF, tf: 4, r: 10 }];
const ILFURN = ['sofa', 'armchair', 'dining', 'coffee', 'plant', 'floorlamp', 'arcade', 'bigtv'];
for (const id of ILFURN) { const f = FURN.find(q => q.id === id); if (f) ILCAT.push({ k: 'f' + id.slice(0, 5), n: f.name, c: 'Furniture', w: f.w, d: f.d, h: f.h, p: 10000 + f.price * 20, cap: 12, free: 1, onRoom: 1, furn: f, solid: f.solid ? 2 : 0 }); }
const ILLEIS = ILCAT.map(c => c.leis || 0);
const IL = { ready: false, errs: 0, why: '', mem: {}, busy: false, last: null, act: null, pan: false, fi: 0, sig: '', uiT: 0, padT: -1e9, gpPrev: [], age: 0, inProps: false,
  view: ILSITES.map(() => null), tierShown: ILSITES.map(() => 0), tfShown: ILSITES.map(() => []), rampShown: ILSITES.map(() => []), rebuild: new Set(), rebT: 0, peerT: 0, peerAt: ILSITES.map(() => -1e9),
  rm: null, joining: false, lastTry: -1e9, rmErr: '', pub: '', pubT: 0, wantT: -1e9, lay: new Map(), dec: new Map(), outS: null, outV: null, rdC: {}, feeT: 0, regd: false, bunkerFn: null,
  hooks: { layout: [], tier: [] }, glass: null, waterM: null, ghostM: null, ghost: null, grid: null, toast: '' };
const BL = { on: false, t: 0, rot: 0, free: false, pin: null, dist: 7, q: null, ok: false, why: '', lv: 0, base: 0, gsig: '', tapD: null, mt: 0 };
const ilNow = () => NET.now();
/* ── the land: a flat plateau, a sand shore, then the sea floor; terraform presets of the shown layout on top ── */
function ilProf(s, x, z, h) {
  const dx = x - s.x, dz = z - s.z, r0 = Math.hypot(dx, dz); if (r0 > 152) return h;
  const a = Math.atan2(dz, dx), d = r0 - (6 * Math.sin(a * 3 + s.ph) + 4 * Math.sin(a * 5 + s.ph * 2)) * sstep(40, 80, r0);
  const hc = d < 60 ? ILH : d < 84 ? mix(ILH, 0.3, sstep(60, 84, d)) : 0.3 - (d - 84) * 0.25; return Math.max(h, hc);
}
function ilTf(k, x, z, h) {
  const L = IL.tfShown[k]; if (!L.length) return h; const s = ILSITES[k];
  for (const q of L) { const dx = x - s.x - q.x, dz = z - s.z - q.z, d = Math.hypot(dx, dz); if (d >= q.r) continue; const w = 1 - sstep(q.r * 0.45, q.r, d);
    if (q.tf === 1) h += 2.5 * w; else if (q.tf === 2) h = Math.max(1.2, h - 2 * w); else if (q.tf === 3) h = mix(h, 0.5, w); else h = mix(h, -2.6, w); }
  return h;
}
const ilFar = (x, z) => (x > -3380 && x < 3340 && z > -3300 && z < 3330) || x < -3800 || x > 3770 || z < -3770 || z > 3770;
function ilSiteAt(x, z) { for (let k = 0; k < ILSITES.length; k++) { const s = ILSITES[k]; if (Math.abs(x - s.x) < 160 && Math.abs(z - s.z) < 160) return k; } return -1; }
{ const _th = terrainH; terrainH = function (x, z, cell) { const h = _th(x, z, cell); if (ilFar(x, z)) return h; const k = ilSiteAt(x, z); if (k < 0) return h; const s = ILSITES[k];
  if (IL.inProps && Math.hypot(x - s.x, z - s.z) < 112) return 999; return ilTf(k, x, z, ilProf(s, x, z, h)); }; }
{ const _bp = buildProps; buildProps = function (cx, cz) { IL.inProps = true; try { return _bp(cx, cz); } finally { IL.inProps = false; } }; }
{ const _tc = tColor; tColor = function (x, z, h, sl, cell) { _tc(x, z, h, sl, cell); if (ilFar(x, z)) return; const k = ilSiteAt(x, z); if (k < 0) return; const s = ILSITES[k], d = Math.hypot(x - s.x, z - s.z); if (d > 70 || h < 2.4) return;
  const v = 0.5 + 0.5 * perlin((x + SX) / 19, (z + SZ) / 19), w = (1 - sstep(56, 70, d)) * sstep(2.4, 2.9, h);
  if (IL.tierShown[k] >= 2) { _r = mix(_r, mix(0.27, 0.36, v), w * 0.7); _g = mix(_g, mix(0.5, 0.6, v), w * 0.7); _b = mix(_b, mix(0.2, 0.26, v), w * 0.7); }
  else { _r = mix(_r, mix(0.42, 0.55, v), w); _g = mix(_g, mix(0.39, 0.5, v), w); _b = mix(_b, mix(0.34, 0.44, v), w); } }; }
/* stunt ramps are ground you can drive up (90-degree pieces, so an axis-aligned wedge) */
{ const _ga = groundAt; groundAt = function (x, z, y) { const g = _ga(x, z, y); if (ilFar(x, z)) return g; const k = ilSiteAt(x, z); if (k < 0) return g; const R = IL.rampShown[k]; if (!R.length) return g;
  let best = g; for (const q of R) { if (x < q.x0 || x > q.x1 || z < q.z0 || z > q.z1) continue; const f = q.ax ? (x - q.x0) / (q.x1 - q.x0) : (z - q.z0) / (q.z1 - q.z0), u = q.up ? f : 1 - f, v = q.y + 3.5 * u;
    if (v > best && y > v - 2.5) best = v; } return best; }; }
function ilRebuildChunks(k) { const s = ILSITES[k]; try { for (const c of [...chunks.values()]) { const x0 = c.cx * CH, z0 = c.cz * CH; if (x0 + CH > s.x - 160 && x0 < s.x + 160 && z0 + CH > s.z - 160 && z0 < s.z + 160) { c.trees = null; buildChunk(c.cx, c.cz, c.lod); } } } catch (e) { /* rebuilt when it reloads */ } }
/* ── the compact layout: 'I' + base64url bytes [1, n, n x (type | lv << 6, x + 128, z + 128, rot), m, m x (type, count)]; x and z in half metres from the centre ── */
const ILB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function ilB64(a) { let s = ''; for (let i = 0; i < a.length; i += 3) { const n = (a[i] << 16) | ((a[i + 1] || 0) << 8) | (a[i + 2] || 0); s += ILB[n >> 18 & 63] + ILB[n >> 12 & 63] + (i + 1 < a.length ? ILB[n >> 6 & 63] : '') + (i + 2 < a.length ? ILB[n & 63] : ''); } return s; }
function ilUnB64(s) { const out = []; let n = 0, b = 0; for (const ch of s) { const v = ILB.indexOf(ch); if (v < 0) return null; n = (n << 6) | v; b += 6; if (b >= 8) { b -= 8; out.push((n >> b) & 255); } } return out; }
function ilEnc(Ly) { const a = [1, Ly.pcs.length]; for (const p of Ly.pcs) a.push(p.t | (p.lv << 6), p.x + 128, p.z + 128, p.r); const st = Object.keys(Ly.st).filter(t => Ly.st[t] > 0);
  a.push(st.length); for (const t of st) a.push(+t, Math.min(255, Ly.st[t])); return 'I' + ilB64(a); }
function ilDec(s, max) {                                            /* never trusts the source: types, ranges, caps; null if malformed */
  if (typeof s !== 'string' || s.length > 1600 || s[0] !== 'I') return null; const a = ilUnB64(s.slice(1)); if (!a || a.length < 3 || a[0] !== 1) return null;
  const n = a[1]; if (n > (max || ILPEERMAX) || a.length < 2 + n * 4 + 1) return null; const pcs = [], cnt = {}; let tf = 0;
  for (let i = 0; i < n; i++) { const o = 2 + i * 4, t = a[o] & 63, lv = a[o] >> 6, C = ILCAT[t]; if (!C) continue; const x = a[o + 1] - 128, z = a[o + 2] - 128, r = a[o + 3];
    if (r > 23 || Math.hypot(x, z) > 2 * 104 || (lv > 0 && !C.onRoom) || lv > 3) continue; if ((cnt[t] = (cnt[t] || 0) + 1) > C.cap) continue; if (C.tf && ++tf > ILTF) continue; pcs.push({ t, lv, x, z, r }); }
  const st = {}, m = a[2 + n * 4]; if (a.length < 3 + n * 4 + m * 2) return null; for (let i = 0; i < m; i++) { const t = a[3 + n * 4 + i * 2], c = a[4 + n * 4 + i * 2]; if (ILCAT[t] && c > 0) st[t] = Math.min(c, 99); }
  return { pcs, st };
}
const ilHash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
/* ── storage: STATE (own, layout) and the money-like ledger; always read fresh for money, cached by raw string for display ── */
function ilRaw(k) { let s = null; try { s = localStorage.getItem(k); } catch (e) { s = null; } return s == null ? (IL.mem[k] === undefined ? null : IL.mem[k]) : s; }
function ilJson(k) { const s = ilRaw(k); if (s == null) return null; try { const o = JSON.parse(s); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } }
function ilWrite(k, o) { const s = JSON.stringify(o); IL.mem[k] = s; try { localStorage.setItem(k, s); } catch (e) { /* memory keeps it */ } IL.sig = ''; IL.dirty = true; }
const ilI = (v, a, b, d) => Number.isFinite(v) ? clamp(Math.round(v), a, b) : d;
function ilState() { const o = ilJson(ILK) || {}, q = o.own, out = { v: 1, ts: ilI(o.ts, 0, 9e15, 0), own: null };
  if (q && typeof q === 'object' && Number.isInteger(q.pl) && q.pl >= 0 && q.pl < ILSITES.length && (q.t === 1 || q.t === 2)) out.own = { pl: q.pl, t: q.t, at: ilI(q.at, 0, 9e15, 0) }; return out; }
function ilSaveState(S) { S.ts = Math.max(ilNow(), (S.ts || 0) + 1); ilWrite(ILK, S); }
function ilLayout() { const o = ilJson(ILLK) || {}, Ly = ilDec(o.L, 200) || { pcs: [], st: {} }; Ly.ts = ilI(o.ts, 0, 9e15, 0); return Ly; }
function ilSaveLayout(Ly, ts) { const L = ilEnc(Ly), o = { v: 1, ts: Math.max(ts || ilNow(), (Ly.ts || 0) + 1), L }; ilWrite(ILLK, o); return o; }
function ilLedger() {                                               /* MONEY-LIKE, device-local */
  const o = ilJson(ILPK) || {}, A = v => Array.isArray(v) ? v : [];
  const out = { v: 1, paid: A(o.paid).filter(x => x === 't1' || x === 't2'), pl: Number.isInteger(o.pl) && o.pl >= 0 && o.pl < ILSITES.length ? o.pl : -1, spent: ilI(o.spent, 0, 1e12, 0), n: ilI(o.n, 0, 1e7, 0),
    seen: ilI(o.seen, 0, 9e15, 0), g: ilI(o.g, 0, 1000, 0), pend: null, log: [] };
  if (o.pend && typeof o.pend === 'object' && typeof o.pend.L === 'string' && o.pend.L.length < 1700 && Number.isFinite(o.pend.ts)) out.pend = { L: o.pend.L, ts: o.pend.ts };
  for (const a of A(o.log)) if (Array.isArray(a) && a.length === 2 && Number.isFinite(a[0]) && typeof a[1] === 'string') out.log.push([a[0], a[1].slice(0, 100)]);
  out.paid = [...new Set(out.paid)]; out.log = out.log.slice(-10); return out; }
function ilSaveLedger(R) { R.log = R.log.slice(-10); ilWrite(ILPK, R); }
function ilC(k, f) { const s = ilRaw(k), c = IL.rdC[k]; if (c && c.s === s) return c.v; const v = f(); IL.rdC[k] = { s, v }; return v; }   /* display copies: never mutate them */
const ilStateC = () => ilC(ILK, ilState), ilLayoutC = () => ilC(ILLK, ilLayout), ilLedgerC = () => ilC(ILPK, ilLedger);
const ilLog = (R, t) => { R.log.push([ilNow(), t]); R.log = R.log.slice(-10); };
function ilShared() { try { void localStorage.length; return true; } catch (e) { return false; } }
const ilCanLock = () => { try { return !!(navigator.locks && navigator.locks.request); } catch (e) { return false; } };
const ILNOLOCK = 'this browser has no Web Locks, so island purchases are off here (two tabs could otherwise charge twice)';
function ilLocked(fn) {                                             /* one money step at a time across tabs (the market's Web Lock, as V129 skLocked); fn runs once, or never */
  return new Promise(res => { let ran = false; const go = () => { if (ran) return null; ran = true; let r; try { r = fn(); } catch (e) { r = { ok: false, why: 'error' }; if (IL.errs++ < 4) console.error('isle', e); } res(r); return null; };
    const no = why => { if (ran) return; ran = true; IL.why = why; res({ ok: false, why }); };
    if (!ilShared()) { go(); return; }
    if (!ilCanLock()) { no(ILNOLOCK); return; }
    try { navigator.locks.request('dd-stocks', go).catch(() => no('the island lock failed: try again')); } catch (e) { no('the island lock failed: try again'); } });
}
const ilCash = () => skCash();                                      /* adopt the stored dd-cash before any money moves (V129) */
/* ── geometry of one island: what the tier brings, and where ── */
function ilAxes(k) { const s = ILSITES[k], px = -s.dz, pz = s.dx; return { s, dx: s.dx, dz: s.dz, px, pz, at: (f, r) => [s.x + s.dx * f + px * r, s.z + s.dz * f + pz * r] }; }
function ilFixed(k, t) {                                            /* fixed pieces as rects { x, z, hw, hd, a } (relative), plus points of interest */
  const F = ilAxes(k), out = [], rel = (f, r) => { const p = F.at(f, r); return [p[0] - F.s.x, p[1] - F.s.z]; }, ax = F.dx !== 0;
  const R = (f, r, wf, wr) => { const p = rel(f, r); out.push({ x: p[0], z: p[1], hw: ax ? wf / 2 : wr / 2, hd: ax ? wr / 2 : wf / 2, a: 0 }); };
  R(86, 0, 52, 4.4); R(18, 8, 6, 6); R(62, 5, 4, 4);
  if (t >= 2) { R(-6, 0, 16, 22); R(4, -30, 18, 18); }
  return out;
}
function ilSpots(k, t) { const F = ilAxes(k); return { dockEnd: F.at(110, 0), dockRoot: F.at(66, 0), boat: F.at(104, 5), desk: F.at(62, 5), door: t >= 2 ? F.at(3, 0) : F.at(14.5, 8), heli: F.at(4, -30), tent: F.at(18, 8), hd: Math.atan2(-F.dx, -F.dz) }; }
const ilGround = (x, z) => terrainH(x, z, 5);
function ilPieceAt(k, p) { const s = ILSITES[k]; return { x: s.x + p.x * 0.5, z: s.z + p.z * 0.5, a: p.r * Math.PI / 12 }; }
function ilRect(p) { const C = ILCAT[p.t], a = p.r * Math.PI / 12; return { x: p.x * 0.5, z: p.z * 0.5, hw: C.w / 2, hd: C.d / 2, a }; }
function ilHit(A, B) {                                              /* two rotated rectangles overlap (separating axes), touching is fine */
  const ax = [[Math.cos(A.a), -Math.sin(A.a)], [Math.sin(A.a), Math.cos(A.a)], [Math.cos(B.a), -Math.sin(B.a)], [Math.sin(B.a), Math.cos(B.a)]], dx = B.x - A.x, dz = B.z - A.z;
  for (const u of ax) { const pa = (R, v) => Math.abs(Math.cos(R.a) * v[0] - Math.sin(R.a) * v[1]) * R.hw + Math.abs(Math.sin(R.a) * v[0] + Math.cos(R.a) * v[1]) * R.hd;
    if (Math.abs(dx * u[0] + dz * u[1]) >= pa(A, u) + pa(B, u) - 0.06) return false; }
  return true;
}
function ilCorners(R) { const c = Math.cos(R.a), s = Math.sin(R.a), o = []; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) o.push([R.x + i * R.hw * c + j * R.hd * s, R.z - i * R.hw * s + j * R.hd * c]); return o; }
function ilBaseY(k, p, pcs) {                                       /* lv 0 stands on the ground; upper levels on the room below (its ground) */
  if (p.lv > 0) { const R = ilRect(p); for (const q of pcs) if (q !== p && q.t === 0 && q.lv === p.lv - 1) { const Q = ilRect(q); if (Math.abs(Q.x - R.x) < Q.hw + 0.01 && Math.abs(Q.z - R.z) < Q.hd + 0.01) return ilBaseY(k, q, pcs) + ILFL; } }
  const w = ilPieceAt(k, p); return ilGround(w.x, w.z) + p.lv * ILFL;
}
/* ── the meshes: tier pieces and every placed piece merged into one opaque GB, one glass GB, one water GB ── */
function ilAdd(b, w, yaw) { const c = Math.cos(yaw), s = Math.sin(yaw);   /* a local box (lx right, lz forward) into world space */
  return (x0, x1, y0, y1, z0, z1, col) => { const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; b.obox(w.x + mx * c + mz * s, y0, y1, w.z - mx * s + mz * c, c, -s, (x1 - x0) / 2, (z1 - z0) / 2, col); }; }
const ILCOL = { wh: C('#efece4'), cr: C('#e2d6bc'), wd: C('#8a6a45'), dw: C('#5a4030'), dk: C('#2b3038'), st: C('#9aa3ab'), yl: C('#ffd23a'), rd: C('#c8463a'), gn: C('#3f8a4a'), tl: C('#3fb0c8'), sd: C('#e8d6a0'), pk: C('#ff6fb0'), rk: C('#7a7066'), cv: C('#d9cfae'), fl: C('#2f8f4a'), lf: C('#3f7a2a'), tr: C('#7a5a3a') };
function ilPalm(b, x, z, y) { b.obox(x, y, y + 6.5, z, 1, 0, 0.18, 0.18, ILCOL.tr); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.obox(x + Math.cos(a) * 1.3, y + 6.2, y + 6.5, z + Math.sin(a) * 1.3, Math.cos(a), Math.sin(a), 1.4, 0.35, ILCOL.lf); } }
function ilTierGeo(k, t, b, gl) {
  const F = ilAxes(k), S = ilSpots(k, t), Y = (p) => ilGround(p[0], p[1]);
  { const a = F.at(66, 0), e = F.at(110, 0), x0 = Math.min(a[0], e[0]) - (F.dx ? 0 : 1.6), x1 = Math.max(a[0], e[0]) + (F.dx ? 0 : 1.6), z0 = Math.min(a[1], e[1]) - (F.dz ? 0 : 1.6), z1 = Math.max(a[1], e[1]) + (F.dz ? 0 : 1.6);
    b.box(x0, x1, 0.75, 1.0, z0, z1, ILCOL.wd); for (let f = 70; f <= 110; f += 5) for (const r of [-1.4, 1.4]) { const p = F.at(f, r); b.box(p[0] - 0.14, p[0] + 0.14, -5, 1.25, p[1] - 0.14, p[1] + 0.14, ILCOL.dw); } }
  { const p = S.tent, y = Y(p); prism(b, p[0], p[1], y, y + 2.6, 2.4, 0.15, 4, ILCOL.cv, Math.PI / 4); b.box(p[0] - 0.5, p[0] + 0.5, y, y + 1.6, p[1] - 0.5, p[1] + 0.5, ILCOL.dk);
    const f = F.at(22, 3); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.box(f[0] + Math.cos(a) * 0.6 - 0.15, f[0] + Math.cos(a) * 0.6 + 0.15, Y(f), Y(f) + 0.25, f[1] + Math.sin(a) * 0.6 - 0.15, f[1] + Math.sin(a) * 0.6 + 0.15, ILCOL.rk); }
    b.box(f[0] - 0.4, f[0] + 0.4, Y(f), Y(f) + 0.35, f[1] - 0.1, f[1] + 0.1, ILCOL.dw); }
  { const p = S.desk, y = Y(p), A = ilAdd(b, { x: p[0], z: p[1] }, S.hd); A(-1.2, 1.2, y, y + 1.1, -0.5, 0.5, ILCOL.wd); A(-1.3, 1.3, y + 1.1, y + 1.2, -0.6, 0.6, ILCOL.wh); A(-0.05, 0.05, y + 1.2, y + 3, -0.05, 0.05, ILCOL.st); A(-1.4, 1.4, y + 2.9, y + 3.1, -1, 1, ILCOL.yl); }
  { const p = F.at(30, -6), y = Y(p); b.box(p[0] - 0.08, p[0] + 0.08, y, y + 8, p[1] - 0.08, p[1] + 0.08, ILCOL.st); const A = ilAdd(b, { x: p[0], z: p[1] }, S.hd); A(0.1, 2.3, y + 6.6, y + 7.9, -0.03, 0.03, ILCOL.tl); }
  if (t < 2) return;
  { const c = F.at(-6, 0), y = Y(c), ax = F.dx !== 0, hx = ax ? 8 : 11, hz = ax ? 11 : 8;
    b.box(c[0] - hx, c[0] + hx, y - 1, y + 0.4, c[1] - hz, c[1] + hz, ILCOL.cr); b.box(c[0] - hx + 0.3, c[0] + hx - 0.3, y + 0.4, y + 1.2, c[1] - hz + 0.3, c[1] + hz - 0.3, ILCOL.wh);
    gl.box(c[0] - hx + 0.35, c[0] + hx - 0.35, y + 1.2, y + 3.0, c[1] - hz + 0.35, c[1] + hz - 0.35, ILCOL.tl); b.box(c[0] - hx, c[0] + hx, y + 3.0, y + 3.6, c[1] - hz, c[1] + hz, ILCOL.wh);
    const ux = ax ? 6 : 8, uz = ax ? 8 : 6, o = F.at(-9, 0); b.box(o[0] - ux, o[0] + ux, y + 3.6, y + 4.4, o[1] - uz, o[1] + uz, ILCOL.wh); gl.box(o[0] - ux + 0.3, o[0] + ux - 0.3, y + 4.4, y + 6.4, o[1] - uz + 0.3, o[1] + uz - 0.3, ILCOL.tl);
    b.box(o[0] - ux - 0.4, o[0] + ux + 0.4, y + 6.4, y + 7.0, o[1] - uz - 0.4, o[1] + uz + 0.4, ILCOL.cr); const d = S.door; b.box(d[0] - 1.1, d[0] + 1.1, y + 0.4, y + 2.6, d[1] - 1.1, d[1] + 1.1, ILCOL.dw); }
  { const h = S.heli, y = Y(h) + 0.25; prism(b, h[0], h[1], Y(h) - 0.6, y, 8.6, 8.6, 16, ILCOL.dk); prism(b, h[0], h[1], y, y + 0.02, 7.6, 7.6, 16, ILCOL.yl); prism(b, h[0], h[1], y + 0.02, y + 0.04, 7.1, 7.1, 16, ILCOL.dk);
    b.box(h[0] - 2, h[0] - 1.3, y + 0.04, y + 0.06, h[1] - 2.5, h[1] + 2.5, ILCOL.wh); b.box(h[0] + 1.3, h[0] + 2, y + 0.04, y + 0.06, h[1] - 2.5, h[1] + 2.5, ILCOL.wh); b.box(h[0] - 1.3, h[0] + 1.3, y + 0.04, y + 0.06, h[1] - 0.35, h[1] + 0.35, ILCOL.wh); }
  for (let i = 0; i < 9; i++) { const a = Math.atan2(-F.dz, -F.dx) + (i - 4) * 0.28, r = 66 + (i % 3) * 3, x = F.s.x + Math.cos(a) * r, z = F.s.z + Math.sin(a) * r, y = ilGround(x, z);
    if (i % 2) ilPalm(b, x, z, y); else { prism(b, x, z, y + 2.3, y + 2.7, 1.6, 0.1, 8, i % 4 ? ILCOL.rd : ILCOL.yl); b.box(x - 0.04, x + 0.04, y, y + 2.4, z - 0.04, z + 0.04, ILCOL.wh); b.box(x + 1, x + 1.6, y, y + 0.35, z - 1, z + 1, ILCOL.wh); } }
}
function ilPieceGeo(b, gl, wa, C, w, yaw, y) {                     /* one catalogue piece at world w, facing yaw, standing at y */
  const A = ilAdd(b, w, yaw), G = ilAdd(gl, w, yaw), Wt = ilAdd(wa, w, yaw), hw = C.w / 2, hd = C.d / 2, K = ILCOL;
  switch (C.k) {
    case 'rm': A(-hw, hw, y - 1.5, y + 0.3, -hd, hd, K.cr); A(-hw, hw, y + 0.3, y + 0.9, hd - 0.25, hd, K.wh); A(-hw, hw, y + 0.3, y + 0.9, -hd, -hd + 0.25, K.wh); A(-hw, -hw + 0.25, y + 0.3, y + 0.9, -hd, hd, K.wh); A(hw - 0.25, hw, y + 0.3, y + 0.9, -hd, hd, K.wh);
      A(-hw, -hw + 0.4, y + 0.3, y + 3.1, -hd, -hd + 0.4, K.wh); A(hw - 0.4, hw, y + 0.3, y + 3.1, -hd, -hd + 0.4, K.wh); A(-hw, -hw + 0.4, y + 0.3, y + 3.1, hd - 0.4, hd, K.wh); A(hw - 0.4, hw, y + 0.3, y + 3.1, hd - 0.4, hd, K.wh);
      G(-hw + 0.1, hw - 0.1, y + 0.9, y + 2.8, -hd + 0.05, hd - 0.05, K.tl); A(-hw, hw, y + 2.8, y + 3.1, -hd, hd, K.wh); A(-hw - 0.2, hw + 0.2, y + 3.1, y + ILFL, -hd - 0.2, hd + 0.2, K.wd); A(-1, 1, y + 0.3, y + 2.4, hd - 0.02, hd + 0.02, K.dw); break;
    case 'fl': A(-hw, hw, y - 1.2, y + C.h, -hd, hd, K.wd); for (const i of [-1, 1]) A(-hw, hw, y + C.h, y + C.h + 0.9, i * hd - 0.05, i * hd + 0.05, K.wh); break;
    case 'gw': A(-hw, hw, y - 0.6, y + 0.15, -hd, hd, K.dk); G(-hw, hw, y + 0.15, y + C.h - 0.15, -hd + 0.05, hd - 0.05, K.tl); A(-hw, hw, y + C.h - 0.15, y + C.h, -hd, hd, K.dk); for (const x of [-hw, 0, hw]) A(x - 0.08, x + 0.08, y, y + C.h, -hd, hd, K.dk); break;
    case 'ip': A(-hw, hw, y - 1, y + 1, -hd, -hd + 0.6, K.wh); A(-hw, hw, y - 1, y + 1, hd - 0.6, hd, K.wh); A(-hw, -hw + 0.6, y - 1, y + 1, -hd, hd, K.wh); A(hw - 0.6, hw, y - 1, y + 0.85, -hd, hd, K.st);
      A(-hw + 0.6, hw - 0.6, y - 1, y + 0.2, -hd + 0.6, hd - 0.6, K.tl); Wt(-hw + 0.6, hw - 0.4, y + 0.82, y + 0.9, -hd + 0.6, hd - 0.6, K.tl); for (const z of [-1.5, 1.5]) A(-hw - 1.6, -hw - 0.4, y, y + 0.35, z - 0.4, z + 0.4, K.wh); break;
    case 'rb': A(-hw, hw, y, y + 0.15, -hd, hd, K.wd); A(-2.4, 2.4, y + 0.15, y + 1.15, 1.2, 2, K.dw); A(-2.5, 2.5, y + 1.15, y + 1.25, 1.1, 2.1, K.wh); A(-2.4, 2.4, y + 1.0, y + 1.08, 1.98, 2.02, K.pk);
      for (const x of [-1.6, 0, 1.6]) { A(x - 0.2, x + 0.2, y + 0.15, y + 0.85, 0.3, 0.7, K.dk); } A(-0.06, 0.06, y + 0.15, y + 2.6, -1.4, -1.28, K.st); prism(b, w.x, w.z, y + 2.4, y + 2.9, 2.2, 0.1, 8, K.rd); break;
    case 'bc': A(-hw, hw, y - 0.8, y + 0.4, -hd, hd, K.wd); A(-3, 3, y + 0.4, y + 1.5, -3.6, -2, K.dw); A(-3.1, 3.1, y + 1.5, y + 1.6, -3.7, -1.9, K.wh); for (const x of [-2.8, 2.8]) A(x - 0.12, x + 0.12, y + 0.4, y + 3.4, -3.6, -3.4, K.tr);
      prism(b, w.x + Math.sin(yaw) * -2.8, w.z + Math.cos(yaw) * -2.8, y + 3.4, y + C.h, 4.6, 0.2, 4, K.cv, Math.PI / 4 - yaw); for (const x of [-4, -1.3, 1.3, 4]) { A(x - 0.5, x + 0.5, y + 0.4, y + 0.75, 1, 3, K.wh); }
      for (const x of [-2.6, 2.6]) { A(x - 0.04, x + 0.04, y + 0.4, y + 2.8, 0.8, 0.88, K.wh); } A(-hw, hw, y + 0.4, y + 0.5, hd - 0.1, hd, K.pk); break;
    case 'fp': A(-hw, hw, 1.0, 1.25, -hd, hd, K.wd); for (let z = -hd + 1; z <= hd; z += 3.2) for (const x of [-hw + 0.2, hw - 0.2]) A(x - 0.12, x + 0.12, -5, 1.25, z - 0.12, z + 0.12, K.dw);
      for (const x of [-hw, hw - 0.08]) A(x, x + 0.08, 1.25, 2.2, -hd + 2, hd, K.wh); A(-0.6, 0.6, 1.25, 1.75, hd - 1.2, hd - 0.4, K.dk); break;
    case 'mg': A(-hw, hw, y - 0.6, y + 0.12, -hd, hd, K.wd); A(-hw + 0.3, hw - 0.3, y + 0.12, y + 0.18, -hd + 0.3, hd - 0.3, K.fl); A(-hw, hw, y + 0.12, y + 0.45, -hd, -hd + 0.3, K.wd); A(-hw, hw, y + 0.12, y + 0.45, hd - 0.3, hd, K.wd);
      for (const x of [-hw, hw - 0.3]) A(x, x + 0.3, y + 0.12, y + 0.45, -hd, hd, K.wd); A(-hw + 0.3, 2, y + 0.12, y + 0.4, -0.15, 0.15, K.wd); A(-2, hw - 0.3, y + 0.12, y + 0.4, 2.4, 2.7, K.wd);
      for (const [x, z] of [[-4, -3], [3.5, 0.5], [-3, 3.6]]) { A(x - 0.15, x + 0.15, y + 0.18, y + 0.19, z - 0.15, z + 0.15, K.dk); A(x - 0.03, x + 0.03, y + 0.18, y + 1.4, z - 0.03, z + 0.03, K.wh); A(x + 0.03, x + 0.5, y + 1.05, y + 1.35, z - 0.02, z + 0.02, K.rd); }
      A(-1.2, 1.2, y + 0.18, y + 1.3, -1.2, -0.6, K.yl); break;
    case 'sr': { const c = Math.cos(yaw), s = Math.sin(yaw), P = (lx, ly, lz) => [w.x + lx * c + lz * s, ly, w.z - lx * s + lz * c];
      b.quad(P(-hw, y + 0.02, -hd), P(hw, y + 0.02, -hd), P(hw, y + C.h, hd), P(-hw, y + C.h, hd), K.st); b.quad(P(-hw, y - 0.5, hd), P(hw, y - 0.5, hd), P(hw, y + C.h, hd), P(-hw, y + C.h, hd), K.dk);
      for (const x of [-hw, hw]) b.tri(P(x, y - 0.3, -hd), P(x, y - 0.3, hd), P(x, y + C.h, hd), K.yl); A(-hw, hw, y + C.h - 0.06, y + C.h + 0.02, hd - 0.4, hd, K.yl); break; }
    default: if (C.tf) { const r = C.r; prism(b, w.x, w.z, y + 0.05, y + 0.25, r, r * 0.9, 16, C.tf === 4 ? K.tl : C.tf === 3 ? K.sd : C.tf === 1 ? K.gn : K.rk); }
      else if (C.furn) { const t = new GB(); C.furn.build(t); const c = Math.cos(yaw), s = Math.sin(yaw), p = t.p;
        for (let i = 0; i < p.length; i += 3) b.p.push(w.x + p[i] * c + p[i + 2] * s, y + p[i + 1], w.z - p[i] * s + p[i + 2] * c); for (const v of t.c) b.c.push(v); }
  }
}
/* ── what one plot shows (own layout, a peer's, or nothing): meshes + collision entries + terraform/ramps, rebuilt only when it changes ── */
const ilGlassMat = () => IL.glass || (IL.glass = new T.MeshPhongMaterial({ color: 0x9fdcff, transparent: true, opacity: 0.32, shininess: 80, specular: 0xffffff, depthWrite: false, side: T.DoubleSide }));
const ilWaterMat = () => IL.waterM || (IL.waterM = new T.MeshPhongMaterial({ color: 0x35c6e0, transparent: true, opacity: 0.82, shininess: 90, specular: 0xdff6ff, side: T.DoubleSide }));
function ilDrop(V) { if (!V) return; for (const m of [V.m, V.g, V.w]) if (m) { scene.remove(m); m.geometry.dispose(); }
  for (const q of V.boxes) { const i = BOXES.indexOf(q); if (i >= 0) BOXES.splice(i, 1); } for (const q of V.sol) { const i = SOLIDS.indexOf(q); if (i >= 0) SOLIDS.splice(i, 1); } for (const q of V.decks) { const i = DECKS.indexOf(q); if (i >= 0) DECKS.splice(i, 1); } }
function ilShow(k, t, pcs, src) {
  pcs = t ? pcs || [] : []; const tf = [], key = t + '|' + JSON.stringify(pcs), old = IL.view[k]; if (old && old.key === key) { old.src = src; return old; }
  for (const p of pcs) { const C = ILCAT[p.t]; if (C.tf) tf.push({ tf: C.tf, r: C.r, x: p.x * 0.5, z: p.z * 0.5 }); }
  const tfSig = JSON.stringify(tf) + t, terr = !old || old.tfSig !== tfSig; IL.tierShown[k] = t; IL.tfShown[k] = tf;
  const ramps = []; for (const p of pcs) { const C = ILCAT[p.t]; if (!C.ramp) continue; const w = ilPieceAt(k, p), q = p.r % 12 === 0, hw = q ? C.w / 2 : C.d / 2, hd = q ? C.d / 2 : C.w / 2, f = Math.round(p.r / 6) % 4;
    ramps.push({ x0: w.x - hw, x1: w.x + hw, z0: w.z - hd, z1: w.z + hd, ax: f % 2 === 1, up: f === 0 || f === 1, y: 0 }); }
  IL.rampShown[k] = [];                                             /* ramps off while the ground under them is measured */
  if (terr) IL.rebuild.add(k);
  ilDrop(old); const V = { key, tfSig, t, src, n: pcs.length, boxes: [], sol: [], decks: [], m: null, g: null, w: null, pcs };
  if (t) { const b = new GB(), gl = new GB(), wa = new GB(); ilTierGeo(k, t, b, gl);
    for (const p of pcs) { const C = ILCAT[p.t], w = ilPieceAt(k, p), y = ilBaseY(k, p, pcs); p._y = y; if (!C.tf) ilPieceGeo(b, gl, wa, C, w, w.a, y); }
    const mk = (G, mat) => { if (G.empty) return null; const m = new T.Mesh(G.geo(), mat); m.castShadow = m.receiveShadow = false; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); return m; };
    V.m = mk(b, propMat); V.g = mk(gl, ilGlassMat()); V.w = mk(wa, ilWaterMat());
    const S = ilSpots(k, t), F = ilAxes(k), d0 = F.at(66, 0), d1 = F.at(110, 0);
    V.decks.push({ x0: Math.min(d0[0], d1[0]) - (F.dx ? 0 : 1.6), x1: Math.max(d0[0], d1[0]) + (F.dx ? 0 : 1.6), z0: Math.min(d0[1], d1[1]) - (F.dz ? 0 : 1.6), z1: Math.max(d0[1], d1[1]) + (F.dz ? 0 : 1.6), y: 1.0 });
    V.sol.push([S.tent[0], S.tent[1], 2.2, ilGround(S.tent[0], S.tent[1]) + 2.6]);
    if (t >= 2) { const c = F.at(-6, 0), o = F.at(-9, 0), y = ilGround(c[0], c[1]), ax = F.dx !== 0, hx = ax ? 8 : 11, hz = ax ? 11 : 8, ux = ax ? 6 : 8, uz = ax ? 8 : 6;
      V.boxes.push([c[0] - hx, c[0] + hx, c[1] - hz, c[1] + hz, y + 3.6], [o[0] - ux - 0.4, o[0] + ux + 0.4, o[1] - uz - 0.4, o[1] + uz + 0.4, y + 7.0]); V.decks.push({ cx: S.heli[0], cz: S.heli[1], r: 8.6, y: ilGround(S.heli[0], S.heli[1]) + 0.25 }); }
    for (const p of pcs) { const C = ILCAT[p.t], w = ilPieceAt(k, p), y = p._y; if (C.solid === 1 || C.k === 'bc' || C.k === 'rb') {
        const R = ilRect(p), cs = ilCorners(R), xs = cs.map(q => q[0] + ILSITES[k].x), zs = cs.map(q => q[1] + ILSITES[k].z), top = y + (C.k === 'bc' ? 0.4 : C.k === 'rb' ? 0.15 : C.h);
        if (C.k === 'bc' && p.r % 6) V.sol.push([w.x, w.z, Math.min(C.w, C.d) / 2, top]); else V.boxes.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), top]); }
      else if (C.solid === 2) V.sol.push([w.x, w.z, Math.max(0.3, Math.min(C.w, C.d) / 2), y + C.h]);
      else if (C.k === 'fl' || C.k === 'mg') { const cs = ilCorners(ilRect(p)), xs = cs.map(q => q[0] + ILSITES[k].x), zs = cs.map(q => q[1] + ILSITES[k].z); V.decks.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y: y + (C.k === 'fl' ? C.h : 0.18) }); }
      else if (C.pier) { const cs = ilCorners(ilRect(p)), xs = cs.map(q => q[0] + ILSITES[k].x), zs = cs.map(q => q[1] + ILSITES[k].z); V.decks.push({ x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), y: 1.25 }); } }
    BOXES.push(...V.boxes); SOLIDS.push(...V.sol); DECKS.push(...V.decks);
    for (const q of ramps) q.y = ilGround((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2); IL.rampShown[k] = ramps; }
  IL.view[k] = V; return V;
}
function ilDraw() {
  const cam = camera.position, out = started && OC_EARTH(cam.x) && !inMall(cam.x) && !inSpace(cam.x);
  for (let k = 0; k < ILSITES.length; k++) { const V = IL.view[k]; if (!V) continue; const s = ILSITES[k], on = out && Math.hypot(cam.x - s.x, cam.z - s.z) < 2600; for (const m of [V.m, V.g, V.w]) if (m) m.visible = on; }
  if (IL.rebuild.size && (IL.rebT -= 1 / 30) <= 0) { const k = IL.rebuild.values().next().value; IL.rebuild.delete(k); IL.rebT = 0.25; ilRebuildChunks(k); }
}
/* ── rules: where a piece may go ── */
function ilLeis(pcs) { let n = 0; for (const p of pcs) n += ILLEIS[p.t] || 0; return n; }
function ilCount(pcs) { let n = 0, tf = 0; const by = {}; for (const p of pcs) { const C = ILCAT[p.t]; by[p.t] = (by[p.t] || 0) + 1; if (C.tf) tf++; else n++; } return { n, tf, by }; }
function ilFit(k, tier, pcs, cand) {                                /* '' if the piece fits, else why not; sets cand.lv */
  const C = ILCAT[cand.t]; if (!C) return 'no such piece'; const T0 = ILTIER[tier]; if (!T0) return 'you own no island';
  const c = ilCount(pcs); if (C.tf ? c.tf >= ILTF : c.n >= T0.cap) return C.tf ? 'at most ' + ILTF + ' terraform shapes' : 'this tier holds ' + T0.cap + ' pieces' + (tier < 2 ? ' (Retreat: ' + ILTIER[2].cap + ')' : '');
  if ((c.by[cand.t] || 0) >= C.cap) return 'at most ' + C.cap + ' of these';
  const R = ilRect(cand); let under = null;
  if (!C.tf && C.onRoom) for (const q of pcs) if (q.t === 0) { const Q = ilRect(q); if (Math.abs(Q.x - R.x) < Q.hw - 0.01 && Math.abs(Q.z - R.z) < Q.hd - 0.01 && Math.abs(Q.a - R.a) < 0.01 + (C.grid ? 0 : 7)) { if (!under || q.lv > under.lv) under = q; } }
  cand.lv = under ? under.lv + 1 : 0; if (cand.lv > (C.k === 'rm' ? 2 : 3)) return 'three floors at most';
  if (C.needRoom && !under) return 'a rooftop bar goes on top of a room';
  if (C.k === 'rm' && under && (Math.abs(ilRect(under).x - R.x) > 0.01 || Math.abs(ilRect(under).z - R.z) > 0.01)) return 'rooms stack straight up';
  const br = T0.br, cs = ilCorners(R), s = ILSITES[k];
  if (C.pier) { const nearE = [R.x - Math.sin(R.a) * R.hd, R.z - Math.cos(R.a) * R.hd], farE = [R.x + Math.sin(R.a) * R.hd, R.z + Math.cos(R.a) * R.hd];
    if (ilGround(s.x + nearE[0], s.z + nearE[1]) < 0.6) return 'a pier starts on the shore'; if (ilGround(s.x + farE[0], s.z + farE[1]) > -0.4) return 'a pier must reach out over the water'; if (Math.hypot(R.x, R.z) > 100) return 'too far out'; }
  else if (C.tf) { if (Math.hypot(R.x, R.z) > br + 6) return 'outside your build circle (' + br + ' m)'; }
  else { for (const q of cs) if (Math.hypot(q[0], q[1]) > br) return 'outside your build circle (' + br + ' m)'; }
  for (const F of ilFixed(k, tier)) if (cand.lv === 0 && ilHit(R, F)) return C.tf ? 'too close to your ' + (tier >= 2 ? 'villa, dock or tent' : 'dock or tent') : 'in the way of your island\'s own buildings';
  if (!C.tf) for (const q of pcs) { const Q = ILCAT[q.t]; if (Q.tf || q.lv !== cand.lv || q === under) continue; if (q.lv === cand.lv && ilHit(R, ilRect(q))) return 'it overlaps your ' + Q.n.toLowerCase(); }
  if (!C.tf && cand.lv === 0) { const g = cs.map(q => ilGround(s.x + q[0], s.z + q[1])); if (!C.pier && Math.min(...g) < 0.4) return 'that is in the water'; if (!C.pier && Math.max(...g) - Math.min(...g) > 3.2) return 'the ground is too steep there'; }
  return '';
}
/* ── money steps ── */
function ilOwn() { const S = ilStateC(); return S.own; }
function ilBizEnsure(S) {                                           /* the visitor desk business exists in dd-biz while you own an island (written here, inside our lock) */
  try { const B = bzState(); if (S.own && !B.o[ILFEEID]) { B.o[ILFEEID] = { lv: 0, ad: 0, at: ilNow(), bid: 'isle' }; bzSaveS(B); } ilReg(); bzAdopt(); } catch (e) { if (IL.errs++ < 4) console.error('isle', e); }
}
function ilBuyTier(t, pl) {
  return ilLocked(() => { const now = ilNow(), R = ilLedger(), S = ilState(), T0 = ILTIER[t]; if (!T0) return { ok: false, why: 'no such tier' };
    if (now < R.seen - ILBACK) return { ok: false, why: 'your clock is behind the island ledger' };
    if (S.own && S.own.t >= t) return { ok: false, why: 'you already own the ' + T0.n + ' tier' };
    const id = 't' + t; if (t === 2 && !S.own && !R.paid.includes(id)) return { ok: false, why: 'buy the Rock first' };
    const plot = S.own ? S.own.pl : R.pl >= 0 && R.paid.length ? R.pl : pl; if (!(plot >= 0 && plot < ILSITES.length)) return { ok: false, why: 'pick an island' };
    if (R.paid.includes(id)) { S.own = { pl: plot, t, at: S.own ? S.own.at : now }; ilSaveState(S); ilBizEnsure(S); ilLog(R, 'Restored the ' + T0.n + ' tier (already paid)'); R.seen = Math.max(R.seen, now); ilSaveLedger(R); return { ok: true, t, pl: plot, free: true }; }
    if (ilCash() < T0.price) return { ok: false, why: 'not enough cash: the ' + T0.n + ' tier costs ' + $$(T0.price) };
    R.paid.push(id); R.pl = plot; R.spent += T0.price; R.seen = Math.max(R.seen, now); ilLog(R, T0.n + ' tier on ' + ILSITES[plot].n + ' (' + $$(T0.price) + ')'); ilSaveLedger(R);   /* the ledger, then the cash, then the STATE */
    addCash(-T0.price); S.own = { pl: plot, t, at: S.own ? S.own.at : now }; ilSaveState(S); ilBizEnsure(S); return { ok: true, t, pl: plot, price: T0.price }; })
    .then(r => { if (r && r.ok) { toast((r.free ? 'Restored: ' : 'Yours: ') + ILTIER[r.t].n + ' on ' + ILSITES[r.pl].n + (r.t === 2 ? ' · villa, helipad, beach; the bunker dig is unlocked' : ' · take the island ferry from Travel')); ilHooks('tier', r.t); }
      else if (r && r.why) toast('Island: ' + r.why); IL.sig = ''; return r; });
}
function ilPlace(cand) {                                            /* one piece: from stock (free) or bought once; the ledger (with the pending layout), the cash, then the layout */
  return ilLocked(() => { const now = ilNow(), R = ilLedger(), S = ilState(); if (!S.own) return { ok: false, why: 'you own no island' };
    if (now < R.seen - ILBACK) return { ok: false, why: 'your clock is behind the island ledger' };
    const Ly = ilLayout(), p = { t: cand.t | 0, x: clamp(cand.x | 0, -127, 127), z: clamp(cand.z | 0, -127, 127), r: clamp(cand.r | 0, 0, 23), lv: 0 }, C = ILCAT[p.t]; if (!C) return { ok: false, why: 'no such piece' };
    if (C.grid && p.r % 6) return { ok: false, why: 'that piece turns in right angles' };
    const why = ilFit(S.own.pl, S.own.t, Ly.pcs, p); if (why) return { ok: false, why };
    const stock = (Ly.st[p.t] | 0) > 0, price = stock ? 0 : C.p; if (!stock && ilCash() < price) return { ok: false, why: 'not enough cash: the ' + C.n.toLowerCase() + ' costs ' + $$(price) };
    Ly.pcs.push(p); if (stock) Ly.st[p.t]--; const L = ilEnc(Ly), ts = Math.max(now, Ly.ts + 1);
    if (price) { R.n++; R.spent += price; R.pend = { L, ts }; R.seen = Math.max(R.seen, now); ilLog(R, C.n + ' (' + $$(price) + ')'); ilSaveLedger(R); addCash(-price); }
    ilWrite(ILLK, { v: 1, ts, L }); if (R.pend) { R.pend = null; ilSaveLedger(R); } return { ok: true, price, stock, t: p.t, lv: p.lv, n: Ly.pcs.length }; })
    .then(r => { IL.sig = ''; if (r && r.ok) ilHooks('layout'); return r; });
}
function ilTake(i) {                                                /* pick piece i up: it goes back into your island stock (no cash comes back) */
  return ilLocked(() => { const S = ilState(); if (!S.own) return { ok: false, why: 'you own no island' }; const Ly = ilLayout(), p = Ly.pcs[i]; if (!p) return { ok: false, why: 'nothing there' };
    if (p.t === 0 && Ly.pcs.some(q => q !== p && q.lv > p.lv && Math.abs(q.x - p.x) * 0.5 < 4 && Math.abs(q.z - p.z) * 0.5 < 4)) return { ok: false, why: 'take what stands on that room off first' };
    Ly.pcs.splice(i, 1); Ly.st[p.t] = Math.min(99, (Ly.st[p.t] | 0) + 1); ilSaveLayout(Ly); return { ok: true, t: p.t }; })
    .then(r => { IL.sig = ''; if (r && r.ok) ilHooks('layout'); return r; });
}
function ilRecover() {                                              /* a placed piece whose layout write did not happen (a crash between): deliver it once */
  const R = ilLedgerC(); if (!R.pend) return Promise.resolve(null);
  return ilLocked(() => { const R2 = ilLedger(); if (!R2.pend) return null; const o = ilJson(ILLK) || {}; if (!(ilI(o.ts, 0, 9e15, 0) >= R2.pend.ts)) ilWrite(ILLK, { v: 1, ts: R2.pend.ts, L: R2.pend.L }); R2.pend = null; ilSaveLedger(R2); return { ok: true }; });
}
/* ── the visitor desk: a business in the shared core; the rate the clock runs at is the leisure count saved HERE (banked on change, as mlBank) ── */
function ilFeeRate(g) { return Math.min(ILFEECAP, ILFEEPT * g); }
function ilReg() {
  const S = ilStateC(); if (!S.own || BZ.defs.has(ILFEEID)) return; const k = S.own.pl;
  const def = bizRegister({ id: ILFEEID, name: 'Island visitor fees', kind: 'isle', where: ILSITES[k].n, price: 5000000, upkeepPerHr: ILFEEUP, ratePerHr: () => ilOwn() ? ilFeeRate(ilLedgerC().g) : 0,
    pos: () => { const o = ilOwn(); if (!o) return null; const d = ilSpots(o.pl, o.t).desk; return { x: d[0], z: d[1], yaw: 0 }; }, mesh: false, rad: 3.4, radCar: 0, col: '#3fb0c8', grp: 'isle',
    info: () => ilLeis(ilLayoutC().pcs) + ' leisure points · ' + $$(ilFeeRate(ilLedgerC().g)) + '/hr gross', blurb: 'visitors pay to use your leisure pieces' });
  def.isle = 1; IL.regd = true; BZ.sig = '';
}
function ilFeeSync() {                                              /* the leisure count changed (a build, a sync, an import): bank at the old rate, then the new one runs from now */
  const own = ilOwn(), pts = own ? Math.min(1000, ilLeis(ilLayoutC().pcs)) : 0; if (ilLedgerC().g === pts) return Promise.resolve(null);
  return ilLocked(() => { const R = ilLedger(); if (R.g === pts) return null; try { const def = BZ.defs.get(ILFEEID), B = bzState(); if (def && B.o[ILFEEID]) { const now = bzNow(), L = bzLocal(), rec = L.b[ILFEEID];
      if (rec) { rec.bank = clamp(Math.floor(rec.bank + Math.max(0, bzSeg(def, B.o[ILFEEID].lv, Math.max(rec.lc, rec.seg), Math.min(now, rec.lc + BZCAP)))), 0, 1e7); rec.seg = Math.max(now, rec.lc); L.b[ILFEEID] = rec; bzSaveL(L); } } } catch (e) { /* bank best effort */ }
    R.g = pts; ilSaveLedger(R); return { ok: true, g: pts }; });
}
{ const _bs = bzSell; bzSell = function (id) { if (id === ILFEEID) { toast('The visitor desk goes with the island'); return 0; } return _bs(id); }; }
{ const _bu = bzUpgrade; bzUpgrade = function (id) { if (id === ILFEEID) { toast('Visitor fees grow with leisure pieces, not upgrades'); return 0; } return _bu(id); }; }
{ const _bb = bzBuy; bzBuy = function (id) { if (id === ILFEEID) { ilPanel(true); return 0; } return _bb(id); }; }
Object.assign(window.__biz, { bzSell, bzUpgrade, bzBuy });
/* ── multiplayer: il in presence, the layout through the 'driftless-isle' room ── */
function ilOut() { try { const S = ilStateC(), Lr = ilRaw(ILLK), sig = JSON.stringify(S.own) + (Lr || ''); if (sig !== IL.outS) { IL.outS = sig; const Ly = ilLayoutC(); IL.outL = ilEnc(Ly); IL.outV = S.own ? [S.own.pl, S.own.t, ilHash(IL.outL)] : null; } return IL.outV; } catch (e) { return null; } }
{ const _ns = netSend; let rr = null, px = null; netSend = function () { const r = NET.room; if (!r) return _ns(); try { if (rr !== r) { rr = r; px = Object.create(r, { presence: { value: o => { const v = ilOut(); if (v) o.il = v; return r.presence(o); } } }); } NET.room = px; } catch (e) { return _ns(); } try { return _ns(); } finally { if (NET.room === px) NET.room = r; } }; }
const ilIlOk = q => Array.isArray(q) && q.length === 3 && Number.isInteger(q[0]) && q[0] >= 0 && q[0] < ILSITES.length && (q[1] === 1 || q[1] === 2) && typeof q[2] === 'string' && /^[0-9a-z]{1,8}$/.test(q[2]);
function ilPeers() { const out = []; for (const r of NET.rem.values()) { if (!r.init || !r.pres || !ilIlOk(r.pres.il)) continue; out.push({ r, pl: r.pres.il[0], t: r.pres.il[1], h: r.pres.il[2] }); } return out; }
function ilRoom(now) {                                              /* in the island room while an island owner and someone near that island are both here */
  const own = ilOwn(), peers = IL.peers || [], near = (k, x, z) => Math.hypot(x - ILSITES[k].x, z - ILSITES[k].z) < 1800;
  let want = false; if (NET.room) { if (own && (near(own.pl, P.x, P.z) || [...NET.rem.values()].some(r => r.init && near(own.pl, r.pos.x, r.pos.z)))) want = true; if (peers.some(q => near(q.pl, P.x, P.z))) want = true; }
  if (want) IL.wantT = now;
  if (want && NET.room && !IL.rm && !IL.joining && IL.rmErr !== 'not_permitted' && now - IL.lastTry > 15000 && typeof NET.room.join === 'function') {
    IL.joining = true; IL.lastTry = now; try { NET.room.join(ILROOM).then(r => { IL.joining = false; if (NET.room) { IL.rm = r; IL.pub = ''; IL.rmErr = ''; } else r.leave().catch(() => {}); }, e => { IL.joining = false; IL.rmErr = (e && e.code) || 'error'; }); } catch (e) { IL.joining = false; IL.rmErr = 'error'; } }
  if (IL.rm && (!NET.room || now - IL.wantT > 10000)) { const r = IL.rm; IL.rm = null; IL.pub = ''; IL.lay.clear(); try { r.leave().catch(() => {}); } catch (e) { /* gone */ } }
  if (IL.rm && own) { ilOut(); const o = { v: 1, pl: own.pl, t: own.t, h: IL.outV ? IL.outV[2] : '', L: IL.outL || '' }, j = JSON.stringify(o); if (j !== IL.pub || now - IL.pubT > 30000) { IL.pub = j; IL.pubT = now; try { IL.rm.presence(o).catch(() => {}); } catch (e) { /* retried */ } } }
  if (IL.rm) { let list = []; try { list = IL.rm.peers(); } catch (e) { list = []; } IL.lay.clear();
    for (const pr of list) { if (pr.sameTab || pr.kind !== 'viewer') continue; const s = pr.presence; if (!s || s.v !== 1 || typeof s.L !== 'string' || s.L.length > 1600 || !ilIlOk([s.pl, s.t, s.h])) continue; if (ilHash(s.L) !== s.h) continue; IL.lay.set(s.pl + ':' + s.h, s.L); } }
}
function ilPeerPcs(h, L) { let d = IL.dec.get(h); if (d === undefined) { const q = ilDec(L, ILPEERMAX); d = q ? q.pcs : null; if (IL.dec.size > 24) IL.dec.clear(); IL.dec.set(h, d); } return d; }
function ilViews(now) {                                             /* what each plot shows: mine, else the nearest peer owner's (their layout if the room has it, else the bare tier model) */
  const own = ilOwn(); if ((IL.peerT -= 1) <= 0 || IL.dirty) { IL.peerT = 30; IL.peers = NET.room ? ilPeers() : []; }
  for (let k = 0; k < ILSITES.length; k++) {
    if (own && own.pl === k) { if (IL.dirty || !IL.view[k] || IL.view[k].src !== 'own') { const Ly = ilLayoutC(); ilShow(k, own.t, Ly.pcs.map(p => Object.assign({}, p)), 'own'); } continue; }
    const s = ILSITES[k]; let best = null, bd = 1e18; for (const q of IL.peers || []) { if (q.pl !== k) continue; const d = Math.hypot(q.r.pos.x - s.x, q.r.pos.z - s.z); if (d < bd || (d === bd && q.r.id < best.r.id)) { bd = d; best = q; } }
    if (!best) { if (IL.view[k] && IL.view[k].t) ilShow(k, 0, [], 'none'); continue; }
    if (now - IL.peerAt[k] < 2000 && IL.view[k] && IL.view[k].src === 'peer') continue;
    const L = IL.lay.get(k + ':' + best.h), pcs = L ? ilPeerPcs(best.h, L) : null, V = IL.view[k], want = best.t + '|' + (pcs ? best.h : '-');
    if (!V || V.pk !== want) { IL.peerAt[k] = now; const nv = ilShow(k, best.t, pcs ? pcs.map(p => Object.assign({}, p)) : [], 'peer'); nv.pk = want; }
  }
  IL.dirty = false;
}
/* ── the builder: a ghost at the cursor (in front of you, or where you tapped), grid or free ── */
function ilOnOwn() { const o = ilOwn(); if (!o || !started || !CAR.foot || RIDE || HP.dead > 0) return false; const s = ILSITES[o.pl]; return Math.hypot(P.x - s.x, P.z - s.z) < 104 && fiOut3(); }
function ilCandAt(o, x, z) { const C = ILCAT[BL.t], s = ILSITES[o.pl], g = C.grid || !BL.free; let qx = (x - s.x) * 2, qz = (z - s.z) * 2;
  if (g) { qx = Math.round(qx / 4) * 4; qz = Math.round(qz / 4) * 4; } else { qx = Math.round(qx); qz = Math.round(qz); }
  return { t: BL.t, x: clamp(qx, -127, 127), z: clamp(qz, -127, 127), r: g ? Math.round(BL.rot / 6) * 6 % 24 : BL.rot % 24, lv: 0 }; }
function ilCursor() { if (BL.pin) return BL.pin; const fx = -Math.sin(AIM.yaw), fz = -Math.cos(AIM.yaw); return [P.x + fx * BL.dist, P.z + fz * BL.dist]; }
function ilBuild(on, t) {
  if (on) { if (!ilOnOwn()) { toast('Build on your own island, on foot'); return false; } if (t != null && ILCAT[t]) BL.t = t; BL.on = true; BL.pin = null; BL.gsig = ''; if (IL.pan) ilPanel(false); if (ILCAT[BL.t].grid) BL.rot = Math.round(BL.rot / 6) * 6 % 24; ilStrip(); return true; }
  BL.on = false; BL.pin = null; if (IL.ghost) IL.ghost.visible = false; if (IL.grid) IL.grid.visible = false; ilStrip(); return false;
}
function ilGhostGeo() { const C = ILCAT[BL.t], b = new GB(), gl = new GB(), wa = new GB(); ilPieceGeo(b, gl, wa, C, { x: 0, z: 0 }, 0, 0); for (const G of [gl, wa]) { for (const v of G.p) b.p.push(v); for (const v of G.c) b.c.push(v); } return b.geo(); }
function ilBuildFrame() {
  if (!BL.on) return; const o = ilOwn(); if (!o || !ilOnOwn()) { ilBuild(false); return; }
  if (!IL.ghost) { IL.ghostM = new T.MeshBasicMaterial({ color: 0x5dff8a, transparent: true, opacity: 0.45, depthWrite: false }); IL.ghost = new T.Mesh(new T.BufferGeometry(), IL.ghostM); IL.ghost.renderOrder = 4; IL.ghost.frustumCulled = false; scene.add(IL.ghost);
    const g = new T.BufferGeometry(), pts = []; for (let i = -6; i <= 6; i++) pts.push(i * 2, 0, -12, i * 2, 0, 12, -12, 0, i * 2, 12, 0, i * 2); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    IL.grid = new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false })); IL.grid.frustumCulled = false; scene.add(IL.grid); }
  const sig = BL.t; if (BL.gsig !== sig) { BL.gsig = sig; const old = IL.ghost.geometry; IL.ghost.geometry = ilGhostGeo(); old.dispose(); }
  const cur = ilCursor(), cand = ilCandAt(o, cur[0], cur[1]), Ly = ilLayoutC(), why = ilFit(o.pl, o.t, Ly.pcs, cand), C = ILCAT[BL.t], s = ILSITES[o.pl];
  BL.q = cand; BL.why = why; BL.ok = !why; BL.lv = cand.lv; const wx = s.x + cand.x * 0.5, wz = s.z + cand.z * 0.5;
  let y = ilGround(wx, wz); if (cand.lv) { const tmp = Ly.pcs.concat([cand]); y = ilBaseY(o.pl, cand, tmp); } if (C.pier) y = 0; BL.base = y;
  IL.ghost.position.set(wx, y + 0.02, wz); IL.ghost.rotation.set(0, cand.r * Math.PI / 12, 0); IL.ghost.visible = true; IL.ghostM.color.setHex(why ? 0xff5a4a : 0x5dff8a);
  IL.grid.visible = !(C.free && BL.free); IL.grid.position.set(s.x + Math.round((wx - s.x) / 2) * 2, (C.tf ? ilGround(wx, wz) : y) + 0.06, s.z + Math.round((wz - s.z) / 2) * 2);
  if ((BL.mt -= 1 / 30) <= 0) { BL.mt = 0.2; ilStrip(); }
}
function ilPieceUnder() { const o = ilOwn(); if (!o || !BL.q) return -1; const Ly = ilLayoutC(), s = ILSITES[o.pl], cur = ilCursor(), x = cur[0] - s.x, z = cur[1] - s.z; let best = -1, lv = -1;
  Ly.pcs.forEach((p, i) => { const R = ilRect(p), c = Math.cos(R.a), sn = Math.sin(R.a), lx = (x - R.x) * c - (z - R.z) * sn, lz = (x - R.x) * sn + (z - R.z) * c; if (Math.abs(lx) <= R.hw + 0.3 && Math.abs(lz) <= R.hd + 0.3 && p.lv > lv) { lv = p.lv; best = i; } }); return best; }
function ilPlaceNow() { if (!BL.on || IL.busy) return; if (!BL.ok) { toast('Can\'t build there: ' + BL.why); return; } const cand = Object.assign({}, BL.q); IL.busy = true;
  ilPlace(cand).then(r => { IL.busy = false; IL.last = r; if (r && r.ok) { toast(ILCAT[r.t].n + (r.stock ? ' placed from your stock' : ' built · ' + $$(r.price))); personSound(P.x, P.z, 0.3, 1800); } else if (r && r.why) toast('Builder: ' + r.why); ilStrip(); }, () => { IL.busy = false; }); }
function ilTakeNow() { if (IL.busy) return; const i = ilPieceUnder(); if (i < 0) { toast('Aim the cursor at one of your pieces to pick it up'); return; } IL.busy = true;
  ilTake(i).then(r => { IL.busy = false; IL.last = r; if (r && r.ok) { toast(ILCAT[r.t].n + ' picked up: it is in your island stock (placing it again is free)'); BL.t = r.t; BL.gsig = ''; } else if (r && r.why) toast('Builder: ' + r.why); ilStrip(); }, () => { IL.busy = false; }); }
function ilPick(d) { BL.t = ((BL.t + d) % ILCAT.length + ILCAT.length) % ILCAT.length; BL.gsig = ''; if (ILCAT[BL.t].grid) BL.rot = Math.round(BL.rot / 6) * 6 % 24; ilStrip(); }
function ilTurn(d) { const g = ILCAT[BL.t].grid || !BL.free; BL.rot = ((BL.rot + d * (g ? 6 : 1)) % 24 + 24) % 24; if (g) BL.rot = Math.round(BL.rot / 6) * 6 % 24; ilStrip(); }
function ilFree() { BL.free = !BL.free; if (!BL.free) BL.rot = Math.round(BL.rot / 6) * 6 % 24; ilStrip(); toast(BL.free ? 'Free placement (0.5 m, 15°) for furniture and leisure pieces' : 'Grid placement (2 m, 90°)'); }
function ilStrip() { const el = $('ilBld'); if (!el) return; el.hidden = !BL.on; if (!BL.on) return; const C = ILCAT[BL.t], Ly = ilLayoutC(), st = Ly.st[BL.t] | 0;
  const nm = C.n + ' · ' + (st ? st + ' in stock' : $$(C.p)), sub = BL.ok ? (BL.lv ? 'floor ' + (BL.lv + 1) + ' · ' : '') + (C.grid || !BL.free ? 'grid' : 'free') + ' · ' + (BL.rot * 15) + '°' : BL.why;
  const set = (id, t) => { const b = $(id); if (b && b.textContent !== t) b.textContent = t; }; set('ilBn', nm); set('ilBs', sub); set('ilBf', C.grid ? 'Grid only' : BL.free ? 'Free' : 'Grid'); set('ilBp', st ? 'Place (free)' : 'Place ' + $$(C.p));
  $('ilBs').classList.toggle('bad', !BL.ok); $('ilBp').disabled = !BL.ok || IL.busy; $('ilBf').disabled = !!C.grid; }
function ilTap(cx, cy) {                                            /* a tap on the world: the cursor goes where the tap meets the ground */
  const o = ilOwn(); if (!o) return false; const r = $('c').getBoundingClientRect(), v = new T.Vector3((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, 0.5).unproject(camera), c = camera.position, d = v.sub(c).normalize();
  for (let t = 1; t < 160; t += 0.5) { const x = c.x + d.x * t, y = c.y + d.y * t, z = c.z + d.z * t; if (y <= ilGround(x, z) + 0.05) { BL.pin = [x, z]; return true; } } return false;
}
/* ── prompts at the island: the desk (your island), tie up a boat at any shown dock, take a speedboat from it ── */
function ilBlocked() { try { return bzBusy() || BZ.pan || fiBusy() || mapOpen; } catch (e) { return true; } }
function ilPrompt() {
  let act = null; const o = ilOwn();
  if (started && !RIDE && HP.dead <= 0 && !ilBlocked() && !BL.on && fiOut3()) {
    for (let k = 0; k < ILSITES.length && !act; k++) { const V = IL.view[k]; if (!V || !V.t) continue; const S = ilSpots(k, V.t);
      if (CAR.boat && Math.hypot(P.x - S.dockEnd[0], P.z - S.dockEnd[1]) < 18 && Math.hypot(P.vx, P.vz) < 6) act = { k: 'tie', pl: k, t: 'Tie up at the dock' };
      else if (CAR.foot && Math.hypot(P.x - S.dockEnd[0], P.z - S.dockEnd[1]) < 4.5 && P.y > 0.6 && !(PARK && PARK.car.boat && Math.hypot(PARK.model.position.x - S.boat[0], PARK.model.position.z - S.boat[1]) < 12)) act = { k: 'boat', pl: k, t: 'Take a speedboat' };
      else if (CAR.foot && o && o.pl === k && Math.hypot(P.x - S.door[0], P.z - S.door[1]) < 3.6) act = { k: 'desk', pl: k, t: ILSITES[k].n + ' · builder and island panel' }; } }
  IL.act = act; const b = $('ilP'); b.hidden = !act; if (act) { const t = act.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; }
}
function ilPress() { const a = IL.act; if (!a) return false; const S = ilSpots(a.pl, IL.view[a.pl].t);
  if (a.k === 'tie') { getOut(true); P.x = S.dockEnd[0] - ILSITES[a.pl].dx * 2; P.z = S.dockEnd[1] - ILSITES[a.pl].dz * 2; P.y = 1.1; P.vx = P.vy = P.vz = 0; camSnap = true; toast('Tied up at ' + ILSITES[a.pl].n + '. Z near the boat gets back in'); }
  else if (a.k === 'boat') { ocBoard({ x: S.boat[0], z: S.boat[1], hd: Math.atan2(-ILSITES[a.pl].dx, -ILSITES[a.pl].dz) }); }
  else if (a.k === 'desk') ilPanel(true);
  return true; }
function ilFerry() { const o = ilOwn(); if (!o) { toast('Buy an island first (, or the Island menu)'); return false; } if (!started) return false; if (RIDE) { toast('Hop out first'); return false; } if (!OC_EARTH(P.x) || inSpace(P.x)) { toast('Head back to Earth first'); return false; }
  if (inMall(P.x)) { toast('Head outside first'); return false; } if (auto) setAuto(false); if (!CAR.foot) getOut(true); const S = ilSpots(o.pl, o.t), s = ILSITES[o.pl];
  teleport(S.dockEnd[0] - s.dx * 4, S.dockEnd[1] - s.dz * 4, Math.atan2(s.dx, s.dz)); AIM.yaw = P.heading; try { toggleTravel(false); } catch (e) { /* the menu may be closed */ } toast('The island ferry drops you at the ' + ILSITES[o.pl].n + ' dock'); return true; }
/* ── the panel: buy, upgrade, the catalogue (pick a piece to build), your stats ── */
function ilPanel(on) {
  if (on && !IL.pan && (!started || ilBlocked())) return false;
  IL.pan = !!on; $('ilPan').hidden = !on; IL.sig = ''; if (on) { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false; IL.fi = 0; ilPanDraw(); } return IL.pan;
}
function ilBtn(txt, fn, cls, dis, tag) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fiB' + (cls ? ' ' + cls : ''); b.textContent = txt; if (dis) b.disabled = true; if (tag) b.dataset.il = tag;
  b.addEventListener('click', ev => { ev.stopPropagation(); fn(); IL.sig = ''; ilPanDraw(); }); return b; }
function ilAct(fn) { if (IL.busy || !started) return; IL.busy = true; Promise.resolve(fn()).then(r => { IL.busy = false; IL.last = r; IL.sig = ''; if (IL.pan) ilPanDraw(); return r; }, () => { IL.busy = false; }); }
function ilPanDraw() {
  if (!IL.pan) return; const S = ilStateC(), Ly = ilLayoutC(), R = ilLedgerC(), own = S.own, here = ilOnOwn(), lock = ilCanLock() || !ilShared();
  const sig = JSON.stringify([S, Ly.ts, R.spent, R.g, MONEY.v, here, IL.busy, lock]); if (sig === IL.sig) return; IL.sig = sig; const box = $('ilB'); box.textContent = '';
  const add = (cls, txt, tag) => { const el = document.createElement(tag || 'div'); el.className = cls; el.textContent = txt; box.appendChild(el); return el; };
  if (!lock) add('fiI', 'Island purchases are off here: ' + ILNOLOCK + '.');
  if (!own) { add('fiI', 'Buy a private island: the Rock tier (' + $$(ILTIER[1].price) + ') gives you a bare island with a dock and a tent, and a small build circle. Pick where:');
    for (let k = 0; k < ILSITES.length; k++) { const row = document.createElement('div'); row.className = 'fiRow ilRow'; row.appendChild(ilBtn('Buy ' + ILSITES[k].n + ' · ' + $$(ILTIER[1].price), () => ilAct(() => ilBuyTier(1, k)), '', IL.busy || !lock || MONEY.v < ILTIER[1].price, 'buy' + k)); box.appendChild(row); }
    add('fiI', 'Pelican Key lies off the north-west corner, Coral Key off the north-east, Sunset Key off the south-east. Each is reached by boat, by air or by the island ferry.');
  } else { const T0 = ILTIER[own.t], c = ilCount(Ly.pcs), pts = ilLeis(Ly.pcs);
    add('fiH', ILSITES[own.pl].n + ' · ' + T0.n + ' tier'); add('fiI', c.n + ' of ' + T0.cap + ' pieces · ' + c.tf + ' of ' + ILTF + ' terraform shapes · build circle ' + T0.br + ' m · ' + $$(R.spent) + ' spent here');
    add('fiI', 'Visitor fees: ' + pts + ' leisure points · ' + $$(ilFeeRate(pts)) + '/hr (at most ' + $$(ILFEECAP) + '), collected at the visitor desk by the dock (10 h cap).' + (own.t >= 2 ? ' The bunker dig is unlocked.' : ''));
    const row = document.createElement('div'); row.className = 'fiRow ilRow'; box.appendChild(row);
    row.appendChild(ilBtn('Island ferry', () => { ilPanel(false); ilFerry(); }, 'sec', false, 'ferry'));
    if (own.t < 2) row.appendChild(ilBtn('Upgrade to Retreat · ' + $$(ILTIER[2].price), () => ilAct(() => ilBuyTier(2)), '', IL.busy || !lock || MONEY.v < ILTIER[2].price, 'up'));
    add('fiH', 'Builder'); add('fiI', here ? 'Pick a piece, then aim at the ground (or tap it). F / A / Place builds it; Q E / LB RB turn; X toggles grid and free; Delete / Y picks a piece up into your stock.' : 'Go to your island on foot to build (the island ferry takes you there).');
    let cat = ''; for (let i = 0; i < ILCAT.length; i++) { const C = ILCAT[i]; if (C.c !== cat) { cat = C.c; add('fiI ilCat', cat); } const st = Ly.st[i] | 0, n = c.by[i] | 0, r = document.createElement('div'); r.className = 'fiRow ilRow';
      r.appendChild(ilBtn(C.n + ' · ' + (st ? st + ' in stock' : $$(C.p)) + (n ? ' · ' + n + ' built' : '') + (C.leis ? ' · +' + C.leis + ' leisure' : ''), () => ilBuild(true, i), 'sm', !here, 'p' + i)); box.appendChild(r); } }
  if (R.log.length) { add('fiH', 'Recent'); for (const l of R.log.slice(-4).reverse()) add('fiI', l[1]); }
  ilFocus(0);
}
function ilFocL() { return [...$('ilPan').querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null); }
function ilFocus(d) { const L = ilFocL(); if (!L.length) return; IL.fi = ((IL.fi + d) % L.length + L.length) % L.length; L.forEach((b, i) => b.classList.toggle('foc', i === IL.fi)); try { L[IL.fi].scrollIntoView({ block: 'nearest' }); } catch (e) { /* optional */ } }
function ilClick() { const b = ilFocL()[IL.fi]; if (b) b.click(); }
/* ── the map: the three islands, yours marked ── */
function ilMapDraw(g, k, labels) { const own = ilOwn();
  for (let i = 0; i < ILSITES.length; i++) { const s = ILSITES[i], x = mpx(s.x), y = mpy(s.z), mine = own && own.pl === i, V = IL.view[i];
    g.beginPath(); g.arc(x, y, 6 / k, 0, TAU); g.fillStyle = mine ? '#ffd23a' : V && V.t ? '#3fb0c8' : 'rgba(14,22,30,.6)'; g.fill(); g.lineWidth = 1.5 / k; g.strokeStyle = '#e8d6a0'; g.stroke();
    if (labels) { g.font = (12 / k) + 'px sans-serif'; g.fillStyle = mine ? '#ffe9a8' : '#e8d6a0'; g.fillText(s.n + (mine ? ' · yours' : V && V.t ? ' · owned' : ' · for sale'), x + 9 / k, y + 4 / k); } } }
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (IL.ready) ilMapDraw(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
/* ── hooks for the next slices ── */
function ilHooks(kind, v) { for (const f of IL.hooks[kind] || []) { try { f(v); } catch (e) { /* a hook must not break the island */ } } }
/* ── what we hook (reassignment only) ── */
{ const _fy = fiYield; fiYield = function () { return !!IL.act || BL.on || _fy(); }; }
{ const _fb = fiBusy; fiBusy = function () { return _fb() || IL.pan; }; }
{ const _bb = bzBusy; bzBusy = function () { return _bb() || IL.pan; }; Object.assign(window.__biz, { bzBusy }); }
{ const _mh = msHorn; msHorn = function () { if (IL.act || IL.pan || BL.on || performance.now() - IL.padT < 400) return; return _mh(); }; }
{ const _me = msEmoMenu; msEmoMenu = function () { if (IL.pan || BL.on) return; return _me(); }; }
const ILPADB = [0, 1, 2, 3, 4, 5, 12, 13, 14, 15];
{ const _gp = gpPick; let mask = null; gpPick = function () { const g = _gp(); if (!g || !mask) return g; return { id: g.id, index: g.index, connected: g.connected, axes: g.axes, mapping: g.mapping, buttons: g.buttons.map((b, i) => mask.has(i) ? { pressed: false, value: 0 } : b) }; };
  const _ri = readInput; readInput = function (dt) {               /* the pad: L3 + D-pad up opens the island panel; in it the D-pad moves, A presses, B closes; in the builder A places, B stops, X grid/free, Y picks up, LB RB turn, D-pad left/right the piece, up/down the distance */
    if (!IL.ready || !started) return _ri(dt);
    const gp = _gp(), was = IL.pan; let ate = false;
    if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !IL.gpPrev[i];
      if (IL.pan) { if (ed(12) || ed(14)) ilFocus(-1); if (ed(13) || ed(15)) ilFocus(1); if (ed(0)) ilClick(); if (ed(1)) ilPanel(false); }
      else if (BL.on) { if (ed(0)) ilPlaceNow(); if (ed(1)) ilBuild(false); if (ed(2)) ilFree(); if (ed(3)) ilTakeNow(); if (ed(4)) ilTurn(-1); if (ed(5)) ilTurn(1); if (ed(14)) ilPick(-1); if (ed(15)) ilPick(1);
        if (ed(12)) { BL.pin = null; BL.dist = clamp(BL.dist + 2, 3, 26); } if (ed(13)) { BL.pin = null; BL.dist = clamp(BL.dist - 2, 3, 26); } ate = true; }
      else if (B(10) && ed(12) && !ilBlocked()) { ilPanel(true); IL.padT = performance.now(); ate = true; }
      else if (IL.act && ed(12)) { ilPress(); IL.padT = performance.now(); ate = true; }
      const now = gp.buttons.map((q, i) => B(i)); IL.gpPrev = now;
      if (was || IL.pan || ate) { for (let i = 0; i < now.length; i++) if (now[i]) gpPrev[i] = true; try { for (const o of [FI, OC, JB, BZ, VC, GXS, SK, FT, UF]) if (o && o.gpPrev) for (let i = 0; i < now.length; i++) if (now[i]) o.gpPrev[i] = true; } catch (e) { /* optional */ } }
    } else IL.gpPrev = [];
    if (was || IL.pan) { GP.pad = gp; inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; return; }
    if (BL.on && gp) { mask = new Set(ILPADB); try { _ri(dt); } finally { mask = null; } inp.roll = 0; inp.jump = 0; return; }
    return _ri(dt); }; }
function ilFrame(dt) {
  if (!started) { $('ilP').hidden = true; return; } IL.ready = true; IL.age += dt; const now = ilNow();
  ilViews(now); ilRoom(now); ilDraw(); ilPrompt(); ilBuildFrame();
  if ((IL.feeT -= dt) <= 0) { IL.feeT = 2; if (ilOwn()) { if (!BZ.defs.has(ILFEEID)) { ilReg(); try { bzAdopt(); } catch (e) { /* optional */ } } ilRecover(); ilFeeSync(); ilRestore(); } }
  { const fb = $('bIlFerry'); if (fb) fb.hidden = !ilOwn(); }
  if (IL.pan && (IL.uiT -= dt) <= 0) { IL.uiT = 0.5; ilPanDraw(); }
}
function ilRestore() {                                              /* the ledger paid for a tier the STATE lost (an old import): restore it, free */
  const R = ilLedgerC(), S = ilStateC(); const t = R.paid.includes('t2') ? 2 : R.paid.includes('t1') ? 1 : 0; if (!t || (S.own && S.own.t >= t) || IL.restoring) return;
  IL.restoring = true; ilBuyTier(t, R.pl).then(() => { IL.restoring = false; }, () => { IL.restoring = false; });
}
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { ilFrame(dt); } catch (e) { if (IL.errs++ < 4) console.error('isle', e); } }; }
addEventListener('storage', e => { if (e.key === ILK || e.key === ILLK || e.key === ILPK) { IL.mem[e.key] = e.newValue; IL.sig = ''; IL.dirty = true; } });
addEventListener('blur', () => { IL.gpPrev = []; });
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'ilCss';
  css.textContent = '#ilPan{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.95);border:1px solid #3fb0c8;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif);scroll-padding-bottom:64px;overscroll-behavior:contain}#ilPan[hidden],#ilP[hidden],#ilBld[hidden]{display:none}#ilPan .fiT{color:#7fe3f5}#ilB{display:flex;flex-direction:column;gap:6px}'
    + '#ilPan .ilRow{gap:6px;flex-wrap:wrap}#ilPan .ilRow .fiB{flex:1 1 auto;text-align:left}#ilPan .ilCat{font:700 12px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#7fe3f5;margin-top:4px}#ilPan>.fiRow:last-child{position:sticky;bottom:-12px;margin:0 -12px -12px;padding:6px 0 8px;background:rgb(14,22,30);border-radius:0 0 10px 10px;z-index:1}'
    + '#ilP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#06202a;background:#7fe3f5;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box;touch-action:manipulation}html.menuOn #ilP{display:none!important}'
    + '#ilBld{position:fixed;left:50%;top:calc(var(--uiHudB,96px) + 8px);transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);box-sizing:border-box;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;padding:6px 8px;background:rgba(14,22,30,.88);border:1px solid #3fb0c8;border-radius:8px;z-index:12;pointer-events:auto;color:#e9e6dc;font:600 13px var(--display);touch-action:manipulation}'
    + '#ilBld .ilT{display:flex;flex-direction:column;min-width:150px;max-width:260px;text-align:center}#ilBld .ilT b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ilBld .ilT small{color:#9fe3b0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ilBld .ilT small.bad{color:#ff9a8a}'
    + '#ilBld button{min-height:44px;min-width:44px;border:0;border-radius:6px;background:#26404c;color:#e9f6fa;font:600 14px var(--display);padding:0 10px;cursor:pointer}#ilBld button:disabled{opacity:.45}#ilBld #ilBp{background:#3fb0c8;color:#06202a}#ilBld #ilBx{background:#5a3030}'
    + '@media (max-height:520px){#ilPan{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);padding:8px;gap:5px}#ilPan>.fiRow:last-child{bottom:-8px;margin:0 -8px -8px;padding:4px 0 6px}#ilBld{top:6px;padding:4px 6px;gap:4px}#ilBld button{min-height:40px;min-width:40px;padding:0 8px}#ilBld .ilT{min-width:120px}}'
    + '@media (orientation:portrait){.is-touch #ilP{bottom:auto;top:30%;font-size:15px}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<div id="ilPan" data-dock role="dialog" aria-label="Private island" hidden><div class="fiT">Private island</div><div id="ilB"></div><div class="fiRow"><button id="ilPx" class="fiB sec" type="button" data-il="close">Close</button></div></div>');
  const pb = add('<button id="ilP" type="button" data-touch-ctl hidden>Island</button>');
  const st = add('<div id="ilBld" hidden><button id="ilBa" type="button" aria-label="Previous piece">&#9664;</button><div class="ilT"><b id="ilBn"></b><small id="ilBs"></small></div><button id="ilBb" type="button" aria-label="Next piece">&#9654;</button>'
    + '<button id="ilBl" type="button" aria-label="Turn left">&#10226;</button><button id="ilBr" type="button" aria-label="Turn right">&#10227;</button><button id="ilBf" type="button">Grid</button><button id="ilBp" type="button">Place</button><button id="ilBt" type="button">Pick up</button><button id="ilBc" type="button">Pieces</button><button id="ilBx" type="button">Done</button></div>');
  $('ilPx').addEventListener('click', ev => { ev.stopPropagation(); ilPanel(false); });
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) { $('ilPan').addEventListener(ev, e => e.stopPropagation(), { passive: true }); st.addEventListener(ev, e => e.stopPropagation(), { passive: true }); }
  $('ilPan').addEventListener('touchmove', e => { for (let n = e.target; n && n.nodeType === 1; n = n.parentNode) { if (n.scrollHeight > n.clientHeight + 1) { const oy = getComputedStyle(n).overflowY; if (oy === 'auto' || oy === 'scroll') { e.stopPropagation(); return; } } if (n.id === 'ilPan') break; } }, { passive: true });
  const on = (id, f) => $(id).addEventListener('click', ev => { ev.stopPropagation(); ev.currentTarget.blur(); f(); });
  on('ilBa', () => ilPick(-1)); on('ilBb', () => ilPick(1)); on('ilBl', () => ilTurn(-1)); on('ilBr', () => ilTurn(1)); on('ilBf', ilFree); on('ilBp', ilPlaceNow); on('ilBt', ilTakeNow); on('ilBc', () => { ilPanel(true); }); on('ilBx', () => ilBuild(false));
  pb.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); }); pb.addEventListener('click', e => { e.stopPropagation(); pb.blur(); ilPress(); });
  const b = document.createElement('button'); b.id = 'bIsle'; b.type = 'button'; b.textContent = 'Island'; $('tMenu').appendChild(b); b.addEventListener('click', ev => { if (IL.pan) ilPanel(false); else if (started) ilPanel(true); ev.currentTarget.blur(); });
  const f = document.createElement('button'); f.id = 'bIlFerry'; f.type = 'button'; f.textContent = 'Island ferry (your island)'; f.hidden = true; f.addEventListener('click', e => { e.stopPropagation(); ilFerry(); }); $('tvList').prepend(f);
  const k = document.querySelector('.keys'); if (k) { const kb = document.createElement('b'), s = document.createElement('span'); kb.textContent = ','; s.textContent = 'Private island and builder (controller: L3 + D-pad up)'; k.append(kb, s); }
  const cv = $('c'); let down = null;
  cv.addEventListener('pointerdown', e => { if (!BL.on) return; down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    if (e.pointerType === 'mouse' && e.button === 0 && !touchMode) { e.stopImmediatePropagation(); if (document.pointerLockElement) ilPlaceNow(); else if (ilTap(e.clientX, e.clientY)) ilStrip(); } }, true);
  cv.addEventListener('pointerup', e => { if (!BL.on || !down || down.id !== e.pointerId) return; const d = down; down = null; if (e.pointerType === 'mouse') return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 14 && performance.now() - d.t < 450) ilTap(e.clientX, e.clientY); }, true);
  cv.addEventListener('wheel', e => { if (!BL.on) return; BL.pin = null; BL.dist = clamp(BL.dist + (e.deltaY > 0 ? 1 : -1), 3, 26); }, { passive: true });
}
addEventListener('keydown', e => {                                /* capture: the panel takes every key while open; ',' opens it; F at an island prompt; the builder keys */
  if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
  if (IL.pan) { if (/^F\d+$/.test(c) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (c === 'Escape' || c === 'Comma' || c === 'Backspace' || c === 'KeyF') ilPanel(false); else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(c)) ilFocus(-1); else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(c)) ilFocus(1);
    else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') ilClick(); return; }
  if (!started || e.ctrlKey || e.metaKey || e.altKey) return;
  if (BL.on) { const take = { KeyF: ilPlaceNow, Enter: ilPlaceNow, NumpadEnter: ilPlaceNow, KeyQ: () => ilTurn(-1), KeyE: () => ilTurn(1), KeyX: ilFree, Delete: ilTakeNow, Backspace: ilTakeNow, BracketLeft: () => ilPick(-1), BracketRight: () => ilPick(1),
      Minus: () => { BL.pin = null; BL.dist = clamp(BL.dist - 1, 3, 26); }, Equal: () => { BL.pin = null; BL.dist = clamp(BL.dist + 1, 3, 26); }, Escape: () => ilBuild(false), Comma: () => ilPanel(true) };
    if (take[c]) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) take[c](); return; } }
  if (c === 'Comma' && !e.repeat && !ilBlocked()) { e.preventDefault(); e.stopImmediatePropagation(); ilPanel(true); return; }
  if (c === 'KeyF' && IL.act && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); ilPress(); }
}, true);
/* chunks built before this block (a load near an island) get the island too */
for (let k = 0; k < ILSITES.length; k++) ilRebuildChunks(k);
window.__isle = { IL, BL, ILK, ILLK, ILPK, ILSITES, ILTIER, ILCAT, ILTF, ILH, ILFL, ILFEEPT, ILFEECAP, ILFEEUP, ILFEEID, ILROOM, ILPEERMAX, ILBACK,
  ilNow, ilProf, ilTf, ilEnc, ilDec, ilHash, ilB64, ilUnB64, ilState, ilLayout, ilLedger, ilSaveState, ilSaveLayout, ilSaveLedger, ilStateC, ilLayoutC, ilLedgerC, ilLocked, ilFixed, ilSpots, ilRect, ilHit, ilFit, ilCount, ilLeis,
  ilBuyTier, ilPlace, ilTake, ilRecover, ilFeeRate, ilFeeSync, ilReg, ilOut, ilPeers, ilRoom, ilViews, ilShow, ilDraw, ilOnOwn, ilBuild, ilCandAt, ilCursor, ilPlaceNow, ilTakeNow, ilPick, ilTurn, ilFree, ilTap, ilPieceUnder,
  ilPrompt, ilPress, ilFerry, ilPanel, ilPanDraw, ilFocus, ilClick, ilMapDraw, ilBaseY, ilGround, ilRebuildChunks,
  own: () => ilOwn(), site: () => { const o = ilOwn(); if (!o) return null; const s = ILSITES[o.pl]; return { pl: o.pl, n: s.n, x: s.x, z: s.z, y: ILH, t: o.t }; },
  bunkerDig: () => { const o = ilOwn(); return !!(o && o.t >= 2); },
  setBunker: fn => { IL.bunkerFn = typeof fn === 'function' ? fn : null; return !!IL.bunkerFn; },
  onLayout: fn => { if (typeof fn === 'function') IL.hooks.layout.push(fn); }, onTier: fn => { if (typeof fn === 'function') IL.hooks.tier.push(fn); },
  pieces: t => ilLayoutC().pcs.filter(p => t == null || ILCAT[p.t].k === t).map(p => Object.assign({}, p)), leisure: () => ilLeis(ilLayoutC().pcs),
  addPiece: def => { if (!def || typeof def.k !== 'string' || ILCAT.some(c => c.k === def.k) || ILCAT.length >= 63) return -1; ILCAT.push(Object.assign({ c: 'Money', w: 10, d: 10, h: 4, p: 1000000, cap: 1, free: 1 }, def)); ILLEIS.push(def.leis || 0); return ILCAT.length - 1; },
  D: { BOXES: () => BOXES.length, SOLIDS: () => SOLIDS.length, DECKS: () => DECKS.length, groundAt: (x, z, y) => groundAt(x, z, y), terrainH: (x, z) => terrainH(x, z, 5) } };
