/* ── V132 the alien tech deal: the Starhull Crawler (agent ag_mech, FUTURE phase 6 step 3) ──
   Five UFO artifacts of one set (V126, held in the haul now, not the 'ever completed' mask) are assembled at a hidden hangar by the UFO Crash Site into a
   huge six-legged alien crawler: a robot body with a red visor, shoulder spikes, back spines, a chest cannon and blade claws, on six tentacle legs.
   1. Assembly (at the hangar: F, D-pad up or the prompt opens the Haul panel's Crawler section): one complete set + a $60,000 assembly fee (the sink).
      The five pieces are taken from the haul by id; their ids stay in the ledger (used[]), so an older dd-haul or a stale tab cannot bring them back to
      build again or to sell at the night market. cwSetSite(fn) lets a later site (the war-room bunker) take the assembly over.
   2. The choice, once per crawler (at the hangar):
      - sell it to the government: safe. The first sale ever pays max($450,000, 3.2 x what the five pieces were worth); later crawlers pay max($150,000, 3.2 x)
        and at most one a calendar week (Monday 00:00 UTC), 72 h after the previous sale;
      - sell it on the night market (after dark, the buyer's crew collects it): 1.65 x the government price (at most $1,000,000), but the buyer was fixed
        when it was built (a seed in the ledger, so a reload never rolls again): 55% pay in full, 25% pay 55%, 20% are a sting: no pay, three stars;
      - keep it: base unlock('crawler') puts it in the Garage (one per player). Kept or sold, a crawler is decided once.
   3. Money (device-local, MONEY-LIKE 'dd-mech', paid once by id: 'a:id' the fee, 's:id' the sale, 'k:id' kept; the ledger written first, then the cash,
      inside the Web Lock 'dd-stocks' with the stored dd-cash adopted first (V129 skLocked). Shared storage without Web Locks, or a failed lock request:
      refused. A clock more than 2 min behind the ledger's 'seen' moves no money. Nothing is written when the page hides.
   4. Riding it (CARS 'crawler', hidden + secret, its own Garage card): W/S (Gas/Brake, triggers) walk, A/D turn. Walk into a wall to climb it; at the top
      it pulls itself onto the roof; S climbs down. Space / E / pad A / Leap jumps (off a wall too). It steps over traffic, posts and kerbs.
      X / pad X / Cannon fires the chest cannon: the bazooka's rocket (launchRocket, the same 7 m blast through the bx/dm path), one every 3 s.
      Z / pad B / Get out leaves it (off a wall it drops to the foot first). R / D-pad down respawns it on the road like any car.
   Presence: nothing new. Peers see the walk from the existing vel and q (wall climbing is in q); a v131 peer draws a Coupe (CARS[1] fallback).
   Draw calls: the crawler +3 (merged body, the visor and cannon glow, one InstancedMesh for the 42 leg segments), no shadows; the hangar +1 within 500 m.
   Tests: window.__mech. */
const CWK = 'dd-mech', CWH = 3600000, CWWK = 7 * 24 * CWH, CWW0 = 4 * 24 * CWH, CWCOOL = 72 * CWH, CWBACK = 120000, CWFEE = 60000, CWCAP = 999999999,
  CWGOV = { F: 450000, W: 150000 }, CWXV = 3.6, CWNM = 1.65, CWNMMAX = 1000000, CWPART = 0.55, CWSTING = 0.2, CWPARTP = 0.25, CWNEAR = 13, CWGUN = 3,
  CWSTEP = 3.2, CWR = 2.6, CWCLIMB = 12, CWLEGN = 7;
const CWCAR = { id: 'crawler', name: 'Starhull Crawler', type: 'crawler', color: '#2a2e36', accel: 16, vmax: 30, grip: 9, driftGrip: 2, offDrag: 0, mass: 1.7, crawler: true,
  secret: true, hidden: true, blurb: 'Six-legged alien crawler. Walks into walls and up them, over roofs and traffic. Space leaps, X fires the chest cannon.' };
CARS.push(CWCAR); const CWI = CARS.length - 1;
const CW = { ready: false, mem: null, errs: 0, why: '', busy: false, last: null, age: 0, act: null, gpPrev: [], padT: -1e9, secSig: '', secT: 0, siteFn: null,
  m: 'g', v: 0, pit: 0, wall: null, lx: null, lz: null, hb: false, gun: 0, leapReq: false, fireReq: false, cam: new T.Vector3(), camOk: false, smooth: 0, deepT: 0, wetT: 0, shots: 0,
  hangar: null, disp: null, dispId: '', usedS: undefined, used: null, keysOn: null, padKey: '', card: null, toastT: 0 };
