/* ── V127 the food truck (agent ag_truck, FUTURE phase 4) ──
   Buy it ($45,000) from the Truck panel (menu Truck) or at Velocity Motors in the mall (Secret rides). It is a CARS entry ('ftruck', a box truck under
   the hood, hidden from the garage list) with its own Garage card once owned. Paint, menu (tacos, burgers, fish & chips, ice cream), a roof prop (giant
   burger, hot dog, fish, cone) and three upgrades (grill: faster service, fridge: more stock, speaker: more customers) are bought in the Truck panel.
   Serving: stop the truck (or stand by it, parked) and press F (pad: D-pad up, touch: the prompt) to open the serving window. Customers walk up, queue
   at the hatch and buy over time; F again opens the panel; driving off or walking away closes the window (and cashes out the till).
   Demand: a base rate x crowd x weather x speaker. Crowds: downtown, race start and finish lines while a race is in its lobby or running, the casino's
   street door at night, the mall's door, crash scenes (wrecks seen in the last 2 min). Weather: rain and storms cut every item, fog a little, a heat
   wave sends ice cream up (x2.6). Busy spots add a surge (up to x1.6 on standard items) and bigger orders.
   Saves: 'dd-truck' = STATE (newer wins by t): { v, own, col, menu [4 x 0/1], prop, pr (props owned, bitmask), up [grill, fridge, speaker], drv, t }.
   'dd-ftill' = money-like, device-local: { v, st [stock per item], fish [premium lots { id, n, left, p }], open { tillId: $ }, paid [last 80 till ids],
   tot, n }. Sales go into a till entry keyed by an id per tab and serving session; a cash-out re-reads the key, marks every open till id paid and saves
   that FIRST, then calls addCash once. A till a second tab already paid is never paid again (the other tab starts a fresh id). Stock is bought with
   pay() before it is added. Fish from the HAUL: haulTake(id) removes it (and keeps 't:'+id) before the portions are saved; there is no way back.
   Presence: ftk = 'rrggbb' + serving 0/1 + prop 0..4 (8 chars) while you drive the truck (a netSend proxy, like jb/fh/rc). Others repaint the
   truck and add the prop and the open hatch. Draw calls: decoration +1 (always on the truck), the open hatch +1, the queue +1 (one InstancedMesh).
   Tests: window.__truck. */
const FTK = 'dd-truck', FTMK = 'dd-ftill', FTPRICE = 45000, FTPAID = 80, FTPAINTP = 400, FTQ = 14;
const FTM = [
  { id: 'taco', n: 'Tacos', p: 38, c: 9, col: '#e8a23a' }, { id: 'burger', n: 'Burgers', p: 44, c: 11, col: '#8a4a22' },
  { id: 'fish', n: 'Fish & chips', p: 52, c: 13, col: '#e2c26a' }, { id: 'ice', n: 'Ice cream', p: 30, c: 6, col: '#ffb6d9' }];
const FTWX = { sun: [1, 1, 1, 1], fog: [0.85, 0.85, 0.85, 0.75], rain: [0.55, 0.6, 0.55, 0.3], storm: [0.35, 0.4, 0.35, 0.15], heat: [0.9, 0.85, 0.8, 2.6] };
const FTPAINT = [['Cherry', '#e2483a'], ['Mustard', '#f2c230'], ['Mint', '#2f9d6a'], ['Sky', '#2f6fd1'], ['Bubblegum', '#ff6fd0'], ['Cream', '#f2eee0'], ['Midnight', '#1c1e26'], ['Tangerine', '#ff8a3a']];
const FTPROPS = [{ id: '', n: 'No prop', p: 0 }, { id: 'burger', n: 'Giant burger', p: 2000 }, { id: 'dog', n: 'Hot dog', p: 2000 }, { id: 'fish', n: 'Big fish', p: 2500 }, { id: 'cone', n: 'Ice cream cone', p: 2000 }];
const FTUP = [{ n: 'Grill', d: 'faster service', p: [6000, 15000, 32000] }, { n: 'Fridge', d: 'more stock', p: [4000, 10000, 24000] }, { n: 'Speaker', d: 'more customers', p: [5000, 12000, 28000] }];
const FTCAR = { id: 'ftruck', name: 'Food Truck', type: 'truck', color: '#e2483a', accel: 8, vmax: 38, grip: 8.4, driftGrip: 1.7, offDrag: 0.35, mass: 1.6, secret: true, hidden: true, blurb: 'Your food truck. Park where the crowds are and open the window (F).' };
CARS.push(FTCAR); const FTI = CARS.length - 1;
const FT = { rec: null, tm: null, tillId: null, act: null, pan: false, fi: 0, sig: '', uiT: 0, padT: -1e9, gpPrev: [], errs: 0, boot: false,
  srv: { on: false, ax: 0, az: 0, q: [], gone: [], arr: 0, svcT: 0, seed: 12345, sold: 0, earn: 0, lost: 0, t: 0, onFoot: false },
  ctx: { t: -1e9, m: 1, why: [], wx: 'sun', lam: 0 }, wrecks: new Map(), cust: null, custMat: null, card: null, mapT: 0 };
const ftNow = () => NET.now();
/* ── STATE: dd-truck (newer wins by t) ── */
function ftClean(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const I = (v, a, b, d) => Number.isInteger(v) ? clamp(v, a, b) : d;
  const menu = [0, 1, 2, 3].map(i => Array.isArray(o.menu) ? (o.menu[i] ? 1 : 0) : (i < 2 ? 1 : 0)); if (!menu.some(Boolean)) menu[0] = 1;
  return { v: 1, own: o.own ? 1 : 0, col: hexOK(o.col) ? o.col.toLowerCase() : FTPAINT[0][1], menu, prop: I(o.prop, 0, FTPROPS.length - 1, 0), pr: I(o.pr, 0, 31, 1) | 1,
    up: [0, 1, 2].map(i => I(Array.isArray(o.up) ? o.up[i] : 0, 0, 3, 0)), drv: o.drv ? 1 : 0, t: Number.isFinite(o.t) ? o.t : 0 };
}
function ftLoad() { if (FT.rec) return FT.rec; let o = null; try { o = JSON.parse(localStorage.getItem(FTK) || 'null'); } catch (e) { o = null; } FT.rec = ftClean(o); return FT.rec; }
function ftSave(bump) { const o = ftLoad(); if (bump) o.t = Math.max(Date.now(), o.t + 1); try { localStorage.setItem(FTK, JSON.stringify(o)); } catch (e) { /* storage unavailable: memory still has it */ } FT.sig = ''; }
const ftMerge = (a, b) => (b && b.t > a.t ? b : a);          /* STATE: the newer record wins as a whole */
addEventListener('storage', e => { if (e.key !== FTK) return; try { const o = ftClean(JSON.parse(e.newValue || 'null')); const m = ftMerge(ftLoad(), o); if (m !== FT.rec) { FT.rec = m; FTCAR.color = m.col; FT.sig = ''; ftCardShow(); if (m.own && document.visibilityState !== 'hidden') ftLockAsk(); } } catch (err) { /* ignore */ } });
const ftOwned = () => !!ftLoad().own;
/* ── money-like: dd-ftill (device-local; re-read from storage before every change, so two tabs never pay one till twice) ── */
function tmClean(o) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const I = (v, a, b) => Number.isInteger(v) ? clamp(v, a, b) : 0;
  const open = {}; if (o.open && typeof o.open === 'object' && !Array.isArray(o.open)) for (const k of Object.keys(o.open).slice(0, 40)) if (/^t[a-z0-9]{4,30}$/.test(k)) { const v = I(o.open[k], 0, 1e7); if (v > 0) open[k] = v; }
  const fish = Array.isArray(o.fish) ? o.fish.filter(f => f && typeof f.id === 'string' && f.id.length <= 40 && typeof f.n === 'string' && Number.isInteger(f.left) && f.left > 0 && Number.isInteger(f.p) && f.p > 0)
    .slice(0, 12).map(f => ({ id: f.id, n: f.n.slice(0, 32), left: clamp(f.left, 1, 60), p: clamp(f.p, 1, 2000) })) : [];
  return { v: 1, st: [0, 1, 2, 3].map(i => I(Array.isArray(o.st) ? o.st[i] : 0, 0, 1000)), fish, open, paid: Array.isArray(o.paid) ? o.paid.filter(x => typeof x === 'string' && x.length <= 40).slice(-FTPAID) : [], tot: I(o.tot, 0, 1e12), n: I(o.n, 0, 1e9) };
}
function tmLoad(fresh) {
  if (FT.tm && !fresh) return FT.tm; let o;
  try { const s = localStorage.getItem(FTMK); o = tmClean(JSON.parse(s || 'null')); } catch (e) { if (FT.tm) return FT.tm; o = tmClean(null); }
  FT.tm = o; return o;
}
function tmSave(o) { FT.tm = o; try { localStorage.setItem(FTMK, JSON.stringify(o)); } catch (e) { /* storage unavailable: memory still has it */ } FT.sig = ''; }
const ftCap = () => 30 + 25 * ftLoad().up[1];
const ftTill = () => { const o = tmLoad(true); let s = 0; for (const k in o.open) if (!o.paid.includes(k)) s += o.open[k]; return s; };
const ftNewTill = () => 't' + Math.floor(Date.now()).toString(36) + Math.floor(Math.random() * 2e9).toString(36);
/* ── one tab runs the truck: localStorage is copied between tabs with a delay, so two tabs that both wrote stock or paid tills could each act on a stale copy.
   The money-like actions (serve, restock, fish onto the menu, cash out) need the 'dd-ftruck' Web Lock (held while the tab is visible or serving; let go when hidden,
   freed by the browser when the tab closes or reloads). Without Web Locks: a heartbeat in 'dd-ftlock' { tab, hb } (the tab id lives in sessionStorage, so a reload keeps it). ── */
