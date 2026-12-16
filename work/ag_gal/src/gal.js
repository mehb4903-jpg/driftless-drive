/* ── V131 the sunken galleon (agent ag_gal, FUTURE phase 6 step 2) ──
   A treasure galleon lies on the sea floor off South Harbour (about 1 km out, 66 m down). She shows only in a galleon storm.
   1. Schedule (a pure function of the shared clock and the V123 weather schedule, so every player agrees): time is cut into 8 h cycles from epoch 0;
      each cycle has a seeded start offset (0 to 4 h, rnd2 on the cycle); the galleon storm is the first storm spell (wxSpell) that begins at or after
      that offset and before the cycle ends. No storm in that span: no galleon that cycle. A storm spell is 6 to 12 minutes. Where she lies moves a little
      each storm (seeded inside a 150 m circle, static terrain only), so the masts that break the surface are what you look for.
   2. To open her hold: an undug treasure map in your haul (all four fragments; the chart is spent when you open the hold), diving rank 10, and a salvage
      permit for that storm ($25,000, a sink, never refunded; sold in the Haul panel and at Bait & Tackle, only when you could use it).
   3. The dive: swim down to a chest and pry it open (F, D-pad up, or the button; 2.5 s, stay close). Gold is heavy: two chests a trip. Bring it up: it is
      banked when you surface. Black out, leave the water any other way, die or jump (teleport, respawn): the gold sinks back into the hold, unopened.
      Air is the normal V114 meter with the V125 tanks (below the tank's rating it drains twice as fast), so a rebreather is all but needed.
   4. Money (device-local, MONEY-LIKE 'dd-gal', paid once by id, the ledger written first, then the cash, inside the Web Lock 'dd-stocks' with dd-cash
      adopted first; storage shared but no Web Locks, or a failed lock request: refused; a clock 2 min behind 'seen' moves no money):
      - The Mother Lode (once per player, ever, claim 'F'): six chests, $100,000 (the captain's strongbox, with the legendary relic) + 5 × $60,000 = $400,000.
      - The weekly hoard (claim 'W' + week, Monday 00:00 UTC, at most one a week, and 72 h after your previous claim opened): six chests × $25,000 = $150,000,
        a fresh map each time; unbanked chests are lost when the week ends. Chests pay once by 'c:claim:i'; permits by 'p:storm'.
      - Worst case: $400k once, then $150k - $25k permit - the map a week. Nothing is written when the page hides.
   5. Hooks: window.__gal.relic() / relicId() (the legendary item for the future salvage lab: idf 0 = unidentified, GNREL has the lab's appraisal
      range), gnWindows(a, b) (galleon storms in a time range, for the volcano or the market), gnWin(c), gnCur(t), gnNext(t).
   Phone fix (V130 known issue): the UIP dock pass (freeRect) takes obstacle edges that lie below the screen (in desktop mode at 568 x 320 the menu
   column and the speedometer run off the bottom), so a docked panel got a max-height past the bottom of the screen and could not scroll to its end.
   gnClampDock() clamps every docked panel to the safe area right after each dock pass (a MutationObserver on data-ui-dock, plus a timer).
   Presence: none. Controls: no new key or menu button: the Haul panel (I, the Haul menu button, or the Bait & Tackle stall: D-pad up, then the D-pad
   and A) carries the galleon section; at a chest F, D-pad up or the prompt button. Tests: window.__gal. */
const GNK = 'dd-gal', GNH = 3600000, GNCYC = 8 * GNH, GNOFF = 4 * GNH, GNWK = 7 * 24 * GNH, GNW0 = 4 * 24 * GNH, GNCOOL = 72 * GNH, GNBACK = 120000,
  GNPERMIT = 25000, GNRANK = 10, GNCARRY = 2, GNPRY = 2.5, GNCIRC = 110, GNCAP = 999999999, GNPAIDN = 300;
const GNTIER = { F: { n: 'The Mother Lode', ch: [100000, 60000, 60000, 60000, 60000, 60000], rel: 1 }, W: { n: 'The weekly hoard', ch: [25000, 25000, 25000, 25000, 25000, 25000], rel: 0 } };
const GNCH = ['Captain\'s strongbox', 'Pay chest', 'Bullion chest', 'Coin chest', 'Plate chest', 'Gem casket'];
const GNCHL = [[0, 7.7, 13.6], [-1.4, 1.2, -9.5], [1.5, 1.2, -4.5], [-1.3, 1.2, 0.8], [1.4, 1.2, 5.5], [-0.6, 1.2, 10]];   /* chest spots in the ship's frame (bow at -z) */
const GNREL = [{ t: 'astrolabe', n: 'Astrolabe of the Drowned Fleet', lab: [250000, 600000] }, { t: 'crown', n: 'Storm-Queen\'s Crown', lab: [300000, 750000] },
  { t: 'compass', n: 'Kraken-Ivory Compass', lab: [250000, 600000] }, { t: 'reliquary', n: 'Black Pearl Reliquary', lab: [300000, 700000] },
  { t: 'figurehead', n: 'Gilded Figurehead Mask', lab: [200000, 550000] }, { t: 'sundisk', n: 'Sun-Disk of the Tide Kings', lab: [350000, 800000] }];
const GN = { ready: false, mem: null, errs: 0, why: '', age: 0, act: null, pry: null, carry: null, busy: false, last: null, gpPrev: [], padT: -1e9,
  mesh: null, box: null, pose: null, poseW: -1, boxSig: '', wc: new Map(), toasted: new Set(), secSig: '', secT: 0, lx: null, ly: null, lz: null, under: false, dropT: 0, clampN: 0, clampT: 0 };
