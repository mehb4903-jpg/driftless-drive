/* ── V127 businesses: stands, the car wash and parking lots (agent ag_biz, FUTURE phase 4a) ──
   A shared business core, window.__biz, that later blocks register into (food truck, mall units, billboards):
     bizRegister({ id, name, kind, price, upkeepPerHr, ratePerHr(ms) => $/hr at level 0, pos: {x, z[, yaw]} or () => {x, z[, yaw]}, ... }).
   Income is worked out, not stepped: for each business the device keeps lc (last collect, Date.now() ms), seg (start of the current level) and bank (income
   banked at an older level when it was upgraded). Pending = bank + bn + max(0, integral of (rate x level mult - upkeep) over [max(lc, seg), min(now, lc + 10 h)]),
   in 1-minute cells on the absolute clock, so it is the same in every tab and after a reload, and it builds up while the game is closed. 10 h after the last
   collect it stops. Upkeep comes off the income (a money sink). bn = live-only extras (crash repairs at the car wash, crowds while a race is live), capped.
   Saves:
     'dd-biz'  = { v, ts, o: { id: { lv, ad, at, bid } } }   STATE (what you own, upgrades, add-ons), newer wins by ts; ids not registered (yet) are kept.
     'dd-bizc' = { v, b: { id: { lc, seg, bank, bn } }, paid [last 120 collect / sale ids], n }   MONEY-LIKE, device-local.
   Every buy, upgrade, sale and collect re-reads both keys from storage (no memory copy that a second tab could make stale), writes the save first, then
   calls addCash once. A collect pays id + ':' + lc once (the id is saved with the new lc before the money moves); a sale pays 's:' + id + ':' + at once.
   Collect in person (prompt, F / D-pad up / tap). The panel (O, the Business menu button) lists every business: pending $, cap, upgrade, add-on, sell (50%).
   Presence: none. Draw calls: one merged mesh per site group (shared propMat, no shadows), hidden far away: +1 in view, +0 elsewhere. Tests: window.__biz. */
const BZK = 'dd-biz', BZLK = 'dd-bizc', BZCAP = 10 * 3600000, BZCELL = 60000, BZPAID = 120, BZBNCAP = 8000, BZBNHR = 2500, BZSELL = 0.5;   /* extras: at most $2,500 per hour since the last collect, $8k in all */
const BZLV = [1, 1.35, 1.75, 2.2, 2.75], BZUPC = [0.5, 0.8, 1.2, 1.8], BZUPK = [1, 1.15, 1.3, 1.5, 1.7];
const BZ = { defs: new Map(), order: [], pan: false, fi: 0, sig: '', act: null, ready: false, boot: false, grp: new Map(), gpPrev: [], uiT: 0, errs: 0, hitT: 0, liveT: 0, liveAcc: {}, flushT: 0, built: 0, done: null,
  sellAsk: '', sellT: 0, mem: {}, padT: -1e9, mapT: 0, focId: '', site: '' };
