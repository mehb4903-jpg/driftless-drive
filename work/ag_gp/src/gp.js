/* ── V130 Coast Grand Prix (agent ag_gp, FUTURE phase 6 step 1) ──
   A weekly championship on the coast highway: North Beach to South Harbour, 5.4 km, through downtown on the main avenue (27 gates).
   1. Schedule (a pure function of the shared clock NET.now, so every player agrees): a round every 2 h on the even UTC hours (84 a week), each OPEN for
      30 min (start your run in the first 27 min), settled 36 min after it opens. The week runs Monday 00:00 UTC to Monday 00:00 UTC.
   2. The field is ten seeded pro drivers. A pro's time in round k is a pure function of k (their pace × a seeded ±3%), so the round order of the pros, the
      bet results and the pros' championship totals are the same on every device. You race their times (ghost cars show where they are). Other players'
      times and points arrive by presence and are shown, never paid on (no human can move another's payout).
   3. Money (device-local, MONEY-LIKE 'dd-gp', paid once by id, written first, then the cash): entry $15,000 a round ('e:k'), at most 8 starts a week;
      round purse P1 $40k, P2 $25k, P3 $15k, P4 $8k, P5 $5k ('r:k'); points 25-18-15-12-10-8-6-4-2-1; your best 5 rounds count; each pro counts the best 5
      of their 6 seeded nominated rounds. Week end ('w:week', claimable for 4 weeks): champion $600k + the GP Trophy car, P2 $250k, P3 $100k.
      Bets on which pro is fastest in the next round: open 90 min before it opens, close when it opens, odds from the seeded field less a 10% house cut,
      at most $5,000 a round, paid once by 'b:id'. No refund after an entry (a reload mid-run is a DNF, so no free retries).
      Every dd-gp write runs inside the Web Lock 'dd-stocks' (the market's: one cash step at a time across tabs) on a fresh read with dd-cash adopted
      first; storage shared but no Web Locks, or a failed lock request: refused. A clock 2 min behind the ledger's 'seen' moves no money. Nothing is written when the page hides.
   4. Tie-ins while a round is open: the stands near the start and finish count it as a race crowd (bzRaceLive), the food truck draws a Grand Prix crowd
      there (ftCrowd), owned billboards earn a sponsor premium (bzBonus, capped by the core) and unsold boards carry the Grand Prix ads in the open window and the 45 min before it (mlBoardText,
      never over a player's ad). Grandstands, gantries and a crowd at both ends (2 draw calls near them), ghost pros during your run (+1).
   Presence: gx = [week % 1e4, best-5 points, round % 1e5, your time in 0.1 s] (≤ 40 B), sent only when you have points or a time this round.
   Controls: '.' (Period), the Grand Prix menu button, controller LB + RB together in a road car (unused there: on foot it is the emote menu, in the jet hover); in the panel arrows / D-pad move, Enter / A press, X cycles the
   bet amount, Esc / '.' / B or Close close it. Tests: window.__gp. */
const GXK = 'dd-gp', GXH = 3600000, GXSLOT = 2 * GXH, GXOPEN = 30 * 60000, GXLAST = 27 * 60000, GXSET = 36 * 60000, GXWK = 7 * 24 * GXH, GXW0 = 4 * 24 * GXH,
  GXFEE = 15000, GXPURSE = [40000, 25000, 15000, 8000, 5000], GXPTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0], GXSTARTS = 8, GXBEST = 5, GXNOM = 6,
  GXPOT = [600000, 250000, 100000], GXBETS = [500, 1000, 2500, 5000], GXBETCAP = 5000, GXBETWK = 25000, GXODDMAX = 10, GXBETOPEN = 90 * 60000, GXCUT = 0.1, GXBACK = 120000, GXKEEPW = 4,
  GXCAP = 999999999, GXPAIDN = 400, GXRESN = 200;
const GXPRO = [{ n: 'Rhea Calder', v: 48.6, c: '#e2483a' }, { n: 'Tomas Vey', v: 48.3, c: '#35c9ff' }, { n: 'Ines Marlow', v: 48.0, c: '#f2c230' }, { n: 'Kofi Brand', v: 47.7, c: '#7ee04b' },
  { n: 'Sasha Teller', v: 47.4, c: '#a77bff' }, { n: 'Dario Fenn', v: 47.1, c: '#ff8a3d' }, { n: 'Mei Halloran', v: 46.8, c: '#ff6fd0' }, { n: 'Otto Grieve', v: 46.5, c: '#e9e6dc' },
  { n: 'Lena Ostrow', v: 46.2, c: '#4fbf8a' }, { n: 'Jules Parrish', v: 45.9, c: '#5c8bff' }];
const GXR = { id: 'gxc', n: 'Coast Grand Prix', loop: 0, laps: 1, w: 10, hw: [-2420, 3000] };
const GXCAR = { id: 'gptrophy', name: 'GP Trophy', type: 'sport', color: '#e2b33c', look: { liv: 'gold' }, accel: 17, vmax: 70, grip: 10.2, driftGrip: 1.2, offDrag: 0.5, mass: 0.95,
  secret: true, hidden: true, blurb: 'The Coast Grand Prix champion\'s car. Only won, never sold.' };
CARS.push(GXCAR); const GXI = CARS.length - 1;
const GXS = { pan: false, ready: false, mem: null, run: null, busy: false, setT: 2, setBusy: false, uiT: 0, sig: '', fi: 0, foc: '', bq: 1, gpPrev: [], padT: -1e9, errs: 0, why: '',
  acc: {}, accT: 0, flT: 10, auto: 0, frz: null, lx: null, lz: null, cdT: 0, mesh: null, crowd: null, ghost: null, last: null, card: null, toasted: new Set(), age: 0 };