const gnNow = () => NET.now();
const gnWk = t => Math.floor((t - GNW0) / GNWK);
const gnI = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const gnDur = ms => { const m = Math.max(1, Math.ceil(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; };
const gnClock = t => new Date(t).toISOString().slice(11, 16) + ' UTC';
/* ── the schedule ── */
function gnWin(c) {                                               /* the galleon storm of cycle c: { c, a, b, id } or null */
  if (GN.wc.has(c)) return GN.wc.get(c); const t0 = c * GNCYC + Math.floor(rnd2(c, 7311) * (GNOFF / 60000)) * 60000, t1 = (c + 1) * GNCYC; let w = null, t = t0;
  for (let g = 0; g < 200 && t < t1; g++) { const s = wxSpell(t); if (s.a >= t0 && s.k === 'storm') { w = { c, a: s.a, b: s.b, id: Math.floor(s.a / 60000).toString(36) }; break; } t = Math.max(s.b, t + 1000); }
  if (GN.wc.size > 64) GN.wc.clear(); GN.wc.set(c, w); return w;
}
function gnCur(t) { const c = Math.floor(t / GNCYC); for (const k of [c, c - 1]) { const w = gnWin(k); if (w && w.a <= t && t < w.b) return w; } return null; }
function gnNext(t) { const c = Math.floor(t / GNCYC); for (let k = c; k < c + 12; k++) { const w = gnWin(k); if (w && w.a > t) return w; } return null; }
function gnWindows(a, b) { const out = []; for (let c = Math.floor(a / GNCYC) - 1; c <= Math.floor(b / GNCYC); c++) { const w = gnWin(c); if (w && w.b > a && w.a < b) out.push(Object.assign({}, w)); } return out; }
/* ── where she lies (static terrain and the storm's seed, so every player agrees) ── */
function gnCentre() { const hs = POI.find(q => q.id === 'harbourS'); return hs ? { x: hs.x - 13, z: hs.z + 560 } : { x: -150, z: 3760 }; }   /* the deep channel off South Harbour, inside the map (the edge turns you back past 4,160 m) */
function gnPose(w) {
  if (GN.pose && GN.poseW === w.id) return GN.pose; const C = gnCentre(), s = parseInt(w.id, 36) | 0; let x = C.x, z = C.z;
  for (let k = 0; k < 24; k++) { const a = rnd2(s, 7400 + k) * TAU, r = Math.sqrt(rnd2(s, 7500 + k)) * (GNCIRC - 30), px = C.x + Math.cos(a) * r, pz = C.z + Math.sin(a) * r;
    if (seaFloor(px, pz, 0) < -55 && seaFloor(px + 15, pz, 0) < -52 && seaFloor(px - 15, pz, 0) < -52 && seaFloor(px, pz + 15, 0) < -52 && seaFloor(px, pz - 15, 0) < -52) { x = px; z = pz; break; } }
  const yaw = rnd2(s, 7600) * TAU, y = seaFloor(x, z, 0) - 0.6, m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0.04, yaw, 0.09, 'YXZ')), new T.Vector3(1, 1, 1));
  const ch = GNCHL.map(q => { const v = new T.Vector3(q[0], q[1], q[2]).applyMatrix4(m); return { x: v.x, y: v.y, z: v.z }; });
  GN.pose = { x, z, y, yaw, m, ch, id: w.id }; GN.poseW = w.id; return GN.pose;
}
/* ── the ledger (always read fresh) ── */
function gnRd() {                                                 /* MONEY-LIKE, device-local */
  let o = null; try { const s = localStorage.getItem(GNK); if (s != null) o = JSON.parse(s); } catch (e) { o = null; } if (!o && GN.mem) { try { o = JSON.parse(GN.mem); } catch (e) { o = null; } }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const A = v => Array.isArray(v) ? v : [], id = v => typeof v === 'string' && /^(F|W\d{1,6})$/.test(v);
  const out = { v: 1, cl: null, done: A(o.done).filter(id).slice(-60), paid: A(o.paid).filter(x => typeof x === 'string' && /^(p:[0-9a-z]{1,12}|c:(F|W\d{1,6}):[0-5])$/.test(x)).slice(-GNPAIDN),
    mu: A(o.mu).filter(x => typeof x === 'string' && /^[a-z0-9-]{2,40}$/.test(x)).slice(-60), rel: null, last: 0, seen: 0, fee: 0, won: 0, log: [] };
  if (o.cl && typeof o.cl === 'object' && id(o.cl.id) && Number.isFinite(o.cl.at) && !out.done.includes(o.cl.id)) out.cl = { id: o.cl.id, at: o.cl.at, map: typeof o.cl.map === 'string' ? o.cl.map.slice(0, 40) : '' };
  const r = o.rel; if (r && typeof r === 'object' && typeof r.id === 'string' && /^gal-[0-9a-z]{4,12}$/.test(r.id) && GNREL.some(q => q.t === r.t))
    out.rel = { id: r.id, t: r.t, n: GNREL.find(q => q.t === r.t).n, at: Number.isFinite(r.at) ? r.at : 0, sd: Number.isInteger(r.sd) ? r.sd >>> 0 : 0, idf: r.idf ? 1 : 0 };
  for (const f of ['last', 'seen', 'fee', 'won']) out[f] = Number.isFinite(o[f]) ? clamp(Math.round(o[f]), 0, f === 'seen' || f === 'last' ? 9e15 : 1e12) : 0;
  for (const a of A(o.log)) if (Array.isArray(a) && a.length === 2 && Number.isFinite(a[0]) && typeof a[1] === 'string') out.log.push([a[0], a[1].slice(0, 100)]);
  out.log = out.log.slice(-10); return out;
}
function gnWr(o) { o.paid = o.paid.slice(-GNPAIDN); o.log = o.log.slice(-10); const s = JSON.stringify(o); GN.mem = s; try { localStorage.setItem(GNK, s); } catch (e) { /* memory keeps it */ } GN.secSig = ''; }
const gnLog = (R, t) => { R.log.push([gnNow(), t]); R.log = R.log.slice(-10); };
const gnRid = () => (Math.floor(Math.random() * 2176782336)).toString(36).padStart(6, '0');
function gnShared() { try { void localStorage.length; return true; } catch (e) { return false; } }
const gnCanLock = () => { try { return !!(navigator.locks && navigator.locks.request); } catch (e) { return false; } };
const GNNOLOCK = 'this browser has no Web Locks, so the galleon pays nothing here (two tabs could otherwise pay twice)';
function gnLocked(fn) {                                           /* one money step at a time across tabs (the market's Web Lock, as V129 skLocked); fn runs once, or never */
  return new Promise(res => { let ran = false; const go = () => { if (ran) return null; ran = true; let r; try { r = fn(); } catch (e) { r = { ok: false, why: 'error' }; if (GN.errs++ < 4) console.error('galleon', e); } res(r); return null; };
    const no = why => { if (ran) return; ran = true; GN.why = why; res({ ok: false, pay: 0, why }); };
    if (!gnShared()) { go(); return; }
    if (!gnCanLock()) { no(GNNOLOCK); return; }
    try { navigator.locks.request('dd-stocks', go).catch(() => no('the galleon lock failed: try again')); } catch (e) { no('the galleon lock failed: try again'); } });
}
const gnCash = () => skCash();                                    /* adopt the stored dd-cash before any money moves (V129) */
/* ── the rules ── */
const gnRank = () => { try { return jbRank(jbLoad().rep.diving || 0); } catch (e) { return 1; } };
function gnFreshHaul() { try { if (gnShared() && localStorage.getItem(FIK) != null) FI.rec = null; } catch (e) { /* memory haul */ } return haulLoad(); }   /* another tab may have changed dd-haul */
const gnMap = (R, fresh) => { const o = fresh ? gnFreshHaul() : haulLoad(); return o.items.find(q => q.k === 'map' && !R.mu.includes(q.id)) || null; };
const gnClaimOpen = (R, now) => !!(R.cl && !(R.cl.id[0] === 'W' && +R.cl.id.slice(1) < gnWk(now)));
function gnTier(R, now) {                                         /* the claim you could open now: { id } or { why } */
  if (!R.done.includes('F')) return { id: 'F' };
  const id = 'W' + gnWk(now); if (R.done.includes(id)) return { why: 'you have raised this week\'s hoard: the next one is ' + gnDur(gnWk(now) * GNWK + GNW0 + GNWK - now) + ' away' };
  if (R.last && now - R.last < GNCOOL) return { why: 'the hold is settling: the next hoard can be raised in ' + gnDur(R.last + GNCOOL - now) };
  return { id };
}
function gnRule(R, now, w, i) {                                    /* '' or why chest i cannot be opened now (positions aside) */
  if (!w) return 'the galleon only shows in a galleon storm';
  if (now < R.seen - GNBACK) return 'your clock is behind the galleon ledger';
  const rk = gnRank(); if (rk < GNRANK) return 'diving rank ' + GNRANK + ' is needed (yours: ' + rk + ')';
  if (!R.paid.includes('p:' + w.id)) return 'you need a salvage permit for this storm (' + $$(GNPERMIT) + ', in the Haul panel)';
  if (gnClaimOpen(R, now)) { if (R.paid.includes('c:' + R.cl.id + ':' + i)) return 'that chest is already up'; return ''; }
  const t = gnTier(R, now); if (t.why) return t.why;
  if (!gnMap(R)) return 'you need a treasure map (all four fragments) to open her hold';
  return '';
}
function gnPermitFor(now) { return gnCur(now) || gnNext(now); }
function gnPermitWhy(R, now) {
  const w = gnPermitFor(now); if (!w) return 'no galleon storm is due';
  if (R.paid.includes('p:' + w.id)) return 'you hold the permit for the ' + gnClock(w.a) + ' storm';
  const rk = gnRank(); if (rk < GNRANK) return 'diving rank ' + GNRANK + ' first (yours: ' + rk + ')';
  if (!gnClaimOpen(R, now)) { const t = gnTier(R, Math.max(now, w.a)); if (t.why) return t.why; if (!gnMap(R)) return 'you need a treasure map (all four fragments) first'; }
  return '';
}
/* ── money steps ── */
function gnPermit() {
  return gnLocked(() => { const now = gnNow(), R = gnRd(), w = gnPermitFor(now); if (now < R.seen - GNBACK) return { ok: false, why: 'your clock is behind the galleon ledger' };
    const why = gnPermitWhy(R, now); if (why) return { ok: false, why };
    if (gnCash() < GNPERMIT) return { ok: false, why: 'not enough cash for the ' + $$(GNPERMIT) + ' permit' };
    R.paid.push('p:' + w.id); R.fee += GNPERMIT; R.seen = Math.max(R.seen, now); gnLog(R, 'Salvage permit for the ' + gnClock(w.a) + ' storm (' + $$(GNPERMIT) + ')'); gnWr(R);   /* the permit is saved, then the fee leaves */
    addCash(-GNPERMIT); return { ok: true, w }; })
    .then(r => { if (r && r.ok) toast('Salvage permit bought for the ' + gnClock(r.w.a) + ' galleon storm'); else if (r && r.why) toast('Permit refused: ' + r.why); GN.secSig = ''; return r; });
}
function gnOpen(i) {                                              /* the chest is pried open: the claim is opened (the chart spent) if it was not, and the gold is yours to carry */
  return gnLocked(() => { const now = gnNow(), R = gnRd(), w = gnCur(now), why = gnRule(R, now, w, i); if (why) return { ok: false, why };
    if (!gnClaimOpen(R, now)) { const t = gnTier(R, now), m = gnMap(R, true); if (t.why || !m) return { ok: false, why: t.why || 'the treasure map is gone' };
      R.cl = { id: t.id, at: now, map: m.id }; R.mu.push(m.id); R.last = now; R.seen = Math.max(R.seen, now); gnLog(R, GNTIER[t.id[0]].n + ': the hold is open (' + m.n + ' spent)'); gnWr(R);   /* the ledger first, then the map leaves the haul */
      haulTake(m.id); }
    return { ok: true, cl: R.cl.id, w: w.id }; });
}
function gnBank() {                                               /* the carried chests, once each by id; the ids are saved before the cash moves */
  const C = GN.carry; if (!C || !C.ii.length) return Promise.resolve({ ok: false, pay: 0 });
  return gnLocked(() => { const now = gnNow(), R = gnRd(); if (now < R.seen - GNBACK) return { ok: false, why: 'your clock is behind the galleon ledger' };
    if (!R.cl || R.cl.id !== C.cl) return { ok: true, pay: 0, gone: 1 };
    const tier = GNTIER[C.cl[0]]; let pay = 0, rel = null; const got = [];
    for (const i of C.ii) { const k = 'c:' + C.cl + ':' + i; if (R.paid.includes(k)) continue; R.paid.push(k); pay += tier.ch[i]; got.push(i);
      if (i === 0 && tier.rel && !R.rel) { let sd = 0; try { sd = fiHash(haulLoad().sd, 0x6a1); } catch (e) { sd = Math.floor(Math.random() * 4294967295); } const L = GNREL[sd % GNREL.length]; rel = R.rel = { id: 'gal-' + gnRid(), t: L.t, n: L.n, at: now, sd, idf: 0 }; } }
    if (!got.length) return { ok: true, pay: 0 };
    if (gnCash() + pay > GNCAP) return { ok: false, why: 'your safe is full' };
    const left = tier.ch.map((v, i) => i).filter(i => !R.paid.includes('c:' + C.cl + ':' + i)).length;
    R.won += pay; R.seen = Math.max(R.seen, now); gnLog(R, GNTIER[C.cl[0]].n + ': ' + got.map(i => GNCH[i]).join(', ') + ' · ' + $$(pay) + (rel ? ' · ' + rel.n : ''));
    if (!left) { R.done.push(C.cl); gnLog(R, GNTIER[C.cl[0]].n + ' raised in full'); R.cl = null; }
    gnWr(R); addCash(pay); return { ok: true, pay, rel, left, got }; });
}
/* ── carrying: lost if you do not swim up with it ── */
function gnDrop(why) { if (!GN.carry) return; GN.carry = null; GN.dropT = 4; toast(why || 'The gold slipped from your hands and sank back into the hold'); }
function gnCarryStep(dt) {
  const C = GN.carry; if (!C) { GN.lx = null; return; }
  if (HP.dead > 0) { gnDrop('You lost the gold'); return; }
  if (GN.lx !== null && (Math.hypot(P.x - GN.lx, P.z - GN.lz) > 30 || Math.abs(P.y - GN.ly) > 12)) { gnDrop(); GN.lx = null; return; }   /* a jump (teleport, respawn, travel) */
  GN.lx = P.x; GN.ly = P.y; GN.lz = P.z;
  if (!(CAR.foot && OC.swim)) { gnDrop(); return; }
  if (!OC.under && !C.bank) { C.bank = true; gnBank().then(r => { if (r && r.ok) { GN.carry = null; if (r.pay > 0) { toast('Banked ' + $$(r.pay) + ' of galleon gold' + (r.rel ? ' and a legendary relic: ' + r.rel.n + '!' : '') + (r.left ? ' · ' + r.left + ' chest' + (r.left === 1 ? '' : 's') + ' left' : ' · the hoard is yours')); personSound(P.x, P.z, 0.7, 2600); } }
    else { C.retry = 3; if (r && r.why) toast('Galleon: ' + r.why); } GN.secSig = ''; }); }
  if (C.retry > 0 && (C.retry -= dt) <= 0) C.bank = false;
}
/* ── prying ── */
function gnNearChest() {                                          /* the closest chest you are at (diving) */
  const w = gnCur(gnNow()); if (!w || !CAR.foot || !OC.swim || !OC.under) return null; const p = gnPose(w); let best = null, bd = 1e9;
  for (let i = 0; i < p.ch.length; i++) { const c = p.ch[i], d = Math.hypot(P.x - c.x, P.z - c.z), dy = Math.abs(P.y - c.y); if (d < 2.6 && dy < 2.8 && d < bd) { bd = d; best = { i, c, w }; } }
  return best;
}
function gnCarrying(i) { return !!(GN.carry && GN.carry.ii.includes(i)); }
const gnBlocked = () => { try { return bzBusy() || BZ.pan || fiBusy(); } catch (e) { return true; } };   /* every panel and busy state before us (the Grand Prix and the market included) */
function gnPrompt() {
  let act = null; if (started && !mapOpen && !GN.pry && !gnBlocked()) { const n = gnNearChest();
    if (n && !gnCarrying(n.i)) { const R = gnRd(), why = gnRule(R, gnNow(), n.w, n.i) || (GN.carry && GN.carry.ii.length >= GNCARRY ? 'gold is heavy: two chests a trip. Swim up to bank them' : '');
      if (!(why === 'that chest is already up')) act = { i: n.i, off: why, t: why ? GNCH[n.i] + ' · locked' : 'Pry open · ' + GNCH[n.i] }; } }
  GN.act = act; const b = $('gnP'); b.hidden = !act; if (act) { const t = act.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; b.classList.toggle('off', !!act.off); }
}
function gnDo() {
  const a = GN.act; if (!a || GN.pry) return false; if (a.off) { toast('Galleon: ' + a.off); return true; }
  GN.pry = { i: a.i, t: 0, x: P.x, z: P.z, y: P.y }; return true;
}
function gnPryStep(dt) {
  const q = GN.pry; if (!q) return; const n = gnNearChest();
  if (!n || n.i !== q.i || HP.dead > 0 || Math.hypot(P.x - q.x, P.z - q.z) > 3) { GN.pry = null; toast('You let go of the chest'); return; }
  q.t += dt; if ((GN.bubT = (GN.bubT || 0) - dt) <= 0) { GN.bubT = 0.25; try { ocBubble(n.c.x, n.c.y + 0.6, n.c.z); } catch (e) { /* optional */ } }
  if (q.t < GNPRY || q.wait) return; q.wait = true; const i = q.i, wid = n.w.id;
  gnOpen(i).then(r => { GN.pry = null; if (r && r.ok) { if (!GN.carry || GN.carry.cl !== r.cl) GN.carry = { cl: r.cl, w: wid, ii: [], bank: false };
      if (!GN.carry.ii.includes(i)) GN.carry.ii.push(i); GN.lx = P.x; GN.ly = P.y; GN.lz = P.z;
      const v = GN.carry.ii.reduce((s, j) => s + GNTIER[r.cl[0]].ch[j], 0); toast(GNCH[i] + '! You carry ' + $$(v) + ' in gold: swim up to bank it'); personSound(P.x, P.z, 0.5, 2200); }
    else if (r && r.why) toast('Galleon: ' + r.why); GN.secSig = ''; GN.boxSig = ''; });
}
/* ── the world: one merged mesh for the ship (+1 draw call within 650 m during a galleon storm), one InstancedMesh for the chests (+1 within 140 m) ── */
function gnBuild() {
  if (GN.mesh) return; const b = new GB(), wd = C('#7a5638'), dk = C('#3e2c1e'), rot = C('#8a7050'), mast = C('#5a4430'), sail = C('#a89c84'), gold = C('#e8c24e'), lamp = C('#ffe27a'), iron = C('#3a3d42'), flag = C('#b0302a');
  b.box(-2.6, 2.6, 0, 1.2, -15, 15, dk);                                                      /* keel and floor of the hold */
  for (const g of [-1, 1]) { b.hex([[g * 2.6, 0.2, -15], [g * 2.6, 0.2, 15], [g * 4.4, 6.6, 15], [g * 4.4, 6.6, -15], [g * 2.95, 0.2, -15], [g * 2.95, 0.2, 15], [g * 4.75, 6.6, 15], [g * 4.75, 6.6, -15]], wd);   /* the flared sides */
    for (let k = -3; k <= 3; k++) b.box(g * 4.55 - 0.12, g * 4.55 + 0.12, 3.6, 4.2, k * 4 - 0.5, k * 4 + 0.5, iron);                      /* gun ports */
    b.box(g * 4.4 - 0.25, g * 4.4 + 0.25, 6.6, 7.3, -15, 15, rot); }                                                                        /* gunwales */
  b.hex([[-2.6, 0.2, -15], [2.6, 0.2, -15], [0.3, 2.4, -21], [-0.3, 2.4, -21], [-4.4, 6.6, -15], [4.4, 6.6, -15], [0.4, 8.4, -22.5], [-0.4, 8.4, -22.5]], wd);   /* the bow */
  b.obox(0, 7.8, 8.4, -25.5, 0, 1, 3.4, 0.18, mast);                                                                                         /* bowsprit */
  b.box(-4.4, 4.4, 0.2, 10.4, 15, 15.6, wd); for (const g of [-1, 1]) b.box(g * 4.4 - 0.3, g * 4.4 + 0.3, 6.6, 10.4, 11.5, 15.6, wd);       /* the stern castle: transom and sides, open to the hold */
  b.box(-4.2, 4.2, 7.3, 7.7, 11.5, 15.4, rot); for (const xx of [-3, -1, 1, 3]) b.box(xx - 0.5, xx + 0.5, 8.2, 9.1, 15.55, 15.75, lamp);   /* the captain's deck, the stern windows */
  b.box(-4.2, 4.2, 6.2, 6.6, -15, -10, rot); b.box(-4.2, -0.6, 6.2, 6.6, 6, 11.5, rot); b.box(1.6, 4.2, 6.2, 6.6, 7.5, 11.5, rot);            /* what is left of the deck */
  for (let z = -12; z <= 12; z += 4) b.box(-4.2, 4.2, 5.9, 6.2, z - 0.2, z + 0.2, rot);                                                     /* deck beams over the open hold */
  const M = (z, h, brk) => { b.box(-0.35, 0.35, 1.2, h, z - 0.35, z + 0.35, mast); if (brk) return;
    for (const f of [0.55, 0.78]) b.box(-4.2 * (1.1 - f), 4.2 * (1.1 - f), h * f, h * f + 0.35, z - 0.18, z + 0.18, mast);
    b.box(-1.1, 1.1, h * 0.6 - 0.2, h * 0.6 + 0.6, z - 1.1, z + 1.1, dk); b.box(-0.8, 0.8, h - 0.6, h + 0.9, z - 0.8, z + 0.8, lamp); b.box(-0.05, 0.05, h + 0.9, h + 4.2, z - 0.05, z + 0.05, mast); b.box(0.05, 2.6, h + 2.6, h + 4.0, z - 0.04, z + 0.04, flag);   /* crow's nest, a lantern and a torn flag at the top */
    b.box(-3.2, 3.2, h * 0.3, h * 0.48, z - 0.06, z + 0.06, sail); };
  M(-9, 73); M(9, 71); M(0, 26, true);                                                                                                       /* fore and mizzen break the surface; the main snapped */
  b.obox(9, 0.6, 1.4, -6, 0.86, 0.5, 18, 0.4, mast);                                                                                        /* the main's top on the sand */
  for (const [x, z] of [[-7, 4], [-6.2, 6.5], [-8.4, 5.2], [7, -3], [6.4, -5]]) b.box(x - 0.45, x + 0.45, 0.1, 0.32, z - 0.25, z + 0.25, gold);   /* spilt bars */
  for (const [x, z, s] of [[-9, -12, 1.4], [8, 12, 1.1], [-6, 16, 0.9]]) b.box(x - s, x + s, 0, s * 0.8, z - s * 0.7, z + s * 0.7, iron);        /* cannons on the sand */
  const m = new T.Mesh(b.geo(), propMat); m.castShadow = m.receiveShadow = false; m.visible = false; m.matrixAutoUpdate = false; scene.add(m); GN.mesh = m;
  const ib = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: 0xffffff }), GNCHL.length * 3); ib.count = 0; ib.visible = false; ib.frustumCulled = false; ib.castShadow = ib.receiveShadow = false; scene.add(ib); GN.box = ib;
}
const GNDM = new T.Object3D(), GNM = new T.Matrix4(), GNCOL = new T.Color();
function gnDraw() {
  gnBuild(); const now = gnNow(), w = gnCur(now), cam = camera.position, M = GN.mesh, B = GN.box;
  if (!w || !OC_EARTH(cam.x) || !started) { M.visible = false; B.visible = false; return; }
  const p = gnPose(w), d = Math.hypot(cam.x - p.x, cam.z - p.z); if (GN.meshP !== p.id) { GN.meshP = p.id; M.matrix.copy(p.m); M.matrixWorldNeedsUpdate = true; }
  M.visible = d < 650; B.visible = d < 140 && cam.y < -1;   /* the chests only once the camera is under water */
  if (!B.visible) return; const R = gnRd(), cl = gnClaimOpen(R, now) ? R.cl.id : '', sig = w.id + cl + R.paid.length + ':' + (GN.carry ? GN.carry.ii.join('') : '');
  if (sig === GN.boxSig) return; GN.boxSig = sig; let n = 0;
  const put = (lx, ly, lz, sx, sy, sz, col, rx) => { GNDM.position.set(lx, ly, lz); GNDM.rotation.set(rx || 0, 0, 0); GNDM.scale.set(sx, sy, sz); GNDM.updateMatrix(); GNM.multiplyMatrices(p.m, GNDM.matrix); B.setMatrixAt(n, GNM); B.setColorAt(n, GNCOL.set(col)); n++; };
  GNCHL.forEach((q, i) => { const open = cl && (R.paid.includes('c:' + cl + ':' + i) || gnCarrying(i)), big = i === 0 ? 1.25 : 1;
    put(q[0], q[1] + 0.28 * big, q[2], 1.1 * big, 0.56 * big, 0.7 * big, i === 0 ? '#3b2416' : '#5b3a22');
    if (open) put(q[0], q[1] + 0.75 * big, q[2] + 0.38 * big, 1.12 * big, 0.6 * big, 0.08, '#4a2e1b', 0);
    else { put(q[0], q[1] + 0.66 * big, q[2], 1.14 * big, 0.2 * big, 0.74 * big, '#4a2e1b'); put(q[0], q[1] + 0.3 * big, q[2] - 0.36 * big, 0.2, 0.22, 0.04, '#e2c048'); } });
  B.count = n; B.instanceMatrix.needsUpdate = true; if (B.instanceColor) B.instanceColor.needsUpdate = true;
}
/* ── the map: the galleon waters (dashed), and the storm's spot while she shows ── */
function gnMapDraw(g, k, labels) {
  const C = gnCentre(), w = gnCur(gnNow()); g.beginPath(); g.arc(mpx(C.x), mpy(C.z), Math.max(GNCIRC / MS, 6 / k), 0, TAU); g.setLineDash([5 / k, 4 / k]); g.lineWidth = 2 / k; g.strokeStyle = w ? '#ffd23a' : 'rgba(255,210,58,.45)'; g.stroke(); g.setLineDash([]);
  if (w) { g.fillStyle = 'rgba(255,210,58,.18)'; g.fill(); }
  if (labels) { g.font = (12 / k) + 'px sans-serif'; g.fillStyle = w ? '#ffd23a' : '#d9c98a'; g.fillText(w ? 'The galleon is up!' : 'Galleon waters (storms)', mpx(C.x) + GNCIRC / MS + 4 / k, mpy(C.z)); }
}
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (GN.ready && (MAPW || fiOut3())) gnMapDraw(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
/* ── the Haul panel: a galleon section in the bag and at Bait & Tackle ── */
function gnSecSig(now) { const R = gnRd(), w = gnCur(now), nx = gnNext(now); return JSON.stringify([Math.floor(now / 30000), MONEY.v, R.paid.length, R.cl, R.done, R.rel && R.rel.id, w && w.id, nx && nx.id, gnRank(), haulList('map').length, GN.busy, GN.carry && GN.carry.ii]); }
function gnSecDraw() {
  const body = $('fiBody'); if (!FI.pan || !body || !(FI.mode === 'bag' || FI.mode === 'tackle')) return; const now = gnNow(), R = gnRd(), w = gnCur(now), nx = gnNext(now);
  GN.secSig = gnSecSig(now); const old = $('gnSec'), sec = document.createElement('div'); sec.id = 'gnSec'; sec.className = 'gnSec';
  const add = (cls, txt) => { const el = document.createElement('div'); el.className = cls; el.textContent = txt; sec.appendChild(el); return el; };
  add('fiH', 'Sunken galleon');
  if (!gnCanLock() && gnShared()) add('fiI', 'The galleon is closed here: ' + GNNOLOCK + '.');
  add('fiI gnSt', w ? 'THE GALLEON IS UP · the storm ends in ' + gnDur(w.b - now) + ' · off South Harbour (the gold circle on the map)' : nx ? 'Next galleon storm in ' + gnDur(nx.a - now) + ' (' + gnClock(nx.a) + ', about ' + Math.round((nx.b - nx.a) / 60000) + ' min)' : 'No galleon storm in sight');
  const rk = gnRank(), op = gnClaimOpen(R, now), tw = gnPermitFor(now), permit = tw && R.paid.includes('p:' + tw.id), map = gnMap(R), t = gnTier(R, now);
  const need = [(op ? 'Hold open: ' + GNTIER[R.cl.id[0]].n : map ? 'Treasure map: yes (' + map.n + ')' : 'Treasure map: none yet (4 fragments make one; ' + haulLoad().frags + '/4)'), 'Diving rank ' + rk + '/' + GNRANK + (rk >= GNRANK ? ': yes' : ''),
    'Permit for the next galleon storm: ' + (permit ? 'yes' : 'no (' + $$(GNPERMIT) + ')')];
  add('fiI gnReq', need.join(' · '));
  const done = n => R.paid.filter(k => k.indexOf('c:' + n + ':') === 0).length;
  add('fiI', R.done.includes('F') ? 'The Mother Lode: raised. ' + (op ? GNTIER.W.n + ': ' + done(R.cl.id) + '/6 chests up' : t.why ? 'Weekly hoard: ' + t.why : 'Weekly hoard (' + $$(GNTIER.W.ch.reduce((a, b) => a + b, 0)) + '): ready')
    : 'The Mother Lode (' + $$(GNTIER.F.ch.reduce((a, b) => a + b, 0)) + ' and a legendary relic, once): ' + (op ? done('F') + '/6 chests up' : 'waiting') + '. Two chests a trip; banked when you surface.');
  if (GN.carry && GN.carry.ii.length) add('fiI gnCar', 'Carrying: ' + GN.carry.ii.map(i => GNCH[i]).join(', ') + ' · swim up to bank it');
  if (R.rel) add('fiI gnRel', 'Legendary: ' + R.rel.n + (R.rel.idf ? '' : ' · unidentified (a salvage lab could read it)'));
  const why = gnPermitWhy(R, now), row = document.createElement('div'); row.className = 'fiRow'; sec.appendChild(row);
  row.appendChild(fiBtn(permit ? 'Permit held' : 'Salvage permit · ' + $$(GNPERMIT), () => gnAct(gnPermit), permit ? 'sec' : '', !!why || GN.busy || MONEY.v < GNPERMIT));
  if (why && !permit) add('fiI', why);
  if (old) old.replaceWith(sec); else body.appendChild(sec);
}
function gnAct(fn) { if (GN.busy || !started) return; GN.busy = true; Promise.resolve(fn()).then(r => { GN.busy = false; GN.last = r; GN.secSig = ''; FI.sig = ''; if (FI.pan) fiPanDraw(); return r; }, () => { GN.busy = false; }); }
{ const _pd = fiPanDraw; fiPanDraw = function () { const r = _pd(); try { if (FI.pan && !$('gnSec')) gnSecDraw(); } catch (e) { if (GN.errs++ < 4) console.error('galleon', e); } return r; }; }
/* ── the phone fix: a docked panel never runs past the bottom of the screen, and scrolls ── */
function gnClampDock() {
  const ih = innerHeight, lim = ih - 6; if (!(ih > 140)) return 0; let n = 0;
  for (const el of document.querySelectorAll('[data-ui-dock]')) { const st = el.style, top = parseFloat(st.top), mh = parseFloat(st.maxHeight); if (!Number.isFinite(top) || !Number.isFinite(mh) || top + mh <= lim + 0.5) continue;
    const want = Math.min(el.scrollHeight + (el.offsetHeight - el.clientHeight), lim - 6); let t = top; if (lim - t < want && lim - t < 200) t = Math.max(6, lim - Math.max(want, 200));
    if (t !== top) st.setProperty('top', Math.round(t) + 'px'); st.setProperty('max-height', Math.floor(lim - t) + 'px'); st.setProperty('overflow-y', 'auto'); n++; }
  GN.clampN += n; return n;
}
try { let q = false; new MutationObserver(() => { if (q) return; q = true; queueMicrotask(() => { q = false; try { gnClampDock(); } catch (e) { /* the HUD must never break the game */ } }); }).observe(document.body, { attributes: true, attributeFilter: ['data-ui-dock', 'hidden'], subtree: true }); } catch (e) { /* old browser: the timer still runs */ }
addEventListener('resize', () => setTimeout(() => { try { gnClampDock(); } catch (e) { /* optional */ } }, 0));
/* ── HUD ── */
function gnHud() {
  const h = $('gnHud'); let t = ''; const now = gnNow(), w = gnCur(now);
  if (started && !mapOpen && !GN.act) { if (GN.pry) t = 'Prying open the ' + GNCH[GN.pry.i] + '… ' + Math.round(clamp(GN.pry.t / GNPRY, 0, 1) * 100) + '%';
    else if (GN.carry && GN.carry.ii.length) t = 'Galleon gold · ' + GN.carry.ii.length + '/' + GNCARRY + ' chests · swim up to bank it';
    else if (w && CAR.foot && OC.swim) { const p = gnPose(w); if (Math.hypot(P.x - p.x, P.z - p.z) < 220) t = 'The galleon · the storm ends in ' + gnDur(w.b - now); } }
  h.hidden = !t; if (t && h.textContent !== t) h.textContent = t;
}
/* ── what we hook (reassignment only) ── */
/* a chart spent on the galleon is gone in every tab: the haul is cached per tab, so another tab's copy could still show it and dig it */
function gnMu() { let s = null; try { s = localStorage.getItem(GNK); } catch (e) { s = GN.mem; } if (s !== GN.muS || !GN.mu) { GN.muS = s; GN.mu = gnRd().mu; } return GN.mu; }   /* the spent charts (cached on the raw save) */
{ const _fm = fiMaps; fiMaps = function () { const L = _fm(); try { if (!L.length) return L; const mu = gnMu(); return mu.length ? L.filter(m => !mu.includes(m.id)) : L; } catch (e) { return L; } }; }
{ const _fd = fiDigPay; fiDigPay = function (id) { try { if (gnRd().mu.includes(id)) { toast('That chart was spent on the galleon'); return 0; } } catch (e) { /* the dig goes on */ } return _fd(id); }; }
{ const _wu = ocWashUp; ocWashUp = function () { if (GN.carry) gnDrop('You blacked out: the gold sank back into the hold'); GN.pry = null; return _wu(); }; }
{ const _mh = msHorn; msHorn = function () { if (GN.act || GN.pry || performance.now() - GN.padT < 400) return; return _mh(); }; }
{ const _ri = readInput; readInput = function (dt) {             /* the pad: D-pad up at a chest pries it open (the base would toggle auto-drive) */
  if (!GN.ready || !started) return _ri(dt);
  const gp = gpPick(); if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !GN.gpPrev[i];
    if (!FI.pan && GN.act && ed(12)) { gnDo(); GN.padT = performance.now(); gpPrev[12] = true; try { FI.gpPrev[12] = true; OC.gpPrev[12] = true; } catch (e) { /* optional */ } }
    GN.gpPrev = gp.buttons.map((q, i) => B(i)); } else GN.gpPrev = [];
  return _ri(dt);
}; }
function gnFrame(dt) {
  if (!started) { $('gnP').hidden = true; $('gnHud').hidden = true; return; } GN.ready = true; GN.age += dt;
  gnPryStep(dt); gnCarryStep(dt); gnPrompt(); gnHud(); gnDraw();
  const now = gnNow(), w = gnCur(now); if (w && !GN.toasted.has(w.id) && GN.age > 3) { GN.toasted.add(w.id); const R = gnRd(); if (gnRank() >= GNRANK || R.paid.includes('p:' + w.id)) toast('A galleon storm! The sunken galleon shows off South Harbour (the gold circle on the map)'); }
  if (FI.pan && (FI.mode === 'bag' || FI.mode === 'tackle')) { GN.secT -= dt; if (!$('gnSec')) gnSecDraw(); else if (GN.secT <= 0) { GN.secT = 0.5; if (gnSecSig(now) !== GN.secSig) gnSecDraw(); } }
  if ((GN.clampT -= dt) <= 0) { GN.clampT = 0.15; gnClampDock(); }
}
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { gnFrame(dt); } catch (e) { if (GN.errs++ < 4) console.error('galleon', e); } }; }
addEventListener('storage', e => { if (e.key === GNK) { GN.mem = e.newValue; GN.secSig = ''; GN.boxSig = ''; } });
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'gnCss';
  css.textContent = '#gnP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#1a1206;background:#ffd23a;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}#gnP.off{background:#8a7a4a;color:#f2ead0}#gnP[hidden],#gnHud[hidden]{display:none}html.menuOn #gnP{display:none!important}'
    + '#gnHud{position:fixed;left:50%;top:calc(var(--uiHudB,96px) + 8px);transform:translateX(-50%);max-width:calc(100vw - 32px);box-sizing:border-box;font:600 13px var(--display);letter-spacing:.06em;text-transform:uppercase;color:#fff3c4;background:rgba(14,22,30,.85);border:1px solid #ffd23a;border-radius:6px;padding:4px 12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;z-index:9}'
    + '#gnSec{display:flex;flex-direction:column;gap:5px;border-top:1px solid rgba(255,210,58,.35);padding-top:6px;margin-top:2px}#gnSec .gnSt{color:#ffd76a;font-weight:600}#gnSec .gnRel{color:#ffd23a}#gnSec .gnCar{color:#7dffb0}'
    + '@media (orientation:portrait){.is-touch #gnP{bottom:auto;top:30%;font-size:15px}}@media (max-height:520px){#gnHud{font-size:12px;padding:3px 10px}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<button id="gnP" type="button" data-touch-ctl hidden>Pry open</button>'); add('<div id="gnHud" hidden></div>');
  $('gnP').addEventListener('click', ev => { ev.stopPropagation(); gnDo(); ev.currentTarget.blur(); });
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $('gnP').addEventListener(ev, e => e.stopPropagation(), { passive: true });
  /* the Haul panel scrolls by finger like the others (ag_mall2 lists it); its galleon section is inside it */
}
addEventListener('keydown', e => {                                /* capture: F at a chest pries it open */
  if (e.target && e.target.tagName === 'INPUT') return; if (!started || FI.pan || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.code === 'KeyF' && GN.act && !GN.pry) { e.preventDefault(); e.stopImmediatePropagation(); gnDo(); }
}, true);
window.__gal = { GN, GNK, GNCYC, GNOFF, GNWK, GNW0, GNCOOL, GNPERMIT, GNRANK, GNCARRY, GNPRY, GNCIRC, GNTIER, GNCH, GNCHL, GNREL,
  gnNow, gnWk, gnWin, gnCur, gnNext, gnWindows, gnCentre, gnPose, gnRd, gnWr, gnLocked, gnRank, gnMap, gnTier, gnRule, gnPermitFor, gnPermitWhy, gnPermit, gnOpen, gnBank,
  gnMapDraw, gnDrop, gnNearChest, gnBlocked, fiMaps: () => fiMaps(), fiDigPay: id => fiDigPay(id), gnPrompt, gnDo, gnBuild, gnDraw, gnSecDraw, gnClampDock, gnClaimOpen,
  relic: () => { const r = gnRd().rel; return r ? Object.assign({}, r) : null; }, relicId: () => { const r = gnRd().rel; return r ? r.id : null; } };
