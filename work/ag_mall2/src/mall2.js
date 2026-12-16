/* ── V128 mall units, coast-road billboards, and panels that scroll by finger (agent ag_mall2, FUTURE phase 4b) ──
   1. Mall units. The two empty units (1 and 13, MALLP.units[0] / [12]) can be leased as a shop of your choice (coffee bar, phone repair, jeweller, toy
      store). Each one is a business in the shared core (window.__biz): bizRegister, accrual in 1-minute cells, the 10 h cap, upkeep, collect in person at
      the counter (F / D-pad up / tap on the business prompt), upgrade and sell from the Business panel. A def is registered when you own it (at boot, or
      on buy), so the Business panel lists what you own and this block's panel (L, the Mall & ads menu button) lists what is to let.
      - Other players can rob the till while you are online (the home-vault rules): the robber stays at your counter, then posts a claim keyed by a
        raid id; YOUR game decides from the stay it saw, answers every claim, writes its ledger first and only then takes part of the pending income
        (banking the running part like bzUpgrade does, so the collect clock lc never moves). The robber credits once by raid id. 15 min cover per unit.
      - SafeHaus "Shop security" (also in this panel): alarm, guard, floor safe. They cut the chance or the loss and add upkeep.
      - NPC shoplifters: seeded 20-minute slots on the clock take a small amount now and then, once per slot id. No presence needed.
   2. Billboards: six spots along the main coast road (north and south of town). NPC advertisers pay the rent (a business like any other). Another
      player can buy an hour of ad space on a billboard you own for their own business name: offer -> the owner's game accepts (ledger first) -> the
      buyer pays once by id -> the owner is credited once by id. Faces are drawn on 3 shared CanvasTextures (the nearest boards), text by fillText only.
   3. The long panels (jobs, haul, night market, newsstand, races, casino, shop) scroll by finger: the base cancels every touchmove that is not in
      .cars/.tvin; a passive listener on each panel stops it first while something inside can scroll (the glue did this for the menu and two panels).
   Saves: 'dd-mallu' STATE (newer wins by ts) { v, ts, u: { id: { at, ty, sec } } } (shop type and security, tied to the dd-biz buy time at).
          'dd-mallr' MONEY-LIKE, device-local, never synced or imported: { v, id, n, g (type/security the clock here runs at), ra (robberies answered),
          cd (cover until), rp (my pending raid), rg (raids credited), sl (shoplifter slots), ao (ads sold), ab (ads bought), log }.
   Presence: one key m2, a string of at most 32 chars (the "m2":"…" entry at most 39 B) (e.g. "k3x9" + owned mask + security digits + at most one message in flight). */
const MLK = 'dd-mallu', MLRK = 'dd-mallr';
const MLC = { COOL: 900000, WAIT: 45000, KEEP: 600000, AWAY: 5000, RV: 3.0, RR: 2.2, NEED: 8000, NEEDA: 12000, CUT: 0.25, CUTS: 0.10, CAP: 6000, CAPS: 2500, PAY: 0.8,
  AD: 3600000, OFFER: 60000, ACK: 1800000, SLOT: 1200000, SLP: 0.22, SLCUT: 0.05, SLCAP: 300, SLAGE: 1800000, MSG: 350 };
const MLTY = {   /* shop types: base $/hr at level 1 (before the mall crowd), upkeep, weather, night */
  cafe: { n: 'Coffee bar', col: '#b5793a', base: 700, upk: 120, wx: { sun: 1, heat: 0.85, fog: 1.15, rain: 1.25, storm: 1.2 }, night: 0.7, blurb: 'busiest on grey and wet days' },
  tech: { n: 'Phone repair', col: '#35a7ff', base: 820, upk: 160, wx: { sun: 1, heat: 1.05, fog: 1, rain: 1.15, storm: 1.3 }, night: 0.8, blurb: 'steady; storms break screens' },
  jewel: { n: 'Jeweller', col: '#d4a017', base: 1100, upk: 230, wx: { sun: 1, heat: 1, fog: 1, rain: 1.1, storm: 1 }, night: 1.3, rob: 1.5, blurb: 'casino winners at night; robbers like it too' },
  toys: { n: 'Toy store', col: '#e2483a', base: 760, upk: 110, wx: { sun: 1, heat: 1.1, fog: 1, rain: 1.3, storm: 1.3 }, night: 0.6, blurb: 'families on rainy days' } };
const MLTYK = Object.keys(MLTY);
const MLSEC = [{ b: 1, k: 'alarm', n: 'Shop alarm', price: 9000, upk: 60, blurb: 'You are alerted the moment someone is at your till, a raid takes 12 s instead of 8, and 3 in 10 raids are scared off.' },
  { b: 2, k: 'guard', n: 'Security guard', price: 18000, upk: 140, blurb: 'Stops 45% of raids and half the shoplifters.' },
  { b: 4, k: 'safe', n: 'Floor safe', price: 14000, upk: 50, blurb: 'A raid gets 10% of what is waiting instead of 25% (at most $2,500), and shoplifters half as much.' }];
const MLU = [{ id: 'mall_u1', i: 0, n: 0, label: 'Mall unit 1', where: 'mall unit 1, hall A', price: 40000 }, { id: 'mall_u13', i: 1, n: 12, label: 'Mall unit 13', where: 'mall unit 13, hall B', price: 36000 }];
const MLB = [   /* billboards on the main road out of town: busier spots cost and pay more (NPC rent), and players pay more for an hour of ad space */
  { id: 'bb_n1', z: -1350, sd: -1, where: 'north edge of town', busy: 1.3, price: 24000, upk: 80, base: 620 },
  { id: 'bb_n2', z: -1950, sd: -1, where: 'the north hills', busy: 0.9, price: 14000, upk: 50, base: 380 },
  { id: 'bb_n3', z: -2500, sd: -1, where: 'the North Beach road', busy: 1.1, price: 18000, upk: 60, base: 480 },
  { id: 'bb_s1', z: 1350, sd: -1, where: 'south edge of town', busy: 1.3, price: 24000, upk: 80, base: 620 },
  { id: 'bb_s2', z: 2250, sd: -1, where: 'the south hills', busy: 0.9, price: 14000, upk: 50, base: 380 },
  { id: 'bb_s3', z: 3050, sd: -1, where: 'the South Harbour road', busy: 1.4, price: 28000, upk: 90, base: 700 }];
MLB.forEach((b, i) => { b.i = i; b.adP = Math.round(b.base * b.busy * 3 / 100) * 100; });
const MLNPC = [['BIG WAVE SURF WAX', 'RIDE THE SWELL'], ['PIER NINE TACOS', 'OPEN TILL LATE'], ['CLOUDLINE AIR TOURS', 'SEE THE COAST'], ['GOLDEN SANDS MOTEL', 'VACANCY'],
  ['TURBO TIRE & LUBE', '20 MIN SERVICE'], ['MOONLIGHT CINEMA', 'NOW SHOWING'], ['SEASIDE SMILES', 'FAMILY DENTIST'], ['OLD MILL CIDER', 'COLD & CRISP'], ['HARBOR FISH FRY', 'FRESH DAILY']];
const MLBWX = { sun: 1, heat: 1, fog: 0.8, rain: 0.95, storm: 0.85 };
const MLUI = new Map(MLU.map(u => [u.id, u])), MLBI = new Map(MLB.map(b => [b.id, b])), MLIDS = MLU.map(u => u.id).concat(MLB.map(b => b.id));
const ML = { pan: false, act: null, raid: null, mem: {}, sig: '', fi: 0, focId: '', uiT: 0, netT: 0, fixT: 0, slT: 0, rot: 0, rotT: 0, msg: '', out: '', buyTy: null, stay: new Map(), alerted: new Set(),
  gpPrev: [], padT: -1e9, errs: 0, ready: false, faces: [], frame: null, decor: null, decSig: '', signs: [], tx: '', txSet: false, relv: 0, peers: [], peerT: 0, hudT: 0, live: new Map() };
