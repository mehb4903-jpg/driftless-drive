/* ───────────── the Prize Wheel (V115): $45,000 a spin, 24 segments (WHSEG), the Copycat as the jackpot ─────────────
   The spin is decided here and saved before the money moves: localStorage 'dd-wheel' = {open: {sid, seed, seg, prize, st, paid}, paid: [the
   last 20 sids], last, rig}. An open spin pays once when it lands, or at the next start after a reload; its sid goes on the paid list
   first, so it can never pay twice. It never touches dd-casino (won / CASCAP). Others in the casino room see it as presence wh: [sid, seg,
   seconds since it started], and their wheel turns to land on the same segment; only the spinner's cash changes.
   The security guard (CAS.guard) controls the wheel: take him over with the Mind Remote and his console (wheelRigOpen) lets you pick the
   prize of your next spin (wheelRig). Hooks wrap casinoFrame, casSit, readInput and updateCamera, so no shared line changes for them. */
CAS.guard = { x: WHEEL.guard.x, y: MALLI.y, z: WHEEL.guard.z, yaw: WHEEL.guard.yaw };
let WHREC = null;
const whSegAt = a => ((Math.round(a / (TAU / 24)) % 24) + 24) % 24;   /* the segment under the pointer at wheel angle a (the face turns by rotation.z = a) */
function whOpenOk(q) { return !!q && typeof q === 'object' && typeof q.sid === 'string' && q.sid.length > 0 && q.sid.length <= 16 && Number.isInteger(q.seg) && q.seg >= 0 && q.seg < 24 && q.prize === WHSEG[q.seg] && typeof q.st === 'number' && isFinite(q.st); }
function whWhOk(w) { return Array.isArray(w) && w.length === 3 && typeof w[0] === 'string' && /^[a-z0-9]{4,16}$/.test(w[0]) && Number.isInteger(w[1]) && w[1] >= 0 && w[1] < 24 && Number.isInteger(w[2]) && w[2] >= 0 && w[2] <= 60; }
function whLoad() {
  if (WHREC) return WHREC; let o = null; try { o = JSON.parse(localStorage.getItem(WHK) || 'null'); } catch (e) { o = null; }
  if (!o || typeof o !== 'object' || Array.isArray(o)) o = {}; o.paid = Array.isArray(o.paid) ? o.paid.filter(s => typeof s === 'string').slice(-20) : []; if (!whOpenOk(o.open)) o.open = null;
  if (!(Number.isInteger(o.rig) && o.rig >= 0 && o.rig < WHEELP.length)) o.rig = null; WHEEL.rig = o.rig; return (WHREC = o);
}
function whSave(o) { WHREC = o; WHEEL.rig = o.rig; try { localStorage.setItem(WHK, JSON.stringify(o)); } catch (e) { /* storage unavailable: memory still has it */ } }
function whTarget(seg, seed, from, turns) { const s = TAU / 24, jit = ((seed % 997) / 997 - 0.5) * 0.62 * s, aim = seg * s + jit; return from - turns * TAU - (((from - aim) % TAU) + TAU) % TAU; }   /* clockwise (the angle falls) */
function wheelAnim(seg, seed, dur, remote, who, sid) { const a0 = WHEEL.ang % TAU; WHEEL.ang = a0; WHEEL.anim = { a0, a1: whTarget(seg, seed, a0, Math.max(1, Math.min(5, Math.round(dur * 0.6)))), t: 0, dur, seg, remote, who, sid }; }
function wheelSpin() {
  if (!started || HP.dead > 0 || !CAR.foot || RIDE || CAS.on) return false; const rec = whLoad();
  if (rec.open || (WHEEL.anim && !WHEEL.anim.remote)) { toast('The wheel is already spinning'); return false; }
  if (MONEY.v < WHCOST) { toast('A spin is $45,000 · you have $' + MONEY.v.toLocaleString('en-US')); return false; }
  let seg = Math.floor(Math.random() * 24); if (rec.rig !== null) { const c = []; WHSEG.forEach((p, i) => { if (p === rec.rig) c.push(i); }); if (c.length) seg = c[Math.floor(Math.random() * c.length)]; }
  const seed = 1 + Math.floor(Math.random() * 2147483646), sid = (Date.now() % 2176782336).toString(36) + Math.floor(Math.random() * 1679616).toString(36), st = NET.now();
  rec.open = { sid, seed, seg, prize: WHSEG[seg], st, paid: WHCOST }; rec.rig = null; whSave(rec); addCash(-WHCOST);   /* the escrow is saved first */
  wheelAnim(seg, seed, WHDUR, false, null, sid); WHEEL.mine = { sid, seg, st }; WHEEL.log.push(['spin', sid, seg]); toast('$45,000 · the wheel is spinning'); return true;
}
function wheelPay() {                                     /* the open spin pays here, exactly once */
  const rec = whLoad(), o = rec.open; if (!o) return null; rec.open = null; const dup = rec.paid.includes(o.sid);
  if (!dup) { rec.paid.push(o.sid); rec.paid = rec.paid.slice(-20); rec.last = { sid: o.sid, seg: o.seg, prize: o.prize }; } whSave(rec); if (dup) return null;
  const pz = WHEELP[o.prize]; let msg = 'TRY AGAIN', sub = 'Better luck next spin';
  if (pz.id === 'copycat') { if (UNL.copycat) { addCash(100000); msg = 'JACKPOT · $100,000'; sub = 'You already own the Copycat'; } else { try { unlock('copycat'); msg = 'JACKPOT · THE COPYCAT'; sub = 'Pick it in the Garage'; } catch (e) { addCash(100000); msg = 'JACKPOT · $100,000'; sub = ''; } } }
  else if (pz.v > 0) { addCash(pz.v); msg = 'WINNER · ' + pz.name.replace('K', ',000'); sub = 'Paid to your cash'; }
  WHEEL.flash = pz.v > 0 || pz.id === 'copycat' ? 4 : 1.2; WHEEL.log.push(['pay', o.sid, o.seg, pz.id]); wheelBanner(msg, sub, pz); return pz.id;
}
function wheelBanner(msg, sub, pz) {
  let el = $('whWin'); if (!el) { const st = document.createElement('style'); st.textContent = '#whWin{position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:61;pointer-events:none;text-align:center;padding:10px 26px 12px;border-radius:12px;background:rgba(18,6,12,.86);border:2px solid #ffd76a;box-shadow:0 0 28px rgba(255,200,80,.55);color:#ffd76a;font:800 clamp(22px,5.4vw,44px)/1.05 "Barlow Condensed","Arial Narrow",Arial,sans-serif;letter-spacing:.06em;transition:opacity .5s;max-width:90vw}#whWin small{display:block;font:600 clamp(13px,2.6vw,18px)/1.3 "Barlow Condensed",Arial,sans-serif;color:#fff1d6;letter-spacing:.04em;margin-top:4px}#whWin[hidden]{display:none}';
    document.head.appendChild(st); el = document.createElement('div'); el.id = 'whWin'; el.hidden = true; el.append(document.createElement('span'), document.createElement('small')); document.body.appendChild(el); }
  el.firstChild.textContent = msg; el.lastChild.textContent = sub || ''; el.style.borderColor = el.style.color = pz && pz.v === 0 && pz.id === 'none' ? '#cfd6de' : '#ffd76a'; el.hidden = false; el.style.opacity = 1;
  clearTimeout(WHEEL.banT); WHEEL.banT = setTimeout(() => { el.style.opacity = 0; WHEEL.banT = setTimeout(() => { el.hidden = true; }, 520); }, 3200);
}
function wheelPeers() {                                   /* other players' spins: the wheel lands where theirs did; nothing pays here */
  if (!CAS.rm) return; let list = []; try { list = CAS.rm.peers(); } catch (e) { return; }
  for (const pr of list) { if (pr.sameTab || pr.kind !== 'viewer') continue; const s = pr.presence; if (!s || s.v !== 1 || typeof s.id !== 'string' || !s.id || s.id.length > 64 || s.id === myId() || !whWhOk(s.wh)) continue;
    const w = s.wh; if (WHEEL.seen.get(s.id) === w[0]) continue; WHEEL.seen.set(s.id, w[0]); if (WHEEL.seen.size > 64) WHEEL.seen.delete(WHEEL.seen.keys().next().value);
    if (WHEEL.anim && !WHEEL.anim.remote) continue; const who = (NET.rem.get(s.id) && NET.rem.get(s.id).name) || 'Someone';
    let h = 7; for (const ch of w[0]) h = (h * 31 + ch.charCodeAt(0)) % 2147483647;
    if (w[2] >= WHDUR) { WHEEL.anim = null; WHEEL.ang = whTarget(w[1], h, WHEEL.ang % TAU, 0); continue; }
    wheelAnim(w[1], h, Math.max(1.5, WHDUR - w[2]), true, who, w[0]); }
}
function wheelFrame(dt) {
  const rec = whLoad(), now = NET.now(), M = MALLP.cas, inC = inMall(P.x) && P.z < M.z1 + 2 && P.z > M.z0 - 2 && !inBunk(P.x, P.z);
  if (rec.open && started && !(WHEEL.anim && WHEEL.anim.sid === rec.open.sid)) { WHEEL.anim = null; WHEEL.ang = whTarget(rec.open.seg, rec.open.seed, WHEEL.ang % TAU, 0); WHEEL.mine = null; wheelPay(); }   /* a spin left open by a reload */
  const A = WHEEL.anim; if (A) { A.t += dt; const u = Math.min(1, A.t / A.dur); WHEEL.ang = A.a0 + (A.a1 - A.a0) * (1 - Math.pow(1 - u, 4));
    if (u >= 1) { WHEEL.anim = null; WHEEL.ang = A.a1; if (!A.remote) wheelPay(); else { WHEEL.flash = 2; WHEEL.log.push(['saw', A.sid, A.seg, whSegAt(A.a1)]); if (inC) toast(A.who + ' spun the wheel: ' + WHEELP[WHSEG[A.seg]].name); } } }
  const m = WHEEL.mine; WHEEL.wh = m && now - m.st < (WHDUR + 12) * 1000 ? [m.sid, m.seg, Math.max(0, Math.min(WHDUR + 1, Math.floor((now - m.st) / 1000)))] : null; if (!WHEEL.wh) WHEEL.mine = null;
  if (!inMall(P.x)) return;
  if (inC) wheelPeers();
  if (WHEEL.face) WHEEL.face.rotation.z = WHEEL.ang;
  if (WHEEL.padGroup) { WHEEL.padGroup.rotation.y += dt * 0.45;
    if (inC && !WHEEL.carOn) { WHEEL.carOn = 1; try { const cm = copycatModel(); cm.traverse(o => { o.castShadow = false; }); WHEEL.padGroup.add(cm); WHEEL.carM = cm; } catch (e) { WHEEL.carOn = 0; } } }
  if (WHEEL.bulbs && inC) { WHEEL.flash = Math.max(0, WHEEL.flash - dt); WHEEL.bt = (WHEEL.bt || 0) + dt; const spin = !!WHEEL.anim, per = spin ? 0.09 : WHEEL.flash > 0 ? 0.16 : 0.5;
    if (WHEEL.bt > per) { WHEEL.bt = 0; WHEEL.bs = ((WHEEL.bs || 0) + 1) % 6; const ca = WHEEL.bulbs.geometry.attributes.color, c0 = WHEEL.bulbs.userData.c0, d = ca.array, nb = d.length / 108;
      for (let i = 0; i < nb; i++) { const on = WHEEL.flash > 0 && !spin ? (WHEEL.bs & 1) === 0 : spin ? (i + WHEEL.bs) % 3 === 0 : (i + WHEEL.bs) % 2 === 0, k = on ? 1 : 0.28; for (let j = i * 108; j < i * 108 + 108; j++) d[j] = c0[j] * k; }
      ca.needsUpdate = true; } }
  if (inC && !CAS.near && !CAS.on && !mapOpen && CAR.foot && !RIDE && HP.dead <= 0 && started && !SHOP.on && !HACK.on && !SIT.on && !WHEEL.rigOn && !MC.mo && !MC.ctl && !MC.vic && !rec.open && !(WHEEL.anim && !WHEEL.anim.remote) && Math.hypot(P.x - WHEEL.spot[0], P.z - WHEEL.spot[1]) < 2.4) {
    CAS.near = { T: WHEEL, i: -1 }; const bp = $('casP'), k = 'wh' + touchMode + GP.pad + (MONEY.v >= WHCOST); bp.hidden = false;
    if (bp.dataset.t !== k) { bp.dataset.t = k; bp.textContent = 'Spin the Prize Wheel · $45,000' + (MONEY.v >= WHCOST ? '' : ' (not enough cash)'); if (!touchMode) { const kb = document.createElement('kbd'); kb.textContent = GP.pad ? 'D-pad up' : 'F'; bp.appendChild(kb); } } }
}
/* the rig: the guard's console. Pick a prize and your next spin lands on it */
const WHRIGN = WHEELP.length + 2;                         /* the prizes, then Random, then Leave */
function wheelRig(k) {
  if (k === null || k === undefined || k === -1 || k === 'random') { const rec = whLoad(); rec.rig = null; whSave(rec); return true; }
  if (typeof k === 'string') k = WHEELP.findIndex(p => p.id === k);
  if (!Number.isInteger(k) || k < 0 || k >= WHEELP.length) return false; const rec = whLoad(); rec.rig = k; whSave(rec); return true;
}
function wheelRigEl() {
  let el = $('whRig'); if (el) return el;
  const st = document.createElement('style'); st.textContent = '#whRig{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:70;width:min(560px,94vw);max-height:92vh;overflow:auto;padding:14px 16px 12px;border-radius:12px;background:rgba(6,18,12,.94);border:2px solid #4cff8a;box-shadow:0 0 30px rgba(76,255,138,.35),inset 0 0 60px rgba(76,255,138,.08);color:#d8ffe4;font:600 15px/1.25 "Barlow Condensed","Arial Narrow",Arial,sans-serif;letter-spacing:.04em}#whRig[hidden]{display:none}'
    + '#whRig h2{margin:0;font:800 24px/1.1 "Barlow Condensed",Arial,sans-serif;letter-spacing:.12em;color:#4cff8a}#whRig p{margin:4px 0 10px;opacity:.85}#whRig .g{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}'
    + '#whRig button{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:54px;padding:6px 4px;border-radius:8px;border:2px solid transparent;background:#10261a;color:#fff;font:700 18px/1.1 "Barlow Condensed",Arial,sans-serif;letter-spacing:.05em;cursor:pointer;touch-action:manipulation}'
    + '#whRig button small{font:600 12px/1.2 Arial,sans-serif;opacity:.8;margin-top:2px}#whRig button.f{border-color:#4cff8a;box-shadow:0 0 12px rgba(76,255,138,.6)}#whRig button.on{outline:3px solid #ffd76a}#whRig .k{margin-top:10px;font-size:13px;opacity:.75;text-align:center}';
  document.head.appendChild(st); el = document.createElement('div'); el.id = 'whRig'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Wheel control');
  const h = document.createElement('h2'), p = document.createElement('p'), g = document.createElement('div'), k = document.createElement('div'); h.textContent = 'WHEEL CONTROL · SECURITY'; g.className = 'g'; k.className = 'k'; el.append(h, p, g, k);
  for (let i = 0; i < WHRIGN; i++) { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; const n = i < WHEELP.length ? WHSEG.filter(q => q === i).length : 0;
    if (i < WHEELP.length) { b.style.background = WHEELP[i].bg; b.style.color = WHEELP[i].fg; } b.append(i < WHEELP.length ? WHEELP[i].name : i === WHEELP.length ? 'RANDOM' : 'LEAVE', document.createElement('small'));
    b.lastChild.textContent = i < WHEELP.length ? n + ' of 24' + (WHEELP[i].id === 'copycat' ? ' · secret car' : '') : i === WHEELP.length ? 'fair spin' : 'let go'; g.appendChild(b); }
  g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; e.stopPropagation(); wheelRigPick(+b.dataset.i); });
  el.addEventListener('pointerdown', e => e.stopPropagation()); el.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
  document.body.appendChild(el); return el;
}
function wheelRigDraw() {
  const el = $('whRig'); if (!el || el.hidden) return; const rec = whLoad(), o = MC.mo, sec = o && o.k === 3 ? Math.max(0, Math.ceil(o.t)) : null;
  const t = (rec.rig !== null ? 'Next spin: ' + WHEELP[rec.rig].name + ' (locked in)' : 'Next spin: random') + (sec !== null ? ' · link ' + sec + ' s' : ''); if (el.children[1].textContent !== t) el.children[1].textContent = t;
  const ks = touchMode ? 'Tap a prize to lock it in' : GP.pad ? 'D-pad choose · A lock in · B leave' : 'Arrows choose · Enter lock in · Esc leave'; if (el.children[3].textContent !== ks) el.children[3].textContent = ks;
  [...el.children[2].children].forEach((b, i) => { b.classList.toggle('f', i === WHEEL.rigF); b.classList.toggle('on', i === rec.rig); });
}
function wheelRigOpen() {
  if (WHEEL.rigOn) return; const el = wheelRigEl(); WHEEL.rigOn = true; WHEEL.rigF = 0; el.hidden = false; for (const k in keys) keys[k] = false;
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* optional */ } wheelRigDraw();
}
function wheelRigClose() {                                /* idempotent; ends the guard link too (mcEndMo calls back here and finds it closed) */
  if (!WHEEL.rigOn) return; WHEEL.rigOn = false; const el = $('whRig'); if (el) el.hidden = true;
  if (typeof MC !== 'undefined' && MC.mo && MC.mo.k === 3) mcEndMo('Back in your own body');
}
function wheelRigMove(d) { const n = WHRIGN; let f = WHEEL.rigF + d; if (d === 3 || d === -3) { if (f < 0 || f >= n) f = WHEEL.rigF; } else f = (f + n) % n; WHEEL.rigF = f; wheelRigDraw(); }
function wheelRigPick(i) {
  if (!WHEEL.rigOn) return; if (i === WHRIGN - 1) { wheelRigClose(); return; }
  if (i === WHEELP.length) { wheelRig(null); toast('The wheel runs fair again'); } else { wheelRig(i); toast('Rigged: your next spin lands on ' + WHEELP[i].name); }
  wheelRigClose();
}
{ const cF = casinoFrame; casinoFrame = function (dt) { cF(dt); try { wheelFrame(dt); } catch (e) { WHEEL.err = String(e && e.stack || e); } if (WHEEL.rigOn) wheelRigDraw(); }; }
{ const cS = casSit; casSit = function (T, i) { if (T === WHEEL) { wheelSpin(); return; } return cS(T, i); }; }   /* F, D-pad up and the #casP button all come through here */
{ const rI = readInput; readInput = function (dt) {    /* the console takes the controller while it is open */
  if (!WHEEL.rigOn) return rI(dt); const gp = GP.pad = gpPick();
  if (gp) { const B = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5)), ed = i => B(i) && !gpPrev[i];
    if (ed(14)) wheelRigMove(-1); if (ed(15)) wheelRigMove(1); if (ed(12)) wheelRigMove(-3); if (ed(13)) wheelRigMove(3); if (ed(0)) wheelRigPick(WHEEL.rigF); else if (ed(1)) wheelRigClose(); gpPrev = gp.buttons.map((q, i) => B(i)); }
  inp.steer = inp.thr = inp.brk = inp.hb = inp.boost = inp.jump = inp.roll = 0; }; }
{ const uC = updateCamera; updateCamera = function (dt, t) { uC(dt, t); if (!WHEEL.rigOn || !CAS.guard) return; const g = CAS.guard, fx = -Math.sin(g.yaw), fz = -Math.cos(g.yaw);   /* in his chair, looking at his screens */
  camera.position.set(g.x + fx * 0.3, g.y + 1.38, g.z + fz * 0.3); camera.lookAt(g.x + fx * 4, g.y + 1.55, g.z + fz * 4); sky.position.copy(camera.position); water.position.set(camera.position.x, 0, camera.position.z); }; }
addEventListener('keydown', e => {                        /* the console takes the keys while it is open (X still lets go of the link) */
  if (!WHEEL.rigOn || (e.target && e.target.tagName === 'INPUT') || e.code === 'KeyX') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; const c = e.code;
  if (c === 'ArrowLeft' || c === 'KeyA') wheelRigMove(-1); else if (c === 'ArrowRight' || c === 'KeyD') wheelRigMove(1); else if (c === 'ArrowUp' || c === 'KeyW') wheelRigMove(-3); else if (c === 'ArrowDown' || c === 'KeyS') wheelRigMove(3);
  else if (c === 'Enter' || c === 'NumpadEnter' || c === 'Space' || c === 'KeyF') wheelRigPick(WHEEL.rigF); else if (c === 'Escape' || c === 'Backspace') wheelRigClose(); }, true);
