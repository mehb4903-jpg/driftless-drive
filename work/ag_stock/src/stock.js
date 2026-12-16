/* ── V129 coast stock market (agent ag_stock, FUTURE phase 5) ──
   Six made-up companies tied to the game: Velocity Motors (the car dealer), Coastline Gaming (runs the casino), Harbor Retail Trust (owns the mall),
   Seaboard Petroleum (coast oil), Coast Insurance and Caldera Gold & Mining (the old volcano's gold).
   1. One market for everyone, with no presence. A price is a pure function of the shared clock: tick k = floor(NET.now() / 60 s) (NET.now is Date.now).
      log price = a seeded, bounded multi-scale noise walk per company (5 octaves, 8 min to a week) + an event term, clamped to 0.4x..2.6x the base price.
      The event term is a decaying sum (x0.98 a tick, 180 ticks) of per-tick signals that come only from shared schedules:
      - the weather schedule wxAt(ms) (never the forced weather, never WX.k): wet, foggy and stormy roads mean crashes (dealer up), storms mean claims
        (insurance down) and shut rigs (oil up), heat sells fuel and ice cream at the mall;
      - the UFO schedule (ufEvent): abductions are claims (insurance down);
      - seeded one-off events on the clock (SKEV): highway pile-ups (dealer up), casino jackpots (casino down), mall shoplifting waves and armed robberies
        (mall down), volcano tremors / venting / empty surveys (gold), rig repairs (oil). Phase 6 can line its eruptions up with skEvents('erup', a, b).
      Street races have no shared schedule (players host them), so they are not in the price.
   2. Your own crashes, big casino wins and mall robberies never touch the price. They nudge a small local "your view" number per company, shown apart
      from the price (key dd-stockn, cosmetic), plus a news line. So nothing you do can raise the price you sell at: the pump is 0, below the fee.
   3. Trading: buy/sell at the current tick's shared price, fee 1.5% (min $10) each way (a money sink), at most 2,000 shares per company, prices bounded,
      cash after a sale kept under 1e9. Dividends: every 4 h each company may pay (seeded, 0.2-0.6% of the price at the period start) on the fewest
      shares held through the whole period (shares bought mid-period earn nothing for it), paid once per id 'd:CO:period'.
   Saves: 'dd-stocks' MONEY-LIKE, device-local, never synced or imported: { v, h (shares), cb (cost basis), lo (period, fewest shares), tx (trade ids),
          dp (dividend ids), seen (latest clock a trade/dividend used), fee, dv, log }. Every write happens inside the Web Lock 'dd-stocks' on a fresh read
          (V129: no lock, no trade or dividend while storage is shared between tabs), with dd-cash adopted from storage first. A buy saves the position, then takes the cash; a sale saves the
          smaller holding and its id, then pays (both in one task, so a reload cannot split them). A clock more than 2 min behind 'seen' cannot trade.
          'dd-stockn' cosmetic, device-local: { ls: { CO: [view, t] }, news: [[t, text]] }.
   Presence: none. Controls: U, the Market menu button, controller L3+R3 (click both sticks); in the panel arrows / D-pad move, Enter / A press,
   1/2/3 or X set the amount, Esc / U / B or the sticky Close row close. A price ticker runs above the downtown newsstand. */
const SKK = 'dd-stocks', SKNK = 'dd-stockn', SKT = 60000, SKW = 180, SKD = 0.98, SKN = 90, SKFEE = 0.015, SKFMIN = 10, SKMAX = 2000, SKDVP = 4 * 3600000, SKDVN = 6,
  SKCAP = 999999999, SKBACK = 120000, SKTXN = 200, SKDPN = 400, SKQ = [1, 10, 100];
const SKCO = [
  { id: 'VLM', n: 'Velocity Motors', what: 'the car dealer: crashes sell cars', p0: 120, col: '#e2483a' },
  { id: 'CGC', n: 'Coastline Gaming', what: 'runs the casino: big wins cost it', p0: 85, col: '#d4a017' },
  { id: 'HRT', n: 'Harbor Retail Trust', what: 'owns the mall: robberies hurt', p0: 60, col: '#35a7ff' },
  { id: 'SBP', n: 'Seaboard Petroleum', what: 'coast oil: heat and storms', p0: 140, col: '#b08a5e' },
  { id: 'CIN', n: 'Coast Insurance', what: 'storms and UFOs mean claims', p0: 95, col: '#4fbf8a' },
  { id: 'CGM', n: 'Caldera Gold & Mining', what: 'gold under the old volcano', p0: 45, col: '#ffd23a' }];
SKCO.forEach((c, i) => { c.i = i; });
const SKOCT = [[8, 0.012], [45, 0.035], [240, 0.07], [1440, 0.11], [10080, 0.14]];
const SKWX = { sun: [0, 0, 0, 0, 0.03, 0], rain: [0.12, 0, 0.05, 0, -0.08, 0], fog: [0.18, 0, 0, 0, -0.02, 0], storm: [0.3, 0, -0.04, 0.2, -0.6, 0.02], heat: [0, 0.03, 0.04, 0.12, 0, 0] };
const SKEV = [
  { k: 'pile', L: 7200000, p: 0.45, c: 0, s: 4, sd: 7101, t: 'Pile-up on the coast highway: Velocity Motors busy' },
  { k: 'jack', L: 5400000, p: 0.4, c: 1, s: -4, sd: 7111, t: 'A high roller hit a casino jackpot: Coastline Gaming pays out' },
  { k: 'lift', L: 1200000, p: 0.25, c: 2, s: -1, sd: 7121, t: 'Shoplifting wave at the mall' },
  { k: 'rob', L: 10800000, p: 0.35, c: 2, s: -4, sd: 7131, t: 'Armed robbery at the mall: Harbor Retail Trust slips' },
  { k: 'trem', L: 10800000, p: 0.4, c: 5, s: 4, sd: 7141, t: 'Tremors under the old volcano: gold rush talk' },
  { k: 'erup', L: 43200000, p: 0.3, c: 5, s: 8, sd: 7151, t: 'The volcano vents: fresh gold veins reported' },
  { k: 'dry', L: 21600000, p: 0.3, c: 5, s: -3, sd: 7161, t: 'A gold survey comes up empty' },
  { k: 'rig', L: 14400000, p: 0.3, c: 3, s: 3, sd: 7171, t: 'An offshore rig shuts for repairs: oil up' }];
