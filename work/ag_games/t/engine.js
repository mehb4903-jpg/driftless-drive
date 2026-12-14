// engine: slots paytable + exact RTP + Monte Carlo through the real spin path; video poker ranks over all 2,598,960 hands + 9/6 return of known hands; craps exact edges
const H = require('./h.js'), ok = H.ok;
(async () => { const br = await H.browser(), p = await H.page(br);
  // ---- slots
  const sl = await p.evaluate(() => { const G = window.__games, N = G.SLSTRIP.length, cnt = new Array(7).fill(0); for (const k of G.SLSTRIP) cnt[k]++; let tot = 0, hit = 0;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) for (let c = 0; c < N; c++) { const m = G.slPay(G.slSyms([a, b, c])); tot += m; if (m) hit++; }
    const P = s => G.slPay(s); return { N, cnt, rtp: tot / N ** 3, hit: hit / N ** 3, t: [P([0, 0, 0]), P([1, 1, 1]), P([2, 2, 2]), P([3, 3, 3]), P([4, 4, 4]), P([5, 5, 5]), P([5, 5, 2]), P([5, 6, 6]), P([0, 1, 1]), P([0, 0, 1]), P([6, 6, 6]), P([2, 3, 4]), P([5, 2, 5])] }; });
  ok(sl.N === 23 && JSON.stringify(sl.cnt) === '[1,2,3,4,4,4,5]', 'reel strip: 23 stops with weights 1,2,3,4,4,4,5 ' + sl.cnt);
  ok(JSON.stringify(sl.t) === JSON.stringify([200, 50, 25, 15, 10, 10, 4, 1, 5, 5, 0, 0, 4]), 'paytable ' + sl.t);
  ok(Math.abs(sl.rtp - 0.9522) < 0.0005, 'exact RTP 95.2% over 12,167 stop triples: ' + sl.rtp.toFixed(5) + ' hit ' + sl.hit.toFixed(3));
  const mc = await p.evaluate(async () => { const D = window.__drive, G = window.__games; D.DTMAX.paused = true; document.getElementById('go').click(); for (let i = 0; i < 5; i++) D.tick(1 / 30); if (!D.foot()) D.getOut(true);
    G.cgSit(G.CGM.find(m => m.g === 'sl')); G.CG.bet.sl = 10; let bet = 0, back = 0, bad = 0;
    for (let i = 0; i < 40000; i++) { D.MONEY.v = 1000; localStorage.removeItem('dd-casino'); const r = D.casLoad(); r.won = 0; if (!G.slSpin()) { bad++; continue; } G.CG.an = null; const m0 = D.MONEY.v; G.slLand(); bet += 10; back += D.MONEY.v - m0; }
    D.casLeave(); return { rtp: back / bet, bad }; });
  ok(mc.bad === 0 && Math.abs(mc.rtp - 0.952) < 0.04, 'Monte Carlo 40,000 spins through slSpin/slLand: return ' + mc.rtp.toFixed(4));
  // ---- video poker
  const vp = await p.evaluate(() => { const G = window.__games, n = new Array(10).fill(0), c = [0, 0, 0, 0, 0];
    for (c[0] = 0; c[0] < 48; c[0]++) for (c[1] = c[0] + 1; c[1] < 49; c[1]++) for (c[2] = c[1] + 1; c[2] < 50; c[2]++) for (c[3] = c[2] + 1; c[3] < 51; c[3]++) for (c[4] = c[3] + 1; c[4] < 52; c[4]++) n[G.vpRank(c)]++;
    const d = G.vpDeck(12345), H = G.vpHand(12345, 0b10101); return { n, pay: G.VPPAY, deckOk: d.length === 52 && new Set(d).size === 52, held: H.fin[0] === d[0] && H.fin[2] === d[2] && H.fin[4] === d[4] && H.fin[1] === d[5] && H.fin[3] === d[6],
      dist: (() => { const k = new Set(); for (let s = 1; s < 200; s++) k.add(G.vpDeck(s)[0]); return k.size; })(),
      ex: [G.vpRank([0, 9, 10, 11, 12]), G.vpRank([13 + 8, 13 + 9, 13 + 10, 13 + 11, 13 + 12]), G.vpRank([10, 23, 2, 5, 33]), G.vpRank([9, 22, 2, 5, 33]), G.vpRank([0, 13, 26, 1, 14]), G.vpRank([0, 14, 28, 42, 4]), G.vpRank([0, 2, 4, 6, 9]), G.vpRank([13, 1, 2, 3, 4])] }; });
  const want = [4, 36, 624, 3744, 5108, 10200, 54912, 123552, 337920]; ok(JSON.stringify(vp.n.slice(0, 9)) === JSON.stringify(want) && vp.n.reduce((a, b) => a + b) === 2598960, 'hand ranks over all 2,598,960 hands: ' + vp.n.join(','));
  ok(JSON.stringify(vp.pay) === '[800,50,25,9,6,4,3,2,1,0]', '9/6 paytable 800/50/25/9/6/4/3/2/1');
  ok(JSON.stringify(vp.ex) === '[0,1,8,9,3,5,4,5]', 'examples: royal, SF, JJ pays, TT no, FH, wheel straight A-5, flush, straight ' + vp.ex);
  ok(vp.deckOk && vp.held && vp.dist > 40, 'deck is a 52-card permutation; held cards stay, replacements come in order');
  const dealEV = vp.n.slice(0, 9).reduce((t, k, i) => t + k * vp.pay[i], 0) / 2598960; ok(Math.abs(dealEV - 875504 / 2598960) < 1e-12, 'standing on the dealt hand returns exactly 875504/2598960 = ' + dealEV.toFixed(4));
  // ---- craps (exact)
  const cr = await p.evaluate(() => { const G = window.__games, ways = s => 6 - Math.abs(s - 7), net = (pt, B, a, b) => { const R = G.crResolve(pt, B, a, b); const sb = x => x.P + x.D + x.F + x.O; return { n: R.back + sb(R.B) - sb(B), R }; };
    const line = k => { let ev = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) { const B = { P: 0, D: 0, F: 0, O: 0 }; B[k] = 1; const { n, R } = net(0, B, a, b); if (!R.pt) { ev += n / 36; continue; }
      const pw = ways(R.pt), p7 = 6, w = net(R.pt, R.B, R.pt - 1 > 6 ? 6 : 1, R.pt - 1 > 6 ? R.pt - 6 : R.pt - 1), l = net(R.pt, R.B, 3, 4); ev += (pw * w.n + p7 * l.n) / (pw + p7) / 36; } return ev; };
    let field = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) field += net(0, { P: 0, D: 0, F: 1, O: 0 }, a, b).n / 36;
    let odds = 0; for (const pt of [4, 5, 6, 8, 9, 10]) { const B = { P: 10, D: 0, F: 0, O: 10 }, w = net(pt, B, pt > 7 ? 6 : 1, pt > 7 ? pt - 6 : pt - 1), l = net(pt, B, 3, 4); odds += Math.abs(ways(pt) * (w.n - 10) + 6 * (l.n + 10)); }   /* the odds part alone (pass part removed) */
    const t = [G.crResolve(0, { P: 10, D: 0, F: 0, O: 0 }, 3, 4), G.crResolve(0, { P: 10, D: 10, F: 0, O: 0 }, 6, 6), G.crResolve(0, { P: 0, D: 10, F: 0, O: 0 }, 1, 2), G.crResolve(0, { P: 10, D: 0, F: 0, O: 0 }, 2, 2), G.crResolve(4, { P: 10, D: 0, F: 0, O: 20 }, 2, 2), G.crResolve(6, { P: 10, D: 10, F: 0, O: 20 }, 3, 4), G.crResolve(5, { P: 10, D: 0, F: 10, O: 0 }, 6, 6), G.crResolve(5, { P: 0, D: 0, F: 10, O: 0 }, 1, 1), G.crResolve(5, { P: 0, D: 0, F: 10, O: 0 }, 3, 3)];
    return { pass: line('P'), dp: line('D'), field, odds, t: t.map(r => [r.back, r.pt, r.B.P, r.B.D, r.B.F, r.B.O].join('/')) }; });
  ok(Math.abs(cr.pass + 7 / 495) < 1e-9, 'Pass edge exact 1.414%: ' + (cr.pass * 100).toFixed(4) + '%');
  ok(Math.abs(cr.dp + 3 / 220) < 1e-9, "Don't Pass (bar 12) edge exact 1.364%: " + (cr.dp * 100).toFixed(4) + '%');
  ok(Math.abs(cr.field + 1 / 36) < 1e-9, 'Field (2 pays 2:1, 12 pays 3:1) edge 2.778%: ' + (cr.field * 100).toFixed(4) + '%');
  ok(cr.odds < 1e-9, 'Pass odds pay true odds (0 edge)');
  ok(JSON.stringify(cr.t) === JSON.stringify(['10/0/10/0/0/0', '0/0/0/10/0/0', '10/0/0/10/0/0', '0/4/10/0/0/0', '70/0/10/0/0/0', '10/0/0/10/0/0', '30/5/10/0/10/0', '20/5/0/0/10/0', '0/5/0/0/0/0']), 'craps cases: 7 wins, 12 pushes DP, 3 pays DP, point 4 set, 4 made with $20 odds pays 10+20+40, seven out, field 12 3:1, field 2 2:1, field 6 loses ' + cr.t.join(' '));
  ok(p.errs.length === 0, 'no page errors ' + p.errs.join(' ').slice(0, 300));
  await br.close(); H.done(); })();