const cwNow = () => NET.now();
const cwWk = t => Math.floor((t - CWW0) / CWWK);
const cwDur = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; };
const cwR1k = v => Math.round(v / 1000) * 1000;
const isCw = () => !!(CAR && CAR.crawler);
/* ── the ledger (always read fresh) ── */
function cwRd() {                                                 /* MONEY-LIKE, device-local */
  let o = null; try { const s = localStorage.getItem(CWK); if (s != null) o = JSON.parse(s); } catch (e) { o = null; } if (!o && CW.mem) { try { o = JSON.parse(CW.mem); } catch (e) { o = null; } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const A = v => Array.isArray(v) ? v : [], I = (v, a, b) => Number.isFinite(v) ? clamp(Math.round(v), a, b) : 0;
  const out = { v: 1, used: A(o.used).filter(x => typeof x === 'string' && /^[a-z0-9-]{2,40}$/.test(x)).slice(-80), mk: null,
    paid: A(o.paid).filter(x => typeof x === 'string' && /^[ask]:cw-[0-9a-z]{6,12}$/.test(x)).slice(-120), done: A(o.done).filter(x => typeof x === 'string' && /^(F|W\d{1,6})$/.test(x)).slice(-60),
    last: I(o.last, 0, 9e15), seen: I(o.seen, 0, 9e15), fee: I(o.fee, 0, 1e12), won: I(o.won, 0, 1e12), n: I(o.n, 0, 1e6), drv: o.drv ? 1 : 0, log: [] };
  const k = o.mk; if (k && typeof k === 'object' && typeof k.id === 'string' && /^cw-[0-9a-z]{6,12}$/.test(k.id) && ['built', 'sold', 'kept', 'seized'].includes(k.st))
    out.mk = { id: k.id, at: I(k.at, 0, 9e15), set: I(k.set, 0, UFSETS.length - 1), val: I(k.val, 0, 300000), sd: Number.isInteger(k.sd) ? k.sd >>> 0 : 0, st: k.st,
      how: ['gov', 'nm', 'keep', ''].includes(k.how) ? k.how : '', pay: I(k.pay, 0, CWNMMAX) };
  for (const a of A(o.log)) if (Array.isArray(a) && a.length === 2 && Number.isFinite(a[0]) && typeof a[1] === 'string') out.log.push([a[0], a[1].slice(0, 100)]);
  out.log = out.log.slice(-10); return out;
}
function cwWr(o) { o.paid = o.paid.slice(-120); o.used = o.used.slice(-80); o.log = o.log.slice(-10); const s = JSON.stringify(o); CW.mem = s; try { localStorage.setItem(CWK, s); } catch (e) { /* memory keeps it */ } CW.secSig = ''; }
const cwLog = (R, t) => { R.log.push([cwNow(), t]); R.log = R.log.slice(-10); };
const cwRid = () => (Math.floor(Math.random() * 2176782336)).toString(36).padStart(6, '0') + (Math.floor(Math.random() * 46656)).toString(36).padStart(3, '0');
function cwShared() { try { void localStorage.length; return true; } catch (e) { return false; } }
const cwCanLock = () => { try { return !!(navigator.locks && navigator.locks.request); } catch (e) { return false; } };
const CWNOLOCK = 'this browser has no Web Locks, so the alien tech deal is closed here (two tabs could otherwise pay twice)';
function cwLocked(fn) {                                           /* one money step at a time across tabs (the market's Web Lock, as V129 skLocked); fn runs once, or never */
  return new Promise(res => { let ran = false; const go = () => { if (ran) return null; ran = true; let r; try { r = fn(); } catch (e) { r = { ok: false, why: 'error' }; if (CW.errs++ < 4) console.error('crawler', e); } res(r); return null; };
    const no = why => { if (ran) return; ran = true; CW.why = why; res({ ok: false, pay: 0, why }); };
    if (!cwShared()) { go(); return; }
    if (!cwCanLock()) { no(CWNOLOCK); return; }
    try { navigator.locks.request('dd-stocks', go).catch(() => no('the crawler lock failed: try again')); } catch (e) { no('the crawler lock failed: try again'); } });
}
const cwCash = () => skCash();                                    /* adopt the stored dd-cash before any money moves (V129) */
/* the pieces spent on a crawler, cached on the raw save (another tab or an old dd-haul may still show them) */
function cwUsed() { let s = null; try { s = localStorage.getItem(CWK); } catch (e) { s = CW.mem; } if (s == null) s = CW.mem; if (s !== CW.usedS || !CW.used) { CW.usedS = s; CW.used = new Set(cwRd().used); } return CW.used; }
function cwFreshHaul() { try { if (cwShared() && localStorage.getItem(FIK) != null) FI.rec = null; } catch (e) { /* memory haul */ } return haulLoad(); }
/* a decided crawler is also marked in the haul's own paid list ('m:' + id), so an older dd-mech imported alone cannot sell or keep it again */
const cwGone = id => { try { return cwFreshHaul().paid.includes('m:' + id); } catch (e) { return false; } };
function cwMarkGone(id) { try { const o = haulLoad(); if (!o.paid.includes('m:' + id)) { o.paid.push('m:' + id); haulSave(); } } catch (e) { /* the ledger has it */ } }
function cwHeld(s, used) {                                        /* piece -> item id of set s, unspent pieces only */
  const m = new Map(), U = used || cwUsed(); for (const it of haulList('ufo')) { if (U.has(it.id)) continue; const q = /^([a-z]+)-(\d)$/.exec(it.t); if (!q || +q[2] > 4) continue;
    if (UFSETS.findIndex(S => S.id === q[1]) === s && !m.has(+q[2])) m.set(+q[2], it.id); } return m;
}
function cwSetFor(used) { let best = -1; for (let s = 0; s < UFSETS.length; s++) if (cwHeld(s, used).size === 5 && (best < 0 || UFSETS[s].b < UFSETS[best].b)) best = s; return best; }   /* the cheapest complete set goes first */
/* ── the site: by the UFO Crash Site; the bunker can take it over later (cwSetSite) ── */
function cwSiteBase() { const p = POI.find(q => q.id === 'ufo2'); const cx = p ? p.x : -1900, cz = p ? p.z : 200, hx = cx + 34, hz = cz + 30, a = Math.atan2(cx - hx, cz - hz);
  return { x: hx, z: hz, ax: hx + Math.sin(a) * 13, az: hz + Math.cos(a) * 13, yaw: a, crash: { x: cx, z: cz } }; }
function cwSite() {
  if (CW.siteFn) { try { const q = CW.siteFn(); if (q && Number.isFinite(q.x) && Number.isFinite(q.z)) { const yaw = Number.isFinite(q.yaw) ? q.yaw : 0; return { x: q.x, z: q.z, ax: Number.isFinite(q.ax) ? q.ax : q.x, az: Number.isFinite(q.az) ? q.az : q.z, yaw, ext: true }; } } catch (e) { /* back to the hangar */ } }
  if (!CW.site0) CW.site0 = cwSiteBase(); return CW.site0;
}
function cwSetSite(fn) { CW.siteFn = typeof fn === 'function' ? fn : null; if (CW.hangar) CW.hangar.visible = false; CW.dispId = ''; return cwSite(); }
const cwAtSite = () => { const s = cwSite(); return started && Math.hypot(P.x - s.ax, P.z - s.az) < CWNEAR && Math.abs(P.y - groundAt(s.ax, s.az, P.y + 2)) < 6 && Math.hypot(P.vx, P.vz) < 4; };
/* ── the rules ── */
function cwTier(R, now) {                                         /* the sale you could make now: { id } or { why } */
  if (!R.done.includes('F')) return { id: 'F' };
  const id = 'W' + cwWk(now); if (R.done.includes(id)) return { why: 'the buyers took a crawler this week: the next one in ' + cwDur(cwWk(now) * CWWK + CWW0 + CWWK - now) };
  if (R.last && now - R.last < CWCOOL) return { why: 'the buyers are lying low: the next sale in ' + cwDur(R.last + CWCOOL - now) };
  return { id };
}
const cwGovPay = (tier, val) => cwR1k(Math.max(CWGOV[tier[0]] || CWGOV.W, CWXV * clamp(val || 0, 0, 300000)));
const cwNmPay = (tier, val) => Math.min(CWNMMAX, cwR1k(cwGovPay(tier, val) * CWNM));
function cwBuyer(mk) { const u = rnd2(mk.sd | 0, 9101); return u < CWSTING ? 'sting' : u < CWSTING + CWPARTP ? 'part' : 'full'; }   /* fixed when it was built */
function cwBuildWhy(R, now) {
  if (now < R.seen - CWBACK) return 'your clock is behind the crawler ledger';
  if (R.mk && R.mk.st === 'built') return 'the crawler in the hangar is waiting for your decision';
  if (!cwAtSite()) return 'assemble it at the hidden hangar by the UFO Crash Site';
  if (cwSetFor() < 0) return 'you need a complete artifact set: five pieces of one set (UFO nights)';
  return '';
}
function cwDecideWhy(R, now, how) {
  if (now < R.seen - CWBACK) return 'your clock is behind the crawler ledger';
  const k = R.mk; if (!k || k.st !== 'built') return 'there is no crawler waiting in the hangar';
  if (!cwAtSite()) return 'go to the hangar by the UFO Crash Site';
  if (how === 'keep') return UNL[CWCAR.id] ? 'you already keep a crawler: sell this one' : '';
  if (R.paid.includes('s:' + k.id)) return 'that crawler is sold';
  if (how === 'nm' && !nmOpen()) return 'the night-market buyer only comes after dark';
  const t = cwTier(R, now); return t.why || '';
}
/* ── money steps ── */
function cwAssemble() {
  return cwLocked(() => { const now = cwNow(), R = cwRd(); let why = cwBuildWhy(R, now); if (why) return { ok: false, why };
    cwFreshHaul(); const U = new Set(R.used), s = cwSetFor(U); if (s < 0) return { ok: false, why: 'the artifact set is gone' };
    if (cwCash() < CWFEE) return { ok: false, why: 'not enough cash for the ' + $$(CWFEE) + ' assembly' };
    const h = cwHeld(s, U), ids = [...h.values()], items = haulList('ufo'), val = ids.reduce((a, id) => a + haulValue(items.find(q => q.id === id)), 0), id = 'cw-' + cwRid();
    R.used.push(...ids); R.mk = { id, at: now, set: s, val, sd: Math.floor(Math.random() * 4294967295) >>> 0, st: 'built', how: '', pay: 0 }; R.paid.push('a:' + id); R.fee += CWFEE; R.n++;
    R.seen = Math.max(R.seen, now); cwLog(R, 'Assembled a crawler from the ' + UFSETS[s].n + ' set (' + $$(CWFEE) + ')'); cwWr(R);   /* the ledger first: the pieces are spent, then they leave the haul, then the fee */
    for (const q of ids) haulTake(q); addCash(-CWFEE); return { ok: true, id, set: s, val }; })
    .then(r => { if (r && r.ok) { toast('The crawler is assembled! Sell it to the government, on the night market, or keep it'); personSound(P.x, P.z, 0.7, 180); } else if (r && r.why) toast('Assembly refused: ' + r.why); CW.secSig = ''; CW.dispId = ''; return r; });
}
function cwSell(how) {                                            /* 'gov' or 'nm': the sale pays once by 's:id' */
  return cwLocked(() => { const now = cwNow(), R = cwRd(), why = cwDecideWhy(R, now, how); if (why) return { ok: false, why };
    if (cwGone(R.mk.id)) return { ok: false, why: 'that crawler is already gone' };
    const k = R.mk, t = cwTier(R, now), full = how === 'nm' ? cwNmPay(t.id, k.val) : cwGovPay(t.id, k.val), b = how === 'nm' ? cwBuyer(k) : 'full', pay = b === 'sting' ? 0 : b === 'part' ? cwR1k(full * CWPART) : full;
    if (cwCash() + pay > CWCAP) return { ok: false, why: 'your safe is full' };
    R.paid.push('s:' + k.id); k.how = how; k.pay = pay; k.st = b === 'sting' ? 'seized' : 'sold'; R.seen = Math.max(R.seen, now);
    if (b !== 'sting') { R.done.push(t.id); R.last = now; R.won += pay; }
    cwLog(R, (how === 'nm' ? 'Night market: ' : 'Government: ') + (b === 'sting' ? 'a sting, the crawler was seized' : 'sold for ' + $$(pay) + (b === 'part' ? ' (the buyer short-paid)' : ''))); cwWr(R);   /* the ledger first, then the cash */
    cwMarkGone(k.id); if (pay > 0) addCash(pay); return { ok: true, pay, b, tier: t.id }; })
    .then(r => { if (r && r.ok) { if (r.b === 'sting') { toast('It was a sting! The crawler is seized and the police are coming'); try { wantedAtLeast(3); } catch (e) { /* stars are optional */ } }
      else toast((how === 'nm' ? 'The night-market crew paid ' : 'The government paid ') + $$(r.pay) + (r.b === 'part' ? ' (they short-paid you)' : '') + ' for the crawler'); personSound(P.x, P.z, 0.6, 2400); }
      else if (r && r.why) toast('Sale refused: ' + r.why); CW.secSig = ''; CW.dispId = ''; return r; });
}
function cwKeep() {
  return cwLocked(() => { const now = cwNow(), R = cwRd(), why = cwDecideWhy(R, now, 'keep'); if (why) return { ok: false, why };
    if (cwGone(R.mk.id)) return { ok: false, why: 'that crawler is already gone' };
    R.paid.push('k:' + R.mk.id); R.mk.st = 'kept'; R.mk.how = 'keep'; R.seen = Math.max(R.seen, now); cwLog(R, 'Kept the crawler (in the Garage)'); cwWr(R); cwMarkGone(R.mk.id); return { ok: true }; })
    .then(r => { if (r && r.ok) { try { unlock(CWCAR.id); } catch (e) { /* it stays kept */ } cwCard(); } else if (r && r.why) toast('Keep refused: ' + r.why); CW.secSig = ''; CW.dispId = ''; return r; });
}
/* ── the model: one merged body, one visor/glow mesh, one InstancedMesh for six tentacle legs (7 segments each) ── */
const CWV = new T.Vector3(), CWV2 = new T.Vector3(), CWY = new T.Vector3(0, 1, 0), CWQ = new T.Quaternion(), CWM4 = new T.Matrix4(), CWS = new T.Vector3(), CWCOL = new T.Color(), CWCOL2 = new T.Color();
const CWHIP = [[-1, -1.8], [-1, -0.4], [-1, 1.0], [1, -1.8], [1, -0.4], [1, 1.0]], CWFOOT = [[-5.6, -4.8], [-6.1, -0.5], [-5.4, 3.9], [5.6, -4.8], [6.1, -0.5], [5.4, 3.9]], CWGRP = [0, 1, 0, 1, 0, 1];
const cwLegMat = PBR({ color: 0xffffff, specular: 0x1c1c1c, shininess: 14 }, { color: 0xffffff, roughness: 0.42, metalness: 0.35, envMapIntensity: 0.6 }), cwVisMat = new T.MeshBasicMaterial({ color: 0xff2618 });
const cwBodyMat = PBR({ vertexColors: true, side: T.DoubleSide, specular: 0x1c1c1c, shininess: 14 }, { vertexColors: true, side: T.DoubleSide, roughness: 0.6, metalness: 0.25, envMapIntensity: 0.5 });   /* a matte armour (the car paint flares white in the sun) */
function cwSeg(b, a, c, w0, h0, w1, h1, col) {                    /* a square-section strut from a to c (half-widths w across, h up) */
  const dx = c[0] - a[0], dy = c[1] - a[1], dz = c[2] - a[2], l = Math.hypot(dx, dy, dz) || 1, d = [dx / l, dy / l, dz / l]; let u = [d[2], 0, -d[0]]; let ul = Math.hypot(u[0], u[2]);
  if (ul < 1e-3) { u = [1, 0, 0]; ul = 1; } u = [u[0] / ul, 0, u[2] / ul]; const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (p, w, h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [p[0] + u[0] * w * s + v[0] * h * t, p[1] + u[1] * w * s + v[1] * h * t, p[2] + u[2] * w * s + v[2] * h * t]);
  b.hex(ring(a, w0, h0).concat(ring(c, w1, h1)), col);
}
function cwBodyGeo() {
  const b = new GB(), G1 = C('#2a2e36'), G2 = C('#15171c'), G3 = C('#3d434e'), CU = C('#b8743c'), BN = C('#ddd3bb'), sp = (a, c, w) => cwSeg(b, a, c, w, w, 0.02, 0.02, BN);
  b.box(-2.0, 2.0, 3.3, 5.3, -2.2, 0.8, G1); b.box(-1.7, 1.7, 3.05, 3.3, -2.0, 0.6, G2);                                                   /* thorax and its belly plate */
  for (const [sx, hz] of CWHIP) b.box(sx * 1.95 - 0.45, sx * 1.95 + 0.45, 3.45, 4.35, hz - 0.45, hz + 0.45, CU);                            /* hip collars */
  b.hex([[-1.7, 3.4, 0.6], [1.7, 3.4, 0.6], [1.0, 3.8, 5.2], [-1.0, 3.8, 5.2], [-1.7, 5.2, 0.6], [1.7, 5.2, 0.6], [1.0, 4.8, 5.2], [-1.0, 4.8, 5.2]], G1);   /* the abdomen */
  for (const z of [1.7, 2.9, 4.1]) { const w = 1.75 - (z - 0.6) * 0.15; b.box(-w, w, 3.45 + (z - 0.6) * 0.08, 5.25 - (z - 0.6) * 0.09, z - 0.12, z + 0.12, CU); }   /* copper bands */
  b.box(-0.55, 0.55, 3.9, 4.7, 5.2, 5.9, G2); sp([0, 4.3, 5.8], [0, 3.6, 7.0], 0.28);                                                     /* the tail tip */
  b.hex([[-1.8, 5.2, -2.4], [1.8, 5.2, -2.4], [1.8, 5.2, 0.4], [-1.8, 5.2, 0.4], [-1.6, 7.5, -3.0], [1.6, 7.5, -3.0], [1.6, 7.5, -0.6], [-1.6, 7.5, -0.6]], G1);   /* the robot torso, leaning forward */
  b.hex([[-1.2, 5.6, -2.58], [1.2, 5.6, -2.58], [1.2, 5.6, -2.46], [-1.2, 5.6, -2.46], [-1.0, 7.2, -3.0], [1.0, 7.2, -3.0], [1.0, 7.2, -2.88], [-1.0, 7.2, -2.88]], CU);   /* chest plate */
  b.box(-0.55, 0.55, 5.55, 6.55, -3.2, -2.5, G3); b.box(-0.3, 0.3, 5.75, 6.35, -5.0, -2.6, G2); b.box(-0.42, 0.42, 5.63, 6.47, -5.2, -4.95, CU);   /* the chest cannon */
  b.box(-0.5, 0.5, 7.4, 7.8, -2.4, -1.6, G2);                                                                                              /* neck */
  b.hex([[-0.95, 7.5, -3.7], [0.95, 7.5, -3.7], [0.95, 7.5, -1.5], [-0.95, 7.5, -1.5], [-0.65, 8.5, -3.3], [0.65, 8.5, -3.3], [0.65, 8.5, -1.8], [-0.65, 8.5, -1.8]], G1);   /* the head */
  cwSeg(b, [0, 8.5, -2.6], [0, 9.5, -0.9], 0.06, 0.2, 0.03, 0.05, BN);                                                                     /* crest */
  for (const sx of [-1, 1]) {
    cwSeg(b, [sx * 0.5, 7.55, -3.5], [sx * 0.28, 6.9, -4.2], 0.1, 0.07, 0.02, 0.02, BN);                                                  /* mandible */
    b.box(Math.min(sx * 1.5, sx * 2.65), Math.max(sx * 1.5, sx * 2.65), 6.7, 7.6, -2.75, -0.85, G3); b.box(Math.min(sx * 1.45, sx * 2.72), Math.max(sx * 1.45, sx * 2.72), 6.6, 6.75, -2.82, -0.78, CU);   /* pauldron */
    sp([sx * 2.0, 7.6, -2.2], [sx * 2.9, 9.6, -2.5], 0.3); sp([sx * 2.35, 7.6, -1.5], [sx * 3.5, 9.0, -1.2], 0.26); sp([sx * 1.8, 7.6, -1.1], [sx * 2.2, 9.2, -0.3], 0.22);   /* shoulder spikes */
    const S = [sx * 2.2, 6.9, -1.8], E = [sx * 2.85, 5.3, -3.6], Wr = [sx * 2.35, 4.6, -5.6];                                             /* arm, elbow, wrist, three blade claws */
    cwSeg(b, S, E, 0.42, 0.42, 0.34, 0.34, G3); b.box(E[0] - 0.42, E[0] + 0.42, E[1] - 0.42, E[1] + 0.42, E[2] - 0.42, E[2] + 0.42, CU); cwSeg(b, E, Wr, 0.36, 0.36, 0.3, 0.3, G1);
    for (const tip of [[sx * 2.75, 3.3, -8.3], [sx * 2.3, 2.9, -8.7], [sx * 1.85, 3.4, -8.1]]) cwSeg(b, Wr, tip, 0.05, 0.24, 0.01, 0.04, BN);
  }
  for (const [z0, y0, z1, y1, w] of [[-1.0, 7.45, 0.3, 9.8, 0.3], [0.3, 5.3, 1.6, 7.9, 0.27], [1.5, 5.15, 2.8, 7.2, 0.24], [2.7, 4.95, 3.9, 6.5, 0.21], [3.9, 4.8, 5.0, 5.9, 0.18]]) {
    b.box(-w - 0.08, w + 0.08, y0 - 0.15, y0 + 0.12, z0 - w - 0.08, z0 + w + 0.08, CU); sp([0, y0, z0], [0, y1, z1], w); }                   /* back spines */
  return b.geo();
}
function cwVisGeo() {                                             /* the red visor and the cannon's glow (MeshBasic: they glow at night) */
  const b = new GB(), R = C('#ff2618');
  b.hex([[-0.86, 7.85, -3.63], [0.86, 7.85, -3.63], [0.86, 7.85, -3.5], [-0.86, 7.85, -3.5], [-0.78, 8.15, -3.43], [0.78, 8.15, -3.43], [0.78, 8.15, -3.3], [-0.78, 8.15, -3.3]], R);
  for (const sx of [-1, 1]) b.box(Math.min(sx * 0.9, sx * 0.97), Math.max(sx * 0.9, sx * 0.97), 7.88, 8.08, -3.5, -2.6, R);
  b.box(-0.2, 0.2, 5.85, 6.25, -5.25, -5.17, R); return b.geo();
}
function cwModel(colHex, player) {                                /* the same groups as makeCar: chassis, wheels (four empty stand-ins for the car frame), halfLen */
  const g = new T.Group(), ch = new T.Group(), bodyG = new T.Group(); g.userData.mk = { type: 'crawler', player, seeThrough: false }; ch.add(bodyG); g.add(ch);
  const body = new T.Mesh(cwBodyGeo(), cwBodyMat), vis = new T.Mesh(cwVisGeo(), cwVisMat); for (const m of [body, vis]) { m.castShadow = m.receiveShadow = false; bodyG.add(m); }
  const legs = new T.InstancedMesh(new T.CylinderGeometry(0.5, 0.5, 1, 6, 1), cwLegMat, 6 * CWLEGN); legs.castShadow = legs.receiveShadow = false; legs.frustumCulled = false; g.add(legs);
  const c0 = CWCOL.set('#3d434e'), c1 = CWCOL2.set('#b8743c');
  for (let i = 0; i < 6; i++) for (let k = 0; k < CWLEGN; k++) { const f = k / (CWLEGN - 1), c = new T.Color().copy(c0).lerp(c1, f * f); if (k === CWLEGN - 1) c.set('#ddd3bb'); legs.setColorAt(i * CWLEGN + k, c); }
  g.userData.chassis = ch; g.userData.wheels = [];
  if (player) for (const [x, z] of [[-1.6, -3], [1.6, -3], [-1.6, 3], [1.6, 3]]) { const wg = new T.Group(), wm = new T.Group(); wg.position.set(x, 0.5, z); wg.add(wm); g.add(wg); g.userData.wheels.push({ g: wg, m: wm, x, y: 0.5, z, r: 0.5, off: 0 }); }
  g.userData.cw = { legs, bodyG, ph: 0, amt: 0, t: Math.random() * 10, sm: 0 }; g.userData.halfLen = 5; g.rotation.order = 'YXZ'; scene.add(g); cwLegs(g, 0, 0); return g;
}
{ const _mc = makeCar; makeCar = function (type, colHex, player, seeThrough, fit, att) { if (type === 'crawler') return cwModel(colHex, player); return _mc(type, colHex, player, seeThrough, fit, att); }; }
function cwLegs(g, spd, dt, turn) {                               /* the walk: a tripod gait from the distance covered; each leg a cubic curve, hip to foot */
  const U = g && g.userData.cw; if (!U) return; const ch = g.userData.chassis, want = clamp(Math.max(Math.abs(spd) / 5, Math.abs(turn || 0) * 0.8), 0, 1);
  U.amt += (want - U.amt) * (1 - Math.exp(-6 * dt)); U.t += dt; U.ph += (Math.abs(spd) > 0.05 ? spd : (turn ? Math.abs(turn) * 3 : 0)) * dt / 7 * TAU;
  U.sm *= Math.exp(-8 * dt); const a = U.amt, bob = Math.sin(U.ph * 2) * 0.14 * a + Math.sin(U.t * 1.7) * 0.06, by = bob + U.sm;
  U.bodyG.position.y = by; U.bodyG.rotation.z = Math.sin(U.ph) * 0.03 * a; const oy = by + ch.position.y, L = U.legs, S = 3.4;
  for (let i = 0; i < 6; i++) {
    const sx = CWHIP[i][0], hx = sx * 1.95, hy = 3.9 + oy, hz = CWHIP[i][1], p = ((U.ph + CWGRP[i] * Math.PI) % TAU + TAU) % TAU;
    let fz = CWFOOT[i][1], fy = 0; const sw = p < Math.PI; if (sw) { const s = p / Math.PI; fz += S * (0.5 - s) * a; fy = Math.sin(s * Math.PI) * 1.6 * a; } else { const s = (p - Math.PI) / Math.PI; fz += S * (s - 0.5) * a; }
    const fx = CWFOOT[i][0], w = Math.sin(U.t * 2.1 + i * 1.3) * 0.25;
    const P0x = hx, P0y = hy, P0z = hz, P1x = hx + sx * 2.3, P1y = hy + 1.9, P1z = hz, P2x = fx + sx * 0.3, P2y = fy + 3.0 + w, P2z = fz, P3x = fx, P3y = fy, P3z = fz;
    let qx = P0x, qy = P0y, qz = P0z;
    for (let k = 0; k < CWLEGN; k++) { const t = (k + 1) / CWLEGN, m = 1 - t, b0 = m * m * m, b1 = 3 * m * m * t, b2 = 3 * m * t * t, b3 = t * t * t;
      const nx = b0 * P0x + b1 * P1x + b2 * P2x + b3 * P3x, ny = b0 * P0y + b1 * P1y + b2 * P2y + b3 * P3y + Math.sin(t * Math.PI) * w * 0.6, nz = b0 * P0z + b1 * P1z + b2 * P2z + b3 * P3z;
      CWV.set(nx - qx, ny - qy, nz - qz); const len = CWV.length() || 0.01; CWV.multiplyScalar(1 / len); CWQ.setFromUnitVectors(CWY, CWV);
      const th = 0.62 + (0.16 - 0.62) * ((k + 0.5) / CWLEGN); CWV2.set((qx + nx) / 2, (qy + ny) / 2, (qz + nz) / 2); CWS.set(th, len * 1.12, th);
      L.setMatrixAt(i * CWLEGN + k, CWM4.compose(CWV2, CWQ, CWS)); qx = nx; qy = ny; qz = nz; }
  }
  L.instanceMatrix.needsUpdate = true; if (L.instanceColor) L.instanceColor.needsUpdate = false;
}
/* ── riding it: its own step (ground, wall, air), with the world's own boxes and ground ── */
function cwBoxAt(x, z, y, r) {                                    /* the first solid box that is too tall to step onto, at (x, z) inside margin r, or null */
  const hit = q => { if (q[1] - q[0] <= 2 || q[3] - q[2] <= 2) return false; if (x < q[0] - r || x > q[1] + r || z < q[2] - r || z > q[3] + r) return false; if (q[4] <= y + CWSTEP + 1) return false; if (q.length > 5 && Number.isFinite(q[5]) && q[5] > y + CWSTEP) return false; return true; };
  if (inCity(x, z, 12)) { const bi0 = Math.floor((x + CITY.E) / CITY.P), bj0 = Math.floor((z + CITY.E) / CITY.P); let best = null;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const bi = bi0 + di, bj = bj0 + dj; if (bi < 0 || bj < 0 || bi > 19 || bj > 19) continue; const arr = CITY.boxes[bi * 20 + bj]; if (!arr) continue;
      for (const q of arr) if (hit(q) && (!best || q[4] < best[4])) best = q; }
    if (best) return best; }
  for (const q of BOXES) if (hit(q)) return q;
  return null;
}
function cwFace(q, x, z) {                                        /* the face of box q nearest (x, z): its outward normal and the point on it */
  const d = [[x - q[0], -1, 0], [q[1] - x, 1, 0], [z - q[2], 0, -1], [q[3] - z, 0, 1]]; let best = d[0]; for (const e of d) if (e[0] < best[0]) best = e;
  const nx = best[1], nz = best[2], px = nx ? (nx < 0 ? q[0] : q[1]) : clamp(x, q[0] + 0.4, q[1] - 0.4), pz = nz ? (nz < 0 ? q[2] : q[3]) : clamp(z, q[2] + 0.4, q[3] - 0.4);
  return { nx, nz, px, pz };
}
const cwG = (x, z, y) => groundAt(x, z, y + CWSTEP);
function cwGrab(q, x, z) {                                        /* onto the face of q: feet on the wall, facing it */
  const f = cwFace(q, x, z); CW.m = 'w'; CW.wall = { q, nx: f.nx, nz: f.nz }; P.x = f.px + f.nx * 0.3; P.z = f.pz + f.nz * 0.3; P.heading = Math.atan2(f.nx, f.nz); P.vx = P.vz = P.vy = 0; CW.v = 0;
}
function cwStep(dt) {
  hcStep(dt); try { netBeamPull(dt); } catch (e) { /* the saucer beam is optional */ }
  if (CW.lx !== null && Math.hypot(P.x - CW.lx, P.z - CW.lz) > 25) { CW.m = 'g'; CW.wall = null; CW.v = 0; P.vy = 0; const g = groundAt(P.x, P.z, 1e4); if (P.y < g) P.y = g; }   /* a jump (respawn, travel): start again on the ground */
  const fr = P.frozenT > 0, lead = inp.hb > 0, leap = ((lead && !CW.hb) || CW.leapReq) && !fr && !cwPanelOn(); CW.hb = lead; CW.leapReq = false;
  const fx0 = -Math.sin(P.heading), fz0 = -Math.cos(P.heading), vmax = Math.max(8, CAR.vmax || 30), acc = Math.max(6, CAR.accel || 16) * (fr ? 0.3 : 1);
  if (fr) { P.frozenT -= dt; if (Math.abs(CW.v) > 4) CW.v *= Math.exp(-3 * dt); }   /* iced by another player's missile: it crawls until it thaws (as a car) */
  if (CW.m === 'w') {
    const W = CW.wall, q = W && W.q; if (!q) { CW.m = 'a'; }
    else { const up = (inp.thr - inp.brk) * CWCLIMB * vmax / 30 * (fr ? 0.3 : 1), side = clamp(inp.steer, -1, 1) * 7, rx = Math.cos(P.heading), rz = -Math.sin(P.heading);
      P.y += up * dt; let nx = P.x + rx * side * dt, nz = P.z + rz * side * dt; if (W.nx) nz = clamp(nz, q[2] + 0.4, q[3] - 0.4); else nx = clamp(nx, q[0] + 0.4, q[1] - 0.4); P.x = nx; P.z = nz;
      CW.v = up; P.vx = rx * side; P.vz = rz * side; P.vy = up;
      const top = q[4]; const fy = cwG(P.x + W.nx * CWR, P.z + W.nz * CWR, P.y);
      if (leap) { P.x += W.nx * (CWR + 0.4); P.z += W.nz * (CWR + 0.4); P.heading = Math.atan2(-W.nx, -W.nz); CW.m = 'a'; CW.wall = null; P.vx = W.nx * 10; P.vz = W.nz * 10; P.vy = 9; CW.v = 10; }
      else if (P.y >= top - 0.4) {                                /* over the edge, onto the roof */
        const inx = Math.min(3.5, (q[1] - q[0]) / 2 - 0.2), inz = Math.min(3.5, (q[3] - q[2]) / 2 - 0.2); P.x -= W.nx * (W.nx ? inx : 0) + W.nx * 0.3; P.z -= W.nz * (W.nz ? inz : 0) + W.nz * 0.3;
        const g = groundAt(P.x, P.z, top + 2); CW.smooth = P.y - g; P.y = Math.max(g, top); CW.m = 'g'; CW.wall = null; CW.v = 0; P.vy = 0; }
      else if (P.y <= fy + 0.05 && up <= 0) { P.x += W.nx * (CWR + 0.3); P.z += W.nz * (CWR + 0.3); P.y = cwG(P.x, P.z, fy + 1); CW.m = 'g'; CW.wall = null; CW.v = 0; }   /* down at the foot */
      else if (P.y < fy) P.y = fy;
    }
  }
  if (CW.m === 'g' || CW.m === 'a') {
    P.heading -= clamp(inp.steer, -1, 1) * (CW.m === 'g' ? 1.9 : 0.8) * dt; const fx = -Math.sin(P.heading), fz = -Math.cos(P.heading);
    if (CW.m === 'g') { const ti = inp.thr - inp.brk;
      if (ti > 0) CW.v += ti * acc * (1 - clamp(CW.v / vmax, 0, 1)) * dt; else if (ti < 0) { if (CW.v > 0.3) CW.v -= 30 * dt; else CW.v = Math.max(-vmax * 0.35, CW.v - 10 * dt); } else CW.v *= Math.exp(-3.2 * dt);
      P.vx = fx * CW.v; P.vz = fz * CW.v;
      if (leap) { CW.m = 'a'; P.vy = 13; P.vx += fx * 4; P.vz += fz * 4; } }
    else { P.vy -= 26 * dt; if (inp.thr > 0) { P.vx += fx * 3 * dt; P.vz += fz * 3 * dt; } }
    const nx = P.x + P.vx * dt, nz = P.z + P.vz * dt, ny = P.y + (CW.m === 'a' ? P.vy * dt : 0);
    const gn = cwG(nx, nz, Math.max(ny, P.y));
    if (CW.m === 'g' && gn < -3.5 && gn < P.y - 0.3 && OC_EARTH(P.x)) { CW.v = 0; P.vx = P.vz = 0; if ((CW.deepT -= dt) <= 0) { CW.deepT = 4; toast('Too deep for the crawler'); } }   /* it wades, it does not swim: no step deeper */
    else { const q = cwBoxAt(nx, nz, Math.max(ny, P.y), CWR);
      if (q) { const f = cwFace(q, P.x, P.z), into = -(fx * f.nx + fz * f.nz), vin = -(P.vx * f.nx + P.vz * f.nz);
        if ((CW.m === 'g' && CW.v > 0.5 && into > 0.45) || (CW.m === 'a' && vin > 0.5 && ny < q[4] - 1)) cwGrab(q, P.x, P.z);
        else { P.x = nx; P.z = nz; if (f.nx) P.x = f.nx < 0 ? Math.min(P.x, q[0] - CWR) : Math.max(P.x, q[1] + CWR); else P.z = f.nz < 0 ? Math.min(P.z, q[2] - CWR) : Math.max(P.z, q[3] + CWR); if (CW.m === 'g') CW.v *= 0.5; } }
      else { P.x = nx; P.z = nz; } }
    for (const q of SOLIDS) { if (q[2] < 1.5 || q[3] <= P.y + 6) continue; const dx = P.x - q[0], dz = P.z - q[1], rr = q[2] + CWR * 0.6; if (dx > rr || dx < -rr || dz > rr || dz < -rr) continue;   /* tall round things (towers, the lighthouse) push it out; posts and trees are stepped over */
      const d = Math.hypot(dx, dz); if (d < rr && d > 1e-4) { P.x = q[0] + dx / d * rr; P.z = q[1] + dz / d * rr; if (CW.m === 'g') CW.v *= 0.7; } }
    if (CW.m !== 'w') {
      const g = cwG(P.x, P.z, Math.max(ny, P.y));
      if (CW.m === 'a') { P.y = ny; if (P.y <= g) { if (P.vy < -14) { shake = Math.min(1, shake + 0.5); personSound(P.x, P.z, 0.8, 90); } P.y = g; P.vy = 0; CW.m = 'g'; CW.v = P.vx * fx + P.vz * fz; } }
      else if (g >= P.y - 0.5) { if (g > P.y) CW.smooth += P.y - g; P.y = g; P.vy = 0; }
      else if (g < P.y - 2) { CW.m = 'a'; P.vy = 0; }
      else { P.y = Math.max(g, P.y - 14 * dt); }
    }
  }
  /* never under the world, never NaN */
  if (!Number.isFinite(P.x) || !Number.isFinite(P.y) || !Number.isFinite(P.z) || P.y < -500) { CW.m = 'g'; CW.wall = null; CW.v = 0; P.vx = P.vy = P.vz = 0; if (!Number.isFinite(P.x) || !Number.isFinite(P.z)) placeOnRoad(0, 1); P.y = groundAt(P.x, P.z, 1e4); }
  if (CW.m !== 'w') { const g0 = groundAt(P.x, P.z, P.y + 0.5); if (P.y < g0 - 0.05) P.y = g0; }
  else if (CW.wall) { const q = CW.wall.q; P.y = Math.min(P.y, q[4]); }
  if (CW.m !== 'w' && OC_EARTH(P.x) && P.y < -3.5 && groundAt(P.x, P.z, P.y + 0.5) < -3.5) { CW.wetT += dt; if (CW.wetT > 1.5) { CW.wetT = 0; respawn(false); return; } } else CW.wetT = 0;   /* in the sea (a leap, a pier): back to the road, as a car */
  CW.lx = P.x; CW.lz = P.z;
  P.vf = CW.m === 'w' ? CW.v : CW.m === 'g' ? CW.v : P.vx * fx0 + P.vz * fz0; P.odo += Math.abs(P.vf) * dt; P.grounded = CW.m !== 'a'; P.air = false; P.gy = CW.m === 'w' ? P.y : groundAt(P.x, P.z, P.y + 0.5);
  P.surf = 0; P.waterT = 0; P.onHC = false; P.drift = P.slip = 0; P.boosting = P.hover = P.burn = false; P.steer = 0; P.yawR = 0;
}
{ const _sp = stepPlayer; stepPlayer = function (dt) {
  if (!isCw() || SIT.on || (CAS.on && CAS.want) || inSpace(P.x)) return _sp(dt);
  try { cwStep(dt); } catch (e) { if (CW.errs++ < 4) console.error('crawler', e); CW.m = 'g'; CW.wall = null; }
}; }
function cwPose() { if (!isCw() || CAR.foot) return; CW.pit = clamp(CW.pit, -0.2, Math.PI / 2 + 0.01); playerMesh.position.set(P.x, P.y, P.z); playerMesh.rotation.set(CW.pit, P.heading, 0); }
function cwPoseStep(dt) { const want = CW.m === 'w' ? Math.PI / 2 : CW.m === 'a' ? clamp(-P.vy * 0.015, -0.2, 0.2) : 0; CW.pit += (want - CW.pit) * (1 - Math.exp(-9 * dt)); }
{ const _ns = netSend; netSend = function () { try { cwPose(); } catch (e) { /* the pose is cosmetic */ } return _ns(); }; }
/* the camera: a chase camera for something this size (17 m back, 8 m up); first person from the head */
const _cwC = new T.Vector3(), _cwE = new T.Vector3(), _cwF = new T.Vector3();
{ const _uc = updateCamera; updateCamera = function (dt, t) {
  const mine = isCw() && !CAR.foot && started && !inSpace(P.x), snap = camSnap; if (mine) _cwC.copy(camPos);
  _uc(dt, t); if (!mine) return;
  try {
    if (camMode === 2) { playerMesh.updateMatrixWorld(true); _cwE.set(0, 7.9, -3.9); playerMesh.localToWorld(_cwE); _cwF.set(0, -0.12, -1).applyQuaternion(playerMesh.quaternion);
      camPos.copy(_cwE); camera.position.copy(_cwE); camera.lookAt(_cwE.x + _cwF.x * 30, _cwE.y + _cwF.y * 30, _cwE.z + _cwF.z * 30); }
    else { const fx = -Math.sin(P.heading), fz = -Math.cos(P.heading), d = camMode ? 28 : 17, h = camMode ? 13 : 8;
      want.set(P.x - fx * d, P.y + h, P.z - fz * d); look.set(P.x + fx * 8, P.y + 4.5, P.z + fz * 8);
      if (snap || !CW.camOk || _cwC.distanceTo(want) > 90) camPos.copy(want); else { camPos.copy(_cwC); const k = 1 - Math.exp(-dt * 5.5); camPos.x += (want.x - camPos.x) * k; camPos.z += (want.z - camPos.z) * k; camPos.y += (want.y - camPos.y) * (1 - Math.exp(-dt * 4)); }
      CW.camOk = true; const floor = Math.max(groundAt(camPos.x, camPos.z, camPos.y), 0) + 1.1; if (camPos.y < floor) camPos.y = floor;
      { const y0 = P.y; P.y += 4; try { camWalls(); } finally { P.y = y0; } }
      camera.position.copy(camPos); if (shake > 0.001) { camera.position.x += (Math.random() - 0.5) * shake * 0.7; camera.position.y += (Math.random() - 0.5) * shake * 0.5; } camera.lookAt(look); }
    sky.position.copy(camera.position); water.position.set(camera.position.x, 0, camera.position.z);
  } catch (e) { if (CW.errs++ < 4) console.error('crawler', e); }
}; }
/* in and out: off a wall it drops to the foot first; getting back in starts on the ground */
{ const _go = getOut; getOut = function (force) {
  if (isCw() && !CAR.foot && CW.m === 'w' && CW.wall) { const W = CW.wall; P.x += W.nx * (CWR + 0.4); P.z += W.nz * (CWR + 0.4); P.y = groundAt(P.x, P.z, P.y + 0.5); CW.m = 'g'; CW.wall = null; CW.v = 0; P.vx = P.vy = P.vz = 0; CW.pit = 0; P.pitch = P.roll = 0; cwPose(); }
  if (isCw() && !CAR.foot) { P.pitch = P.roll = 0; CW.pit = 0; }
  return _go(force); }; }
{ const _sc = setCar; setCar = function (i) { const r = _sc(i); try { CW.m = 'g'; CW.wall = null; CW.v = 0; CW.pit = 0; CW.lx = null; const d = isCw() ? 1 : 0;   /* the 'riding it' flag, written inside the lock (the ledger is money-like) */
  if (cwRd().drv !== d) cwLocked(() => { const R = cwRd(); if (R.drv === d || (!d && localStorage.getItem(CWK) == null)) return { ok: true }; R.drv = d; cwWr(R); return { ok: true }; }); } catch (e) { /* the car is set */ } return r; }; }
{ const _re = rcEnter; rcEnter = function (ro, rid, ti) { if (isCw() && !CAR.foot) { toast('The crawler cannot race: take a road car'); return false; } return _re(ro, rid, ti); }; }   /* it walks over buildings: no street races, */
{ const _ge = gxCanEnter; gxCanEnter = function (now) { if (isCw() && !CAR.foot) return 'The crawler cannot race: take a road car'; return _ge(now); }; }   /* and no Grand Prix */
const cwReset = () => { CW.m = 'g'; CW.wall = null; CW.v = 0; CW.pit = 0; CW.lx = null; CW.wetT = 0; CW.smooth = 0; };
{ const _rs = respawn; respawn = function (b) { if (isCw()) cwReset(); return _rs(b); }; }   /* respawn, travel and the road snap start on the ground, level */
{ const _tp = teleport; teleport = function (x, z, h) { if (isCw()) cwReset(); return _tp(x, z, h); }; }
{ const _pr = placeOnRoad; placeOnRoad = function (z, d) { if (isCw()) cwReset(); return _pr(z, d); }; }
{ const _dm = damage; damage = function (d) { return _dm(isCw() && !CAR.foot && d > 0 && d < 5000 ? d * 0.5 : d); }; }   /* alien armour: half damage */
/* the chest cannon: the bazooka's rocket from the chest, one every 3 s */
function cwFire() {
  if (!isCw() || CAR.foot || !started || HP.dead > 0 || CW.gun > 0) return false; CW.gun = CWGUN; CW.shots++; playerMesh.updateMatrixWorld(true);
  _cwE.set(0, 6.05, -5.4); playerMesh.localToWorld(_cwE); _cwF.set(0, -0.05, -1).applyQuaternion(playerMesh.quaternion).normalize();
  launchRocket(_cwE.x, _cwE.y, _cwE.z, _cwF.x, _cwF.y, _cwF.z); shake = Math.min(1, shake + 0.3); personSound(P.x, P.z, 0.6, 200); return true;
}
/* ── the hangar (and the crawler waiting there) ── */
function cwHangarBuild() {
  if (CW.hangar) return; const s = cwSiteBase(), b = new GB(), y = groundAt(s.x, s.z, 1e4), con = C('#8a8a84'), dk = C('#2c2f33'), earth = C('#5e5238'), amb = C('#ffb02a'), red = C('#c8261e'), yel = C('#e8c22a');
  const g = new T.Group(); g.position.set(s.x, y, s.z); g.rotation.y = s.yaw;
  b.box(-11, 11, -1.5, 0.15, -9, 13, con);                                                                                                 /* the apron */
  b.hex([[-9, 0, -2], [9, 0, -2], [9, 0, 8], [-9, 0, 8], [-7.5, 7.5, -1.2], [7.5, 7.5, -1.2], [7.5, 6.2, 8], [-7.5, 6.2, 8]], earth);       /* the earth-covered bunker */
  b.box(-6.4, 6.4, 0, 6.8, -2.3, -1.9, dk); b.box(-6.8, 6.8, 6.8, 7.3, -2.4, -1.7, con); for (let k = -3; k <= 3; k++) b.box(k * 1.8 - 0.06, k * 1.8 + 0.06, 0.3, 6.6, -2.36, -2.3, C('#3a3e44'));   /* the blast door */
  for (const sx of [-1, 1]) { b.box(sx * 7.2 - 0.3, sx * 7.2 + 0.3, 0, 7.4, -2.5, -1.7, con); b.box(sx * 7.2 - 0.35, sx * 7.2 + 0.35, 7.4, 7.9, -2.55, -1.65, amb); }
  for (let k = 0; k < 9; k++) b.box(-8 + k * 2, -7 + k * 2, 0.16, 0.18, -9, -8.4, k % 2 ? yel : dk);                                       /* hazard stripe */
  b.box(-0.9, 0.9, 0.16, 0.18, -8, -3, yel); b.box(-3.5, 3.5, 0.16, 0.18, -6.5, -6.1, red);
  const m = new T.Mesh(b.geo(), propMat); m.castShadow = m.receiveShadow = false; g.add(m); m.visible = true; g.visible = false; scene.add(g); CW.hangar = g;
}
function cwDraw() {
  cwHangarBuild(); const s = cwSite(), cam = camera.position, near = started && OC_EARTH(cam.x) && !s.ext;
  CW.hangar.visible = near && Math.hypot(cam.x - CW.site0.x, cam.z - CW.site0.z) < 500;
  const R = cwRd(), k = R.mk && R.mk.st === 'built' ? R.mk : null, show = !!k && started && OC_EARTH(cam.x) && Math.hypot(cam.x - s.ax, cam.z - s.az) < 420;
  if (show && !CW.disp) { CW.disp = makeCar('crawler', CWCAR.color, false); }
  if (CW.disp) { CW.disp.visible = show; if (show && CW.dispId !== k.id + (s.ext ? 'x' : '')) { CW.dispId = k.id + (s.ext ? 'x' : ''); CW.disp.position.set(s.ax, groundAt(s.ax, s.az, 1e4), s.az); CW.disp.rotation.set(0, s.yaw + Math.PI, 0); }
    if (show) cwLegs(CW.disp, 0, 1 / 30); }
}
/* ── the map: the hangar, once you hold an artifact or a crawler waits there ── */
function cwMapDraw(g, k, labels) {
  const s = cwSite(), R = cwRd(), on = R.mk && R.mk.st === 'built'; g.fillStyle = on ? '#ff2618' : '#c9a0ff'; g.beginPath(); g.arc(mpx(s.ax), mpy(s.az), 5 / k, 0, TAU); g.fill();
  if (labels) { g.font = (12 / k) + 'px sans-serif'; g.fillText(on ? 'Your crawler (hangar)' : 'Hidden hangar', mpx(s.ax) + 7 / k, mpy(s.az)); }
}
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (CW.ready && (MAPW || fiOut3()) && (haulList('ufo').length || cwRd().mk)) cwMapDraw(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
/* ── the Haul panel: a Crawler section (assemble, then sell or keep) ── */
function cwSecSig(now) { const R = cwRd(); return JSON.stringify([Math.floor(now / 30000), MONEY.v, R.mk, R.done, R.used.length, haulList('ufo').map(q => q.id), cwAtSite(), nmOpen(), CW.busy, UNL[CWCAR.id] ? 1 : 0, cwCanLock()]); }
function cwSecDraw() {
  const body = $('fiBody'); if (!FI.pan || !body || FI.mode !== 'bag') return; const now = cwNow(), R = cwRd(); CW.secSig = cwSecSig(now);
  const old = $('cwSec'), sec = document.createElement('div'); sec.id = 'cwSec'; sec.className = 'cwSec';
  const add = (cls, txt) => { const el = document.createElement('div'); el.className = cls; el.textContent = txt; sec.appendChild(el); return el; };
  add('fiH', 'Alien tech · the crawler');
  if (!cwCanLock() && cwShared()) add('fiI', 'The deal is closed here: ' + CWNOLOCK + '.');
  const U = cwUsed(), sets = UFSETS.map((S, s) => S.n + ' ' + cwHeld(s, U).size + '/5').join(' · '), at = cwAtSite(), k = R.mk && R.mk.st === 'built' ? R.mk : null;
  add('fiI', 'Artifact sets: ' + sets + '. Five pieces of one set build a six-legged alien crawler at the hidden hangar by the UFO Crash Site (' + $$(CWFEE) + ' to assemble).');
  if (!at) add('fiI cwSt', 'You are not at the hangar (the purple dot on the map).');
  const row = document.createElement('div'); row.className = 'fiRow'; sec.appendChild(row); const btn = (t, fn, cls, dis) => row.appendChild(fiBtn(t, () => cwAct(fn), cls, dis || CW.busy));
  if (k) { const t = cwTier(R, now), g = t.id ? cwGovPay(t.id, k.val) : 0, n = t.id ? cwNmPay(t.id, k.val) : 0;
    add('fiI cwSt', 'A crawler (' + UFSETS[k.set].n + ') waits in the hangar. ' + (t.why ? 'Selling: ' + t.why + '.' : 'Government: ' + $$(g) + ', safe. Night market: up to ' + $$(n) + ', after dark, and the buyer may short-pay you or be a sting.'));
    const wg = cwDecideWhy(R, now, 'gov'), wn = cwDecideWhy(R, now, 'nm'), wk = cwDecideWhy(R, now, 'keep');
    btn('Sell to the government' + (g ? ' · ' + $$(g) : ''), () => cwSell('gov'), '', !!wg); btn('Night market' + (n ? ' · up to ' + $$(n) : ''), () => cwSell('nm'), 'sec', !!wn); btn('Keep it (Garage)', cwKeep, 'sec', !!wk);
    const why = wg && wn && wk ? wg : ''; if (why) add('fiI', why); else if (wn && !wg) add('fiI', 'Night market: ' + wn); }
  else { const why = cwBuildWhy(R, now); btn('Assemble the crawler · ' + $$(CWFEE), cwAssemble, '', !!why || MONEY.v < CWFEE); if (why) add('fiI', why);
    if (R.mk) add('fiI', 'Your last crawler: ' + (R.mk.st === 'kept' ? 'kept, in the Garage' : R.mk.st === 'seized' ? 'seized in a sting' : 'sold for ' + $$(R.mk.pay)) + '.'); }
  if (UNL[CWCAR.id]) add('fiI cwOwn', 'You keep a Starhull Crawler: pick it in the Garage.');
  const gn = $('gnSec'); if (old) old.replaceWith(sec); else if (gn && gn.parentNode === body) body.insertBefore(sec, gn); else body.appendChild(sec);   /* above the galleon section (its end stays at the end) */
}
function cwAct(fn) { if (CW.busy || !started) return; CW.busy = true; Promise.resolve(fn()).then(r => { CW.busy = false; CW.last = r; CW.secSig = ''; FI.sig = ''; if (FI.pan) fiPanDraw(); return r; }, () => { CW.busy = false; }); }
{ const _pd = fiPanDraw; fiPanDraw = function () { const r = _pd(); try { if (FI.pan && FI.mode === 'bag' && !$('cwSec')) cwSecDraw(); } catch (e) { if (CW.errs++ < 4) console.error('crawler', e); } return r; }; }
/* spent pieces: not sold again, not counted as a set (another tab or an older dd-haul may still list them) */
{ const _hs = haulSellAt; haulSellAt = function (id, mult, where) { try { if (cwUsed().has(id)) return 0; } catch (e) { /* the sale goes on */ } return _hs(id, mult, where); }; HAUL.haulSellAt = (id, m, w) => haulSellAt(id, m, w); }
{ const _uh = ufHeld; ufHeld = function (s) { const m = _uh(s); try { const U = cwUsed(); if (!U.size) return m; let bad = false; for (const id of m.values()) if (U.has(id)) bad = true; return bad ? cwHeld(s, U) : m; } catch (e) { return m; } }; }
/* ── prompt, HUD, touch pad ── */
const cwBlocked = () => { try { return bzBusy() || BZ.pan || fiBusy(); } catch (e) { return true; } };
const CWPANEL = '[role=dialog],[data-dock],[data-modal],#cas,#shop,#hack,#mineUI,#atkUI,#orb,#map,#travel,#tvRemote,#morph';   /* the UI layer's own panel list */
function cwPanelOn() {                                            /* a panel or menu is open: the cannon and the leap stay quiet (its buttons take X, A and taps) */
  if (FI.pan || mapOpen || MM.on || SHOP.on || CAS.on || HACK.on || ORB.on || cwBlocked()) return true;
  for (const e of document.querySelectorAll(CWPANEL)) if (e.id !== 'plBar' && e.id !== 'tvFrame' && !e.hidden && e.getClientRects().length) return true; return false;
}
function cwPrompt() {
  let act = null; if (started && !mapOpen && !cwBlocked() && !FI.pan && cwAtSite()) { const R = cwRd(); act = { t: R.mk && R.mk.st === 'built' ? 'Your crawler · sell or keep' : 'Hidden hangar · alien tech' }; }
  CW.act = act; const b = $('cwP'); b.hidden = !act; if (act) { const t = act.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; }
}
function cwDo() { if (!CW.act) return false; HAUL.panel(true, 'bag'); setTimeout(() => { try { const s = $('cwSec'); if (s) { s.scrollIntoView({ block: 'nearest' }); const L = fiFoc(), i = L.findIndex(q => s.contains(q)); if (i >= 0) { FI.fi = i - 1; fiFocus(1); } } } catch (e) { /* focus is optional */ } }, 0); return true; }
function cwHud() {
  const h = $('cwHud'); let t = ''; if (started && isCw() && !CAR.foot && !mapOpen) { if (CW.m === 'w') t = 'Climbing · ' + (touchMode ? 'Gas or stick up, Brake down, Leap jumps off' : 'W up, S down, Space jumps off'); else if (CW.m === 'a') t = 'Leaping'; }
  h.hidden = !t; if (t && h.textContent !== t) h.textContent = t;
}
function cwPadPlace() {                                           /* the two touch buttons: the first spot near the pad that covers nothing else (as the jet's) */
  const pad = $('cwPad'), show = touchMode && isCw() && !CAR.foot && started && HP.dead <= 0 && !CAS.on && !SHOP.on && !MM.on;
  if (pad.hidden === show) pad.hidden = !show; if (!show) { CW.padKey = ''; return; }
  $('tCwF').classList.toggle('off', CW.gun > 0); const key = innerWidth + 'x' + innerHeight; if (key === CW.padKey) return;
  const obs = []; const add = el => { if (el && el.getClientRects().length) { const r = el.getBoundingClientRect(); if (r.width && r.height) obs.push(r); } };
  for (const id of ['stick', 'thr', 'tExit', 'tMorph', 'mini', 'qbar', 'vit']) add($(id)); add(document.querySelector('.speed')); for (const b of document.querySelectorAll('#pad button')) add(b);
  let pl = 1e9, pt = 1e9, pr = 0, pb = 0; for (const b of document.querySelectorAll('#pad button')) { if (!b.getClientRects().length) continue; const r = b.getBoundingClientRect(); pl = Math.min(pl, r.left); pt = Math.min(pt, r.top); pr = Math.max(pr, r.right); pb = Math.max(pb, r.bottom); }
  if (pl > innerWidth) { pl = innerWidth - 16; pr = innerWidth - 16; pt = innerHeight - 16; pb = innerHeight - 16; }
  const B = 52, G = 8, cand = [[2, 1, pr - (2 * B + G), pt - B - 10], [1, 2, pl - B - 10, pb - (2 * B + G)], [2, 1, pl - (2 * B + G) - 10, pb - B], [1, 2, pr - B, pt - (2 * B + G) - 10]];
  { let ct = pt; for (let k = 0; k < 3; k++) for (const o of obs) if (o.right > pl - 110 && o.top < ct && o.bottom > ct - 60) ct = o.top; cand.push([2, 1, pr - (2 * B + G), ct - B - 10], [1, 2, pr - B, ct - (2 * B + G) - 10], [2, 1, pl - (2 * B + G) - 10, ct - B - 10]); }
  let pick = cand[0];
  for (const c of cand) { const w = c[0] * B + (c[0] - 1) * G, h = c[1] * B + (c[1] - 1) * G, x = c[2], y = c[3];
    if (x < 8 || y < 56 || x + w > innerWidth - 8 || y + h > innerHeight - 4) continue; if (obs.some(o => x < o.right + 4 && x + w > o.left - 4 && y < o.bottom + 4 && y + h > o.top - 4)) continue; pick = c; break; }
  pad.style.gridTemplateColumns = 'repeat(' + pick[0] + ',' + B + 'px)'; pad.style.left = Math.round(pick[2]) + 'px'; pad.style.top = Math.round(pick[3]) + 'px'; CW.padKey = key;
}
function cwKeysShow() { const on = isCw() && !CAR.foot; if (CW.keysOn === on) return; CW.keysOn = on; for (const el of document.querySelectorAll('.cw-only')) el.hidden = !on; }
/* ── what we hook (reassignment only) ── */
{ const _mh = msHorn; msHorn = function () { if (CW.act || performance.now() - CW.padT < 400) return; return _mh(); }; }
{ const _ri = readInput; readInput = function (dt) {              /* the pad: D-pad up at the hangar opens the panel; X in the crawler fires the cannon */
  if (!CW.ready || !started) return _ri(dt);
  const gp = gpPick(); if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !CW.gpPrev[i];
    if (!FI.pan && CW.act && ed(12)) { cwDo(); CW.padT = performance.now(); gpPrev[12] = true; try { FI.gpPrev[12] = true; OC.gpPrev[12] = true; } catch (e) { /* optional */ } }
    if (isCw() && !CAR.foot && ed(2) && !cwPanelOn()) CW.fireReq = true;
    CW.gpPrev = gp.buttons.map((q, i) => B(i)); } else CW.gpPrev = [];
  const r = _ri(dt); if (isCw() && !CAR.foot && touch.sy && !MM.on && !SHOP.on && !CAS.on) { inp.thr = Math.max(inp.thr, touch.sy); inp.brk = Math.max(inp.brk, -touch.sy); }   /* touch: the stick walks and climbs it too (as on foot) */
  return r;
}; }
{ const _nu = netUpdate; netUpdate = function (dt) { _nu(dt); try { for (const r of NET.rem.values()) { if (r.carId !== CWCAR.id || !r.mesh || !r.mesh.userData.cw || !r.init) continue;
  _cwF.set(0, 0, -1).applyQuaternion(r.quat); const sp = r.sv.length(), sg = r.sv.dot(_cwF) < -0.3 ? -1 : 1; cwLegs(r.mesh, sp > 0.3 ? sp * sg : 0, dt); r.tag.position.y = r.pos.y + 10.2; } } catch (e) { if (CW.errs++ < 4) console.error('crawler', e); } }; }
