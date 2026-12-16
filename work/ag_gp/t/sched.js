// schedule and the seeded field: weeks start Monday 00:00 UTC, a round every 2 h (84 a week), open 30 min; two devices (one in another time zone) agree on the
// field, the odds, the nominated rounds and the pros' table; the field is competitive (no pro wins most rounds; pros' best-5 totals spread); bet window;
// tie-ins: billboard faces (live / countdown / none, never over a player's ad), the food truck's Grand Prix crowd, the stands' race crowd and the billboard
// sponsor premium (bzBonus) only while a round is open.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A');
  const s = await p.evaluate(() => { const G = window.__gp, mon = Date.UTC(2026, 0, 5), w = G.gxWk(mon), k1 = G.gxK(mon);
    return { wStart: G.gxWkStart(w) === mon, prevSun: G.gxWk(mon - 1) === w - 1, no1: G.gxNo(k1), no84: G.gxNo(k1 + 83), next: G.gxNo(k1 + 84), wk84: G.gxWkOfK(k1 + 83) === w,
      open: [G.gxOpen(mon), G.gxOpen(mon + 29 * 60000), G.gxOpen(mon + 30 * 60000), G.gxOpen(mon + 119 * 60000), G.gxOpen(mon + 120 * 60000)], day: new Date(mon).getUTCDay() }; });
  ok(s.wStart && s.prevSun && s.day === 1 && s.no1 === 1 && s.no84 === 84 && s.next === 1 && s.wk84, 'weeks start Monday 00:00 UTC; rounds 1..84', s);
  ok(JSON.stringify(s.open) === '[true,true,false,false,true]', 'each round is open for its first 30 minutes', s.open);
  const sig = q => q.evaluate(k => { const G = window.__gp, w = G.gxWkOfK(k); return JSON.stringify([G.gxField(k).map(f => [f.j, f.t]), G.gxOdds(k), G.GXPRO.map((x, j) => G.gxNom(w, j)), G.gxProTable(w, G.gxWkStart(w + 1)).map(t => t.pts)]); }, H.K0);
  const ctxB = await H.ctxNew(br, { ctx: { timezoneId: 'Pacific/Auckland', locale: 'de-DE' } }); const B = await H.pageIn(ctxB, 'B'); await H.start(B, H.VT0);
  const sa = await sig(p), sb = await sig(B); ok(sa === sb && sa.length > 100, 'a second device in another time zone and locale computes the same field, odds, nominations and table');
  const st = await p.evaluate(k => { const G = window.__gp, wins = new Array(10).fill(0); for (let i = 0; i < 420; i++) wins[G.gxField(k + i)[0].j]++;
    const tops = []; for (let w = G.gxWkOfK(k); tops.length < 6; w++) { const t = G.gxProTable(w, G.gxWkStart(w + 1)).sort(G.gxCmp); tops.push([t[0].pts, t[2].pts, t[9].pts]); }
    const od = G.gxOdds(k); return { wins, tops, od, t: G.gxField(k).map(f => f.t) }; }, H.K0);
  console.log('wins over 420 rounds', JSON.stringify(st.wins), 'week tops [P1,P3,P10]', JSON.stringify(st.tops), 'odds', JSON.stringify(st.od), 'times', JSON.stringify(st.t));
  ok(Math.max(...st.wins) < 420 * 0.45 && st.wins.filter(x => x > 0).length >= 6, 'no pro wins most rounds; at least 6 pros win some', st.wins);
  ok(st.tops.every(t => t[0] >= 70 && t[0] <= 125 && t[2] < t[0]), 'the weekly winning pro total is 70..125 points (beatable with 5 good rounds)', st.tops);
  ok(st.od.every(o => o >= 1.05 && o <= 20) && st.t.every(t => t > 100000 && t < 150000), 'odds within 1.05..20, pro times 100..150 s');
  const bw = await p.evaluate(k => { const G = window.__gp, a = k * G.GXSLOT; return [G.gxBetRound(a - 91 * 60000), G.gxBetRound(a - 89 * 60000), G.gxBetRound(a - 1000), G.gxBetRound(a + 1000)]; }, H.K0);
  ok(bw[0] < 0 && bw[1] === H.K0 && bw[2] === H.K0 && bw[3] !== H.K0, 'bets on a round open 90 min before it and close when it opens', bw);
  // billboards
  const bd = await p.evaluate(k => { const G = window.__gp, M = window.__mall2, B0 = M.MLB[0], S = window.__biz.bzState(), R = M.mlRd(), a = k * G.GXSLOT;
    const at = t => M.mlBoardText(B0, t, S, R); const live = at(a + 60000), soon = at(a - 45 * 60000), off = at(a - 60 * 60000);
    M.ML.live.set(0, { tx: 'Joes Diner', nm: 'x' }); const pl = at(a + 60000); M.ML.live.delete(0); return { live, soon, off, pl }; }, H.K0);
  ok(/COAST GRAND PRIX/.test(bd.live.t1) && /LIVE/.test(bd.live.t2) && /IN 45 MIN/.test(bd.soon.t2) && !/GRAND PRIX/.test(bd.off.t1) && /JOES/.test(bd.pl.t1), 'boards: live, countdown, normal ads otherwise, a player ad is never covered', bd);
  // food truck crowd
  const fc = await p.evaluate(k => { const G = window.__gp, T = window.__truck, e = G.gxEnds()[0], a = k * G.GXSLOT; window.__vt = a + 60000; const on = T.ftCrowd(e[0] + 30, e[1]); window.__vt = a + 40 * 60000; const off = T.ftCrowd(e[0] + 30, e[1]); return { on, off }; }, H.K0);
  ok(fc.on.why.includes('Grand Prix crowd') && fc.on.m >= fc.off.m + 1.4 && !fc.off.why.includes('Grand Prix crowd'), 'the food truck draws a Grand Prix crowd at the start only while a round is open', fc);
  // stands and billboards: live bonus only while open
  await H.setT(p, H.VT0); await H.setCash(p, 500000); await p.evaluate(() => { window.__biz.bzBuy('dog_beach'); window.__mall2.mlBoardBuy('bb_s1'); });
  const bn = () => p.evaluate(() => { const L = window.__biz.bzLocal().b; return [(L.dog_beach || {}).bn || 0, (L.bb_s1 || {}).bn || 0]; });
  await H.setT(p, (H.K0 - 1) * H.SLOT + 40 * 60000); await H.tick(p, 4); await H.tick(p, 30, 1); const b0 = await bn();
  await H.setT(p, H.K0 * H.SLOT + 60000); await H.tick(p, 4); await H.tick(p, 40, 1); const b1 = await bn();
  ok(b0[0] === 0 && b0[1] === 0 && b1[0] > 0 && b1[1] > 0 && b1[0] < 2500 && b1[1] < 2500, 'stand near the start and owned billboard earn a live Grand Prix bonus only while open (closed ' + b0 + ', open ' + b1 + ')', [b0, b1]);
  ok(p.errs.length === 0 && B.errs.length === 0, 'no page errors', p.errs.concat(B.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
