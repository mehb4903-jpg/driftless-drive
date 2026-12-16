// pots and bets, paid once: bets only in the 90 min before a round opens, $5,000 a round, the stake leaves once; the winning bet pays stake × odds once,
// a losing one nothing; a reload and repeated settles pay nothing again; the week: five wins (125 pts) beat the pros' table -> $600,000 + the GP Trophy
// car once by week id (the garage card unlocks); a reload, a second settle and a later week pay nothing again; P2/P3/no-points weeks pay the right amount;
// a week older than 4 weeks is never paid; a clock moved back 2 min behind the ledger moves no money.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearGp(p); await H.setCash(p, 100000); const K = H.K0;
  const bet = (on, amt) => p.evaluate(([on, amt]) => window.__gp.gxBet(on, amt), [on, amt]);
  await H.setT(p, K * H.SLOT - 100 * 60000); let r = await bet(0, 1000); ok(!r.ok && /90 min/.test(r.why), 'bets closed 100 min before (' + r.why + ')');
  await H.setT(p, K * H.SLOT - 30 * 60000); const f = await p.evaluate(k => window.__gp.gxField(k).map(q => q.j), K), od = await p.evaluate(k => window.__gp.gxOdds(k), K), win = f[0], lose = f[5];
  r = await bet(win, 2500); const r2 = await bet(lose, 2500); const r3 = await bet(lose, 500);
  ok(r.ok && r2.ok && !r3.ok && /capped/.test(r3.why) && (await H.cash(p)) === 95000, 'two $2,500 bets taken, a third refused at the $5,000 cap; cash $95,000', [r, r2, r3]);
  await H.setT(p, K * H.SLOT + 1000); r = await bet(win, 500); ok(!r.ok, 'bets close when the round opens');
  await H.settle(p); ok((await H.cash(p)) === 95000, 'nothing paid before the round settles');
  await H.setT(p, K * H.SLOT + 36 * 60000 + 1000); await H.settle(p); const want = 95000 + Math.round(2500 * od[win]); const c1 = await H.cash(p); let R = await H.rd(p);
  ok(c1 === want && !R.bets.length && R.paid.filter(x => x.startsWith('b:')).length === 2, 'the winning bet pays 2,500 × ' + od[win] + ' once, the losing one nothing (' + c1 + ')', [c1, want]);
  await H.settle(p); await H.reload(p); await H.tick(p, 30); await H.settle(p); ok((await H.cash(p)) === c1, 'a reload and more settles pay no bet again');
  // the week
  const w = await p.evaluate(k => window.__gp.gxWkOfK(k), K), k0 = await p.evaluate(w => window.__gp.gxK(window.__gp.gxWkStart(w)), w);
  const pro = await p.evaluate(w => window.__gp.gxProTable(w, window.__gp.gxWkStart(w + 1)).sort(window.__gp.gxCmp).map(t => t.pts), w); console.log('pros final', JSON.stringify(pro));
  await H.seedRes(p, [0, 1, 2, 3, 4].map(i => [k0 + 2 + i, 1, 25, 40000, 110000]));
  await H.setT(p, (w + 1) * 7 * 24 * 3600000 + 4 * 24 * 3600000 - 60000); await H.settle(p); ok((await H.cash(p)) === c1, 'the week is not paid before it ends');
  const unl0 = await p.evaluate(() => !!JSON.parse(localStorage.getItem('dd-unlock') || '{}').gptrophy);
  await H.setT(p, (w + 1) * 7 * 24 * 3600000 + 4 * 24 * 3600000 + 60000); await H.settle(p); await H.tick(p, 3); const c2 = await H.cash(p); R = await H.rd(p);
  const unl = await p.evaluate(() => [!!JSON.parse(localStorage.getItem('dd-unlock') || '{}').gptrophy, document.getElementById('car-gptrophy').classList.contains('locked')]);
  ok(!unl0 && c2 === c1 + 600000 && R.paid.includes('w:' + w) && R.wp.some(x => x[0] === w && x[1] === 1 && x[2] === 600000) && unl[0] && !unl[1], 'champion: $600,000 once + the GP Trophy unlocked, the garage card opens', [c2, R.wp, unl]);
  await H.settle(p); await H.reload(p); await H.tick(p, 30); await H.settle(p); await H.setT(p, (w + 2) * 7 * 24 * 3600000 + 4 * 24 * 3600000 + 60000); await H.settle(p);
  ok((await H.cash(p)) === c2, 'a reload, a second settle and the next week pay the championship nothing again');
  await p.evaluate(() => { document.getElementById('car-gptrophy').click(); }); await H.tick(p, 3); ok((await p.evaluate(() => window.__drive.car())) === 'gptrophy', 'the trophy can be picked in the garage');
  await H.reload(p); await H.tick(p, 3);
  ok(await p.evaluate(() => window.__gp.GXS.card && !window.__gp.GXS.card.classList.contains('locked')), 'after a reload the trophy card stays unlocked (a reload starts in the Coupe, as for any car the base boots before)');
  // P2, P3, nothing, too old, clock back
  const wk = async (pts, ago, label, wantPay) => { await H.clearGp(p); const now = await p.evaluate(() => Date.now()), cw = await p.evaluate(t => window.__gp.gxWk(t), now), ww = cw - ago, kk = await p.evaluate(w => window.__gp.gxK(window.__gp.gxWkStart(w)), ww);
    await H.seedRes(p, pts.map((x, i) => [kk + 3 + i, x ? window_pos(x) : 0, x, 0, 110000])); const c = await H.cash(p); await H.settle(p); const d = (await H.cash(p)) - c; const RR = await H.rd(p);
    ok(d === wantPay, label + ': paid ' + d, RR.wp); };
  const window_pos = x => [25, 18, 15, 12, 10, 8, 6, 4, 2, 1].indexOf(x) + 1;
  const tb = await p.evaluate(w => { const G = window.__gp, now = Date.now(), cw = G.gxWk(now) - 1; return G.gxProTable(cw, G.gxWkStart(cw + 1)).sort(G.gxCmp).map(t => [t.pts, t.best]); }); console.log('last week pros', JSON.stringify(tb));
  const p1 = tb[0][0], p2 = tb[1][0], p3 = tb[2][0]; const mk = target => { const L = []; let left = target; for (const v of [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]) while (left >= v && L.length < 5) { L.push(v); left -= v; } return left ? null : L; };
  let L2 = null; for (let t = p1 - 1; t > p2 && !L2; t--) L2 = mk(t); if (L2) await wk(L2, 1, 'P2 week (' + L2.join('+') + ')', 250000);
  let L0 = [1]; await wk(L0, 1, 'a week with 1 point (no podium)', 0);
  await wk([25, 25, 25, 25, 25], 6, 'a winning week more than 4 weeks old', 0);
  await H.clearGp(p); await p.evaluate(() => { const R = window.__gp.gxRd(); R.seen = Date.now() + 10 * 60000; window.__gp.gxWr(R); }); const now = await p.evaluate(() => Date.now());
  const kk = await p.evaluate(t => window.__gp.gxK(window.__gp.gxWkStart(window.__gp.gxWk(t) - 1)), now); await H.seedRes(p, [[kk + 3, 1, 25, 0, 1]]); const c3 = await H.cash(p); const sr = await H.settle(p);
  ok((await H.cash(p)) === c3 && sr.why === 'clock', 'a clock 10 min behind the ledger moves no money', sr);
  // the weekly bet cap ($25,000) and the odds cap (x10): what a player who reads the seeded results could take from bets is bounded each week
  { await H.clearGp(p); await H.setCash(p, 500000); const kw = await p.evaluate(t => window.__gp.gxK(window.__gp.gxWkStart(window.__gp.gxWk(t) + 2)) + 5, now); const R = [];
    for (let i = 0; i < 6; i++) { await H.setT(p, (kw + i) * H.SLOT - 30 * 60000); R.push(await bet(0, 5000)); await H.settle(p); }
    const om = await p.evaluate(k => Math.max(...Array.from({ length: 84 }, (_, i) => Math.max(...window.__gp.gxOdds(k + i * 7)))), kw);
    ok(R.slice(0, 5).every(r => r.ok) && !R[5].ok && /a week/.test(R[5].why), 'five $5,000 bets in a week, the sixth refused (' + R[5].why + ')', R.map(r => r.ok));
    const nk = await p.evaluate(t => window.__gp.gxK(window.__gp.gxWkStart(window.__gp.gxWk(t) + 3)) + 2, now); await H.setT(p, nk * H.SLOT - 30 * 60000); const rn = await bet(0, 5000);
    ok(rn.ok && om <= 10, 'the next week takes bets again; odds never above x10 (max ' + om + ')', rn); }
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
