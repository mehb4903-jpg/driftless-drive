/* ───────────── V120 casino games: slot machines, video poker (Jacks or Better 9/6) and craps ─────────────
   All three are single-player and decided on this device: no room, no presence. Others just see you sitting at the machine or the rail.
   - Slots: six of the CASSLOTS on the west wall play (the ones with the lit caps). Three reels of 23 stops (CGW weights), one line,
     $5–$100 a spin. Paytable SLPAY3 plus cherries and mixed 7/BAR; the return is 95.2% (exact over all 12,167 stop triples).
   - Video poker: four machines on the east wall. A real 52-card deck shuffled from a seed (vpDeck): the first five are dealt, the
     replacements come next in order. 9/6 Jacks or Better, max-coin table: 800/50/25/9/6/4/3/2/1 × the bet (99.54% with perfect play).
   - Craps: one table at (X−24, Z−129), five spots, each its own game. Pass, Don't Pass (bar 12), Field (2 pays 2:1, 12 pays 3:1) and
     Pass Odds (up to 2×, true odds). Winning line and field chips stay up; the odds come down when the point is decided.
     Not a shared table on purpose: a craps "round" spans many rolls with contract bets, so a host change mid-point would have to carry
     the whole puck and bet state, and the V110 freeze/rollback cases would move money. Per player it needs no presence at all.
   Money: the dd-casino record (casLoad) gains cg (the open game) and cgPaid (the last 40 settled ids); no new storage key. Every
   dollar goes through casCash, so the daily cap (CASCAP, won) covers these games: a new bet is refused once today's net reaches it.
   The bet is saved and taken before the reels, cards or dice show; the result pays once by id. A game left open (reload, leaving,
   getting shot) settles as it stands: a spin pays, a poker hand stands as dealt, craps with a point on is rolled out (never refunded),
   and chips that were never in a roll come back.
   Hooks wrap casSeat, casSit, casLeave, casKey, casPad and casinoFrame. CAS.want is a stand-in {cg, g, name} with no id, so casPub sends cs null. */
const CGW = [1, 2, 3, 4, 4, 4, 5], SLN = ['7', 'BAR', 'BELL', 'PLUM', 'LEMON', 'CHERRY', ''], SLCOL = ['#e8202a', '#1a1a1a', '#c98a00', '#7a2bc4', '#b8a400', '#d4145a', '#999'], SLPAY3 = [200, 50, 25, 15, 10, 10];
const SLSTRIP = (() => { const s = []; CGW.forEach((w, k) => { for (let i = 0; i < w; i++) s.push(k); }); const r = casRng(1190); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = s[i]; s[i] = s[j]; s[j] = t; } return s; })();
const slSyms = r => r.map(i => SLSTRIP[i]);
function slPay(s) {                                      /* × the bet for the three symbols on the line */
  const a = s[0]; if (a === s[1] && a === s[2] && a < 6) return SLPAY3[a];
  const ch = s.filter(x => x === 5).length; if (ch === 2) return 4; if (ch === 1) return 1; if (s.every(x => x <= 1)) return 5; return 0;
}
const VPN = ['Royal Flush', 'Straight Flush', 'Four of a Kind', 'Full House', 'Flush', 'Straight', 'Three of a Kind', 'Two Pair', 'Jacks or Better', 'No win'], VPPAY = [800, 50, 25, 9, 6, 4, 3, 2, 1, 0];
function vpDeck(seed) { const r = casRng(seed >>> 0), d = []; for (let i = 0; i < 52; i++) d.push(i); for (let i = 51; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = d[i]; d[i] = d[j]; d[j] = t; } return d; }
function vpHand(seed, hold) { const d = vpDeck(seed), deal = d.slice(0, 5); let k = 5; return { deal, fin: deal.map((c, i) => (hold >> i) & 1 ? c : d[k++]) }; }
function vpRank(cs) {                                    /* index into VPN / VPPAY, from pkEval (category << 20, then the top kicker) */
  const e = pkEval(cs), cat = Math.floor(e / 1048576), k1 = Math.floor(e / 65536) % 16;
  return cat === 8 ? (k1 === 14 ? 0 : 1) : cat === 7 ? 2 : cat === 6 ? 3 : cat === 5 ? 4 : cat === 4 ? 5 : cat === 3 ? 6 : cat === 2 ? 7 : cat === 1 && k1 >= 11 ? 8 : 9;
}
const CRODD = { 4: [2, 1], 10: [2, 1], 5: [3, 2], 9: [3, 2], 6: [6, 5], 8: [6, 5] }, CRSPOT = ['P', 'D', 'F', 'O'], CRNAME = { P: 'Pass', D: "Don't Pass", F: 'Field', O: 'Odds' };
function crResolve(pt, B, a, b) {                        /* one roll: back = cash returned (winnings, and stakes that come down), the new point and bets */
  const s = a + b, N = { P: B.P | 0, D: B.D | 0, F: B.F | 0, O: B.O | 0 }; let back = 0, txt = '';
  if (N.F) { if (s === 2) back += N.F * 2; else if (s === 12) back += N.F * 3; else if (s === 3 || s === 4 || s === 9 || s === 10 || s === 11) back += N.F; else N.F = 0; }
  if (!pt) {
    if (s === 7 || s === 11) { back += N.P; N.D = 0; txt = s === 7 ? 'Seven · front line winner' : 'Yo-leven · winner'; }
    else if (s === 2 || s === 3 || s === 12) { N.P = 0; if (s === 12) txt = 'Twelve · craps · Don\'t Pass pushes'; else { back += N.D; txt = (s === 2 ? 'Aces' : 'Three') + ' · craps'; } }
    else { pt = s; txt = 'The point is ' + s; }
  } else if (s === pt) { const q = CRODD[pt]; back += N.P + N.O + Math.floor(N.O * q[0] / q[1]); N.O = 0; N.D = 0; pt = 0; txt = s + ' · the point is made · winner'; }
  else if (s === 7) { back += N.D; N.P = 0; N.O = 0; pt = 0; txt = 'Seven out'; }
  else txt = 'Rolled ' + s + ' · point ' + pt;
  return { back, pt, B: N, txt, s };
}
const CGM = (() => { const X = MALLI.x, Z = MALLI.z, L = [], n = { sl: 0, vp: 0, cr: 0 };
  const at = (m, d) => { const sx = m.x - Math.sin(m.yaw) * d, sz = m.z - Math.cos(m.yaw) * d; m.seat = [sx, sz, Math.atan2(-(m.x - sx), -(m.z - sz))]; n[m.g]++; m.id = m.g + n[m.g]; L.push(m); };
  CASSLOTS.forEach((s, i) => { if (s.x < X - 50 && s.z > Z - 106 && s.z < Z - 97.5) at({ g: 'sl', x: s.x, z: s.z, yaw: s.yaw, si: i, name: 'Slots ' + (n.sl + 1) }, 0.94); });
  for (const z of [Z - 110.1, Z - 108.6, Z - 107.1, Z - 105.6]) at({ g: 'vp', x: X + 51.45, z, yaw: Math.PI / 2, name: 'Video Poker ' + (n.vp + 1) }, 0.94);
  for (let i = 0; i < 5; i++) at({ g: 'cr', x: X - 24 + (i - 2) * 0.9, z: Z - 129, yaw: Math.PI, name: 'Craps' }, 1.95);
  return L; })();
