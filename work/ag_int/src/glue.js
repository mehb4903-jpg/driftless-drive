/* ── V127 integration glue: the business block (window.__biz) and the food truck (window.__truck) together (agent ag_int) ──
   1. One prompt, one action at a shared spot (lot_mall / mall door, lot_race / race lines, ice_beach / Harbour Run finish). In the truck (stopped
      or serving) the truck owns the spot; on foot the business does, unless it has little to do (owned, under $100 pending, GL.min): then the truck's prompt shows, so F is never a dead
      "Collect · $0" key beside your own truck.
      Both blocks gate F, D-pad up and the prompt tap on their own .act, so making the two .act exclusive fixes all three inputs. The business block
      also counts the truck panel as busy, so O / the Business button cannot open a second panel over it (the reverse was already true).
   2. Imports (dd-biz is STATE and comes back from older saves; dd-bizc is device-local). A device-local key 'dd-bizg' = { v, sold: [sale ids], lv: { id: level the
      clock here runs at } } adds two rules, enforced at boot, every 5 s (bzAdopt) and before every collect, sell, upgrade and add-on:
      - a business sold on this device ('s:' + id + ':' + at in sold, or still in dd-bizc's paid ring) that an older save brings back is dropped again
        (dd-biz is saved with a newer ts, so the sale also wins the next sync): no second refund, and no income from a business that was refunded;
      - a level that changed outside this device's own upgrade (an import or a sync) banks what was earned here at the old level and restarts the level
        clock, as bzUpgrade does, instead of repricing up to 10 h retroactively.
   3. The business block's dd-cash storage listener makes each tab adopt the other tab's cash. The casino (CASREC), the prize wheel (WHREC) and the
      home vault (VK) keep their ledgers in memory, so a second tab that boots while a bet or a spin is open settles it from storage, and the first
      tab later settled its memory copy too. Before the listener the second credit was hidden by the first tab writing its stale cash back; with it
      both credits stuck (t/cash.js: a $500 roulette bet paid back twice). Each settle now re-reads its own key first and skips a hand, spin or
      robbery claim that storage says another tab already settled (and a storage event on the key does the same at once).
   4. Touch scrolling. Both blocks made the touch menu (#tMenu, .tmenu) overflow-y:auto (biz: always, 100vh - 64px; truck: max-height 520px, 100vh - 92px,
      which wins there), but the base's `document.addEventListener('touchmove', ... preventDefault, { passive: false })` (only .cars and .tvin are let
      through) cancels every finger drag, so the menu, and the long Business and Truck panels, never scrolled by touch: Truck and Business were out of
      reach at 568x320. A passive touchmove listener on those three stops the event before it reaches the document (only while they can scroll), so the
      browser scrolls them natively. Nothing else listens for touchmove. */
const GL = { min: 100 };
function glTruckSpot() {                                   /* the truck's prompt would show here (ignoring the business prompt) */
  try { return ftOwned() && !ftBusy() && !!(ftWhere() || (FT.srv.on && ftModel())); } catch (e) { return false; }
}
function glBizWants() {                                    /* a business here with something to do: for sale, or income waiting (display cache, 1 s) */
  try { const S = bzView().S; for (const id of BZ.order) { if (!bzHere(id)) continue; if (!S.o[id] || bzPendV(id) >= GL.min) return true; } } catch (e) { /* optional */ }
  return false;
}
{ const _bb = bzBusy; bzBusy = function () { return _bb() || FT.pan; }; }
{ const _by = bzYield; bzYield = function () { if (_by()) return true; if (FT.pan) return true; if (!glTruckSpot()) return false; return CAR.id === 'ftruck' || !glBizWants(); }; }
{ const _fy = ftYield; ftYield = function () { return _fy() || !!BZ.act; }; }   /* bzPrompt runs before ftPrompt in the same frame (morphFrame order), so BZ.act is current */
Object.assign(window.__biz, { bzBusy, bzYield }); Object.assign(window.__truck, { ftYield });
window.__int = { GL, glTruckSpot, glBizWants };
/* ── 2. imports ── */
const GLK = 'dd-bizg', GLSOLD = 400;
function glRd() { let o = null; try { o = JSON.parse(localStorage.getItem(GLK) || 'null'); } catch (e) { o = null; } if (!o && GL.mem) o = JSON.parse(GL.mem);
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; const lv = {};
  if (o.lv && typeof o.lv === 'object') for (const k of Object.keys(o.lv).slice(0, 64)) if (/^[a-z][a-z0-9_-]{1,23}$/.test(k) && Number.isInteger(o.lv[k])) lv[k] = clamp(o.lv[k], 0, BZLV.length - 1);
  return { v: 1, sold: Array.isArray(o.sold) ? o.sold.filter(x => typeof x === 'string' && x.length <= 64).slice(-GLSOLD) : [], lv }; }