const bzNow = () => Date.now();
/* ── storage: always read fresh (another tab may have written); memory is the fallback when storage is unavailable ── */
function bzRd(k) { try { const s = localStorage.getItem(k); if (s != null) return JSON.parse(s); } catch (e) { /* storage unavailable or junk */ } return BZ.mem[k] ? JSON.parse(BZ.mem[k]) : null; }
function bzWr(k, o) { const s = JSON.stringify(o); BZ.mem[k] = s; try { localStorage.setItem(k, s); } catch (e) { /* memory still has it */ } BZ.sig = ''; BZC.t = -1e9; }
const bzI = (v, a, b, d) => Number.isFinite(v) ? clamp(Math.round(v), a, b) : d;
function bzState() {                                        /* STATE: ownership and upgrades (unknown ids kept for blocks that register later) */
  let o = bzRd(BZK); if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const out = { v: 1, ts: bzI(o.ts, 0, 9e15, 0), o: {} };
  if (o.o && typeof o.o === 'object') for (const id of Object.keys(o.o).slice(0, 64)) { const q = o.o[id]; if (!/^[a-z][a-z0-9_-]{1,23}$/.test(id) || !q || typeof q !== 'object') continue;
    out.o[id] = { lv: bzI(q.lv, 0, BZLV.length - 1, 0), ad: q.ad ? 1 : 0, at: bzI(q.at, 0, 9e15, 0), bid: typeof q.bid === 'string' ? q.bid.slice(0, 24) : '' }; }
  return out;
}
function bzLocal() {                                        /* MONEY-LIKE: collect clocks, banked income, paid ids */
  let o = bzRd(BZLK); if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const out = { v: 1, b: {}, paid: Array.isArray(o.paid) ? o.paid.filter(x => typeof x === 'string' && x.length <= 64).slice(-BZPAID) : [], n: bzI(o.n, 0, 1e9, 0) };
  if (o.b && typeof o.b === 'object') for (const id of Object.keys(o.b).slice(0, 64)) { const q = o.b[id]; if (!/^[a-z][a-z0-9_-]{1,23}$/.test(id) || !q || typeof q !== 'object' || !Number.isFinite(q.lc)) continue;
    out.b[id] = { lc: q.lc, seg: Number.isFinite(q.seg) ? q.seg : q.lc, bank: bzI(q.bank, 0, 1e7, 0), bn: bzI(q.bn, 0, BZBNCAP, 0) }; }
  return out;
}
const BZC = { t: -1e9, S: null, L: null, pend: new Map() };   /* display-only cache (1 s); every mutation reads fresh */
function bzView() { const t = performance.now(); if (t - BZC.t > 1000 || !BZC.S) { BZC.t = t; BZC.S = bzState(); BZC.L = bzLocal(); BZC.pend.clear(); } return BZC; }
function bzPendV(id) { const V = bzView(); if (!V.pend.has(id)) V.pend.set(id, bzCalc(id, bzNow(), V.S, V.L).pend); return V.pend.get(id); }
function bzSaveS(o) { o.ts = Math.max(bzNow(), (o.ts || 0) + 1); bzWr(BZK, o); }
function bzSaveL(o) { o.paid = o.paid.slice(-BZPAID); bzWr(BZLK, o); }
/* ── the register ── */
function bizRegister(d) {
  if (!d || typeof d.id !== 'string' || !/^[a-z][a-z0-9_-]{1,23}$/.test(d.id) || typeof d.ratePerHr !== 'function') throw new Error('bizRegister: bad def');
  const def = Object.assign({ name: d.id, kind: 'other', where: '', price: 10000, upkeepPerHr: 0, rad: 4.5, radCar: 9, col: '#ffd23a', grp: d.id, upg: null, addon: null, info: null, build: null }, d);
  def.price = clamp(Math.round(+def.price || 0), 100, 5e6); def.upkeepPerHr = clamp(+def.upkeepPerHr || 0, 0, 1e5);
  if (!BZ.defs.has(def.id)) BZ.order.push(def.id); BZ.defs.set(def.id, def); BZ.sig = ''; return def;
}
function bzPos(def) { let p = null; try { p = typeof def.pos === 'function' ? def.pos() : def.pos; } catch (e) { p = null; } return p && Number.isFinite(p.x) && Number.isFinite(p.z) ? p : null; }
function bzRate0(def, ms) { let r = 0; try { r = +def.ratePerHr(ms); } catch (e) { r = 0; } return Number.isFinite(r) ? clamp(r, 0, 1e5) : 0; }   /* a registrant's rate, clamped */
function bzNetHr(def, lv, ms) { return bzRate0(def, ms) * BZLV[lv] - def.upkeepPerHr * BZUPK[lv]; }
/* ── pending income: a pure function of the saved times ── */
function bzSeg(def, lv, a, b) {                             /* net $ over [a, b] at level lv, in cells on the absolute clock (the same value whatever a is) */
  if (!(b > a)) return 0; let t = a, s = 0, n = 0;
  while (t < b && n < 2000) { const c0 = Math.floor(t / BZCELL) * BZCELL, t2 = Math.min(b, c0 + BZCELL); s += bzNetHr(def, lv, c0 + BZCELL / 2) * (t2 - t) / 3600000; t = t2; n++; }
  return s;
}
function bzCalc(id, now, S, L) {                            /* { owned, pend, gross part, cap 0..1, capAt, rec } */
  S = S || bzState(); L = L || bzLocal(); now = now == null ? bzNow() : now; const def = BZ.defs.get(id), o = S.o[id];
  if (!def || !o) return { owned: !!o, pend: 0, cap: 0, capAt: 0, rec: null };
  const rec = L.b[id] || { lc: now, seg: now, bank: 0, bn: 0, fresh: 1 }, end = Math.min(now, rec.lc + BZCAP), a = Math.max(rec.lc, rec.seg);
  const run = Math.max(0, bzSeg(def, o.lv, a, end)), pend = Math.max(0, Math.floor(rec.bank + rec.bn + run));
  return { owned: true, pend, run, cap: clamp((now - rec.lc) / BZCAP, 0, 1), capAt: rec.lc + BZCAP, rec, lv: o.lv, ad: o.ad };
}
const bzPending = (id, now) => bzCalc(id, now).pend;
/* ── where you are, and what blocks it ── */
function bzBusy() {
  if (!started || msBusy() || HP.dead > 0 || RIDE) return true;
  try { if (_bzFb0()) return true; } catch (e) { return true; }
  if (FI.st > 0) return true;
  try { const U = window.__ufo; if (U && (U.NW.cam || U.NW.pan || U.NW.res || U.NM.pan)) return true; } catch (e) { /* optional */ }
  return false;
}
function bzHere(id) {
  const def = BZ.defs.get(id); if (!def || !fiOut3()) return false; const p = bzPos(def); if (!p) return false;
  const d = Math.hypot(P.x - p.x, P.z - p.z); if (CAR.foot) return d < def.rad && Math.abs(P.y - groundAt(p.x, p.z, P.y + 4)) < 4;
  return jbGround() && Math.hypot(P.vx, P.vz) < 4 && d < def.radCar;
}
function bzYield() {
  try { if (window.__jobs && window.__jobs.JB.act) return true; if (window.__race && window.__race.RC.act) return true; if (window.__ufo && window.__ufo.UF.act) return true; } catch (e) { /* optional */ }
  if (OC.near || SHOPNEAR) return true; if (FI.act && FI.act.k !== 'fish') return true;   /* the plain Fish prompt yields to us (fiYield), not the other way */
  for (const id of FIPROMPTS) { const el = $(id); if (el && !el.hidden && el.style.display !== 'none') return true; } return false;
}
/* ── money: buy, upgrade, add-on, sell, collect (fresh read, save, then addCash) ── */
const bzBid = () => Math.floor(bzNow()).toString(36) + Math.floor(Math.random() * 1e6).toString(36);
function bzBuy(id) {
  const def = BZ.defs.get(id); if (!def || !started) return 0; const S = bzState(); if (S.o[id]) return 0;
  if (MONEY.v < def.price) { toast('Not enough cash: ' + def.name + ' costs ' + $$(def.price)); return 0; }
  const now = bzNow(), L = bzLocal(); S.o[id] = { lv: 0, ad: 0, at: now, bid: bzBid() }; bzSaveS(S); L.b[id] = { lc: now, seg: now, bank: 0, bn: 0 }; bzSaveL(L);
  addCash(-def.price); toast('You bought the ' + def.name + (def.where ? ' · ' + def.where : '') + '! Income builds up: collect it there'); personSound(P.x, P.z, 0.35, 2400); return def.price;
}
function bzUpCost(def, lv) { return lv < BZUPC.length ? Math.round(def.price * BZUPC[lv] / 50) * 50 : 0; }
function bzUpgrade(id) {
  const def = BZ.defs.get(id); if (!def || !started) return 0; const S = bzState(), o = S.o[id]; if (!o || o.lv >= BZLV.length - 1) return 0; const cost = bzUpCost(def, o.lv);
  if (MONEY.v < cost) { toast('Not enough cash: the upgrade costs ' + $$(cost)); return 0; }
  const now = bzNow(), L = bzLocal(), rec = L.b[id] || { lc: now, seg: now, bank: 0, bn: 0 };   /* bank what built up at the old level, then the new level runs from now */
  rec.bank = clamp(Math.floor(rec.bank + Math.max(0, bzSeg(def, o.lv, Math.max(rec.lc, rec.seg), Math.min(now, rec.lc + BZCAP)))), 0, 1e7); rec.seg = Math.max(now, rec.lc); L.b[id] = rec; bzSaveL(L);
  o.lv++; bzSaveS(S); addCash(-cost); toast(def.name + ' upgraded to level ' + (o.lv + 1) + ' · income ×' + BZLV[o.lv]); return cost;
}
function bzAddon(id) {
  const def = BZ.defs.get(id); if (!def || !def.addon || !started) return 0; const S = bzState(), o = S.o[id]; if (!o || o.ad) return 0; const cost = def.addon.price;
  if (MONEY.v < cost) { toast('Not enough cash: ' + def.addon.n + ' costs ' + $$(cost)); return 0; }
  o.ad = 1; bzSaveS(S); addCash(-cost); toast(def.addon.n + ' added to the ' + def.name); return cost;
}
function bzWorth(def, o) { let t = def.price; for (let i = 0; i < o.lv; i++) t += bzUpCost(def, i); if (o.ad && def.addon) t += def.addon.price; return t; }
function bzSell(id) {
  const def = BZ.defs.get(id); if (!def || !started) return 0; if (bzHere(id) && !bzBusy()) bzCollect(id, true);   /* at the business: collect first */
  const S = bzState(), o = S.o[id]; if (!o) return 0; const L = bzLocal(), sid = 's:' + id + ':' + o.at; if (L.paid.includes(sid)) return 0;
  const pay = Math.floor(bzWorth(def, o) * BZSELL / 10) * 10; delete L.b[id]; L.paid.push(sid); L.n++; bzSaveL(L); delete S.o[id]; bzSaveS(S);
  addCash(pay); toast('Sold the ' + def.name + ' for ' + $$(pay)); return pay;
}
function bzCollect(id, quiet) {
  const def = BZ.defs.get(id); if (!def || !started || bzBusy() || !bzHere(id)) return 0; const now = bzNow(), S = bzState(); if (!S.o[id]) return 0;
  const L = bzLocal(), c = bzCalc(id, now, S, L), rec = c.rec, cid = id + ':' + rec.lc;
  if (rec.fresh) { L.b[id] = { lc: now, seg: now, bank: 0, bn: 0 }; bzSaveL(L); if (!quiet) toast('Nothing to collect yet'); return 0; }
  if (L.paid.includes(cid) || !(c.pend > 0)) { if (!quiet) toast('Nothing to collect yet'); return 0; }
  L.b[id] = { lc: now, seg: now, bank: 0, bn: 0 }; L.paid.push(cid); L.n++; bzSaveL(L); delete BZ.liveAcc[id];   /* the paid id and the new clock are saved before the money moves */
  addCash(c.pend); if (!quiet) toast('Collected ' + $$(c.pend) + ' from the ' + def.name); personSound(P.x, P.z, 0.35, 2600); return c.pend;
}
function bzBonus(id, amt) {                                 /* live-only extras into bn (fresh read, capped) */
  if (!(amt > 0)) return 0; const S = bzState(); if (!S.o[id]) return 0; const L = bzLocal(), now = bzNow(), rec = L.b[id] || { lc: now, seg: now, bank: 0, bn: 0 };
  if (now > rec.lc + BZCAP) return 0; const lim = Math.min(BZBNCAP, Math.floor(Math.max(0, now - rec.lc) / 3600000 * BZBNHR)), add = Math.min(lim - rec.bn, Math.round(amt));   /* a crash farm or two tabs cannot outrun the hourly bound */ if (add <= 0) return 0; rec.bn += add; L.b[id] = rec; bzSaveL(L); return add;
}
/* ── the world model: weather, time of day, crowds (pure functions of the clock) ── */
const bzOff = () => { try { return NET.now() - Date.now(); } catch (e) { return 0; } };
function bzWx(ms) { if (WXS.force) return WXS.force; try { return wxAt(ms + bzOff()); } catch (e) { return 'sun'; } }
function bzAfterRain(ms) { if (WXS.force) return false; try { const s = wxSpell(ms + bzOff()); return (s.k === 'sun' || s.k === 'heat' || s.k === 'fog') && (s.prev === 'rain' || s.prev === 'storm'); } catch (e) { return false; } }
const bzNight = ms => ((ms + bzOff()) / 1000 % 540 + 540) % 540 >= 400;   /* the game's 540 s day: the last 140 s are night */
const BZCROWD = { race: [[-840, 720], [-120, -480], [720, 480], [840, 480], [-1, 1300], [-174, 2900], [-1270, -580]], mall: [300, -180], club: [-86, 274] };   /* race start/finish lines, the mall and casino, the club */
function bzCrowdOf(x, z) { return { race: BZCROWD.race.some(q => Math.hypot(q[0] - x, q[1] - z) < 600), mall: Math.hypot(BZCROWD.mall[0] - x, BZCROWD.mall[1] - z) < 700, club: Math.hypot(BZCROWD.club[0] - x, BZCROWD.club[1] - z) < 450 }; }
function bzCrowd(def, ms) {                                 /* 1 + who is around: park strollers by day, beach-goers by day, race fans, mall shoppers by day, the casino and the club at night */
  const c = def.crowd || (def.crowd = (() => { const p = bzPos(def) || { x: 0, z: 0 }; return bzCrowdOf(p.x, p.z); })()), n = bzNight(ms); let m = 1;
  if (def.where && /park/i.test(def.where)) m += n ? -0.1 : 0.25; if (def.where && /beach/i.test(def.where)) m += n ? -0.35 : 0.35;
  if (c.race) m += 0.3; if (c.mall) m += n ? 0.5 : 0.3; if (c.club && n) m += 0.4; return m;
}
const BZWXM = { ice: { sun: 1, heat: 1.9, fog: 0.6, rain: 0.3, storm: 0.15 }, dog: { sun: 1, heat: 0.8, fog: 1.35, rain: 0.55, storm: 0.45 }, wash: { sun: 1, heat: 1.05, fog: 0.9, rain: 0.35, storm: 0.2 }, lot: { sun: 1, heat: 1, fog: 0.95, rain: 1.3, storm: 1.3 } };
function bzStandRate(kind, base) { return function (ms) { const w = bzWx(ms), n = bzNight(ms); return base * BZWXM[kind][w] * (kind === 'dog' ? (n ? 1.15 : 1) : (n ? 0.55 : 1)) * bzCrowd(this, ms); }; }
function bzWashRate(base) { return function (ms) { const w = bzWx(ms); return base * BZWXM.wash[w] * (bzAfterRain(ms) ? 2 : 1) * (bzNight(ms) ? 0.6 : 1); }; }
function bzLotRate(base, casino) { return function (ms) { const n = bzNight(ms); bzCrowd(this, ms); return base * BZWXM.lot[bzWx(ms)] * (n ? 0.65 * (casino ? 1.6 : 1) : 1) * (this.crowd.race ? 1.15 : 1); }; }   /* traffic by day; the casino keeps the mall lot busy at night; rain = taxi surge */
/* ── the businesses of this block ── */
const BZSITES = [
  { id: 'ice_park', name: 'Ice cream stand', kind: 'ice', where: 'Central Park', price: 6500, upkeepPerHr: 90, pos: { x: -44, z: -76, yaw: -Math.PI / 2 }, col: '#ff9ad5', grp: 'city', base: 520 },
  { id: 'dog_look', name: 'Hot dog stand', kind: 'dog', where: 'Lookout Park', price: 6000, upkeepPerHr: 90, pos: { x: 194, z: 314, yaw: Math.PI }, col: '#ff7a3d', grp: 'city', base: 480 },
  { id: 'ice_beach', name: 'Ice cream stand', kind: 'ice', where: 'South Beach', price: 8000, upkeepPerHr: 110, pos: { x: 0, z: 3021, yaw: 0 }, col: '#ff9ad5', grp: 'beachS', base: 560 },
  { id: 'dog_beach', name: 'Hot dog stand', kind: 'dog', where: 'North Beach', price: 7500, upkeepPerHr: 110, pos: { x: 222, z: -2539, yaw: Math.atan2(0.087, -0.996) }, col: '#ff7a3d', grp: 'beachN', base: 520 },
  { id: 'wash', name: 'Car wash', kind: 'wash', where: 'by the Halfway Diner', price: 24000, upkeepPerHr: 220, pos: { x: 95, z: -565, yaw: 0 }, col: '#35c9ff', grp: 'city', base: 1000, rad: 6, radCar: 9,
    addon: { id: 'repair', n: 'Repair bay', price: 12000, blurb: 'earns from every crash: yours $150, traffic $80 (× level)' } },
  { id: 'lot_mall', name: 'Parking lot', kind: 'lot', where: 'Mall & casino', price: 30000, upkeepPerHr: 180, pos: { x: 256, z: -136, yaw: Math.PI / 2 }, col: '#5c8bff', grp: 'city', base: 900, casino: 1, rad: 5, radCar: 10 },
  { id: 'lot_race', name: 'Parking lot', kind: 'lot', where: 'the Speedway', price: 26000, upkeepPerHr: 180, pos: { x: -1228, z: -560, yaw: -Math.PI / 2 }, col: '#5c8bff', grp: 'speed', base: 800, rad: 5, radCar: 10 }];