const CGCR = { x: MALLI.x - 24, z: MALLI.z - 129 }, CGBETS = { sl: [5, 10, 25, 50, 100], vp: [5, 10, 25, 50, 100], cr: CASBETS }, CGLIM = { sl: '$5–$100 a spin', vp: 'Jacks or Better · $5–$100', cr: '$10–$500 a spot' };
const CG = { m: null, an: null, bet: { sl: 10, vp: 25, cr: 10 }, f: 0, hold: 0, note: '', noteT: 0, uiT: 0, built: false, grp: null, dice: null, last: null, err: '', log: [],
  rng: () => Math.random(), roll: () => [1 + Math.floor(CG.rng() * 6), 1 + Math.floor(CG.rng() * 6)] };
/* colliders now, so the mall's walking grid (built later, on first use) knows them: the poker bank stands against the east wall; the craps rail stays under 1.2 m */
BOXES.push([MALLI.x + 51.0, MALLI.x + 51.95, MALLI.z - 110.55, MALLI.z - 105.15, MALLI.y + 2.3], [CGCR.x - 2.55, CGCR.x + 2.55, CGCR.z - 1.35, CGCR.z + 1.35, MALLI.y + 0.95]);
const cgId = () => (Date.now() % 2176782336).toString(36) + Math.floor(Math.random() * 1679616).toString(36);
const cgCapped = o => o.day === casDay() && (o.won || 0) >= CASCAP;
const cgSum = B => (B.P | 0) + (B.D | 0) + (B.F | 0) + (B.O | 0);
function cgOk(q) {                                       /* the open game as read back from storage */
  if (!q || typeof q !== 'object' || typeof q.id !== 'string' || !q.id || q.id.length > 24) return false;
  if (q.g === 'sl') return Number.isInteger(q.b) && q.b > 0 && q.b <= 100 && Array.isArray(q.r) && q.r.length === 3 && q.r.every(i => Number.isInteger(i) && i >= 0 && i < SLSTRIP.length);
  if (q.g === 'vp') return Number.isInteger(q.b) && q.b > 0 && q.b <= 100 && Number.isInteger(q.seed) && q.seed > 0;
  if (q.g === 'cr') return [0, 4, 5, 6, 8, 9, 10].includes(q.pt) && !!q.B && typeof q.B === 'object' && CRSPOT.every(k => Number.isInteger(q.B[k]) && q.B[k] >= 0 && q.B[k] <= 1000) && Number.isInteger(q.n) && q.n >= 0
    && (q.q === null || q.q === undefined || (Array.isArray(q.q) && q.q.length === 2 && q.q.every(v => Number.isInteger(v) && v >= 1 && v <= 6)));
  return false;
}
function cgRec() { const o = casLoad(); if (o.cg && !cgOk(o.cg)) { CG.log.push(['bad', JSON.stringify(o.cg).slice(0, 80)]); o.cg = null; casSave(o); } o.cgPaid = Array.isArray(o.cgPaid) ? o.cgPaid.filter(k => typeof k === 'string').slice(-40) : []; return o; }
function cgPayOnce(o, key, back) { if (o.cgPaid.includes(key)) { casSave(o); return false; } o.cgPaid.push(key); o.cgPaid = o.cgPaid.slice(-40); casCash(o, back); return true; }   /* the record (with the key) is saved before the cash moves */
const cgMine = g => CAS.on && CAS.want && CAS.want.cg && CAS.want.cg.g === g ? CAS.want.cg : null;
function cgNote(t) { CG.note = t; CG.noteT = performance.now() + 3500; cgDraw(true); }
function cgTake(o, b) { if (cgCapped(o)) { cgNote('Daily limit reached: bets close until tomorrow'); return false; } if (MONEY.v < b) { cgNote('Not enough cash for $' + b); return false; } return true; }
/* ── slots ── */
function slSpin() {
  const m = cgMine('sl'); if (!m || CG.an) return false; const o = cgRec(); if (o.cg) return false; const b = CG.bet.sl; if (!cgTake(o, b)) return false;
  const r = [0, 1, 2].map(() => Math.floor(CG.rng() * SLSTRIP.length)); o.cg = { g: 'sl', id: cgId(), m: m.id, b, r }; casCash(o, -b);   /* the stops are saved with the bet, before the reels turn */
  CG.an = { k: 'sl', t: 0, r }; CG.last = null; CG.log.push(['spin', o.cg.id, r.join(',')]); personSound(P.x, P.z, 0.05, 900); cgDraw(true); return true;
}
function slLand() {
  const o = cgRec(), q = o.cg; if (!q || q.g !== 'sl') return null; o.cg = null; const s = slSyms(q.r), mul = slPay(s), back = q.b * mul;
  if (!cgPayOnce(o, q.id, back)) return null; CG.last = { g: 'sl', r: q.r, mul, back, b: q.b }; CG.log.push(['pay', q.id, back]);
  return mul >= 10 ? SLN[s[0]] + ' ' + SLN[s[0]] + ' ' + SLN[s[0]] + ' · you win $' + back : back > q.b ? 'You win $' + back : back === q.b ? 'Cherry · $' + back + ' back' : 'No win';
}
/* ── video poker ── */
function vpDeal() {
  const m = cgMine('vp'); if (!m || CG.an) return false; const o = cgRec(); if (o.cg) return false; const b = CG.bet.vp; if (!cgTake(o, b)) return false;
  const seed = 1 + Math.floor(CG.rng() * 2147483646); o.cg = { g: 'vp', id: cgId(), m: m.id, b, seed }; casCash(o, -b);
  CG.hold = 0; CG.f = 0; CG.last = null; CG.an = { k: 'vd', t: 0 }; CG.log.push(['deal', o.cg.id]); personSound(P.x, P.z, 0.05, 2600); cgDraw(true); return true;
}
function vpHoldT(i) { const o = casLoad(); if (!cgMine('vp') || !o.cg || o.cg.g !== 'vp' || CG.an || i < 0 || i > 4) return; CG.hold ^= 1 << i; CG.f = i; cgDraw(true); }
function vpDraw(hold) {                                  /* hold: the bit mask of cards kept (31 = the hand stands as dealt) */
  const o = cgRec(), q = o.cg; if (!q || q.g !== 'vp') return null; const h = vpHand(q.seed, hold & 31), r = vpRank(h.fin), back = q.b * VPPAY[r]; o.cg = null;
  if (!cgPayOnce(o, q.id, back)) return null; CG.last = { g: 'vp', deal: h.deal, fin: h.fin, hold: hold & 31, r, back, b: q.b }; CG.log.push(['pay', q.id, r, back]);
  return VPN[r] + (back ? ' · you win $' + back : '');
}
function vpGo() { const o = casLoad(); if (!cgMine('vp') || CG.an) return; if (o.cg && o.cg.g === 'vp') { const t = vpDraw(CG.hold); CG.an = { k: 'vr', t: 0 }; if (t) cgNote(t); } else vpDeal(); }
/* ── craps ── */
function crPlace(k) {
  const m = cgMine('cr'); if (!m || !CRSPOT.includes(k)) return false; if (CG.an) { cgNote('Wait for the dice'); return false; }
  const o = cgRec(); let q = o.cg && o.cg.g === 'cr' ? o.cg : null; if (o.cg && !q) return false; const pt = q ? q.pt : 0, B = q ? q.B : { P: 0, D: 0, F: 0, O: 0 }, b = CG.bet.cr;
  if ((k === 'P' || k === 'D') && pt) { cgNote(CRNAME[k] + ' goes down on the come-out'); return false; }
  if (k === 'O' && (!pt || !B.P)) { cgNote('Odds need a Pass bet and a point'); return false; }
  if (k === 'O' ? B.O + b > 2 * B.P : B[k] + b > 500) { cgNote(k === 'O' ? 'Odds: up to 2× your Pass bet' : 'Table limit: $500 a spot'); return false; }
  if (!cgTake(o, b)) return false;
  if (!q) q = o.cg = { g: 'cr', id: cgId(), m: m.id, pt: 0, B: { P: 0, D: 0, F: 0, O: 0 }, n: 0, q: null }; q.B[k] += b; casCash(o, -b);
  personSound(P.x, P.z, 0.06, 2600); cgDraw(true); return true;
}
function crClear() {                                     /* take down what may come down: everything on the come-out, all but Pass on a point */
  const o = cgRec(), q = o.cg; if (!cgMine('cr') || !q || q.g !== 'cr' || CG.an) return 0; let back = 0;
  for (const k of q.pt ? ['D', 'F', 'O'] : ['P', 'D', 'F', 'O']) { back += q.B[k]; q.B[k] = 0; } if (!back) return 0;
  if (!q.pt && !cgSum(q.B)) o.cg = null; casCash(o, back); cgNote('$' + back + ' back'); return back;
}
function crRoll() {
  const o = cgRec(), q = o.cg; if (!cgMine('cr') || CG.an) return false; if (!q || q.g !== 'cr' || !cgSum(q.B)) { cgNote('Place a bet first'); return false; }
  const d = CG.roll(); q.q = d; casSave(o); CG.an = { k: 'cr', t: 0, d }; CG.log.push(['roll', q.id, q.n, d.join('')]); personSound(P.x, P.z, 0.06, 500); cgDraw(true); return true;   /* the dice are saved before they land */
}
function crLand() {
  const o = cgRec(), q = o.cg; if (!q || q.g !== 'cr' || !q.q) return null; const d = q.q, key = q.id + ':' + q.n, R = crResolve(q.pt, q.B, d[0], d[1]), was = cgSum(q.B);
  q.q = null; q.n++; q.pt = R.pt; q.B = R.B; if (!q.pt && !cgSum(q.B)) o.cg = null;
  if (!cgPayOnce(o, key, R.back)) return null; const net = R.back + cgSum(R.B) - was; CG.last = { g: 'cr', d, txt: R.txt, back: R.back, net, pt: R.pt }; CG.log.push(['land', key, R.back]);
  CG.dice = { d, t: 0 }; return R;
}
function crFinish() {                                    /* leaving with chips down: a roll in the air lands, the field comes back, a point is rolled out */
  let back = 0, rolls = 0;
  for (let g = 0; g < 400; g++) { const o = cgRec(), q = o.cg; if (!q || q.g !== 'cr') break;
    if (q.q) { const R = crLand(); if (R) back += R.back; rolls++; continue; }
    if (q.B.F) { const f = q.B.F; q.B.F = 0; back += f; casCash(o, f); continue; }
    if (q.pt && (q.B.P || q.B.D || q.B.O)) { q.q = CG.roll(); casSave(o); continue; }
    const left = cgSum(q.B); o.cg = null; back += left; casCash(o, left); }   /* no point: nothing was decided, the chips come back */
  return back;
}
function cgSettle() {                                    /* close whatever game is open, as it stands; returns a line for a toast */
  const o = cgRec(), q = o.cg; if (!q) return ''; CG.an = null;
  if (q.g === 'sl') return slLand() || '';
  if (q.g === 'vp') { const t = vpDraw(31); return t ? 'Your poker hand stands: ' + t : ''; }
  const b = crFinish(); return 'Your craps chips came down: $' + b + ' back';
}
/* ── the seat ── */
function cgSit(m) {
  if (CAS.on || !CAR.foot || RIDE || HP.dead > 0) return false; const o = cgRec(); if (o.cg && o.cg.m !== m.id) { const t = cgSettle(); if (t) toast(t); }
  CG.m = m; CG.an = null; CG.f = 0; CG.hold = 0; CG.note = ''; CG.last = null; CG.dice = null;
  CAS.want = { cg: m, g: m.g, name: m.name }; CAS.seat = 0; CAS.wantT = NET.now(); CAS.on = true; CAS.pend = {};
  const el = $('cas'); el.className = 'g-' + m.g; el.setAttribute('aria-label', m.name); document.documentElement.classList.add('casOn');
  for (const k in keys) keys[k] = false; try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ }
  const p = m.seat; P.x = p[0]; P.z = p[1]; P.heading = p[2]; AIM.yaw = p[2]; AIM.pitch = -0.3; POSE.v = 1; cgUI(m.g); el.hidden = false; cgDraw(true);
  toast(m.g === 'sl' ? 'Slots · ' + CGLIM.sl : m.g === 'vp' ? 'Video Poker · 9/6 Jacks or Better · $5–$100' : 'Craps · ' + CGLIM.cr + ' · bet the Pass line, then roll'); return true;
}
function cgBet(k) { const g = CG.m && CG.m.g; if (!g) return; const L = CGBETS[g], i = clamp(L.indexOf(CG.bet[g]) + k, 0, L.length - 1); CG.bet[g] = L[i < 0 ? 0 : i]; cgDraw(true); }
function cgGo() { const g = CG.m && CG.m.g; if (g === 'sl') slSpin(); else if (g === 'vp') vpGo(); else if (g === 'cr') crRoll(); }
function cgFocus(k) { const g = CG.m && CG.m.g; if (g === 'cr') CG.f = (CG.f + k + 4) % 4; else if (g === 'vp') CG.f = (CG.f + k + 5) % 5; cgDraw(true); }
const cgInHand = () => { const o = casLoad(); return !!(o.cg && o.cg.g === 'vp'); };
function cgKey(e) {                                       /* keys at a machine or the craps rail (map and menu are handled before this) */
  if (e.repeat) return; const c = e.code, g = CG.m && CG.m.g;
  if (c === 'Escape' || c === 'Backspace' || c === 'KeyF') { casLeave(); return; }
  const L = c === 'ArrowLeft' || c === 'KeyA' || c === 'Minus', R = c === 'ArrowRight' || c === 'KeyD' || c === 'Equal', go = c === 'Enter' || c === 'NumpadEnter' || c === 'Space';
  if (g === 'sl') { if (go || c === 'KeyS') slSpin(); else if (L) cgBet(-1); else if (R) cgBet(1); return; }
  if (g === 'vp') { const m = /^(?:Digit|Numpad)([1-5])$/.exec(c); if (m) vpHoldT(+m[1] - 1); else if (go || c === 'KeyS') vpGo(); else if (c === 'ArrowUp' || c === 'KeyW' || c === 'KeyH' || c === 'ArrowDown') vpHoldT(CG.f);
    else if (L) { if (cgInHand()) cgFocus(-1); else cgBet(-1); } else if (R) { if (cgInHand()) cgFocus(1); else cgBet(1); } return; }
  if (g === 'cr') { if (c === 'ArrowUp' || c === 'KeyW') cgFocus(-1); else if (c === 'ArrowDown' || c === 'KeyS') cgFocus(1); else if (go) crPlace(CRSPOT[CG.f]); else if (c === 'KeyR') crRoll(); else if (c === 'KeyC' || c === 'Delete') crClear(); else if (L) cgBet(-1); else if (R) cgBet(1); }
}
function cgPad(ed) {                                      /* A main · B leave · D-pad ◀ ▶ bet (cards in a poker hand) · craps: ▲▼ spot, A place, Y roll, X clear */
  const g = CG.m && CG.m.g; if (ed(1)) { casLeave(); return; }
  if (g === 'sl') { if (ed(0)) slSpin(); if (ed(14)) cgBet(-1); if (ed(15)) cgBet(1); return; }
  if (g === 'vp') { if (ed(0) || ed(3)) vpGo(); if (ed(2) || ed(12) || ed(13)) vpHoldT(CG.f); if (ed(14)) { if (cgInHand()) cgFocus(-1); else cgBet(-1); } if (ed(15)) { if (cgInHand()) cgFocus(1); else cgBet(1); } return; }
  if (g === 'cr') { if (ed(12)) cgFocus(-1); if (ed(13)) cgFocus(1); if (ed(14)) cgBet(-1); if (ed(15)) cgBet(1); if (ed(0)) crPlace(CRSPOT[CG.f]); if (ed(3)) crRoll(); if (ed(2)) crClear(); }
}
/* ── the panel: #cas with class g-sl / g-vp / g-cr; our part is #cgA (built once), the bet row and Leave are the table panel's own ── */
const CGPIP = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
{ const st = document.createElement('style'); st.textContent = '#cgA{display:none;background:rgba(10,8,18,.95);padding:6px 10px}#cas.g-sl #cgA,#cas.g-vp #cgA,#cas.g-cr #cgA{display:block}'
    + '#cas.g-sl .cmD,#cas.g-vp .cmD,#cas.g-cr .cmD,#cas.g-sl #cmSeats,#cas.g-vp #cmSeats,#cas.g-cr #cmSeats,#cas.g-sl .cmG,#cas.g-vp .cmG,#cas.g-cr .cmG,#cas.g-sl .cmNum,#cas.g-vp .cmNum,#cas.g-cr .cmNum,'
    + '#cas.g-sl #cmH,#cas.g-vp #cmH,#cas.g-cr #cmH,#cas.g-sl #cmSt,#cas.g-vp #cmSt,#cas.g-cr #cmSt,#cas.g-sl #cmDb,#cas.g-vp #cmDb,#cas.g-cr #cmDb,#cas.g-sl #cmClr,#cas.g-vp #cmClr,#cas.g-cr #cmClr{display:none!important}'
    + '#cgV{display:flex;gap:6px;justify-content:center;align-items:center}#cgV .r{flex:1;max-width:104px;height:66px;display:flex;align-items:center;justify-content:center;background:linear-gradient(#fffaf0,#efe2c4 50%,#fffaf0);border-radius:6px;border:3px solid #c9a23a;font:800 25px/1 var(--display);letter-spacing:.02em;overflow:hidden}'
    + '#cgV.win .r{border-color:#ffd76a;box-shadow:0 0 14px rgba(255,215,106,.8)}#cas #cgV .c{flex:1;min-width:0;max-width:74px;height:88px;padding:0;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#fffdf6;color:#14141a;border:2px solid #888;border-radius:6px;font:800 25px/1 var(--display);text-transform:none}'
    + '#cas #cgV .c.red{color:#c8102e}#cas #cgV .c.bk{background:repeating-linear-gradient(45deg,#7a1020 0 6px,#5a0c18 6px 12px);color:transparent}#cas #cgV .c small{font:700 11px/1.2 var(--display);letter-spacing:.08em;color:#2f7d4a;min-height:1.2em}#cas #cgV .c.h{border-color:#2f9d5a;box-shadow:0 0 0 2px #2f9d5a inset}#cas #cgV .c.f{outline:2px solid #ffd76a;outline-offset:1px}#cas #cgV .c:disabled{opacity:1;cursor:default}'
    + '#cgV .d{width:54px;height:54px;background:#f6f3ec;border-radius:9px;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);padding:7px;box-sizing:border-box;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18)}#cgV .d i{width:9px;height:9px;border-radius:50%;margin:auto;background:transparent}#cgV .d i.on{background:#b3122a}'
    + '#cgV .pk{min-width:84px;text-align:center;font:800 15px/1.15 var(--display);letter-spacing:.08em;color:#111;background:#f6f3ec;border-radius:50px;padding:6px 8px}#cgV .pk.off{background:#1a1a1a;color:#ddd}'
    + '#cgM{min-height:1.3em;margin-top:5px;text-align:center;font:700 17px/1.3 var(--display);letter-spacing:.04em;color:#ffd76a}#cgM.dn{color:#ff9a8a}'
    + '#cgS{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:6px}#cas #cgS button{min-width:0;min-height:46px;padding:3px 2px;font-size:14px;line-height:1.1;background:#1f5a36}#cas #cgS button small{display:block;color:#ffd76a;font-size:13px;min-height:1.1em}#cas #cgS button[data-k=D]{background:#2a2a30}#cas #cgS button[data-k=F]{background:#6a5a12}#cas #cgS button[data-k=O]{background:#1d3f6b}'
    + '#cgP{margin-top:5px;font:600 11px/1.35 var(--display);letter-spacing:.05em;color:#b9b3a6;text-align:center}#cgP b{color:#ffd76a;font-weight:700}#cgP .w{color:#7ee04b}'
    + '.cgB{display:flex;gap:8px;justify-content:center;margin-top:6px}#cas .cgB button{min-height:46px;min-width:120px;font-size:18px}#cas #cgGo{background:#2f7d4a}#cas #cgC{background:#5a4a1e}#cas #cgC[hidden]{display:none}'
    + '#cas.g-sl .cmBet button,#cas.g-vp .cmBet button,#cas.g-cr .cmBet button{min-height:44px;min-width:52px}'
    + '@media (max-height:440px){#cgA{padding:3px 8px}#cgV .r{height:44px;font-size:19px}#cas #cgV .c{height:56px;font-size:21px}#cgV .d{width:42px;height:42px;padding:5px}#cgV .d i{width:7px;height:7px}#cgM{margin-top:2px;font-size:15px}#cgP{display:none}#cgS{margin-top:3px}'
    + '#cas #cgS button{min-height:40px;font-size:13px}#cas #cgS button small{font-size:12px}.cgB{margin-top:3px}#cas .cgB button{min-height:40px;min-width:96px;font-size:16px}#cas.g-sl .cmBet button,#cas.g-vp .cmBet button,#cas.g-cr .cmBet button,#cas.g-sl #cmX,#cas.g-vp #cmX,#cas.g-cr #cmX{min-height:40px}'
    + 'html #cas.g-sl .cmBet,html #cas.g-vp .cmBet,html #cas.g-cr .cmBet,html #cas.g-sl .cmA,html #cas.g-vp .cmA,html #cas.g-cr .cmA{display:inline-flex;width:auto;vertical-align:top}}';
  document.body.appendChild(st);   /* after the game's own sheets, so equal selectors resolve our way */
  const a = document.createElement('div'); a.id = 'cgA'; a.innerHTML = '<div id="cgV"></div><div id="cgM" aria-live="polite"></div><div id="cgS"></div><div id="cgP"></div><div class="cgB"><button id="cgGo" type="button">Spin</button><button id="cgC" type="button" hidden>Clear</button></div>';
  $('cmSeats').after(a);
  a.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !CG.m) return; e.stopPropagation();
    if (b.id === 'cgGo') cgGo(); else if (b.id === 'cgC') crClear(); else if (b.dataset.h !== undefined) vpHoldT(+b.dataset.h); else if (b.dataset.k) { CG.f = CRSPOT.indexOf(b.dataset.k); crPlace(b.dataset.k); } b.blur(); });
  for (const [id, k] of [['cmM', -1], ['cmP', 1]]) $(id).addEventListener('click', () => { if (CAS.want && CAS.want.cg) cgBet(k); }); }
