/* ── V133 the volcano gold rush (agent ag_volc, FUTURE phase 6 step 4) ──
   Mount Cinderback, the old volcano east of the city (a natural peak about 87 m high, 2.6 km out, dressed with a basalt crown, a crater rim and a vent;
   the ground itself is unchanged, so V132 peers walk on the same hills), wakes up on a schedule every player shares.
   1. Schedule (a pure function of the shared clock, one source for the volcano and the market): the day is cut into 3 h slots; slot j erupts once, at
      minute 30 + floor(rnd2(j, 7151) x 121) of the slot (so 1 h to 5 h apart, 8 a day). The V129 market's 'erup' event row is retuned through
      window.__stock (L = 3 h, p = 1, s = 2.5) and skEvTick is wrapped for that row, so skEvents('erup', a, b) and the Caldera Gold & Mining price react to
      exactly these eruptions. Each eruption: 10 min of rumbling (smoke, tremors), 4 min of lava (the flows advance 2 m/s down the slopes, ash, a glow seen
      from town), 3 min of cooling, then six gold veins sit in the cooled flows until the next eruption buries them.
   2. Lava is the base damage(): in a flow or the crater lake while it is hot (on foot 26/s, in a car 34/s; cooling 8/s). Dying there is an ordinary death; if the
      respawn point (beside your parked car) is in lava you are put on the road instead. Nothing hurts for 3 s after a load or 5 s after a respawn.
   3. Veins (seeded by the eruption: the same spot and yield for every player): each flow is traced down the static terrain from the crater; four veins sit
      at the flow toes, two halfway down. A vein holds 6.0 to 16.0 oz of raw gold; mining it pays $2,000/oz straight to cash, times a freshness that halves
      every 45 min after the veins open (floor 30%). Hold F, D-pad up or the touch button at a vein: 5 s by hand, 2.5 s with the lunar drill out (Y),
      1.5 s in the Starhull Crawler. Each player mines each vein once per eruption ('v:' + eruption + ':' + vein, kept as a mask per eruption).
      The race: the yield falls with time for everybody; how many drivers already mined a vein comes from presence (vc), shown only, never paid on.
   4. The sink: a mining permit per eruption ($15,000; at most 2 a UTC day and 6 a week, Monday 00:00 UTC), sold in the Haul panel. A full eruption is
      worth $72k to $192k fresh (about $132k on average); the worst case is about $1.06M a week, the usual well under it.
   5. Money (device-local, MONEY-LIKE 'dd-volc', never synced or imported; paid once by id, the ledger written first, then the cash, inside the Web Lock
      'dd-stocks' with the stored dd-cash adopted first (V129 skLocked); storage shared but no Web Locks, or a failed lock request: refused; a clock more
      than 2 min behind 'seen' moves no money; nothing is written when the page hides). Exactly two addCash calls: the permit and a vein.
   6. Hooks: window.__volc.setSite(fn) (the private island's Volcano Lair can take the eruptions over: fn() -> { x, z, y?, r?, h?(x, z) }; null restores
      the coast volcano); gold() (raw gold mined in tenths of an oz, a separate refined counter 'rf' and the last lots, for the gold refinery to pay the
      difference once); vcWindows(a, b) (eruptions in a range).
   Presence: vc = [eruption minute % 1e6, mined mask], only once you mined this eruption (at most 17 B). Controls: no new key or menu button: the Haul
   panel (I or the Haul menu button) has the volcano section and the permit; at a vein hold F, D-pad up or the button. Draw calls: idle +0 far, near the
   volcano +4 (crown, crust, veins, smoke); mid-eruption +4 near (crown, lava, glow, ash), +2 from town (glow, ash). No shadows. Tests: window.__volc. */
const VCK = 'dd-volc', VCHR = 3600000, VCMIN = 60000, VCSLOT = 3 * VCHR, VCOFF0 = 30, VCOFFN = 121, VCSD = 7151, VCRUM = 10 * VCMIN, VCHOT = 4 * VCMIN, VCOPEN = 7 * VCMIN,
  VCFLOW = 150000, VCSPD = 300, VCWK = 7 * 24 * VCHR, VCW0 = 4 * 24 * VCHR, VCDAY = 24 * VCHR, VCBACK = 120000, VCCAP = 999999999, VCPERMIT = 15000, VCPDAY = 2, VCPWK = 6,
  VCOZ = 2000, VCHALF = 45 * VCMIN, VCFLOOR = 0.3, VCNV = 6, VCNF = 4, VCHOLD = { hand: 5, drill: 2.5, crawler: 1.5 }, VCNEAR = 3.4, VCNEARCW = 10, VCNAME = 'Mount Cinderback',
  VCSUM0 = [2515, -650], VCDMG = { foot: 26, car: 34, cool: 8, pool: 40, poolLow: 12 }, VCSK = 2.5;
const VC = { ready: false, dn: 0, grace: 0, mem: null, errs: 0, why: '', age: 0, busy: false, last: null, act: null, mt: 0, mi: -1, kHold: false, pHold: false, tHold: false, gpPrev: [], padT: -1e9,
  site0: null, siteFn: null, ext: null, fc: new Map(), ac: new Map(), secSig: '', secT: 0, toasted: new Set(), inLava: 0, lavaToastT: 0, rdS: undefined, rdO: null, outS: undefined, outV: null, phT: -1, ph: null,
  crown: null, lava: null, lavaId: '', glow: null, plume: null, pn: 0, veins: null, veinSig: '', uP: { value: 1 }, uHot: { value: 0 }, uPool: { value: 0 }, uT: { value: 0 }, pt: 0, skE: null, puffT: 0 };
const vcNow = () => NET.now();
const vcDay = t => Math.floor(t / VCDAY);
const vcWk = t => Math.floor((t - VCW0) / VCWK);
const vcDur = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; };
const vcMS = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const vcClock = t => new Date(t).toISOString().slice(11, 16) + ' UTC';
const vcOzT = o10 => (o10 / 10).toFixed(1) + ' oz';
/* ── the schedule: one eruption per 3 h slot ── */
function vcAt(j) { let e = VC.ac.get(j); if (e) return e; const k = j * 180 + VCOFF0 + Math.floor(rnd2(j, VCSD) * VCOFFN); e = { j, k, a: k * VCMIN, id: k.toString(36) };
  if (VC.ac.size > 64) VC.ac.clear(); VC.ac.set(j, e); return e; }
function vcCur(t) { const j = Math.floor(t / VCSLOT), e = vcAt(j); return e.a <= t ? e : vcAt(j - 1); }
function vcNext(t) { const j = Math.floor(t / VCSLOT), e = vcAt(j); return e.a > t ? e : vcAt(j + 1); }
function vcWindows(a, b) { const out = []; for (let j = Math.floor(a / VCSLOT) - 1; j <= Math.floor(b / VCSLOT) + 1; j++) { const e = vcAt(j); if (e.a >= a && e.a <= b) out.push({ j: e.j, k: e.k, a: e.a, id: e.id }); } return out; }
const vcById = id => { const k = parseInt(id, 36); return Number.isFinite(k) && k > 0 ? vcAt(Math.floor(k * VCMIN / VCSLOT)) : null; };
function vcPhase(t) {                                               /* { e: the latest eruption, nx: the next, d: ms since e, ph: erupt | cool | open | rumble } */
  if (t === VC.phT && VC.ph) return VC.ph; const e = vcCur(t), nx = vcNext(t), d = t - e.a;
  const ph = d < VCHOT ? 'erupt' : d < VCOPEN ? 'cool' : nx.a - t <= VCRUM ? 'rumble' : 'open'; VC.phT = t; VC.ph = { e, nx, d, ph }; return VC.ph;
}
/* the market: the same eruptions move Caldera Gold & Mining (V129 'erup' row, retuned through window.__stock; skEvTick wrapped for that row only) */
{ const STK = window.__stock, E = STK && STK.SKEV ? STK.SKEV.find(q => q.k === 'erup') : null;
  if (E) { E.L = VCSLOT; E.p = 1; E.s = VCSK; VC.skE = E; const _et = skEvTick; skEvTick = function (Q, j) { return Q === E ? vcAt(j).k : _et(Q, j); }; try { STK.SK.sc.clear(); STK.SK.pc.clear(); SK.tkK = -1; } catch (e) { /* the caches refill */ } } }
