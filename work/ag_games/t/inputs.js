// inputs: controller (mock gamepad) and touch at all three games; map guard; blackjack still seats, plays a hand and leaves
const H = require('./h.js'), ok = H.ok;
(async () => { const br = await H.browser(), p = await H.page(br, { ctxOpt: { hasTouch: true } }); await H.start(p); await H.cash(p, 5000);
  const press = async b => { await p.evaluate(b => window.__padSet(b, 1), b); await H.tick(p, 1); await p.evaluate(b => window.__padSet(b, 0), b); await H.tick(p, 1); };
  let s;
  // ---------- controller
  await p.evaluate(() => { window.__drive.setTouchMode(false); window.__padMk(); }); await H.goM(p, 'sl4'); await H.tick(p, 3); s = await H.st(p); ok(/D-pad up$/.test(s.btn || ''), 'controller prompt: ' + s.btn);
  await press(12); s = await H.st(p); ok(s.cls === 'g-sl' && s.on, 'D-pad up sits at the slot machine');
  await press(15); ok(await p.evaluate(() => window.__games.CG.bet.sl) === 25, 'D-pad ▶ raises the bet');
  const c0 = s.cash; await press(0); s = await H.st(p); ok(s.cg && s.cash === c0 - 25 && s.an === 'sl', 'A spins ($25)');
  const y0 = await p.evaluate(() => window.__drive.P.y); await H.tick(p, 70); s = await H.st(p); ok(!s.cg && s.paid.length === 1, 'spin settled'); ok(Math.abs((await p.evaluate(() => window.__drive.P.y)) - y0) < 0.05, 'A does not jump');
  ok(/A spin/.test(await p.evaluate(() => document.getElementById('cmK').textContent)), 'controller hints shown');
  await press(1); s = await H.st(p); ok(!s.on && !s.panel, 'B leaves');
  await H.goM(p, 'vp1'); await H.tick(p, 3); await press(12); s = await H.st(p); ok(s.cls === 'g-vp', 'D-pad up sits at video poker');
  let c1 = s.cash; await press(0); await H.tick(p, 20); s = await H.st(p); ok(s.cg && s.cash === c1 - 25, 'A deals');
  await press(15); await press(2); await press(15); await press(15); await press(2); const hold = await p.evaluate(() => window.__games.CG.hold); ok(hold === 0b01010, '▶ X ▶ ▶ X holds cards 2 and 4: ' + hold.toString(2));
  const seed = s.cg.seed, exp = await p.evaluate(([sd, h]) => { const G = window.__games; return 25 * G.VPPAY[G.vpRank(G.vpHand(sd, h).fin)]; }, [seed, hold]);
  await press(0); await H.tick(p, 20); s = await H.st(p); ok(!s.cg && s.cash === c1 - 25 + exp, 'A draws and pays ' + exp);
  await press(1); await H.goM(p, 'cr1'); await H.tick(p, 3); await press(12); s = await H.st(p); ok(s.cls === 'g-cr', 'D-pad up steps up to the craps rail');
  c1 = s.cash; await press(0); await press(13); await press(13); await press(15); await press(0); s = await H.st(p); ok(s.cg && s.cg.B.P === 10 && s.cg.B.F === 20 && s.cash === c1 - 30, 'A on Pass, ▼▼ ▶ A puts $20 on the Field ' + JSON.stringify(s.cg && s.cg.B));
  await press(2); s = await H.st(p); ok(!s.cg && s.cash === c1, 'X clears on the come-out');
  await press(0); await press(3); await H.tick(p, 40); s = await H.st(p); ok(s.paid.length >= 1 && s.last && s.last.g === 'cr', 'Y rolls: ' + (s.last && s.last.txt));
  // map over the machine: B closes the map, you stay
  await p.evaluate(() => window.__drive.toggleMap(true)); await press(1); s = await H.st(p); ok(s.on && !(await p.evaluate(() => document.documentElement.classList.contains('mapOn'))), 'B with the map open closes the map and keeps you at the table');
  await press(1); s = await H.st(p); ok(!s.on, 'B leaves (any point is rolled out): ' + (s.cg ? 'open!' : 'closed')); ok(!s.cg, 'nothing left in escrow');
  await p.evaluate(() => { window.__pad = null; }); await H.tick(p, 2);
  // ---------- touch
  await p.evaluate(() => window.__drive.setTouchMode(true)); await H.goM(p, 'sl5'); await H.tick(p, 3); s = await H.st(p); ok(s.btn && !/F$/.test(s.btn), 'touch prompt has no key hint: ' + s.btn);
  await p.tap('#casP'); await H.tick(p, 2); s = await H.st(p); ok(s.cls === 'g-sl', 'tap the prompt to sit');
  await p.tap('#cmM'); await p.tap('#cmM'); await p.tap('#cmP'); const sb = await p.evaluate(() => window.__games.CG.bet.sl); ok(sb === 10, 'tap − − + sets the bet to $10: ' + sb); c1 = (await H.st(p)).cash;
  await p.tap('#cgGo'); await H.tick(p, 70); s = await H.st(p); ok(s.paid.length >= 1 && !s.cg && s.cash === c1 - 10 + s.last.back, 'tap Spin plays a spin: ' + s.msg);
  await p.tap('#cmX'); await H.tick(p, 2); s = await H.st(p); ok(!s.on, 'tap Leave');
  await H.goM(p, 'vp3'); await H.tick(p, 3); await p.tap('#casP'); await H.tick(p, 2); c1 = (await H.st(p)).cash; await p.tap('#cgGo'); await H.tick(p, 20);
  await p.tap('#cgV button[data-h="0"]'); await p.tap('#cgV button[data-h="4"]'); const h2 = await p.evaluate(() => window.__games.CG.hold); ok(h2 === 0b10001, 'tap cards 1 and 5 to hold: ' + h2.toString(2));
  ok(await p.evaluate(() => document.querySelectorAll('#cgV .c.h').length === 2 && /HELD/.test(document.getElementById('cgV').textContent)), 'held cards show HELD');
  s = await H.st(p); const e2 = await p.evaluate(([sd, h]) => { const G = window.__games; return 25 * G.VPPAY[G.vpRank(G.vpHand(sd, h).fin)]; }, [s.cg.seed, h2]); await p.tap('#cgGo'); await H.tick(p, 20); s = await H.st(p); ok(!s.cg && s.cash === c1 - 25 + e2, 'tap Draw pays ' + e2);
  await p.tap('#cmX'); await H.goM(p, 'cr5'); await H.tick(p, 3); await p.tap('#casP'); await H.tick(p, 2); c1 = (await H.st(p)).cash; const cb2 = await p.evaluate(() => window.__games.CG.bet.cr);
  await p.tap('#cgS button[data-k="D"]'); await p.tap('#cgS button[data-k="F"]'); s = await H.st(p); ok(s.cg && s.cg.B.D === cb2 && s.cg.B.F === cb2 && s.cash === c1 - 2 * cb2, "tap Don't Pass and Field");
  await p.tap('#cgGo'); await H.tick(p, 40); s = await H.st(p); ok(s.last && s.last.g === 'cr', 'tap Roll: ' + s.msg);
  await p.tap('#cmX'); await H.tick(p, 2); s = await H.st(p); ok(!s.on && !s.cg, 'tap Leave settles the craps chips');
  await p.evaluate(() => window.__drive.setTouchMode(false));
  // ---------- blackjack still seats, plays a hand and leaves (keyboard)
  const bj = await p.evaluate(() => { const L = window.__drive.CASL.find(l => l.id === 'bj2'), s = window.__drive.casSeat(L, 2); return s; });
  await H.goTo(p, bj[0] + Math.sin(bj[2]) * 0.3, bj[1] + Math.cos(bj[2]) * 0.3, bj[2]); await H.tick(p, 3); s = await H.st(p); ok(/Sit at Blackjack 2/.test(s.btn || ''), 'blackjack prompt: ' + s.btn);
  await p.keyboard.press('KeyF'); await H.tick(p, 2); s = await H.st(p); ok(s.on && s.cls === 'g-bj' && await p.evaluate(() => getComputedStyle(document.getElementById('cmSeats')).display !== 'none' && getComputedStyle(document.getElementById('cgA')).display === 'none'), 'blackjack panel: seats shown, games area hidden');
  const cb = s.cash; let got = null;
  for (let i = 0; i < 80 && !got; i++) { await H.tick(p, 15, 1 / 15); got = await p.evaluate(() => { const o = window.__drive.casLoad().open; return o && o.t === 'bj2' ? o : null; }); }
  ok(got && (await H.st(p)).cash === cb - got.b, 'blackjack hand dealt, bet $' + (got && got.b) + ' taken');
  await p.keyboard.press('KeyS'); let paid = false; for (let i = 0; i < 80 && !paid; i++) { await H.tick(p, 15, 1 / 15); paid = await p.evaluate(() => !window.__drive.casLoad().open && (window.__drive.casLoad().paid || []).length > 0); }
  s = await H.st(p); const exp3 = await p.evaluate(g => { const D = window.__drive; return D.bjPay(g.b, D.bjHand(g.seed, g.s, 's'), D.bjDealer(g.seed)); }, got);
  ok(paid && s.cash === cb - got.b + exp3, 'S stands; the hand pays bjPay = ' + exp3 + ' once');
  await p.keyboard.press('Escape'); await H.tick(p, 2); s = await H.st(p); ok(!s.on && !s.panel, 'Esc leaves blackjack');
  ok(!(await H.st(p)).err && p.errs.length === 0, 'no errors ' + p.errs.join(' ').slice(0, 300));
  await br.close(); H.done(); })();
