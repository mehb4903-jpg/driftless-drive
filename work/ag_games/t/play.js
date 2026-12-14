// play: keyboard at each game, cash = engine result, pay once; reload mid-spin / mid-hand / mid-point pays exactly once; daily cap; screenshots
const H = require('./h.js'), ok = H.ok;
const fix = (p, rolls) => p.evaluate(r => { const G = window.__games; if (r && r.dice) { const q = r.dice.slice(); G.CG.roll = () => q.length ? q.shift() : [3, 4]; } if (r && r.rng) { const q = r.rng.slice(); G.CG.rng = () => q.length ? q.shift() : Math.random(); } }, rolls);
(async () => { const br = await H.browser(); let p = await H.page(br, { ctx: null });
  await p.evaluate(() => localStorage.setItem('dd-casino', JSON.stringify({ day: new Date().toISOString().slice(0, 10), won: 100 })));
  await H.start(p); await H.cash(p, 5000);
  // ---------- slots, keyboard
  await H.goM(p, 'sl1'); await H.tick(p, 3); let s = await H.st(p);
  ok(/Play Slots 1/.test(s.btn || '') && /F$/.test(s.btn), 'prompt at Slots 1: ' + s.btn);
  await p.keyboard.press('KeyF'); await H.tick(p, 2); s = await H.st(p); ok(s.on && s.panel && s.cls === 'g-sl' && s.want === 'Slots 1', 'F sits at the slot machine, panel g-sl');
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); s = await p.evaluate(() => window.__games.CG.bet.sl); ok(s === 50, '→ twice raises the bet to $50: ' + s);
  await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
  const stops = [0, 1, 2].map(i => (i + 0.5) / 23); const want = await p.evaluate(() => { const G = window.__games; return G.slPay(G.slSyms([0, 1, 2])); });
  await fix(p, { rng: stops }); await p.keyboard.press('Space'); await H.tick(p, 1); s = await H.st(p);
  ok(s.cash === 4990 && s.cg && s.cg.g === 'sl' && s.an === 'sl', 'Space spins: $10 taken, escrow open before the reels stop ' + JSON.stringify(s.cg));
  await p.keyboard.press('Space'); await H.tick(p, 1); ok((await H.st(p)).cash === 4990, 'a second Space while spinning costs nothing');
  await H.shot(p, 'shot_slots_spin.png');
  await H.tick(p, 70); s = await H.st(p); ok(!s.cg && s.cash === 4990 + 10 * want && s.paid.length === 1, 'reels land, pays ' + 10 * want + ' once, escrow closed; cash ' + s.cash);
  // a forced cherry triple for the screenshot
  const cherry = await p.evaluate(() => { const G = window.__games, i = G.SLSTRIP.indexOf(5); return (i + 0.5) / 23; });
  await fix(p, { rng: [cherry, cherry, cherry] }); const c0 = (await H.st(p)).cash; await p.keyboard.press('Enter'); await H.tick(p, 70); s = await H.st(p);
  ok(s.cash === c0 - 10 + 100 && /\$100|\+\$90/.test(s.msg), 'three cherries pay ×10: ' + s.msg); await H.shot(p, 'shot_slots.png');
  // reload mid-spin
  await fix(p, { rng: stops }); const c1 = (await H.st(p)).cash; await p.keyboard.press('Space'); await H.tick(p, 10); s = await H.st(p); ok(s.cg && s.cash === c1 - 10, 'mid-spin: escrow open, reload');
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__games); s = await H.st(p);
  ok(!s.cg && s.cash === c1 - 10 + 10 * want, 'after reload the spin paid once at boot: ' + s.cash);
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__games); ok((await H.st(p)).cash === c1 - 10 + 10 * want, 'second reload pays nothing more');
  await H.start(p);
  // ---------- video poker, keyboard
  await H.goM(p, 'vp2'); await H.tick(p, 3); s = await H.st(p); ok(/Video Poker 2/.test(s.btn || ''), 'prompt at Video Poker 2: ' + s.btn);
  await p.keyboard.press('KeyF'); await H.tick(p, 2); s = await H.st(p); ok(s.cls === 'g-vp', 'F sits at video poker');
  let c2 = s.cash; await p.keyboard.press('Enter'); await H.tick(p, 20); s = await H.st(p); ok(s.cg && s.cg.g === 'vp' && s.cash === c2 - 25, 'Enter deals: $25 taken, escrow holds the seed');
  await p.keyboard.press('Digit1'); await p.keyboard.press('Digit3'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowUp');
  const hold = await p.evaluate(() => window.__games.CG.hold); ok(hold === 0b01101, '1, 3 and → ↑ hold cards 1, 3, 4: mask ' + hold.toString(2));
  await H.shot(p, 'shot_vp_hold.png');
  const exp = await p.evaluate(h => { const G = window.__games, q = JSON.parse(localStorage.getItem('dd-casino')).cg, f = G.vpHand(q.seed, h).fin; return q.b * G.VPPAY[G.vpRank(f)]; }, hold);
  await p.keyboard.press('Enter'); await H.tick(p, 20); s = await H.st(p); ok(!s.cg && s.cash === c2 - 25 + exp, 'Enter draws and pays ' + exp + ' once: ' + s.msg);
  await H.shot(p, 'shot_vp.png');
  // reload mid-hand: the dealt five stand
  c2 = s.cash; await p.keyboard.press('Enter'); await H.tick(p, 20); s = await H.st(p); const seed = s.cg.seed;
  const exp2 = await p.evaluate(sd => { const G = window.__games; return 25 * G.VPPAY[G.vpRank(G.vpHand(sd, 31).fin)]; }, seed);
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__games); s = await H.st(p); ok(!s.cg && s.cash === c2 - 25 + exp2, 'reload mid-hand: the dealt hand stands and pays ' + exp2 + ' once');
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__games); ok((await H.st(p)).cash === c2 - 25 + exp2, 'second reload pays nothing more');
  await H.start(p);
  // ---------- craps, keyboard
  await H.goM(p, 'cr3'); await H.tick(p, 3); s = await H.st(p); ok(/Play Craps/.test(s.btn || ''), 'prompt at the craps rail: ' + s.btn);
  await p.keyboard.press('KeyF'); await H.tick(p, 2); let c3 = (await H.st(p)).cash;
  await p.keyboard.press('Enter'); s = await H.st(p); ok(s.cg && s.cg.B.P === 10 && s.cash === c3 - 10, 'Enter puts $10 on Pass (taken at once)');
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); s = await H.st(p); ok(s.cg.B.F === 10 && s.cash === c3 - 20, '↓↓ Enter: $10 on the Field');
  await fix(p, { dice: [[2, 2], [5, 4], [3, 1]] });
  await p.keyboard.press('KeyR'); await H.tick(p, 2); s = await H.st(p); ok(s.cg.q && s.cg.q.join() === '2,2' && s.an === 'cr', 'R rolls: dice saved before they land');
  await H.tick(p, 40); s = await H.st(p); ok(s.cg.pt === 4 && s.cg.B.F === 10 && s.cash === c3 - 20 + 10, 'come-out 4: point 4, field wins $10 and stays up ' + s.cash);
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); s = await H.st(p); ok(s.cg.B.O === 20 && s.cash === c3 - 30, '↓ Enter Enter: $20 odds (2× pass) ' + JSON.stringify(s.cg.B));
  await p.keyboard.press('Enter'); s = await H.st(p); ok(s.cg.B.O === 20 && /2×/.test(s.ph), 'a third odds chip is refused: ' + s.ph);
  await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('Enter'); s = await H.st(p); ok(s.cg.B.P === 10 && /come-out/.test(s.ph), 'no Pass bet on a point: ' + s.ph);
  await p.keyboard.press('KeyR'); await H.tick(p, 40); s = await H.st(p); ok(s.cg.pt === 4 && s.cg.B.F === 10 && s.cash === c3 - 30 + 10, '9: field wins again, point stays');
  await H.shot(p, 'shot_craps.png');
  await p.keyboard.press('KeyR'); await H.tick(p, 40); s = await H.st(p); ok(s.cg.pt === 0 && s.cg.B.P === 10 && s.cg.B.O === 0 && s.cg.B.F === 10 && s.cash === c3 - 20 + 10 + 20 + 40 + 10, '4 made: pass +10, odds 20 back + 40, field +10 ' + s.cash);
  await p.keyboard.press('KeyC'); s = await H.st(p); ok(!s.cg && s.cash === c3 + 80, 'C on the come-out takes everything down: net +$80 ' + s.cash);
  // reload with a point on: rolled out, never refunded
  await fix(p, { dice: [[3, 3]] }); c3 = (await H.st(p)).cash; for (let i = 0; i < 4; i++) await p.keyboard.press('ArrowUp'); await p.keyboard.press('Enter'); await p.keyboard.press('KeyR'); await H.tick(p, 40); s = await H.st(p);
  ok(s.cg && s.cg.pt === 6 && s.cash === c3 - 10, 'point 6 set with $10 on Pass; reload');
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__games); s = await H.st(p); const lg = await p.evaluate(() => window.__games.CG.log);
  const backs = lg.filter(e => e[0] === 'land').reduce((t, e) => t + e[2], 0), won = s.cash === c3 + 10;
  ok(!s.cg && lg.some(e => e[0] === 'land') && (won ? backs === 10 : backs === 0) && (s.cash === c3 + 10 || s.cash === c3 - 10), 'reload with the point on: rolled out (' + lg.filter(e => e[0] === 'land').length + ' rolls), never refunded, paid once: ' + (won ? 'won' : 'lost') + ' ' + JSON.stringify(lg.slice(-2)));
  const cEnd = s.cash;
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__games); ok((await H.st(p)).cash === cEnd, 'second reload pays nothing more');
  await H.start(p);
  // ---------- daily cap
  await p.evaluate(() => { const D = window.__drive, o = D.casLoad(); o.day = new Date().toISOString().slice(0, 10); o.won = 50000; localStorage.setItem('dd-casino', JSON.stringify(o)); }); await H.cash(p, 5000);
  await H.goM(p, 'sl2'); await H.tick(p, 3); await p.keyboard.press('KeyF'); await H.tick(p, 1); await p.keyboard.press('Space'); await H.tick(p, 1); s = await H.st(p);
  ok(s.cash === 5000 && !s.cg && /Daily limit/.test(s.ph), 'cap reached: no spin, no charge: ' + s.ph);
  await p.keyboard.press('Escape'); await H.tick(p, 2);
  await p.evaluate(() => { const D = window.__drive, o = D.casLoad(); o.won = 49995; D.casLoad(); localStorage.setItem('dd-casino', JSON.stringify(o)); });
  await H.goM(p, 'sl2'); await H.tick(p, 3); await p.keyboard.press('KeyF'); await H.tick(p, 1); await fix(p, { rng: [cherry, cherry, cherry] }); await p.keyboard.press('Space'); await H.tick(p, 70); s = await H.st(p);
  ok(s.cash === 5090 && s.won === 50085, 'under the cap a spin plays, and a spin in the air still pays past the cap (won ' + s.won + ')');
  await p.keyboard.press('Space'); await H.tick(p, 2); s = await H.st(p); ok(s.cash === 5090 && /Daily limit/.test(s.ph), 'then bets close');
  await p.evaluate(() => { const D = window.__drive, o = D.casLoad(); o.day = '2000-01-01'; localStorage.setItem('dd-casino', JSON.stringify(o)); }); await p.keyboard.press('Space'); await H.tick(p, 2); s = await H.st(p);
  ok(s.cash === 5080 && s.won === -10, 'a new day resets the cap');
  await H.tick(p, 70); await p.keyboard.press('Escape'); await H.tick(p, 2); s = await H.st(p); ok(!s.on && !s.panel, 'Esc leaves');
  // leaving mid-spin pays the spin
  await H.goM(p, 'sl3'); await H.tick(p, 3); await p.keyboard.press('KeyF'); await H.tick(p, 1); await fix(p, { rng: stops }); c3 = (await H.st(p)).cash; await p.keyboard.press('Space'); await H.tick(p, 5); await p.keyboard.press('Escape'); await H.tick(p, 2); s = await H.st(p);
  ok(!s.on && !s.cg && s.cash === c3 - 10 + 10 * want, 'Esc mid-spin: the spin pays as it stands ' + s.cash);
  await H.tick(p, 80); ok((await H.st(p)).cash === s.cash, 'nothing pays later');
  ok(!(await H.st(p)).err && p.errs.length === 0, 'no errors ' + (await H.st(p)).err + p.errs.join(' ').slice(0, 400));
  await br.close(); H.done(); })();