for (const s of BZSITES) { const d = Object.assign({}, s); d.ratePerHr = s.kind === 'ice' || s.kind === 'dog' ? bzStandRate(s.kind, s.base) : s.kind === 'wash' ? bzWashRate(s.base) : bzLotRate(s.base, s.casino); bizRegister(d); }
for (const s of BZSITES) { const d = BZ.defs.get(s.id); d.ratePerHr = d.ratePerHr.bind(d); }
/* ── live extras: the car wash repair bay (crashes), race crowds (a lobby or a race running) ── */
{ const _h = hit; hit = function (s) { try { if (started && !CAR.foot && s >= 5 && performance.now() - BZ.hitT > 1500) { BZ.hitT = performance.now(); bzCrash(150); } } catch (e) { /* the crash must happen */ } return _h(s); }; }
{ const _w = wreckNpc; wreckNpc = function (n) { const r = _w(n); try { if (started) bzCrash(80); } catch (e) { /* optional */ } return r; }; }
function bzCrash(v) { const S = bzState(); for (const id of BZ.order) { const def = BZ.defs.get(id), o = S.o[id]; if (def && o && def.addon && def.addon.id === 'repair' && o.ad) bzBonus(id, v * BZLV[o.lv]); } }
function bzRaceLive() {                                     /* start/finish points of races in a lobby or running now (from presence, so live only) */
  const R = window.__race; if (!R) return []; const out = [];
  try { const rr = R.rcRoutes(), ent = R.rcLoad().ent; R.RC.T.forEach((t, ro) => { if ((t.s && t.s.rid && (t.s.ph === 0 || t.s.ph === 1)) || (ent && ent.ro === ro)) { const W = rr[ro].W; out.push(W[0], W[W.length - 1]); } }); } catch (e) { /* optional */ }
  return out;
}
function bzLiveStep(dt) {
  if ((BZ.liveT -= dt) > 0) return; BZ.liveT = 1; const pts = bzRaceLive(); const S = bzView().S, now = bzNow();
  for (const id of BZ.order) { const def = BZ.defs.get(id), o = S.o[id]; if (!def || !o || !pts.length) continue; const p = bzPos(def); if (!p) continue;
    const near = pts.some(q => Math.hypot(q[0] - p.x, q[1] - p.z) < 600), k = near ? 0.6 : def.kind === 'lot' ? 0.3 : 0; if (!k) continue;
    BZ.liveAcc[id] = (BZ.liveAcc[id] || 0) + bzRate0(def, now) * BZLV[o.lv] * k / 3600; }
  if ((BZ.flushT -= 1) <= 0) { BZ.flushT = 10; for (const id of Object.keys(BZ.liveAcc)) { const a = Math.floor(BZ.liveAcc[id]); if (a >= 1) { bzBonus(id, a); BZ.liveAcc[id] -= a; } } }
}
/* ── meshes: one merged mesh per site group, shared propMat ── */
function bzBuildOne(b, def) {
  const p = bzPos(def); if (!p) return; const y = groundAt(p.x, p.z, terrainH(p.x, p.z, 5) + 40), yaw = p.yaw || 0, c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (f, r, y0, y1, hf, hr, col) => b.obox(p.x + s * f + c * r, y + y0, y + y1, p.z + c * f - s * r, s, c, hf, hr, col);   /* f: forward (the customer side), r: right */
  const K = def.kind, main = C(def.col), wh = C('#f2f2ee'), dk = C('#2b3038'), st = C('#9aa3ab'), yl = C('#ffd23a'), bl = C('#35c9ff');
  if (K === 'ice' || K === 'dog') {
    at(0, 0, 0.45, 1.45, 0.65, 1.2, main); at(0.05, 0, 1.45, 1.55, 0.72, 1.28, wh); at(-0.3, 0, 1.55, 2.25, 0.08, 1.15, wh); at(0.7, 0, 0.9, 1.0, 0.12, 1.1, st);
    for (const r of [-0.85, 0.85]) at(0, r, 0, 0.45, 0.3, 0.06, dk);
    at(-0.2, 0, 1.55, 3.3, 0.05, 0.05, st); prism(b, p.x - s * 0.2, p.z - c * 0.2, y + 3.0, y + 3.5, 2.1, 0.2, 10, K === 'ice' ? C('#ffd0ea') : C('#ffd23a'));
    prism(b, p.x - s * 0.2, p.z - c * 0.2, y + 2.95, y + 3.0, 2.1, 2.1, 10, main);
    if (K === 'ice') for (const [r, cc] of [[-0.6, '#ffd0ea'], [-0.2, '#fff6e0'], [0.2, '#9be7c4'], [0.6, '#c58b5e']]) at(-0.3, r, 2.25, 2.55, 0.12, 0.14, C(cc));
    else { at(-0.3, -0.5, 2.25, 2.45, 0.1, 0.45, C('#c8463a')); at(-0.3, 0.5, 2.25, 2.45, 0.1, 0.35, yl); }
    at(1.6, -1.4, 0, 0.5, 0.25, 0.25, st); at(1.6, 1.4, 0, 0.5, 0.25, 0.25, st); at(1.6, -1.4, 0.5, 0.56, 0.32, 0.32, main); at(1.6, 1.4, 0.5, 0.56, 0.32, 0.32, main);
  } else if (K === 'wash') {
    at(0, 0, -0.05, 0.06, 7.5, 3.4, C('#8e979f')); for (const f of [-5.5, 5.5]) for (const r of [-3.1, 3.1]) at(f, r, 0, 4.2, 0.18, 0.18, st);
    at(0, 0, 4.2, 4.6, 6.2, 3.5, wh); at(5.7, 0, 3.4, 4.2, 0.12, 3.5, bl); at(-5.7, 0, 3.4, 4.2, 0.12, 3.5, bl); for (const r of [-2.3, 2.3]) for (const f of [-1.5, 1.5]) at(f, r, 0.2, 3.0, 0.35, 0.35, C('#2f7fbf'));
    at(0, 0, 0.06, 0.08, 5, 1.2, C('#6fb8ff')); at(7.2, 3.9, 0, 3.6, 0.1, 0.1, st); at(7.2, 3.9, 2.6, 3.6, 0.08, 1.0, bl); at(7.25, 3.9, 2.8, 3.4, 0.06, 0.6, wh);
  } else {
    at(0, 0, 0, 2.4, 1.1, 1.1, C('#e9e6dc')); at(0, 0, 1.2, 2.0, 1.13, 0.9, C('#3f5a74')); at(0, 0, 2.4, 2.6, 1.3, 1.3, main); at(0, 1.6, 0, 1.0, 0.12, 0.12, dk);
    for (let k = 0; k < 6; k++) at(0, 1.9 + k * 0.6, 0.95, 1.1, 0.06, 0.3, k % 2 ? wh : C('#c8463a'));
    at(-1.6, -1.7, 0, 4.2, 0.08, 0.08, st); at(-1.6, -1.7, 3.0, 4.2, 0.06, 0.6, C('#2f5bd8')); at(-1.55, -1.7, 3.2, 4.0, 0.06, 0.12, wh); at(-1.55, -1.55, 3.85, 4.0, 0.06, 0.2, wh); at(-1.55, -1.55, 3.55, 3.65, 0.06, 0.2, wh); at(-1.55, -1.35, 3.6, 3.95, 0.06, 0.06, wh);
    if (def.id === 'lot_race') { const g = (f, r) => { const x = p.x + s * f + c * r, z = p.z + c * f - s * r; return [x, groundAt(x, z, terrainH(x, z, 5) + 40) + 0.06, z]; }, asph = C('#3c3e44');   /* the lot surface follows the slope */
      for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) { const f0 = -26 + i * 4, r0 = -16 + j * 4; b.quad(g(f0, r0), g(f0 + 4, r0), g(f0 + 4, r0 + 4), g(f0, r0 + 4), asph); } }
  }
}
function bzMeshes() {
  if (BZ.built === BZ.order.length) return; BZ.built = BZ.order.length; const G = new Map(), done = BZ.done || (BZ.done = new Set());   /* businesses registered later get their own group mesh on the next frame */
  for (const id of BZ.order) { const def = BZ.defs.get(id); if (done.has(id) || typeof def.pos === 'function' || def.mesh === false) continue; done.add(id); let g = def.grp; while (BZ.grp.has(g)) g += '+'; if (!G.has(g)) G.set(g, []); G.get(g).push(def); }
  for (const [g, L] of G) { const b = new GB(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const def of L) { try { if (def.build) def.build(b, bzPos(def)); else bzBuildOne(b, def); } catch (e) { /* a bad builder must not stop the rest */ } const p = bzPos(def); if (p) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); } }
    if (b.empty) continue; const m = new T.Mesh(b.geo(), propMat); m.castShadow = m.receiveShadow = false; m.visible = false; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
    BZ.grp.set(g, { m, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, r: Math.hypot(x1 - x0, z1 - z0) / 2 }); }
}
function bzDraw() {
  bzMeshes(); const cam = camera.position, out = fiOut3();
  for (const q of BZ.grp.values()) q.m.visible = out && Math.hypot(q.cx - cam.x, q.cz - cam.z) < q.r + 420;
}
/* ── the prompt ── */
function bzPrompt() {
  let act = null;
  if (!bzBusy() && !bzYield() && fiOut3()) { const S = bzView().S;
    for (const id of BZ.order) { if (!bzHere(id)) continue; const def = BZ.defs.get(id), o = S.o[id];
      act = o ? { k: 'collect', id, t: 'Collect · ' + def.name + ' · ' + $$(bzPendV(id)) } : { k: 'buy', id, t: def.name + ' for sale · ' + $$(def.price) }; break; } }
  BZ.act = act; const b = $('bzP'); b.hidden = !act || mapOpen || BZ.pan; if (act && !b.hidden) { const t = act.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; }
}
function bzDo() { const a = BZ.act; if (!a || bzBusy()) return false; if (a.k === 'collect') { bzCollect(a.id); return true; } if (a.k === 'buy') { bzPanel(true, a.id); return true; } return false; }
/* ── the panel ── */
function bzPanel(on, focId) {
  if (on && !BZ.pan && bzBusy()) return false;
  BZ.pan = !!on; $('bzPan').hidden = !on; BZ.sig = ''; BZ.sellAsk = ''; if (on) { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false; BZ.fi = 0; BZ.focId = focId || ''; bzPanDraw(); }
  return BZ.pan;
}
function bzBtn(txt, fn, cls, dis, tag) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fiB' + (cls ? ' ' + cls : ''); b.textContent = txt; if (dis) b.disabled = true; if (tag) b.dataset.bz = tag;
  b.addEventListener('click', ev => { ev.stopPropagation(); fn(); BZ.sig = ''; bzPanDraw(); }); return b; }
