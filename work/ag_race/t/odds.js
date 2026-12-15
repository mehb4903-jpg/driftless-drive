// odds: rcOdds from the device-local win history (equal odds as the fallback, less the 10% cut); the panel shows them;
// a watcher bets on the NPCs of a one-human lobby; bets close half a second before the start (and once it has started);
// the winning NPC bet pays amount × odds once, the others lose; the history then counts that NPC's win.
const H = require('./mh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = await H.world(br, ['a', 'd']); const [A, D] = ['a', 'd'].map(t => W.get(t));
  const u = await D.evaluate(() => { const X = window.__race, o = X.rcLoad(), h0 = JSON.stringify(o.hist); o.hist = {}; const r = [];
    r.push(X.rcOdds(['P1', 'P2', 'P3', 'P4'], 'P2'));               // no history: 4 equal → 0.9 × 4 = 3.6
    r.push(X.rcOdds(['P1', 'P2'], 'P1'));                             // 0.9 × 2 = 1.8
    o.hist.PA = [3, 4]; o.hist.PB = [0, 4];                           // PA (3+1)/(4+2)=.667, PB 1/6=.167 → shares .8/.2
    r.push(X.rcOdds(['PA', 'PB'], 'PA'), X.rcOdds(['PA', 'PB'], 'PB'));
    o.hist.PA = [40, 40]; r.push(X.rcOdds(['PA', 'PB'], 'PA'));      // a heavy favourite still pays at least ×1.05
    r.push(X.rcOdds(['PA', 'PB'], 'nobody'));
    o.hist = JSON.parse(h0); X.rcSave(); return r; });
  console.log('odds', JSON.stringify(u));
  ok(u[0] === 3.6 && u[1] === 1.8, 'no history: equal odds less the cut (×3.60 of four, ×1.80 of two)', u);
  ok(u[2] === 1.12 && u[3] === 4.5, 'history PA 3/4, PB 0/4: ×1.12 and ×4.50', u);
  ok(u[4] === 1.05 && u[5] === 0, 'a sure thing floors at ×1.05; an unknown racer gets no odds', u);
  // A at the Dash start alone; D watches from up the road with some history for one NPC
  await H.toStart(A, 0, 0);
  await D.evaluate(() => { const X = window.__race, D = window.__drive; X.rcRoutes(); const q = X.rcAt(X.RCR[0], 600, 0); D.teleport(q[0], q[1], q[2]); });
  await W.step(5); const c0 = { a: (await H.st(A)).cash, d: (await H.st(D)).cash };
  ok(await A.evaluate(() => window.__race.rcStartLobby(0, 0)), 'A opens a $500 lobby'); await W.step(8);
  const nn = await D.evaluate(() => window.__race.rcField(window.__race.RC.T[0]).map(x => [x.id, x.nm]));
  ok(nn.length === 4 && nn.filter(x => /^npc:/.test(x[0])).length === 3, 'with one human in the lobby, the watcher can back A or one of three NPCs', nn);
  const fav = nn[1][1]; await D.evaluate(fav => { const o = window.__race.rcLoad(); o.hist[fav] = [5, 6]; window.__race.rcSave(); window.__race.RC.sig = ''; }, fav);
  await D.evaluate(() => document.getElementById('bRace').click()); await W.step(1);
  const shown = await D.evaluate(() => [...document.querySelectorAll('#rcPan .rcB.bet')].map(b => b.textContent));
  const want = await D.evaluate(nn => nn.map(x => window.__race.rcOdds(nn.map(y => y[1]), x[1])), nn);
  console.log('shown', JSON.stringify(shown), JSON.stringify(want));
  ok(shown.length === 4 && shown.every((t, i) => t.endsWith('×' + want[i].toFixed(2))) && want[1] < want[2], 'the panel shows each racer\'s odds; the NPC with wins (' + fav + ') is the shorter price', shown);
  await H.shot(D, 'odds-panel.png'); await D.keyboard.press('Escape');
  const bets = []; for (const [id] of nn.slice(1)) bets.push(await D.evaluate(id => { const b = window.__race.rcBet(0, id, 1000); return b && { on: b.on, odds: b.odds }; }, id));
  ok(bets.every(Boolean), 'D bets $1,000 on each NPC', bets);
  // close to the green light: refused at 0.5 s or less
  let tl = 99; for (let i = 0; i < 400; i++) { await W.step(1, 0.1); tl = await D.evaluate(() => window.__race.RC.T[0].s.ph === 0 ? window.__race.RC.T[0].s.tl : -1); if (tl <= 0.5) break; }
  const late = await D.evaluate(() => !!window.__race.rcBet(0, 'a', 100)); console.log('tl at the late bet', tl);
  ok(!late, 'a bet in the last half second (or after the start) is refused');
  let s; for (let i = 0; i < 40; i++) { await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st)); if (s.every(x => x.T[0].ph === 1)) break; }
  ok(s[0].ent && s[0].ent.solo === 1 && s[1].bets.length === 3 && s[1].bets.every(b => b.go === 1), 'A races the NPCs solo; D\'s NPC bets stand and are marked as started');
  ok(!(await D.evaluate(() => !!window.__race.rcBet(0, 'a', 100))), 'no bets once the race is running');
  await A.evaluate(() => { window.__race.RC.auto = 12; });   // A is slow: an NPC wins
  for (let i = 0; i < 300; i++) { await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st)); if (s.every(x => x.done.length)) break; }
  await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st));
  const v = s[1].done[0][1]; console.log('result', JSON.stringify(s.map(x => x.done)));
  ok(/^npc:/.test(v[0]) && JSON.stringify(s[0].done[0][1]) === JSON.stringify(v), 'an NPC wins, both pages agree', v);
  const w = bets.find(b => b.on === v[0]), dd = s[1].cash - c0.d;
  ok(dd === -3000 + Math.round(1000 * w.odds), 'the winning NPC bet pays $1,000 × ' + w.odds + '; the other two lose', dd);
  ok(!s[1].bets.length, 'every bet is closed');
  await W.step(30, 0.1); const s2 = await Promise.all(W.P.map(H.st)); ok(s2[1].cash === s[1].cash, 'nothing pays twice');
  const wn = nn.find(x => x[0] === v[0])[1]; ok(s2[1].hist[wn] && s2[1].hist[wn][0] >= 1, 'D\'s history counts ' + wn + '\'s win', s2[1].hist);
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5)); await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
