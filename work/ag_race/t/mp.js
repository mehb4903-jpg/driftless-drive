// mp: A hosts a $2,000 Downtown Dash lobby, B joins from the panel, C joins, D (a watcher elsewhere) bets $1,000 on B from the Races menu.
// All four pages agree on the order; only the winner is paid, once, the pot (3 fees less 10%); the fees balance; D's bet pays at the odds it was given.
const H = require('./mh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = await H.world(br, ['a', 'b', 'c', 'd']); const [A, B, C, D] = ['a', 'b', 'c', 'd'].map(t => W.get(t));
  for (const [i, p] of [A, B, C].entries()) await H.toStart(p, 0, i);
  await D.evaluate(() => { const X = window.__race, D = window.__drive; X.rcRoutes(); const q = X.rcAt(X.RCR[0], 600, 0); D.teleport(q[0], q[1], q[2]); });
  await W.step(5); const c0 = {}; for (const p of W.P) c0[p.tag] = (await H.st(p)).cash;
  ok(await A.evaluate(() => window.__race.rcStartLobby(0, 1)), 'A opens a $2,000 lobby'); await W.step(6);
  // B joins from the panel (F, then the Join button)
  await B.keyboard.press('KeyF'); await W.step(1); const bb = await B.evaluate(() => [...document.querySelectorAll('#rcPan button')].map(b => b.textContent));
  ok(bb.some(t => /^Join · \$2,000$/.test(t)), 'B sees Join · $2,000', bb);
  await B.evaluate(() => [...document.querySelectorAll('#rcPan button')].find(b => /^Join/.test(b.textContent)).click()); await B.keyboard.press('Escape');
  ok(await C.evaluate(() => window.__race.rcJoin(0)), 'C joins'); await W.step(6);
  let s = await Promise.all(W.P.map(H.st)); console.log('lobby', JSON.stringify(s.map(x => [x.id, x.T[0].host, x.T[0].ph, x.T[0].ent, x.T[0].tl])));
  ok(s.every(x => JSON.stringify(x.T[0].ent) === JSON.stringify(['a', 'b', 'c'])), 'every page sees entrants a, b, c');
  ok(s[1].ent && s[2].ent && s[1].cash === c0.b - 2000 && s[2].cash === c0.c - 2000, 'B and C paid their fees');
  // D bets from the Races menu
  await D.evaluate(() => document.getElementById('bRace').click()); await W.step(1);
  const db = await D.evaluate(() => [...document.querySelectorAll('#rcPan .rcB.bet')].map(b => b.textContent));
  ok(db.length === 3 && db.every(t => /×2\.70$/.test(t)), 'D sees the three racers at equal odds ×2.70 (no history)', db);
  await D.evaluate(() => { window.__race.RC.bi = 2; window.__race.RC.sig = ''; }); await W.step(1);
  await D.evaluate(() => [...document.querySelectorAll('#rcPan .rcB.bet')].find(b => /^PB/.test(b.textContent)).click()); await D.keyboard.press('Escape');
  s = await Promise.all(W.P.map(H.st)); ok(s[3].bets.length === 1 && s[3].bets[0].amt === 1000 && s[3].bets[0].on === 'b' && s[3].cash === c0.d - 1000, 'D has $1,000 on B', s[3].bets);
  ok(!(await A.evaluate(() => !!window.__race.rcBet(0, 'b', 100))), 'an entrant cannot bet on its own race');
  ok(!(await D.evaluate(() => !!window.__race.rcBet(0, 'b', 9500))), 'the $10,000 cap per race holds');
  // to the lock and the green light
  for (let i = 0; i < 40; i++) { await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st)); if (s.every(x => x.T[0].ph === 1)) break; }
  ok(s.slice(0, 3).every(x => x.ent && x.ent.lk === 1 && x.ent.solo === 0), 'all three are locked in (not solo)');
  ok(s.every(x => x.T[0].ph === 1 && x.T[0].lk === 1), 'every page sees the race running');
  ok(!(await D.evaluate(() => !!window.__race.rcBet(0, 'a', 100))), 'bets are closed once the race starts');
  await W.step(3, 0.1);
  for (const [p, v] of [[A, 25], [B, 30], [C, 27]]) await p.evaluate(v => { window.__race.RC.auto = v; }, v);
  for (let i = 0; i < 200; i++) { await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st)); if (s.every(x => x.done.length)) break; }
  await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st));
  console.log('done', JSON.stringify(s.map(x => [x.id, x.done, x.T[0].res, x.T[0].rej])));
  const ord = s.map(x => JSON.stringify(x.done.find(q => q[0] === s[0].done[0][0])));
  ok(new Set(ord).size === 1 && JSON.parse(ord[0])[1].join() === 'b,c,a', 'all four pages agree: b, c, a', ord);
  const d = {}; for (const x of s) d[x.id] = x.cash - c0[x.id]; console.log('cash changes', JSON.stringify(d));
  ok(d.b === -2000 + 5400 && d.a === -2000 && d.c === -2000, 'only B is paid: the pot 3 × $2,000 less 10% = $5,400');
  ok(H.sum([d.a, d.b, d.c]) === -600, 'the fees balance: the racers lose exactly the 10% house cut, nothing is minted');
  ok(d.d === -1000 + 2700, 'D\'s $1,000 on B pays $2,700 (×2.70)');
  ok(s.slice(0, 3).every(x => x.res) && !s[3].res, 'racers get the results screen, the watcher does not');
  ok(s.every(x => !x.ent && !x.bets.length), 'every entry and bet is closed');
  await W.step(30, 0.1); const s2 = await Promise.all(W.P.map(H.st)); ok(s2.every((x, i) => x.cash === s[i].cash), 'nothing pays twice');
  ok(s2.every(x => x.hist.PB && x.hist.PB[0] === 1 && x.hist.PA[1] === 1), 'every page counts B\'s win in its history');
  await H.shot(B, 'mp-b-results.png');
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => window.__presMax))); console.log('presence max', JSON.stringify(pm)); ok(pm.every(v => v < 4096), 'presence stays under 4 KiB');
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5)); await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