/* ── where: the summit of the peak near VCSUM0 (static terrain); setSite lets the island's Volcano Lair take it over ── */
function vcSummit() { let x = VCSUM0[0], z = VCSUM0[1], h = terrainH(x, z, 5);
  for (const s of [16, 8, 4, 2, 1]) for (let g = 0; g < 40; g++) { let bx = x, bz = z, bh = h;
    for (const q of [[s, 0], [-s, 0], [0, s], [0, -s], [s, s], [-s, s], [s, -s], [-s, -s]]) { const v = terrainH(x + q[0], z + q[1], 5); if (v > bh) { bh = v; bx = x + q[0]; bz = z + q[1]; } }
    if (bx === x && bz === z) break; x = bx; z = bz; h = bh; }
  return { x, z, y: h };
}
function vcSiteBase() { if (!VC.site0) { const s = vcSummit(); VC.site0 = { x: s.x, z: s.z, y: s.y, r: 16, ext: false }; } return VC.site0; }
function vcSite() {
  if (VC.siteFn) { try { const q = VC.siteFn(); if (q && Number.isFinite(q.x) && Number.isFinite(q.z)) { VC.ext = q; return { x: q.x, z: q.z, y: Number.isFinite(q.y) ? q.y : vcH(q.x, q.z), r: Number.isFinite(q.r) ? q.r : 16, ext: true }; } } catch (e) { /* back to the coast */ } }
  VC.ext = null; return vcSiteBase();
}
function vcH(x, z) { const q = VC.ext; if (q && typeof q.h === 'function') { try { const v = q.h(x, z); if (Number.isFinite(v)) return v; } catch (e) { /* static terrain */ } } return terrainH(x, z, 5); }
function vcSetSite(fn) { VC.siteFn = typeof fn === 'function' ? fn : null; VC.fc.clear(); VC.lavaId = ''; VC.veinSig = ''; return vcSite(); }
/* ── the flows and veins of one eruption (seeded, static terrain only: every player gets the same) ── */
function vcAlong(fl, s) { const P = fl.P; if (!P.length) return [0, 0]; if (s <= 0) return [P[0][0], P[0][1]];
  for (let k = 0; k < P.length - 1; k++) if (s <= P[k + 1][2]) { const f = (s - P[k][2]) / Math.max(1e-6, P[k + 1][2] - P[k][2]); return [mix(P[k][0], P[k + 1][0], f), mix(P[k][1], P[k + 1][1], f)]; }
  const L = P[P.length - 1]; return [L[0], L[1]]; }