function cgUI(g) {                                       /* the game's own controls, rebuilt when you sit down */
  const V = $('cgV'), S = $('cgS'); V.textContent = ''; S.textContent = ''; V.className = '';
  if (g === 'sl') for (let i = 0; i < 3; i++) { const d = document.createElement('div'); d.className = 'r'; V.appendChild(d); }
  if (g === 'vp') for (let i = 0; i < 5; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'c'; b.dataset.h = i; b.append(document.createElement('span'), document.createElement('small')); V.appendChild(b); }
  if (g === 'cr') { for (let i = 0; i < 2; i++) { const d = document.createElement('div'); d.className = 'd'; for (let k = 0; k < 9; k++) d.appendChild(document.createElement('i')); V.appendChild(d); }
    const pk = document.createElement('div'); pk.className = 'pk'; V.appendChild(pk);
    for (const k of CRSPOT) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.append(CRNAME[k], document.createElement('small')); S.appendChild(b); } }
  S.hidden = g !== 'cr'; $('cgC').hidden = g !== 'cr';
  $('cgP').innerHTML = g === 'sl' ? '<b>7 7 7</b> ×200 · <b>BAR</b>×3 ×50 · <b>BELL</b>×3 ×25 · <b>PLUM</b>×3 ×15 · <b>LEMON</b>×3 ×10 · <b>CHERRY</b>×3 ×10<br>two cherries ×4 · one cherry ×1 · any 7/BAR mix ×5 · return 95.2%'
    : g === 'vp' ? VPN.slice(0, 9).map((n, i) => '<span data-r="' + i + '">' + n + ' <b>' + VPPAY[i] + '</b></span>').join(' · ') + ' · × bet'
    : 'Pass and Don\'t Pass go down on the come-out · Field: 2 pays 2:1, 12 pays 3:1 · Odds pay true odds, up to 2× Pass · Don\'t Pass pushes on 12';
}
function cgDraw(force) {
  if (!CAS.on || !CAS.want || !CAS.want.cg) return; const now = performance.now(); if (!force && !CG.an && now - CG.uiT < 120) return; CG.uiT = now;
  const m = CAS.want.cg, g = m.g, o = casLoad(), q = o.cg && o.cg.m === m.id ? o.cg : null, A = CG.an, L = CG.last, note = CG.note && now < CG.noteT ? CG.note : '';
  $('cmN').textContent = m.name; $('cmCash').textContent = '$' + MONEY.v.toLocaleString('en-US'); $('cmBetV').textContent = '$' + CG.bet[g];
  const V = $('cgV'), M = $('cgM'), go = $('cgGo'); let ph = '', tr = '', msg = '', dn = false;
  if (g === 'sl') { tr = 'One line · 95.2%'; const r = A && A.k === 'sl' ? A.r : L && L.g === 'sl' ? L.r : [0, 7, 14];
    [...V.children].forEach((d, i) => { const spin = A && A.k === 'sl' && A.t < 0.8 + 0.45 * i, k = spin ? SLSTRIP[(r[i] + Math.floor(A.t * 16) + i * 7) % SLSTRIP.length] : SLSTRIP[r[i]], t = SLN[k] || '·';
      if (d.textContent !== t) d.textContent = t; d.style.color = SLCOL[k]; d.style.opacity = spin ? 0.65 : 1; });
    V.className = !A && L && L.back > L.b ? 'win' : ''; ph = A ? 'Spinning…' : 'Press Spin'; if (!A && L) { msg = L.mul >= 10 ? 'JACKPOT LINE · +$' + (L.back - L.b) : L.back > L.b ? 'Win $' + L.back : L.back ? '$' + L.back + ' back' : 'No win'; dn = !L.back; }
    go.textContent = 'Spin'; go.disabled = !!A; }
  else if (g === 'vp') { tr = '9/6 Jacks or Better'; const inH = !!(q && q.g === 'vp'), H = inH ? vpHand(q.seed, 0) : null, cs = inH ? H.deal : L && L.g === 'vp' ? L.fin : null;
    [...V.children].forEach((b, i) => { const hidden = !cs || (A && A.k === 'vd' && A.t < 0.09 * (i + 1)) || (A && A.k === 'vr' && L && !((L.hold >> i) & 1) && A.t < 0.09 * (i + 1)), c = cs ? cs[i] : 0, t = hidden ? '' : cardTxt(c);
      if (b.firstChild.textContent !== t) b.firstChild.textContent = t; b.className = 'c' + (hidden ? ' bk' : '') + (!hidden && [1, 2].includes(Math.floor(c / 13) % 4) ? ' red' : '') + (inH && (CG.hold >> i) & 1 ? ' h' : '') + (inH && CG.f === i && !touchMode ? ' f' : '');
      b.lastChild.textContent = inH && (CG.hold >> i) & 1 ? 'HELD' : ''; b.disabled = !inH || !!A; });
    ph = inH ? 'Hold cards, then Draw' : 'Deal a hand'; if (!inH && L && L.g === 'vp' && !A) { msg = VPN[L.r] + (L.back ? ' · win $' + L.back : ''); dn = !L.back; }
    for (const s of $('cgP').querySelectorAll('span')) s.className = !inH && L && L.g === 'vp' && L.back && +s.dataset.r === L.r ? 'w' : '';
    go.textContent = inH ? 'Draw' : 'Deal'; go.disabled = !!A; }
  else { const B = q && q.g === 'cr' ? q.B : { P: 0, D: 0, F: 0, O: 0 }, pt = q ? q.pt : 0, d = A && A.k === 'cr' ? (A.t < 0.85 ? [1 + Math.floor(A.t * 23) % 6, 1 + Math.floor(A.t * 17 + 3) % 6] : A.d) : CG.dice ? CG.dice.d : L && L.g === 'cr' ? L.d : [5, 2];
    [V.children[0], V.children[1]].forEach((el, i) => { const on = CGPIP[d[i]] || []; [...el.children].forEach((p, k) => { p.className = on.includes(k) ? 'on' : ''; }); });
    const pk = V.children[2], pt2 = A ? (q ? q.pt : 0) : pt; pk.textContent = pt2 ? 'ON · ' + pt2 : 'OFF'; pk.className = 'pk' + (pt2 ? '' : ' off');
    [...$('cgS').children].forEach((b, i) => { const k = CRSPOT[i]; b.lastChild.textContent = B[k] ? '$' + B[k] : ''; b.classList.toggle('f', CG.f === i && !touchMode); b.disabled = !!A || ((k === 'P' || k === 'D') && !!pt) || (k === 'O' && (!pt || !B.P)); });
    tr = pt ? 'Point ' + pt : 'Come-out roll'; ph = A ? 'Rolling…' : cgSum(B) ? 'Roll the dice' : 'Place your bets';
    if (!A && L && L.g === 'cr') { msg = L.d[0] + L.d[1] + ' · ' + L.txt + (L.net > 0 ? ' · +$' + L.net : L.net < 0 ? ' · −$' + -L.net : ''); dn = L.net < 0; }
    go.textContent = 'Roll'; go.disabled = !!A || !cgSum(B); $('cgC').disabled = !!A || !(pt ? B.D + B.F + B.O : cgSum(B)); }
  $('cmPh').textContent = note || ph; $('cmT').textContent = tr; if (M.textContent !== msg) M.textContent = msg; M.className = dn ? 'dn' : '';
  $('cmM').disabled = $('cmP').disabled = false;
  $('cmK').textContent = touchMode ? (g === 'vp' ? 'Tap cards to hold' : g === 'cr' ? 'Tap a spot to place a chip' : 'Tap Spin')
    : GP.pad ? (g === 'sl' ? 'A spin · ◀ ▶ bet · B leave' : g === 'vp' ? 'A deal/draw · ◀ ▶ card · X hold · B leave' : '▲▼ spot · ◀▶ chip · A place · Y roll · X clear · B leave')
    : g === 'sl' ? 'Space spin · ← → bet · Esc leave' : g === 'vp' ? 'Enter deal/draw · 1–5 hold · ← → card · Esc leave' : '↑↓ spot · ←→ chip · Enter place · R roll · C clear · Esc leave';
}
/* ── the meshes: built the first time you walk in, one merged mesh, one lit mesh, one sign quad set and the dice (≤ 4 draw calls) ── */
function cgBuild() {
  CG.built = true; const y = MALLI.y, b = new GB(), gl = new GB(), CY = y + 10, ink = C('#120a0e'), gold = C('#c9a23a'), chrome = C('#b8bcc4'), dsteel = C('#2a2d33'), red = C('#8a1020'), warm = C('#ffd99a'), bulb = C('#fff1b8');
  const lb = (B, m, lx0, lx1, y0, y1, lf0, lf1, col) => { const fx = -Math.sin(m.yaw), fz = -Math.cos(m.yaw), rx = Math.cos(m.yaw), rz = -Math.sin(m.yaw), mx = (lx0 + lx1) / 2, mf = (lf0 + lf1) / 2; B.obox(m.x + rx * mx + fx * mf, y0, y1, m.z + rz * mx + fz * mf, rx, rz, (lx1 - lx0) / 2, (lf1 - lf0) / 2, col); };
  for (const m of CGM) {
    if (m.g === 'sl') { lb(gl, m, -0.37, 0.37, y + 2.2, y + 2.27, -0.34, 0.14, bulb); for (const [a, c] of [[-0.31, -0.29], [0.29, 0.31]]) lb(gl, m, a, c, y + 1.0, y + 1.62, 0.17, 0.2, C('#ffd76a')); lb(gl, m, -0.31, 0.31, y + 1.6, y + 1.63, 0.17, 0.2, C('#ffd76a')); lb(gl, m, -0.31, 0.31, y + 0.99, y + 1.02, 0.17, 0.2, C('#ffd76a')); }
    else if (m.g === 'vp') { const navy = C('#12204a'), scr = C('#0c2a9a'), top = C('#3fe0ff');
      lb(b, m, -0.38, 0.38, y, y + 0.86, -0.4, 0.4, ink); lb(b, m, -0.38, 0.38, y + 0.86, y + 1.95, -0.4, 0.1, navy); lb(b, m, -0.39, 0.39, y + 1.95, y + 2.0, -0.42, 0.14, chrome); lb(b, m, -0.38, 0.38, y + 0.86, y + 0.94, 0.1, 0.42, dsteel);
      lb(gl, m, -0.3, 0.3, y + 1.06, y + 1.72, 0.1, 0.12, scr); for (let i = 0; i < 5; i++) { const o = -0.22 + i * 0.11; lb(gl, m, o - 0.045, o + 0.045, y + 1.14, y + 1.32, 0.12, 0.13, C('#fffdf6')); lb(gl, m, o - 0.04, o + 0.04, y + 0.94, y + 0.965, 0.28, 0.36, C(i === 4 ? '#7aff8a' : '#ffb43f')); }
      lb(gl, m, -0.26, 0.26, y + 1.42, y + 1.64, 0.12, 0.13, C('#d9b84a')); lb(gl, m, -0.36, 0.36, y + 2.0, y + 2.28, -0.3, 0.1, top);
      lb(b, m, -0.16, 0.16, y + 0.55, y + 0.62, 0.78, 1.1, red); lb(b, m, -0.1, 0.1, y, y + 0.55, 0.85, 1.03, ink); }
    else { const [sx, sz] = m.seat; b.box(sx - 0.2, sx + 0.2, y, y + 0.55, sz - 0.2, sz + 0.2, C('#7a1020')); } }
  { const X = CGCR.x, Z = CGCR.z, rim = C('#5a3a22'), felt = C('#1f6b3a'), felt2 = C('#185a30'), wh = C('#f2efe6'), yel = C('#e8c84a'), dk = C('#0f3a22');   /* the craps table: a railed tub of green felt */
    b.box(X - 2.0, X + 2.0, y, y + 0.7, Z - 0.9, Z + 0.9, C('#3b1d12')); b.box(X - 2.5, X + 2.5, y + 0.7, y + 0.9, Z - 1.3, Z + 1.3, rim); b.box(X - 2.32, X + 2.32, y + 0.9, y + 0.91, Z - 1.12, Z + 1.12, felt);
    for (const [x0, x1, z0, z1] of [[X - 2.5, X + 2.5, Z - 1.3, Z - 1.12], [X - 2.5, X + 2.5, Z + 1.12, Z + 1.3], [X - 2.5, X - 2.32, Z - 1.12, Z + 1.12], [X + 2.32, X + 2.5, Z - 1.12, Z + 1.12]]) { b.box(x0, x1, y + 0.9, y + 1.08, z0, z1, rim); b.box(x0, x1, y + 1.08, y + 1.1, z0, z1, gold); }
    b.box(X - 2.2, X + 2.2, y + 0.911, y + 0.914, Z + 0.86, Z + 0.93, wh); b.box(X - 2.2, X + 2.2, y + 0.911, y + 0.914, Z + 0.66, Z + 0.8, dk); b.box(X - 1.5, X + 1.5, y + 0.911, y + 0.914, Z + 0.08, Z + 0.56, felt2);
    b.box(X - 1.5, X + 1.5, y + 0.914, y + 0.917, Z + 0.08, Z + 0.11, yel); b.box(X - 1.5, X + 1.5, y + 0.914, y + 0.917, Z + 0.53, Z + 0.56, yel);
    for (let i = 0; i < 6; i++) { const px = X - 1.5 + i * 0.6; b.box(px - 0.26, px + 0.26, y + 0.911, y + 0.914, Z - 0.8, Z - 0.3, wh); b.box(px - 0.23, px + 0.23, y + 0.914, y + 0.917, Z - 0.77, Z - 0.33, felt2); }
    gl.box(X - 2.2, X + 2.2, y + 3.05, y + 3.12, Z - 0.6, Z + 0.6, warm); b.box(X - 2.3, X + 2.3, y + 3.12, y + 3.3, Z - 0.7, Z + 0.7, gold); for (const e of [-1.6, 1.6]) b.box(X + e - 0.02, X + e + 0.02, y + 3.3, CY, Z - 0.02, Z + 0.02, gold);
    b.box(X - 1.85, X + 1.85, y + 3.95, y + 4.75, Z - 1.67, Z - 1.63, ink); for (const e of [-1.4, 1.4]) b.box(X + e - 0.02, X + e + 0.02, y + 4.75, CY, Z - 1.66, Z - 1.64, gold); }
  const grp = new T.Group(), mesh = new T.Mesh(b.geo(), propMat); mesh.castShadow = mesh.receiveShadow = false; grp.add(mesh, new T.Mesh(gl.geo(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 384; const g = cv.getContext('2d');   /* three glowing sign tiles in one texture, every sign a quad of one mesh */
    [['CRAPS', '#6af08a'], ['VIDEO POKER', '#5ad8ff'], ['PLAY SLOTS', '#ff7ad0']].forEach(([t, c], i) => { const y0 = i * 128; g.fillStyle = '#0b0610'; g.fillRect(0, y0, 512, 128); g.strokeStyle = c; g.lineWidth = 4; g.shadowColor = c; g.shadowBlur = 14; g.strokeRect(10, y0 + 10, 492, 108);
      g.fillStyle = '#fff8ec'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 66px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; g.shadowBlur = 20; g.fillText(t, 256, y0 + 66, 450); g.shadowBlur = 0; });
    const P2 = [], UV = [], sq = (cx, cy, cz, w, h, ry, k) => { const c = Math.cos(ry), s = Math.sin(ry), v1 = 1 - k / 3, v0 = v1 - 1 / 3, Q = [[-w / 2, -h / 2, 0, v0], [w / 2, -h / 2, 1, v0], [w / 2, h / 2, 1, v1], [-w / 2, h / 2, 0, v1]];
      for (const i of [0, 1, 2, 0, 2, 3]) { const [lx, ly, u, v] = Q[i]; P2.push(cx + lx * c, cy + ly, cz - lx * s); UV.push(u, v); } };
    sq(CGCR.x, y + 4.35, CGCR.z - 1.6, 3.6, 0.9, 0, 0); sq(MALLI.x + 51.8, y + 2.78, MALLI.z - 107.85, 3.2, 0.8, -Math.PI / 2, 1); sq(MALLI.x - 51.5, y + 2.78, MALLI.z - 101.75, 3.6, 0.9, Math.PI / 2, 2);
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(P2, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); const tx = new T.CanvasTexture(cv); tx.anisotropy = 4;
    grp.add(new T.Mesh(sg, new T.MeshBasicMaterial({ map: tx, side: T.DoubleSide }))); }
  CG.diceM = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true })); CG.diceM.visible = false; grp.add(CG.diceM);
  CG.grp = grp; scene.add(grp);
}
function cgDiceMesh() {                                  /* your dice where they landed, and the puck on the point box */
  if (!CG.diceM) return; const m = CAS.want && CAS.want.cg && CAS.want.cg.g === 'cr' ? CAS.want.cg : null, D = CG.dice, q = casLoad().cg, pt = q && q.g === 'cr' ? q.pt : 0;
  const key = m ? m.id + (D ? D.d.join('') + D.k : '') + pt : ''; if (key === CG.diceK) return; CG.diceK = key; CG.diceM.visible = !!m; if (!m) return;
  const b = new GB(), y = MALLI.y + 0.92, wh = C('#f6f3ec'), pip = C('#b3122a');
  if (D) { D.k = D.k || 1; D.d.forEach((v, i) => { const x = m.x + (i ? 0.16 : -0.05) + ((D.d[0] * 7 + D.d[1]) % 5) * 0.04, z = CGCR.z - 0.15 - i * 0.07, s = 0.045; b.box(x - s, x + s, y, y + 2 * s, z - s, z + s, wh);
    for (const k of CGPIP[v]) { const px = x + ((k % 3) - 1) * 0.026, pz = z + (Math.floor(k / 3) - 1) * 0.026; b.box(px - 0.008, px + 0.008, y + 2 * s, y + 2 * s + 0.003, pz - 0.008, pz + 0.008, pip); } }); }
  const bi = [4, 5, 6, 8, 9, 10].indexOf(pt), px = bi >= 0 ? CGCR.x - 1.5 + bi * 0.6 : CGCR.x - 2.05, pz = bi >= 0 ? CGCR.z - 0.55 : CGCR.z - 0.9, col = bi >= 0 ? wh : C('#151515');
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI; b.obox(px, y, y + 0.025, pz, Math.cos(a), Math.sin(a), 0.09, 0.035, col); }
  CG.diceM.geometry.dispose(); CG.diceM.geometry = b.geo();
}
function cgAnim(dt) {
  const A = CG.an; A.t += dt;
  if (A.k === 'sl' && A.t >= 1.95) { CG.an = null; const t = slLand(); if (t && CG.last && CG.last.back > CG.last.b) personSound(P.x, P.z, 0.08, 1800); }
  else if ((A.k === 'vd' || A.k === 'vr') && A.t >= 0.5) CG.an = null;
  else if (A.k === 'cr' && A.t >= 1.1) { CG.an = null; crLand(); }
  if (!CG.an) cgDraw(true);
}
function cgFrame(dt) {
  const M = MALLP.cas, inC = inMall(P.x) && P.z < M.z1 + 2 && P.z > M.z0 - 2 && !inBunk(P.x, P.z), mine = !!(CAS.want && CAS.want.cg);
  if (!inC && !mine) { if (CG.grp) CG.grp.visible = false; return; }
  if (!CG.built) cgBuild(); CG.grp.visible = true;
  if (CG.an) cgAnim(dt); cgDiceMesh();
  if (mine) { cgDraw(false); return; }
  if (CAS.near || CAS.on || mapOpen || !CAR.foot || RIDE || HP.dead > 0 || !started || SHOP.on || HACK.on || SIT.on || WHEEL.rigOn || MC.mo || MC.ctl || MC.vic) return;
  let best = -1, bd = 0.85; CGM.forEach((m, i) => { const d = Math.hypot(P.x - m.seat[0], P.z - m.seat[1]); if (d < bd) { bd = d; best = i; } }); if (best < 0) return;
  const m = CGM[best], bp = $('casP'), k = 'cg' + best + touchMode + GP.pad; CAS.near = { T: CG, i: best }; bp.hidden = false;
  if (bp.dataset.t !== k) { bp.dataset.t = k; bp.textContent = 'Play ' + m.name + ' · ' + CGLIM[m.g]; if (!touchMode) { const kb = document.createElement('kbd'); kb.textContent = GP.pad ? 'D-pad up' : 'F'; bp.appendChild(kb); } }
}
{ const cS = casSeat; casSeat = function (L, i) { return L && L.cg ? L.cg.seat : cS(L, i); }; }   /* stepPlayer keeps you at the machine through this */
{ const cS = casSit; casSit = function (tb, i) { if (tb === CG) { if (CGM[i]) cgSit(CGM[i]); return; } return cS(tb, i); }; }   /* F, D-pad up and #casP */
{ const cL = casLeave; casLeave = function (why) { const L = CAS.want; if (!(L && L.cg)) return cL(why);   /* the open game settles as it stands; you step back from the machine */
  const msg = cgSettle(), on = CAS.on, p = L.cg.seat; CG.m = null; CG.an = null; CG.dice = null; cL(why ? why + (msg ? ' · ' + msg : '') : msg);
  if (on && HP.dead <= 0 && inMall(P.x)) { P.x = p[0] + Math.sin(p[2]) * 0.5; P.z = p[1] + Math.cos(p[2]) * 0.5; } cgDiceMesh(); }; }
{ const cK = casKey; casKey = function (e) { if (CAS.want && CAS.want.cg) return cgKey(e); return cK(e); }; }
{ const cP = casPad; casPad = function (ed) { if (CAS.want && CAS.want.cg && !mapOpen && !$('tools').classList.contains('open')) return cgPad(ed); return cP(ed); }; }
{ const cF = casinoFrame; casinoFrame = function (dt) { cF(dt); try { cgFrame(dt); } catch (e) { CG.err = String(e && e.stack || e); } }; }
if (casLoad().cg) { const t = cgSettle(); if (t) CG.log.push(['boot', t]); }   /* the page closed with a game open: it stands as it was, and pays once */
window.__games = { CG, CGM, CGW, SLN, SLSTRIP, SLPAY3, slSyms, slPay, VPN, VPPAY, vpDeck, vpHand, vpRank, CRODD, crResolve, slSpin, slLand, vpDeal, vpDraw, vpHoldT, vpGo, crPlace, crClear, crRoll, crLand, crFinish, cgSettle, cgSit, cgBet, cgGo, cgFocus, cgOk, cgRec, cgDraw, CGBETS };   /* V120 casino games (tests) */