function glWr(o) { o.sold = o.sold.slice(-GLSOLD); const s = JSON.stringify(o); GL.mem = s; try { localStorage.setItem(GLK, s); } catch (e) { /* memory keeps it */ } }
function glFix() {                                         /* fresh reads; returns true when it changed a save */
  const S = bzState(), L = bzLocal(), G = glRd(), now = bzNow(); let dS = false, dL = false, dG = false;
  for (const s of L.paid) if (s.indexOf('s:') === 0 && !G.sold.includes(s)) { G.sold.push(s); dG = true; }   /* sales made before the glue */
  for (const id of Object.keys(S.o)) { const o = S.o[id], sid = 's:' + id + ':' + o.at;
    if (G.sold.includes(sid)) { delete S.o[id]; dS = true; if (L.b[id]) { delete L.b[id]; dL = true; } if (id in G.lv) { delete G.lv[id]; dG = true; } GL.drop = (GL.drop || 0) + 1; continue; }
    const def = BZ.defs.get(id), rec = L.b[id]; if (!def) continue;
    if (!rec) { if (G.lv[id] !== o.lv) { G.lv[id] = o.lv; dG = true; } continue; }   /* bzAdopt starts the clock: it runs at this level */
    if (!(id in G.lv)) { G.lv[id] = o.lv; dG = true; continue; }
    if (G.lv[id] !== o.lv) { const old = G.lv[id];   /* bank at the level the clock ran at, then the new level runs from now */
      rec.bank = clamp(Math.floor(rec.bank + Math.max(0, bzSeg(def, old, Math.max(rec.lc, rec.seg), Math.min(now, rec.lc + BZCAP)))), 0, 1e7); rec.seg = Math.max(now, rec.lc);
      L.b[id] = rec; dL = true; G.lv[id] = o.lv; dG = true; GL.relv = (GL.relv || 0) + 1; } }
  for (const id of Object.keys(G.lv)) if (!S.o[id]) { delete G.lv[id]; dG = true; }
  if (dL) bzSaveL(L); if (dS) bzSaveS(S); if (dG) glWr(G); return dS || dL;
}
const glSafe = () => { try { glFix(); } catch (e) { if ((GL.errs = (GL.errs || 0) + 1) < 4) console.error('int', e); } };
{ const _ba = bzAdopt; bzAdopt = function () { glSafe(); const r = _ba(); glSafe(); return r; }; }
{ const _bc = bzCollect; bzCollect = function (id, quiet) { glSafe(); return _bc(id, quiet); }; }
{ const _bu = bzUpgrade; bzUpgrade = function (id) { glSafe(); const r = _bu(id); if (r > 0) glSafe(); return r; }; }
{ const _bd = bzAddon; bzAddon = function (id) { glSafe(); return _bd(id); }; }
{ const _bb2 = bzBuy; bzBuy = function (id) { const r = _bb2(id); if (r > 0) glSafe(); return r; }; }
{ const _bs = bzSell; bzSell = function (id) { glSafe(); const S = bzState(), o = S.o[id]; if (!o) { toast('That one is no longer yours'); BZ.sig = ''; return 0; }
  const sid = 's:' + id + ':' + o.at, r = _bs(id); if (r > 0) { const G = glRd(); if (!G.sold.includes(sid)) G.sold.push(sid); delete G.lv[id]; glWr(G); } return r; }; }