function vcFlows(e) {
  const S = vcSite(), key = e.id + (S.ext ? 'x' : ''); let F = VC.fc.get(key); if (F) return F;
  const sd = e.k, a0 = rnd2(sd, 7301) * TAU, flows = [];
  for (let f = 0; f < VCNF; f++) { const az = a0 + f * TAU / VCNF + (rnd2(sd, 7310 + f) - 0.5) * 0.9, Lm = 170 + rnd2(sd, 7320 + f) * 110;
    let x = S.x + Math.cos(az) * S.r, z = S.z + Math.sin(az) * S.r, dx = Math.cos(az), dz = Math.sin(az), s = 0; const P = [[x, z, 0]];
    for (let g = 0; g < 80 && s < Lm; g++) { const h = vcH(x, z), gx = vcH(x + 3, z) - vcH(x - 3, z), gz = vcH(x, z + 3) - vcH(x, z - 3), gl = Math.hypot(gx, gz) || 1, w = (rnd2(sd * 31 + f, g) - 0.5) * 0.5;
      let nx = -gx / gl * 0.6 + dx * 0.4, nz = -gz / gl * 0.6 + dz * 0.4; const c = Math.cos(w), sn = Math.sin(w), rx = nx * c - nz * sn, rz = nx * sn + nz * c, nl = Math.hypot(rx, rz) || 1; dx = rx / nl; dz = rz / nl;
      const x2 = x + dx * 6, z2 = z + dz * 6, h2 = vcH(x2, z2); if (h2 < 1.2 || (s > 60 && h2 > h + 0.6)) break; x = x2; z = z2; s += 6; P.push([x, z, s]); }
    flows.push({ f, az, L: s, P }); }
  const veins = [];
  for (let i = 0; i < VCNV; i++) { const fl = flows[i % VCNF], u = i < VCNF ? 0.78 + 0.2 * rnd2(sd, 7330 + i) : 0.42 + 0.22 * rnd2(sd, 7330 + i); let s = u * fl.L, q = vcAlong(fl, s);
    const bad = (x, z) => vcH(x, z) < 1.5 || veins.some(w => Math.hypot(w.x - x, w.z - z) < 10);
    for (let g = 0; g < 40 && bad(q[0], q[1]) && s > 0; g++) { s = Math.max(0, s - 6); q = vcAlong(fl, s); }   /* back up the flow: dry ground, apart from the others */
    veins.push({ i, f: fl.f, s, x: q[0], z: q[1], y: vcH(q[0], q[1]), oz: 60 + Math.floor(rnd2(sd, 7340 + i) * 101) }); }
  F = { id: e.id, k: e.k, a: e.a, flows, veins, key }; if (VC.fc.size > 8) VC.fc.clear(); VC.fc.set(key, F); return F;
}
const vcDecay = (e, t) => Math.max(VCFLOOR, Math.pow(0.5, Math.max(0, t - e.a - VCOPEN) / VCHALF));
function vcYield(e, i, t) { const v = vcFlows(e).veins[i]; if (!v) return { oz: 0, pay: 0 }; const oz = Math.max(1, Math.round(v.oz * vcDecay(e, t))); return { oz, pay: oz * VCOZ / 10 }; }   /* tenths of an oz */
/* ── the ledger (always read fresh for money; a cached read for display) ── */
function vcParse(o) {                                               /* MONEY-LIKE, device-local */
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const A = v => Array.isArray(v) ? v : [], I = (v, a, b) => Number.isFinite(v) ? clamp(Math.round(v), a, b) : 0, idok = k => /^[0-9a-z]{4,9}$/.test(k);
  const out = { v: 1, pm: {}, ms: {}, raw: 0, rf: 0, lots: [], won: 0, fee: 0, seen: 0, n: 0, log: [] };
  if (o.pm && typeof o.pm === 'object' && !Array.isArray(o.pm)) for (const k of Object.keys(o.pm).slice(-60)) if (idok(k) && Number.isFinite(o.pm[k])) out.pm[k] = I(o.pm[k], 0, 9e15);
  if (o.ms && typeof o.ms === 'object' && !Array.isArray(o.ms)) for (const k of Object.keys(o.ms).slice(-24)) { const m = o.ms[k]; if (idok(k) && Number.isInteger(m) && m > 0 && m < (1 << VCNV)) out.ms[k] = m; }
  for (const L of A(o.lots)) if (Array.isArray(L) && L.length === 4 && typeof L[0] === 'string' && /^v:[0-9a-z]{4,9}:[0-5]$/.test(L[0]) && [1, 2, 3].every(j => Number.isFinite(L[j]))) out.lots.push([L[0], I(L[1], 0, 1000), I(L[2], 0, 1e6), I(L[3], 0, 9e15)]);
  out.lots = out.lots.slice(-80); out.raw = I(o.raw, 0, 1e9); out.rf = Math.min(I(o.rf, 0, 1e9), out.raw); out.won = I(o.won, 0, 1e12); out.fee = I(o.fee, 0, 1e12); out.seen = I(o.seen, 0, 9e15); out.n = I(o.n, 0, 1e7);
  for (const a of A(o.log)) if (Array.isArray(a) && a.length === 2 && Number.isFinite(a[0]) && typeof a[1] === 'string') out.log.push([a[0], a[1].slice(0, 100)]);
  out.log = out.log.slice(-10); return out;
}
function vcRaw() { let s = null; try { s = localStorage.getItem(VCK); } catch (e) { s = null; } return s == null ? VC.mem : s; }
function vcRd() { let o = null; const s = vcRaw(); if (s != null) { try { o = JSON.parse(s); } catch (e) { o = null; } } return vcParse(o); }
function vcRdC() { const s = vcRaw(); if (s !== VC.rdS || !VC.rdO) { VC.rdS = s; VC.rdO = vcRd(); } return VC.rdO; }   /* display only: never mutate it */
function vcWr(o) {
  const cut = vcNow() - 9 * 24 * VCHR; for (const k of Object.keys(o.pm)) { const e = vcById(k); if (!e || e.a < cut) delete o.pm[k]; }
  const ks = Object.keys(o.ms).sort((a, b) => parseInt(a, 36) - parseInt(b, 36)); for (const k of ks.slice(0, Math.max(0, ks.length - 16))) delete o.ms[k];   /* only the newest eruption can still be mined */
  o.lots = o.lots.slice(-80); o.log = o.log.slice(-10); const s = JSON.stringify(o); VC.mem = s; try { localStorage.setItem(VCK, s); } catch (e) { /* memory keeps it */ } VC.secSig = ''; VC.veinSig = '';
}
const vcLog = (R, t) => { R.log.push([vcNow(), t]); R.log = R.log.slice(-10); };
function vcShared() { try { void localStorage.length; return true; } catch (e) { return false; } }
const vcCanLock = () => { try { return !!(navigator.locks && navigator.locks.request); } catch (e) { return false; } };
const VCNOLOCK = 'this browser has no Web Locks, so the volcano pays nothing here (two tabs could otherwise pay twice)';
function vcLocked(fn) {                                             /* one money step at a time across tabs (the market's Web Lock, as V129 skLocked); fn runs once, or never */
  return new Promise(res => { let ran = false; const go = () => { if (ran) return null; ran = true; let r; try { r = fn(); } catch (e) { r = { ok: false, why: 'error' }; if (VC.errs++ < 4) console.error('volcano', e); } res(r); return null; };
    const no = why => { if (ran) return; ran = true; VC.why = why; res({ ok: false, pay: 0, why }); };
    if (!vcShared()) { go(); return; }
    if (!vcCanLock()) { no(VCNOLOCK); return; }
    try { navigator.locks.request('dd-stocks', go).catch(() => no('the volcano lock failed: try again')); } catch (e) { no('the volcano lock failed: try again'); } });
}
const vcCash = () => skCash();                                      /* adopt the stored dd-cash before any money moves (V129) */
/* ── the rules ── */
function vcPermitFor(R, now) { const p = vcPhase(now); if (!R.pm[p.e.id] && p.nx.a - now > 20 * VCMIN) return p.e; return p.nx.a - now <= 60 * VCMIN ? p.nx : null; }
function vcPermitWhy(R, now, e) {
  if (now < R.seen - VCBACK) return 'your clock is behind the volcano ledger';
  if (!e) return 'permits for the next eruption go on sale an hour before it';
  if (R.pm[e.id]) return 'you hold the permit for the ' + vcClock(e.a) + ' eruption';
  const L = Object.keys(R.pm).map(vcById).filter(Boolean);
  if (L.filter(q => vcDay(q.a) === vcDay(e.a)).length >= VCPDAY) return 'the mining office sells ' + VCPDAY + ' permits a day (UTC): the next one tomorrow';
  if (L.filter(q => vcWk(q.a) === vcWk(e.a)).length >= VCPWK) return 'the mining office sells ' + VCPWK + ' permits a week: the next one on Monday';
  return '';
}
function vcAtVein(v) { if (!v || !started || HP.dead > 0 || RIDE) return false; const cw = isCw() && !CAR.foot; if (!CAR.foot && !cw) return false;
  return Math.hypot(P.x - v.x, P.z - v.z) < (cw ? VCNEARCW : VCNEAR) + 0.6 && Math.abs(P.y - v.y) < (cw ? 9 : 3.2); }