const SKDP = Array.from({ length: SKW }, (_, j) => Math.pow(SKD, j));
const SK = { pan: false, ready: false, mem: null, nmem: null, sig: '', fi: 0, q: 10, uiT: 0, dvT: 3, pollT: 0, busy: false, dvBusy: false, sc: new Map(), pc: new Map(), gpPrev: [], padT: -1e9, errs: 0,
  tick: null, tkT: 0, tkTxt: '', tkW: 0, tkK: -1, mallN: -1, last: null, why: '' };
const skNow = () => NET.now();
const skTick = ms => Math.floor(ms / SKT);
const skI = (v, a, b, d) => Number.isFinite(v) ? clamp(Math.round(v), a, b) : d;
const skM = n => '$' + (Math.round(n * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/* ── the shared price ── */
function skNoise(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return mix(rnd2(i, s) * 2 - 1, rnd2(i + 1, s) * 2 - 1, u); }
function skBase(i, k) { let v = 0; for (let j = 0; j < SKOCT.length; j++) v += SKOCT[j][1] * skNoise(k / SKOCT[j][0], 9000 + i * 37 + j * 7); return v; }
function skEvTick(E, j) { if (rnd2(j, E.sd) >= E.p) return -1; return Math.floor((j * E.L + SKT + Math.floor(rnd2(j, E.sd + 1) * (E.L - 2 * SKT))) / SKT); }
function skUfo(t) { try { return ufOn(ufEvent(Math.floor(t / UFP)), t); } catch (e) { return false; } }
function skSig(k) {                                         /* the shared signals of tick k (weather schedule, UFO schedule, seeded events) */
  let s = SK.sc.get(k); if (s) return s; s = [0, 0, 0, 0, 0, 0]; const t = k * SKT + SKT / 2;
  let w = 'sun'; try { w = wxAt(t); } catch (e) { w = 'sun'; } const a = SKWX[w] || SKWX.sun; for (let i = 0; i < 6; i++) s[i] += a[i];
  if (skUfo(t)) s[4] -= 0.3;
  for (const E of SKEV) if (skEvTick(E, Math.floor(k * SKT / E.L)) === k) s[E.c] += E.s;
  if (SK.sc.size > 3000) SK.sc.clear(); SK.sc.set(k, s); return s;
}
function skPx(i, k, e) { const c = SKCO[i], lg = skBase(i, k) + clamp(e * 0.01, -0.35, 0.35); return Math.round(clamp(c.p0 * Math.exp(lg), c.p0 * 0.4, c.p0 * 2.6) * 100) / 100; }
function skEvTerm(k) { const e = [0, 0, 0, 0, 0, 0]; for (let j = 0; j < SKW; j++) { const s = skSig(k - j), w = SKDP[j]; for (let i = 0; i < 6; i++) e[i] += s[i] * w; } return e; }   /* the decayed sum of shared signals */
function skPrices(k) {                                      /* all six prices at tick k: the same on every page with the same clock */
  let p = SK.pc.get(k); if (p) return p; const e = skEvTerm(k);
  p = SKCO.map((c, i) => skPx(i, k, e[i])); if (SK.pc.size > 800) SK.pc.clear(); SK.pc.set(k, p); return p;
}
const skPrice = (i, ms) => skPrices(skTick(ms == null ? skNow() : ms))[i];
function skSeries(i, k1, n) { const L = []; for (let k = k1 - (n || SKN); k <= k1; k++) L.push(skPrices(k)[i]); return L; }
function skEvents(kind, a, b) {                             /* seeded events of one kind between shared times a and b: [{ k, t, c, s, text }] */
  const out = []; for (const E of SKEV) { if (kind && E.k !== kind) continue;
    for (let j = Math.floor(a / E.L); j <= Math.floor(b / E.L); j++) { const k = skEvTick(E, j); if (k < 0) continue; const t = k * SKT; if (t >= a && t <= b) out.push({ k: E.k, t, c: E.c, s: E.s, text: E.t }); } }
  return out.sort((x, y) => x.t - y.t);
}
function skNews(now) {                                      /* what moved the market lately (shared), newest first */
  const a = now - 3 * 3600000, L = skEvents(null, a, now).map(e => [e.t, e.text]);
  try { for (let t = Math.floor(a / SKT) * SKT; t <= now; t += 6 * SKT) { const sp = wxSpell(t); if (sp.k === 'storm' && sp.a >= a && sp.a <= now && !L.some(q => q[0] === sp.a)) L.push([sp.a, 'Storm on the coast: Coast Insurance braces for claims, oil rigs shut']); } } catch (e) { /* no weather */ }
  try { for (let j = Math.floor(a / UFP); j <= Math.floor(now / UFP); j++) { const e = ufEvent(j); if (e.a >= a && e.a <= now) L.push([e.a, 'UFO over ' + e.nm + ': abduction claims at Coast Insurance']); } } catch (e) { /* no UFOs */ }
  return L.sort((x, y) => y[0] - x[0]);
}
function skDiv(i, p) { if (rnd2(p, 7300 + i) >= 0.45) return 0; const px = skPrices(p * (SKDVP / SKT))[i]; return Math.round(px * (0.002 + 0.004 * rnd2(p, 7400 + i)) * 100) / 100; }
const skFee = gross => Math.max(SKFMIN, Math.round(gross * SKFEE));
/* ── saves (always read fresh) ── */
function skJson(k, mem) { let o = null; try { const s = localStorage.getItem(k); if (s != null) o = JSON.parse(s); } catch (e) { o = null; } if (!o && mem) { try { o = JSON.parse(mem); } catch (e) { o = null; } }
  return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
function skRd() {                                           /* MONEY-LIKE, device-local */
  const o = skJson(SKK, SK.mem), A = v => Array.isArray(v) ? v : [], out = { v: 1, h: {}, cb: {}, lo: {}, tx: [], dp: [], seen: 0, fee: 0, dv: 0, log: [] };
  for (const c of SKCO) { const n = o.h && o.h[c.id]; if (Number.isInteger(n) && n > 0) out.h[c.id] = Math.min(n, SKMAX);
    const b = o.cb && o.cb[c.id]; if (out.h[c.id] && Number.isFinite(b) && b >= 0) out.cb[c.id] = Math.min(Math.round(b), 1e9);
    const l = o.lo && o.lo[c.id]; if (Array.isArray(l) && Number.isInteger(l[0]) && Number.isInteger(l[1]) && l[1] >= 0) out.lo[c.id] = [l[0], Math.min(l[1], SKMAX)]; }
  out.tx = A(o.tx).filter(x => typeof x === 'string' && /^[bs]:[0-9a-z]{4,12}$/.test(x)).slice(-SKTXN);
  out.dp = A(o.dp).filter(x => typeof x === 'string' && /^d:[A-Z]{3}:\d{1,9}$/.test(x)).slice(-SKDPN);
  out.seen = skI(o.seen, 0, 9e15, 0); out.fee = skI(o.fee, 0, 1e12, 0); out.dv = skI(o.dv, 0, 1e12, 0);
  for (const a of A(o.log)) if (Array.isArray(a) && a.length === 2 && Number.isFinite(a[0]) && typeof a[1] === 'string') out.log.push([a[0], a[1].slice(0, 90)]);
  out.log = out.log.slice(-12); return out;
}
function skWr(o) { o.tx = o.tx.slice(-SKTXN); o.dp = o.dp.slice(-SKDPN); o.log = o.log.slice(-12); const s = JSON.stringify(o); SK.mem = s; try { localStorage.setItem(SKK, s); } catch (e) { /* memory keeps it */ } SK.sig = ''; }
const skLog = (R, t) => { R.log.push([skNow(), t]); R.log = R.log.slice(-12); };
function skNRd() { const o = skJson(SKNK, SK.nmem), out = { ls: {}, news: [] };
  for (const c of SKCO) { const s = o.ls && o.ls[c.id]; if (Array.isArray(s) && Number.isFinite(s[0]) && Number.isFinite(s[1])) out.ls[c.id] = [clamp(s[0], -0.2, 0.2), s[1]]; }
  if (Array.isArray(o.news)) for (const a of o.news) if (Array.isArray(a) && a.length === 2 && Number.isFinite(a[0]) && typeof a[1] === 'string') out.news.push([a[0], a[1].slice(0, 90)]);
  out.news = out.news.slice(-8); return out; }
function skNWr(o) { const s = JSON.stringify(o); SK.nmem = s; try { localStorage.setItem(SKNK, s); } catch (e) { /* memory keeps it */ } SK.sig = ''; }
function skView(N, i, now) { const s = N.ls[SKCO[i].id]; return s ? s[0] * Math.pow(0.5, Math.max(0, now - s[1]) / 1800000) : 0; }
function skNudge(i, v, txt) {                               /* your own doings: a local view and a news line, never the price */
  const N = skNRd(), now = skNow(), c = SKCO[i]; N.ls[c.id] = [clamp(skView(N, i, now) + v, -0.2, 0.2), now]; N.news.push([now, txt]); N.news = N.news.slice(-8); skNWr(N);
}
function skCash() {                                         /* adopt the stored cash (another tab may have changed it) before any money moves */
  try { const v = parseInt(localStorage.getItem('dd-cash'), 10); if (v >= 0 && v !== MONEY.v) { MONEY.v = v; addCash(0); } } catch (e) { /* storage unavailable */ }
  return MONEY.v;
}
/* V129: the V127 dd-cash listener takes e.newValue, but a storage event can arrive after this tab has written a newer dd-cash itself (two tabs
   trading at once: B's event is delivered after A's own later step), so MONEY.v went back to the older value (tabs.js: 292221 vs stored 293290),
   and the next plain addCash or vkFlush would write that stale value back. Registered after it, this listener re-reads what is stored now. */
addEventListener('storage', e => { if (e.key !== 'dd-cash') return; try { const v = parseInt(localStorage.getItem('dd-cash'), 10);
  if (v >= 0 && v !== MONEY.v) { MONEY.v = v; const el = $('cash'); if (el) el.textContent = '$' + v.toLocaleString('en-US'); } } catch (e2) { /* storage unavailable */ } });
function skShared() { try { void localStorage.length; return true; } catch (e) { return false; } }   /* storage other tabs can see (else every tab is on its own) */
const skCanLock = () => { try { return !!(navigator.locks && navigator.locks.request); } catch (e) { return false; } };
const SKNOLOCK = 'this browser has no Web Locks, so trading is off here (two tabs could otherwise make money from nothing)';
function skLocked(fn) {                                     /* one money step at a time across tabs (Web Lock); fn runs once, or never */
  /* V129: without the lock, two tabs read stale copies of dd-stocks / dd-cash and the last write wins: a sale undone by the other tab's buy keeps
     both the shares and the cash (tabs.js measured +$400..+$2,271 in 12 rounds). So no lock, no money step, whenever storage is shared between
     tabs. With no shared storage (memory only) each tab is alone and the step runs as before. A lock request that fails is refused, never run unlocked. */
  return new Promise(res => { let ran = false; const go = () => { if (ran) return null; ran = true; let r; try { r = fn(); } catch (e) { r = { ok: false, why: 'error' }; if (SK.errs++ < 4) console.error('stock', e); } res(r); return null; };
    const no = why => { if (ran) return; ran = true; SK.why = why; res({ ok: false, pay: 0, why }); };
    if (!skShared()) { go(); return; }                       /* memory only: no other tab can see this tab's saves */
    if (!skCanLock()) { no(SKNOLOCK); return; }
    try { navigator.locks.request('dd-stocks', go).catch(() => no('the market lock failed: try again')); } catch (e) { no('the market lock failed: try again'); } });
}
const skRid = () => (Math.floor(Math.random() * 2176782336)).toString(36).padStart(6, '0');
/* ── dividends: due ones settle on the holdings as they were (fewest shares through the period) ── */
function skRoll(R, now) {
  const p = Math.floor(now / SKDVP); let pay = 0, ch = false; const lines = [];
  for (const c of SKCO) { const h = R.h[c.id] || 0, lo = R.lo[c.id];
    if (!lo) { if (h > 0) { R.lo[c.id] = [p, h]; ch = true; } continue; }
    if (lo[0] >= p) continue;                               /* the same period, or the clock went back */
    for (let q = Math.max(lo[0], p - SKDVN); q < p; q++) { const n = q === lo[0] ? lo[1] : h, id = 'd:' + c.id + ':' + q; if (n <= 0 || R.dp.includes(id)) continue;
      const d = skDiv(c.i, q); if (!(d > 0)) continue; const amt = Math.floor(n * d); if (amt <= 0) continue; R.dp.push(id); pay += amt; lines.push(c.id + ' ' + skM(d) + ' x ' + n); }
    if (h > 0) R.lo[c.id] = [p, h]; else delete R.lo[c.id]; ch = true; }
  return { pay, lines, ch };
}
function skDivPay() {
  return skLocked(() => { const now = skNow(), R = skRd(); if (now < R.seen - SKBACK) return { pay: 0 }; const r = skRoll(R, now); if (!r.ch && !r.pay) return r;
    if (r.pay > 0) { if (skCash() + r.pay > SKCAP) return { pay: 0, why: 'cap' }; R.dv += r.pay; skLog(R, 'Dividends ' + $$(r.pay) + ' (' + r.lines.join(', ') + ')'); }
    R.seen = Math.max(R.seen, now); skWr(R);                /* the ids are saved first, then the cash */
    if (r.pay > 0) { addCash(r.pay); toast('Dividends paid: ' + $$(r.pay)); }
    return r; });
}
/* ── trading ── */
function skTrade(side, i, q, id) {
  return skLocked(() => {
    const c = SKCO[i]; q = Math.floor(q); if (!c || !(q >= 1) || (side !== 'b' && side !== 's')) return { ok: false, why: 'bad order' };
    const now = skNow(), R = skRd(), tid = side + ':' + (id && /^[0-9a-z]{4,12}$/.test(id) ? id : skRid());
    if (R.tx.includes(tid)) return { ok: false, why: 'already done' };
    if (now < R.seen - SKBACK) return { ok: false, why: 'your clock is behind your last trade' };
    const dv = skRoll(R, now), px = skPrice(i, now), h = R.h[c.id] || 0, cash = skCash();
    if (side === 'b') { if (h + q > SKMAX) return { ok: false, why: 'at most ' + SKMAX.toLocaleString('en-US') + ' shares of ' + c.id };
      const gross = px * q, fee = skFee(gross), cost = Math.ceil(gross + fee); if (cash < cost) return { ok: false, why: 'not enough cash (' + $$(cost) + ')' };
      if (cash - cost + dv.pay > SKCAP) return { ok: false, why: 'cash cap' };
      R.h[c.id] = h + q; R.cb[c.id] = (R.cb[c.id] || 0) + cost; R.lo[c.id] = R.lo[c.id] || [Math.floor(now / SKDVP), 0]; R.tx.push(tid); R.fee += fee; R.seen = Math.max(R.seen, now);
      if (dv.pay > 0) { R.dv += dv.pay; skLog(R, 'Dividends ' + $$(dv.pay)); }
      skLog(R, 'Bought ' + q + ' ' + c.id + ' at ' + skM(px) + ' (fee ' + $$(fee) + ')'); skWr(R);   /* the position is saved, then the cash comes off */
      addCash(-cost); if (dv.pay > 0) addCash(dv.pay); return { ok: true, side, id: c.id, q, px, fee, net: -cost, dv: dv.pay }; }
    if (h < q) return { ok: false, why: 'you hold ' + h + ' ' + c.id };
    const gross = px * q, fee = skFee(gross), net = Math.max(0, Math.floor(gross) - fee); if (cash + net + dv.pay > SKCAP) return { ok: false, why: 'cash cap' };
    const left = h - q; if (left > 0) { R.h[c.id] = left; R.cb[c.id] = Math.round((R.cb[c.id] || 0) * left / h); R.lo[c.id] = [Math.floor(now / SKDVP), Math.min((R.lo[c.id] || [0, left])[1], left)]; }
    else { delete R.h[c.id]; delete R.cb[c.id]; delete R.lo[c.id]; }
    R.tx.push(tid); R.fee += fee; R.seen = Math.max(R.seen, now); if (dv.pay > 0) { R.dv += dv.pay; skLog(R, 'Dividends ' + $$(dv.pay)); }
    skLog(R, 'Sold ' + q + ' ' + c.id + ' at ' + skM(px) + ' (fee ' + $$(fee) + ')'); skWr(R);   /* the sale id and the smaller holding are saved first, then the cash */
    addCash(net + dv.pay); return { ok: true, side, id: c.id, q, px, fee, net, dv: dv.pay };
  });
}
function skOrder(side, i) {                                 /* a button press: one order in flight at a time */
  if (SK.busy || !started) return Promise.resolve(null); const R = skRd(), c = SKCO[i], h = R.h[c.id] || 0, q = side === 's' ? Math.min(SK.q, h) : SK.q; if (q < 1) return Promise.resolve(null);
  SK.busy = true; SK.sig = ''; const id = skRid();
  return skTrade(side, i, q, id).then(r => { SK.busy = false; SK.last = r; SK.sig = '';
    if (r && r.ok) toast((side === 'b' ? 'Bought ' : 'Sold ') + r.q + ' ' + r.id + ' at ' + skM(r.px) + ' · fee ' + $$(r.fee)); else if (r) toast('Order refused: ' + r.why);
    if (SK.pan) skPanDraw(); return r; });
}
function skWorth(R, ms) { const p = skPrices(skTick(ms)); return SKCO.reduce((a, c) => a + (R.h[c.id] || 0) * p[c.i], 0); }
/* ── the panel ── */
const _skBz0 = bzBusy;                                      /* the busy rule of everything before us (business core, truck glue, mall2) */
const skBlocked = () => { try { return _skBz0() || BZ.pan; } catch (e) { return true; } };
function skPanel(on) {
  if (on && !SK.pan && (skBlocked() || !started)) return false;
  SK.pan = !!on; $('skPan').hidden = !on; SK.sig = '';
  if (on) { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false; SK.fi = 0; SK.foc = ''; skPanDraw(); }
  return SK.pan;
}
function skSpark(cv, L, col) {
  const g = cv.getContext('2d'), w = cv.width, h = cv.height; g.clearRect(0, 0, w, h); if (!L.length) return; let a = Math.min(...L), b = Math.max(...L); if (b - a < 1e-6) { a -= 1; b += 1; }
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, h - 0.5); g.lineTo(w, h - 0.5); g.stroke();
  g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); L.forEach((v, j) => { const x = j / Math.max(1, L.length - 1) * (w - 2) + 1, y = h - 2 - (v - a) / (b - a) * (h - 4); if (j) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
}
function skBtn(txt, fn, cls, dis, tag) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fiB' + (cls ? ' ' + cls : ''); b.textContent = txt; if (dis) b.disabled = true; if (tag) b.dataset.sk = tag;
  b.addEventListener('click', ev => { ev.stopPropagation(); fn(); SK.sig = ''; skPanDraw(); }); return b; }
const skMk = (box, tag, cls, txt) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt !== undefined) el.textContent = txt; box.appendChild(el); return el; };
function skPanDraw() {
  if (!SK.pan) return; const now = skNow(), k = skTick(now), R = skRd(), N = skNRd(), p = skPrices(k), p0 = skPrices(k - 60);
  const sig = JSON.stringify([k, MONEY.v, R.h, R.dv, R.fee, R.log.length, N.news.length, SK.q, SKCO.map(c => Math.round(skView(N, c.i, now) * 1000))]);
  const qrow = $('skQ'); for (const b of qrow.querySelectorAll('button[data-sk^="q:"]')) b.classList.toggle('on', +b.dataset.sk.slice(2) === SK.q);
  if (sig === SK.sig) return; SK.sig = sig; const box = $('skB'); box.textContent = '';
  const worth = skWorth(R, now), basis = SKCO.reduce((a, c) => a + (R.cb[c.id] || 0), 0);
  if (!skCanLock() && skShared()) skMk(box, 'div', 'fiI', 'Trading is off: ' + SKNOLOCK + '.');
  skMk(box, 'div', 'fiI', 'Prices are shared: every player sees the same ones. They move with the weather, storms, UFOs and coast news. Fee 1.5% (min $10) each way; up to 2,000 shares a company; dividends every 4 h on shares held the whole time.');
  skMk(box, 'div', 'skSum', 'Holdings ' + $$(Math.round(worth)) + (basis ? ' · ' + (worth - basis >= 0 ? '+' : '-') + $$(Math.abs(Math.round(worth - basis))) + ' vs cost' : '') + ' · cash ' + $$(MONEY.v) + ' · fees paid ' + $$(R.fee) + ' · dividends ' + $$(R.dv));
  const pv = []; for (let j = k - SKN; j <= k; j++) { const q = skPrices(j); pv.push(SKCO.reduce((a, c) => a + (R.h[c.id] || 0) * q[c.i], 0)); }
  const cv = skMk(box, 'canvas', 'skCv'); cv.width = 440; cv.height = 46; cv.setAttribute('aria-label', 'Value of your holdings over the last 90 minutes'); skSpark(cv, pv, '#7ee0ff');
  const ul = skMk(box, 'ul', 'fiL bzL');
  for (const c of SKCO) { const px = p[c.i], ch = (px - p0[c.i]) / p0[c.i] * 100, h = R.h[c.id] || 0, vw = skView(N, c.i, now) * 100;
    const li = document.createElement('li'), dot = document.createElement('i'), tx = document.createElement('div'), nm = document.createElement('b'), sm = document.createElement('small'), br = document.createElement('div');
    li.dataset.id = c.id; dot.style.background = c.col; nm.textContent = c.id + ' · ' + c.n + ' ' + skM(px) + ' ' + (ch >= 0 ? '▲' : '▼') + Math.abs(ch).toFixed(1) + '%';
    sm.textContent = c.what + (h ? ' · you hold ' + h + ' (' + $$(Math.round(h * px)) + ')' : '') + (Math.abs(vw) >= 0.05 ? ' · your view ' + (vw > 0 ? '▲' : '▼') + Math.abs(vw).toFixed(1) + '% (not in the price)' : '');
    const sp = document.createElement('canvas'); sp.className = 'skSp'; sp.width = 120; sp.height = 22; tx.append(nm, sm, sp); skSpark(sp, skSeries(c.i, k), c.col);
    br.className = 'bzBr'; const cost = Math.ceil(px * SK.q + skFee(px * SK.q)), sq = Math.min(SK.q, h);
    br.appendChild(skBtn('Buy ' + SK.q, () => skOrder('b', c.i), 'sm', MONEY.v < cost || h + SK.q > SKMAX, 'buy:' + c.id));
    br.appendChild(skBtn('Sell ' + (sq || SK.q), () => skOrder('s', c.i), 'sm sec', sq < 1, 'sell:' + c.id));
    li.append(dot, tx, br); ul.appendChild(li); }
  skMk(box, 'div', 'mlH skH', 'Coast news');
  const nl = skMk(box, 'div', 'fiI skLog'), mine = N.news.slice(-3).map(a => [a[0], a[1] + ' (your view only)']);
  const L = skNews(now).slice(0, 5).concat(mine).sort((x, y) => y[0] - x[0]).slice(0, 6);
  if (!L.length) skMk(nl, 'div', '', 'A quiet market.'); for (const e of L) skMk(nl, 'div', '', Math.max(0, Math.round((now - e[0]) / 60000)) + ' min ago · ' + e[1]);
  if (R.log.length) { skMk(box, 'div', 'mlH skH', 'Your trades'); const lg = skMk(box, 'div', 'fiI skLog'); for (const e of R.log.slice(-4).reverse()) skMk(lg, 'div', '', e[1]); }
  skFocus(0);
}
function skFocL() { return [...$('skPan').querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null); }
function skFocus(d) {                                      /* the focus follows a button's tag (buy:VLM, q:10, close), so a redraw never moves it to another company */
  const L = skFocL(); if (!L.length) return; let i = SK.foc ? L.findIndex(b => b.dataset.sk === SK.foc) : -1;
  if (i < 0) { const all = [...$('skPan').querySelectorAll('button')].filter(b => b.offsetParent !== null), j = all.findIndex(b => b.dataset.sk === SK.foc); i = j < 0 ? 0 : Math.max(0, L.findIndex(b => all.indexOf(b) >= j)); }
  i = ((i + d) % L.length + L.length) % L.length; SK.fi = i; SK.foc = L[i].dataset.sk || ''; L.forEach((b, k) => b.classList.toggle('foc', k === i)); if (d) { try { L[i].scrollIntoView({ block: 'nearest' }); } catch (e) { /* optional */ } } }