const FTL = { held: false, want: false, rel: null, mode: '', tab: '', hbT: 0 };
function ftTab() {
  if (FTL.tab) return FTL.tab; let t = ''; try { t = sessionStorage.getItem('dd-ftab') || ''; } catch (e) { t = ''; }
  if (!/^[a-z0-9]{6,24}$/.test(t)) { t = Math.floor(Math.random() * 2e9).toString(36) + Date.now().toString(36).slice(-5); try { sessionStorage.setItem('dd-ftab', t); } catch (e) { /* optional */ } } return (FTL.tab = t);
}
function ftLockGot() { FTL.held = true; FTL.want = false; FT.tm = null; tmLoad(true); FT.sig = ''; }
function ftHbTry() {
  let o = null; try { o = JSON.parse(localStorage.getItem('dd-ftlock') || 'null'); } catch (e) { o = null; } const now = Date.now();
  if (!o || typeof o !== 'object' || o.tab === ftTab() || !(now - o.hb < 15000)) { try { localStorage.setItem('dd-ftlock', JSON.stringify({ tab: ftTab(), hb: now })); } catch (e) { /* storage unavailable: this tab runs it */ } ftLockGot(); FTL.hbT = 4; }
}
function ftLockAsk() {                                       /* queue for the lock: granted at once, or when the tab that holds it lets go */
  if (FTL.held || FTL.want) return; FTL.want = true;
  try { if (navigator.locks && navigator.locks.request) { FTL.mode = 'locks'; navigator.locks.request('dd-ftruck', () => { if (!FTL.want) return null; ftLockGot(); return new Promise(res => { FTL.rel = res; }); }).catch(() => { FTL.want = false; }); return; } } catch (e) { /* no Web Locks */ }
  FTL.mode = 'hb'; FTL.want = false; ftHbTry();
}
function ftLockDrop() {
  FTL.want = false; if (!FTL.held) return; FTL.held = false;
  if (FTL.rel) { const r = FTL.rel; FTL.rel = null; r(); } else if (FTL.mode === 'hb') { try { const o = JSON.parse(localStorage.getItem('dd-ftlock') || 'null'); if (o && o.tab === ftTab()) localStorage.setItem('dd-ftlock', JSON.stringify({ tab: '', hb: 0 })); } catch (e) { /* optional */ } }
}
function ftLockFrame(dt) {                                   /* heartbeat mode: refresh, or notice another tab took over */
  if (FTL.mode !== 'hb') return; if (!FTL.held) { if ((FTL.hbT -= dt) <= 0) { FTL.hbT = 3; if (ftOwned() && document.visibilityState !== 'hidden') ftHbTry(); } return; }
  if ((FTL.hbT -= dt) > 0) return; FTL.hbT = 4; let o = null; try { o = JSON.parse(localStorage.getItem('dd-ftlock') || 'null'); } catch (e) { o = null; }
  if (o && o.tab && o.tab !== ftTab() && Date.now() - o.hb < 15000) { FTL.held = false; if (FT.srv.on) { FT.srv.on = false; FT.srv.q = []; toast('Your food truck opened in another tab'); } return; }
  try { localStorage.setItem('dd-ftlock', JSON.stringify({ tab: ftTab(), hb: Date.now() })); } catch (e) { /* optional */ }
}
function ftRun(quiet) { if (FTL.held) return true; if (!quiet) toast('Your food truck is open in another tab: close it there to use it here'); if (ftOwned() && document.visibilityState !== 'hidden') ftLockAsk(); return false; }
document.addEventListener('visibilitychange', () => { try { if (document.visibilityState === 'hidden') { if (!FT.srv.on) ftLockDrop(); } else if (ftOwned()) ftLockAsk(); } catch (e) { /* optional */ } });
function ftCashOut(quiet) {                                  /* pays every open till once: the ids are saved as paid first, then the cash moves */
  if (!ftRun(quiet)) return 0; const o = tmLoad(true); let sum = 0;
  for (const id of Object.keys(o.open)) { const a = o.open[id]; delete o.open[id]; if (o.paid.includes(id)) continue; o.paid.push(id); sum += a; }
  if (o.paid.length > FTPAID) o.paid = o.paid.slice(-FTPAID); tmSave(o); if (FT.tillId && o.paid.includes(FT.tillId)) FT.tillId = null;
  if (sum > 0) { addCash(sum); if (!quiet) toast('Till cashed out: ' + $$(sum)); } return sum;
}
/* ── buying and customizing ── */
function ftCardShow() { if (FT.card) FT.card.hidden = !ftOwned(); }
function ftBuy() {
  if (ftOwned()) { toast('You already own the food truck'); return false; }
  if (!pay(FTPRICE, 'the Food Truck')) return false; const o = ftLoad(); o.own = 1; ftSave(true); ftCardShow(); ftLockAsk();
  toast('The food truck is yours! Drive it from the Truck panel or the Garage'); return true;
}
function ftPaint(col) { const o = ftLoad(); if (!o.own || !hexOK(col)) return false; col = col.toLowerCase(); if (o.col === col) return true; if (!pay(FTPAINTP, 'a paint job')) return false; o.col = col; FTCAR.color = col; ftSave(true); toast('Fresh paint'); return true; }
function ftProp(i) {
  const o = ftLoad(); if (!o.own || !FTPROPS[i]) return false; if (o.prop === i) return true;
  if (!(o.pr & (1 << i))) { if (!pay(FTPROPS[i].p, FTPROPS[i].n)) return false; o.pr |= 1 << i; }
  o.prop = i; ftSave(true); toast(FTPROPS[i].n + (i ? ' on the roof' : '')); return true;
}
function ftMenu(i, on) { const o = ftLoad(); if (!o.own || !FTM[i]) return false; const m = o.menu.slice(); m[i] = on ? 1 : 0; if (!m.some(Boolean)) { toast('Keep at least one thing on the menu'); return false; } o.menu = m; ftSave(true); return true; }
function ftUpgrade(k) {
  const o = ftLoad(), u = FTUP[k]; if (!o.own || !u) return false; const lv = o.up[k]; if (lv >= 3) { toast(u.n + ' is maxed out'); return false; }
  if (!pay(u.p[lv], u.n + ' upgrade')) return false; o.up[k] = lv + 1; ftSave(true); toast(u.n + ' level ' + (lv + 1) + ': ' + u.d); return true;
}
function ftRestock(i) {                                      /* fills item i to the fridge's capacity, or as much as you can pay for (money leaves first) */
  if (!ftOwned() || !FTM[i] || !ftRun()) return 0; const o = tmLoad(true), need = ftCap() - o.st[i]; if (need <= 0) { toast(FTM[i].n + ': the fridge is full'); return 0; }
  const k = Math.min(need, Math.floor(MONEY.v / FTM[i].c)); if (k <= 0) { toast('Not enough cash for ' + FTM[i].n.toLowerCase()); return 0; }
  if (!pay(k * FTM[i].c, FTM[i].n + ' stock')) return 0; const o2 = tmLoad(true); o2.st[i] = Math.min(1000, o2.st[i] + k); tmSave(o2); toast(FTM[i].n + ' +' + k + ' (' + $$(k * FTM[i].c) + ')'); return k;
}
function ftFishLot(it) { const val = Math.max(1, haulValue(it)), left = clamp(Math.round(val / 60), 1, 40), p = clamp(Math.round(val * 1.3 / left), 30, 2000); return { left, p }; }
function ftAddFish(id) {                                     /* a caught fish goes on the menu as premium fish & chips: out of the HAUL first, then the portions are saved */
  if (!ftOwned() || !ftRun()) return 0; const it0 = haulList('fish').find(q => q.id === id); if (!it0) return 0;
  if (tmLoad(true).fish.length >= 12) { toast('The fridge has no room for more fish'); return 0; }
  const it = haulTake(id); if (!it) return 0; const lot = ftFishLot(it), o = tmLoad(true);
  o.fish.push({ id: it.id, n: it.n.slice(0, 32), left: lot.left, p: lot.p }); tmSave(o);
  if (!ftLoad().menu[2]) ftMenu(2, true); toast(it.n + ': ' + lot.left + ' premium fish & chips at ' + $$(lot.p)); return lot.left;
}
/* ── demand: crowds and weather ── */
function ftCrowd(x, z) {                                     /* -> { m, why } */
  let m = inCity(x, z, 0) ? 1.2 : 0.8; const why = [m > 1 ? 'Downtown' : 'Out of town'], now = ftNow();
  try { for (const T of RC.T) { if (!T.s || (T.s.ph !== 0 && T.s.ph !== 1)) continue; const R = rcBuild(RCR[T.ro]), a = R.W[0], b = R.W[R.W.length - 1];
    if (Math.hypot(x - a[0], z - a[1]) < 160 || Math.hypot(x - b[0], z - b[1]) < 160) { m += 2; why.push('Race crowd'); break; } } } catch (e) { /* races optional */ }
  try { if (CASDOOR && nmNightness() >= 0.5 && Math.hypot(x - CASDOOR.x, z - CASDOOR.z) < 150) { m += 1.5; why.push('Casino night'); } } catch (e) { /* optional */ }
  if (MALLDOOR && Math.hypot(x - MALLDOOR.x, z - MALLDOOR.z) < 160) { m += 0.8; why.push('Mall shoppers'); }
  let wr = 0; for (const w of FT.wrecks.values()) if (now - w.t < 120000 && Math.hypot(x - w.x, z - w.z) < 100) wr++;
  if (wr) { m += Math.min(1.5, 0.6 * wr); why.push('Crash scene'); }
  return { m: Math.min(5, m), why };
}
function ftWrecksScan() {                                    /* remembers wrecks (traffic, other players) for 2 minutes: a crash scene draws a crowd */
  const now = ftNow();
  for (const n of npcs) if (n.live && n.wreck) { if (!n.ftW) n.ftW = 'n' + (FT.wrecks.size + 1) + '-' + Math.floor(now / 1000); if (!FT.wrecks.has(n.ftW)) FT.wrecks.set(n.ftW, { x: n.x, z: n.wz, t: now }); } else if (n.ftW) n.ftW = null;
  for (const r of NET.rem.values()) if (r.init && r.pres && r.pres.w === 1 && r.pred) { const k = 'p' + String(r.id).slice(0, 16) + ':' + Math.floor(now / 120000); if (!FT.wrecks.has(k)) FT.wrecks.set(k, { x: r.pred.x, z: r.pred.z, t: now }); }
  for (const [k, w] of FT.wrecks) if (now - w.t > 120000) FT.wrecks.delete(k);
}
const ftWxK = () => { try { return FTWX[WX.k] ? WX.k : 'sun'; } catch (e) { return 'sun'; } };
function ftAvail() { const o = ftLoad(), s = tmLoad(); return FTM.map((q, i) => o.menu[i] ? s.st[i] + (i === 2 ? s.fish.reduce((a, f) => a + f.left, 0) : 0) : 0); }
function ftDemand(x, z) {                                    /* customers a minute here, now: { lam, m, why, wx, f [per item] } */
  const c = ftCrowd(x, z), k = ftWxK(), w = FTWX[k], av = ftAvail(), up = ftLoad().up; let sw = 0, n = 0;
  for (let i = 0; i < 4; i++) if (av[i] > 0) { sw += w[i]; n++; }
  const lam = n ? 5 * c.m * (sw / n) * (1 + 0.3 * up[2]) : 0;
  return { lam, m: c.m, why: c.why, wx: k, f: w.map((q, i) => av[i] > 0 ? q : 0) };
}
const ftSvc = () => 7 / (1 + 0.4 * ftLoad().up[0]);
const ftQMax = () => 6 + 2 * ftLoad().up[2];
const ftSurge = m => 1 + Math.min(0.6, Math.max(0, 0.15 * (m - 1)));
function ftRnd() { FT.srv.seed = (Math.imul(FT.srv.seed, 1664525) + 1013904223) >>> 0; return FT.srv.seed / 4294967296; }
/* ── serving ── */
function ftModel() { if (CAR.id === 'ftruck' && playerModel) return playerModel; if (PARK && PARK.car && PARK.car.id === 'ftruck' && PARK.model) return PARK.model; return null; }
const ftXZ = m => (m === playerModel && CAR.id === 'ftruck' ? { x: P.x, z: P.z } : { x: m.position.x, z: m.position.z });   /* the truck's world spot (driven: it rides the player mesh) */
function ftBusy() {                                          /* anything that should hold our prompt and panel back (our own panel not counted) */
  try { if (msBusy() || _ftFiBusy()) return true; } catch (e) { return true; }
  if (FI.st > 0 || HP.dead > 0 || RIDE) return true;
  try { if (NW.cam || NW.pan || NM.pan || NW.res) return true; } catch (e) { /* ufo optional */ }
  return false;
}
function ftYield() {                                         /* our prompt gives way to every other prompt (the fishing spot prompt gives way to ours) */
  try { if (JB.act || RC.act || UF.act) return true; } catch (e) { /* optional */ }
  if (OC.near || SHOPNEAR) return true; if (FI.act && FI.act.k !== 'fish') return true;
  for (const id of FIPROMPTS.concat(['ufP'])) { const el = $(id); if (el && !el.hidden && el.style.display !== 'none') return true; } return false;
}
function ftHard() { try { if (jbLoad().run) return true; } catch (e) { /* jobs optional */ } try { if (rcLoad().ent) return true; } catch (e) { /* races optional */ } return false; }   /* a job run or a race entry closes the window */
function ftWhere() {                                         /* -> { m, foot } when you can serve right here, else null */
  const m = ftModel(); if (!m || !fiOut3() || OC.swim) return null;
  if (CAR.id === 'ftruck') return Math.hypot(P.vx, P.vz) < 1.5 && !P.air ? { m, foot: false } : null;
  if (CAR.foot && PARK && !PARK.wreck && !PARK.fall && Math.hypot(P.x - ftXZ(m).x, P.z - ftXZ(m).z) < 6.5) return { m, foot: true };
  return null;
}
function ftServe(on) {
  const S = FT.srv;
  if (on) {
    if (S.on) return true; if (!ftOwned() || ftBusy() || !ftRun()) return false; const w = ftWhere(); if (!w) { toast(CAR.id === 'ftruck' ? 'Stop the truck first' : 'Get to your food truck first'); return false; }
    if (!ftAvail().some(v => v > 0)) { toast('Nothing to sell: restock in the Truck panel'); ftPanel(true); return false; }
    w.m.updateMatrixWorld(true); const xz = ftXZ(w.m); S.on = true; S.ax = xz.x; S.az = xz.z; S.onFoot = w.foot; S.q = []; S.gone = []; S.arr = 0.6; S.svcT = 0; S.t = 0; S.sold = 0; S.earn = 0; S.lost = 0;
    S.seed = (Math.floor(ftNow() / 1000) ^ 0x5bd1e995) >>> 0; FT.ctx.t = -1e9; toast('Serving window open'); return true;
  }
  if (!S.on) return false; S.on = false; S.q = []; S.gone = []; const paid = ftCashOut(true);
  toast('Window closed' + (S.sold ? ' · ' + S.sold + ' orders' : '') + (paid ? ' · ' + $$(paid) + ' into your cash' : '')); return true;
}
function ftSale(i, n, m) {                                   /* one order: stock out, money into this tab's till (one save) -> $ */
  if (!FTL.held) return 0; const o = tmLoad(true); let amt = 0, got = 0;
  for (let k = 0; k < n; k++) {
    if (i === 2) { const f = o.fish.find(q => q.left > 0); if (f) { f.left--; amt += f.p; got++; continue; } }
    if (o.st[i] > 0) { o.st[i]--; amt += Math.round(FTM[i].p * ftSurge(m)); got++; }
  }
  o.fish = o.fish.filter(f => f.left > 0); if (!got) { tmSave(o); return 0; } amt = clamp(amt, 0, 5000);
  if (!FT.tillId || o.paid.includes(FT.tillId)) FT.tillId = ftNewTill(); o.open[FT.tillId] = (o.open[FT.tillId] || 0) + amt; o.tot += amt; o.n++; tmSave(o);
  FT.srv.sold++; FT.srv.earn += amt; return amt;
}
function ftStep(dt) {                                        /* the queue: arrivals from the demand, service at the hatch; a pure function of dt and the seeded draws */
  const S = FT.srv; if (!S.on) return; S.t += dt;
  if ((FT.ctx.t -= dt) <= 0) { FT.ctx.t = 1; const d = ftDemand(S.ax, S.az); FT.ctx.m = d.m; FT.ctx.why = d.why; FT.ctx.wx = d.wx; FT.ctx.lam = d.lam; FT.ctx.f = d.f; }
  const c = FT.ctx; S.arr += c.lam / 60 * dt;
  while (S.arr >= 1) { S.arr -= 1; if (S.q.length >= ftQMax()) { S.lost++; continue; }
    const f = c.f || [1, 1, 1, 1], tw = f.reduce((a, b) => a + b, 0); if (!(tw > 0)) break; let r = ftRnd() * tw, i = 0; while (i < 3 && r >= f[i]) { r -= f[i]; i++; }
    const n = 1 + (ftRnd() < Math.min(0.75, 0.25 * (c.m - 1)) ? 1 : 0) + (ftRnd() < Math.min(0.5, 0.15 * (c.m - 1.5)) ? 1 : 0), sd = Math.floor(ftRnd() * 1e6);
    S.q.push({ i, n, w: 0, sd, p: 1, x: 0, z: 0, sp: 0.9 + ftRnd() * 0.5 }); }
  for (const q of S.q) { q.w += dt; if (q.p < 1) q.p = Math.min(1, q.p + dt * q.sp / 12); }
  const h = S.q[0]; if (h && h.p >= 1) { S.svcT += dt; if (S.svcT >= ftSvc()) { S.svcT = 0; const a = ftSale(h.i, h.n, c.m); S.q.shift(); S.gone.push(Object.assign(h, { a, g: 0 })); if (!a) S.lost++; } } else S.svcT = 0;
  for (let k = S.q.length - 1; k >= 1; k--) if (S.q[k].w > 45) { S.gone.push(Object.assign(S.q[k], { a: 0, g: 0 })); S.q.splice(k, 1); S.lost++; }
  for (const g of S.gone) g.g += dt; while (S.gone.length && S.gone[0].g > 8) S.gone.shift(); if (S.gone.length > 8) S.gone.splice(0, S.gone.length - 8);
}
function ftSim(secs, dt) { dt = dt || 0.25; for (let t = 0; t < secs - 1e-9; t += dt) ftStep(dt); return { sold: FT.srv.sold, earn: FT.srv.earn, lost: FT.srv.lost, q: FT.srv.q.length }; }
/* ── the truck's looks: one decoration mesh (panels, hatch, roof prop) and one serving mesh (open hatch, counter, awning, menu board), both on the chassis ── */
function ftProps(b, i, cz) {
  const y = 3.3, pole = C('#5b5f66'); if (!i) return; b.box(-0.08, 0.08, y, y + 0.35, cz - 0.08, cz + 0.08, pole);
  if (i === 1) { const bun = C('#d99a4a'), y0 = y + 0.3;
    prism(b, 0, cz, y0, y0 + 0.32, 0.95, 1.05, 12, bun); prism(b, 0, cz, y0 + 0.32, y0 + 0.55, 1.12, 1.12, 12, C('#5a2e1a')); b.obox(0, y0 + 0.55, y0 + 0.6, cz, 0.707, 0.707, 1.0, 1.0, C('#f2c230'));
    prism(b, 0, cz, y0 + 0.6, y0 + 0.68, 1.18, 1.16, 12, C('#4aa83a')); prism(b, 0, cz, y0 + 0.68, y0 + 1.0, 1.08, 0.92, 12, bun); prism(b, 0, cz, y0 + 1.0, y0 + 1.22, 0.92, 0.45, 12, bun);
    for (const [sx, sz] of [[0.3, 0.2], [-0.35, -0.1], [0.05, -0.4], [-0.1, 0.45]]) b.box(sx - 0.05, sx + 0.05, y0 + 1.1, y0 + 1.16, cz + sz - 0.03, cz + sz + 0.03, C('#f6eccc')); }
  else if (i === 2) { const y0 = y + 0.75; b.cylX(0, y0, cz, 0.5, 1.0, 10, C('#d99a4a')); b.cylX(0, y0 + 0.22, cz, 0.3, 1.32, 10, C('#a8402a'));
    for (let k = 0; k < 7; k++) { const x0 = -0.9 + k * 0.27; b.box(x0, x0 + 0.2, y0 + 0.5, y0 + 0.56, cz + (k & 1 ? 0.04 : -0.14), cz + (k & 1 ? 0.14 : -0.04), C('#f2d02a')); } }
  else if (i === 3) { const y0 = y + 0.9, sc = C('#3d8fb8'), bl = C('#e9eef2'); b.hex([[-0.25, y0 - 0.45, cz - 1.1], [0.25, y0 - 0.45, cz - 1.1], [0.32, y0 - 0.5, cz + 0.5], [-0.32, y0 - 0.5, cz + 0.5], [-0.15, y0 + 0.4, cz - 1.0], [0.15, y0 + 0.4, cz - 1.0], [0.2, y0 + 0.55, cz + 0.5], [-0.2, y0 + 0.55, cz + 0.5]], sc);
    b.hex([[-0.32, y0 - 0.5, cz + 0.5], [0.32, y0 - 0.5, cz + 0.5], [0.12, y0 - 0.2, cz + 1.1], [-0.12, y0 - 0.2, cz + 1.1], [-0.2, y0 + 0.55, cz + 0.5], [0.2, y0 + 0.55, cz + 0.5], [0.08, y0 + 0.2, cz + 1.1], [-0.08, y0 + 0.2, cz + 1.1]], sc);
    b.box(-0.06, 0.06, y0 - 0.7, y0 + 0.75, cz + 1.05, cz + 1.65, sc); b.box(-0.27, 0.27, y0 - 0.3, y0 + 0.1, cz - 1.12, cz - 0.6, bl);
    for (const g of [-1, 1]) { b.box(g * 0.26 - 0.03, g * 0.26 + 0.03, y0 + 0.12, y0 + 0.28, cz - 0.86, cz - 0.7, C('#f2f2ee')); b.box(g * 0.29 - 0.02, g * 0.29 + 0.02, y0 + 0.16, y0 + 0.24, cz - 0.82, cz - 0.74, C('#111216')); } }
  else if (i === 4) { const y0 = y + 0.3; prism(b, 0, cz, y0, y0 + 1.1, 0.06, 0.55, 10, C('#c98a45')); prism(b, 0, cz, y0 + 1.1, y0 + 1.42, 0.66, 0.62, 10, C('#ff9cc8'));
    prism(b, 0, cz, y0 + 1.42, y0 + 1.68, 0.62, 0.45, 10, C('#ff9cc8')); prism(b, 0, cz, y0 + 1.68, y0 + 1.82, 0.45, 0.15, 10, C('#ffb6d9')); b.box(-0.08, 0.08, y0 + 1.8, y0 + 1.95, cz - 0.08, cz + 0.08, C('#d0202a')); }
}
function ftDecoGeo(col, prop) {
  const b = new GB(), c = C(col), wh = C('#f6f3ea'), dk = C('#2b3038');
  for (const g of [-1, 1]) { b.box(g * 1.252, g * 1.268, 1.02, 3.22, -1.52, 3.82, c); b.box(g * 1.268, g * 1.278, 2.32, 2.46, -1.52, 3.82, wh); }
  b.box(-1.2, 1.2, 1.02, 3.22, 3.902, 3.918, c); b.box(-1.2, 1.2, 2.32, 2.46, 3.918, 3.926, wh);
  b.box(1.278, 1.29, 1.55, 2.25, -0.55, 2.15, dk); b.box(1.278, 1.295, 2.25, 2.3, -0.6, 2.2, C('#9aa3ab')); b.box(1.278, 1.295, 1.5, 1.55, -0.6, 2.2, C('#9aa3ab'));
  b.box(-1.15, 1.15, 3.3, 3.36, -1.4, 3.7, C('#d8d5cc'));
  ftProps(b, prop, 1.4); return b.geo();
}
function ftSrvGeo(col) {
  const b = new GB(), c = C(col), wh = C('#f6f3ea');
  b.box(1.292, 1.3, 1.56, 2.24, -0.5, 2.1, C('#3a2a1c')); b.box(1.29, 1.72, 1.5, 1.57, -0.55, 2.15, C('#b8bcc2'));
  for (let k = 0; k < 6; k++) { const z0 = -0.7 + k * 0.5, z1 = z0 + 0.5, cc = k & 1 ? wh : c; b.quad([1.3, 2.62, z0], [1.3, 2.62, z1], [2.25, 2.32, z1], [2.25, 2.32, z0], cc); b.box(2.24, 2.27, 2.12, 2.32, z0, z1, cc); }
  b.box(1.3, 1.34, 1.15, 2.4, 2.55, 3.65, C('#16171a')); for (let i = 0; i < 4; i++) b.box(1.34, 1.36, 2.12 - i * 0.24, 2.26 - i * 0.24, 2.7, 3.5, C(FTM[i].col));
  return b.geo();
}
function ftDress(m, col, prop, srv) {
  if (!m || !m.userData || !m.userData.chassis) return; const u = m.userData, ch = u.chassis;
  if (u.ftCol !== col && u.body && u.mk) { try { const g = carParts(u.mk.type, C(col), u.mk.player, u.mk.seeThrough).body.geo(); u.body.geometry.dispose(); u.body.geometry = g; } catch (e) { /* keep the old paint */ } u.ftCol = col; }
  const dk = col + prop; if (u.ftDk !== dk) { if (u.ftDeco) { ch.remove(u.ftDeco); u.ftDeco.geometry.dispose(); } const d = new T.Mesh(ftDecoGeo(col, prop), carMat); d.castShadow = false; ch.add(d); u.ftDeco = d; u.ftDk = dk; }
  if (srv && (!u.ftSrv || u.ftSrvC !== col)) { if (u.ftSrv) { ch.remove(u.ftSrv); u.ftSrv.geometry.dispose(); } const s = new T.Mesh(ftSrvGeo(col), carMat); s.castShadow = false; ch.add(s); u.ftSrv = s; u.ftSrvC = col; }
  if (u.ftSrv) u.ftSrv.visible = !!srv;
}
function ftDressMine() { const m = ftModel(), o = ftLoad(); if (m) ftDress(m, o.col, o.prop, FT.srv.on); }
/* ── the queue: one InstancedMesh of boxes (a body and a head each), in world space ── */
function ftCustInit() {
  if (FT.cust) return; FT.custMat = new T.MeshLambertMaterial({ color: 0xffffff }); const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), FT.custMat, FTQ * 2 * 2);
  m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; m.count = 0; m.visible = false; scene.add(m); FT.cust = m;
}
const FTSH = ['#e2483a', '#2f6fd1', '#f2c230', '#2f9d6a', '#ff8a3a', '#7a3bd0', '#f2f2ee', '#16171a', '#35c9ff', '#c8463a'], FTSK = ['#f1c9a5', '#c68e5d', '#8a5a3b', '#5a3a26', '#e8b48a'];
const _ftM = new T.Matrix4(), _ftQ = new T.Quaternion(), _ftV = new T.Vector3(), _ftS = new T.Vector3(), _ftC = new T.Color(), _ftE = new T.Euler();
function ftCustDraw(dt) {
  const S = FT.srv, m = ftModel(); if (!S.on || !m) { if (FT.cust) FT.cust.visible = false; return; } ftCustInit(); const M = FT.cust;
  if (Math.hypot(P.x - S.ax, P.z - S.az) > 160) { M.visible = false; return; }
  m.updateMatrixWorld(true); const mw = m.matrixWorld, yaw = Math.atan2(mw.elements[8], mw.elements[10]); let n = 0;
  const put = (lx, lz, face, sd, h) => { if (n >= FTQ * 4 - 1) return; _ftV.set(lx, 0, lz).applyMatrix4(mw); const gy = groundAt(_ftV.x, _ftV.z, _ftV.y + 2); const y = Number.isFinite(gy) ? gy : _ftV.y;
    _ftQ.setFromEuler(_ftE.set(0, yaw + face, 0)); const sc = 0.92 + (sd % 7) * 0.025;
    _ftM.compose(_ftS.set(_ftV.x, y + 0.55 * sc * h, _ftV.z), _ftQ, _ftV.set(0.5 * sc, 1.1 * sc * h, 0.3 * sc)); M.setMatrixAt(n, _ftM); M.setColorAt(n, _ftC.set(FTSH[sd % FTSH.length])); n++;
    _ftV.set(lx, 0, lz).applyMatrix4(mw); _ftM.compose(_ftS.set(_ftV.x, y + (1.1 * h + 0.17) * sc, _ftV.z), _ftQ, _ftV.set(0.28 * sc, 0.3 * sc, 0.28 * sc)); M.setMatrixAt(n, _ftM); M.setColorAt(n, _ftC.set(FTSK[(sd >> 4) % FTSK.length])); n++; };
  S.q.forEach((q, k) => { const tx = 2.1 + k * 0.85, tz = 0.75 + (k % 2) * 0.18; const f = q.p, sx = 13 + (q.sd % 5), sz = -6 + (q.sd % 9);
    put(sx + (tx - sx) * f, sz + (tz - sz) * f, -Math.PI / 2, q.sd, 1); });
  for (const g of S.gone) { const f = Math.min(1, g.g / 8); put(2.1 + f * 12, 0.75 + f * 9, Math.PI / 2, g.sd, 1); }
  M.count = n; M.visible = n > 0; M.instanceMatrix.needsUpdate = true; if (M.instanceColor) M.instanceColor.needsUpdate = true;
}
/* ── the prompt ── */
function ftPrompt() {
  let act = null;
  if (ftOwned() && !ftBusy() && !ftYield()) { const w = ftWhere(); if (w || FT.srv.on && ftModel()) act = FT.srv.on ? { k: 'pan', t: 'Serving · ' + FT.srv.q.length + ' in line · till ' + $$(ftTill()) } : { k: 'serve', t: 'Open the serving window' }; }
  FT.act = act; const b = $('ftP'); b.hidden = !act || mapOpen; if (act && !b.hidden) { const t = act.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; }
}
function ftDo() { const a = FT.act; if (!a || ftBusy()) return false; if (a.k === 'serve') return ftServe(true); ftPanel(true); return true; }
function ftDriveIt() {
  if (!ftOwned() || !started) return false; if (CAR.id === 'ftruck') { toast('You are in it'); return false; }
  if (ftBusy()) { toast('Not now'); return false; } if (!fiOut3() || OC.swim || CAR.boat || CAR.sub || CAR.plane && !P.grounded || CAR.heli && P.y - P.gy > 2) { toast('Head outside, onto dry land, for the truck'); return false; }
  if (HP.carT > 0) { toast('New car in ' + Math.ceil(HP.carT) + ' s'); return false; } if (FT.srv.on) ftServe(false);
  setCar(FTI); ftPanel(false); return true;
}
/* ── the panel ── */
function ftPanPrep() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false; }
function ftPanel(on) {
  if (on && !FT.pan && (ftBusy() || !started)) { if (started) toast('Close what is open first'); return false; }
  FT.pan = !!on; $('ftPan').hidden = !on; FT.sig = ''; if (on) { ftPanPrep(); FT.fi = 0; ftPanDraw(); } return true;
}
function ftBtn(txt, fn, cls, dis) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fiB' + (cls ? ' ' + cls : ''); b.textContent = txt; if (dis) b.disabled = true; b.addEventListener('click', ev => { ev.stopPropagation(); fn(); FT.sig = ''; ftPanDraw(); }); return b; }
const ftMk = (box, tag, cls, txt) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt !== undefined) el.textContent = txt; box.appendChild(el); return el; };
function ftPanDraw() {
  if (!FT.pan) return; const o = ftLoad(), s = tmLoad(true), S = FT.srv, till = ftTill(), fishes = haulList('fish');
  const d = S.on ? FT.ctx : (() => { const m = ftModel(), xz = m ? ftXZ(m) : { x: P.x, z: P.z }, q = ftDemand(xz.x, xz.z); return { m: q.m, why: q.why, wx: q.wx, lam: q.lam }; })();
  const sig = JSON.stringify([FTL.held, o, s.st, s.fish, till, S.on, S.q.length, S.sold, Math.round(d.lam * 10), d.why, d.wx, fishes.map(f => f.id), MONEY.v >= FTPRICE, CAR.id === 'ftruck']); if (sig === FT.sig) return; FT.sig = sig;
  const box = $('ftB'); box.textContent = '';
  if (!o.own) {
    ftMk(box, 'div', 'fiH', 'Food truck · ' + $$(FTPRICE)); ftMk(box, 'div', 'fiI', 'Your own kitchen on wheels. Paint it, pick the menu, put a giant burger on the roof, then park where the crowds are: race lines, the casino at night, the mall, crash scenes. Heat waves sell ice cream; rain keeps people home.');
    const r = ftMk(box, 'div', 'fiRow'); r.appendChild(ftBtn('Buy it · ' + $$(FTPRICE), () => ftBuy())); ftFootRow(); ftFocus(0); return;
  }
  if (!FTL.held) ftMk(box, 'div', 'fiI', 'Your food truck is open in another tab. Close it there (or hide it) to serve, stock or cash out here.');
  const st = ftMk(box, 'div', 'fiI ftSt'); st.textContent = (S.on ? 'Serving · ' + S.q.length + ' in line · ' + S.sold + ' orders' : 'Window closed') + ' · till ' + $$(till) + ' · crowd ×' + d.m.toFixed(1) + ' (' + d.why.join(', ') + ') · ' + ({ sun: 'Sunny', fog: 'Fog', rain: 'Rain', storm: 'Storm', heat: 'Heat wave' }[d.wx] || 'Sunny') + ' · ~' + Math.round(d.lam) + ' customers/min';
  { const r = ftMk(box, 'div', 'fiRow'); if (CAR.id !== 'ftruck') r.appendChild(ftBtn('Drive it', () => ftDriveIt())); if (!S.on && ftWhere()) r.appendChild(ftBtn('Open window', () => ftServe(true))); if (till > 0) r.appendChild(ftBtn('Cash out ' + $$(till), () => ftCashOut())); }
  ftMk(box, 'div', 'fiH', 'Menu & stock (fridge ' + ftCap() + ' each)'); const g = ftMk(box, 'div', 'ftG');
  FTM.forEach((q, i) => { const c = ftMk(g, 'div', 'ftC'); const prem = i === 2 ? s.fish.reduce((a, f) => a + f.left, 0) : 0; ftMk(c, 'b', '', q.n); ftMk(c, 'small', '', s.st[i] + '/' + ftCap() + (prem ? ' +' + prem + ' premium' : '') + ' · ' + $$(q.p));
    c.appendChild(ftBtn(o.menu[i] ? 'On menu' : 'Off', () => ftMenu(i, !o.menu[i]), o.menu[i] ? 'on' : 'sec')); const need = ftCap() - s.st[i]; c.appendChild(ftBtn(need > 0 ? 'Stock ' + $$(need * q.c) : 'Full', () => ftRestock(i), 'sec', need <= 0)); });
  ftMk(box, 'div', 'fiH', 'Your catch: premium fish & chips');
  if (s.fish.length) ftMk(box, 'div', 'fiI', s.fish.map(f => f.n + ' ×' + f.left + ' @ ' + $$(f.p)).join(' · '));
  if (fishes.length) { const r = ftMk(box, 'div', 'fiRow'); for (const f of fishes.slice(0, 6)) { const l = ftFishLot(f); r.appendChild(ftBtn(f.n + ' → ' + l.left + ' × ' + $$(l.p), () => ftAddFish(f.id), 'sec')); } }
  else if (!s.fish.length) ftMk(box, 'div', 'fiI', 'Catch fish and put them on the menu here. They leave your Haul for good.');
  ftMk(box, 'div', 'fiH', 'Paint · ' + $$(FTPAINTP)); const pg = ftMk(box, 'div', 'ftG ftP8');
  for (const [n, c] of FTPAINT) { const b = ftBtn(o.col === c ? '✓' : '', () => ftPaint(c), 'ftSw'); b.style.background = c; b.setAttribute('aria-label', n + ' paint'); b.title = n; pg.appendChild(b); }
  ftMk(box, 'div', 'fiH', 'Roof prop'); const rp = ftMk(box, 'div', 'fiRow');
  FTPROPS.forEach((q, i) => rp.appendChild(ftBtn(q.n + (o.prop === i ? ' ✓' : o.pr & (1 << i) ? '' : ' · ' + $$(q.p)), () => ftProp(i), o.prop === i ? 'on' : 'sec')));
  ftMk(box, 'div', 'fiH', 'Upgrades'); const ur = ftMk(box, 'div', 'fiRow');
  FTUP.forEach((u, k) => ur.appendChild(ftBtn(u.n + ' ' + o.up[k] + '/3' + (o.up[k] < 3 ? ' · ' + $$(u.p[o.up[k]]) : ''), () => ftUpgrade(k), 'sec', o.up[k] >= 3)));
  ftMk(box, 'div', 'fiI ftFt', 'Grill: faster service · Fridge: more stock · Speaker: more customers');
  ftFootRow(); ftFocus(0);
}
function ftFootRow() { const r = $('ftRow'); r.textContent = ''; if (FT.srv.on) r.appendChild(ftBtn('Close window', () => ftServe(false), 'sec')); r.appendChild(ftBtn('Close', () => ftPanel(false), 'sec')); }
const ftFocL = () => [...$('ftPan').querySelectorAll('button')].filter(b => !b.disabled);
function ftFocus(d) { const L = ftFocL(); if (!L.length) return; FT.fi = clamp(FT.fi + d, 0, L.length - 1); L.forEach((b, i) => b.classList.toggle('foc', i === FT.fi)); if (d) { try { L[FT.fi].scrollIntoView({ block: 'nearest' }); } catch (e) { /* optional */ } } }
function ftClick() { const b = ftFocL()[FT.fi]; if (b) b.click(); }
/* ── the per-frame step ── */
function ftFrame(dt) {
  if (!started) { $('ftP').hidden = true; return; }
  ftLockFrame(dt);
  if (!FT.boot) { FT.boot = true; ftLoad(); tmLoad(); const t = ftTill(); if (t > 0) setTimeout(() => toast('Your food truck till holds ' + $$(t) + ': cash out in the Truck panel'), 3000); }
  if ((FT.mapT -= dt) <= 0) { FT.mapT = 0.5; ftWrecksScan(); }
  ftDressMine();
  const S = FT.srv;
  if (S.on) { const m = ftModel(); let why = '';
    if (!m || !ftOwned()) why = 'Window closed'; else if (HP.dead > 0) why = 'Window closed: the truck is wrecked'; else if (Math.hypot(ftXZ(m).x - S.ax, ftXZ(m).z - S.az) > 5) why = 'Window closed: you drove off';
    else if (CAR.foot && Math.hypot(P.x - S.ax, P.z - S.az) > 30) why = 'Window closed: you walked away';
    else if (ftHard()) why = 'Window closed: you are on a job';
    if (why) { ftServe(false); toast(why); } else ftStep(dt); }
  ftPrompt(); ftCustDraw(dt);
  if (FT.pan && (FT.uiT -= dt) <= 0) { FT.uiT = 0.5; ftPanDraw(); }
}
/* ── wrappers ── */
const _ftFiBusy = fiBusy;
{ fiBusy = function () { return _ftFiBusy() || FT.pan; }; }   /* no fishing prompt behind our panel */
{ const _fy = fiYield; fiYield = function () { return !!FT.act || _fy(); }; }   /* the fishing prompt gives way to the truck's (we do not yield back to it: no flicker) */
{ const _uy = ufYield; ufYield = function () { return FT.pan || _uy(); }; }   /* no newsstand or market prompt behind our panel */
{ const _nc = nwCam; nwCam = function (on) { if (on && FT.pan) return false; return _nc(on); }; }
{ const _jf = jbFrame; jbFrame = function (dt) { const r = _jf(dt); try { if (FT.pan) { JB.act = null; $('jbP').hidden = true; } } catch (e) { /* jobs must run */ } return r; }; }
{ const _rf = rcFrame; rcFrame = function (dt) { const r = _rf(dt); try { if (FT.pan) { RC.act = null; const b = $('rcP'); if (b) b.hidden = true; } } catch (e) { /* races must run */ } return r; }; }
{ const _sc = setCar; setCar = function (i) { const r = _sc(i); try { const o = ftLoad(), d = CAR.id === 'ftruck' ? 1 : 0; if (o.drv !== d) { o.drv = d; ftSave(false); } if (d) ftDressMine(); } catch (e) { /* the car must change */ } return r; }; }
{ const _ms = msStock; msStock = function (d, cat) { const rows = _ms(d, cat); try { if (d && d.id === 'show' && cat === 'Secret rides' && Array.isArray(rows)) rows.push({ name: 'Food Truck', right: ftOwned() ? 'Owned' : $$(FTPRICE),
  blurb: ftOwned() ? 'Yours. Pick it in the Garage, or Drive it from the Truck panel.' : 'A kitchen on wheels: paint it, pick the menu, serve the crowds (menu Truck).', buy: () => { if (ftOwned()) toast('Pick it in the Garage'); else ftBuy(); } }); } catch (e) { /* the shop must open */ } return rows; }; }
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (ftOwned() && (MAPW || fiOut3())) ftMap(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
function ftMap(g, k, labels) {
  const F = '600 ' + (12 / k) + 'px sans-serif';
  if (labels) { try { for (const T of RC.T) { if (!T.s || (T.s.ph !== 0 && T.s.ph !== 1)) continue; const R = rcBuild(RCR[T.ro]); for (const q of [R.W[0], R.W[R.W.length - 1]]) { g.beginPath(); g.arc(mpx(q[0]), mpy(q[1]), 160 / MS, 0, TAU); g.lineWidth = 1.5 / k; g.strokeStyle = 'rgba(255,177,58,.6)'; g.stroke(); } } } catch (e) { /* optional */ }
    try { if (CASDOOR && nmNightness() >= 0.5) { g.beginPath(); g.arc(mpx(CASDOOR.x), mpy(CASDOOR.z), 150 / MS, 0, TAU); g.lineWidth = 1.5 / k; g.strokeStyle = 'rgba(255,177,58,.6)'; g.stroke(); } } catch (e) { /* optional */ } }
  if (CAR.id === 'ftruck') return; const m = ftModel(); if (!m) return; const x = mpx(m.position.x), y = mpy(m.position.z), s = 5 / k;
  g.fillStyle = FT.srv.on ? '#ffb13a' : ftLoad().col; g.fillRect(x - s, y - s * 0.7, s * 2, s * 1.4); g.lineWidth = 1.5 / k; g.strokeStyle = '#0e161e'; g.strokeRect(x - s, y - s * 0.7, s * 2, s * 1.4);
  if (labels) { g.font = F; g.fillStyle = '#ffd9a0'; g.fillText(FT.srv.on ? 'Food truck · serving' : 'Food truck', x + 8 / k, y + 4 / k); }
}
/* presence: ftk while you drive the truck (proxy built once per room, like jb, fh and rc) */
function ftOut() { if (CAR.id !== 'ftruck' || !ftOwned()) return null; const o = ftLoad(); return o.col.slice(1) + (FT.srv.on ? '1' : '0') + o.prop; }
{ const _ns = netSend; let rr = null, px = null; netSend = function () { const r = NET.room; if (!r) return _ns(); try { if (rr !== r) { rr = r; px = Object.create(r, { presence: { value: o => { try { const v = ftOut(); if (v) o.ftk = v; } catch (e) { /* presence must go */ } return r.presence(o); } } }); } NET.room = px; } catch (e) { return _ns(); } try { return _ns(); } finally { if (NET.room === px) NET.room = r; } }; }
{ const _nu = netUpdate; netUpdate = function (dt) { const v = _nu(dt); try { for (const r of NET.rem.values()) { if (r.carId !== 'ftruck' || !r.mesh) continue; const s = r.pres && typeof r.pres.ftk === 'string' && /^[0-9a-f]{6}[01][0-4]$/.test(r.pres.ftk) ? r.pres.ftk : null;
  ftDress(r.mesh, s ? '#' + s.slice(0, 6) : FTPAINT[0][1], s ? +s[7] : 0, s ? s[6] === '1' : false); } } catch (e) { /* the network must run */ } return v; }; }
/* input: the pad (D-pad up at our prompt; in the panel the D-pad moves, A picks, B closes), the horn */
{ const _ri = readInput; readInput = function (dt) {
  if (!started) return _ri(dt);
  const gp = gpPick(); if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !FT.gpPrev[i], sup = [];
    if (FT.pan) { if (ed(12) || ed(14)) ftFocus(-1); if (ed(13) || ed(15)) ftFocus(1); if (ed(0)) ftClick(); if (ed(1)) ftPanel(false); sup.push(0, 1, 2, 3, 12, 13, 14, 15); }
    else if (ed(12) && FT.act && !ftBusy()) { ftDo(); sup.push(12); FT.padT = performance.now(); }
    FT.gpPrev = gp.buttons.map((q, i) => B(i)); for (const i of sup) if (B(i)) gpPrev[i] = true;
  } else FT.gpPrev = [];
  if (FT.pan) { _ri(dt); inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; if (FT.srv.on && CAR.id === 'ftruck') inp.hb = 1; return; }
  _ri(dt);
  if (FT.srv.on && CAR.id === 'ftruck' && !auto && Math.abs(inp.thr || 0) < 0.05 && Math.abs(inp.brk || 0) < 0.05) inp.hb = 1;   /* parked at the window: the handbrake holds it until you drive off */
}; }
{ const _mh = msHorn; msHorn = function () { if (FT.act || FT.pan || performance.now() - FT.padT < 400) return; return _mh(); }; }   /* D-pad up at our prompt is not the horn */
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { ftFrame(dt); } catch (e) { FT.errs++; if (FT.errs < 4) console.error('truck', e); } }; }
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'ftCss';
  css.textContent = '#ftP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#0e161e;background:#ffb13a;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}#ftP[hidden]{display:none}html.menuOn #ftP{display:none!important}'
    + '@media (orientation:portrait){.is-touch #ftP{bottom:auto;top:30%;font-size:15px}}@media (max-height:360px){#ftP{font-size:14px;padding:8px 12px}}'
    + '#ftPan{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(470px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.96);border:1px solid #ffb13a;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif);scroll-padding-bottom:64px}'
    + '#ftPan[hidden]{display:none}#ftPan .fiT{color:#ffb13a}#ftB{display:flex;flex-direction:column;gap:7px}#ftB .fiRow{flex-wrap:wrap;gap:6px}#ftPan .fiB{min-height:36px}#ftPan .fiB.on{background:#ffb13a}'
    + '#ftRow{position:sticky;bottom:-12px;margin:0 -12px -12px;padding:6px 0 8px;background:rgb(14,22,30);border-radius:0 0 10px 10px;z-index:1}'
    + '.ftG{display:grid;grid-template-columns:repeat(2,1fr);gap:5px}.ftC{background:rgba(255,177,58,.09);border-radius:6px;padding:4px 6px;display:grid;grid-template-columns:1fr 1fr;gap:4px;align-items:center}.ftC b{font:700 13px var(--display);letter-spacing:.05em;text-transform:uppercase;color:#ffd27a}.ftC small{font-size:11px;opacity:.85;text-align:right}'
    + '.ftP8{grid-template-columns:repeat(8,1fr)}.ftSw{min-height:36px!important;border:2px solid rgba(255,255,255,.35)!important;color:#fff!important;text-shadow:0 0 3px #000;padding:0!important}.ftSt{text-align:left}'
    + '@media (max-height:520px){#ftPan{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);padding:8px;gap:5px}#ftB{gap:5px}#ftRow{bottom:-8px;margin:0 -8px -8px;padding:4px 0 6px}.ftG{grid-template-columns:repeat(4,1fr)}.ftC{grid-template-columns:1fr}.ftC small{text-align:left}.ftP8{grid-template-columns:repeat(8,1fr)}}'
    + '@media (max-height:520px){.is-touch .tools.open .tmenu{max-height:calc(100vh - 92px);overflow-y:auto;overscroll-behavior:contain}}'   /* the touch menu grew past a 320 px screen (Races already did): it scrolls */
    + '@media (max-height:360px){#ftPan .ftFt{display:none}#ftPan .fiH{font-size:12.5px;margin-top:0}}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<button id="ftP" type="button" data-touch-ctl hidden>Food truck</button>');
  add('<div id="ftPan" data-dock role="dialog" aria-label="Food truck" hidden><div class="fiT">Food truck</div><div id="ftB"></div><div class="fiRow" id="ftRow"></div></div>');
  $('ftP').addEventListener('click', ev => { ev.stopPropagation(); ftDo(); ev.currentTarget.blur(); });
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $('ftPan').addEventListener(ev, e => e.stopPropagation(), { passive: true });
  const b = document.createElement('button'); b.id = 'bTruck'; b.type = 'button'; b.textContent = 'Truck'; $('tMenu').appendChild(b);
  b.addEventListener('click', ev => { if (FT.pan) ftPanel(false); else if (started) ftPanel(true); ev.currentTarget.blur(); });
  /* the Garage card (the base builds its cards at boot, before this entry existed) */
  const box = $('cars'); if (box) { const el = document.createElement('button'); el.type = 'button'; el.className = 'car'; el.id = 'car-ftruck'; el.dataset.i = FTI; el.setAttribute('role', 'radio');
    el.innerHTML = '<b><i style="background:#e2483a"></i>Food Truck</b><small>Your food truck. Park where the crowds are and open the serving window (F).</small>';
    el.addEventListener('click', () => { if (!ftOwned()) toast('Buy it from the Truck menu'); else if (started && HP.carT > 0) toast('New car in ' + Math.ceil(HP.carT) + ' s'); else setCar(FTI); }); box.appendChild(el); FT.card = el; ftCardShow(); }
  const k = document.querySelector('.keys'); if (k) { const kb = document.createElement('b'), s = document.createElement('span'); kb.textContent = 'F'; s.textContent = 'At your food truck: open the serving window'; k.append(kb, s); }
}
addEventListener('keydown', e => {                          /* capture: our panel takes the keys while open; F at our prompt */
  if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
  if (FT.pan) { const take = ['Escape', 'KeyF', 'Backspace', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter', 'NumpadEnter', 'Space'];
    if (!take.includes(c)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (c === 'Escape' || c === 'KeyF' || c === 'Backspace') ftPanel(false); else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(c)) ftFocus(-1); else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(c)) ftFocus(1); else ftClick(); return; }
  if (!started) return;
  if (c === 'KeyF' && !e.repeat && !e.defaultPrevented && FT.act && !ftBusy() && !ftYield()) { e.preventDefault(); e.stopImmediatePropagation(); ftDo(); }
}, true);
{ const o = ftLoad(); FTCAR.color = o.col; if (o.own) ftLockAsk(); if (o.own && o.drv) { try { setCar(FTI); } catch (e) { /* back in the last car */ } } }   /* a reload puts you back in the truck if you were driving it */
window.__truck = { FT, FTL, ftTab, ftLockAsk, ftLockDrop, ftRun, FTM, FTWX, FTPAINT, FTPROPS, FTUP, FTCAR, FTI, FTPRICE, FTK, FTMK, ftLoad, ftSave, ftClean, ftMerge, tmLoad, tmSave, ftCap, ftTill, ftCashOut, ftBuy, ftPaint, ftProp, ftMenu, ftUpgrade, ftRestock,
  ftFishLot, ftAddFish, ftCrowd, ftDemand, ftWrecksScan, ftSvc, ftQMax, ftSurge, ftModel, ftBusy, ftYield, ftWhere, ftServe, ftSale, ftStep, ftSim, ftDress, ftPrompt, ftDo, ftDriveIt, ftPanel, ftPanDraw, ftFocus, ftClick, ftOut,
  doors: () => ({ cas: CASDOOR && { x: CASDOOR.x, z: CASDOOR.z }, mall: MALLDOOR && { x: MALLDOOR.x, z: MALLDOOR.z } }), ftCustDraw, ftHard,
  fiBusy: () => fiBusy(), fiYield: () => fiYield(), ufYield: () => ufYield(), msHorn: () => msHorn(), setCar: i => setCar(i), netUpdate: dt => netUpdate(dt) };