function vcMineWhy(R, now, i) {
  const p = vcPhase(now); if (now < R.seen - VCBACK) return 'your clock is behind the volcano ledger';
  if (p.d < VCOPEN) return 'the lava is still hot: the veins cool in ' + vcMS(p.e.a + VCOPEN - now);
  if (!(i >= 0 && i < VCNV)) return 'no such vein';
  if (((R.ms[p.e.id] | 0) & (1 << i))) return 'you mined that vein already';
  if (!R.pm[p.e.id]) return 'you need a mining permit for this eruption (' + $$(VCPERMIT) + ', in the Haul panel)';
  return '';
}
/* ── money steps ── */
function vcPermit() {
  return vcLocked(() => { const now = vcNow(), R = vcRd(), e = vcPermitFor(R, now), why = vcPermitWhy(R, now, e); if (why) return { ok: false, why };
    if (vcCash() < VCPERMIT) return { ok: false, why: 'not enough cash for the ' + $$(VCPERMIT) + ' permit' };
    R.pm[e.id] = now; R.fee += VCPERMIT; R.seen = Math.max(R.seen, now); vcLog(R, 'Mining permit for the ' + vcClock(e.a) + ' eruption (' + $$(VCPERMIT) + ')'); vcWr(R);   /* the permit is saved, then the fee leaves */
    addCash(-VCPERMIT); return { ok: true, e: { id: e.id, a: e.a } }; })
    .then(r => { if (r && r.ok) toast('Mining permit bought for the ' + vcClock(r.e.a) + ' eruption'); else if (r && r.why) toast('Permit refused: ' + r.why); VC.secSig = ''; return r; });
}
function vcMine(i) {                                                /* vein i of the current field, once per eruption; the yield at the time the lock is held */
  return vcLocked(() => { const now = vcNow(), R = vcRd(), why = vcMineWhy(R, now, i); if (why) return { ok: false, why };
    const p = vcPhase(now), F = vcFlows(p.e), v = F.veins[i]; if (!vcAtVein(v)) return { ok: false, why: 'you moved away from the vein' };
    const y = vcYield(p.e, i, now); if (vcCash() + y.pay > VCCAP) return { ok: false, why: 'your safe is full' };
    const id = 'v:' + p.e.id + ':' + i; R.ms[p.e.id] = (R.ms[p.e.id] | 0) | (1 << i); R.raw += y.oz; R.lots.push([id, y.oz, y.pay, now]); R.won += y.pay; R.n++; R.seen = Math.max(R.seen, now);
    vcLog(R, 'Vein ' + (i + 1) + ' of the ' + vcClock(p.e.a) + ' eruption: ' + vcOzT(y.oz) + ' · ' + $$(y.pay)); vcWr(R);   /* the ledger first, then the cash */
    addCash(y.pay); return { ok: true, id, oz: y.oz, pay: y.pay, i }; });
}
/* ── presence: vc = [eruption minute % 1e6, mined mask], display only ── */
function vcOut() { try { const s = vcRaw(), e = vcPhase(vcNow()).e; if (s !== VC.outS || !VC.outV || VC.outV.k !== e.k) { VC.outS = s; const m = vcRd().ms[e.id] | 0; VC.outV = { k: e.k, v: m > 0 ? [e.k % 1000000, m] : null }; } return VC.outV.v; } catch (e) { return null; } }
function vcPeerN(e, i) {                                            /* how many drivers in the room say they mined vein i of eruption e (sanitized, never paid on) */
  let n = 0; const key = e.k % 1000000;
  for (const r of NET.rem.values()) { if (!r.init || !r.pres) continue; const q = r.pres.vc; if (!Array.isArray(q) || q.length !== 2 || !Number.isInteger(q[0]) || !Number.isInteger(q[1])) continue;
    if (q[0] !== key || q[1] <= 0 || q[1] >= (1 << VCNV)) continue; if (q[1] & (1 << i)) n++; }
  return Math.min(n, 99);
}
{ const _ns = netSend; let rr = null, px = null; netSend = function () { const r = NET.room; if (!r) return _ns(); try { if (rr !== r) { rr = r; px = Object.create(r, { presence: { value: o => { const v = vcOut(); if (v) o.vc = v; return r.presence(o); } } }); } NET.room = px; } catch (e) { return _ns(); } try { return _ns(); } finally { if (NET.room === px) NET.room = r; } }; }
/* ── the world: the basalt crown is painted on the terrain (tColor), the crater rim and vent are one merged mesh ── */
{ const _tc = tColor; tColor = function (x, z, h, sl, cell) { _tc(x, z, h, sl, cell); const S = VC.site0; if (!S) return; const dx = x - S.x, dz = z - S.z; if (dx > 260 || dx < -260 || dz > 260 || dz < -260) return;
  const d = Math.hypot(dx, dz), n = perlin((x + SX) / 60 + 3.3, (z + SZ) / 60 - 7.1), R = 165 + n * 45; if (d > R + 40) return;
  const w = 1 - sstep(R - 40, R + 40, d), v = 0.5 + 0.5 * perlin((x + SX) / 23, (z + SZ) / 23), hot = 1 - sstep(12, 42, d);
  _r = mix(_r, mix(0.12, 0.21, v) + hot * 0.22, w); _g = mix(_g, mix(0.1, 0.15, v) + hot * 0.03, w); _b = mix(_b, mix(0.09, 0.12, v), w); }; }
/* no trees or boulders on the crown: while a chunk's props are built, terrainH reads 'too high' inside it (outside buildProps it is the base function) */
{ const _th = terrainH; terrainH = function (x, z, cell) { const h = _th(x, z, cell); if (VC.inProps) { const S = VC.site0; if (S && Math.abs(x - S.x) < 230 && Math.abs(z - S.z) < 230 && Math.hypot(x - S.x, z - S.z) < 185 + 45 * perlin((x + SX) / 60 + 3.3, (z + SZ) / 60 - 7.1) - 30) return 999; } return h; }; }
{ const _bp = buildProps; buildProps = function (cx, cz) { VC.inProps = true; try { return _bp(cx, cz); } finally { VC.inProps = false; } }; }
function vcCrownBuild() {
  if (VC.crown) return; const S = vcSiteBase(), b = new GB(), BA = C('#2a2522'), BB = C('#3b2f29'), RU = C('#5a2e1c'), AS = C('#6e6660');
  for (let k = 0; k < 22; k++) { const a = k / 22 * TAU + rnd2(k, 7401) * 0.2, r = 15 + rnd2(k, 7402) * 7, x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r, y = terrainH(x, z, 5), hh = 2.2 + rnd2(k, 7403) * 4.5, w = 2.2 + rnd2(k, 7404) * 2.4;
    b.obox(x, y - 1.5, y + hh, z, Math.cos(a + 1.57), Math.sin(a + 1.57), w, 1.6 + rnd2(k, 7405) * 1.2, k % 3 ? BA : k % 2 ? BB : RU); }
  for (let k = 0; k < 14; k++) { const a = rnd2(k, 7411) * TAU, r = 30 + rnd2(k, 7412) * 70, x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r, y = terrainH(x, z, 5), s = 1 + rnd2(k, 7413) * 2.4;
    b.box(x - s, x + s, y - 0.6, y + s * 1.1, z - s * 0.8, z + s * 0.8, k % 2 ? BA : AS); }
  { const x = S.x + 2, z = S.z - 3, y = terrainH(x, z, 5); b.obox(x, y - 1, y + 3.2, z, 1, 0, 2.2, 2.2, RU); b.obox(x, y + 3.2, y + 3.6, z, 0.7, 0.7, 1.5, 1.5, BA); }   /* the vent */
  const m = new T.Mesh(b.geo(), propMat); m.castShadow = m.receiveShadow = false; m.visible = false; m.matrixAutoUpdate = false; scene.add(m); VC.crown = m;
}
const vcLavaMat = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
vcLavaMat.onBeforeCompile = sh => { sh.uniforms.uP = VC.uP; sh.uniforms.uHot = VC.uHot; sh.uniforms.uPool = VC.uPool; sh.uniforms.uT = VC.uT;
  sh.vertexShader = 'attribute float aS;\nvarying float vS;\nvarying vec3 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vS = aS; vWp = position;');
  sh.fragmentShader = 'uniform float uP;\nuniform float uHot;\nuniform float uPool;\nuniform float uT;\nvarying float vS;\nvarying vec3 vWp;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );',
    'if (vS > uP) discard;\n  float n = 0.5 + 0.5 * sin(vWp.x * 0.37 + vWp.z * 0.29 + uT * 1.7) * sin(vWp.z * 0.23 - vWp.x * 0.11 - uT * 1.1);\n  float hh = vS < -0.5 ? uPool : uHot * (0.7 + 0.3 * clamp((uP - vS) * 30.0, 0.0, 1.0));\n'
    + '  vec3 hot = mix(vec3(1.0, 0.26, 0.02), vec3(1.0, 0.8, 0.25), n);\n  vec3 crust = mix(vec3(0.13, 0.115, 0.105), vec3(0.42, 0.1, 0.03), n * n * 0.5 * max(hh, 0.12));\n  vec4 diffuseColor = vec4(mix(crust, hot, hh), opacity);'); };