const mlH = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const mlStr = (v, re) => typeof v === 'string' && re.test(v);
const MLIDRE = /^[0-9a-z]{4}$/, MLTXRE = /^[A-Za-z0-9 &'.!-]{1,14}$/;
function mlTx(s) { if (typeof s !== 'string') return ''; const t = s.replace(/[^A-Za-z0-9 &'.!-]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14).trim(); return MLTXRE.test(t) ? t : ''; }   /* the only text a peer can put on a billboard */
/* ── saves: always read fresh ── */
function mlRdK(k) { try { const s = localStorage.getItem(k); if (s != null) return JSON.parse(s); } catch (e) { /* storage unavailable or junk */ } return ML.mem[k] ? JSON.parse(ML.mem[k]) : null; }
function mlWrK(k, o) { const s = JSON.stringify(o); ML.mem[k] = s; try { localStorage.setItem(k, s); } catch (e) { /* memory keeps it */ } ML.sig = ''; }
const mlI = (v, a, b, d) => Number.isFinite(v) ? clamp(Math.round(v), a, b) : d;
function mlUs() {                                           /* STATE: shop type and security per owned unit (tied to the dd-biz buy time) */
  let o = mlRdK(MLK); if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const out = { v: 1, ts: mlI(o.ts, 0, 9e15, 0), u: {} };
  if (o.u && typeof o.u === 'object') for (const id of Object.keys(o.u)) { const q = o.u[id]; if (!MLUI.has(id) || !q || typeof q !== 'object') continue;
    out.u[id] = { at: mlI(q.at, 0, 9e15, 0), ty: MLTY[q.ty] ? q.ty : 'cafe', sec: mlI(q.sec, 0, 7, 0) }; }
  return out;
}
function mlUsSave(o) { o.ts = Math.max(bzNow(), (o.ts || 0) + 1); mlWrK(MLK, o); }
function mlRd() {                                           /* MONEY-LIKE, device-local */
  let o = mlRdK(MLRK); if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const A = v => Array.isArray(v) ? v : [];
  const id = mlStr(o.id, MLIDRE) ? o.id : (Math.random().toString(36) + '0000').slice(2, 6);
  const out = { v: 1, id, n: mlI(o.n, 0, 1e9, 0), g: {}, ra: [], cd: {}, rp: null, rg: A(o.rg).filter(x => mlStr(x, /^[0-9a-z]{4}:[0-9a-z]{4}$/)).slice(-60), sl: A(o.sl).filter(x => mlStr(x, /^sl:[a-z0-9_]{2,24}:\d{1,12}$/)).slice(-120), ao: [], ab: [], log: [] };
  if (o.g && typeof o.g === 'object') for (const k of Object.keys(o.g)) { const q = o.g[k]; if (MLUI.has(k) && q && typeof q === 'object') out.g[k] = { at: mlI(q.at, 0, 9e15, 0), ty: MLTY[q.ty] ? q.ty : 'cafe', sec: mlI(q.sec, 0, 7, 0) }; }
  for (const a of A(o.ra)) if (Array.isArray(a) && a.length === 7 && mlStr(a[0], MLIDRE) && mlStr(a[1], MLIDRE) && (a[2] === 0 || a[2] === 1) && Number.isInteger(a[3]) && Number.isFinite(a[4]) && Number.isFinite(a[5]) && Number.isFinite(a[6])) out.ra.push(a);
  out.ra = out.ra.slice(-60);
  if (o.cd && typeof o.cd === 'object') for (const k of ['0', '1']) if (Number.isFinite(o.cd[k])) out.cd[k] = o.cd[k];
  const rp = o.rp; if (rp && typeof rp === 'object' && mlStr(rp.v, MLIDRE) && mlStr(rp.r, MLIDRE) && (rp.u === 0 || rp.u === 1) && Number.isFinite(rp.t)) out.rp = { v: rp.v, r: rp.r, u: rp.u, t: rp.t, nm: typeof rp.nm === 'string' ? rp.nm.slice(0, 16) : '' };
  for (const a of A(o.ao)) if (a && mlStr(a.u, MLIDRE) && mlStr(a.r, MLIDRE) && Number.isInteger(a.b) && a.b >= 0 && a.b < MLB.length && Number.isInteger(a.st) && Number.isFinite(a.t)) out.ao.push({ u: a.u, r: a.r, b: a.b, tx: mlTx(a.tx) || 'Ad', p: mlI(a.p, 0, 1e5, 0), st: a.st, c: mlI(a.c, 0, 9, 0), t: a.t, ct: Number.isFinite(a.ct) ? a.ct : 0, nm: typeof a.nm === 'string' ? a.nm.slice(0, 16) : '' });
  out.ao = out.ao.slice(-40);
  for (const a of A(o.ab)) if (a && mlStr(a.o, MLIDRE) && mlStr(a.r, MLIDRE) && Number.isInteger(a.b) && a.b >= 0 && a.b < MLB.length && Number.isInteger(a.st) && Number.isFinite(a.t)) out.ab.push({ o: a.o, r: a.r, b: a.b, tx: mlTx(a.tx) || 'Ad', p: mlI(a.p, 0, 1e5, 0), st: a.st, t: a.t, pt: Number.isFinite(a.pt) ? a.pt : 0, nm: typeof a.nm === 'string' ? a.nm.slice(0, 16) : '' });
  out.ab = out.ab.slice(-40);
  for (const a of A(o.log)) if (Array.isArray(a) && a.length === 2 && Number.isFinite(a[0]) && typeof a[1] === 'string') out.log.push([a[0], a[1].slice(0, 90)]);
  out.log = out.log.slice(-12);
  if (o.id !== id) mlWrK(MLRK, out);   /* a new device id is kept at once */
  return out;
}
const mlWr = o => mlWrK(MLRK, o);
const mlLog = (R, t) => { R.log.push([NET.now(), t]); R.log = R.log.slice(-12); };
const mlRid = R => { R.n++; return (Math.floor(Math.random() * 1679616)).toString(36).padStart(4, '0'); };
/* ── where things are ── */
function mlTill(U) { if (U.tl) return U.tl; const M = MALLP.units[U.n], xa = M.hx + M.sd * 8; return (U.tl = { x: xa + M.sd * 9.2, z: M.zm, y: MALLI.y, xa, sd: M.sd, zm: M.zm, z0: M.z0 }); }
function mlAtTill(U, rad) { if (!started || !CAR.foot || !inMall(P.x) || HP.dead > 0) return false; const t = mlTill(U); return Math.hypot(P.x - t.x, P.z - t.z) < (rad || MLC.RR) && Math.abs(P.y - t.y) < 2.5; }
function mlBPos(b) { if (b.pos) return b.pos; const z = b.z, x = roadX(z) + b.sd * (halfOf(hwAt(z)) + 13); return (b.pos = { x: Math.round(x * 10) / 10, z, yaw: Math.atan2(-b.sd, 0) }); }
function mlBHere(b) { if (!started || !fiOut3()) return false; const p = mlBPos(b), d = Math.hypot(P.x - p.x, P.z - p.z); if (CAR.foot) return d < 4.5 && Math.abs(P.y - groundAt(p.x, p.z, P.y + 4)) < 4; return jbGround() && Math.hypot(P.vx, P.vz) < 4 && d < 9; }
/* ── the businesses (registered while owned) ── */
function mlUnitRate(def) { return function (ms) { const ty = MLTY[def._ty] || MLTY.cafe, n = bzNight(ms); return ty.base * (ty.wx[bzWx(ms)] || 1) * (n ? ty.night : 1) * (n ? 1.4 : 1.25); }; }   /* mall crowd: shoppers by day, the casino at night */
const mlBRate = b => ms => b.base * (MLBWX[bzWx(ms)] || 1) * (bzNight(ms) ? 0.75 : 1);
const mlSecUpk = sec => MLSEC.reduce((a, s) => a + (sec & s.b ? s.upk : 0), 0);
function mlReg(id) {
  if (BZ.defs.has(id)) return BZ.defs.get(id); const U = MLUI.get(id), B = MLBI.get(id); let def;
  if (U) { const t = mlTill(U); def = bizRegister({ id, name: MLTY.cafe.n, where: U.where, kind: 'mall', price: U.price, upkeepPerHr: MLTY.cafe.upk, ratePerHr: () => 0, pos: { x: t.x, z: t.z, yaw: 0 }, mesh: false, rad: MLC.RR, radCar: 0, col: MLTY.cafe.col,
    grp: 'mall2', info: () => mlUnitInfo(id), blurb: 'a shop in the mall' }); def.ratePerHr = mlUnitRate(def); def._ty = 'cafe'; def.mall2 = 'unit'; }
  else if (B) def = bizRegister({ id, name: 'Billboard', where: B.where, kind: 'billboard', price: B.price, upkeepPerHr: B.upk, ratePerHr: mlBRate(B), pos: mlBPos(B), mesh: false, rad: 4.5, radCar: 9, col: '#c98bff',
    grp: 'mall2', info: ms => mlBoardInfo(B, ms), blurb: 'NPC advertisers rent it' });
  if (def && B) def.mall2 = 'board';
  if (def) BZ.sig = ''; return def || null;
}
function mlDefSync(R) {                                     /* a unit's def follows the type and security the clock HERE runs at (dd-mallr.g), never the synced state directly */
  R = R || mlRd(); for (const U of MLU) { const def = BZ.defs.get(U.id); if (!def) continue; const g = R.g[U.id], ty = g && MLTY[g.ty] ? g.ty : 'cafe', T0 = MLTY[ty];
    def._ty = ty; def.name = T0.n; def.col = T0.col; def.upkeepPerHr = T0.upk + mlSecUpk(g ? g.sec : 0); }
}
function mlBank(id, now) {                                  /* bank what the running part earned at the current settings and restart the level clock (as bzUpgrade does); lc is never moved */
  const def = BZ.defs.get(id), S = bzState(), o = S.o[id]; if (!def || !o) return; now = now == null ? bzNow() : now; const L = bzLocal(), rec = L.b[id]; if (!rec) return;
  rec.bank = clamp(Math.floor(rec.bank + Math.max(0, bzSeg(def, o.lv, Math.max(rec.lc, rec.seg), Math.min(now, rec.lc + BZCAP)))), 0, 1e7); rec.seg = Math.max(now, rec.lc); L.b[id] = rec; bzSaveL(L);
}
function mlFix() {                                          /* fresh reads: register what is owned; a type or security change from a sync or an import banks and restarts the clock instead of repricing the past */
  const S = bzState(); let R = null, dR = false;
  let nw = 0; for (const id of MLIDS) if (S.o[id] && !BZ.defs.has(id)) { mlReg(id); nw++; }
  if (nw) bzAdopt();                                        /* owned here by state but new to this session: the clock starts now if this device has none */
  R = mlRd(); mlDefSync(R); const X = mlUs();
  for (const U of MLU) { const o = S.o[U.id]; if (!o || !BZ.defs.has(U.id)) continue; const s = X.u[U.id] && X.u[U.id].at === o.at ? X.u[U.id] : null, g = R.g[U.id] && R.g[U.id].at === o.at ? R.g[U.id] : null;
    const want = { at: o.at, ty: s ? s.ty : g ? g.ty : 'cafe', sec: s ? s.sec : g ? g.sec : 0 };
    if (!g) { R.g[U.id] = want; dR = true; }
    else if (g.ty !== want.ty || g.sec !== want.sec) { mlBank(U.id); R.g[U.id] = want; dR = true; ML.relv++; } }
  for (const id of Object.keys(R.g)) if (!S.o[id] || R.g[id].at !== S.o[id].at) { delete R.g[id]; dR = true; }
  if (dR) mlWr(R); mlDefSync(R); return R;
}
const mlSafe = () => { try { return mlFix(); } catch (e) { if ((ML.errs += 1) < 4) console.error('mall2', e); return null; } };
function mlTake(id, amt, now) {                             /* take amt from what is waiting (fresh read): bank the running part, then bn, then bank. The collect clock is untouched */
  if (!(amt > 0)) return 0; mlBank(id, now); const L = bzLocal(), rec = L.b[id]; if (!rec) return 0;
  let left = Math.floor(amt); const a = Math.min(rec.bn, left); rec.bn -= a; left -= a; const b = Math.min(rec.bank, left); rec.bank -= b; left -= b; L.b[id] = rec; bzSaveL(L); return Math.floor(amt) - left;
}
/* ── buy (pick a type first), security, sell (the security is part of the refund) ── */
function mlUnitBuy(id, ty) { if (!MLUI.has(id) || !MLTY[ty]) return 0; const U = MLUI.get(id); if (bzState().o[id]) return 0; if (MONEY.v < U.price) { toast('Not enough cash: ' + U.label + ' costs ' + $$(U.price)); return 0; }
  mlReg(id); ML.buyTy = ty; try { return bzBuy(id); } finally { ML.buyTy = null; } }
function mlBoardBuy(id) { const B = MLBI.get(id); if (!B || bzState().o[id]) return 0; if (MONEY.v < B.price) { toast('Not enough cash: the billboard costs ' + $$(B.price)); return 0; } mlReg(id); return bzBuy(id); }
{ const _bb = bzBuy; bzBuy = function (id) {
  const U = MLUI.get(id); if (!U) return _bb(id); const ty = ML.buyTy; ML.buyTy = null;
  if (!ty || !MLTY[ty]) { if (BZ.pan) bzPanel(false); mlPanel(true, id); return 0; }   /* a unit is leased with a shop type: from this block's panel */
  mlSafe(); const r = _bb(id); if (r > 0) { const o = bzState().o[id]; if (o) { const X = mlUs(); X.u[id] = { at: o.at, ty, sec: 0 }; mlUsSave(X); const R = mlRd(); R.g[id] = { at: o.at, ty, sec: 0 }; mlWr(R); mlDefSync(R);
    toast('You leased ' + U.label + ' as a ' + MLTY[ty].n + '! Collect at its counter; SafeHaus sells shop security'); } } return r; }; }
function mlSecBuy(id, bit) {
  mlSafe(); const U = MLUI.get(id), sd = MLSEC.find(s => s.b === bit); if (!U || !sd || !started) return 0; const S = bzState(), o = S.o[id]; if (!o) { toast('Lease ' + U.label + ' first'); return 0; }
  const X = mlUs(), s = X.u[id] && X.u[id].at === o.at ? X.u[id] : { at: o.at, ty: (mlRd().g[id] || {}).ty || 'cafe', sec: 0 }; if (s.sec & bit) return 0;
  if (MONEY.v < sd.price) { toast('Not enough cash: ' + sd.n + ' costs ' + $$(sd.price)); return 0; }
  mlBank(id); s.sec |= bit; X.u[id] = s; mlUsSave(X); const R = mlRd(); R.g[id] = { at: o.at, ty: s.ty, sec: s.sec }; mlWr(R); mlDefSync(R);   /* upkeep changes from now on only */
  addCash(-sd.price); toast(sd.n + ' fitted at ' + U.label + ' · upkeep +' + $$(sd.upk) + '/hr'); personSound(P.x, P.z, 0.3, 2400); return sd.price;
}
{ const _bw = bzWorth; bzWorth = function (def, o) { let t = _bw(def, o); try { if (def && MLUI.has(def.id)) { const s = mlUs().u[def.id]; if (s && s.at === o.at) t += MLSEC.reduce((a, q) => a + (s.sec & q.b ? q.price : 0), 0); } } catch (e) { /* the base price stands */ } return t; }; }
{ const _bs = bzSell; bzSell = function (id) { const r = _bs(id); try { if (r > 0 && MLUI.has(id)) { const X = mlUs(); if (X.u[id]) { delete X.u[id]; mlUsSave(X); } const R = mlRd(); if (R.g[id]) { delete R.g[id]; mlWr(R); } } } catch (e) { /* sold all the same */ } return r; }; }
function mlUnitInfo(id) { try { const g = mlRd().g[id]; if (!g) return ''; const L = MLSEC.filter(s => g.sec & s.b).map(s => s.k); return L.length ? L.join(' + ') : 'no security'; } catch (e) { return ''; } }
function mlBoardInfo(B, ms) { const a = mlSoldAd(B, NET.now()); return a ? 'ad: ' + a.tx + ' · ' + Math.max(1, Math.ceil((a.ct + MLC.AD - NET.now()) / 60000)) + ' min' : 'NPC ads'; }
/* ── presence: m2 = id(4) owned(2 hex: units bits 0-1, boards bits 2-7) security(2 hex digits: bits 1/2/4, +8 covered) [one message] ── */
function mlMask(S) { let m = 0; MLU.forEach((U, i) => { if (S.o[U.id] && BZ.defs.has(U.id)) m |= 1 << i; }); MLB.forEach((B, i) => { if (S.o[B.id] && BZ.defs.has(B.id)) m |= 1 << (2 + i); }); return m; }
function mlParse(s) {
  if (typeof s !== 'string' || s.length < 8 || s.length > 32) return null; const m = /^([0-9a-z]{4})([0-9a-f]{2})([0-9a-f])([0-9a-f])(.*)$/.exec(s); if (!m) return null;
  const d0 = parseInt(m[3], 16), d1 = parseInt(m[4], 16), o = { id: m[1], own: parseInt(m[2], 16), sec: [d0 & 7, d1 & 7], cov: [!!(d0 & 8), !!(d1 & 8)], q: null }, t = m[5]; let x;
  if (!t) return o;
  if ((x = /^R([0-9a-z]{4})([0-9a-z]{4})([01])$/.exec(t))) o.q = { k: 'R', v: x[1], r: x[2], u: +x[3] };
  else if ((x = /^r([0-9a-z]{4})([0-9])([0-9a-z]{1,4})$/.exec(t))) o.q = { k: 'r', r: x[1], c: +x[2], a: parseInt(x[3], 36) };
  else if ((x = /^B([0-9a-z]{4})([0-9a-z]{4})([0-5])(.{1,14})$/.exec(t))) { const tx = mlTx(x[4]); if (tx && tx === x[4]) o.q = { k: 'B', o: x[1], r: x[2], b: +x[3], tx }; }
  else if ((x = /^b([0-9a-z]{4})([0-9])$/.exec(t))) o.q = { k: 'b', r: x[1], c: +x[2] };
  else if ((x = /^([kx])([0-9a-z]{4})$/.exec(t))) o.q = { k: x[1], r: x[2] };
  else if ((x = /^A([0-5])([0-9a-z]{4})(.{1,14})$/.exec(t))) { const tx = mlTx(x[3]); if (tx && tx === x[3]) o.q = { k: 'A', b: +x[1], o: x[2], tx }; }
  return o;
}
function mlPeers() {                                        /* peers that run this block, parsed once per presence update */
  const out = []; for (const r of NET.rem.values()) { if (!r.init || !r.pres) continue; if (r.mlP !== r.pres) { r.mlP = r.pres; r.m2 = mlParse(r.pres.m2); } if (r.m2) out.push(r); } return out;
}
function mlOut() { return ML.out || null; }
{ const _ns = netSend; let rr = null, px = null; netSend = function () { const r = NET.room; if (!r) return _ns(); try { if (rr !== r) { rr = r; px = Object.create(r, { presence: { value: o => { try { const v = mlOut(); if (v) o.m2 = v; } catch (e) { /* optional */ } return r.presence(o); } } }); } NET.room = px; } catch (e) { return _ns(); } try { return _ns(); } finally { if (NET.room === px) NET.room = r; } }; }   /* m2 rides on presence (the proxy is built once per room, like ms, jb and vt) */
/* ── robbery: the owner's side (decides, answers every claim, ledger first) ── */
function mlRobNeed(sec) { return sec & 1 ? MLC.NEEDA : MLC.NEED; }
function mlVictim(peers, now, R, S) {
  for (const U of MLU) { if (!S.o[U.id] || !BZ.defs.has(U.id)) continue; const t = mlTill(U), g = R.g[U.id] || { sec: 0 };
    for (const r of peers) { const p = r.pres.p, k = r.m2.id + ':' + U.i; let st = ML.stay.get(k); if (!st) ML.stay.set(k, st = { in: null, out: null });
      const inside = vec(p, 3) && Math.hypot(p[0] - t.x, p[2] - t.z) < MLC.RV && Math.abs(p[1] - t.y) < 2.5 && r.pres.w !== 1 && !!(r.car && r.car.foot);
      if (inside) { if (st.in == null || (st.out != null && now - st.out > MLC.AWAY)) { st.in = now; st.al = false; } st.out = null; }
      else if (st.in != null) { if (st.out == null) st.out = now; else if (now - st.out > MLC.AWAY) st.in = st.out = null; }
      st.inside = inside;
      if (inside && (g.sec & 1) && !st.al && now - st.in > 1500) { st.al = true; toast('Alarm at your ' + MLTY[g.ty || 'cafe'].n + ' (' + U.label + '): ' + (r.name || 'someone') + ' is at the till'); alarmSound(); } } }
  for (const r of peers) { const q = r.m2.q; if (!q || q.k !== 'R' || q.v !== R.id) continue; mlAnswer(r, q, now); }
}
function mlAnswer(r, q, now) {                              /* one synchronous call: fresh ledger, decide once, write the ledger, then take the money */
  const R = mlRd(), pid = r.m2.id; if (R.ra.some(a => a[0] === pid && a[1] === q.r)) return;
  const U = MLU[q.u], S = bzState(), o = S.o[U.id], g = R.g[U.id] || { sec: 0, ty: 'cafe' }, st = ML.stay.get(pid + ':' + q.u), dwell = st && st.in != null ? (st.out != null ? st.out : now) - st.in : 0, h = mlH(pid + q.r + R.id);
  let code = 0, take = 0, pay = 0;
  if (!o || !BZ.defs.has(U.id)) code = 6; else if ((R.cd[q.u] || 0) > now) code = 1; else if (dwell < mlRobNeed(g.sec)) code = 2;
  else if ((g.sec & 2) && h < 0.45) code = 4; else if ((g.sec & 1) && mlH(q.r + pid) < 0.3) code = 5;
  else { const pend = bzCalc(U.id, bzNow()).pend, safe = g.sec & 4, ty = MLTY[g.ty] || MLTY.cafe;
    take = Math.min(safe ? MLC.CAPS : MLC.CAP, Math.floor(pend * (safe ? MLC.CUTS : MLC.CUT) * (ty.rob || 1))); if (take < 50) { code = 3; take = 0; } else pay = Math.floor(take * MLC.PAY); }
  R.ra.push([pid, q.r, q.u, code, pay, now, take]); R.ra = R.ra.slice(-60); if (code === 0 || code === 4 || code === 5) R.cd[q.u] = now + MLC.COOL;   /* a raid stopped by the guard or the alarm puts the shop on alert too: no instant retry with a new raid id */
  const nm = r.name || 'Someone', tn = MLTY[g.ty] ? MLTY[g.ty].n : 'shop';
  mlLog(R, code === 0 ? nm + ' robbed your ' + tn + ': -' + $$(take) : code === 4 ? 'Your guard stopped ' + nm + ' at the ' + tn : code === 5 ? 'Your alarm scared ' + nm + ' off' : nm + ' tried your till and got nothing');
  if (st) { st.in = st.inside ? now : null; st.out = null; }   /* each stay at the till backs one claim */
  mlWr(R); if (take > 0) take = mlTake(U.id, take);      /* the ledger is saved before the money moves */
  if (code === 0) { toast(nm + ' robbed your ' + tn + ' (' + U.label + '): -' + $$(take)); alarmSound(); } else if (code === 4 || code === 5) toast(code === 4 ? 'Your guard stopped ' + nm + ' at your ' + tn : 'Your alarm scared ' + nm + ' off');
  ML.sig = '';
}
/* ── robbery: the robber's side (the stay, the claim, credited once by raid id) ── */
function mlRobTarget(U, peers, R) { const L = peers.filter(r => r.m2.id !== R.id && (r.m2.own >> U.i) & 1); return L.find(r => !r.m2.cov[U.i]) || L[0] || null; }
function mlRobStart(U, r) {
  const R = mlRd(); if (ML.raid || R.rp) { toast('You are already on a job'); return; } if (r.m2.cov[U.i]) { toast((r.name || 'Their') + '\'s till was robbed not long ago'); return; }
  const sec = r.m2.sec[U.i]; ML.raid = { u: U.i, v: r.m2.id, nm: r.name || 'Their', t0: NET.now(), need: mlRobNeed(sec), rid: mlRid(R) }; mlWr(R);
  for (const k in keys) keys[k] = false; if (sec & 1) { alarmSound(); toast('A shop alarm goes off!'); } else if (sec & 2) toast('A security guard is watching you'); else toast('Emptying the till: stay at the counter');
}
function mlRobber(peers, now, R) {
  const rz = ML.raid; if (rz) { const U = MLU[rz.u];
    if (!mlAtTill(U, MLC.RV - 0.4) || bzBlocked0()) { ML.raid = null; toast('You left the till'); }
    else if (now - rz.t0 >= rz.need + 1500) { const R2 = mlRd(); R2.rp = { v: rz.v, r: rz.rid, u: rz.u, t: now, nm: rz.nm }; mlWr(R2); ML.raid = null; R = R2; toast('Grabbed it. Waiting for the till to give…'); } }
  const p = R.rp; if (!p) return;
  const vs = peers.filter(r => r.m2.id === p.v), vic = vs.find(r => r.m2.q && r.m2.q.k === 'r' && r.m2.q.r === p.r) || vs[0], q = vic && vic.m2.q;   /* the owner may have several tabs (one id): any of them may carry the answer, a background one stays stale */
  if (q && q.k === 'r' && q.r === p.r) { const R2 = mlRd(), key = p.v + ':' + p.r; if (R2.rg.includes(key)) { if (R2.rp && R2.rp.r === p.r) { R2.rp = null; mlWr(R2); } return; }
    R2.rg.push(key); R2.rg = R2.rg.slice(-60); R2.rp = null; const amt = q.c === 0 ? clamp(Math.floor(q.a), 0, 20000) : 0; const nm = vic.name || p.nm || 'their';
    mlLog(R2, amt > 0 ? 'You robbed ' + nm + '\'s till: +' + $$(amt) : 'Raid on ' + nm + '\'s till: nothing'); mlWr(R2);   /* the raid id is saved before the cash moves */
    if (amt > 0) { addCash(amt); personSound(P.x, P.z, 0.6, 2600); toast('+' + $$(amt) + ' from ' + nm + '\'s till'); wantedAtLeast(1); }
    else toast(q.c === 1 ? nm + '\'s till was robbed not long ago' : q.c === 2 ? 'The till stayed shut: you were not there long enough' : q.c === 3 ? nm + '\'s till is empty' : q.c === 4 ? 'The guard stopped you' : q.c === 5 ? 'The alarm scared you off' : 'Nothing in the till');
    ML.sig = ''; return; }
  if (now - p.t > MLC.WAIT) { const R2 = mlRd(); if (R2.rp && R2.rp.r === p.r) { R2.rp = null; mlLog(R2, 'Raid on ' + (p.nm || 'their') + '\'s till: no answer'); mlWr(R2); } toast((vic ? vic.name : p.nm) + '\'s till did not answer'); }
}
/* ── NPC shoplifters: seeded 20-minute slots on the clock, once per slot id ── */
function mlShoplift(nowMs) {
  const S = bzState(); let R = null;
  for (const U of MLU) { const o = S.o[U.id]; if (!o || !BZ.defs.has(U.id)) continue; R = R || mlRd(); const g = R.g[U.id] || { sec: 0 }, p = MLC.SLP * (g.sec & 2 ? 0.5 : 1) * (g.sec & 1 ? 0.8 : 1);
    for (let s = Math.floor((nowMs - MLC.SLAGE) / MLC.SLOT); s <= Math.floor(nowMs / MLC.SLOT); s++) {
      const te = s * MLC.SLOT + Math.floor(mlH(R.id + U.id + 't' + s) * MLC.SLOT), sid = 'sl:' + U.id + ':' + s;
      if (te > nowMs || te < o.at || nowMs - te > MLC.SLAGE || mlH(R.id + U.id + 'p' + s) >= p) continue;
      const R2 = mlRd(); if (R2.sl.includes(sid)) continue;
      const pend = bzCalc(U.id, nowMs).pend, take = Math.min(MLC.SLCAP * (g.sec & 4 ? 0.5 : 1), Math.floor(pend * MLC.SLCUT * (g.sec & 4 ? 0.5 : 1) * (0.6 + 0.8 * mlH(sid))));
      R2.sl.push(sid); R2.sl = R2.sl.slice(-120); if (take >= 5) mlLog(R2, 'A shoplifter took ' + $$(take) + ' at ' + U.label); mlWr(R2); R = R2;   /* the slot id first */
      if (take >= 5) { const got = mlTake(U.id, take, nowMs); if (got > 0) toast('A shoplifter got away with ' + $$(got) + ' from your ' + (MLTY[g.ty] || MLTY.cafe).n); } ML.sig = ''; } }
}
/* ── billboard ads: the owner's side (accept: ledger first; credited once by id when the buyer says it paid) ── */
function mlSoldAd(B, now, R) { R = R || ML.Rv || mlRd(); for (let i = R.ao.length - 1; i >= 0; i--) { const a = R.ao[i]; if (a.b === B.i && a.st === 3 && now < a.ct + MLC.AD) return a; } return null; }
function mlOwner(peers, now, R, S) {
  for (const r of peers) { const q = r.m2.q; if (!q) continue; const pid = r.m2.id;
    if (q.k === 'B' && q.o === R.id) { const R2 = mlRd(); if (R2.ao.some(a => a.u === pid && a.r === q.r)) continue; const B = MLB[q.b];
      let c = 1; if (!S.o[B.id] || !BZ.defs.has(B.id)) c = 4; else if (mlSoldAd(B, now, R2) || R2.ao.some(a => a.b === q.b && a.st === 1 && now - a.t < 300000)) c = 2;
      R2.ao.push({ u: pid, r: q.r, b: q.b, tx: q.tx, p: B.adP, st: c === 1 ? 1 : 0, c, t: now, ct: 0, nm: r.name || '' }); R2.ao = R2.ao.slice(-40); mlWr(R2); ML.sig = ''; }
    else if (q.k === 'k') { const R2 = mlRd(), a = R2.ao.find(x => x.u === pid && x.r === q.r); if (!a || a.st !== 1) continue;
      a.st = 3; a.ct = now; const nm = r.name || 'A player'; mlLog(R2, nm + ' bought an hour on your billboard (' + MLB[a.b].where + '): +' + $$(a.p)); mlWr(R2);   /* credited once: the ledger first */
      addCash(a.p); toast(nm + ' bought an hour of ad space on your billboard: +' + $$(a.p)); personSound(P.x, P.z, 0.4, 2600); ML.sig = ''; }
    else if (q.k === 'x') { const R2 = mlRd(), a = R2.ao.find(x => x.u === pid && x.r === q.r); if (a && a.st === 1) { a.st = 9; mlWr(R2); } } }
}
/* ── billboard ads: the buyer's side (offer, pay once by id when accepted, then say so until the owner confirms) ── */
function mlAdOffer(pid, bi) {
  const R = mlRd(), B = MLB[bi], tx = mlTx(ML.tx || mlDefTx()); if (!B || !tx) { toast('Type your business name first (letters, numbers, & \' . ! -)'); return false; }
  if (R.ab.some(a => a.st === 0 || a.st === 2 || a.st === 9)) { toast('Your last ad offer is still open'); return false; }
  const r = mlPeers().find(q => q.m2.id === pid && (q.m2.own >> (2 + bi)) & 1); if (!r) { toast('That billboard\'s owner is not online'); return false; }
  if (MONEY.v < B.adP) { toast('Not enough cash: an hour costs ' + $$(B.adP)); return false; }
  R.ab.push({ o: pid, r: mlRid(R), b: bi, tx, p: B.adP, st: 0, t: NET.now(), pt: 0, nm: r.name || '' }); R.ab = R.ab.slice(-40); mlWr(R); ML.sig = ''; toast('Offer sent to ' + (r.name || 'the owner') + ' · ' + $$(B.adP) + ' for an hour'); return true;
}
function mlBuyer(peers, now) {
  const R = mlRd(); let dirty = false;
  for (const a of R.ab) { if (a.st !== 0 && a.st !== 2 && a.st !== 9) continue; const os = peers.filter(r => r.m2.id === a.o), qs = os.map(r => r.m2.q).filter(q => q && q.k === 'b' && q.r === a.r), q = qs.find(q => q.c === 3) || qs.find(q => q.c === 1) || qs[0] || null, own = os.find(r => r.m2.q === q) || os[0];   /* any tab of the owner (one id) may carry the answer */
    if (a.st === 0) { if (q && q.c === 1) { if (MONEY.v < a.p) { a.st = 9; a.pt = now; dirty = true; toast('Not enough cash for the ad: offer withdrawn'); continue; }
        a.st = 2; a.pt = now; const R2 = R; mlLog(R2, 'Ad on ' + (own.name || a.nm) + '\'s billboard: -' + $$(a.p)); mlWr(R2); dirty = false;   /* paid once: the ledger first */
        addCash(-a.p); toast('Your ad is up on ' + (own.name || a.nm) + '\'s billboard for an hour: -' + $$(a.p)); ML.sig = ''; continue; }
      if (q && q.c !== 1 && q.c !== 3) { a.st = 8; dirty = true; toast(q.c === 2 ? 'That billboard already has a player ad' : 'The offer was refused'); continue; }
      if (now - a.t > MLC.OFFER) { a.st = 8; dirty = true; toast('No answer from the billboard\'s owner'); } }
    else if (a.st === 2) { if (q && q.c === 3) { a.st = 3; dirty = true; ML.sig = ''; } else if (now - a.pt > MLC.ACK) { a.st = 7; dirty = true; } }
    else if (a.st === 9 && now - a.pt > 120000) { a.st = 8; dirty = true; } }
  if (dirty) mlWr(R);
}
function mlMyAd(now, R) { for (let i = R.ab.length - 1; i >= 0; i--) { const a = R.ab[i]; if ((a.st === 3 || a.st === 2 || a.st === 7) && now < a.pt + MLC.AD) return a; } return null; }
/* ── one message in flight at a time, rotated ── */
function mlMsgs(peers, now, R) {
  const L = [];
  if (R.rp) L.push('R' + R.rp.v + R.rp.r + R.rp.u);
  for (const a of R.ab) { if (a.st === 0) L.push('B' + a.o + a.r + a.b + a.tx); else if (a.st === 2) L.push('k' + a.r); else if (a.st === 9) L.push('x' + a.r); }
  for (const r of peers) { const q = r.m2.q; if (!q) continue; const pid = r.m2.id;
    if (q.k === 'R' && q.v === R.id) { const a = R.ra.find(x => x[0] === pid && x[1] === q.r); if (a) L.push('r' + q.r + a[3] + Math.max(0, a[4]).toString(36)); }
    else if ((q.k === 'B' && q.o === R.id) || q.k === 'k' || q.k === 'x') { const a = R.ao.find(x => x.u === pid && x.r === q.r); if (a) L.push('b' + q.r + (a.st === 3 ? 3 : a.c)); } }
  if (!L.length) { const a = mlMyAd(now, R); if (a) L.push('A' + a.b + a.o + a.tx); }
  return L;
}
function mlNet(dt) {
  if ((ML.netT -= dt) > 0) return; ML.netT = 0.1; const now = NET.now(), S = bzView().S; let R = mlRd(); const peers = NET.room ? mlPeers() : []; ML.peers = peers;
  if (peers.length) { mlVictim(peers, now, R, S); mlOwner(peers, now, R, S); }
  R = mlRd(); mlRobber(peers, now, R); mlBuyer(peers, now); R = mlRd(); ML.Rv = R;
  const L = mlMsgs(peers, now, R); if (performance.now() - ML.rotT > MLC.MSG || !L.includes(ML.msg)) { ML.rotT = performance.now(); ML.rot++; ML.msg = L.length ? L[ML.rot % L.length] : ''; }
  let cov = [0, 0]; MLU.forEach((U, i) => { const g = R.g[U.id]; cov[i] = (g ? g.sec : 0) | ((R.cd[i] || 0) > now ? 8 : 0); });
  ML.out = R.id + mlMask(S).toString(16).padStart(2, '0') + cov[0].toString(16) + cov[1].toString(16) + ML.msg;
  for (const [k, st] of [...ML.stay]) { const pid = k.slice(0, 4); if (!peers.some(r => r.m2.id === pid) && (st.in == null || (st.out != null && now - st.out > MLC.AWAY))) ML.stay.delete(k); }
  ML.live.clear(); for (const r of peers) { const q = r.m2.q; if (q && q.k === 'A') ML.live.set(q.b, { tx: q.tx, nm: r.name || '' }); }
}
/* ── what blocks us; prompts ── */
const _mlBz0 = bzBusy;                                      /* the business core's busy rule (with the glue's truck panel), before ours */
const bzBlocked0 = () => _mlBz0() || BZ.pan;
{ bzBusy = function () { return _mlBz0() || ML.pan || !!ML.raid; }; }
{ const _bh = bzHere; bzHere = function (id) { const U = MLUI.get(id); if (!U) return _bh(id); return mlAtTill(U); }; }   /* a mall unit is collected at its counter, inside the mall */
{ const _bp = bzPrompt; bzPrompt = function () { _bp(); try { if (BZ.act || !inMall(P.x) || bzBusy() || bzYield()) return; const S = bzView().S;
  for (const U of MLU) { if (!S.o[U.id] || !BZ.defs.has(U.id) || !bzHere(U.id)) continue; const def = BZ.defs.get(U.id); BZ.act = { k: 'collect', id: U.id, t: 'Collect · ' + def.name + ' · ' + $$(bzPendV(U.id)) }; break; }
  const a = BZ.act, b = $('bzP'); b.hidden = !a || mapOpen || BZ.pan; if (a && !b.hidden) { const t = a.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; } } catch (e) { /* the core prompt stands */ } }; }
{ const _fb = fiBusy; fiBusy = function () { return _fb() || ML.pan || !!ML.raid; }; }
{ const _fy = fiYield; fiYield = function () { return !!ML.act || _fy(); }; }
{ const _ty = ftYield; ftYield = function () { return _ty() || !!ML.act || ML.pan; }; }
{ const _jf = jbFrame; jbFrame = function (dt) { const r = _jf(dt); try { if (ML.pan || ML.raid) { JB.act = null; $('jbP').hidden = true; } } catch (e) { /* jobs must run */ } return r; }; }
{ const _rf = rcFrame; rcFrame = function (dt) { const r = _rf(dt); try { if (ML.pan || ML.raid) { const X = window.__race; if (X) X.RC.act = null; const b = $('rcP'); if (b) b.hidden = true; } } catch (e) { /* races must run */ } return r; }; }
{ const _mh = msHorn; msHorn = function () { if (ML.act || ML.pan || performance.now() - ML.padT < 400) return; return _mh(); }; }
Object.assign(window.__biz, { bzBusy, bzHere, bzPrompt, bzBuy, bzSell, bzWorth, fiBusy: () => fiBusy(), fiYield: () => fiYield(), msHorn: () => msHorn() }); Object.assign(window.__truck, { ftYield });
function mlYield() {
  if (BZ.act) return true; try { if (window.__jobs && window.__jobs.JB.act) return true; if (window.__race && window.__race.RC.act) return true; if (window.__ufo && window.__ufo.UF.act) return true; if (window.__truck && window.__truck.FT.act) return true; } catch (e) { /* optional */ }
  if (OC.near || SHOPNEAR) return true; if (FI.act) return true; for (const id of FIPROMPTS) { const el = $(id); if (el && !el.hidden && el.style.display !== 'none') return true; } return false;
}
function mlPrompt() {
  let act = null;
  if (!bzBusy() && !mlYield()) { const S = bzView().S;
    if (inMall(P.x)) { for (const U of MLU) { if (!mlAtTill(U)) continue;
      if (!S.o[U.id] || !BZ.defs.has(U.id)) { const r = mlRobTarget(U, ML.peers, ML.Rv || mlRd());
        act = r ? { k: 'rob', u: U, r, t: 'Rob the till · ' + (r.name || 'their') + '\'s shop' + (r.m2.cov[U.i] ? ' (on alert)' : '') } : S.o[U.id] ? null : { k: 'lease', id: U.id, t: U.label + ' to lease · ' + $$(U.price) }; }
      break; } }
    else if (fiOut3()) for (const B of MLB) { if (S.o[B.id] || !mlBHere(B)) continue; act = { k: 'board', id: B.id, t: 'Billboard to rent · ' + $$(B.price) }; break; } }
  ML.act = act; const b = $('mlP'); b.hidden = !act || mapOpen || ML.pan || BZ.pan; if (act && !b.hidden) { const t = act.t + (touchMode ? '' : '  (' + (GP.pad ? 'D-pad up' : 'F') + ')'); if (b.textContent !== t) b.textContent = t; }
}
function mlDo() { const a = ML.act; if (!a || bzBusy()) return false; if (a.k === 'rob') { mlRobStart(a.u, a.r); return true; } if (a.k === 'lease' || a.k === 'board') { mlPanel(true, a.id); return true; } return false; }
/* ── the panel ── */
function mlPanel(on, focId) {
  if (on && !ML.pan && (bzBlocked0() || ML.raid || !started)) return false;
  ML.pan = !!on; $('mlPan').hidden = !on; ML.sig = ''; if (on) { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } for (const k in keys) keys[k] = false; ML.fi = 0; ML.focId = focId || ''; mlPanDraw(); }
  else { const i = $('mlTx'); if (i && document.activeElement === i) i.blur(); }
  return ML.pan;
}
function mlDefTx() { const nm = (NET.name || 'My').replace(/[^A-Za-z0-9 &'.!-]/g, '').slice(0, 8).trim() || 'My'; const S = bzView().S; let best = null; for (const id of BZ.order) { if (!S.o[id]) continue; const d = BZ.defs.get(id); if (d && d.mall2 !== 'board') { best = d; break; } }
  return mlTx(nm + ' ' + (best ? best.name : 'Shop')) || 'My Shop'; }
function mlBtn(txt, fn, cls, dis, tag) { const b = document.createElement('button'); b.type = 'button'; b.className = 'fiB' + (cls ? ' ' + cls : ''); b.textContent = txt; if (dis) b.disabled = true; if (tag) b.dataset.ml = tag;
  b.addEventListener('click', ev => { ev.stopPropagation(); fn(); ML.sig = ''; mlPanDraw(); }); return b; }
const mlMk = (box, tag, cls, txt) => { const el = document.createElement(tag); if (cls) el.className = cls; if (txt !== undefined) el.textContent = txt; box.appendChild(el); return el; };
function mlRow(ul, id, col, title, sub) { const li = document.createElement('li'), dot = document.createElement('i'), tx = document.createElement('div'), nm = document.createElement('b'), sm = document.createElement('small'), br = document.createElement('div');
  li.dataset.id = id; dot.style.background = col; nm.textContent = title; sm.textContent = sub; tx.append(nm, sm); br.className = 'bzBr'; li.append(dot, tx, br); ul.appendChild(li); return { li, tx, br }; }
function mlPanDraw() {
  if (!ML.pan) return; const now = NET.now(), ms = bzNow(), S = bzState(), R = mlRd(), peers = ML.peers, X = mlUs();
  const sig = JSON.stringify([MLIDS.map(id => { const c = S.o[id] ? bzCalc(id, ms, S) : null; return [id, !!c, c && c.pend > 0, c && c.lv]; }), R.g, R.log.length, R.ab.map(a => a.st), R.ao.map(a => a.st), MONEY.v, peers.map(r => r.m2.id + r.m2.own + (r.name || '')), Math.floor(ms / 20000), MLU.map(U => bzHere(U.id)), ML.tx]);
  if (sig === ML.sig) return; ML.sig = sig; const box = $('mlB'), keepTx = document.activeElement === $('mlTx'); if (keepTx) { ML.sig = ''; return; } box.textContent = '';
  bzMk(box, 'div', 'fiI', 'Lease a mall unit and pick the shop, rent billboards on the coast road, or buy ad space on another player\'s billboard. Income collects in person; owned ones are also in the Business panel (O).');
  bzMk(box, 'div', 'mlH', 'Mall units');
  const ul = bzMk(box, 'ul', 'fiL bzL');
  for (const U of MLU) { const o = S.o[U.id] && BZ.defs.has(U.id) ? S.o[U.id] : null;
    if (!o) { const rw = mlRow(ul, U.id, '#7a8590', U.label + ' · to lease', $$(U.price) + ' · pick the shop: ' + MLTYK.map(k => MLTY[k].n + ' (~' + $$(Math.round(MLTY[k].base * 1.25 - MLTY[k].upk)) + '/hr, ' + MLTY[k].blurb + ')').join('; '));
      for (const k of MLTYK) rw.br.appendChild(mlBtn(MLTY[k].n, () => mlUnitBuy(U.id, k), 'sm', MONEY.v < U.price, 'buy:' + U.id + ':' + k)); continue; }
    const def = BZ.defs.get(U.id), c = bzCalc(U.id, ms, S), g = R.g[U.id] || { sec: 0, ty: 'cafe' }, cd = (R.cd[U.i] || 0) > now;
    const rw = mlRow(ul, U.id, def.col, def.name + ' · ' + U.label, $$(c.pend) + ' waiting · lv ' + (c.lv + 1) + ' · net ' + $$(Math.round(bzNetHr(def, c.lv, ms))) + '/hr · ' + (MLSEC.filter(s => g.sec & s.b).map(s => s.k).join(' + ') || 'no security') + (cd ? ' · covered after a robbery' : ''));
    if (bzHere(U.id)) rw.br.appendChild(mlBtn('Collect ' + $$(c.pend), () => bzCollect(U.id), '', !(c.pend > 0), 'collect:' + U.id));
    for (const s of MLSEC) if (!(g.sec & s.b)) rw.br.appendChild(mlBtn(s.n + ' ' + $$(s.price), () => mlSecBuy(U.id, s.b), 'sm', MONEY.v < s.price, 'sec:' + U.id + ':' + s.b)); }
  bzMk(box, 'div', 'mlH', 'Billboards on the coast road');
  const ub = bzMk(box, 'ul', 'fiL bzL');
  for (const B of MLB) { const o = S.o[B.id] && BZ.defs.has(B.id);
    if (!o) { const rw = mlRow(ub, B.id, '#7a8590', 'Billboard · ' + B.where, 'To rent · NPC ads pay ~' + $$(Math.round(B.base - B.upk)) + '/hr · players pay ' + $$(B.adP) + ' an hour');
      rw.br.appendChild(mlBtn('Rent ' + $$(B.price), () => mlBoardBuy(B.id), 'sm', MONEY.v < B.price, 'rent:' + B.id)); continue; }
    const c = bzCalc(B.id, ms, S), a = mlSoldAd(B, now, R); mlRow(ub, B.id, '#c98bff', 'Billboard · ' + B.where, $$(c.pend) + ' waiting · ' + (a ? 'player ad: ' + a.tx + ' (' + Math.ceil((a.ct + MLC.AD - now) / 60000) + ' min)' : 'NPC ads') + ' · collect at the board'); }
  bzMk(box, 'div', 'mlH', 'Advertise on another player\'s billboard');
  const row = bzMk(box, 'div', 'mlAdRow'); const lab = bzMk(row, 'label', '', 'Your ad'); const inp = document.createElement('input'); inp.id = 'mlTx'; inp.type = 'text'; inp.maxLength = 14; inp.autocomplete = 'off'; inp.spellcheck = false;
  inp.value = ML.txSet ? ML.tx : mlDefTx(); lab.htmlFor = 'mlTx'; row.appendChild(inp);
  inp.addEventListener('input', () => { const v = inp.value.replace(/[^A-Za-z0-9 &'.!-]/g, '').slice(0, 14); if (v !== inp.value) inp.value = v; ML.tx = v; ML.txSet = true; });
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' || e.key === 'Escape') inp.blur(); });
  for (const ev of ['keyup', 'keypress']) inp.addEventListener(ev, e => e.stopPropagation());
  const ua = bzMk(box, 'ul', 'fiL bzL'); let n = 0;
  for (const r of peers) for (const B of MLB) { if (!((r.m2.own >> (2 + B.i)) & 1) || r.m2.id === R.id) continue; n++;
    const rw = mlRow(ua, 'ad:' + r.m2.id + ':' + B.i, '#c98bff', (r.name || 'Player') + '\'s billboard · ' + B.where, $$(B.adP) + ' for an hour · shows your name to everyone who passes');
    rw.br.appendChild(mlBtn('Buy ad ' + $$(B.adP), () => mlAdOffer(r.m2.id, B.i), 'sm', MONEY.v < B.adP, 'ad:' + r.m2.id + ':' + B.i)); }
  if (!n) bzMk(box, 'div', 'fiI', 'No other player online owns a billboard right now.');
  const my = R.ab.length ? R.ab[R.ab.length - 1] : null; if (my) bzMk(box, 'div', 'fiI', 'Your last ad (' + my.tx + '): ' + ['waiting for the owner', '', 'paid, waiting for the owner', 'up for an hour', '', '', '', 'paid; the owner never confirmed', 'not taken', 'withdrawn'][my.st]);
  if (R.log.length) { bzMk(box, 'div', 'mlH', 'Recent'); const lg = bzMk(box, 'div', 'fiI mlLog'); for (const e of R.log.slice(-4).reverse()) bzMk(lg, 'div', '', e[1]); }
  mlFocus(0);
}
function mlFocL() { return [...$('mlPan').querySelectorAll('button')].filter(b => !b.disabled && b.offsetParent !== null); }
function mlFocus(d) { const L = mlFocL(); if (!L.length) return; if (ML.focId) { const i = L.findIndex(b => b.closest('li') && b.closest('li').dataset.id === ML.focId); ML.focId = ''; if (i >= 0) ML.fi = i; }
  ML.fi = ((ML.fi + d) % L.length + L.length) % L.length; L.forEach((b, i) => b.classList.toggle('foc', i === ML.fi)); try { L[ML.fi].scrollIntoView({ block: 'nearest' }); } catch (e) { /* optional */ } }
function mlClick() { const b = mlFocL()[ML.fi]; if (b) b.click(); }
/* ── SafeHaus sells shop security too ── */
if (SHOPDEF[22] && !SHOPDEF[22].cats.includes('Shop security')) SHOPDEF[22].cats.push('Shop security');
{ const _ss = shopStock; shopStock = function (d, cat) { if (!(d && d.id === 'sec' && cat === 'Shop security')) return _ss(d, cat);
  const S = bzState(), R = mlRd(), rows = [];
  for (const U of MLU) { if (!S.o[U.id] || !BZ.defs.has(U.id)) continue; const g = R.g[U.id] || { sec: 0, ty: 'cafe' };
    for (const s of MLSEC) rows.push({ name: U.label + ' · ' + s.n, right: g.sec & s.b ? 'Fitted' : $$(s.price), blurb: s.blurb + ' Upkeep +' + $$(s.upk) + '/hr.', buy: () => { if (g.sec & s.b) toast('Already fitted'); else mlSecBuy(U.id, s.b); } }); }
  return rows.length ? rows : [{ name: 'No mall unit leased', right: '', dim: true, blurb: 'Lease mall unit 1 or 13 first (L, or the Mall & ads menu button). Then fit an alarm, a guard or a floor safe here.' }]; }; }
/* ── the pad: D-pad up at our prompt; in the panel the D-pad moves, A picks, B closes ── */
{ const _ri = readInput; readInput = function (dt) {
  if (!ML.ready || !started) return _ri(dt);
  const gp = gpPick(); if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !ML.gpPrev[i], sup = [];
    if (ML.pan) { if (ed(12) || ed(14)) mlFocus(-1); if (ed(13) || ed(15)) mlFocus(1); if (ed(0)) mlClick(); if (ed(1)) mlPanel(false); sup.push(0, 1, 2, 3, 12, 13, 14, 15); }
    else if (ed(12) && ML.act && !bzBusy()) { mlDo(); sup.push(12); ML.padT = performance.now(); setTimeout(() => { if (auto && !CAR.foot) setAuto(false); }, 0); }
    ML.gpPrev = gp.buttons.map((q, i) => B(i)); for (const i of sup) if (B(i)) gpPrev[i] = true;
    if (ML.pan) BZ.gpPrev = ML.gpPrev.slice();   /* the business block's own edges must not fire under our panel */
  } else ML.gpPrev = [];
  if (ML.pan) { inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; return; }
  _ri(dt);
}; }
/* ── meshes: the units' fit-out (mall only), the billboards' frames (one merged mesh) and up to 3 lettered faces ── */
function mlDecorBuild(S, R) {
  const sig = JSON.stringify(MLU.map(U => S.o[U.id] && BZ.defs.has(U.id) && R.g[U.id] ? [R.g[U.id].ty, R.g[U.id].sec] : 0)); if (sig === ML.decSig && ML.decor) return; ML.decSig = sig;
  if (ML.decor) { scene.remove(ML.decor); ML.decor.geometry.dispose(); ML.decor = null; } for (const s of ML.signs) { scene.remove(s); s.material.map.dispose(); s.material.dispose(); s.geometry.dispose(); } ML.signs = [];
  const b = new GB(), y = MALLI.y, wood = C('#8a5f35'), dk = C('#22262b'), st = C('#8a9098'), wh = C('#f2f2ee');
  for (const U of MLU) { const t = mlTill(U), sd = t.sd, D = d => t.xa + sd * d, bx = (d0, d1, y0, y1, za, zb, c) => b.box(Math.min(D(d0), D(d1)), Math.max(D(d0), D(d1)), y + y0, y + y1, za, zb, c), zm = t.zm;
    const g = S.o[U.id] && BZ.defs.has(U.id) ? R.g[U.id] : null;
    if (!g) { bx(10.4, 11.4, 0, 0.9, zm - 1.6, zm + 1.6, wood); bx(10.3, 11.5, 0.9, 0.96, zm - 1.7, zm + 1.7, st); bx(10.85, 10.95, 0.96, 2.3, zm - 0.05, zm + 0.05, dk); bx(10.6, 10.65, 1.5, 2.3, zm - 0.8, zm + 0.8, wh); continue; }
    const T0 = MLTY[g.ty] || MLTY.cafe, tc = C(T0.col);
    bx(10.4, 11.4, 0, 0.98, zm - 4, zm + 4, wood); bx(10.3, 11.5, 0.98, 1.06, zm - 4.1, zm + 4.1, tc); bx(17.6, 17.75, 0.3, 3.2, zm - 8, zm + 8, C('#e8e2d4'));
    for (const zz of [t.z0 + 0.6, t.z0 + 21.4]) { bx(3, 15, 0, 0.08, zz - 0.4, zz + 0.4, dk); for (let r = 0; r < 3; r++) { bx(3, 15, 0.6 + r * 0.6, 0.66 + r * 0.6, zz - 0.4, zz + 0.4, st); for (let i = 0; i < 10; i++) bx(3.3 + i * 1.15, 3.9 + i * 1.15, 0.66 + r * 0.6, 0.98 + r * 0.6, zz - 0.25, zz + 0.25, i % 3 ? tc : wh); } }
    bx(11.4, 11.9, 1.06, 1.4, zm - 0.3, zm + 0.3, dk);   /* the till */
    if (g.sec & 1) bx(17.5, 17.6, 3.4, 3.7, zm + 5, zm + 5.4, C('#d0342c'));
    if (g.sec & 4) bx(14.5, 15.5, 0, 1.0, zm - 2.5, zm - 1.5, C('#3a3f46'));
    if (g.sec & 2) { bx(12.8, 13.3, 0, 1.0, zm + 3, zm + 3.4, C('#1f2a44')); bx(12.8, 13.3, 1.0, 1.65, zm + 2.95, zm + 3.45, C('#2b3a5c')); bx(12.9, 13.2, 1.65, 1.95, zm + 3.05, zm + 3.35, C('#c58b5e')); }
    const sg = mallSign(T0.n.toUpperCase() + '  ·  UNIT ' + (U.n + 1), 9, 1.05, T0.col, '#fbf8f0'); sg.position.set(t.xa - sd * 0.5, y + 4.52, zm); sg.rotation.y = -sd * Math.PI / 2; sg.visible = false; scene.add(sg); ML.signs.push(sg); }
  const m = new T.Mesh(b.geo(), propMat); m.castShadow = m.receiveShadow = false; m.visible = false; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); ML.decor = m;
}
{ for (const U of MLU) { const t = mlTill(U), D = d => t.xa + t.sd * d; BOXES.push([Math.min(D(10.4), D(11.4)), Math.max(D(10.4), D(11.4)), t.zm - 1.7, t.zm + 1.7, MALLI.y + 1.0]); } }   /* the counter (a lease desk until it is yours) */
function mlFrames() {
  if (ML.frame) return; const b = new GB(), wh = C('#e9e6dc'), dk = C('#2b3038'), st = C('#8a9098'), pan = C('#d9d4c4');
  for (const B of MLB) { const p = mlBPos(B), y = groundAt(p.x, p.z, terrainH(p.x, p.z, 5) + 40), s = Math.sin(p.yaw), c = Math.cos(p.yaw); B.y = y;
    const at = (f, r, y0, y1, hf, hr, col) => b.obox(p.x + s * f + c * r, y + y0, y + y1, p.z + c * f - s * r, s, c, hf, hr, col);
    for (const r of [-2.8, 2.8]) { at(-0.4, r, -1, 7.6, 0.2, 0.2, st); at(-0.4, r, -1, 0.2, 0.5, 0.5, dk); }
    at(-0.2, 0, 3.6, 7.8, 0.16, 4.3, dk); at(0, 0, 3.8, 7.6, 0.05, 4.1, pan); at(0.5, 0, 3.4, 3.5, 0.5, 4.1, st); at(0.95, 0, 3.5, 4.3, 0.03, 4.1, st);
    for (const r of [-3.2, 0, 3.2]) { at(0.6, r, 7.6, 7.7, 0.08, 0.08, st); at(0.75, r, 7.5, 7.62, 0.2, 0.12, wh); } }
  const m = new T.Mesh(b.geo(), propMat); m.castShadow = m.receiveShadow = false; m.visible = false; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); ML.frame = m;
  for (let i = 0; i < 3; i++) { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const tex = new T.CanvasTexture(cv), f = new T.Mesh(new T.PlaneGeometry(8.0, 3.6), new T.MeshBasicMaterial({ map: tex }));
    f.visible = false; f.matrixAutoUpdate = true; scene.add(f); ML.faces.push({ m: f, cv, tex, b: -1, key: '' }); }
}
function mlBoardText(B, now, S, R) {                        /* what a board shows in THIS player's world */
  if (S.o[B.id] && BZ.defs.has(B.id)) { const a = mlSoldAd(B, now, R); if (a) return { t1: a.tx.toUpperCase(), t2: 'PLAYER BUSINESS · AD', bg: '#1b1530', fg: '#ffd76a' };
    const n = MLNPC[Math.floor(mlH(B.id) * MLNPC.length + now / 3600000) % MLNPC.length]; return { t1: n[0], t2: n[1], bg: '#f4efe2', fg: '#1a2430' }; }
  const lv = ML.live.get(B.i); if (lv) return { t1: lv.tx.toUpperCase(), t2: 'PLAYER BUSINESS · AD', bg: '#1b1530', fg: '#ffd76a' };
  const my = mlMyAd(now, R); if (my && my.b === B.i) return { t1: my.tx.toUpperCase(), t2: 'PLAYER BUSINESS · AD', bg: '#1b1530', fg: '#ffd76a' };
  return { t1: 'THIS SPACE TO RENT', t2: 'BILLBOARD · ' + $$(B.price), bg: '#2b3440', fg: '#fff6e0' };
}
function mlPaint(F, d) {                                    /* canvas text only (fillText): peer text never reaches the DOM as markup */
  const g = F.cv.getContext('2d'); g.fillStyle = d.bg; g.fillRect(0, 0, 512, 256); g.strokeStyle = d.fg; g.lineWidth = 6; g.strokeRect(10, 10, 492, 236);
  g.fillStyle = d.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 76px "Barlow Condensed", Arial Narrow, sans-serif'; g.fillText(d.t1, 256, 112, 470);
  g.font = '600 34px "Barlow Condensed", Arial Narrow, sans-serif'; g.fillText(d.t2, 256, 196, 470); F.tex.needsUpdate = true;
}
function mlDraw(S, R) {
  mlFrames(); mlDecorBuild(S, R); const inM = inMall(P.x), out = fiOut3(), cam = camera.position, now = NET.now();
  if (ML.decor) ML.decor.visible = inM; for (const s of ML.signs) s.visible = inM;
  let near = 1e9; const L = []; for (const B of MLB) { const p = mlBPos(B), d = Math.hypot(p.x - cam.x, p.z - cam.z); near = Math.min(near, d); if (d < 600) L.push([d, B]); }
  ML.frame.visible = out && near < 900; L.sort((a, b) => a[0] - b[0]);
  const want = out ? L.slice(0, ML.faces.length).map(q => q[1]) : [];
  for (const F of ML.faces) if (F.b >= 0 && !want.some(B => B.i === F.b)) { F.b = -1; F.m.visible = false; }
  for (const B of want) { let F = ML.faces.find(q => q.b === B.i) || ML.faces.find(q => q.b < 0); if (!F) continue;
    if (F.b !== B.i) { F.b = B.i; F.key = ''; const p = mlBPos(B), s = Math.sin(p.yaw), c = Math.cos(p.yaw); F.m.position.set(p.x + s * 0.08, B.y + 5.7, p.z + c * 0.08); F.m.rotation.set(0, p.yaw, 0); }
    const d = mlBoardText(B, now, S, R), k = d.t1 + '|' + d.t2 + '|' + d.bg; if (k !== F.key) { F.key = k; mlPaint(F, d); } F.m.visible = true; }
}
/* ── map: units at the mall, billboards along the road ── */
function mlMap(g, k, labels) {
  const S = bzView().S; const pt = (x, z, own, col, txt) => { const X = mpx(x), Y = mpy(z); g.fillStyle = own ? '#ffd23a' : 'rgba(14,22,30,.75)'; g.fillRect(X - 4 / k, Y - 4 / k, 8 / k, 8 / k); g.lineWidth = 2 / k; g.strokeStyle = own ? '#0e161e' : col; g.strokeRect(X - 4 / k, Y - 4 / k, 8 / k, 8 / k);
    if (labels) { g.font = (12 / k) + 'px sans-serif'; g.fillStyle = own ? '#ffe9a8' : '#c9d0d8'; g.fillText(txt, X + 9 / k, Y + 4 / k); } };
  for (const B of MLB) { const p = mlBPos(B), own = !!S.o[B.id] && BZ.defs.has(B.id); if (!own) pt(p.x, p.z, false, '#c98bff', 'Billboard · to rent'); }
  if (MALLDOOR) MLU.forEach((U, i) => { const own = !!S.o[U.id] && BZ.defs.has(U.id); pt(MALLDOOR.x + (i ? 9 : -9), MALLDOOR.z + 8, own, '#7ee0ff', own ? U.label + ' · ' + $$(bzPendV(U.id)) : U.label + ' · to lease'); });
}
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (ML.ready && (MAPW || fiOut3() || inMall(P.x))) mlMap(g, k, labels); } catch (e) { /* the map must draw */ } return r; }; }
/* ── the per-frame step ── */
function mlHud(now, R) {
  const h = $('mlHud'), rz = ML.raid; let t = '';
  if (rz) t = 'Emptying ' + rz.nm + '\'s till · ' + Math.max(0, Math.ceil((rz.need + 1500 - (now - rz.t0)) / 1000)) + ' s · stay at the counter';
  else if (R.rp) t = 'Waiting for ' + (R.rp.nm || 'the owner') + '\'s till…';
  h.hidden = !t; if (t && h.textContent !== t) h.textContent = t;
}
function mlFrame(dt) {
  if (!started) { $('mlP').hidden = true; $('mlHud').hidden = true; return; }
  ML.ready = true;
  if ((ML.fixT -= dt) <= 0) { ML.fixT = 1; mlSafe(); }
  if (ML.pan && bzBlocked0()) mlPanel(false);
  mlNet(dt);
  if ((ML.slT -= dt) <= 0) { ML.slT = 2; mlShoplift(bzNow()); }
  const S = bzView().S, R = ML.Rv || mlRd(); mlPrompt(); mlDraw(S, R); mlHud(NET.now(), R);
  if (ML.pan && (ML.uiT -= dt) <= 0) { ML.uiT = 0.5; mlPanDraw(); }
}
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); try { mlFrame(dt); } catch (e) { ML.errs++; if (ML.errs < 4) console.error('mall2', e); } }; }
addEventListener('storage', e => { if (e.key === MLK || e.key === MLRK) { ML.sig = ''; if (e.newValue != null) ML.mem[e.key] = e.newValue; } });
/* ── DOM ── */
{ const css = document.createElement('style'); css.id = 'mlCss';
  css.textContent = '#mlP{position:fixed;left:50%;bottom:26%;transform:translateX(-50%);pointer-events:auto;font:600 17px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#0e161e;background:#7ee0ff;border:0;border-radius:6px;padding:9px 16px;min-height:44px;cursor:pointer;z-index:8;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}#mlP[hidden]{display:none}html.menuOn #mlP{display:none!important}'
    + '#mlHud{position:fixed;left:50%;top:calc(70px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:9;background:rgba(14,22,30,.9);color:#ffd23a;border:1px solid #ffd23a;border-radius:6px;padding:6px 12px;font:600 14px var(--body,sans-serif);pointer-events:none;max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mlHud[hidden]{display:none}'
    + '#mlPan{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;box-sizing:border-box;background:rgba(14,22,30,.95);border:1px solid #7ee0ff;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:7px;pointer-events:auto;z-index:31;color:#e9e6dc;font:500 14px var(--body,sans-serif);scroll-padding-bottom:64px;overscroll-behavior:contain}#mlPan[hidden]{display:none}#mlPan .fiT{color:#7ee0ff}#mlB{display:flex;flex-direction:column;gap:7px}'
    + '#mlPan .mlH{font:700 13px var(--display);letter-spacing:.08em;text-transform:uppercase;color:#7ee0ff;margin-top:4px}#mlPan .mlLog div{opacity:.9}.mlAdRow{display:flex;gap:8px;align-items:center}.mlAdRow label{font-size:13px;opacity:.85}'
    + '#mlTx{flex:1;min-width:0;min-height:40px;box-sizing:border-box;font:600 16px var(--body,sans-serif);background:#0e161e;color:#ffd76a;border:1px solid #7ee0ff;border-radius:6px;padding:4px 8px}'
    + '#mlPan>.fiRow:last-child{position:sticky;bottom:-12px;margin:0 -12px -12px;padding:6px 0 8px;background:rgb(14,22,30);border-radius:0 0 10px 10px;z-index:1}'
    + '@media (max-height:520px){#mlPan{top:8px;transform:translateX(-50%);max-height:calc(100vh - 16px);padding:8px;gap:5px}#mlPan>.fiRow:last-child{bottom:-8px;margin:0 -8px -8px;padding:4px 0 6px}#mlHud{top:calc(48px + env(safe-area-inset-top,0px));font-size:12.5px}}'
    + '@media (max-height:360px){#mlPan>.fiI:first-of-type{display:none}#mlPan .fiT{font-size:15px}}'
    + '@media (orientation:portrait){.is-touch #mlP{bottom:auto;top:30%;font-size:15px}}'
    + '#jbPan,#fiPan,#nmPan,#nwPan,#rcPan{overscroll-behavior:contain}';
  document.head.appendChild(css);
  const add = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); const el = t.content.firstChild; document.body.appendChild(el); return el; };
  add('<button id="mlP" type="button" data-touch-ctl hidden>Mall</button>');
  add('<div id="mlHud" hidden></div>');
  add('<div id="mlPan" data-dock role="dialog" aria-label="Mall units and billboards" hidden><div class="fiT">Mall units &amp; billboards</div><div id="mlB"></div><div class="fiRow"><button id="mlPx" class="fiB sec" type="button">Close</button></div></div>');
  $('mlP').addEventListener('click', ev => { ev.stopPropagation(); mlDo(); ev.currentTarget.blur(); });
  $('mlPx').addEventListener('click', ev => { ev.stopPropagation(); mlPanel(false); });
  for (const ev of ['pointerdown', 'touchstart', 'mousedown']) $('mlPan').addEventListener(ev, e => e.stopPropagation(), { passive: true });
  const b = document.createElement('button'); b.id = 'bMall2'; b.type = 'button'; b.textContent = 'Mall & ads'; $('tMenu').appendChild(b); b.addEventListener('click', ev => { if (ML.pan) mlPanel(false); else if (started) mlPanel(true); ev.currentTarget.blur(); });
  const k = document.querySelector('.keys'); if (k) { const kb = document.createElement('b'), s = document.createElement('span'); kb.textContent = 'L'; s.textContent = 'Mall units, billboards and ads'; k.append(kb, s); }
}
addEventListener('keydown', e => {                          /* capture: the panel takes the keys while open; F at our prompt; L opens the panel */
  if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
  if (ML.pan) { const take = ['Escape', 'KeyF', 'KeyL', 'Backspace', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter', 'NumpadEnter', 'Space'];
    if (!take.includes(c)) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (c === 'Escape' || c === 'KeyF' || c === 'KeyL' || c === 'Backspace') mlPanel(false); else if (['ArrowUp', 'ArrowLeft', 'KeyW', 'KeyA'].includes(c)) mlFocus(-1); else if (['ArrowDown', 'ArrowRight', 'KeyS', 'KeyD'].includes(c)) mlFocus(1); else mlClick(); return; }
  if (!started) return;
  if (c === 'KeyF' && !e.repeat && !e.defaultPrevented && ML.act && !bzBusy()) { e.preventDefault(); e.stopImmediatePropagation(); mlDo(); return; }
  if (c === 'KeyL' && !e.repeat && !bzBusy()) { e.preventDefault(); mlPanel(true); }
}, true);
/* ── 3. panels that scroll by finger: stop the base's touchmove cancel while the drag is over something that can scroll ── */
function mlScrollFix(el) { if (!el || el.dataset.mlScroll) return; el.dataset.mlScroll = '1';
  el.addEventListener('touchmove', e => { for (let n = e.target; n && n.nodeType === 1; n = n.parentNode) { if (n.scrollHeight > n.clientHeight + 1) { const oy = getComputedStyle(n).overflowY; if (oy === 'auto' || oy === 'scroll') { e.stopPropagation(); return; } } if (n === el) break; } }, { passive: true }); }
const MLSCR = ['jbPan', 'fiPan', 'nmPan', 'nwPan', 'rcPan', 'cas', 'shop', 'mlPan'];
for (const id of MLSCR) mlScrollFix($(id));
window.__mall2 = { ML, MLC, MLTY, MLSEC, MLU, MLB, MLK, MLRK, MLNPC, mlUs, mlRd, mlWr, mlFix, mlReg, mlTill, mlAtTill, mlBPos, mlBHere, mlUnitBuy, mlBoardBuy, mlSecBuy, mlTake, mlBank, mlParse, mlPeers, mlOut, mlTx,
  mlAnswer, mlRobStart, mlShoplift, mlAdOffer, mlSoldAd, mlMyAd, mlBoardText, mlPanel, mlPanDraw, mlFocus, mlClick, mlPrompt, mlDo, mlNet, mlFrame, mlDraw, mlScrollFix, MLSCR, bzBlocked0,
  probe: { roadX, hwAt, halfOf, bridgeAt, terrainH, groundAt, inCity, riverDist, fiOut3, OC_EARTH } };
