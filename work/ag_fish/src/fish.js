/* ───────────── V125 fishing, salvage diving and treasure maps (agent ag_fish, FUTURE phase 3a) ─────────────
   Fishing: from a pier, a beach or the speedboat. Face open water: F (D-pad up, or the Fish button) takes the rod out; hold F (pad A, or the Cast button)
   to set the distance and let go to cast. A bite starts the reel: hold to wind the tension up, let go to ease it, keep it in the green until the fish is in.
   Fifteen species, common to legendary ($50 to $25k). Storms raise the rare, epic and legendary odds; night and dusk shift them a little; deep water from the boat helps.
   Rods (Bait & Tackle stalls at both harbours): five tiers, the first free. Better rods: better odds, a wider green window, faster bites, longer casts.
   Salvage: spots on the sea floor around the two V114 wrecks and off North Harbour, new each day (device-local, like dd-wreck). Swim to one to pick it up.
   Deeper spots give better loot. Air tanks (three tiers) raise the Air meter (OC.AIRMAX) and the depth you can work at; below it air drains twice as fast (not within 10 m of the V114 wreck chests, which stay as they were).
   Divers only: the submarine cannot pick salvage up. Storms wash 1 to 3 salvage crates onto the beaches, once per storm (keyed by the weather spell).
   Treasure maps: fragments drop rarely from fish and salvage, and one is hidden somewhere each day (the same spot for everyone: seeded from the UTC day,
   on static terrain only); each player claims it once. Four fragments make a map with its own seeded dig spot; dig there on foot (F) for $10k to $100k, once.
   Haul: 'dd-haul' = { v, items [{ id, k, t, n, r, val, at, ... }], paid [last 160 keys: 's:' sold, 't:' taken, 'd:' dug], frags, n, rod, tank, dh (day the
   daily fragment was claimed), sv { d, g } (salvage spots taken today), sc [storm crates taken], maps, sd (this device's map seed) }. Device-local and money-like:
   an item pays once by its id (the key is saved, then addCash), and a reload drops any item whose id is in paid. 24 slots (maps do not use one).
   API (window.__haul and the global HAUL): haulAdd(item) -> id | null, haulList(k), haulTake(id) -> item once, haulValue(item), haulSellAt(id, mult, where) -> $ paid once.
   Presence: fh = [state 1 rod out | 2 line out | 3 reeling | 4 digging, x, z] (a netSend proxy, like jb/ms/vt/rc). Fishing and diving rep go into dd-jobs.
   Tests: window.__fish. */
const FIK = 'dd-haul', FICAP = 24, FIPAID = 160, FIDEEP = 2;
const FIRODS = [{ n: 'Driftwood rod', p: 0 }, { n: 'Fiberglass rod', p: 1500 }, { n: 'Graphite rod', p: 6000 }, { n: 'Carbon Pro rod', p: 18000 }, { n: 'Titan Marlin rod', p: 50000 }];
const FITANKS = [{ n: 'Lungs only', p: 0, air: 30, dep: 30 }, { n: 'Steel tank', p: 3000, air: 60, dep: 45 }, { n: 'Aluminium 80', p: 10000, air: 100, dep: 60 }, { n: 'Rebreather', p: 30000, air: 150, dep: 90 }];
const FIRAR = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'], FIRCOL = ['#c9d0d8', '#5cff8a', '#35c9ff', '#c77dff', '#ffd23a'];
const FIRW = [62, 26, 9, 2.6, 0.4];
const FISH = [
  { id: 'perch', n: 'Pier Perch', r: 0, v: [50, 110], kg: [0.2, 0.9] }, { id: 'mullet', n: 'Mudscale Mullet', r: 0, v: [60, 140], kg: [0.4, 1.6] },
  { id: 'sprat', n: 'Sandbar Sprat', r: 0, v: [50, 90], kg: [0.1, 0.4] }, { id: 'grunter', n: 'Rusty Grunter', r: 0, v: [70, 180], kg: [0.5, 2.2] },
  { id: 'snapper', n: 'Copperfin Snapper', r: 1, v: [250, 600], kg: [1, 4] }, { id: 'lbass', n: 'Lantern Bass', r: 1, v: [300, 700], kg: [1.2, 5], night: 2 },
  { id: 'sole', n: 'Stripeback Sole', r: 1, v: [220, 520], kg: [0.6, 2.5] }, { id: 'pike', n: 'Driftwood Pike', r: 1, v: [350, 800], kg: [2, 8] },
  { id: 'ribbon', n: 'Neon Ribbonfish', r: 2, v: [1200, 3000], kg: [1, 6], night: 3 }, { id: 'tjack', n: 'Thunderjack', r: 2, v: [1500, 4000], kg: [4, 15], storm: 4 },
  { id: 'mtuna', n: 'Moonscale Tuna', r: 2, v: [2000, 5000], kg: [10, 40], deep: 2 },
  { id: 'gmarlin', n: 'Ghost Marlin', r: 3, v: [6000, 12000], kg: [40, 140], deep: 2 }, { id: 'seel', n: 'Stormcaller Eel', r: 3, v: [7000, 14000], kg: [8, 30], storm: 1, only: 'storm' },
  { id: 'admiral', n: 'The Old Admiral', r: 4, v: [15000, 22000], kg: [80, 220] }, { id: 'levi', n: 'Gilded Leviathan', r: 4, v: [20000, 25000], kg: [150, 400], storm: 3 }];
const SALV = [{ id: 'scrap', n: 'Scrap metal', r: 0, v: [500, 1200] }, { id: 'brass', n: 'Brass porthole', r: 1, v: [1000, 2600] }, { id: 'bell', n: 'Ship\'s bell', r: 1, v: [2000, 4500] },
  { id: 'coins', n: 'Antique coins', r: 2, v: [3000, 7500] }, { id: 'silver', n: 'Silver ingot', r: 2, v: [5000, 9500] }, { id: 'gold', n: 'Gold bar', r: 3, v: [9000, 20000] }];
const SALVW = [[60, 30, 8, 2, 0, 0], [25, 35, 20, 15, 5, 0], [0, 15, 20, 30, 25, 10], [0, 0, 5, 25, 35, 35]];   /* loot weights per depth band: < 15 m, < 30 m, < 45 m, deeper */
const FIFRAG = { fish: [0.01, 0.02, 0.04, 0.08, 0.15], salv: [0.05, 0.07, 0.09, 0.11], storm: 0.08 }, FIXP = { fish: [1, 2, 4, 8, 16], salv: [2, 3, 5, 8] };
const FI = { ready: false, boot: false, st: 0, act: null, pan: false, mode: 'bag', fi: 0, sig: '', uiT: 0, age: 0, errs: 0, rec: null, rnd: Math.random, auto: false,
  kHold: false, pHold: false, tHold: false, hPrev: false, gpPrev: [], padT: -1e9, ax: 0, az: 0, pw: 0, pwT: 0, bx: 0, bz: 0, cx: 0, cz: 0, cy: 0, ft: 0, wt: 0, bt: 0,
  fish: null, ten: 0, prog: 0, rt: 0, surge: 0, surgeT: 0, ph: 0, res: null, resT: 0, dig: null, digT: 0, puffT: 0, stalls: [], stallMesh: null, box: null,
  spots: null, spotDay: -1, beaches: null, daily: null, dailyDay: -1, storm: null, stormToast: '', fullT: 0, subT: 0, deepT: 0, rem: [], remPuff: 0, toastK: '' };