const bzMk = (box, tag, cls, txt) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt !== undefined) el.textContent = txt; box.appendChild(el); return el; };
const bzHm = ms => { const m = Math.max(0, Math.round(ms / 60000)); return Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm'; };
function bzPanDraw() {
  if (!BZ.pan) return; const now = bzNow(), S = bzState(), L = bzLocal(), rows = BZ.order.map(id => [id, bzCalc(id, now, S, L)]);
  if (BZ.sellAsk && now > BZ.sellT) BZ.sellAsk = '';
  const sig = JSON.stringify([rows.map(r => [r[0], r[1].owned, r[1].pend > 0, r[1].lv, r[1].ad, Math.round(r[1].cap * 100)]), MONEY.v, BZ.sellAsk, bzWx(now), Math.floor(now / 20000), BZ.order.map(id => bzHere(id))]);
  if (sig === BZ.sig) return; BZ.sig = sig; const box = $('bzB'); box.textContent = '';
  const own = rows.filter(r => r[1].owned), tot = own.reduce((a, r) => a + r[1].pend, 0), hr = own.reduce((a, r) => { const d = BZ.defs.get(r[0]); return a + bzNetHr(d, r[1].lv, now); }, 0);
  bzMk(box, 'div', 'fiI', own.length ? own.length + ' owned · ' + $$(tot) + ' waiting · about ' + $$(Math.round(hr)) + '/hr now. Collect in person; income stops 10 h after a collect.' : 'Buy a business and it earns while you play and while you are away (up to 10 h). Collect it in person.');
  const ul = bzMk(box, 'ul', 'fiL bzL');
  for (const [id, c] of rows) { const def = BZ.defs.get(id), li = document.createElement('li'), dot = document.createElement('i'), tx = document.createElement('div'), nm = document.createElement('b'), sub = document.createElement('small'), br = document.createElement('div');
    li.dataset.id = id; dot.style.background = def.col; nm.textContent = def.name + (def.where ? ' · ' + def.where : ''); tx.append(nm, sub); br.className = 'bzBr';
    if (c.owned) { const rate = bzNetHr(def, c.lv, now); sub.textContent = $$(c.pend) + ' waiting · ' + (c.cap >= 1 ? 'at the 10 h cap' : 'cap in ' + bzHm(c.capAt - now)) + ' · lv ' + (c.lv + 1) + ' · ' + (rate >= 0 ? '' : '-') + $$(Math.abs(Math.round(rate))) + '/hr' + (c.ad && def.addon ? ' · ' + def.addon.n : '') + (def.info ? ' · ' + def.info(now) : '');
      const cap = document.createElement('u'), fill = document.createElement('s'); fill.style.width = Math.round(c.cap * 100) + '%'; cap.appendChild(fill); tx.appendChild(cap);
      if (bzHere(id)) br.appendChild(bzBtn('Collect ' + $$(c.pend), () => bzCollect(id), '', !(c.pend > 0), 'collect'));
      if (c.lv < BZLV.length - 1) { const uc = bzUpCost(def, c.lv); br.appendChild(bzBtn('Upgrade ' + $$(uc), () => bzUpgrade(id), 'sm', MONEY.v < uc, 'up')); }
      if (def.addon && !c.ad) br.appendChild(bzBtn(def.addon.n + ' ' + $$(def.addon.price), () => bzAddon(id), 'sm', MONEY.v < def.addon.price, 'addon'));
      const S2 = S.o[id], val = Math.floor(bzWorth(def, S2) * BZSELL / 10) * 10, ask = BZ.sellAsk === id;
      br.appendChild(bzBtn(ask ? 'Sure? Sell ' + $$(val) : 'Sell ' + $$(val), () => { if (BZ.sellAsk === id) { BZ.sellAsk = ''; bzSell(id); } else { BZ.sellAsk = id; BZ.sellT = bzNow() + 5000; } }, 'sm sec' + (ask ? ' bzAsk' : ''), false, 'sell'));
      if (ask && c.pend > 0 && !bzHere(id)) bzMk(tx, 'small', 'bzW', 'Uncollected ' + $$(c.pend) + ' is lost unless you sell it there');
    } else { sub.textContent = 'For sale · about ' + $$(Math.round(bzNetHr(def, 0, now))) + '/hr now · upkeep ' + $$(def.upkeepPerHr) + '/hr' + (def.blurb ? ' · ' + def.blurb : '');
      br.appendChild(bzBtn('Buy ' + $$(def.price), () => bzBuy(id), 'sm', MONEY.v < def.price, 'buy')); }
    li.append(dot, tx, br); ul.appendChild(li); }
  bzMk(box, 'div', 'fiI fiFt', 'Ice cream sells in a heat wave, hot dogs in fog and at night; rain cuts both. Crowds: race lines, the mall, the casino and the club at night. The car wash is busiest after rain. Parking pays more in rain (taxi surge) and while a race is on. Upkeep comes off the income.');
  bzFocus(0);
}
function bzFocL() { return [...$('bzPan').querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null); }
function bzFocus(d) { const L = bzFocL(); if (!L.length) return; if (BZ.focId) { const i = L.findIndex(b => b.closest('li') && b.closest('li').dataset.id === BZ.focId); BZ.focId = ''; if (i >= 0) BZ.fi = i; }
  BZ.fi = ((BZ.fi + d) % L.length + L.length) % L.length; L.forEach((b, i) => b.classList.toggle('foc', i === BZ.fi)); try { L[BZ.fi].scrollIntoView({ block: 'nearest' }); } catch (e) { /* optional */ } }
function bzClick() { const b = bzFocL()[BZ.fi]; if (b) b.click(); }
/* ── the map ── */
function bzMap(g, k, labels) {
  const S = bzView().S, F = (12 / k) + 'px sans-serif'; BZ.mapN = (BZ.mapN || 0) + 1;
  for (const id of BZ.order) { const def = BZ.defs.get(id), p = bzPos(def); if (!p) continue; const o = S.o[id], x = mpx(p.x), y = mpy(p.z);
    g.beginPath(); g.arc(x, y, (o ? 6 : 4.5) / k, 0, TAU); g.fillStyle = o ? '#ffd23a' : 'rgba(14,22,30,.75)'; g.fill(); g.lineWidth = 2 / k; g.strokeStyle = o ? '#0e161e' : def.col; g.stroke();
    if (o) { g.fillStyle = '#0e161e'; g.font = 'bold ' + (8 / k) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', x, y + 0.5 / k); g.textAlign = 'start'; g.textBaseline = 'alphabetic'; }
    if (labels) { g.font = F; g.fillStyle = o ? '#ffe9a8' : '#c9d0d8'; g.fillText(def.name + (o ? ' · ' + $$(bzPendV(id)) : ' · for sale'), x + 9 / k, y + 4 / k); } }
}
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (BZ.ready && (MAPW || fiOut3())) bzMap(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
/* ── other prompts keep quiet while our panel is up; fishing yields to our prompt ── */
const _bzFb0 = fiBusy;
{ fiBusy = function () { return _bzFb0() || BZ.pan; }; }
{ const _fy = fiYield; fiYield = function () { return !!BZ.act || _fy(); }; }
{ const _jf = jbFrame; jbFrame = function (dt) { const r = _jf(dt); try { if (BZ.pan) { JB.act = null; $('jbP').hidden = true; } } catch (e) { /* jobs must run */ } return r; }; }
{ const _rf = rcFrame; rcFrame = function (dt) { const r = _rf(dt); try { if (BZ.pan) { const X = window.__race; if (X) X.RC.act = null; const b = $('rcP'); if (b) b.hidden = true; } } catch (e) { /* races must run */ } return r; }; }
{ const _mh = msHorn; msHorn = function () { if (BZ.act || BZ.pan || performance.now() - BZ.padT < 400) return; return _mh(); }; }   /* D-pad up at our prompt is not the horn */
/* ── the pad: D-pad up at the prompt; in the panel the D-pad moves, A picks, B closes ── */
{ const _ri = readInput; readInput = function (dt) {
  if (!BZ.ready || !started) return _ri(dt);
  const gp = gpPick(); if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !BZ.gpPrev[i], sup = [];
    if (BZ.pan) { if (ed(12) || ed(14)) bzFocus(-1); if (ed(13) || ed(15)) bzFocus(1); if (ed(0)) bzClick(); if (ed(1)) bzPanel(false); sup.push(0, 1, 2, 3, 12, 13, 14, 15); }
    else if (ed(12) && BZ.act && !bzBusy()) { bzDo(); sup.push(12); BZ.padT = performance.now(); setTimeout(() => { if (auto && !CAR.foot) setAuto(false); }, 0); }
    BZ.gpPrev = gp.buttons.map((q, i) => B(i)); for (const i of sup) if (B(i)) gpPrev[i] = true;
  } else BZ.gpPrev = [];
  if (BZ.pan) { inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; return; }
  _ri(dt);
}; }
/* ── the per-frame step ── */
function bzFrame(dt) {
  if (!started) { $('bzP').hidden = true; return; }
  BZ.ready = true; if (!BZ.boot) { BZ.boot = true; bzWelcome(); }
  if (BZ.pan && bzBusy()) bzPanel(false);
  if ((BZ.adoptT = (BZ.adoptT || 0) - dt) <= 0) { BZ.adoptT = 5; bzAdopt(); }
  bzLiveStep(dt); bzPrompt(); bzDraw();
  if (BZ.pan && (BZ.uiT -= dt) <= 0) { BZ.uiT = 0.5; bzPanDraw(); }
}
function bzAdopt() {                                       /* owned here by state (another device, a cleared key) but no clock on this device: the clock starts now (nothing back-paid) */
  const S = bzState(); let L = null; for (const id of Object.keys(S.o)) { if (!BZ.defs.has(id)) continue; L = L || bzLocal(); if (!L.b[id]) { const now = bzNow(); L.b[id] = { lc: now, seg: now, bank: 0, bn: 0 }; L.dirty = 1; } }
  if (L && L.dirty) { delete L.dirty; bzSaveL(L); } }
function bzWelcome() { bzAdopt(); const S = bzState(), now = bzNow(); let t = 0, n = 0; for (const id of BZ.order) if (S.o[id]) { t += bzPending(id, now); n++; } if (n && t > 0) setTimeout(() => toast('Your businesses have ' + $$(t) + ' waiting: collect in person (O lists them)'), 3500); }
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { bzFrame(dt); } catch (e) { BZ.errs++; if (BZ.errs < 4) console.error('biz', e); } }; }
addEventListener('storage', e => { if (e.key === BZK || e.key === BZLK) { BZ.sig = ''; BZC.t = -1e9; if (e.key && e.newValue != null) BZ.mem[e.key] = e.newValue; } });
addEventListener('storage', e => {                          /* another tab changed dd-cash (a collect there): take it, so this tab's stale MONEY.v is not written back over it later (vkFlush on pagehide) */
  if (e.key !== 'dd-cash' || e.newValue == null) return; const v = parseInt(e.newValue, 10); if (!(v >= 0) || v === MONEY.v) return;
  MONEY.v = v; const el = $('cash'); if (el) el.textContent = '$' + v.toLocaleString('en-US'); });
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'bzCss';
  css.textContent = '#bzP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#0e161e;background:#ffd23a;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}#bzP[hidden]{display:none}html.menuOn #bzP{display:none!important}'
    + '#bzPan{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(480px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.95);border:1px solid #ffd23a;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif);scroll-padding-bottom:64px}#bzPan[hidden]{display:none}#bzPan .fiT{color:#ffd23a}#bzB{display:flex;flex-direction:column;gap:7px}'
    + '.bzL li{flex-wrap:wrap;padding:5px 6px 5px 8px}.bzL li>i{width:10px;height:10px;border-radius:50%;flex:none}.bzL li>div:first-of-type{flex:1 1 180px;min-width:0;display:flex;flex-direction:column}.bzL b{font:700 13.5px var(--display);letter-spacing:.04em;text-transform:uppercase}.bzL small{font-size:11.5px;opacity:.85;line-height:1.3}.bzL small.bzW{color:#ffb27a;opacity:1}'
    + '.bzL u{display:block;height:4px;background:rgba(255,255,255,.12);border-radius:2px;margin-top:3px;text-decoration:none}.bzL u s{display:block;height:100%;background:#ffd23a;border-radius:2px;text-decoration:none}.bzBr{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;flex:0 1 auto}.fiB.bzAsk{background:#c8463a;color:#fff}'
    + '#bzPan>.fiRow:last-child{position:sticky;bottom:-12px;margin:0 -12px -12px;padding:6px 0 8px;background:rgb(14,22,30);border-radius:0 0 10px 10px;z-index:1}'
    + '@media (max-height:520px){#bzPan{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);padding:8px;gap:5px}#bzPan>.fiRow:last-child{bottom:-8px;margin:0 -8px -8px;padding:4px 0 6px}.bzL li{padding:3px 5px 3px 7px}}'
    + '@media (max-height:360px){#bzPan .fiFt{display:none}#bzPan .fiT{font-size:15px}}'
    + '@media (orientation:portrait){.is-touch #bzP{bottom:auto;top:30%;font-size:15px}}'
    + '.is-touch .tools.open .tmenu{max-height:calc(100vh - 64px - env(safe-area-inset-top,0px));overflow-y:auto;overscroll-behavior:contain}';   /* the touch menu scrolls when its rows outgrow a short screen (7 rows at 568x320) */
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<button id="bzP" type="button" data-touch-ctl hidden>Business</button>');
  add('<div id="bzPan" data-dock role="dialog" aria-label="Businesses" hidden><div class="fiT">Businesses</div><div id="bzB"></div><div class="fiRow"><button id="bzPx" class="fiB sec" type="button">Close</button></div></div>');
  $('bzP').addEventListener('click', ev => { ev.stopPropagation(); bzDo(); ev.currentTarget.blur(); });
  $('bzPx').addEventListener('click', ev => { ev.stopPropagation(); bzPanel(false); });
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $('bzPan').addEventListener(ev, e => e.stopPropagation(), { passive: true });
  const b = document.createElement('button'); b.id = 'bBiz'; b.type = 'button'; b.textContent = 'Business'; $('tMenu').appendChild(b); b.addEventListener('click', ev => { if (BZ.pan) bzPanel(false); else if (started) bzPanel(true); ev.currentTarget.blur(); });
  const k = document.querySelector('.keys'); if (k) { const kb = document.createElement('b'), s = document.createElement('span'); kb.textContent = 'O'; s.textContent = 'Your businesses (collect in person with F)'; k.append(kb, s); }
}
addEventListener('keydown', e => {                          /* capture: the panel takes the keys while open; F at our prompt; O opens the panel */
  if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
  if (BZ.pan) { const take = ['Escape', 'KeyF', 'KeyO', 'Backspace', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter', 'NumpadEnter', 'Space'];
    if (!take.includes(c)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (c === 'Escape' || c === 'KeyF' || c === 'KeyO' || c === 'Backspace') bzPanel(false); else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(c)) bzFocus(-1); else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(c)) bzFocus(1); else bzClick(); return; }
  if (!started) return;
  if (c === 'KeyF' && !e.repeat && !e.defaultPrevented && BZ.act && !bzBusy() && !bzYield()) { e.preventDefault(); e.stopImmediatePropagation(); bzDo(); return; }
  if (c === 'KeyO' && !e.repeat && !bzBusy()) { e.preventDefault(); bzPanel(true); }
}, true);
window.__biz = { BZ, BZK, BZLK, BZCAP, BZLV, BZUPC, BZUPK, BZSELL, BZBNCAP, BZBNHR, BZSITES, bizRegister, bzState, bzLocal, bzCalc, bzPending, bzSeg, bzNetHr, bzRate0, bzBuy, bzUpgrade, bzAddon, bzSell, bzCollect, bzBonus, bzCrash,
  bzBusy, bzHere, bzYield, bzPrompt, bzDo, bzPanel, bzPanDraw, bzFocus, bzClick, bzMap, bzDraw, bzMeshes, bzWx, bzNight, bzAfterRain, bzCrowd, bzRaceLive, bzLiveStep, bzAdopt, bzPos, bzUpCost, bzWorth, bzFrame,
  bizList: () => BZ.order.map(id => BZ.defs.get(id)), fiBusy: () => fiBusy(), fiYield: () => fiYield(), msHorn: () => msHorn(), hit: s => hit(s), wreckNpc: n => wreckNpc(n) };
