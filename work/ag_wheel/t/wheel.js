// wheel.js: cost, odds, pays once, reload mid-spin pays once, jackpot unlock / $100k fallback, the rig, keyboard / controller / touch.
const H = require('./h.js'), ok = H.ok;
const PAD = () => { window.__pad = null; const mk = () => ({ id: 'test pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), timestamp: 0 });
  window.__padMk = () => (window.__pad = mk()); window.__padSet = (i, v) => { const b = window.__pad.buttons[i]; b.pressed = !!v; b.value = v ? 1 : 0; };
  Object.defineProperty(navigator, 'getGamepads', { value: () => (window.__pad ? [window.__pad] : []), configurable: true }); };
(async () => {
  const br = await H.browser(); let p = await H.page(br, { init: PAD });
  await p.evaluate(() => { localStorage.setItem('dd-casino', JSON.stringify({ day: 'x', won: 123 })); });
  await H.start(p);
  const st = () => p.evaluate(() => { const D = window.__drive, W = D.WHEEL, r = JSON.parse(localStorage.getItem('dd-wheel') || 'null'); return { cash: D.MONEY.v, anim: !!W.anim, ang: W.ang, seg: D.whSegAt(W.ang), rec: r, near: !!(D.CAS.near && D.CAS.near.T === W), btn: document.getElementById('casP').hidden ? null : document.getElementById('casP').textContent, rig: W.rig, rigOn: W.rigOn, log: W.log.slice(-3), err: W.err || '', unl: !!D.UNL.copycat, cas: localStorage.getItem('dd-casino') }; });
  const cash = v => p.evaluate(v => { const D = window.__drive; D.MONEY.v = v; D.addCash(0); }, v);
  const land = async () => { for (let i = 0; i < 12; i++) { await H.tick(p, 30, 1 / 30); const s = await p.evaluate(() => !window.__drive.WHEEL.anim); if (s) break; } await H.tick(p, 2); };
  // the segments
  const segs = await p.evaluate(() => { const D = window.__drive, n = {}; for (const k of D.WHSEG) n[D.WHEELP[k].id] = (n[D.WHEELP[k].id] || 0) + 1; return n; });
  ok(JSON.stringify(segs) === JSON.stringify({ copycat: 1, '10k': 5, '50k': 3, '25k': 4, none: 4, '40k': 3, '75k': 2, '250k': 1, '100k': 1 }) || (segs.copycat === 1 && segs['250k'] === 1 && segs['100k'] === 1 && segs['75k'] === 2 && segs['50k'] === 3 && segs['40k'] === 3 && segs['25k'] === 4 && segs['10k'] === 5 && segs.none === 4), '24 segments with the right counts ' + JSON.stringify(segs));
  ok(await p.evaluate(() => { const D = window.__drive, s = Math.PI * 2 / 24; for (let k = 0; k < 24; k++) for (const j of [-0.3, 0, 0.3]) for (const t of [-2, 0, 3]) if (D.whSegAt((k + j) * s + t * Math.PI * 2) !== k) return false; return true; }), 'whSegAt maps every angle to its segment');
  // the prompt and the cost (keyboard F)
  await H.goCasino(p, 0, -96, 0); await cash(100000); await H.tick(p, 3);
  let s = await st(); ok(!s.near && !s.btn, 'no prompt away from the podium');
  await H.goCasino(p, 0, -101.6, 0); await H.tick(p, 3); s = await st();
  ok(s.near && s.btn && /Spin the Prize Wheel/.test(s.btn) && /45,000/.test(s.btn) && /F$/.test(s.btn), 'prompt at the podium: ' + s.btn);
  await p.keyboard.press('KeyF'); await H.tick(p, 1); s = await st();
  ok(s.cash === 55000 && s.anim && s.rec && s.rec.open && s.rec.open.paid === 45000, 'F spins: $45,000 taken, escrow open ' + JSON.stringify(s.rec && s.rec.open));
  const sid1 = s.rec.open.sid, seg1 = s.rec.open.seg, pz1 = await p.evaluate(k => window.__drive.WHEELP[k], s.rec.open.prize);
  await p.keyboard.press('KeyF'); await H.tick(p, 1); ok((await st()).cash === 55000, 'a second press while spinning costs nothing');
  await land(); s = await st();
  const won1 = pz1.id === 'copycat' ? (s.unl ? 0 : 100000) : pz1.v;
  ok(s.seg === seg1 && !s.rec.open && s.rec.paid.includes(sid1) && s.rec.last && s.rec.last.sid === sid1, 'lands on its segment ' + seg1 + ' (' + pz1.id + '), escrow closed');
  ok(s.cash === 55000 + won1, 'paid once: cash ' + s.cash + ' (prize ' + pz1.id + ')');
  await H.tick(p, 90); ok((await st()).cash === s.cash, 'no second payment later');
  ok(!s.err, 'no wheel errors ' + s.err);
  // not enough cash: nothing happens, a rig set earlier stays for the next real spin
  await p.evaluate(() => window.__drive.wheelRig('250k')); await cash(1000); await H.tick(p, 2); s = await st();
  ok(/not enough/.test(s.btn || ''), 'prompt says not enough cash');
  await p.keyboard.press('KeyF'); await H.tick(p, 1); s = await st(); ok(s.cash === 1000 && !s.anim && !(s.rec && s.rec.open) && s.rig === 1, 'too poor: no spin, no charge, rig kept');
  // the rig guarantees the next spin
  await cash(45000); await H.tick(p, 2); await p.keyboard.press('KeyF'); await H.tick(p, 1); s = await st();
  ok(s.rec.open && s.rec.open.prize === 1 && s.rig === null && s.rec.rig === null, 'rigged spin: the open spin is the $250K, rig used up');
  await land(); s = await st(); ok(s.cash === 250000 && s.seg === s.rec.last.seg && (await p.evaluate(k => window.__drive.WHSEG[k], s.seg)) === 1, 'rigged spin lands on $250K and pays $250,000: ' + s.cash);
  // jackpot: unlocks the Copycat, then pays $100k once it is owned
  await p.evaluate(() => { delete window.__drive.UNL.copycat; localStorage.setItem('dd-unlock', JSON.stringify(window.__drive.UNL)); window.__drive.wheelRig('copycat'); });
  await cash(45000); await H.tick(p, 2); await p.keyboard.press('KeyF'); await H.tick(p, 1); await land(); s = await st();
  ok(s.unl && s.cash === 0 && JSON.parse(await p.evaluate(() => localStorage.getItem('dd-unlock'))).copycat, 'jackpot unlocks the Copycat (no cash) cash=' + s.cash);
  await p.evaluate(() => window.__drive.wheelRig(0)); await cash(45000); await H.tick(p, 2); await p.keyboard.press('KeyF'); await H.tick(p, 1); await land(); s = await st();
  ok(s.cash === 100000, 'jackpot again with the Copycat owned: $100,000 instead ' + s.cash);
  // controller: D-pad up spins
  await cash(45000); await p.evaluate(() => window.__padMk()); await H.tick(p, 3); s = await st(); ok(/D-pad up$/.test(s.btn || ''), 'with a controller the prompt says D-pad up: ' + s.btn);
  await p.evaluate(() => window.__padSet(12, 1)); await H.tick(p, 2); await p.evaluate(() => window.__padSet(12, 0)); await H.tick(p, 1); s = await st();
  ok(s.anim && s.cash === 0 && s.rec.open, 'D-pad up spins');
  await land(); await p.evaluate(() => { window.__pad = null; }); await H.tick(p, 2);
  // touch: the #casP button spins
  await p.evaluate(() => window.__drive.setTouchMode(true)); await cash(50000); await H.tick(p, 3); s = await st(); ok(s.btn && /Spin/.test(s.btn) && !/F$/.test(s.btn), 'touch prompt (no key hint): ' + s.btn);
  await p.evaluate(() => document.getElementById('casP').click()); await H.tick(p, 1); s = await st(); ok(s.anim && s.cash === 5000, 'tapping the prompt spins');
  await land();
  // odds: 2400 spins straight through the spin and pay paths
  const odds = await p.evaluate(() => { const D = window.__drive, W = D.WHEEL, n = new Array(24).fill(0); D.UNL.copycat = 1; let bad = 0;
    for (let i = 0; i < 2400; i++) { D.MONEY.v = 45000; if (!D.wheelSpin()) { bad++; continue; } const r = D.whLoad(); n[r.open.seg]++; W.anim = null; D.wheelPay(); }
    return { n, bad, paid: D.whLoad().paid.length }; });
  ok(odds.bad === 0 && Math.min(...odds.n) > 55 && Math.max(...odds.n) < 150 && odds.paid === 20, 'odds: every segment about 1 in 24 over 2400 spins ' + JSON.stringify(odds.n) + ' paid list ' + odds.paid);
  // the rig UI: keyboard, controller, touch
  await p.evaluate(() => window.__drive.setTouchMode(false)); await p.evaluate(() => window.__drive.wheelRigOpen()); await H.tick(p, 1);
  s = await st(); ok(s.rigOn && await p.evaluate(() => !document.getElementById('whRig').hidden && document.querySelectorAll('#whRig button').length === 11), 'rig panel opens with 9 prizes + random + leave');
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); await H.tick(p, 1); s = await st();
  ok(!s.rigOn && s.rig === 2 && s.rec.rig === 2, 'keyboard: arrows + Enter lock in $100K, panel closes');
  await p.evaluate(() => { window.__padMk(); window.__drive.wheelRigOpen(); }); await H.tick(p, 2);
  for (const b of [15, 13]) { await p.evaluate(b => window.__padSet(b, 1), b); await H.tick(p, 1); await p.evaluate(b => window.__padSet(b, 0), b); await H.tick(p, 1); }
  s = await st(); const jumpY = await p.evaluate(() => window.__drive.P.y);
  await p.evaluate(() => window.__padSet(0, 1)); await H.tick(p, 1); await p.evaluate(() => window.__padSet(0, 0)); await H.tick(p, 3); s = await st();
  ok(!s.rigOn && s.rig === 4, 'controller: D-pad right, down, A locks in $50K (4) -> ' + s.rig);
  ok(Math.abs((await p.evaluate(() => window.__drive.P.y)) - jumpY) < 0.05, 'A on the console does not make you jump');
  await p.evaluate(() => { window.__drive.wheelRigOpen(); }); await H.tick(p, 1); await p.evaluate(() => window.__padSet(1, 1)); await H.tick(p, 1); await p.evaluate(() => window.__padSet(1, 0)); await H.tick(p, 1);
  s = await st(); ok(!s.rigOn && s.rig === 4, 'controller: B leaves, rig unchanged'); await p.evaluate(() => { window.__pad = null; });
  await p.evaluate(() => { window.__drive.setTouchMode(true); window.__drive.wheelRigOpen(); }); await H.tick(p, 1);
  await p.click('#whRig button[data-i="3"]'); await H.tick(p, 1); s = await st(); ok(!s.rigOn && s.rig === 3, 'touch: tap $75K locks it in');
  await p.evaluate(() => { window.__drive.wheelRigOpen(); }); await p.click('#whRig button[data-i="9"]'); s = await st(); ok(s.rig === null && !s.rigOn, 'touch: RANDOM clears the rig');
  await p.evaluate(() => { window.__drive.wheelRigOpen(); }); await p.keyboard.press('Escape'); s = await st(); ok(!s.rigOn, 'Esc closes the panel');
  await p.evaluate(() => window.__drive.setTouchMode(false));
  // reload in the middle of a spin: pays once, after the next start
  await p.evaluate(() => window.__drive.wheelRig('75k')); await cash(45000); await H.goCasino(p, 0, -101.6, 0); await H.tick(p, 2); await p.keyboard.press('KeyF'); await H.tick(p, 60);
  s = await st(); const sid2 = s.rec.open && s.rec.open.sid; ok(s.anim && sid2 && s.cash === 0, 'spinning $75K, 2 s in, reload');
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__drive.WHEEL, null, { timeout: 60000 });
  s = await st(); ok(s.cash === 0 && s.rec.open && s.rec.open.sid === sid2, 'after reload: still charged, the spin still open');
  await H.start(p); await H.tick(p, 3); s = await st(); ok(s.cash === 75000 && !s.rec.open && s.rec.paid.includes(sid2) && (s.seg === 7 || s.seg === 23), 'after start: paid $75,000 once ' + s.cash + ' seg ' + s.seg);
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__drive.WHEEL, null, { timeout: 60000 }); await H.start(p); await H.tick(p, 30); s = await st();
  ok(s.cash === 75000, 'a second reload pays nothing more ' + s.cash);
  ok(s.cas === JSON.stringify({ day: 'x', won: 123 }), 'dd-casino never touched: ' + s.cas);
  const rec = await p.evaluate(() => localStorage.getItem('dd-wheel')); ok(rec.length < 600, 'dd-wheel stays small: ' + rec.length + ' bytes');
  ok(p.errs.length === 0, 'no page errors ' + JSON.stringify(p.errs.slice(0, 3)));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