function skClick() { const b = skFocL()[SK.fi]; if (b) b.click(); }
function skQty(q) { if (SKQ.includes(q)) { SK.q = q; SK.sig = ''; skPanDraw(); } }
/* ── the newsstand ticker: one small plane, one 1024x64 canvas, drawn only near the kiosk ── */
function skTicker(dt) {
  let T0 = SK.tick; const kio = (() => { try { return nwKiosk(); } catch (e) { return null; } })(); if (!kio) return;
  if (!T0) { const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64; const tex = new T.CanvasTexture(cv), m = new T.Mesh(new T.PlaneGeometry(3.4, 0.34), new T.MeshBasicMaterial({ map: tex }));
    m.position.set(kio.x - Math.sin(kio.yaw) * 0.2, kio.y + 2.6, kio.z - Math.cos(kio.yaw) * 0.2); m.rotation.y = kio.yaw + Math.PI;   /* faces the street */ m.castShadow = m.receiveShadow = false; m.visible = false; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); T0 = SK.tick = { m, cv, tex, off: 0 }; }
  const cam = camera.position, near = fiOut3() && Math.hypot(cam.x - kio.x, cam.z - kio.z) < 140; T0.m.visible = near; if (!near) return;
  const k = skTick(skNow()); if (k !== SK.tkK) { SK.tkK = k; const p = skPrices(k), p0 = skPrices(k - 60); SK.tkTxt = SKCO.map(c => c.id + ' ' + p[c.i].toFixed(2) + ' ' + (p[c.i] >= p0[c.i] ? '▲' : '▼') + Math.abs((p[c.i] - p0[c.i]) / p0[c.i] * 100).toFixed(1) + '%').join('   ·   ') + '   ·   MARKET: U   ·   '; SK.tkW = 0; }
  if ((SK.tkT -= dt) > 0) return; SK.tkT = 0.12; const g = T0.cv.getContext('2d'); g.font = '700 40px "Barlow Condensed", Arial Narrow, sans-serif'; if (!SK.tkW) SK.tkW = Math.max(200, g.measureText(SK.tkTxt).width);
  T0.off = (T0.off + 9) % SK.tkW; g.fillStyle = '#0d1418'; g.fillRect(0, 0, 1024, 64); g.fillStyle = '#7dffb0'; g.textBaseline = 'middle';
  for (let x = -T0.off; x < 1024; x += SK.tkW) g.fillText(SK.tkTxt, x, 34); T0.tex.needsUpdate = true;
}
/* ── what we hook (reassignment only) ── */
{ bzBusy = function () { return _skBz0() || SK.pan; }; Object.assign(window.__biz, { bzBusy }); }
{ const _fb = fiBusy; fiBusy = function () { return _fb() || SK.pan; }; }
{ const _ub = ufBusy; ufBusy = function () { return _ub() || SK.pan; }; }
{ const _ty = ftYield; ftYield = function () { return _ty() || SK.pan; }; Object.assign(window.__truck, { ftYield }); }
{ const _jf = jbFrame; jbFrame = function (dt) { const r = _jf(dt); try { if (SK.pan) { JB.act = null; $('jbP').hidden = true; } } catch (e) { /* jobs must run */ } return r; }; }
{ const _rf = rcFrame; rcFrame = function (dt) { const r = _rf(dt); try { if (SK.pan) { const X = window.__race; if (X) X.RC.act = null; const b = $('rcP'); if (b) b.hidden = true; } } catch (e) { /* races must run */ } return r; }; }
{ const _mh = msHorn; msHorn = function () { if (SK.pan || performance.now() - SK.padT < 400) return; return _mh(); }; }
{ const _me = msEmoMenu; msEmoMenu = function () { if (SK.pan) return; return _me(); }; }
{ const _wo = wreckOut; wreckOut = function () { const r = _wo.apply(this, arguments); try { skNudge(0, 0.01, 'You wrecked a car: dealer chatter up'); } catch (e) { /* the wreck stands */ } return r; }; }
{ const _cc = casCash; casCash = function (o, n) { const r = _cc(o, n); try { if (n >= 10000) skNudge(1, -0.01, 'Your ' + $$(n) + ' casino win: Coastline Gaming grumbles'); } catch (e) { /* the payout stands */ } return r; }; }
function skMallPoll() {                                     /* your own mall raids and shoplifted tills (mall2's ledger, read only) */
  let n = 0; try { const o = JSON.parse(localStorage.getItem('dd-mallr') || 'null'); if (o) n = (Array.isArray(o.rg) ? o.rg.length : 0) + (Array.isArray(o.sl) ? o.sl.length : 0); } catch (e) { return; }
  if (SK.mallN >= 0 && n > SK.mallN) skNudge(2, -0.01 * Math.min(3, n - SK.mallN), 'Trouble at the mall tills: Harbor Retail Trust looks shaky'); SK.mallN = n;
}
{ const _ri = readInput; readInput = function (dt) {            /* the pad: L3+R3 opens the market; in the panel the D-pad moves, A presses, X sets the amount, B closes */
  if (!SK.ready || !started) return _ri(dt);
  let was = SK.pan; const gp = gpPick(); if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !SK.gpPrev[i];
    if (SK.pan) { if (ed(12) || ed(14)) skFocus(-1); if (ed(13) || ed(15)) skFocus(1); if (ed(0)) skClick(); if (ed(2)) skQty(SKQ[(SKQ.indexOf(SK.q) + 1) % SKQ.length]); if (ed(1)) skPanel(false); }
    else if (((B(10) && ed(11)) || (B(11) && ed(10))) && !skBlocked()) { skPanel(true); SK.padT = performance.now(); }
    const now = gp.buttons.map((q, i) => B(i)); SK.gpPrev = now;
    if (was || SK.pan) { for (let i = 0; i < now.length; i++) if (now[i]) gpPrev[i] = true; skPadSync(now); }   /* no other block sees an edge under our panel, nor the press that closed it */
  } else SK.gpPrev = [];
  if (was || SK.pan) { GP.pad = gp; inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; return; }
  _ri(dt);
}; }
function skPadSync(now) { for (const o of [BZ, MLR, JB, UF, FT]) { try { o.gpPrev = now.slice(); } catch (e) { /* optional */ } }
  try { if (window.__race) window.__race.RC.gpPrev = now.slice(); } catch (e) { /* optional */ } try { if (window.__mall2) window.__mall2.ML.gpPrev = now.slice(); } catch (e) { /* optional */ } }