const gxNow = () => NET.now();
const gxK = t => Math.floor(t / GXSLOT);                          /* the round (slot) at time t */
const gxWk = t => Math.floor((t - GXW0) / GXWK);                  /* the week at time t (Monday 00:00 UTC) */
const gxWkOfK = k => gxWk(k * GXSLOT);
const gxWkStart = w => w * GXWK + GXW0;
const gxNo = k => k - gxK(gxWkStart(gxWkOfK(k))) + 1;              /* round number in its week, 1..84 */
const gxOpen = t => t - gxK(t) * GXSLOT < GXOPEN;
const gxI = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const gxDur = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60 ? (m % 60) + ' min' : '') : m + ' min'; };
const gxFmt = ms => { const t = Math.max(0, ms) / 1000; return Math.floor(t / 60) + ':' + (t % 60).toFixed(2).padStart(5, '0'); };
/* ── the course and the seeded field ── */
function gxRoute() { return rcBuild(GXR); }
let GXTT = null;                                                  /* course time (s) at the speed profile capped at v, for v = 30..62 m/s in 0.1 steps */
function gxProT(v) {                                              /* the time (ms, to 10 ms) to drive the course at the speed profile capped at v */
  if (!GXTT) { const R = gxRoute(); GXTT = new Float64Array(321); for (let n = 0; n <= 320; n++) { const c = 30 + n / 10; let s = 0; for (let i = 1; i < R.S.length; i++) s += (R.S[i] - R.S[i - 1]) / Math.max(5, Math.min(R.V[i], c)); GXTT[n] = s; } }
  const f = clamp((v - 30) * 10, 0, 319.999), i = Math.floor(f); return Math.round((GXTT[i] + (GXTT[i + 1] - GXTT[i]) * (f - i)) * 100) * 10;
}
const gxForm = (w, j) => 1 + 0.05 * (rnd2(w, 8050 + j) - 0.5);    /* a pro's form this week (±2.5%) */
const gxProV = (k, j) => GXPRO[j].v * gxForm(gxWkOfK(k), j) * (1 + 0.10 * (rnd2(k, 8100 + j) - 0.5));   /* and on the day (±5%) */
const GXFC = new Map();
function gxField(k) { let f = GXFC.get(k); if (f) return f; f = GXPRO.map((p, j) => ({ j, n: p.n, t: gxProT(gxProV(k, j)) })).sort((a, b) => a.t - b.t || a.j - b.j); if (GXFC.size > 600) GXFC.clear(); GXFC.set(k, f); return f; }   /* the pros, fastest first */
function gxProPts(k) { const f = gxField(k), o = new Array(GXPRO.length).fill(0); f.forEach((q, i) => { o[q.j] = GXPTS[i]; }); return o; }
function gxNom(w, j) { const out = []; for (let n = 0; out.length < GXNOM && n < 60; n++) { const r = Math.floor(rnd2(w * 16 + j, 8200 + n) * 84); if (!out.includes(r)) out.push(r); } return out.sort((a, b) => a - b); }
const gxBest = L => L.slice().sort((a, b) => b - a).slice(0, GXBEST);
const gxSum = L => L.reduce((a, b) => a + b, 0);
function gxProTable(w, now) {                                     /* [{ j, n, pts, best }] from the nominated rounds settled by now */
  const k0 = gxK(gxWkStart(w)); return GXPRO.map((p, j) => { const L = []; for (const r of gxNom(w, j)) { const k = k0 + r; if (k * GXSLOT + GXSET <= now) L.push(gxProPts(k)[j]); }
    const best = gxBest(L); return { j, n: p.n, pts: gxSum(best), best }; });
}
const gxCmp = (a, b) => { if (a.pts !== b.pts) return b.pts - a.pts; for (let i = 0; i < GXBEST; i++) { const x = a.best[i] || 0, y = b.best[i] || 0; if (x !== y) return y - x; } return 0; };
const GXOC = new Map();
function gxOdds(k) {                                              /* the chance each pro is fastest in round k (seeded draws, the same everywhere), less the house's cut */
  const wk0 = gxWkOfK(k); let o = GXOC.get(wk0); if (o) return o.slice(); const N = 400, w = new Array(GXPRO.length).fill(0), wk = gxWkOfK(k), vv = GXPRO.map((p, j) => p.v * gxForm(wk, j));
  for (let s = 0; s < N; s++) { let bi = 0, bt = 1e18; for (let j = 0; j < GXPRO.length; j++) { const t = gxProT(vv[j] * (1 + 0.10 * (rnd2(s, 8300 + j) - 0.5))); if (t < bt) { bt = t; bi = j; } } w[bi]++; }
  o = w.map(c => clamp(Math.floor((1 - GXCUT) / Math.max(1, c) * N * 100) / 100, 1.05, GXODDMAX)); if (GXOC.size > 20) GXOC.clear(); GXOC.set(wk0, o); return o.slice();
}
/* ── the ledger (always read fresh) ── */
function gxRd() {                                                 /* MONEY-LIKE, device-local */
  let o = null; try { const s = localStorage.getItem(GXK); if (s != null) o = JSON.parse(s); } catch (e) { o = null; } if (!o && GXS.mem) { try { o = JSON.parse(GXS.mem); } catch (e) { o = null; } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const A = v => Array.isArray(v) ? v : [];
  const out = { v: 1, ent: [], res: [], bets: [], paid: [], wp: [], seen: 0, fee: 0, won: 0, bt: 0, bw: [0, 0], log: [] };
  for (const e of A(o.ent)) if (e && gxI(e.k, 0, 1e9) && !out.ent.some(q => q.k === e.k)) out.ent.push({ k: e.k, at: Number.isFinite(e.at) ? e.at : 0, car: typeof e.car === 'string' ? e.car.slice(0, 16) : '',
    vm: gxI(e.vm, 0, 2000) ? e.vm : 0, sp: A(e.sp).filter(x => gxI(x, 1, 3.6e6)).slice(0, 64), ft: gxI(e.ft, 0, 3.6e6) ? e.ft : 0, dq: e.dq ? 1 : 0 });
  out.ent = out.ent.slice(-6);
  for (const r of A(o.res)) if (Array.isArray(r) && r.length === 5 && gxI(r[0], 0, 1e9) && gxI(r[1], 0, 99) && gxI(r[2], 0, 25) && gxI(r[3], 0, 1e6) && gxI(r[4], 0, 3.6e6)) out.res.push(r.slice());
  out.res = out.res.slice(-GXRESN);
  for (const b of A(o.bets)) if (b && typeof b.id === 'string' && /^[0-9a-z]{4,12}$/.test(b.id) && gxI(b.k, 0, 1e9) && gxI(b.on, 0, GXPRO.length - 1) && gxI(b.amt, 1, GXBETCAP) && Number.isFinite(b.odds) && b.odds >= 1 && b.odds <= 20) out.bets.push({ id: b.id, k: b.k, on: b.on, amt: b.amt, odds: b.odds });
  out.bets = out.bets.slice(-30);
  if (Array.isArray(o.bw) && o.bw.length === 2 && gxI(o.bw[0], 0, 1e7) && gxI(o.bw[1], 0, GXBETWK)) out.bw = o.bw.slice();   /* [week, staked that week]: the weekly bet cap */
  out.paid = A(o.paid).filter(x => typeof x === 'string' && /^[erwb]:[0-9a-z]{1,12}$/.test(x)).slice(-GXPAIDN);
  for (const r of A(o.wp)) if (Array.isArray(r) && r.length === 3 && r.every(Number.isInteger)) out.wp.push(r.slice()); out.wp = out.wp.slice(-20);
  for (const f of ['seen', 'fee', 'won', 'bt']) out[f] = Number.isFinite(o[f]) ? clamp(Math.round(o[f]), f === 'bt' ? -1e12 : 0, f === 'seen' ? 9e15 : 1e12) : 0;
  for (const a of A(o.log)) if (Array.isArray(a) && a.length === 2 && Number.isFinite(a[0]) && typeof a[1] === 'string') out.log.push([a[0], a[1].slice(0, 100)]);
  out.log = out.log.slice(-10); return out;
}
function gxWr(o) { o.paid = o.paid.slice(-GXPAIDN); o.res = o.res.slice(-GXRESN); o.log = o.log.slice(-10); const s = JSON.stringify(o); GXS.mem = s; try { localStorage.setItem(GXK, s); } catch (e) { /* memory keeps it */ } GXS.sig = ''; }
const gxLog = (R, t) => { R.log.push([gxNow(), t]); R.log = R.log.slice(-10); };
const gxRid = () => (Math.floor(Math.random() * 2176782336)).toString(36).padStart(6, '0');
function gxShared() { try { void localStorage.length; return true; } catch (e) { return false; } }
const gxCanLock = () => { try { return !!(navigator.locks && navigator.locks.request); } catch (e) { return false; } };
const GXNOLOCK = 'this browser has no Web Locks, so the Grand Prix takes no money here (two tabs could otherwise pay twice)';
function gxLocked(fn) {                                           /* one money step at a time across tabs (the market's Web Lock, as V129 skLocked); fn runs once, or never */
  return new Promise(res => { let ran = false; const go = () => { if (ran) return null; ran = true; let r; try { r = fn(); } catch (e) { r = { ok: false, why: 'error' }; if (GXS.errs++ < 4) console.error('gp', e); } res(r); return null; };
    const no = why => { if (ran) return; ran = true; GXS.why = why; res({ ok: false, pay: 0, why }); };
    if (!gxShared()) { go(); return; }
    if (!gxCanLock()) { no(GXNOLOCK); return; }
    try { navigator.locks.request('dd-stocks', go).catch(() => no('the Grand Prix lock failed: try again')); } catch (e) { no('the Grand Prix lock failed: try again'); } });
}
const gxCash = () => skCash();                                    /* adopt the stored dd-cash before any money moves (V129) */
const gxStarts = (R, w) => new Set(R.ent.filter(e => gxWkOfK(e.k) === w).map(e => e.k).concat(R.res.filter(r => gxWkOfK(r[0]) === w).map(r => r[0]))).size;
const gxMyPts = (R, w) => gxBest(R.res.filter(r => gxWkOfK(r[0]) === w).map(r => r[2]));
/* ── entering a round ── */
function gxCanEnter(now) {                                        /* '' or why not */
  const k = gxK(now); if (!gxOpen(now)) return 'The next round opens in ' + gxDur((k + 1) * GXSLOT - now);
  if (now - k * GXSLOT >= GXLAST) return 'Starts for round ' + gxNo(k) + ' have closed';
  if (CAR.foot || !rcGroundCar(CAR)) return 'Get in a road car first';
  if (HP.dead > 0 || MC.vic || MC.mo || MC.ctl) return 'Not now';
  try { if (rcLoad().ent) return 'You are in a street race'; } catch (e) { /* races optional */ }
  try { if (jbLoad().run) return 'Finish your job first'; } catch (e) { /* jobs optional */ }
  if (GXS.run && !GXS.run.done) return 'You are racing'; return '';
}
function gxEnter() {
  const why0 = gxCanEnter(gxNow()); if (why0) return Promise.resolve({ ok: false, why: why0 });
  return gxLocked(() => { const now = gxNow(), k = gxK(now), w = gxWkOfK(k), R = gxRd(), why = gxCanEnter(now); if (why) return { ok: false, why };
    if (now < R.seen - GXBACK) return { ok: false, why: 'your clock is behind the Grand Prix ledger' };
    if (R.paid.includes('e:' + k) || R.ent.some(e => e.k === k) || R.res.some(r => r[0] === k)) return { ok: false, why: 'you have raced round ' + gxNo(k) + ' already' };
    if (gxStarts(R, w) >= GXSTARTS) return { ok: false, why: 'you have used your ' + GXSTARTS + ' starts this week' };
    if (gxCash() < GXFEE) return { ok: false, why: 'not enough cash for the ' + $$(GXFEE) + ' entry' };
    R.ent.push({ k, at: now, car: CAR.id, vm: Math.round(clamp((CAR.vmax || 0) * 10, 0, 2000)), sp: [], ft: 0, dq: 0 }); R.paid.push('e:' + k); R.fee += GXFEE; R.seen = Math.max(R.seen, now);
    gxLog(R, 'Entered round ' + gxNo(k) + ' (' + $$(GXFEE) + ')'); gxWr(R);   /* the entry is saved, then the fee leaves */
    addCash(-GXFEE); return { ok: true, k }; }).then(r => { if (r && r.ok) gxStart(r.k); else if (r && r.why) toast('Grand Prix: ' + r.why); return r; });
}
function gxStart(k) {                                             /* onto the grid: 3 s held, then green */
  const R = gxRoute(), sl = rcSlot(R, 0); if (auto) setAuto(false); if (GXS.pan) gxPanel(false);
  teleport(sl.x, sl.z, sl.h); GXS.frz = sl; GXS.lx = sl.x; GXS.lz = sl.z;
  GXS.run = { k, p: 0, sp: [], ft: 0, dq: 0, el: 0, cd: 3, go: false, car: CAR.id, vm: CAR.vmax || 0, done: false, as: undefined, rs: 0 };
  toast('Coast Grand Prix round ' + gxNo(k) + ': on the grid');
}
function gxSaveRun(M) {                                           /* the finish (or the DNF) into the entry; nothing is paid until the round settles */
  return gxLocked(() => { const R = gxRd(), e = R.ent.find(q => q.k === M.k); if (!e || e.ft || e.dq) return { ok: false };
    if (M.ft) { e.ft = M.ft; e.sp = M.sp.slice(0, 64); e.car = M.car; e.vm = Math.round(clamp(M.vm * 10, 0, 2000)); } else e.dq = 1; gxWr(R); return { ok: true }; });
}
function gxSeg(cx, cz, ax, az, bx, bz) {                        /* gate to the path driven this frame (a fast car at a low frame rate cannot skip a gate) */
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, t = L2 > 1e-6 ? clamp(((cx - ax) * dx + (cz - az) * dz) / L2, 0, 1) : 0; return Math.hypot(cx - ax - dx * t, cz - az - dz * t);
}
function gxRun(dt) {
  const M = GXS.run; if (!M || M.done) { GXS.frz = null; return; } const R = gxRoute(), now = gxNow();
  if (M.cd > 0) { M.cd -= dt; if (GXS.frz) { P.x = GXS.frz.x; P.z = GXS.frz.z; P.heading = GXS.frz.h; P.vx = P.vz = 0; if (auto) setAuto(false); }
    if (M.cd <= 0) { M.go = true; GXS.frz = null; GXS.cdT = 1.2; GXS.lx = P.x; GXS.lz = P.z; M.car = CAR.id; M.vm = CAR.vmax || 0; } return; }
  if (M.ft || M.dq) return; M.el += dt;
  const why = now > M.k * GXSLOT + GXSET - 30000 ? 'Time is up: DNF' : HP.dead > 0 ? 'Wrecked: out of the Grand Prix' : CAR.foot ? 'You left your car: DNF' : !jbGround() || CAR.id !== M.car ? 'Not in that: DNF'
    : MC.vic || MC.mo || MC.ctl ? 'DNF' : GXS.lx !== null && Math.hypot(P.x - GXS.lx, P.z - GXS.lz) > 80 && !M.rs ? 'You left the course: DNF' : '';
  const ax = GXS.lx === null ? P.x : GXS.lx, az = GXS.lz === null ? P.z : GXS.lz; GXS.lx = P.x; GXS.lz = P.z; M.rs = 0;
  if (why) { M.dq = 1; M.done = true; toast(why); gxSaveRun(M); return; }
  const c = R.cps[M.p]; if (c && gxSeg(c.x, c.z, ax, az, P.x, P.z) < RCRAD) { const t = Math.max(Math.round(M.el * 1000), (M.sp[M.sp.length - 1] || 0) + 1); M.sp.push(t); M.p++;
    if (M.p >= R.cps.length) { M.ft = t; M.done = true; const f = gxField(M.k), pos = f.filter(q => q.t < t).length + 1;
      toast('Finished in ' + gxFmt(t) + ' · provisional P' + pos + ' · results ' + gxDur(M.k * GXSLOT + GXSET - now) + ' from now'); gxSaveRun(M); } }
}
function gxAutoDrive(dt) {                                        /* test hook: drive the course at GXS.auto m/s (the checks still apply) */
  const M = GXS.run; if (!GXS.auto || !M || !M.go || M.done) return; const R = gxRoute();
  M.as = M.as === undefined ? rcProg(R, M.p, P.x, P.z) : M.as; M.as += GXS.auto * dt; const q = rcAt(R, M.as, 0);
  P.x = q[0]; P.z = q[1]; P.heading = q[2]; P.vx = -Math.sin(q[2]) * GXS.auto; P.vz = -Math.cos(q[2]) * GXS.auto; P.y = groundAt(q[0], q[1], P.y + 4) + 0.05;
}
/* ── settling: rounds, bets and weeks, once each by id; the ids are saved before the cash moves ── */
function gxPlace(e, k) {                                          /* -> [pos (0 = DNF), pts, purse] */
  const R = gxRoute(); if (!e.ft || e.dq || !rcCheck(R, e.sp, e.ft, e.car, e.vm)) return [0, 0, 0];
  const pos = gxField(k).filter(q => q.t < e.ft).length + 1; return [pos, GXPTS[pos - 1] || 0, GXPURSE[pos - 1] || 0];
}
function gxWeekRank(R, w) {                                       /* your final place in week w (0 = no points) */
  const best = gxMyPts(R, w), me = { pts: gxSum(best), best }; if (!me.pts) return 0;
  return gxProTable(w, gxWkStart(w + 1)).filter(p => gxCmp(p, me) < 0).length + 1;
}
function gxSettleNow() {
  return gxLocked(() => {
    const now = gxNow(), R = gxRd(); if (now < R.seen - GXBACK) return { pay: 0, why: 'clock' }; let pay = 0, ch = false, trophy = false; const lines = [];
    for (const e of R.ent.slice()) { if (now < e.k * GXSLOT + GXSET) continue; R.ent = R.ent.filter(q => q.k !== e.k); ch = true; const id = 'r:' + e.k; if (R.paid.includes(id)) continue;
      const [pos, pts, purse] = gxPlace(e, e.k); R.paid.push(id); R.res.push([e.k, pos, pts, purse, e.ft && !e.dq ? e.ft : 0]); R.won += purse; pay += purse;
      const t = 'Round ' + gxNo(e.k) + ': ' + (pos ? 'P' + pos + ' · ' + pts + ' pts' + (purse ? ' · ' + $$(purse) : '') : 'DNF'); gxLog(R, t); lines.push(t); }
    for (const b of R.bets.slice()) { if (now < b.k * GXSLOT + GXSET) continue; R.bets = R.bets.filter(q => q.id !== b.id); ch = true; const id = 'b:' + b.id; if (R.paid.includes(id)) continue;
      const win = gxField(b.k)[0].j === b.on, amt = win ? Math.round(b.amt * b.odds) : 0; R.paid.push(id); R.bt += amt; pay += amt;
      const t = GXPRO[b.on].n + (win ? ' was fastest: your bet pays ' + $$(amt) : ' was beaten: bet lost') + ' (round ' + gxNo(b.k) + ')'; gxLog(R, t); lines.push(t); }
    const cw = gxWk(now), ws = new Set(R.res.map(r => gxWkOfK(r[0])));
    for (const w of [...ws].sort((a, b) => a - b)) { if (w >= cw || w < cw - GXKEEPW || R.ent.some(e => gxWkOfK(e.k) === w)) continue; const id = 'w:' + w; if (R.paid.includes(id)) continue;
      const pos = gxWeekRank(R, w), amt = pos >= 1 && pos <= GXPOT.length ? GXPOT[pos - 1] : 0; R.paid.push(id); R.wp.push([w, pos, amt]); R.won += amt; pay += amt; ch = true; if (pos === 1) trophy = true;
      const t = 'Championship (week of ' + new Date(gxWkStart(w)).toISOString().slice(0, 10) + '): ' + (pos ? 'P' + pos : 'no points') + (amt ? ' · ' + $$(amt) : '') + (pos === 1 ? ' · the GP Trophy' : ''); gxLog(R, t); lines.push(t); }
    if (!ch) return { pay: 0 };
    if (pay > 0 && gxCash() + pay > GXCAP) return { pay: 0, why: 'cap' };
    R.seen = Math.max(R.seen, now); gxWr(R);                       /* the ledger first, then the cash */
    if (pay > 0) addCash(pay); if (trophy) { try { unlock(GXCAR.id); } catch (e) { /* the money stands */ } gxCard(); }
    if (lines.length) toast(lines[lines.length - 1]); return { pay, lines };
  });
}
/* ── bets on the next round ── */
function gxBetRound(now) { const k = gxK(now) + 1, a = k * GXSLOT; return a - now <= GXBETOPEN && a > now ? k : -1; }
function gxBet(on, amt) {
  return gxLocked(() => { const now = gxNow(), k = gxBetRound(now), R = gxRd(); amt = Math.round(amt);
    if (k < 0) return { ok: false, why: 'bets open 90 min before a round and close when it opens' };
    if (!gxI(on, 0, GXPRO.length - 1) || !GXBETS.includes(amt)) return { ok: false, why: 'bad bet' };
    if (now < R.seen - GXBACK) return { ok: false, why: 'your clock is behind the Grand Prix ledger' };
    const sum = R.bets.filter(b => b.k === k).reduce((a, b) => a + b.amt, 0); if (sum + amt > GXBETCAP) return { ok: false, why: 'bets on one round are capped at ' + $$(GXBETCAP) };
    const bw = gxWkOfK(k), wst = R.bw[0] === bw ? R.bw[1] : 0; if (wst + amt > GXBETWK) return { ok: false, why: 'bets are capped at ' + $$(GXBETWK) + ' a week' };
    if (gxCash() < amt) return { ok: false, why: 'not enough cash' };
    const b = { id: gxRid(), k, on, amt, odds: gxOdds(k)[on] }; R.bets.push(b); R.bw = [bw, wst + amt]; R.bt -= amt; R.seen = Math.max(R.seen, now);
    gxLog(R, $$(amt) + ' on ' + GXPRO[on].n + ' at ×' + b.odds.toFixed(2) + ' (round ' + gxNo(k) + ')'); gxWr(R); addCash(-amt); return { ok: true, b }; })
    .then(r => { if (r && r.ok) toast($$(r.b.amt) + ' on ' + GXPRO[r.b.on].n + ' at ×' + r.b.odds.toFixed(2)); else if (r && r.why) toast('Bet refused: ' + r.why); GXS.sig = ''; return r; });
}
/* ── presence: gx = [week % 1e4, points, round % 1e5, time in 0.1 s] ── */
function gxOut() {
  try { const now = gxNow(), R = gxRd(), w = gxWk(now), k = gxK(now), pts = gxSum(gxMyPts(R, w)), M = GXS.run, e = R.ent.find(q => q.k === k);
    const ft = M && M.k === k && M.ft ? M.ft : e && e.ft ? e.ft : 0; if (!pts && !ft) return null;
    return [((w % 10000) + 10000) % 10000, clamp(pts, 0, 125), k % 100000, clamp(Math.round(ft / 100), 0, 36000)]; } catch (e) { return null; }
}
function gxPeers() {                                              /* display only: sanitized, never paid on */
  const out = [], now = gxNow(), w = gxWk(now) % 10000, k = gxK(now) % 100000, R = gxRoute(), minD = Math.ceil(R.lc / (78 * RCUPG * RCSLACK) * 10);
  for (const r of NET.rem.values()) { if (!r.init || !r.pres) continue; const q = r.pres.gx; if (!Array.isArray(q) || q.length !== 4 || !q.every(Number.isInteger)) continue;
    if (q[0] !== w || !gxI(q[1], 0, 125) || !gxI(q[2], 0, 99999) || !gxI(q[3], 0, 36000)) continue;
    out.push({ id: String(r.id).slice(0, 24), n: String(r.name || 'Driver').replace(/[^\w .'!&-]/g, '').slice(0, 16) || 'Driver', pts: q[1], ft: q[2] === k && q[3] >= minD ? q[3] * 100 : 0 }); if (out.length >= 8) break; }
  return out;
}
{ const _ns = netSend; let rr = null, px = null; netSend = function () { const r = NET.room; if (!r) return _ns(); try { if (rr !== r) { rr = r; px = Object.create(r, { presence: { value: o => { const v = gxOut(); if (v) o.gx = v; return r.presence(o); } } }); } NET.room = px; } catch (e) { return _ns(); } try { return _ns(); } finally { if (NET.room === px) NET.room = r; } }; }
/* ── the world: grandstands, gantries and a crowd at both ends; ghost pros and the next checkpoint during your run ── */
function gxEnds() { const R = gxRoute(); return [rcAt(R, 25, 0), rcAt(R, R.L - 25, 0)]; }
function gxBuild() {
  if (GXS.mesh) return; const R = gxRoute(), b = new GB(), st = C('#8a9098'), dk = C('#2b3038'), seat = C('#2f5fc8'), wh = C('#ecebe4'), bk = C('#16171a'), gold = C('#e2b33c'), ppl = [];
  const gy = (x, z) => groundAt(x, z, terrainH(x, z, 5) + 40);
  for (const s0 of [25, R.L - 25]) { const c = rcAt(R, s0, 0), h = c[2], fx = -Math.sin(h), fz = -Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
    for (const side of [1, -1]) { const lat = 24 * side, cx = c[0] + rx * lat, cz = c[1] + rz * lat, y = gy(cx, cz);   /* a 4-row grandstand each side, 36 m long */
      for (let row = 0; row < 4; row++) { const off = lat + side * row * 1.4, x = c[0] + rx * off, z = c[1] + rz * off; b.obox(x, y - 1, y + 0.6 + row * 0.8, z, fx, fz, 18, 0.7, row % 2 ? seat : dk);
        for (let i = 0; i < 18; i++) if (rnd2(i + row * 31, Math.round(s0) + side) < 0.8) { const a = -16 + i * 1.9; ppl.push([x + fx * a, y + 0.6 + row * 0.8 + 0.8, z + fz * a]); } }
      const bx = c[0] + rx * (lat + side * 6.5), bz = c[1] + rz * (lat + side * 6.5); b.obox(bx, y - 1, y + 5.2, bz, fx, fz, 18.4, 0.3, st); b.obox(bx, y + 5.2, y + 5.5, bz, fx, fz, 18.6, 3.6, wh); }
    const y0 = gy(c[0], c[1]);                                    /* the gantry over the road: posts at ±13 m, a checkered beam */
    for (const lat of [-13, 13]) b.obox(c[0] + rx * lat, y0 - 1, y0 + 7.6, c[1] + rz * lat, fx, fz, 0.35, 0.35, st);
    for (let i = 0; i < 14; i++) { const lat = -13 + i * 2 + 1; b.obox(c[0] + rx * lat, y0 + 6.6, y0 + 7.6, c[1] + rz * lat, rx, rz, 1, 0.3, (i % 2) ? wh : bk); }
    b.obox(c[0], y0 + 7.6, y0 + 8.4, c[1], rx, rz, 4, 0.25, gold); }
  const m = new T.Mesh(b.geo(), propMat); m.castShadow = m.receiveShadow = false; m.visible = false; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); GXS.mesh = m;
  const pal = ['#e2483a', '#35c9ff', '#f2c230', '#7ee04b', '#ff8a3d', '#ecebe4', '#a77bff', '#2f5fc8'], cr = new T.InstancedMesh(new T.BoxGeometry(0.55, 1.5, 0.45), new T.MeshLambertMaterial({ color: 0xffffff }), ppl.length), dm = new T.Object3D(), col = new T.Color();
  ppl.forEach((q, i) => { dm.position.set(q[0], q[1], q[2]); dm.rotation.set(0, rnd2(i, 77) * 6.28, 0); dm.updateMatrix(); cr.setMatrixAt(i, dm.matrix); col.set(pal[Math.floor(rnd2(i, 78) * pal.length)]); cr.setColorAt(i, col); });
  cr.instanceMatrix.needsUpdate = true; if (cr.instanceColor) cr.instanceColor.needsUpdate = true; cr.castShadow = cr.receiveShadow = false; cr.visible = false; cr.frustumCulled = false; scene.add(cr); GXS.crowd = cr;
  const g = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), GXPRO.length + 2);
  for (let i = 0; i < GXPRO.length + 2; i++) { col.set(i < GXPRO.length ? GXPRO[i].c : '#ffd23a'); g.setColorAt(i, col); } if (g.instanceColor) g.instanceColor.needsUpdate = true;
  g.castShadow = g.receiveShadow = false; g.visible = false; g.frustumCulled = false; scene.add(g); GXS.ghost = g;
}
function gxGhostS(k, j, el) {                                     /* where pro j is el seconds after the green light (along the course) */
  const R = gxRoute(), T0 = gxField(k).find(q => q.j === j).t / 1000; return Math.min(R.L, R.L * clamp(el / T0, 0, 1));
}
function gxDraw() {
  gxBuild(); const now = gxNow(), cam = camera.position, out = fiOut3(), E = gxEnds(); let near = 1e9; for (const q of E) near = Math.min(near, Math.hypot(q[0] - cam.x, q[1] - cam.z));
  GXS.mesh.visible = out && near < 900; GXS.crowd.visible = out && near < 500 && (gxOpen(now) || gxK(now + 15 * 60000) > gxK(now));
  const M = GXS.run, g = GXS.ghost; if (!M || M.done || !out) { g.visible = false; return; } const R = gxRoute(), dm = new T.Object3D();
  for (let j = 0; j < GXPRO.length; j++) { const s = M.go ? gxGhostS(M.k, j, M.el) : -9 - 7 * (j + 1 >> 1), q = rcAt(R, s, j % 2 ? 3 : -3); dm.position.set(q[0], groundAt(q[0], q[1], P.y + 4) + 0.7, q[1]); dm.rotation.set(0, q[2], 0); dm.scale.set(1.9, 1.2, 4.3); dm.updateMatrix(); g.setMatrixAt(j, dm.matrix); }
  const c = R.cps[Math.min(M.p, R.cps.length - 1)]; for (const [i, lat] of [[GXPRO.length, -11], [GXPRO.length + 1, 11]]) { const q = rcAt(R, c.s, lat); dm.position.set(q[0], groundAt(q[0], q[1], P.y + 4) + 4, q[1]); dm.rotation.set(0, 0, 0); dm.scale.set(0.6, 8, 0.6); dm.updateMatrix(); g.setMatrixAt(i, dm.matrix); }
  g.instanceMatrix.needsUpdate = true; g.visible = true;
}
/* ── tie-ins: stands, the food truck, billboards (live only while a round is open) ── */
{ const _rl = bzRaceLive; bzRaceLive = function () { const out = _rl(); try { if (started && gxOpen(gxNow())) { const R = gxRoute(); out.push(R.W[0], R.W[R.W.length - 1]); } } catch (e) { /* optional */ } return out; }; }
{ const _fc = ftCrowd; ftCrowd = function (x, z) { const c = _fc(x, z); try { if (gxOpen(gxNow()) && gxEnds().some(q => Math.hypot(q[0] - x, q[1] - z) < 200)) { c.m = Math.min(5, c.m + 1.5); c.why.push('Grand Prix crowd'); } } catch (e) { /* optional */ } return c; };
  Object.assign(window.__truck, { ftCrowd }); }
function gxBoard(now) {                                           /* the Grand Prix face on an unsold board: live while open, a countdown in the last 45 min */
  const k = gxK(now); if (gxOpen(now)) return { t1: 'COAST GRAND PRIX', t2: 'ROUND ' + gxNo(k) + ' LIVE · COAST HIGHWAY', bg: '#0d1418', fg: '#ffd23a' };
  const a = (k + 1) * GXSLOT; if (a - now <= 45 * 60000) return { t1: 'COAST GRAND PRIX', t2: 'ROUND ' + gxNo(k + 1) + ' IN ' + Math.max(1, Math.ceil((a - now) / 60000)) + ' MIN · BETS OPEN', bg: '#0d1418', fg: '#ffd23a' };
  return null;
}
{ const _bt = mlBoardText; mlBoardText = function (B, now, S, R) { const d = _bt(B, now, S, R); try { if (d && !(S && S.o && S.o[B.id]) && !/PLAYER BUSINESS/.test(d.t2)) { const g = gxBoard(now); if (g) return g; } } catch (e) { /* the board must draw */ } return d; };
  Object.assign(window.__mall2, { mlBoardText }); }
function gxSponsor(dt) {                                          /* owned billboards: a sponsor premium (+50% of the rate) while a round is open, through bzBonus (capped) */
  if ((GXS.accT -= dt) > 0) return; GXS.accT = 1; const now = gxNow(); if (!gxOpen(now)) return; let S; try { S = bzState(); } catch (e) { return; }
  for (const B of MLB) { const def = BZ.defs.get(B.id), o = S.o[B.id]; if (!def || !o) continue; GXS.acc[B.id] = (GXS.acc[B.id] || 0) + bzRate0(def, now) * BZLV[o.lv || 0] * 0.5 / 3600; }
  if ((GXS.flT -= 1) <= 0) { GXS.flT = 10; for (const id of Object.keys(GXS.acc)) { const a = Math.floor(GXS.acc[id]); if (a >= 1) { bzBonus(id, a); GXS.acc[id] -= a; } } }
}
/* ── map ── */
function gxMap(g, k, labels) {
  const R = gxRoute(); g.strokeStyle = 'rgba(255,210,58,.55)'; g.lineWidth = 3 / k; g.beginPath(); for (let i = 0; i < R.W.length; i += 4) { const X = mpx(R.W[i][0]), Y = mpy(R.W[i][1]); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } g.stroke();
  const pt = (q, txt) => { const X = mpx(q[0]), Y = mpy(q[1]); g.fillStyle = '#ffd23a'; g.fillRect(X - 5 / k, Y - 5 / k, 10 / k, 10 / k); if (labels) { g.font = (12 / k) + 'px sans-serif'; g.fillStyle = '#ffe9a8'; g.fillText(txt, X + 9 / k, Y + 4 / k); } };
  const E = [R.W[0], R.W[R.W.length - 1]]; pt(E[0], 'Coast Grand Prix · start'); pt(E[1], 'Grand Prix finish');
}
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (GXS.ready && (MAPW || fiOut3())) gxMap(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
/* ── the trophy car's garage card (the base builds its cards at boot, before this entry existed) ── */
function gxCard() { const el = GXS.card; if (!el) return; const own = !!UNL[GXCAR.id]; el.classList.toggle('locked', !own); el.setAttribute('aria-disabled', !own);
  el.innerHTML = own ? '<b><i style="background:#e2b33c"></i>GP Trophy</b><small>' + GXCAR.blurb + '</small>' : '<b><i style="background:#2a3038"></i>GP Trophy</b><small>Win the weekly Coast Grand Prix championship to unlock it.</small>'; }
/* ── the panel ── */
const _gxBz0 = bzBusy;                                            /* everything before us, the market included */
const gxBlocked = () => { try { return _gxBz0() || BZ.pan; } catch (e) { return true; } };
function gxPanel(on) {
  if (on && !GXS.pan && (gxBlocked() || !started)) return false;
  GXS.pan = !!on; $('gxPan').hidden = !on; GXS.sig = '';
  if (on) { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false; GXS.fi = 0; GXS.foc = ''; gxPanDraw(); }
  return GXS.pan;
}
function gxBtn(txt, fn, cls, dis, tag) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fiB' + (cls ? ' ' + cls : ''); b.textContent = txt; if (dis) b.disabled = true; if (tag) b.dataset.gx = tag;
  b.addEventListener('click', ev => { ev.stopPropagation(); fn(); GXS.sig = ''; gxPanDraw(); }); return b; }
const gxMk = (box, tag, cls, txt) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt !== undefined) el.textContent = txt; box.appendChild(el); return el; };
function gxAct(fn) { if (GXS.busy || !started) return; GXS.busy = true; GXS.sig = ''; Promise.resolve(fn()).then(r => { GXS.busy = false; GXS.last = r; GXS.sig = ''; if (GXS.pan) gxPanDraw(); return r; }, () => { GXS.busy = false; }); }
function gxPanDraw() {
  if (!GXS.pan) return; const now = gxNow(), k = gxK(now), w = gxWk(now), R = gxRd(), peers = GXS.peers || [], open = gxOpen(now), bk = gxBetRound(now), why = gxCanEnter(now), st = gxStarts(R, w);
  const sig = JSON.stringify([Math.floor(now / 30000), MONEY.v, R.ent, R.res.length, R.bets.length, R.paid.length, GXS.bq, GXS.busy, why, peers, GXS.run && [GXS.run.k, GXS.run.ft, GXS.run.dq]]);
  if (sig === GXS.sig) return; GXS.sig = sig; const box = $('gxB'); box.textContent = '';
  if (!gxCanLock() && gxShared()) gxMk(box, 'div', 'fiI', 'The Grand Prix is closed here: ' + GXNOLOCK + '.');
  gxMk(box, 'div', 'fiI', 'The coast highway, North Beach to South Harbour (5.4 km, 27 gates). A round every 2 hours on the even hour (UTC), open 30 minutes. Entry ' + $$(GXFEE) + ' · up to ' + GXSTARTS + ' starts a week · your best ' + GXBEST + ' rounds count. Purse P1 ' + $$(GXPURSE[0]) + ', P2 ' + $$(GXPURSE[1]) + ', P3 ' + $$(GXPURSE[2]) + ', P4 ' + $$(GXPURSE[3]) + ', P5 ' + $$(GXPURSE[4]) + '. Champion of the week: ' + $$(GXPOT[0]) + ' + the GP Trophy car; P2 ' + $$(GXPOT[1]) + ', P3 ' + $$(GXPOT[2]) + '.');
  gxMk(box, 'div', 'gxSum', (open ? 'Round ' + gxNo(k) + ' is OPEN · starts close in ' + gxDur(k * GXSLOT + GXLAST - now) : 'Round ' + gxNo(k + 1) + ' opens in ' + gxDur((k + 1) * GXSLOT - now)) + ' · starts used ' + st + '/' + GXSTARTS + ' · cash ' + $$(MONEY.v));
  const row = gxMk(box, 'div', 'fiRow gxGo'); row.appendChild(gxBtn(open ? 'Enter round ' + gxNo(k) + ' · ' + $$(GXFEE) : 'Not open yet', () => gxAct(gxEnter), '', !!why || GXS.busy || MONEY.v < GXFEE, 'enter'));
  if (why && open) gxMk(box, 'div', 'fiI', why);
  /* this round */
  const rk = open || now < k * GXSLOT + GXSET ? k : k, f = gxField(rk), mine = R.ent.find(e => e.k === rk) || null, M = GXS.run && GXS.run.k === rk ? GXS.run : null, myT = M && M.ft ? M.ft : mine && mine.ft ? mine.ft : 0;
  gxMk(box, 'div', 'mlH gxH', 'Round ' + gxNo(rk) + (now >= rk * GXSLOT + GXSET ? ' · final' : open ? ' · live' : ' · provisional'));
  const rows = f.map(q => ({ n: q.n, t: q.t })); if (myT) rows.push({ n: NET.name + ' (you)', t: myT, me: 1 }); for (const p of peers) if (p.ft) rows.push({ n: p.n + ' (player)', t: p.ft, pl: 1 });
  rows.sort((a, b) => a.t - b.t); const rl = gxMk(box, 'div', 'fiI gxT');
  rows.forEach((q, i) => { if (i < 6 || q.me || q.pl) gxMk(rl, 'div', q.me ? 'gxMe' : '', 'P' + (i + 1) + ' · ' + q.n + ' · ' + gxFmt(q.t)); });
  /* the championship */
  gxMk(box, 'div', 'mlH gxH', 'Championship · week of ' + new Date(gxWkStart(w)).toISOString().slice(0, 10));
  const tb = gxProTable(w, now).map(p => ({ n: p.n, pts: p.pts, best: p.best })), myB = gxMyPts(R, w); tb.push({ n: NET.name + ' (you)', pts: gxSum(myB), best: myB, me: 1 });
  tb.sort((a, b) => gxCmp(a, b) || (a.me ? -1 : b.me ? 1 : 0)); const cl = gxMk(box, 'div', 'fiI gxT');
  tb.forEach((q, i) => { if (i < 6 || q.me) gxMk(cl, 'div', q.me ? 'gxMe' : '', (i + 1) + '. ' + q.n + ' · ' + q.pts + ' pts'); });
  for (const p of peers) gxMk(cl, 'div', '', p.n + ' (player, their own count) · ' + p.pts + ' pts');
  /* bets */
  gxMk(box, 'div', 'mlH gxH', 'Bets · fastest pro');
  if (bk < 0) gxMk(box, 'div', 'fiI', 'Bets on round ' + gxNo(k + 1) + ' open ' + gxDur((k + 1) * GXSLOT - GXBETOPEN - now) + ' from now and close when it opens.');
  else { const od = gxOdds(bk), on = R.bets.filter(b => b.k === bk).reduce((a, b) => a + b.amt, 0), amt = GXBETS[GXS.bq], wst = R.bw[0] === gxWkOfK(bk) ? R.bw[1] : 0;
    gxMk(box, 'div', 'fiI', 'Round ' + gxNo(bk) + ' · closes in ' + gxDur(bk * GXSLOT - now) + ' · on it ' + $$(on) + ' of ' + $$(GXBETCAP) + ' · this week ' + $$(wst) + ' of ' + $$(GXBETWK) + ' · house cut 10%');
    const br = gxMk(box, 'div', 'fiRow gxBr'); br.appendChild(gxBtn('Stake ' + $$(amt), () => { GXS.bq = (GXS.bq + 1) % GXBETS.length; }, 'sec sm', false, 'stake'));
    GXPRO.forEach((p, j) => br.appendChild(gxBtn(p.n + ' ×' + od[j].toFixed(2), () => gxAct(() => gxBet(j, amt)), 'sm', GXS.busy || MONEY.v < amt || on + amt > GXBETCAP || wst + amt > GXBETWK, 'bet:' + j))); }
  if (R.bets.length) { const bl = gxMk(box, 'div', 'fiI gxT'); for (const b of R.bets) gxMk(bl, 'div', '', $$(b.amt) + ' on ' + GXPRO[b.on].n + ' ×' + b.odds.toFixed(2) + ' · round ' + gxNo(b.k)); }
  if (R.log.length) { gxMk(box, 'div', 'mlH gxH', 'Your Grand Prix'); const lg = gxMk(box, 'div', 'fiI gxT'); for (const e of R.log.slice(-5).reverse()) gxMk(lg, 'div', '', e[1]); }
  gxFocus(0);
}
function gxFocL() { return [...$('gxPan').querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null); }
function gxFocus(d) {
  const L = gxFocL(); if (!L.length) return; let i = GXS.foc ? L.findIndex(b => b.dataset.gx === GXS.foc) : -1; if (i < 0) i = Math.min(GXS.fi, L.length - 1);
  i = ((i + d) % L.length + L.length) % L.length; GXS.fi = i; GXS.foc = L[i].dataset.gx || ''; L.forEach((b, k) => b.classList.toggle('foc', k === i)); if (d) { try { L[i].scrollIntoView({ block: 'nearest' }); } catch (e) { /* optional */ } } }
function gxClick() { const b = gxFocL()[GXS.fi]; if (b) b.click(); }
/* ── HUD ── */
function gxHud(dt) {
  const M = GXS.run, hud = $('gxHud'), cd = $('gxCd'); let txt = '', big = '';
  if (M) GXS.doneT = M.done ? (GXS.doneT || 0) + dt : 0;
  if (M && !mapOpen && GXS.doneT < 8) { const R = gxRoute();
    if (M.cd > 0) { txt = 'Grand Prix round ' + gxNo(M.k) + ' · get ready'; big = String(Math.max(1, Math.ceil(M.cd))); }
    else { const t = M.ft || Math.round(M.el * 1000), f = gxField(M.k); let pos = 1; for (const q of f) if (M.ft ? q.t < M.ft : gxGhostS(M.k, q.j, M.el) > rcProg(R, M.p, P.x, P.z)) pos++;
      txt = (M.dq ? 'DNF' : 'P' + pos + '/' + (GXPRO.length + 1)) + ' · gate ' + Math.min(M.p, R.cps.length) + '/' + R.cps.length + ' · ' + gxFmt(t) + (M.ft ? ' · finished' : ''); } }
  if (GXS.cdT > 0) { GXS.cdT -= dt; big = 'GO'; }
  hud.hidden = !txt; if (txt && hud.textContent !== txt) hud.textContent = txt; cd.hidden = !big; if (big && cd.textContent !== big) cd.textContent = big;
}
/* ── what we hook (reassignment only) ── */
const gxRacing = () => !!(GXS.run && !GXS.run.done);
{ bzBusy = function () { return _gxBz0() || GXS.pan; }; Object.assign(window.__biz, { bzBusy }); }
{ const _fb = fiBusy; fiBusy = function () { return _fb() || GXS.pan; }; }
{ const _ub = ufBusy; ufBusy = function () { return _ub() || GXS.pan; }; }
{ const _ty = ftYield; ftYield = function () { return _ty() || GXS.pan || gxRacing(); }; Object.assign(window.__truck, { ftYield }); }
{ const _jf = jbFrame; jbFrame = function (dt) { const r = _jf(dt); try { if (GXS.pan || gxRacing()) { JB.act = null; $('jbP').hidden = true; } } catch (e) { /* jobs must run */ } return r; }; }
{ const _rf = rcFrame; rcFrame = function (dt) { const r = _rf(dt); try { if (GXS.pan || gxRacing()) { RC.act = null; const b = $('rcP'); if (b) b.hidden = true; } } catch (e) { /* races must run */ } return r; }; }
{ const _mh = msHorn; msHorn = function () { if (GXS.pan || performance.now() - GXS.padT < 400) return; return _mh(); }; }
{ const _me = msEmoMenu; msEmoMenu = function () { if (GXS.pan) return; return _me(); }; }
{ const _sp = skPanel; skPanel = function (on) { if (on && !SK.pan && (GXS.pan || gxRacing())) return false; return _sp(on); }; Object.assign(window.__stock, { skPanel }); }
{ const _rs = respawn; respawn = function (turnBack) { const M = GXS.run; if (M && M.go && !M.done && !turnBack) { const R = gxRoute(), c = M.p ? R.cps[M.p - 1] : rcSlot(R, 0), q = M.p ? rcAt(R, c.s, 0) : [c.x, c.z, c.h];
  teleport(q[0], q[1], q[2]); M.rs = 1; GXS.lx = P.x; GXS.lz = P.z; M.as = undefined; toast('Back to the last gate'); return; } return _rs(turnBack); }; }
function gxPadSync(now) { for (const o of [BZ, MLR, JB, UF, FT, SK]) { try { o.gpPrev = now.slice(); } catch (e) { /* optional */ } }
  try { if (window.__race) window.__race.RC.gpPrev = now.slice(); } catch (e) { /* optional */ } try { if (window.__mall2) window.__mall2.ML.gpPrev = now.slice(); } catch (e) { /* optional */ } }
{ const _ri = readInput; readInput = function (dt) {            /* the pad: LB + RB in a road car opens the Grand Prix; in the panel the D-pad moves, A presses, X the stake, B closes */
  if (!GXS.ready || !started) return _ri(dt);
  const was = GXS.pan, gp = gpPick(); let ate = false;
  if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !GXS.gpPrev[i];
    if (GXS.pan) { if (ed(12) || ed(14)) gxFocus(-1); if (ed(13) || ed(15)) gxFocus(1); if (ed(0)) gxClick(); if (ed(2)) { GXS.bq = (GXS.bq + 1) % GXBETS.length; GXS.sig = ''; gxPanDraw(); } if (ed(1)) gxPanel(false); }
    else if (((B(4) && ed(5)) || (B(5) && ed(4))) && rcGroundCar(CAR) && !gxBlocked()) {   /* road cars only: on foot LB+RB is the emote menu, the jet toggles hover with it */ gxPanel(true); GXS.padT = performance.now(); ate = true; }
    const now = gp.buttons.map((q, i) => B(i)); GXS.gpPrev = now;
    if (was || GXS.pan || ate) { for (let i = 0; i < now.length; i++) if (now[i]) gpPrev[i] = true; gxPadSync(now); }
  } else GXS.gpPrev = [];
  if (was || GXS.pan) { GP.pad = gp; inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; return; }
  _ri(dt); if (GXS.frz) inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0;
}; }
function gxFrame(dt) {
  if (!started) { $('gxHud').hidden = true; $('gxCd').hidden = true; return; } GXS.ready = true; GXS.age += dt;
  if (GXS.pan && gxBlocked()) gxPanel(false);
  if ((GXS.peerT = (GXS.peerT || 0) - dt) <= 0) { GXS.peerT = 1; GXS.peers = NET.room ? gxPeers() : []; }
  gxRun(dt); gxAutoDrive(dt);
  if ((GXS.setT -= dt) <= 0 && !GXS.setBusy) { GXS.setT = 5; GXS.setBusy = true; gxSettleNow().then(() => { GXS.setBusy = false; }, () => { GXS.setBusy = false; }); }
  gxSponsor(dt); gxDraw(); gxHud(dt);
  const now = gxNow(), k = gxK(now); if (gxOpen(now) && !GXS.toasted.has(k) && GXS.age > 3) { GXS.toasted.add(k); toast('Coast Grand Prix round ' + gxNo(k) + ' is open: press . or the Grand Prix menu'); }
  if (GXS.pan && (GXS.uiT -= dt) <= 0) { GXS.uiT = 0.5; gxPanDraw(); }
}
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { gxFrame(dt); } catch (e) { if (GXS.errs++ < 4) console.error('gp', e); } }; }
addEventListener('storage', e => { if (e.key === GXK) { GXS.mem = e.newValue; GXS.sig = ''; } });
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'gxCss';
  css.textContent = '#gxPan{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(560px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.95);border:1px solid #ffd23a;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif);scroll-padding-bottom:64px;overscroll-behavior:contain}#gxPan[hidden]{display:none}#gxPan .fiT{color:#ffd23a}#gxB{display:flex;flex-direction:column;gap:7px}'
    + '#gxPan .gxSum{font:600 12.5px var(--body,sans-serif);text-align:center;color:#ffd76a}#gxPan .mlH{font:700 13px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#ffd23a;margin-top:4px}#gxPan .gxT{text-align:left}#gxPan .gxT div{opacity:.92}#gxPan .gxMe{color:#7dffb0;font-weight:700}'
    + '#gxPan .gxBr{flex-wrap:wrap;gap:6px}#gxPan .fiB.sm{min-width:58px}#gxPan>.fiRow:last-child{position:sticky;bottom:-12px;margin:0 -12px -12px;padding:6px 0 8px;background:rgb(14,22,30);border-radius:0 0 10px 10px;z-index:1}'
    + '#gxHud{position:fixed;right:max(16px,env(safe-area-inset-right,0px));top:calc(140px + env(safe-area-inset-top,0px));font:600 13px var(--display);letter-spacing:.06em;text-transform:uppercase;color:#fff3c4;background:rgba(14,22,30,.85);border:1px solid #ffd23a;border-radius:6px;padding:4px 12px;white-space:nowrap;max-width:calc(100vw - 150px);overflow:hidden;pointer-events:none;z-index:9;box-sizing:border-box}#gxHud[hidden],#gxCd[hidden]{display:none}'
    + '#gxCd{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);font:700 88px var(--display);color:#ffd23a;text-shadow:0 4px 18px rgba(0,0,0,.6);pointer-events:none;z-index:9}'
    + '@media (max-height:520px){#gxPan{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);padding:8px;gap:5px}#gxPan>.fiRow:last-child{bottom:-8px;margin:0 -8px -8px;padding:4px 0 6px}#gxCd{font-size:64px}#gxHud{top:calc(96px + env(safe-area-inset-top,0px));font-size:12px}}'
    + '@media (max-height:360px){#gxB>.fiI:first-child{display:none}#gxPan .fiT{font-size:15px}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<div id="gxPan" data-dock role="dialog" aria-label="Coast Grand Prix" hidden><div class="fiT">Coast Grand Prix</div><div id="gxB"></div><div class="fiRow" id="gxRow"><button id="gxPx" class="fiB sec" type="button" data-gx="close">Close</button></div></div>');
  add('<div id="gxHud" hidden></div>'); add('<div id="gxCd" hidden></div>');
  $('gxPx').addEventListener('click', ev => { ev.stopPropagation(); gxPanel(false); });
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $('gxPan').addEventListener(ev, e => e.stopPropagation(), { passive: true });
  $('gxPan').addEventListener('touchmove', e => { for (let n = e.target; n && n.nodeType === 1; n = n.parentNode) { if (n.scrollHeight > n.clientHeight + 1) { const oy = getComputedStyle(n).overflowY; if (oy === 'auto' || oy === 'scroll') { e.stopPropagation(); return; } } if (n.id === 'gxPan') break; } }, { passive: true });
  const b = document.createElement('button'); b.id = 'bGp'; b.type = 'button'; b.textContent = 'Grand Prix'; $('tMenu').appendChild(b); b.addEventListener('click', ev => { if (GXS.pan) gxPanel(false); else if (started) gxPanel(true); ev.currentTarget.blur(); });
  const box = $('cars'); if (box) { const el = document.createElement('button'); el.type = 'button'; el.className = 'car'; el.id = 'car-' + GXCAR.id; el.dataset.i = GXI; el.setAttribute('role', 'radio');
    el.addEventListener('click', () => { if (!UNL[GXCAR.id]) toast('Win the weekly Coast Grand Prix championship to unlock it'); else if (started && HP.carT > 0) toast('New car in ' + Math.ceil(HP.carT) + ' s'); else setCar(GXI); }); box.appendChild(el); GXS.card = el; gxCard(); }
  const k = document.querySelector('.keys'); if (k) { const kb = document.createElement('b'), s = document.createElement('span'); kb.textContent = '.'; s.textContent = 'Coast Grand Prix (controller: LB + RB in a car)'; k.append(kb, s); }
}
addEventListener('keydown', e => {                                /* capture: the panel takes every key while open; '.' opens it */
  if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
  if (GXS.pan) { if (/^F\d+$/.test(c) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (c === 'Escape' || c === 'Period' || c === 'KeyF' || c === 'Backspace') gxPanel(false);
    else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(c)) gxFocus(-1); else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(c)) gxFocus(1);
    else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') gxClick();
    return; }
  if (!started) return;
  if (c === 'Period' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !gxBlocked()) { e.preventDefault(); gxPanel(true); }
}, true);
window.__gp = { GXS, GXK, GXR, GXPRO, GXCAR, GXI, GXSLOT, GXOPEN, GXLAST, GXSET, GXWK, GXW0, GXFEE, GXPURSE, GXPTS, GXSTARTS, GXBEST, GXPOT, GXBETS, GXBETCAP, GXBETWK, GXODDMAX, GXBETOPEN, GXCUT,
  gxNow, gxK, gxWk, gxWkOfK, gxWkStart, gxNo, gxOpen, gxRoute, gxProT, gxProV, gxField, gxProPts, gxNom, gxProTable, gxCmp, gxOdds, gxRd, gxWr, gxLocked, gxCanEnter, gxEnter, gxStart,
  gxSaveRun, gxRun, gxPlace, gxWeekRank, gxSettleNow, gxBetRound, gxBet, gxOut, gxPeers, gxEnds, gxBuild, gxDraw, gxBoard, gxSponsor, gxPanel, gxPanDraw, gxFocus, gxClick, gxBlocked, gxCard,
  gxMyPts, gxStarts, busyNow: () => ({ bz: bzBusy(), fi: fiBusy(), uf: ufBusy(), ft: ftYield() }) };