vcLavaMat.customProgramCacheKey = () => 'vclava1';
function vcLavaGeo(F) {
  const S = vcSite(), pos = [], aS = [], idx = []; let n = 0;
  pos.push(S.x, vcH(S.x, S.z) + 0.7, S.z); aS.push(-1); n++; for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, r = 13 + 2 * rnd2(k, 7421), x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r; pos.push(x, vcH(x, z) + 0.7, z); aS.push(-1); n++; }
  for (let k = 0; k < 20; k++) idx.push(0, 1 + k, 1 + (k + 1) % 20);
  for (const fl of F.flows) { const P = fl.P; if (P.length < 2) continue; const b0 = n;
    for (let k = 0; k < P.length; k++) { const a = P[Math.max(0, k - 1)], c = P[Math.min(P.length - 1, k + 1)], tx = c[0] - a[0], tz = c[1] - a[1], tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl;
      const hw = (2.6 + 2.4 * (1 - P[k][2] / Math.max(fl.L, 1))) * (0.8 + 0.4 * rnd2(k, F.k + fl.f));
      for (const sg of [-1, 1]) { const x = P[k][0] + nx * hw * sg, z = P[k][1] + nz * hw * sg; pos.push(x, vcH(x, z) + 0.55, z); aS.push(P[k][2] / VCSPD); n++; } }
    for (let k = 0; k < P.length - 1; k++) { const q = b0 + k * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new T.Float32BufferAttribute(aS, 1)); g.setIndex(idx); g.computeBoundingSphere(); return g;
}
function vcGlowTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,190,90,1)'); gr.addColorStop(0.35, 'rgba(255,90,20,.55)'); gr.addColorStop(1, 'rgba(255,40,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(cv); }
function vcPuffTex() { const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(cv); }
function vcBuild() {
  if (VC.lava) return; vcCrownBuild();
  const lm = new T.Mesh(new T.BufferGeometry(), vcLavaMat); lm.castShadow = lm.receiveShadow = false; lm.visible = false; lm.frustumCulled = false; scene.add(lm); VC.lava = lm;
  const gs = new T.Sprite(new T.SpriteMaterial({ map: vcGlowTex(), color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false })); gs.visible = false; gs.renderOrder = 4; scene.add(gs); VC.glow = gs;
  const N = LIGHT ? 36 : 72, pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3)); pg.setDrawRange(0, 0);
  const pts = new T.Points(pg, new T.PointsMaterial({ map: vcPuffTex(), color: 0x8a8480, size: 30, sizeAttenuation: true, transparent: true, opacity: 0.6, depthWrite: false, fog: false }));
  pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 3; scene.add(pts); VC.plume = pts; VC.pn = N;
  const vmat = new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x9a7010 }); vmat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive;\n#ifdef USE_COLOR\n  totalEmissiveRadiance *= vColor * vColor;\n#endif'); }; vmat.customProgramCacheKey = () => 'vcvein1';
  const vm = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), vmat, VCNV * 4); vm.setColorAt(0, new T.Color(1, 1, 1)); vm.count = 0; vm.visible = false; vm.frustumCulled = false; vm.castShadow = vm.receiveShadow = false;
  scene.add(vm); VC.veins = vm;   /* the colour buffer is made at full size before count drops to 0 */
}
const VCDM = new T.Object3D(), VCCOL = new T.Color(), VCCAM = new T.Vector3();
function vcVeinsDraw(F, show) {
  const B = VC.veins; B.visible = show; if (!show) return; const R = vcRdC(), m = R.ms[F.id] | 0, sig = F.key + ':' + m; if (sig === VC.veinSig) return; VC.veinSig = sig; let n = 0;
  const put = (x, y, z, sx, sy, sz, rx, ry, col) => { VCDM.position.set(x, y, z); VCDM.rotation.set(rx, ry, 0); VCDM.scale.set(sx, sy, sz); VCDM.updateMatrix(); B.setMatrixAt(n, VCDM.matrix); B.setColorAt(n, VCCOL.set(col)); n++; };
  for (const v of F.veins) { const done = !!(m & (1 << v.i)), sp = rnd2(F.k, 7450 + v.i) * TAU; put(v.x, v.y + 0.05, v.z, 1.3, 0.35, 1.1, 0, sp, '#2b2420');
    for (let c = 0; c < 3; c++) { const a = sp + c * 2.1, r = 0.35 + 0.15 * c, s = done ? 0.16 : 0.27 + 0.06 * c; put(v.x + Math.cos(a) * r, v.y + 0.36 + (done ? -0.18 : 0.06 * c), v.z + Math.sin(a) * r, s, done ? 0.2 : 0.5 + 0.12 * c, s, 0.3 * Math.cos(a), a, done ? '#5a4a30' : '#ffcf3a'); } }
  B.count = n; B.instanceMatrix.needsUpdate = true; if (B.instanceColor) B.instanceColor.needsUpdate = true;
}
function vcDraw(dt, now, p) {
  vcBuild(); const cam = camera.position, S = vcSite(), out = started && OC_EARTH(cam.x) && !inMall(cam.x) && !inSpace(cam.x), d = Math.hypot(cam.x - S.x, cam.z - S.z);
  VC.uT.value = (VC.uT.value + dt) % 1000; VC.pt += dt;
  VC.crown.visible = out && !S.ext && d < 1700;
  const F = vcFlows(p.e), hot = p.ph === 'erupt' || p.ph === 'cool';
  if (VC.lavaId !== F.key) { VC.lavaId = F.key; const old = VC.lava.geometry; VC.lava.geometry = vcLavaGeo(F); old.dispose(); }
  VC.uP.value = p.d < VCHOT ? p.d / 1000 * 2 / VCSPD : 99;   /* the front runs 2 m/s: aS is metres / 300 */
  VC.uHot.value = p.ph === 'erupt' ? 1 : p.ph === 'cool' ? 1 - (p.d - VCHOT) / (VCOPEN - VCHOT) : 0;
  VC.uPool.value = hot ? Math.max(0.55, VC.uHot.value) : p.ph === 'rumble' ? 0.55 + 0.25 * Math.sin(VC.uT.value * 2) : 0.18;
  VC.lava.visible = out && d < 1800;
  const gl = VC.glow, gon = out && d < 6000 && (hot || p.ph === 'rumble');
  gl.visible = gon; if (gon) { const f = p.ph === 'erupt' ? 0.95 : p.ph === 'cool' ? 0.95 * VC.uHot.value + 0.15 : 0.3; gl.material.opacity = f * (0.8 + 0.2 * Math.sin(VC.uT.value * 7.3)) * (0.35 + 0.65 * clamp(night, 0, 1));
    const s = (p.ph === 'erupt' ? 240 : 150) * (0.92 + 0.08 * Math.sin(VC.uT.value * 3.1)); gl.scale.set(s, s, 1); gl.position.set(S.x, S.y + (p.ph === 'erupt' ? 40 : 22), S.z); }
  const pl = VC.plume, idle = !hot && p.ph !== 'rumble', pon = out && (idle ? d < 2500 : d < 6000); pl.visible = pon;
  if (pon) { const N = VC.pn, cnt = idle ? Math.min(14, N) : p.ph === 'rumble' ? Math.round(N * 0.55) : N, Hh = idle ? 90 : p.ph === 'rumble' ? 170 : p.ph === 'erupt' ? 430 : 260, sp = idle ? 26 : p.ph === 'erupt' ? 130 : 70, rate = idle ? 0.025 : 0.06;
    const A = pl.geometry.attributes.position, arr = A.array; for (let i = 0; i < cnt; i++) { const u = (VC.pt * rate + i / cnt) % 1, an = i * 2.399, rr = (0.35 + 0.65 * ((i * 37) % 11) / 10) * sp * u + 3;
      arr[i * 3] = S.x + Math.cos(an) * rr + u * u * 90; arr[i * 3 + 1] = S.y + 6 + u * Hh; arr[i * 3 + 2] = S.z + Math.sin(an) * rr + u * 25; }
    A.needsUpdate = true; pl.geometry.setDrawRange(0, cnt); const M = pl.material; M.size = idle ? 26 : p.ph === 'erupt' ? 75 : 55; M.color.setHex(idle ? 0xb8b2ac : 0x34302e); M.opacity = idle ? 0.45 : 0.8; }
  vcVeinsDraw(F, out && p.d >= VCOPEN && d < 900);
  if (started && hot && !CAR.plane && d < 900 && fiOut3()) shake = Math.min(1, shake + dt * (p.ph === 'erupt' ? 0.5 : 0.15) * (1 - d / 900));
}
/* ── lava: the base damage() while you are in a hot flow or the crater lake ── */
function vcLavaAt(x, z, y, now) {                                   /* 0 = safe, else the damage per second on foot (cars scale it up) */
  const p = vcPhase(now), hot = p.ph === 'erupt' || p.ph === 'cool', S = vcSite(); if (!(hot || p.ph === 'rumble')) return 0;
  const dS = Math.hypot(x - S.x, z - S.z); if (dS > 340) return 0;
  if (dS < 14 && y - vcH(x, z) < 2.6) return p.ph === 'erupt' ? VCDMG.pool : VCDMG.poolLow;
  if (!hot) return 0; const front = p.d < VCHOT ? p.d / 1000 * 2 : 1e9, F = vcFlows(p.e);
  for (const fl of F.flows) { const Pp = fl.P; for (let k = 0; k < Pp.length - 1; k++) { if (Pp[k][2] > front) break; const ax = Pp[k][0], az = Pp[k][1], bx = Pp[k + 1][0], bz = Pp[k + 1][1], vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1;
    const t = clamp(((x - ax) * vx + (z - az) * vz) / L2, 0, 1), qx = ax + vx * t, qz = az + vz * t, dd = Math.hypot(x - qx, z - qz), hw = 2.6 + 2.4 * (1 - (Pp[k][2] + t * 6) / Math.max(fl.L, 1));
    if (dd < hw && y - vcH(x, z) < 2.6 && Pp[k][2] + t * 6 <= front) return p.ph === 'erupt' ? VCDMG.foot : VCDMG.cool; } }
  return 0;
}
function vcLavaStep(dt, now) {
  VC.inLava = 0; if (!started) return; if (HP.dead > 0 || respawning) { VC.dn = 1; return; }
  if (VC.dn) { VC.dn = 0; VC.grace = 5; if (vcLavaAt(P.x, P.z, P.y, now)) { placeOnRoad(P.z, 1); camSnap = true; toast('Pulled out of the lava'); } }   /* respawn safety: never back into the lava, and 5 s to walk out */
  if (VC.grace > 0) { VC.grace -= dt; return; }
  if (RIDE || VC.age < 3 || !fiOut3()) return; if (CAR.plane || CAR.sjet || CAR.heli) return;
  const r = vcLavaAt(P.x, P.z, P.y, now); if (!r) return; VC.inLava = r; damage((CAR.foot ? r : r * VCDMG.car / VCDMG.foot) * dt);
  if (performance.now() - VC.lavaToastT > 4000) { VC.lavaToastT = performance.now(); toast('Lava! Get out of it'); }
}
/* ── mining ── */
function vcTool() { return isCw() && !CAR.foot ? 'crawler' : CAR.foot && MINE.tool ? 'drill' : 'hand'; }
const vcHoldT = () => VCHOLD[vcTool()];
const vcBlocked = () => { try { return bzBusy() || BZ.pan || fiBusy(); } catch (e) { return true; } };
const vcOther = () => { try { return !!(GN.act || GN.pry || CW.act || JB.act || BZ.act || UF.act || FT.act || ML.act); } catch (e) { return false; } };
function vcNearVein(now, p) {
  if (p.d < VCOPEN || !started) return null; const S = vcSite(); if (Math.hypot(P.x - S.x, P.z - S.z) > 420) return null;
  const cw = isCw() && !CAR.foot, R = cw ? VCNEARCW : VCNEAR, F = vcFlows(p.e); let best = null, bd = 1e9;
  for (const v of F.veins) { const d = Math.hypot(P.x - v.x, P.z - v.z); if (d < R && Math.abs(P.y - v.y) < (cw ? 9 : 3.2) && d < bd) { bd = d; best = v; } } return best;
}
function vcPrompt(now, p) {
  let act = null; if (started && !mapOpen && !RIDE && HP.dead <= 0 && !FI.pan && !vcBlocked() && !vcOther()) { const v = vcNearVein(now, p);
    if (v) { const R = vcRdC(); if (!(((R.ms[p.e.id] | 0) >> v.i) & 1)) { const y = vcYield(p.e, v.i, now), pn = vcPeerN(p.e, v.i), car = !CAR.foot && !(isCw() && !CAR.foot);
      const off = car ? 'get out to mine it (or ride the crawler)' : !R.pm[p.e.id] ? 'you need a mining permit for this eruption (Haul panel)' : now < R.seen - VCBACK ? 'your clock is behind the volcano ledger' : '';
      act = { i: v.i, off, pay: y.pay, pn, t: off ? 'Gold vein · ' + (car ? 'get out to mine' : 'permit needed') : (touchMode ? 'Hold to mine · ' : 'Gold vein · ') + $$(y.pay) + (pn ? ' · ' + pn + ' got here first' : '') }; } } }
  VC.act = act; const b = $('vcP'); b.hidden = !act; if (act) { const t = !act.off && VC.mt > 0 ? 'Mining the gold vein… ' + Math.round(clamp(VC.mt, 0, 1) * 100) + '%' : act.t + (touchMode || act.off ? '' : '  (hold ' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; b.classList.toggle('off', !!act.off); b.classList.toggle('on', VC.mt > 0); }
  if (!act) { VC.kHold = VC.pHold = false; }
}
function vcMineStep(dt) {
  const a = VC.act; if (!a || a.off) { if (!a || a.i !== VC.mi) { VC.mt = 0; VC.mi = a ? a.i : -1; } return; }
  if (a.i !== VC.mi) { VC.mi = a.i; VC.mt = 0; } if (VC.busy) return; if (!(VC.kHold || VC.pHold || VC.tHold)) return;
  VC.mt += dt / vcHoldT(); if ((VC.puffT -= dt) <= 0) { VC.puffT = 0.35; try { const v = vcFlows(vcPhase(vcNow()).e).veins[a.i]; puffAt(v.x, v.y + 0.8, v.z, 0x8a7a5a); } catch (e) { /* optional */ } }
  if (VC.mt < 1) return; VC.busy = true; const i = a.i;
  vcMine(i).then(r => { VC.busy = false; VC.mt = 0; VC.last = r; if (r && r.ok) { toast('Gold! ' + vcOzT(r.oz) + ' of raw gold · ' + $$(r.pay)); personSound(P.x, P.z, 0.6, 2400); } else if (r && r.why) toast('Mining: ' + r.why); VC.secSig = ''; VC.veinSig = ''; },
    () => { VC.busy = false; VC.mt = 0; });
}
function vcOpenSec() { HAUL.panel(true, 'bag'); setTimeout(() => { try { const s = $('vcSec'); if (s) { s.scrollIntoView({ block: 'nearest' }); const L = fiFoc(), i = L.findIndex(q => s.contains(q)); if (i >= 0) { FI.fi = i - 1; fiFocus(1); } } } catch (e) { /* focus is optional */ } }, 0); }
function vcPress() { const a = VC.act; if (!a) return false; if (a.off) { toast('Gold vein: ' + a.off); if (/permit/.test(a.off)) vcOpenSec(); return true; } return true; }
/* ── HUD, toasts, map ── */
function vcHud(now, p) {
  const h = $('vcHud'); let t = ''; const S = vcSite(), d = Math.hypot(P.x - S.x, P.z - S.z);
  if (started && !mapOpen && fiOut3() && !($('gnHud') && !$('gnHud').hidden) && !($('cwHud') && !$('cwHud').hidden)) {
    if (VC.act) t = '';
    else if (VC.inLava) t = 'Lava! Get out of it';
    else if (d < 1500) { if (p.ph === 'erupt') t = VCNAME + ' is erupting · the veins cool in ' + vcMS(p.e.a + VCOPEN - now);
      else if (p.ph === 'cool') t = 'The lava is cooling · gold veins in ' + vcMS(p.e.a + VCOPEN - now);
      else if (p.ph === 'rumble') t = VCNAME + ' rumbles · eruption in ' + vcMS(p.nx.a - now);
      else if (d < 900) { const R = vcRdC(), m = R.ms[p.e.id] | 0; let left = 0; for (let i = 0; i < VCNV; i++) if (!(m & (1 << i))) left++; t = VCNAME + ' · ' + left + ' of ' + VCNV + ' veins left for you · next eruption in ' + vcDur(p.nx.a - now); } } }
  h.hidden = !t; if (t && h.textContent !== t) h.textContent = t; h.classList.toggle('hot', !!VC.inLava || p.ph === 'erupt');
}
function vcToasts(now, p) {
  if (VC.age < 3 || !fiOut3()) return; const S = vcSite(), d = Math.hypot(P.x - S.x, P.z - S.z);
  if (p.ph === 'rumble' && !VC.toasted.has('r' + p.nx.id)) { VC.toasted.add('r' + p.nx.id); toast(VCNAME + ' is rumbling: an eruption in ' + vcDur(p.nx.a - now) + ' (the red triangle on the map)'); }
  else if (p.ph === 'erupt' && !VC.toasted.has('e' + p.e.id)) { VC.toasted.add('e' + p.e.id); toast(VCNAME + ' is erupting! Gold veins cool in ' + vcDur(p.e.a + VCOPEN - now) + ': bring a mining permit'); if (d < 2500) personSound(S.x, S.z, 1, 60); }
  else if ((p.ph === 'open' || p.ph === 'rumble') && p.d < VCOPEN + 60000 && d < 1500 && !VC.toasted.has('o' + p.e.id)) { VC.toasted.add('o' + p.e.id); toast('The lava has cooled: six gold veins are open on ' + VCNAME); }
}
function vcMapDraw(g, k, labels) {
  const S = vcSite(), now = vcNow(), p = vcPhase(now), x = mpx(S.x), y = mpy(S.z), s = 7 / k, hot = p.ph === 'erupt' || p.ph === 'cool';
  g.fillStyle = hot ? '#ff4a1a' : p.ph === 'rumble' ? '#ff9a3a' : '#9a5236'; g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y + s * 0.8); g.lineTo(x - s, y + s * 0.8); g.closePath(); g.fill();
  g.lineWidth = 1.4 / k; g.strokeStyle = '#1a0d08'; g.stroke();
  if (p.d >= VCOPEN) { const R = vcRdC(), m = R.ms[p.e.id] | 0; g.fillStyle = '#ffd23a'; for (const v of vcFlows(p.e).veins) if (!(m & (1 << v.i))) { g.beginPath(); g.arc(mpx(v.x), mpy(v.z), 2.2 / k, 0, TAU); g.fill(); } }
  if (labels) { g.font = (12 / k) + 'px sans-serif'; g.fillStyle = hot ? '#ff8a5a' : '#f2c9a8';
    g.fillText(VCNAME + ' · ' + (p.ph === 'erupt' ? 'ERUPTING' : p.ph === 'cool' ? 'veins cool in ' + vcMS(p.e.a + VCOPEN - now) : 'erupts in ' + vcDur(p.nx.a - now)), x + 9 / k, y + 4 / k); }
}
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (VC.ready && (MAPW || fiOut3())) vcMapDraw(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
/* the newsstand ticker carries the countdown (rebuilt each minute with the prices) */
function vcTickerTxt() { const now = vcNow(), p = vcPhase(now); return 'VOLCANO: ' + (p.ph === 'erupt' ? VCNAME + ' IS ERUPTING' : p.ph === 'cool' ? 'gold veins cool in ' + vcDur(p.e.a + VCOPEN - now) : 'next eruption ' + vcClock(p.nx.a) + ' (in ' + vcDur(p.nx.a - now) + ')') + '   ·   '; }
{ const _tk = skTicker; skTicker = function (dt) { const r = _tk(dt); try { if (SK.tkTxt && SK.tkTxt.indexOf('VOLCANO') < 0) { SK.tkTxt += vcTickerTxt(); SK.tkW = 0; } } catch (e) { /* the ticker is cosmetic */ } return r; }; }
/* ── the Haul panel: a volcano section (status, the permit, your gold) ── */
function vcSecSig(now) { const R = vcRdC(), p = vcPhase(now); return JSON.stringify([Math.floor(now / 15000), MONEY.v, p.e.id, p.ph, R.pm, R.ms[p.e.id] | 0, R.raw, VC.busy, vcCanLock(), vcTool()]); }
function vcSecDraw() {
  const body = $('fiBody'); if (!FI.pan || !body || FI.mode !== 'bag') return; const now = vcNow(), R = vcRdC(), p = vcPhase(now); VC.secSig = vcSecSig(now);
  const old = $('vcSec'), sec = document.createElement('div'); sec.id = 'vcSec'; sec.className = 'vcSec';
  const add = (cls, txt) => { const el = document.createElement('div'); el.className = cls; el.textContent = txt; sec.appendChild(el); return el; };
  add('fiH', 'Volcano gold · ' + VCNAME);
  if (!vcCanLock() && vcShared()) add('fiI', 'The volcano is closed here: ' + VCNOLOCK + '.');
  add('fiI vcSt', p.ph === 'erupt' ? 'ERUPTING · the veins cool in ' + vcDur(p.e.a + VCOPEN - now) + ' · next eruption ' + vcClock(p.nx.a) : p.ph === 'cool' ? 'The lava is cooling · gold veins in ' + vcDur(p.e.a + VCOPEN - now)
    : 'Gold veins are open · next eruption in ' + vcDur(p.nx.a - now) + ' (' + vcClock(p.nx.a) + '), which buries them');
  const m = R.ms[p.e.id] | 0; let left = 0, worth = 0; for (let i = 0; i < VCNV; i++) if (!(m & (1 << i))) { left++; worth += vcYield(p.e, i, Math.max(now, p.e.a + VCOPEN)).pay; }
  const hp = !!R.pm[p.e.id], tool = vcTool();
  add('fiI', 'This eruption (' + vcClock(p.e.a) + '): ' + left + ' of ' + VCNV + ' veins left for you, worth ' + $$(worth) + ' now (the yield halves every 45 min). Permit: ' + (hp ? 'yes' : 'no') + '.');
  add('fiI', 'Hold F, D-pad up or the button at a vein: ' + (tool === 'crawler' ? '1.5 s in the crawler' : tool === 'drill' ? '2.5 s with the drill' : '5 s by hand (2.5 s with the lunar drill out, 1.5 s in the crawler)') + '. Lava burns: keep out of the flows while they glow.');
  if (R.raw > 0) add('fiI vcGold', 'Raw gold mined: ' + vcOzT(R.raw) + ' · ' + $$(R.won) + ' paid (a gold refinery could pay more for it)');
  const tgt = vcPermitFor(R, now), why = vcPermitWhy(R, now, tgt), row = document.createElement('div'); row.className = 'fiRow'; sec.appendChild(row);
  const held = tgt && R.pm[tgt.id]; row.appendChild(fiBtn(held ? 'Permit held' : 'Mining permit' + (tgt && tgt.id !== p.e.id ? ' (next eruption)' : '') + ' · ' + $$(VCPERMIT), () => vcAct(vcPermit), held ? 'sec' : '', !!why || VC.busy || MONEY.v < VCPERMIT));
  if (why && !held) add('fiI', why);
  const gn = $('gnSec'); if (old) old.replaceWith(sec); else if (gn && gn.parentNode === body) body.insertBefore(sec, gn); else body.appendChild(sec);
}
function vcAct(fn) { if (VC.busy || !started) return; VC.busy = true; Promise.resolve(fn()).then(r => { VC.busy = false; VC.last = r; VC.secSig = ''; FI.sig = ''; if (FI.pan) fiPanDraw(); return r; }, () => { VC.busy = false; }); }
{ const _pd = fiPanDraw; fiPanDraw = function () { const r = _pd(); try { if (FI.pan && FI.mode === 'bag' && !$('vcSec')) vcSecDraw(); } catch (e) { if (VC.errs++ < 4) console.error('volcano', e); } return r; }; }
/* ── what we hook (reassignment only) ── */
{ const _fy = fiYield; fiYield = function () { return !!VC.act || _fy(); }; }   /* the fishing prompt gives way to a vein (its F list is hard-coded) */
{ const _mh = msHorn; msHorn = function () { if (VC.act || performance.now() - VC.padT < 400) return; return _mh(); }; }
{ const _ri = readInput; readInput = function (dt) {              /* the pad: hold D-pad up at a vein to mine (the base would toggle auto-drive or sound the horn) */
  if (!VC.ready || !started) return _ri(dt);
  const gp = gpPick(); if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !VC.gpPrev[i];
    if (!FI.pan && VC.act && B(12)) { if (ed(12) && VC.act.off) vcPress(); VC.pHold = !VC.act.off; VC.padT = performance.now(); gpPrev[12] = true; try { FI.gpPrev[12] = true; OC.gpPrev[12] = true; JB.gpPrev[12] = true; } catch (e) { /* optional */ } }
    else VC.pHold = false;
    VC.gpPrev = gp.buttons.map((q, i) => B(i)); } else { VC.gpPrev = []; VC.pHold = false; }
  return _ri(dt);
}; }
function vcFrame(dt) {
  if (!started) { $('vcP').hidden = true; $('vcHud').hidden = true; return; } VC.ready = true; VC.age += dt;
  const now = vcNow(), p = vcPhase(now); vcLavaStep(dt, now); vcPrompt(now, p); vcMineStep(dt); vcHud(now, p); vcDraw(dt, now, p); vcToasts(now, p);
  if (FI.pan && FI.mode === 'bag') { VC.secT -= dt; if (!$('vcSec')) vcSecDraw(); else if (VC.secT <= 0) { VC.secT = 0.5; if (vcSecSig(now) !== VC.secSig) vcSecDraw(); } }
}
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { vcFrame(dt); } catch (e) { if (VC.errs++ < 4) console.error('volcano', e); } }; }
addEventListener('storage', e => { if (e.key === VCK) { VC.mem = e.newValue; VC.secSig = ''; VC.veinSig = ''; } });
addEventListener('blur', () => { VC.kHold = VC.pHold = VC.tHold = false; });
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'vcCss';
  css.textContent = '#vcP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#1a0d06;background:#ffb43a;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box;touch-action:none;user-select:none;-webkit-user-select:none}'
    + '#vcP.off{background:#8a6a4a;color:#f2e2d0}#vcP.on{background:#ffd23a}#vcP[hidden],#vcHud[hidden]{display:none}html.menuOn #vcP{display:none!important}'
    + '#vcHud{position:fixed;left:50%;top:calc(var(--uiHudB,96px) + 8px);transform:translateX(-50%);max-width:calc(100vw - 32px);box-sizing:border-box;font:600 13px var(--display);letter-spacing:.06em;text-transform:uppercase;color:#ffe2c4;background:rgba(14,22,30,.85);border:1px solid #ff7a2a;border-radius:6px;padding:4px 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;z-index:9}#vcHud.hot{border-color:#ff3a1a;color:#ffb39a}'
    + '#vcSec{display:flex;flex-direction:column;gap:5px;border-top:1px solid rgba(255,122,42,.35);padding-top:6px;margin-top:2px}#vcSec .vcSt{color:#ffb06a;font-weight:600}#vcSec .vcGold{color:#ffd23a}'
    + '@media (orientation:portrait){.is-touch #vcP{bottom:auto;top:30%;font-size:15px}}@media (max-height:520px){#vcHud{font-size:12px;padding:3px 10px}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  const b = add('<button id="vcP" type="button" data-touch-ctl hidden>Gold vein</button>'); add('<div id="vcHud" hidden></div>');
  const up = () => { VC.tHold = false; };
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (err) { /* capture unavailable */ } if (!VC.act) return; if (VC.act.off) { vcPress(); return; } VC.tHold = true; });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, up);
  for (const ev of ['touchstart', 'mousedown']) b.addEventListener(ev, e => e.stopPropagation(), { passive: true });
  b.addEventListener('click', e => { e.stopPropagation(); b.blur(); }); b.addEventListener('contextmenu', e => e.preventDefault());
}
addEventListener('keydown', e => {                                /* capture: hold F at a vein to mine */
  if (e.target && e.target.tagName === 'INPUT') return; if (!started || FI.pan || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyF' && VC.act) { e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; if (VC.act.off) vcPress(); else VC.kHold = true; }
}, true);
addEventListener('keyup', e => { if (e.code === 'KeyF') VC.kHold = false; }, true);
/* chunks built before this block (a load near the volcano) get the basalt crown too */
{ const S = vcSiteBase(); try { for (const c of [...chunks.values()]) { const x0 = c.cx * CH, z0 = c.cz * CH; if (x0 + CH > S.x - 300 && x0 < S.x + 300 && z0 + CH > S.z - 300 && z0 < S.z + 300) { c.trees = null; buildChunk(c.cx, c.cz, c.lod); } } } catch (e) { /* recoloured when rebuilt */ } }
window.__volc = { VC, VCK, VCSLOT, VCOFF0, VCOFFN, VCSD, VCRUM, VCHOT, VCOPEN, VCSPD, VCWK, VCW0, VCDAY, VCBACK, VCPERMIT, VCPDAY, VCPWK, VCOZ, VCHALF, VCFLOOR, VCNV, VCNF, VCHOLD, VCNEAR, VCNEARCW, VCNAME, VCDMG, VCSK,
  vcNow, vcAt, vcCur, vcNext, vcWindows, vcById, vcPhase, vcDay, vcWk, vcSummit, vcSite, vcSiteBase, setSite: fn => vcSetSite(fn), vcH, vcFlows, vcAlong, vcDecay, vcYield, vcRd, vcRdC, vcWr, vcParse, vcLocked,
  vcPermitFor, vcPermitWhy, vcMineWhy, vcAtVein, vcPermit, vcMine, vcOut, vcPeerN, vcLavaAt, vcLavaStep, vcTool, vcHoldT, vcNearVein, vcPrompt, vcPress, vcOpenSec, vcSecDraw, vcMapDraw, vcTickerTxt, vcDraw, vcBuild,
  gold: () => { const R = vcRd(); return { raw: R.raw, rf: R.rf, won: R.won, lots: R.lots.map(l => ({ id: l[0], oz: l[1], pay: l[2], at: l[3] })) }; },
  skEvTick: (E, j) => skEvTick(E, j), fiYield: () => fiYield(),
  D: { treesNear: (x, z, r) => { let n = 0; for (const c of chunks.values()) { const L = c.trees; if (!L) continue; for (let i = 0; i + 2 < L.length; i += 3) if (Math.hypot(L[i] - x, L[i + 1] - z) < r) n++; } return n; },
    damage: d => damage(d), HP: () => HP, PH: () => PH, respawning: () => respawning, car: () => CAR, shake: () => shake } };
