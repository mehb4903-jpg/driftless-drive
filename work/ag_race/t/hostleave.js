// hostleave: (1) the host closes the page mid-countdown: B's fee and D's bet are refunded once. (2) The host closes the page mid-race: a racer takes
// the race over (epoch + 1), it finishes, only the winner is paid, once, from all three fees (the host's stays in the pot); D's bet is settled once.
const H = require('./mh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = await H.world(br, ['a', 'b', 'd']); let [A, B, D] = ['a', 'b', 'd'].map(t => W.get(t));
  await H.toStart(A, 0, 0); await H.toStart(B, 0, 1); await W.step(3);
  let c0 = {}; for (const p of W.P) c0[p.tag] = (await H.st(p)).cash;
  await A.evaluate(() => window.__race.rcStartLobby(0, 0)); await W.step(5); await B.evaluate(() => window.__race.rcJoin(0)); await W.step(12);
  ok(!!(await D.evaluate(() => window.__race.rcBet(0, 'b', 500))), 'D bets $500 on B in the lobby');
  await W.step(30, 0.1); let s = await Promise.all(W.P.map(H.st)); ok(s[1].T[0].tl > 8 && s[1].T[0].tl < 18 && s[1].ent, 'mid-countdown, B is in (' + s[1].T[0].tl + ' s left)');
  await W.drop('a'); for (let i = 0; i < 10; i++) await W.step(5, 0.1);
  s = await Promise.all(W.P.map(H.st)); console.log(JSON.stringify(s.map(x => [x.id, x.T[0].ph, x.done, x.cash])));
  ok(s.every(x => x.done.some(q => q[1] === 'ab')), 'B and D see the lobby called off');
  ok(s[0].cash === c0.b && !s[0].ent && s[1].cash === c0.d && !s[1].bets.length, 'B\'s $500 fee and D\'s $500 bet are refunded', { b: s[0].cash - c0.b, d: s[1].cash - c0.d });
  await W.step(40, 0.1); const s1 = await Promise.all(W.P.map(H.st)); ok(s1.every((x, i) => x.cash === s[i].cash), 'refunded once (no second refund)');
  // (2) mid-race: B hosts, C and E join, D bets on C
  for (const t of ['c', 'e']) { const p = await W.add(t); await H.prep(p, 100000); }
  const [C, E] = ['c', 'e'].map(t => W.get(t));
  await H.toStart(B, 0, 0); await H.toStart(C, 0, 1); await H.toStart(E, 0, 2); await W.step(5);
  c0 = {}; for (const p of W.P) c0[p.tag] = (await H.st(p)).cash;
  ok(await B.evaluate(() => window.__race.rcStartLobby(0, 1)), 'B opens a new $2,000 lobby'); await W.step(5);
  await C.evaluate(() => window.__race.rcJoin(0)); await E.evaluate(() => window.__race.rcJoin(0)); await W.step(12);
  ok(!!(await D.evaluate(() => window.__race.rcBet(0, 'c', 1000))), 'D bets $1,000 on C');
  for (let i = 0; i < 40; i++) { await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st)); if (s.every(x => x.T[0].ph === 1)) break; }
  ok(s.every(x => x.T[0].ph === 1 && x.T[0].ent.join() === 'b,c,e'), 'the race is on with b, c, e');
  for (const [p, v] of [[B, 30], [C, 28], [E, 25]]) await p.evaluate(v => { window.__race.RC.auto = v; }, v);
  await W.step(60, 0.1); const e0 = (await H.st(C)).T[0].e;
  await W.drop('b');
  for (let i = 0; i < 200; i++) { await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st)); if (s.every(x => x.done.length >= 2)) break; }
  await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st));
  console.log(JSON.stringify(s.map(x => [x.id, x.T[0].host, x.T[0].e, x.done, x.T[0].res, x.cash - c0[x.id]])));
  const hosts = s.map(x => x.T[0].host); ok(hosts.filter(h => h === 'me').length === 1 && s.find(x => x.T[0].host === 'me').T[0].e > e0, 'one racer took the race over with a higher epoch', hosts);
  const last = s.map(x => JSON.stringify(x.done[x.done.length - 1][1])); ok(new Set(last).size === 1 && JSON.parse(last[0]).join() === 'c,e', 'every page agrees: c, e (b left: DNF)', last);
  const d = {}; for (const x of s) d[x.id] = x.cash - c0[x.id];
  ok(d.c === -2000 + 5400 && d.e === -2000, 'C wins the pot of all three fees less 10% ($5,400); E pays its fee', d);
  ok(d.d === 1700, 'D\'s $1,000 on C pays ×2.70 = $2,700', d.d);
  ok(-2000 + d.c + d.e === -600, 'with B\'s lost fee the three racers lose exactly the 10% cut: nothing minted');
  await W.step(40, 0.1); const s2 = await Promise.all(W.P.map(H.st)); ok(s2.every((x, i) => x.cash === s[i].cash), 'paid once');
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5)); await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