function skFrame(dt) {
  if (!started) return; SK.ready = true;
  if (SK.pan && skBlocked()) skPanel(false);                /* one panel at a time: another one opened over ours */
  if ((SK.dvT -= dt) <= 0 && !SK.dvBusy) { SK.dvT = 5; SK.dvBusy = true; skDivPay().then(() => { SK.dvBusy = false; }, () => { SK.dvBusy = false; }); }
  if ((SK.pollT -= dt) <= 0) { SK.pollT = 3; skMallPoll(); }
  skTicker(dt);
  if (SK.pan && (SK.uiT -= dt) <= 0) { SK.uiT = 0.5; skPanDraw(); }
}
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { skFrame(dt); } catch (e) { if (SK.errs++ < 4) console.error('stock', e); } }; }
addEventListener('storage', e => { if (e.key === SKK) { SK.mem = e.newValue; SK.sig = ''; } else if (e.key === SKNK) { SK.nmem = e.newValue; SK.sig = ''; } });
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'skCss';
  css.textContent = '#skPan{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(540px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.95);border:1px solid #7dffb0;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif);scroll-padding-bottom:64px;overscroll-behavior:contain}#skPan[hidden]{display:none}#skPan .fiT{color:#7dffb0}#skB{display:flex;flex-direction:column;gap:7px}'
    + '#skPan .skSum{font:600 12.5px var(--body,sans-serif);text-align:center;color:#ffd76a}#skPan .skCv{width:100%;height:46px;display:block;background:rgba(255,255,255,.04);border-radius:6px}#skPan .skSp{width:120px;height:22px;display:block;margin-top:2px}'
    + '#skPan .mlH{font:700 13px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#7dffb0;margin-top:4px}#skPan .skLog{text-align:left}#skPan .skLog div{opacity:.9}#skPan .bzL b{text-transform:none}'
    + '#skPan .fiB.sm{min-width:58px}#skQ button.on{background:#7dffb0;color:#0e161e}#skQ{flex-wrap:wrap;gap:6px}#skQ .fiB{min-width:48px}'
    + '#skPan>.fiRow:last-child{position:sticky;bottom:-12px;margin:0 -12px -12px;padding:6px 0 8px;background:rgb(14,22,30);border-radius:0 0 10px 10px;z-index:1}'
    + '@media (max-height:520px){#skPan{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);padding:8px;gap:5px}#skPan>.fiRow:last-child{bottom:-8px;margin:0 -8px -8px;padding:4px 0 6px}#skPan .skCv{height:34px}}'
    + '@media (max-height:360px){#skB>.fiI:first-child{display:none}#skPan .fiT{font-size:15px}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<div id="skPan" data-dock role="dialog" aria-label="Coast stock market" hidden><div class="fiT">Coast market</div><div id="skB"></div><div class="fiRow" id="skQ"><button class="fiB sec sm" type="button" data-sk="q:1">x1</button><button class="fiB sec sm" type="button" data-sk="q:10">x10</button><button class="fiB sec sm" type="button" data-sk="q:100">x100</button><button id="skPx" class="fiB sec" type="button" data-sk="close">Close</button></div></div>');
  for (const b of $('skQ').querySelectorAll('button[data-sk^="q:"]')) b.addEventListener('click', ev => { ev.stopPropagation(); skQty(+b.dataset.sk.slice(2)); });
  $('skPx').addEventListener('click', ev => { ev.stopPropagation(); skPanel(false); });
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $('skPan').addEventListener(ev, e => e.stopPropagation(), { passive: true });
  $('skPan').addEventListener('touchmove', e => { for (let n = e.target; n && n.nodeType === 1; n = n.parentNode) { if (n.scrollHeight > n.clientHeight + 1) { const oy = getComputedStyle(n).overflowY; if (oy === 'auto' || oy === 'scroll') { e.stopPropagation(); return; } } if (n.id === 'skPan') break; } }, { passive: true });
  const b = document.createElement('button'); b.id = 'bStock'; b.type = 'button'; b.textContent = 'Market'; $('tMenu').appendChild(b); b.addEventListener('click', ev => { if (SK.pan) skPanel(false); else if (started) skPanel(true); ev.currentTarget.blur(); });
  const k = document.querySelector('.keys'); if (k) { const kb = document.createElement('b'), s = document.createElement('span'); kb.textContent = 'U'; s.textContent = 'Stock market (controller: click both sticks)'; k.append(kb, s); }
}
addEventListener('keydown', e => {                          /* capture: the panel takes every key while open; U opens it */
  if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
  if (SK.pan) { if (/^F\d+$/.test(c) || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (c === 'Escape' || c === 'KeyU' || c === 'KeyF' || c === 'Backspace') skPanel(false);
    else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(c)) skFocus(-1); else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(c)) skFocus(1);
    else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space') skClick(); else if (c === 'Digit1' || c === 'Numpad1') skQty(1); else if (c === 'Digit2' || c === 'Numpad2') skQty(10); else if (c === 'Digit3' || c === 'Numpad3') skQty(100);
    return; }
  if (!started) return;
  if (c === 'KeyU' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !skBlocked()) { e.preventDefault(); skPanel(true); }
}, true);
window.__stock = { SK, SKCO, SKEV, SKWX, SKK, SKNK, SKT, SKW, SKFEE, SKFMIN, SKMAX, SKDVP, SKCAP, skNow, skTick, skSig, skBase, skEvTerm, skPrices, skPrice, skSeries, skEvents, skNews, skDiv, skFee,
  _test: { cas: n => casCash(casLoad(), n) },
  busyNow: () => ({ bz: bzBusy(), fi: fiBusy(), uf: ufBusy(), ft: ftYield() }),   /* tests: a casino payout through the wrapped casCash */
  skRd, skWr, skNRd, skView, skNudge, skCash, skRoll, skDivPay, skTrade, skOrder, skWorth, skBlocked, skPanel, skPanDraw, skFocus, skClick, skQty, skTicker, skFrame, skMallPoll };