/* ── seeded helpers ── */
function fiHash(a, b) { let h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul((b | 0) + 0x632BE5AB, 0xC2B2AE35); h ^= h >>> 15; h = Math.imul(h, 0x2C1B3C6D); h ^= h >>> 12; return h >>> 0; }
function fiRng(s) { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const fiDay = () => Math.floor(NET.now() / 864e5);
const fiWx = () => { try { return (typeof WX !== 'undefined' && WX && WX.k) || 'sun'; } catch (e) { return 'sun'; } };
const fiOut3 = () => !(inMall(P.x) || inBank(P.x, P.z) || inSpace(P.x) || onMoon(P.x) || inBunk(P.x, P.z)) && OC_EARTH(P.x);
/* ── the haul: the save, written through from memory (like JB.rec and RC.rec) ── */
function fiClean(it) {
  if (!it || typeof it !== 'object' || Array.isArray(it)) return null; const s = (v, re, n) => typeof v === 'string' && v.length <= n && re.test(v);
  if (!s(it.id, /^[a-z0-9-]{2,40}$/, 40) || !s(it.k, /^[a-z]{2,12}$/, 12) || !s(it.t, /^[a-z0-9_-]{1,24}$/, 24) || typeof it.n !== 'string') return null;
  const r = Number.isInteger(it.r) ? clamp(it.r, 0, 4) : 0, val = Number.isFinite(it.val) ? clamp(Math.round(it.val), 0, 1e6) : 0;
  const o = { id: it.id, k: it.k, t: it.t, n: it.n.slice(0, 48), r, val, at: Number.isFinite(it.at) ? it.at : 0 };
  if (Number.isFinite(it.kg)) o.kg = clamp(it.kg, 0, 2000); if (Number.isFinite(it.x) && Number.isFinite(it.z)) { o.x = clamp(it.x, -1e5, 1e5); o.z = clamp(it.z, -1e5, 1e5); }
  if (Number.isFinite(it.w)) o.w = clamp(Math.round(it.w), 0, 1e6); if (Number.isInteger(it.sd)) o.sd = it.sd >>> 0; if (typeof it.src === 'string') o.src = it.src.slice(0, 12);
  return o;
}
function haulLoad() {
  if (FI.rec) return FI.rec; let o = null; try { o = JSON.parse(localStorage.getItem(FIK) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
  const paid = Array.isArray(o.paid) ? o.paid.filter(x => typeof x === 'string' && x.length <= 64).slice(-FIPAID) : [], gone = new Set(paid.map(k => k.slice(2)));
  const items = [], ids = new Set(); let slots = 0;
  for (const it of Array.isArray(o.items) ? o.items.slice(0, 80) : []) { const c = fiClean(it); if (!c || gone.has(c.id) || ids.has(c.id)) continue; if (c.k !== 'map') { if (slots >= FICAP) continue; slots++; } ids.add(c.id); items.push(c); }
  const I = (v, a, b, d) => Number.isInteger(v) ? clamp(v, a, b) : d;
  const sv = o.sv && typeof o.sv === 'object' && Number.isInteger(o.sv.d) && Array.isArray(o.sv.g) ? { d: o.sv.d, g: o.sv.g.filter(Number.isInteger).slice(0, 64) } : { d: -1, g: [] };
  FI.rec = { v: 1, items, paid, frags: I(o.frags, 0, 3, 0), n: I(o.n, 0, 1e9, 0), rod: I(o.rod, 0, FIRODS.length - 1, 0), tank: I(o.tank, 0, FITANKS.length - 1, 0), dh: I(o.dh, -1, 1e7, -1), sv,
    sc: Array.isArray(o.sc) ? o.sc.filter(x => typeof x === 'string' && x.length <= 48).slice(-40) : [], maps: I(o.maps, 0, 1e6, 0), sd: Number.isInteger(o.sd) && o.sd > 0 ? o.sd >>> 0 : (1 + Math.floor(Math.random() * 2147483646)) };
  if (!Number.isInteger(o.sd)) haulSave();
  return FI.rec;
}
function haulSave() { const o = haulLoad(); if (o.paid.length > FIPAID) o.paid = o.paid.slice(-FIPAID); try { localStorage.setItem(FIK, JSON.stringify(o)); } catch (e) { /* storage unavailable: memory still has it */ } FI.sig = ''; }
const haulSlots = () => haulLoad().items.filter(q => q.k !== 'map').length;
function haulAdd(it) {                                      // -> the new id, or null (bad item, or every slot full; maps take no slot)
  const o = haulLoad(); if (!it || typeof it !== 'object' || it.k === undefined) return null; if (it.k !== 'map' && haulSlots() >= FICAP) return null;
  const n = o.n + 1, id = 'h' + n.toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36), c = fiClean(Object.assign({}, it, { id, at: Number.isFinite(it.at) ? it.at : Date.now() }));
  if (!c) return null; o.n = n; o.items.push(c); haulSave(); return id;
}
function haulList(k) { return haulLoad().items.filter(q => !k || q.k === k).map(q => Object.assign({}, q)); }
function haulTake(id) {                                     // removes the item and hands it over, once ('t:' + id is kept, so an old save cannot bring it back)
  const o = haulLoad(), i = o.items.findIndex(q => q.id === id); if (i < 0) return null; const it = o.items.splice(i, 1)[0]; o.paid.push('t:' + id); haulSave(); return Object.assign({}, it);
}
function haulValue(it) { return it && it.k !== 'map' && Number.isFinite(it.val) ? Math.max(0, Math.round(it.val)) : 0; }
function haulSellAt(id, mult, where) {                      // pays once by id: the key is saved first, then the cash moves. -> what was paid (0: nothing)
  const o = haulLoad(), key = 's:' + id; if (typeof id !== 'string' || o.paid.includes(key)) return 0; const i = o.items.findIndex(q => q.id === id); if (i < 0) return 0;
  const it = o.items[i], base = haulValue(it); if (!(base > 0)) return 0; const m = Number.isFinite(mult) ? clamp(mult, 0, 5) : 1, amt = clamp(Math.round(base * m), 0, 1e6);
  o.paid.push(key); o.items.splice(i, 1); o.last = [typeof where === 'string' ? where.slice(0, 16) : '', amt]; haulSave(); if (amt > 0) addCash(amt); return amt;
}
const HAUL = { K: FIK, CAP: FICAP, load: haulLoad, save: haulSave, haulAdd, haulList, haulTake, haulValue, haulSellAt, slots: haulSlots, frags: () => haulLoad().frags, panel: (on, mode) => fiPanel(on, mode) };
window.__haul = HAUL;
/* ── rep (fishing / diving rows in dd-jobs, as the race block writes racing) ── */
function fiRep(j, xp) { if (!(xp > 0)) return; const o = jbLoad(), r0 = jbRank(o.rep[j] || 0); o.rep[j] = Math.min(1e6, (o.rep[j] || 0) + xp); jbSave(); const r1 = jbRank(o.rep[j]); if (r1 > r0) setTimeout(() => toast((j === 'fishing' ? 'Fishing' : 'Diving') + ' rank ' + r1 + '! Values ×' + jbMult(r1).toFixed(2)), 1800); }
const fiRank = j => { try { return jbRank(jbLoad().rep[j] || 0); } catch (e) { return 1; } };
/* ── odds: pure functions of the conditions and a random source, so tests can sample them ── */
function fiWeights(c) {                                     // c = { rod, wx, night, deep, rank }: rarity weights common..legendary
  const w = FIRW.slice(), t = c.rod | 0;
  w[2] *= 1 + 0.3 * t; w[3] *= 1 + 0.5 * t; w[4] *= 1 + 0.8 * t;
  if (c.wx === 'storm') { w[2] *= 2.3; w[3] *= 3; w[4] *= 6; } else if (c.wx === 'rain') { w[2] *= 1.3; w[3] *= 1.2; }
  const nt = c.night || 0; if (nt > 0.6) { w[1] *= 1.15; w[2] *= 1.25; } else if (nt > 0.15) { w[1] *= 1.2; w[2] *= 1.1; }   /* night, and dusk or dawn */
  if (c.deep) { w[3] *= 1.5; w[4] *= 1.5; }
  const rk = 1 + 0.04 * ((c.rank || 1) - 1); w[2] *= rk; w[3] *= rk; w[4] *= rk; return w;
}
function fiPick(w, u) { const s = w.reduce((a, b) => a + b, 0); let a = 0; for (let i = 0; i < w.length; i++) { a += w[i] / s; if (u < a) return i; } return w.length - 1; }
function fiRoll(c, rnd) {                                   // -> { sp, r, kg, val }
  rnd = rnd || Math.random; let r = fiPick(fiWeights(c), rnd());
  const pool = FISH.filter(f => f.r === r && (!f.only || c.wx === f.only)), ww = pool.map(f => (c.wx === 'storm' && f.storm ? f.storm : 1) * ((c.night || 0) > 0.6 && f.night ? f.night : 1) * (c.deep && f.deep ? f.deep : 1));
  const sp = pool[fiPick(ww, rnd())], sz = Math.pow(rnd(), 1.6), kg = Math.round((sp.kg[0] + (sp.kg[1] - sp.kg[0]) * sz) * 10) / 10;
  const val = clamp(Math.round((sp.v[0] + (sp.v[1] - sp.v[0]) * sz) * jbMult(c.rank || 1)), 50, 25000); return { sp, r, kg, val };
}
const fiBand = d => d < 15 ? 0 : d < 30 ? 1 : d < 45 ? 2 : 3;
function fiSalvRoll(band, rnd, rank) { rnd = rnd || Math.random; const sp = SALV[fiPick(SALVW[clamp(band | 0, 0, 3)], rnd())], u = rnd(); return { sp, val: clamp(Math.round((sp.v[0] + (sp.v[1] - sp.v[0]) * u) * jbMult(rank || 1)), 500, 20000) }; }
/* ── fragments and maps ── */
function fiLand(seed) {                                      // a dry, open, gentle spot outside the city, away from places and the highway: static terrain only, so every client agrees
  const R = fiRng(seed); for (let k = 0; k < 600; k++) { const x = (R() * 2 - 1) * 2850, z = (R() * 2 - 1) * 2850, t = terrainH(x, z, 5);
    if (!(t > 2 && t < 80) || inCity(x, z, 70) || Math.abs(x - roadX(z)) < 30) continue;
    if (Math.abs(terrainH(x + 4, z, 5) - t) > 2.5 || Math.abs(terrainH(x, z + 4, 5) - t) > 2.5) continue;
    if (POI.some(p => Number.isFinite(p.x) && Number.isFinite(p.z) && Math.hypot(p.x - x, p.z - z) < 70) || fiTree(x, z)) continue;
    return { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, u: R() }; }
  return { x: 900, z: -1800, u: R() };
}
function fiTree(x, z) {                                    // a tree or rock from buildProps' grid within 4 m (same seeds, so every client agrees)
  const sp = CH / 16, gx0 = Math.floor(x / sp), gz0 = Math.floor(z / sp);
  for (let gx = gx0 - 1; gx <= gx0 + 1; gx++) for (let gz = gz0 - 1; gz <= gz0 + 1; gz++) { const tx = (gx + rnd2(gx + 911, gz)) * sp, tz = (gz + rnd2(gx, gz + 577)) * sp;
    if (Math.hypot(tx - x, tz - z) < 4.5 && rnd2(gx, gz) <= 0.05 + 0.8 * forestD(tx, tz)) return true; }
  return false;
}
function fiFrag(src) {
  const o = haulLoad(); o.frags++; if (o.frags < 4) { haulSave(); toast('Treasure map fragment! (' + o.frags + '/4)'); personSound(P.x, P.z, 0.4, 1800); return null; }
  o.frags = 0; o.maps++; const sd = fiHash(o.sd, o.maps), L = fiLand(sd), w = 10000 + Math.round(90000 * L.u * L.u);
  const id = haulAdd({ k: 'map', t: 'chart', n: 'Treasure map #' + o.maps, r: 4, val: 0, x: L.x, z: L.z, w, sd, src });
  toast('Four pieces: a treasure map! The dig spot is marked on your map (X)'); personSound(P.x, P.z, 0.6, 2400); return id;
}
function fiDailySpot(day) { if (FI.dailyDay !== day || !FI.daily) { const L = fiLand(fiHash(day, 4242)), R = fiRng(fiHash(day, 77)); FI.daily = { x: L.x, z: L.z, cx: L.x + (R() - 0.5) * 70, cz: L.z + (R() - 0.5) * 70, R: 60, day }; FI.dailyDay = day; } return FI.daily; }
/* ── where you can fish: water ahead of the camera ── */
function fiCamDir() { const v = new T.Vector3(); camera.getWorldDirection(v); let x = v.x, z = v.z, l = Math.hypot(x, z); if (l < 1e-3) { x = -Math.sin(P.heading); z = -Math.cos(P.heading); l = 1; } return [x / l, z / l]; }
const fiWater = (x, z, y) => OC_EARTH(x) && ocWet(x, z) && seaFloor(x, z, y) < -1.2;
function fiCan() {                                           // null, or { kind: 'pier' | 'shore' | 'boat' }
  if (!fiOut3() || RIDE || HP.dead > 0) return null;
  if (CAR.boat) return Math.hypot(P.vx, P.vz) < 2.5 ? { kind: 'boat' } : null;
  if (!CAR.foot || OC.swim || P.y < -0.4 || P.y > 16) return null;
  const d = fiCamDir(), top = 8 + 4 * haulLoad().rod; for (let s = 4; s <= top; s += 2) { const x = P.x + d[0] * s, z = P.z + d[1] * s; if (fiWater(x, z, P.y + 0.5)) return { kind: P.y > 3 ? 'pier' : 'shore' }; }
  return null;
}
/* ── fishing: the states ── */
function fiStart() { FI.st = 1; FI.ax = P.x; FI.az = P.z; FI.kHold = FI.pHold = FI.tHold = false; FI.hPrev = true; FI.res = null; if (auto && CAR.boat) setAuto(false); try { if (document.pointerLockElement && touchMode) document.exitPointerLock(); } catch (e) { /* optional */ } }
function fiStop(msg) { if (FI.st === 0) return; const was = FI.st; FI.st = 0; FI.fish = null; FI.kHold = FI.pHold = FI.tHold = false; if (msg && was !== 7) toast(msg); }
function fiHold() { if (FI.auto) { if (FI.st === 6) return FI.ten < FI.cwin; if (FI.st === 2) return FI.pw < (FI.autoPw === undefined ? 0.8 : FI.autoPw); if (FI.st === 1) return true; return false; } return FI.kHold || FI.pHold || FI.tHold; }
function fiCast() {
  const o = haulLoad(), d = fiCamDir(), want = 5 + FI.pw * (15 + 4 * o.rod), y = CAR.boat ? 2 : P.y + 0.5; let best = 0;
  for (let s = 3; s <= want + 0.01; s += 1) if (fiWater(P.x + d[0] * s, P.z + d[1] * s, y)) best = s; else if (best && s > best + 6) break;
  if (!best || best < 3) { toast('Cast toward open water'); FI.st = 1; return; }
  FI.bx = P.x + d[0] * best; FI.bz = P.z + d[1] * best; FI.deep = seaFloor(FI.bx, FI.bz, 0) < -20; FI.st = 3; FI.ft = 0;
  FI.wt = (4 + FI.rnd() * 7) * (1 - 0.08 * o.rod) * (fiWx() === 'storm' ? 0.8 : 1); personSound(P.x, P.z, 0.12, 900);
}
function fiReelInit() {
  const o = haulLoad(), c = { rod: o.rod, wx: fiWx(), night: typeof night === 'number' ? night : 0, deep: FI.deep || (CAR.boat && seaFloor(P.x, P.z, 0) < -25), rank: fiRank('fishing') };
  FI.fish = fiRoll(c, FI.rnd); const r = FI.fish.r; FI.ten = 0.35; FI.prog = 0.3; FI.rt = 0; FI.surge = 0; FI.surgeT = 1 + FI.rnd() * 2; FI.ph = FI.rnd() * TAU;
  FI.hw = (0.11 + 0.025 * o.rod) * (1 - 0.08 * r); FI.amp = 0.08 + 0.04 * r; FI.spd = 0.8 + 0.35 * r; FI.cwin = 0.5; FI.st = 6;
}
function fiReelStep(dt, hold) {
  const f = FI.fish, r = f.r, rod = haulLoad().rod; FI.rt += dt;
  FI.cwin = 0.5 + FI.amp * Math.sin(FI.rt * FI.spd + FI.ph);
  if ((FI.surgeT -= dt) <= 0) { FI.surge = 0.35 + 0.1 * r; FI.surgeT = 1.2 + FI.rnd() * 2.2; }
  FI.ten += (hold ? 0.75 : -0.6) * dt; if (FI.surge > 0) { FI.surge -= dt; FI.ten += (0.45 + 0.22 * r) * dt; }
  FI.ten = clamp(FI.ten, 0, 1.05);
  if (Math.abs(FI.ten - FI.cwin) < FI.hw) FI.prog += (0.17 + 0.02 * rod) * (1 - 0.09 * r) * dt; else FI.prog -= 0.1 * dt;
  if (FI.ten >= 1) return fiLanded(false, 'The line snapped!');
  if (FI.prog <= 0 || FI.rt > 40) return fiLanded(false, 'It got away');
  if (FI.prog >= 1) return fiLanded(true);
}
function fiLanded(ok, why) {
  FI.st = 7; FI.resT = 2.2; const f = FI.fish; FI.fish = null;
  if (!ok) { FI.res = { ok: false, t: why }; personSound(P.x, P.z, 0.15, 300); return; }
  const id = haulAdd({ k: 'fish', t: f.sp.id, n: f.sp.n + ' · ' + f.kg.toFixed(1) + ' kg', r: f.r, val: f.val, kg: f.kg, src: CAR.boat ? 'boat' : 'shore' });
  if (!id) { FI.res = { ok: false, t: 'Your haul is full (' + FICAP + '/' + FICAP + '): you let the ' + f.sp.n + ' go' }; return; }
  FI.res = { ok: true, t: f.sp.n + ' · ' + f.kg.toFixed(1) + ' kg · ' + $$(f.val), r: f.r, id }; personSound(P.x, P.z, 0.35, 1500 + 300 * f.r);
  fiRep('fishing', FIXP.fish[f.r]); if (FI.rnd() < FIFRAG.fish[f.r]) fiFrag('fish');
}
function fiFishStep(dt) {
  if (fiBusy() || HP.dead > 0 || OC.swim || !(CAR.foot || CAR.boat) || !fiOut3()) { fiStop(); return; }
  if (CAR.foot && Math.hypot(P.x - FI.ax, P.z - FI.az) > 2.5) { fiStop('You put the rod away'); return; }
  if (CAR.boat && Math.hypot(P.vx, P.vz) > 3.5) { fiStop('You reeled in'); return; }
  const h = fiHold(), ed = h && !FI.hPrev; FI.hPrev = h;
  if (FI.st === 1) { if (ed || (h && FI.auto)) { FI.st = 2; FI.pw = 0; FI.pwT = 0; } }
  else if (FI.st === 2) { FI.pwT += dt; const ph = (FI.pwT / 1.1) % 2; FI.pw = ph < 1 ? ph : 2 - ph; if (!h) fiCast(); }
  else if (FI.st === 3) { FI.ft += dt; if (FI.ft >= 0.6) { FI.st = 4; ocSplash(FI.bx, FI.bz, 0.15); } }
  else if (FI.st === 4) { if (ed && !FI.auto) { FI.st = 1; toast('Reeled in'); return; } FI.wt -= dt; if (FI.wt <= 0) { FI.st = 5; FI.bt = 0.7; ocSplash(FI.bx, FI.bz, 0.4); personSound(P.x, P.z, 0.25, 700); } }
  else if (FI.st === 5) { FI.bt -= dt; if (FI.bt <= 0) fiReelInit(); }
  else if (FI.st === 6) fiReelStep(dt, h);
  else if (FI.st === 7) { FI.resT -= dt; if (FI.resT <= 0) { FI.st = 1; FI.res = null; FI.hPrev = h; } }
}
/* ── digging a treasure map's spot ── */
function fiMaps() { return haulLoad().items.filter(q => q.k === 'map' && Number.isFinite(q.x)); }
function fiDigStart(m) { FI.st = 9; FI.dig = { id: m.id, x: m.x, z: m.z }; FI.digT = 0; FI.ax = P.x; FI.az = P.z; }
function fiDigStep(dt) {
  if (fiBusy() || !CAR.foot || HP.dead > 0 || Math.hypot(P.x - FI.ax, P.z - FI.az) > 2.5) { FI.st = 0; FI.dig = null; toast('You stopped digging'); return; }
  FI.digT += dt; if ((FI.puffT -= dt) <= 0) { FI.puffT = 0.22; puffAt(FI.dig.x, groundAt(FI.dig.x, FI.dig.z, P.y + 2) + 0.2, FI.dig.z, 0x6b4a2f); }
  if (FI.digT >= 2.6) { const d = FI.dig; FI.st = 0; FI.dig = null; fiDigPay(d.id); }
}
function fiDigPay(id) {                                     // once per map: 'd:' + id is saved, the map goes, then the cash
  const o = haulLoad(), key = 'd:' + id, i = o.items.findIndex(q => q.id === id && q.k === 'map'); if (i < 0 || o.paid.includes(key)) return 0;
  const m = o.items[i], w = clamp(m.w | 0, 10000, 100000); o.paid.push(key); o.items.splice(i, 1); haulSave(); addCash(w);
  personSound(P.x, P.z, 0.7, 2600); toast('Buried treasure! ' + m.n + ' paid ' + $$(w)); return w;
}
/* ── salvage on the sea floor (new spots each day), the air tank, storm crates on the beaches, the daily fragment ── */
function fiSpots() {
  const day = fiDay(); if (FI.spots && FI.spotDay === day) return FI.spots; if (!OC.init || !OC.wrecks.length) return [];
  const out = [], R = fiRng(fiHash(day, 3301)), hn = POI.find(q => q.id === 'harbourN');
  const site = (cx, cz, n, r0, r1) => { for (let i = 0; i < n; i++) for (let k = 0; k < 30; k++) { const a = R() * TAU, r = r0 + (r1 - r0) * Math.sqrt(R()), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, g = seaFloor(x, z, 0);
    if (!(g < -4) || !ocWet(x, z) || !OC_EARTH(x)) continue; out.push({ i: out.length, x, z, y: g + 0.2, d: -g, b: fiBand(-g) }); break; } };
  for (const w of OC.wrecks) site(w.x, w.z, w.lake ? 7 : 11, 8, w.lake ? 90 : 300);
  if (hn) site(hn.x + 60, hn.z - 220, 6, 20, 170);
  FI.spots = out; FI.spotDay = day; return out;
}
function fiAir() {                                          // the tank sets the Air meter's size; below its depth, air goes twice as fast (in ocSwim's wrapper)
  const t = FITANKS[haulLoad().tank]; if (OC.AIRMAX !== t.air) { const full = OC.air >= OC.AIRMAX - 0.01; OC.AIRMAX = t.air; OC.air = full ? t.air : Math.min(OC.air, t.air); }
}
function fiSalvage(dt) {
  FI.fullT -= dt; FI.subT -= dt; if (!fiOut3()) return; const o = haulLoad(), day = fiDay(); if (o.sv.d !== day) { o.sv = { d: day, g: [] }; haulSave(); }
  const spots = fiSpots(); if (!spots.length) return;
  if (CAR.sub) { if (FI.subT <= 0 && spots.some(s => !o.sv.g.includes(s.i) && Math.hypot(P.x - s.x, P.z - s.z) < 8 && Math.abs(P.y - s.y) < 8)) { FI.subT = 8; toast('Salvage needs a diver: the sub cannot pick it up'); } return; }
  if (!(CAR.foot && OC.swim && OC.under)) return;
  for (const s of spots) { if (o.sv.g.includes(s.i) || Math.hypot(P.x - s.x, P.z - s.z) > 2.4 || Math.abs(P.y - s.y) > 2.6) continue;
    if (haulSlots() >= FICAP) { if (FI.fullT <= 0) { FI.fullT = 5; toast('Your haul is full (' + FICAP + '/' + FICAP + '). Sell some at the harbours'); } return; }
    const rk = fiRank('diving'), L = fiSalvRoll(s.b, FI.rnd, rk); o.sv.g.push(s.i); haulSave();
    haulAdd({ k: 'salvage', t: L.sp.id, n: L.sp.n + ' · ' + Math.round(s.d) + ' m', r: L.sp.r, val: L.val, src: 'dive' });
    toast('Salvage: ' + L.sp.n + ' (' + $$(L.val) + ') from ' + Math.round(s.d) + ' m'); personSound(P.x, P.z, 0.4, 2000); ocBubble(s.x, s.y + 0.5, s.z);
    fiRep('diving', FIXP.salv[s.b]); if (FI.rnd() < FIFRAG.salv[s.b]) fiFrag('salvage'); }
}
function fiBeaches() {
  if (FI.beaches) return FI.beaches; const out = [];
  for (let a = 0; a < 72; a++) { const c = Math.cos(a / 72 * TAU), s = Math.sin(a / 72 * TAU); let last = null;
    for (let r = 2200; r < 4200; r += 8) { const x = c * r, z = s * r, t = terrainH(x, z, 5); if (t > 0.25) { last = [x, z, t]; continue; }
      if (last && t < -0.5 && last[2] < 4 && Math.abs(last[0]) < XLIM + 300 && Math.abs(last[1]) < ZLIM + 300) { const bx = last[0] - c * 3, bz = last[1] - s * 3; if (terrainH(bx, bz, 5) > 0.2 && !POI.some(p => /harbour/.test(p.id) && Math.hypot(p.x - bx, p.z - bz) < 150)) out.push([Math.round(bx * 10) / 10, Math.round(bz * 10) / 10]); }
      if (last && t < -0.5) break; } }
  FI.beaches = out; return out;
}
function fiStormNow() {                                     // the storm crates of the current storm spell: [{ key, x, z }] (empty outside a storm)
  if (fiWx() !== 'storm') { FI.storm = null; return []; } const now = NET.now(); let sid;
  try { const s = wxSpell(now); sid = s.k === 'storm' ? 's' + Math.floor(s.a / 1000) : 'f' + Math.floor(now / 3.6e6); } catch (e) { sid = 'f' + Math.floor(now / 3.6e6); }
  if (FI.storm && FI.storm.sid === sid) return FI.storm.c; const B = fiBeaches(); if (!B.length) return [];
  const R = fiRng(fiHash(parseInt(sid.slice(1), 10) | 0, sid[0] === 's' ? 11 : 13)), n = 1 + Math.floor(R() * 3), c = [];
  for (let k = 0; k < n; k++) { const b = B[Math.floor(R() * B.length)]; if (c.some(q => q.x === b[0] && q.z === b[1])) continue; c.push({ key: sid + ':' + k, x: b[0], z: b[1] }); }
  FI.storm = { sid, c }; return c;
}
function fiStorm(dt) {
  const c = fiStormNow(); if (!c.length) return; const o = haulLoad(), left = c.filter(q => !o.sc.includes(q.key));
  if (FI.stormToast !== FI.storm.sid && left.length && started && FI.age > 3) { FI.stormToast = FI.storm.sid; setTimeout(() => toast('Storm! Salvage is washing up on the beaches (orange on the map)'), 2500); }
  if (!CAR.foot || !fiOut3()) return;
  for (const q of left) { if (Math.hypot(P.x - q.x, P.z - q.z) > 2.6) continue;
    if (haulSlots() >= FICAP) { if (FI.fullT <= 0) { FI.fullT = 5; toast('Your haul is full (' + FICAP + '/' + FICAP + ')'); } return; }
    const L = fiSalvRoll(1, FI.rnd, fiRank('diving')); o.sc.push(q.key); haulSave();
    haulAdd({ k: 'salvage', t: L.sp.id, n: L.sp.n + ' · washed up', r: L.sp.r, val: L.val, src: 'storm' }); toast('Washed up in the storm: ' + L.sp.n + ' (' + $$(L.val) + ')'); personSound(P.x, P.z, 0.35, 1900);
    fiRep('diving', 2); if (FI.rnd() < FIFRAG.storm) fiFrag('storm'); }
}
function fiDailyStep() {
  const day = fiDay(), o = haulLoad(); if (o.dh === day || !CAR.foot || !fiOut3()) return; const d = fiDailySpot(day);
  if (Math.hypot(P.x - d.x, P.z - d.z) > 2.6) return; o.dh = day; haulSave(); toast('You found today\'s hidden map fragment!'); fiFrag('daily');
}
/* ── prompts: stalls, dig spots, fishing; never over another prompt, a job, a race or a busy state ── */
const FIPROMPTS = ['ocAct', 'shopP', 'casP', 'atmP', 'gateP', 'safeP', 'homeP', 'moonP', 'atkP', 'venP', 'camP', 'jbP', 'rcP'];
function fiBusy() {
  try { if (jbBusy()) return true; } catch (e) { return true; }
  if (FI.pan) return true;
  try { if (jbLoad().run || (window.__jobs && window.__jobs.JB.pan)) return true; } catch (e) { /* jobs not there */ }
  try { const R = window.__race; if (R && (R.rcLoad().ent || R.RC.pan || R.RC.resOn)) return true; } catch (e) { /* races not there */ }
  try { if (vkBusyKey()) return true; } catch (e) { /* vaults not there */ }
  return false;
}
function fiYield() {
  try { if (window.__jobs && window.__jobs.JB.act) return true; if (window.__race && window.__race.RC.act) return true; } catch (e) { /* optional */ }
  if (OC.near || SHOPNEAR) return true; for (const id of FIPROMPTS) { const el = $(id); if (el && !el.hidden && el.style.display !== 'none') return true; } return false;
}
function fiStallsInit() {
  if (FI.stalls.length) return; const b = new GB(), wood = C('#8a5f35'), dk = C('#3a3020');
  const add = (p, k, dx) => { const s = Math.sign(p.z) || 1, x = p.x + dx, z = p.z + s * 9, y = p.h + 0.3, col = k === 'fish' ? ['#2f7fbf', '#f2f2ee'] : k === 'scrap' ? ['#8a6d2f', '#3a3d44'] : ['#2a9d55', '#f2f2ee'];
    b.box(x - 1.6, x + 1.6, y, y + 1.0, z - 0.55, z + 0.55, wood); b.box(x - 1.7, x + 1.7, y + 1.0, y + 1.08, z - 0.62, z + 0.62, C(col[0]));
    for (const g of [-1, 1]) b.box(x + g * 1.55 - 0.06, x + g * 1.55 + 0.06, y, y + 2.6, z - 0.62, z - 0.5, dk);
    for (let i = 0; i < 6; i++) b.box(x - 1.8 + i * 0.6, x - 1.2 + i * 0.6, y + 2.55, y + 2.68, z - 0.95, z + 0.75, C(col[i & 1]));
    const goods = k === 'fish' ? ['#9fb3c8', '#c9d0d8', '#e2b33c', '#7fa6c4'] : k === 'scrap' ? ['#8a9098', '#c9a24a', '#5b5f66', '#b87333'] : ['#d0342c', '#f2f2ee', '#2f5f8f', '#e2b33c'];
    for (let i = 0; i < 4; i++) { const gx = x - 1.2 + i * 0.8; if (k === 'tackle') b.box(gx - 0.04, gx + 0.04, y + 1.08, y + 2.3, z - 0.2, z - 0.12, C(goods[i])); else b.box(gx - 0.28, gx + 0.28, y + 1.08, y + 1.28, z - 0.25, z + 0.25, C(goods[i])); }
    BOXES.push([x - 1.6, x + 1.6, z - 0.55, z + 0.55, y + 1.08]);
    FI.stalls.push({ k, x, z, y, n: k === 'fish' ? 'Fish market' : k === 'scrap' ? 'Scrap buyer' : 'Bait & Tackle', h: p.id }); };
  const hn = POI.find(q => q.id === 'harbourN'), hs = POI.find(q => q.id === 'harbourS');
  if (hn) { add(hn, 'fish', 10); add(hn, 'tackle', -10); } if (hs) { add(hs, 'scrap', 10); add(hs, 'tackle', -10); }
  if (FI.stalls.length) { const m = new T.Mesh(b.geo(), propMat); m.receiveShadow = true; m.castShadow = false; scene.add(m); FI.stallMesh = m; }
}
function fiPrompt() {
  let act = null; const busy = fiBusy();
  if (!busy && !FI.st && !fiYield() && fiOut3()) {
    if (CAR.foot && !OC.swim) { for (const s of FI.stalls) if (Math.hypot(P.x - s.x, P.z - s.z) < 3.2 && Math.abs(P.y - s.y) < 2) { act = { k: 'stall', s, t: s.n }; break; }
      if (!act) for (const m of fiMaps()) if (Math.hypot(P.x - m.x, P.z - m.z) < 3.5) { act = { k: 'dig', m, t: 'Dig here · ' + m.n }; break; } }
    if (!act) { const c = fiCan(); if (c) act = { k: 'fish', c, t: c.kind === 'boat' ? 'Fish off the boat' : c.kind === 'pier' ? 'Fish off the pier' : 'Fish here' }; }
  }
  FI.act = act; const b = $('fiP'); b.hidden = !act || mapOpen; if (act && !b.hidden) { const t = act.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : act.k === 'fish' ? 'hold F' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; }
}
function fiDo(fromKey) {                                     // the prompt's action
  const a = FI.act; if (!a || fiBusy()) return false;
  if (a.k === 'stall') { fiPanel(true, a.s.k); return true; }
  if (a.k === 'dig') { fiDigStart(a.m); return true; }
  if (a.k === 'fish') { fiStart(); if (fromKey) { FI.st = 2; FI.pw = 0; FI.pwT = 0; FI.kHold = true; FI.hPrev = true; } return true; }
  return false;
}
/* ── HUD ── */
function fiHud() {
  const h = $('fiHud'), ctl = $('fiCtl'); const st = FI.st, on = st > 0 && !mapOpen; h.hidden = !on; ctl.hidden = !on || !touchMode || FI.pan;
  const dep = $('fiDep'); if (dep) { const show = OC.swim && OC.under && CAR.foot; dep.hidden = !show; if (show) { const d = Math.max(0, -P.y), lim = FITANKS[haulLoad().tank].dep, t = 'Depth ' + Math.round(d) + ' m / ' + lim; if (dep.textContent !== t) dep.textContent = t; dep.classList.toggle('low', d > lim); } }
  if (!on) return; const o = haulLoad(), key = touchMode ? 'the button' : GP.pad ? 'A' : 'F';
  let t = '', s = '', bar = -1, win = null, pr = -1, col = '#35c9ff';
  if (st === 1) { t = FIRODS[o.rod].n; s = 'Hold ' + key + ' to cast · ' + (touchMode ? 'Stop to put it away' : GP.pad ? 'B stops' : 'Esc stops'); }
  else if (st === 2) { t = 'Casting'; s = 'Let go to cast'; bar = FI.pw; col = '#ffd23a'; }
  else if (st === 3 || st === 4) { t = 'Waiting for a bite…'; s = (touchMode ? 'Tap the button' : 'Press ' + key) + ' to reel in early'; }
  else if (st === 5) { t = 'Bite!'; s = 'Get ready to reel'; col = '#ff8a3d'; }
  else if (st === 6) { t = FI.fish && FI.fish.r >= 3 ? 'Something huge! Reel!' : 'Reel! Keep it in the green'; s = 'Hold ' + key + ' to reel, let go to ease off'; bar = clamp(FI.ten, 0, 1); win = [FI.cwin - FI.hw, FI.cwin + FI.hw]; pr = clamp(FI.prog, 0, 1); col = FI.ten > 0.85 ? '#e2483a' : '#f2f2ee'; }
  else if (st === 7 && FI.res) { t = FI.res.ok ? 'Caught!' : 'No luck'; s = FI.res.t; col = FI.res.ok ? FIRCOL[FI.res.r] : '#8a9098'; }
  else if (st === 9) { t = 'Digging…'; s = 'Stay put'; pr = clamp(FI.digT / 2.6, 0, 1); }
  const T1 = $('fiT'), S1 = $('fiS'); if (T1.textContent !== t) T1.textContent = t; if (S1.textContent !== s) S1.textContent = s; T1.style.color = col;
  const B1 = $('fiBar'); B1.hidden = bar < 0; if (bar >= 0) { $('fiFill').style.width = (bar * 100).toFixed(1) + '%'; $('fiFill').style.background = col; const w = $('fiWin'); w.hidden = !win; if (win) { w.style.left = (clamp(win[0], 0, 1) * 100).toFixed(1) + '%'; w.style.width = ((clamp(win[1], 0, 1) - clamp(win[0], 0, 1)) * 100).toFixed(1) + '%'; } }
  const P1 = $('fiPr'); P1.hidden = pr < 0; if (pr >= 0) P1.firstChild.style.width = (pr * 100).toFixed(1) + '%';
  const bt = $('fiBtn'), lab = st === 6 ? 'Reel' : st === 3 || st === 4 || st === 5 ? 'Reel in' : st === 9 ? 'Digging' : 'Cast'; if (bt.textContent !== lab) bt.textContent = lab; bt.disabled = st === 9 || st === 7;
}
/* ── the world: one InstancedMesh of unit boxes (rods, lines, bobbers, crates, the fragment, dig marks) + the stalls' one static mesh ── */
const FIDUM = new T.Object3D(), FICOL = new T.Color(), FIMAX = 64;
function fiMeshes() {
  if (FI.box) return; FI.box = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0xffffff }), FIMAX);
  for (let i = 0; i < FIMAX; i++) FI.box.setColorAt(i, FICOL.set(0xffffff)); FI.box.frustumCulled = false; FI.box.castShadow = FI.box.receiveShadow = false; FI.box.count = 0; FI.box.visible = false; scene.add(FI.box);
}
function fiDraw() {
  fiMeshes(); let n = 0; const B = FI.box, cam = camera.position, out = fiOut3();
  const put = (x, y, z, sx, sy, sz, col, yaw) => { if (n >= FIMAX) return; FIDUM.position.set(x, y, z); FIDUM.rotation.set(0, yaw || 0, 0); FIDUM.scale.set(sx, sy, sz); FIDUM.updateMatrix(); B.setMatrixAt(n, FIDUM.matrix); B.setColorAt(n, FICOL.set(col)); n++; };
  const seg = (ax, ay, az, bx, by, bz, w, col) => { if (n >= FIMAX) return; const l = Math.hypot(bx - ax, by - ay, bz - az); if (l < 0.01) return; FIDUM.position.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2); FIDUM.scale.set(1, 1, 1); FIDUM.rotation.set(0, 0, 0); FIDUM.lookAt(bx, by, bz); FIDUM.scale.set(w, w, l); FIDUM.updateMatrix(); B.setMatrixAt(n, FIDUM.matrix); B.setColorAt(n, FICOL.set(col)); n++; };
  const rod = (px, py, pz, tx, tz, bob, st, tilt) => {        // a rod from the hand toward (tx, tz), its line and the bobber
    let dx = tx - px, dz = tz - pz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const hx = px + dx * 0.35 + dz * 0.3, hz = pz + dz * 0.35 - dx * 0.3, hy = py + 1.15;
    const el = tilt == null ? 0.85 : tilt, ex = hx + dx * Math.cos(el) * 2.3, ey = hy + Math.sin(el) * 2.3, ez = hz + dz * Math.cos(el) * 2.3;
    seg(hx, hy, hz, ex, ey, ez, 0.045, '#3a2a1a'); if (!bob) return; seg(ex, ey, ez, bob[0], bob[1], bob[2], 0.018, '#e8e8e8'); put(bob[0], bob[1], bob[2], 0.2, 0.2, 0.2, st >= 5 ? '#ff8a3d' : '#e2483a');
  };
  if (FI.st >= 1 && FI.st <= 7 && out) { const d = fiCamDir(), py = CAR.boat ? P.y + 0.2 : P.y, st = FI.st; let bob = null, tx = P.x + d[0] * 5, tz = P.z + d[1] * 5;
    if (st >= 3) { tx = FI.bx; tz = FI.bz; let by = 0.02 + Math.sin(time * 3) * 0.03;
      if (st === 3) { const f = clamp(FI.ft / 0.6, 0, 1), sx = P.x + d[0] * 1.5, sz = P.z + d[1] * 1.5; bob = [sx + (FI.bx - sx) * f, py + 3.2 * (1 - f) + 4 * f * (1 - f), sz + (FI.bz - sz) * f]; }
      else { if (st === 5) by = -0.15 + Math.sin(time * 18) * 0.06; if (st === 6) by = -0.08 - 0.12 * FI.ten; bob = [FI.bx, by, FI.bz]; }
      if (st === 7) bob = null; }
    rod(P.x, py, P.z, tx, tz, bob, st, st === 6 ? 0.85 - 0.45 * clamp(FI.ten, 0, 1) : st === 2 ? 0.85 + 0.6 * FI.pw : null); }
  if (FI.st === 9 && FI.dig) { const g = groundAt(FI.dig.x, FI.dig.z, P.y + 2); put(FI.dig.x, g + 0.1, FI.dig.z, 1.2 * Math.min(1, FI.digT / 2), 0.25, 1.2 * Math.min(1, FI.digT / 2), '#6b4a2f', 0.4); }
  for (const q of FI.rem) { if (q.st <= 3) rod(q.px, q.py, q.pz, q.x, q.z, q.st >= 2 ? [q.x, q.st === 3 ? -0.15 : 0.02, q.z] : null, q.st === 3 ? 6 : 4, q.st === 3 ? 0.55 : null); else put(q.x, groundAt(q.x, q.z, q.py + 2) + 0.1, q.z, 1, 0.25, 1, '#6b4a2f', 0.4); }
  if (out) { const o = haulLoad(), pul = 1 + 0.12 * Math.sin(time * 4);
    if (cam.y < 4) { const g = o.sv.d === fiDay() ? o.sv.g : []; const near = fiSpots().filter(s => !g.includes(s.i) && Math.hypot(s.x - cam.x, s.z - cam.z) < 110).sort((a, b) => Math.hypot(a.x - cam.x, a.z - cam.z) - Math.hypot(b.x - cam.x, b.z - cam.z)).slice(0, 12);
      for (const s of near) put(s.x, s.y + 0.25, s.z, 0.9 * pul, 0.5 * pul, 0.6 * pul, ['#8a9098', '#c9a24a', '#d9b44a', '#ffd447'][s.b], s.i); }
    for (const q of fiStormNow()) if (!o.sc.includes(q.key) && Math.hypot(q.x - cam.x, q.z - cam.z) < 500) { const y = groundAt(q.x, q.z, 60) + 0.35; put(q.x, y, q.z, 1.1, 0.7, 0.8, '#b5782c', 0.5); put(q.x, y + 0.9 + 0.2 * Math.sin(time * 3), q.z, 0.25 * pul, 0.25 * pul, 0.25 * pul, '#ffb020', time); }
    const day = fiDay(); if (o.dh !== day) { const d = fiDailySpot(day); if (Math.hypot(d.x - cam.x, d.z - cam.z) < 45) { const y = groundAt(d.x, d.z, 200) + 0.5 + 0.12 * Math.sin(time * 2.5); put(d.x, y, d.z, 0.5 * pul, 0.06, 0.36 * pul, '#f0e0b0', time * 0.8); } }
    for (const m of fiMaps()) if (Math.hypot(m.x - cam.x, m.z - cam.z) < 150) { const y = groundAt(m.x, m.z, 200) + 0.06; put(m.x, y, m.z, 2.2, 0.08, 0.3, '#d0342c', Math.PI / 4); put(m.x, y, m.z, 2.2, 0.08, 0.3, '#d0342c', -Math.PI / 4); } }
  B.count = n; B.visible = n > 0; if (n) { B.instanceMatrix.needsUpdate = true; if (B.instanceColor) B.instanceColor.needsUpdate = true; }
}
/* ── multiplayer: fh = [state, x, z] while fishing or digging; other players' rods, lines and dig dust ── */
function fiOut() {
  const st = FI.st; if (st >= 1 && st <= 7) { if (st <= 2) { const d = fiCamDir(); return [1, Math.round(P.x + d[0] * 5), Math.round(P.z + d[1] * 5)]; } return [st === 6 ? 3 : 2, Math.round(FI.bx), Math.round(FI.bz)]; }
  if (st === 9 && FI.dig) return [4, Math.round(FI.dig.x), Math.round(FI.dig.z)]; return null;
}
function fiOk(v) { return Array.isArray(v) && v.length === 3 && v.every(Number.isInteger) && v[0] >= 1 && v[0] <= 4 && Math.abs(v[1]) <= 40000 && Math.abs(v[2]) <= 40000 ? v : null; }
{ const _ns = netSend; let rr = null, px = null; netSend = function () { const r = NET.room; if (!r) return _ns(); try { if (rr !== r) { rr = r; px = Object.create(r, { presence: { value: o => { try { const v = fiOut(); if (v) o.fh = v; } catch (e) { /* presence must go */ } return r.presence(o); } } }); } NET.room = px; } catch (e) { return _ns(); } try { return _ns(); } finally { if (NET.room === px) NET.room = r; } }; }   /* V125: presence carries fh (proxy built once per room, like jb, ms, vt and rc) */
function fiRemote(dt) {
  const out = []; FI.remPuff -= dt; const puff = FI.remPuff <= 0; if (puff) FI.remPuff = 0.3;
  for (const r of NET.rem.values()) { if (!r.init || !r.pres || !r.mesh || !r.mesh.visible) continue; const q = fiOk(r.pres.fh); if (!q || !r.pred) continue;
    const px = r.pred.x, py = r.pred.y, pz = r.pred.z; if (Math.hypot(q[1] - px, q[2] - pz) > 60 || Math.hypot(px - camera.position.x, pz - camera.position.z) > 400) continue;
    out.push({ st: q[0], x: q[1], z: q[2], px, py: r.car && r.car.boat ? py + 0.2 : py, pz });
    if (q[0] === 4 && puff) puffAt(q[1], groundAt(q[1], q[2], py + 2) + 0.2, q[2], 0x6b4a2f); }
  FI.rem = out.slice(0, 8);
}
/* ── the map: stalls, the daily search circle, dig spots, storm crates ── */
function fiMap(g, k, labels) {
  const sq = (x, z, a, col) => { g.fillStyle = col; g.fillRect(mpx(x) - a / k, mpy(z) - a / k, 2 * a / k, 2 * a / k); g.lineWidth = 1.5 / k; g.strokeStyle = '#0e161e'; g.strokeRect(mpx(x) - a / k, mpy(z) - a / k, 2 * a / k, 2 * a / k); };
  for (const s of FI.stalls) { sq(s.x, s.z, 4, s.k === 'fish' ? '#35c9ff' : s.k === 'scrap' ? '#c9a24a' : '#2a9d55'); if (labels) { g.font = (12 / k) + 'px sans-serif'; g.fillStyle = '#f6f2e4'; g.fillText(s.n, mpx(s.x) + 7 / k, mpy(s.z) + (s.k === 'tackle' ? 14 : 4) / k); } }
  const o = haulLoad(), day = fiDay();
  if (o.dh !== day) { const d = fiDailySpot(day); g.beginPath(); g.arc(mpx(d.cx), mpy(d.cz), Math.max(d.R / MS, 6 / k), 0, TAU); g.setLineDash([4 / k, 3 / k]); g.lineWidth = 2 / k; g.strokeStyle = '#ffd23a'; g.stroke(); g.setLineDash([]);
    if (labels) { g.font = (12 / k) + 'px sans-serif'; g.fillStyle = '#ffd23a'; g.fillText('Map fragment (today)', mpx(d.cx) + d.R / MS + 4 / k, mpy(d.cz)); } }
  for (const m of fiMaps()) { const x = mpx(m.x), y = mpy(m.z), a = 6 / k; g.lineWidth = 3 / k; g.strokeStyle = '#d0342c'; g.beginPath(); g.moveTo(x - a, y - a); g.lineTo(x + a, y + a); g.moveTo(x + a, y - a); g.lineTo(x - a, y + a); g.stroke(); if (labels) { g.font = (12 / k) + 'px sans-serif'; g.fillStyle = '#ff8a7a'; g.fillText(m.n, x + 8 / k, y + 4 / k); } }
  for (const q of fiStormNow()) if (!o.sc.includes(q.key)) { g.beginPath(); g.arc(mpx(q.x), mpy(q.z), 5 / k, 0, TAU); g.fillStyle = '#ffb020'; g.fill(); g.lineWidth = 1.5 / k; g.strokeStyle = '#0e161e'; g.stroke(); }
}
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (FI.ready && (MAPW || fiOut3())) fiMap(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
/* ── the Haul panel (menu, I, or a stall): the bag, the fish market, the scrap buyer, Bait & Tackle ── */
function fiPanel(on, mode) {
  FI.pan = !!on; $('fiPan').hidden = !on; if (!on) { FI.sig = ''; return; } fiStop(); if (FI.st === 9) { FI.st = 0; FI.dig = null; }
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false;
  FI.mode = ['bag', 'fish', 'scrap', 'tackle'].includes(mode) ? mode : 'bag'; FI.fi = 0; FI.sig = ''; fiPanDraw();
}
function fiBtn(txt, fn, cls, dis) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fiB' + (cls ? ' ' + cls : ''); b.textContent = txt; if (dis) b.disabled = true; b.addEventListener('click', ev => { ev.stopPropagation(); fn(); FI.sig = ''; fiPanDraw(); }); return b; }
function fiSellAll(k, mult, where) { let t = 0, c = 0; for (const it of haulList(k)) { const a = haulSellAt(it.id, mult, where); if (a > 0) { t += a; c++; } } if (c) { toast('Sold ' + c + (c === 1 ? ' item' : ' items') + ' for ' + $$(t)); personSound(P.x, P.z, 0.3, 2600); } return t; }
function fiBuy(kind, i) {
  const o = haulLoad(), L = kind === 'rod' ? FIRODS : FITANKS, cur = kind === 'rod' ? o.rod : o.tank, it = L[i]; if (!it || i <= cur) return false;
  if (MONEY.v < it.p) { toast('Not enough cash for the ' + it.n + ' (' + $$(it.p) + ')'); return false; }
  if (kind === 'rod') o.rod = i; else o.tank = i; haulSave(); addCash(-it.p); personSound(P.x, P.z, 0.3, 2600); toast('Bought the ' + it.n); if (kind === 'tank') fiAir(); return true;
}
function fiPanDraw() {
  if (!FI.pan) return; const o = haulLoad(), mode = FI.mode, sig = JSON.stringify([mode, o.items.map(q => q.id), o.frags, o.rod, o.tank, MONEY.v]); if (sig === FI.sig) return; FI.sig = sig;
  const box = $('fiBody'); box.textContent = ''; const add = (tag, cls, txt) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt !== undefined) el.textContent = txt; box.appendChild(el); return el; };
  $('fiTt').textContent = mode === 'fish' ? 'Fish market' : mode === 'scrap' ? 'Scrap buyer' : mode === 'tackle' ? 'Bait & Tackle' : 'Haul · ' + haulSlots() + '/' + FICAP;
  if (mode === 'tackle') {
    add('div', 'fiI', 'Better rods: rarer fish, a wider green window, quicker bites, longer casts. Air tanks: more air and deeper dives (below the tank\'s depth, air goes twice as fast).');
    add('div', 'fiH', 'Rods · yours: ' + FIRODS[o.rod].n); const g1 = add('div', 'fiG');
    FIRODS.forEach((r, i) => { if (!i) return; g1.appendChild(fiBtn(r.n + (i <= o.rod ? ' · owned' : ' · ' + $$(r.p)), () => fiBuy('rod', i), i <= o.rod ? 'sec' : '', i <= o.rod || MONEY.v < r.p)); });
    add('div', 'fiH', 'Air · yours: ' + FITANKS[o.tank].n + ' (' + FITANKS[o.tank].air + ' s, ' + FITANKS[o.tank].dep + ' m)'); const g2 = add('div', 'fiG');
    FITANKS.forEach((r, i) => { if (!i) return; g2.appendChild(fiBtn(r.n + ' ' + r.air + ' s/' + r.dep + ' m' + (i <= o.tank ? ' · owned' : ' · ' + $$(r.p)), () => fiBuy('tank', i), i <= o.tank ? 'sec' : '', i <= o.tank || MONEY.v < r.p)); });
    fiFocus(0); return; }
  const sellK = mode === 'fish' ? 'fish' : mode === 'scrap' ? 'salvage' : null, where = mode === 'fish' ? 'fishmarket' : 'scrapyard';
  const list = sellK ? o.items.filter(q => q.k === sellK) : o.items.slice();
  if (sellK) { const tot = list.reduce((a, q) => a + haulValue(q), 0); add('div', 'fiI', list.length ? list.length + (sellK === 'fish' ? ' fish' : ' salvage') + ' · worth ' + $$(tot) : (sellK === 'fish' ? 'No fish to sell. Fish off the piers, the beaches or a boat.' : 'No salvage to sell. Dive around the wrecks, or comb the beaches after a storm.'));
    if (list.length) { const r = add('div', 'fiRow'); r.appendChild(fiBtn('Sell all · ' + $$(tot), () => fiSellAll(sellK, 1, where))); } }
  else add('div', 'fiI', o.items.length ? 'Fish sell at the North Harbour fish market, salvage at the South Harbour scrap buyer.' : 'Empty. Fish, dive for salvage, or hunt for map fragments.');
  const ul = add('ul', 'fiL');
  for (const it of list) { const li = document.createElement('li'), a = document.createElement('i'), nm = document.createElement('span'), v = document.createElement('b'); a.style.background = FIRCOL[it.r]; nm.textContent = it.n;
    if (it.k === 'map') { const d = Math.hypot(it.x - P.x, it.z - P.z); v.textContent = 'dig · ' + (d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'); } else v.textContent = $$(haulValue(it));
    li.append(a, nm, v); if (sellK) { const id = it.id; li.appendChild(fiBtn('Sell', () => { const p = haulSellAt(id, 1, where); if (p) { toast('Sold for ' + $$(p)); personSound(P.x, P.z, 0.3, 2600); } }, 'sm')); } ul.appendChild(li); }
  add('div', 'fiI fiFt', 'Map fragments ' + o.frags + '/4 · ' + FIRODS[o.rod].n + ' · ' + FITANKS[o.tank].n + (o.dh === fiDay() ? ' · today\'s fragment found' : ' · today\'s fragment: the gold circle on the map'));
  fiFocus(0);
}
function fiFoc() { return [...$('fiPan').querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null); }
function fiFocus(d) { const L = fiFoc(); if (!L.length) return; FI.fi = ((FI.fi + d) % L.length + L.length) % L.length; L.forEach((b, i) => b.classList.toggle('foc', i === FI.fi)); try { L[FI.fi].scrollIntoView({ block: 'nearest' }); } catch (e) { /* optional */ } }
function fiClick() { const L = fiFoc(), b = L[FI.fi]; if (b) b.click(); }
/* ── the Jobs panel: fishing and diving count now (their lines are drawn here) ── */
function fiJobRows() {
  const L = $('jbL'); if (!L) return; const o = haulLoad();
  for (const [j, name, what] of [['fishing', 'Fishing', 'piers, beaches and the boat · ' + FIRODS[o.rod].n], ['diving', 'Salvage diving', 'around the wrecks · ' + FITANKS[o.tank].n + ' (' + FITANKS[o.tank].dep + ' m)']]) {
    const i = JBJOBS.findIndex(q => q[0] === j), li = L.children[i]; if (!li) continue; const xp = jbLoad().rep[j] || 0, r = jbRank(xp), nx = r < 10 ? JBREPT[r] : null;
    li.className = ''; li.textContent = ''; const h = document.createElement('div'); h.className = 'jbN'; h.textContent = name + ' · rank ' + r + ' · ×' + jbMult(r).toFixed(2); li.appendChild(h);
    const bar = document.createElement('u'), fill = document.createElement('s'); fill.style.width = (nx ? Math.round(100 * (xp - JBREPT[r - 1]) / (nx - JBREPT[r - 1])) : 100) + '%'; bar.appendChild(fill); li.appendChild(bar);
    const s = document.createElement('div'); s.className = 'jbS'; s.textContent = (nx ? xp + ' / ' + nx + ' rep to rank ' + (r + 1) : xp + ' rep · top rank') + ' · ' + what; li.appendChild(s); }
}
{ const _jp = jbPanel; jbPanel = function (on) { const v = _jp(on); try { if (on) fiJobRows(); } catch (e) { /* the jobs panel must open */ } return v; }; }
/* ── wrappers: air and depth, the horn, the pad, the per-frame step ── */
{ const _os = ocSwim; ocSwim = function (dt) { try { if (FI.ready) fiAir(); } catch (e) { /* optional */ } const r = _os(dt); try { if (FI.ready && OC.under && OC.air > 0 && -P.y > FITANKS[haulLoad().tank].dep && !OC.wrecks.some(w => Math.hypot(P.x - w.cw.x, P.z - w.cw.z) < 10)) OC.air = Math.max(0, OC.air - (FIDEEP - 1) * dt); } catch (e) { /* the swim must go on */ } return r; }; }
{ const _mh = msHorn; msHorn = function () { if (FI.act || FI.st || FI.pan || performance.now() - FI.padT < 400) return; return _mh(); }; }   /* D-pad up at a fishing prompt (or while fishing) is not the horn */
{ const _ri = readInput; readInput = function (dt) {
  if (!FI.ready || !started) return _ri(dt);
  const gp = gpPick(); if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !FI.gpPrev[i], sup = [];
    if (FI.pan) { if (ed(12) || ed(14)) fiFocus(-1); if (ed(13) || ed(15)) fiFocus(1); if (ed(0)) fiClick(); if (ed(1)) fiPanel(false); FI.gpPrev = gp.buttons.map((q, i) => B(i)); GP.pad = gp; gpPrev = gp.buttons.map((q, i) => B(i)); }
    else if ((FI.st >= 1 && FI.st <= 7) || FI.st === 9) { FI.pHold = B(0); if (ed(1)) { if (FI.st === 9) { FI.st = 0; FI.dig = null; } else fiStop('You put the rod away'); } sup.push(0, 1, 12); }
    else { FI.pHold = false; if (FI.act && ed(12) && !fiBusy()) { fiDo(false); sup.push(12); FI.padT = performance.now(); } }
    FI.gpPrev = gp.buttons.map((q, i) => B(i)); for (const i of sup) if (B(i)) gpPrev[i] = true;
  } else FI.pHold = false;
  if (FI.pan) { inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; return; }   /* the Haul panel: no driving behind it */
  _ri(dt);
  if ((FI.st >= 1 && FI.st <= 7) || FI.st === 9) { inp.jump = 0; inp.hb = 0; inp.boost = 0; }
}; }
function fiFrame(dt) {
  FI.age += dt; if (!started) { $('fiP').hidden = true; $('fiHud').hidden = true; $('fiCtl').hidden = true; return; }
  FI.ready = true; if (!FI.boot) { FI.boot = true; fiStallsInit(); haulLoad(); }
  fiAir();
  if (FI.st >= 1 && FI.st <= 7) fiFishStep(dt); else if (FI.st === 9) fiDigStep(dt);
  fiSalvage(dt); fiStorm(dt); fiDailyStep();
  fiPrompt(); fiHud(); fiRemote(dt); fiDraw();
  if (FI.pan && (FI.uiT -= dt) <= 0) { FI.uiT = 0.3; fiPanDraw(); }
}
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { fiFrame(dt); } catch (e) { FI.errs++; if (FI.errs < 4) console.error('fish', e); } }; }
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'fiCss';
  css.textContent = '#fiP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#0e161e;background:#35c9ff;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}#fiP[hidden]{display:none}html.menuOn #fiP,html.menuOn #fiCtl{display:none!important}'
    + '#fiHud{position:fixed;left:50%;top:calc(var(--uiHudB,96px) + 8px);transform:translateX(-50%);width:min(340px,calc(100vw - 32px));box-sizing:border-box;background:rgba(14,22,30,.86);border:1px solid #35c9ff;border-radius:8px;padding:6px 10px;display:flex;flex-direction:column;gap:4px;pointer-events:none;z-index:9;color:#e9e6dc;text-align:center}#fiHud[hidden]{display:none}'
    + '#fiT{font:700 15px var(--display);letter-spacing:.07em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#fiS{font-size:12px;opacity:.85;line-height:1.3}'
    + '#fiBar{position:relative;height:12px;background:#2b3440;border-radius:6px;overflow:hidden}#fiBar[hidden],#fiPr[hidden],#fiWin[hidden]{display:none}#fiWin{position:absolute;top:0;bottom:0;background:rgba(92,255,138,.45);border-left:2px solid #5cff8a;border-right:2px solid #5cff8a;box-sizing:border-box}#fiFill{position:absolute;left:0;top:3px;bottom:3px;border-radius:3px;background:#f2f2ee}'
    + '#fiPr{height:5px;background:#2b3440;border-radius:3px;overflow:hidden}#fiPr s{display:block;height:100%;background:#ffd23a}'
    + '#fiCtl{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);display:flex;gap:10px;z-index:8;pointer-events:auto}#fiCtl[hidden]{display:none}#fiCtl button{font:700 16px var(--display);letter-spacing:.08em;text-transform:uppercase;border:0;border-radius:8px;min-height:52px;min-width:64px;padding:8px 14px;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}#fiBtn{background:#35c9ff;color:#0e161e;min-width:132px!important}#fiBtn.on{background:#ffd23a}#fiBtn:disabled{opacity:.5}#fiX{background:#3a4450;color:#e9e6dc}'
    + '#ocHud #fiDep{width:auto}#ocHud #fiDep.low{color:#ff6b5b}#fiDep[hidden]{display:none!important}'
    + '#fiPan{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(420px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.95);border:1px solid #35c9ff;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif);scroll-padding-bottom:64px}#fiPan[hidden]{display:none}'
    + '#fiPan>.fiRow:last-child{position:sticky;bottom:-12px;margin:0 -12px -12px;padding:6px 0 8px;background:rgb(14,22,30);border-radius:0 0 10px 10px}#fiBody{display:flex;flex-direction:column;gap:7px}'
    + '.fiT{font:700 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#35c9ff;text-align:center}.fiH{font:700 14px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#ffd23a;margin-top:2px}.fiI{font-size:12.5px;opacity:.85;line-height:1.35;text-align:center}'
    + '.fiL{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}.fiL li{display:flex;align-items:center;gap:8px;background:rgba(255,255,255,.05);border-radius:6px;padding:3px 6px 3px 8px;min-height:34px}.fiL li i{width:9px;height:9px;border-radius:50%;flex:none}.fiL li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px}.fiL li b{font:600 13px var(--display);letter-spacing:.04em;white-space:nowrap}'
    + '.fiRow{display:flex;gap:10px;justify-content:center;align-items:center}.fiG{display:grid;grid-template-columns:1fr 1fr;gap:6px}'
    + '.fiB{font:700 14px var(--display);letter-spacing:.06em;text-transform:uppercase;background:#35c9ff;color:#0e161e;border:0;border-radius:8px;padding:7px 12px;min-height:44px;min-width:96px;cursor:pointer}.fiG .fiB{min-width:0;font-size:12.5px;padding:6px 8px}.fiB.sec{background:#3a4450;color:#e9e6dc}.fiB.sm{min-width:64px;min-height:36px;padding:4px 10px;font-size:13px}.fiB:disabled{opacity:.45;cursor:default}.fiB.foc{outline:3px solid #fff;outline-offset:1px}'
    + '@media (max-height:520px){#fiPan{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);padding:8px;gap:5px}#fiBody{gap:5px}.fiI{font-size:11.5px}#fiPan>.fiRow:last-child{bottom:-8px;margin:0 -8px -8px;padding:4px 0 6px}.fiG{grid-template-columns:1fr 1fr 1fr}#fiHud{padding:4px 8px;gap:3px}#fiT{font-size:13px}#fiS{font-size:11px}#fiCtl button{min-height:46px}}'
    + '@media (max-height:360px){#fiPan .fiFt{display:none}.fiL li{min-height:30px}}@media (max-width:700px) and (orientation:landscape){.is-touch #fiHud{width:min(300px,calc(100vw - 32px))}}'
    + '@media (orientation:portrait){.is-touch #fiP{bottom:auto;top:30%;font-size:15px}.is-touch #fiCtl{bottom:auto;top:calc(var(--uiHudB,190px) + 84px)}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<button id="fiP" type="button" data-touch-ctl hidden>Fish</button>');
  add('<div id="fiHud" hidden><b id="fiT"></b><div id="fiBar" hidden><i id="fiWin"></i><s id="fiFill"></s></div><div id="fiPr" hidden><s></s></div><small id="fiS"></small></div>');
  add('<div id="fiCtl" data-touch-ctl hidden><button id="fiBtn" type="button">Cast</button><button id="fiX" type="button">Stop</button></div>');
  add('<div id="fiPan" data-dock role="dialog" aria-label="Haul" hidden><div class="fiT" id="fiTt">Haul</div><div id="fiBody"></div><div class="fiRow"><button id="fiPx" class="fiB sec" type="button">Close</button></div></div>');
  const hud = $('ocHud'); if (hud) { const sp = document.createElement('span'); sp.id = 'fiDep'; sp.hidden = true; hud.appendChild(sp); }
  $('fiP').addEventListener('click', ev => { ev.stopPropagation(); fiDo(false); ev.currentTarget.blur(); });
  $('fiPx').addEventListener('click', ev => { ev.stopPropagation(); fiPanel(false); });
  $('fiX').addEventListener('click', ev => { ev.stopPropagation(); if (FI.st === 9) { FI.st = 0; FI.dig = null; } else fiStop('You put the rod away'); });
  { const b = $('fiBtn'), up = () => { FI.tHold = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (err) { /* capture unavailable */ } FI.tHold = true; b.classList.add('on'); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, up); b.addEventListener('contextmenu', e => e.preventDefault()); }
  for (const id of ['fiPan', 'fiCtl']) for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $(id).addEventListener(ev, e => e.stopPropagation(), { passive: true });
  const b = document.createElement('button'); b.id = 'bHaul'; b.type = 'button'; b.textContent = 'Haul'; $('tMenu').appendChild(b); b.addEventListener('click', ev => { if (FI.pan) fiPanel(false); else if (started) fiPanel(true, 'bag'); ev.currentTarget.blur(); });
}
addEventListener('keydown', e => {                          /* capture: F at a fishing/stall/dig prompt (jobs and races go first: no prompt here while theirs shows); while fishing, F and Space hold, Esc stops; I opens the Haul */
  if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
  if (FI.pan) { const take = ['Escape', 'KeyF', 'KeyI', 'Backspace', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter', 'NumpadEnter', 'Space'];
    if (!take.includes(c)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (c === 'Escape' || c === 'KeyF' || c === 'KeyI' || c === 'Backspace') fiPanel(false); else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(c)) fiFocus(-1); else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(c)) fiFocus(1); else fiClick(); return; }
  if (!started) return;
  if ((FI.st >= 1 && FI.st <= 7) || FI.st === 9) {
    if (c === 'KeyF' || c === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) FI.kHold = true; return; }
    if (c === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (FI.st === 9) { FI.st = 0; FI.dig = null; toast('You stopped digging'); } else fiStop('You put the rod away'); return; }
    return; }
  if (c === 'KeyF' && !e.repeat && !e.defaultPrevented && FI.act && !fiBusy() && !fiYield()) { e.preventDefault(); e.stopImmediatePropagation(); fiDo(true); return; }
  if (c === 'KeyI' && !e.repeat && !fiBusy()) { e.preventDefault(); fiPanel(true, 'bag'); }
}, true);
addEventListener('keyup', e => { if (e.code === 'KeyF' || e.code === 'Space') FI.kHold = false; }, true);
addEventListener('blur', () => { FI.kHold = false; FI.tHold = false; });
window.__fish = { FI, FISH, SALV, SALVW, FIRODS, FITANKS, FIRW, FIFRAG, haulLoad, haulSave, fiWeights, fiRoll, fiPick, fiSalvRoll, fiBand, fiLand, fiFrag, fiDailySpot, fiDay, fiSpots, fiBeaches, fiStormNow,
  fiCan, fiStart, fiStop, fiCast, fiReelInit, fiDo, fiPanel, fiPanDraw, fiBuy, fiSellAll, fiDigStart, fiDigPay, fiMaps, fiOut, fiOk, fiBusy, fiYield, fiAir, fiJobRows, fiFocus, fiClick, fiHash, fiRng,
  msHorn: () => msHorn(), jbPanel: v => jbPanel(v) };