addEventListener('storage', e => { if (e.key === GLK) GL.mem = e.newValue; });
Object.assign(window.__biz, { bzAdopt, bzCollect, bzUpgrade, bzAddon, bzBuy, bzSell }); Object.assign(window.__int, { GLK, glRd, glFix });
/* ── 3. memory ledgers vs. the cross-tab dd-cash listener ── */
function glJson(k) { try { const s = localStorage.getItem(k); if (s == null) return null; const o = JSON.parse(s); return o && typeof o === 'object' && !Array.isArray(o) ? o : null; } catch (e) { return null; } }
const glCasKey = q => q ? (q.kind === 'pk' ? 'pk:' + q.sid : q.t + ':' + q.r + ':' + q.seed) : '';
function glCasDone() {                                     /* the open hand in memory was settled by another tab: take the stored record */
  const m = CASREC, q = m && m.open; if (!q) return false; const o = glJson(CASK); if (!o || !Array.isArray(o.paid)) return false;
  const k = glCasKey(q); if (!o.paid.includes(k) || (o.open && glCasKey(o.open) === k)) return false;
  CASREC = o; CAS.last = null; GL.casSkip = (GL.casSkip || 0) + 1; return true;
}
{ const _cs = casSettle; casSettle = function (quiet) { try { if (glCasDone()) return; } catch (e) { /* settle as before */ } return _cs(quiet); }; }
function glWhDone() {
  const m = WHREC, q = m && m.open; if (!q) return false; const o = glJson(WHK); if (!o || !Array.isArray(o.paid) || !o.paid.includes(q.sid) || (o.open && o.open.sid === q.sid)) return false;
  WHREC = null; whLoad(); if (WHEEL.mine && WHEEL.mine.sid === q.sid) WHEEL.mine = null; GL.whSkip = (GL.whSkip || 0) + 1; return true;
}
{ const _wp = wheelPay; wheelPay = function () { try { if (glWhDone()) return null; } catch (e) { /* pay as before */ } return _wp(); }; }
{ const _va = vkAnswer; vkAnswer = function (r, rid, st, now) {
  try { const o = glJson('dd-vault'); if (o) { if (Number.isFinite(o.cd) && o.cd > VK.cd) VK.cd = o.cd;
    const a = Array.isArray(o.ans) && o.ans.find(x => Array.isArray(x) && x[1] === rid); if (a) { if (!VK.ans.some(x => x[1] === rid)) { VK.ans.push(a); if (VK.ans.length > 40) VK.ans.splice(0, VK.ans.length - 40); } GL.vkSkip = (GL.vkSkip || 0) + 1; return; } } } catch (e) { /* answer as before */ }
  return _va(r, rid, st, now); }; }
addEventListener('storage', e => { try { if (e.key === CASK) glCasDone(); else if (e.key === WHK) glWhDone(); } catch (err) { /* optional */ } });
Object.assign(window.__drive, { wheelPay }); Object.assign(window.__int, { casSettle: q => casSettle(q), vkAnswer: (r, rid, st, now) => vkAnswer(r, rid, st, now), glCasDone, glWhDone });
/* ── 4. touch scrolling of the menu and our two panels ── */
for (const id of ['tMenu', 'bzPan', 'ftPan']) { const el = $(id); if (!el) continue;
  el.addEventListener('touchmove', e => { if (el.scrollHeight > el.clientHeight + 1) e.stopPropagation(); }, { passive: true }); }
{ const css = document.createElement('style'); css.id = 'glCss'; css.textContent = '#bzPan,#ftPan{overscroll-behavior:contain}'; document.head.appendChild(css); }