function cwFrame(dt) {
  if (!started) { $('cwP').hidden = true; $('cwHud').hidden = true; $('cwPad').hidden = true; return; } CW.ready = true; CW.age += dt;
  if (CW.gun > 0) CW.gun = Math.max(0, CW.gun - dt); if (CW.fireReq) { CW.fireReq = false; if (!cwPanelOn()) cwFire(); }
  if (isCw() && !CAR.foot) { cwPoseStep(dt); cwPose(); P.pitch = P.roll = 0; const tr = CW.m === 'g' ? inp.steer : 0; cwLegs(playerModel, CW.m === 'a' ? 0 : P.vf, dt, tr); const U = playerModel.userData.cw; if (U && CW.smooth) { U.sm += CW.smooth; CW.smooth = 0; U.sm = clamp(U.sm, -4, 4); } }
  if (PARK && PARK.car === CWCAR && PARK.model.userData.cw) cwLegs(PARK.model, 0, dt);
  cwPrompt(); cwHud(); cwDraw(); cwPadPlace(); cwKeysShow();
  if (FI.pan && FI.mode === 'bag') { CW.secT -= dt; if (!$('cwSec')) cwSecDraw(); else if (CW.secT <= 0) { CW.secT = 0.5; if (cwSecSig(cwNow()) !== CW.secSig) cwSecDraw(); } }
}
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { cwFrame(dt); } catch (e) { if (CW.errs++ < 4) console.error('crawler', e); } }; }
addEventListener('storage', e => { if (e.key === CWK) { CW.mem = e.newValue; CW.secSig = ''; CW.dispId = ''; } });
/* ── DOM ── */
function cwCard() { const el = CW.card; if (!el) return; const own = !!UNL[CWCAR.id]; el.classList.toggle('locked', !own); el.setAttribute('aria-disabled', !own);
  el.innerHTML = own ? '<b><i style="background:#ff2618"></i>Starhull Crawler</b><small>' + CWCAR.blurb + '</small>' : '<b><i style="background:#2a3038"></i>Starhull Crawler</b><small>Assemble a full UFO artifact set at the hidden hangar, then keep the crawler.</small>'; }
{ const css = document.createElement('style'); css.id = 'cwCss';
  css.textContent = '#cwP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#fff;background:#8a3fd0;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}#cwP[hidden],#cwHud[hidden]{display:none}html.menuOn #cwP{display:none!important}'
    + '#cwHud{position:fixed;left:50%;top:calc(var(--uiHudB,96px) + 8px);transform:translateX(-50%);max-width:calc(100vw - 32px);box-sizing:border-box;font:600 13px var(--display);letter-spacing:.06em;text-transform:uppercase;color:#ffd9d4;background:rgba(14,22,30,.85);border:1px solid #ff2618;border-radius:6px;padding:4px 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;z-index:9}'
    + '#cwSec{display:flex;flex-direction:column;gap:5px;border-top:1px solid rgba(201,160,255,.35);padding-top:6px;margin-top:2px}#cwSec .cwSt{color:#d9b8ff;font-weight:600}#cwSec .cwOwn{color:#ff8a7a}'
    + '#cwPad{display:none}.is-touch #cwPad:not([hidden]){display:grid;position:fixed;z-index:4;gap:8px;pointer-events:none}html.uiPanel #cwPad{display:none!important}'
    + '#cwPad button{width:52px;height:52px;padding:0;border-radius:50%;background:rgba(10,14,20,.42);border:1px solid rgba(255,38,24,.6);color:#ffb0a6;font:600 10px var(--display,system-ui);letter-spacing:.04em;text-transform:uppercase;pointer-events:auto;touch-action:none;box-shadow:0 2px 8px rgba(0,0,0,.25)}'
    + '#cwPad button.on{background:rgba(255,38,24,.35);transform:scale(.92)}#cwPad button.off{opacity:.5}'
    + '@media (orientation:portrait){.is-touch #cwP{bottom:auto;top:30%;font-size:15px}}@media (max-height:520px){#cwHud{font-size:12px;padding:3px 10px}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<button id="cwP" type="button" data-touch-ctl hidden>Hidden hangar</button>'); add('<div id="cwHud" hidden></div>');
  add('<div id="cwPad" role="group" aria-label="Crawler" hidden><button id="tCwJ" type="button" aria-label="Leap">Leap</button><button id="tCwF" type="button" aria-label="Chest cannon">Cannon</button></div>');
  $('cwP').addEventListener('click', ev => { ev.stopPropagation(); cwDo(); ev.currentTarget.blur(); });
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $('cwP').addEventListener(ev, e => e.stopPropagation(), { passive: true });
  $('tCwJ').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (cwPanelOn()) return; CW.leapReq = true; if (auto && started) setAuto(false); });
  $('tCwF').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!cwPanelOn()) CW.fireReq = true; });
  for (const id of ['tCwJ', 'tCwF']) $(id).addEventListener('contextmenu', e => e.preventDefault());
  const box = $('cars'); if (box) { const el = document.createElement('button'); el.type = 'button'; el.className = 'car'; el.id = 'car-' + CWCAR.id; el.dataset.i = CWI; el.setAttribute('role', 'radio');
    el.addEventListener('click', () => { if (!UNL[CWCAR.id]) toast('Assemble a full UFO artifact set at the hidden hangar, then keep the crawler'); else if (started && HP.carT > 0) toast('New car in ' + Math.ceil(HP.carT) + ' s'); else setCar(CWI); }); box.appendChild(el); CW.card = el; cwCard(); }
  const ref = document.querySelector('.keys'); if (ref) for (const [k, txt] of [['X', 'Crawler: chest cannon'], ['Space', 'Crawler: leap (walk into a wall to climb it, S climbs down)']]) {
    const b = document.createElement('b'); b.className = 'cw-only'; b.hidden = true; b.textContent = k; const s = document.createElement('span'); s.className = 'cw-only'; s.hidden = true; s.textContent = txt; ref.append(b, s); }
}
addEventListener('keydown', e => {                                /* capture: F at the hangar opens the panel; X in the crawler fires */
  if (e.target && e.target.tagName === 'INPUT') return; if (!started || FI.pan || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyF' && CW.act) { e.preventDefault(); e.stopImmediatePropagation(); cwDo(); }
  else if (e.code === 'KeyX' && isCw() && !CAR.foot && !cwPanelOn()) { e.preventDefault(); cwFire(); }
}, true);
{ const R = cwRd(); if (R.drv && UNL[CWCAR.id]) { try { setCar(CWI); } catch (e) { /* back in the last car */ } } }   /* a reload puts you back in the crawler if you were riding it */
window.__mech = { CW, CWK, CWCAR, CWI, CWFEE, CWGOV, CWXV, CWNM, CWNMMAX, CWPART, CWSTING, CWPARTP, CWWK, CWW0, CWCOOL, CWGUN, CWSTEP, CWR,
  cwNow, cwWk, cwRd, cwWr, cwLocked, cwUsed, cwHeld, cwSetFor, cwSite, cwSiteBase, cwSetSite, setSite: fn => cwSetSite(fn), cwAtSite, cwTier, cwGovPay, cwNmPay, cwBuyer, cwBuildWhy, cwDecideWhy,
  cwAssemble, cwSell, cwKeep, cwModel, cwLegs, cwBoxAt, cwFace, cwStep, cwPose, cwFire, cwPanelOn, cwDraw, cwHangarBuild, cwSecDraw, cwPrompt, cwDo, cwBlocked, cwCard, cwPadPlace, cwMapDraw,
  haulSellAt: (id, m, w) => haulSellAt(id, m, w), ufHeld: s => ufHeld(s), isCw,
  D: { car: () => CAR, CARS, mesh: () => playerMesh, model: () => playerModel, park: () => PARK, respawn: t => respawn(t), teleport: (x, z, h) => teleport(x, z, h), cam: () => camera.position, rem: () => NET.rem, rockets: () => ROCKETS.length, getIn: () => getIn(), shadows: o => { let n = 0; o.traverse(c => { if (c.castShadow) n++; }); return n; } } };
