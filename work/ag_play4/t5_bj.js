// 4b. blackjack bj1 with A, B, C seated, D watching; then C closes the page mid-hand; then the host closes the page mid-hand.
const H = require('./h4.js'), ok = H.ok;
const tb = p => p.evaluate(() => { const D = window.__drive, T = D.CAS.T.find(t => t.L.id === 'bj1'), q = D.casLoad().open; return { host: T.host, e: T.s.e, r: T.s.r, ph: T.s.ph, seed: T.s.seed, who: T.s.who.slice(), on: D.CAS.on, seat: D.CAS.seat, cash: D.MONEY.v, open: q && { r: q.r, a: q.a, b: q.b }, me: D.NET.me }; });
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  for (const t of ['a', 'b', 'c', 'd']) await W.add(t);
  const [A, B, C, Dd] = ['a', 'b', 'c', 'd'].map(t => W.get(t));
  for (const p of W.P) await p.evaluate(() => { const D = window.__drive; D.addCash(5000 - D.MONEY.v); if (!D.foot()) D.toggleFoot(); D.mallGo(true); });
  await W.step(3); await A.waitForTimeout(2000); await W.step(3);
  const L = await A.evaluate(() => { const D = window.__drive, L = D.CASL.find(l => l.id === 'bj1'); return [L.x, L.z]; });
  for (const [i, p] of W.P.entries()) await H.onFoot(p, L[0] - 3 + i * 1.5, L[1] + 4, Math.PI);
  for (let i = 0; i < 6; i++) await W.step(30);
  ok((await Promise.all(W.P.map(p => p.evaluate(() => !!window.__drive.CAS.rm)))).every(v => v), 'all in the casino room');
  // sit: A seat 0, B seat 1, C seat 2
  for (const [i, p] of [A, B, C].entries()) await p.evaluate(i => { const D = window.__drive, T = D.CAS.T.find(t => t.L.id === 'bj1'); D.casSit(T, i); }, i);
  const start = {}; for (const [t, p] of [['a', A], ['b', B], ['c', C]]) start[t] = (await tb(p)).cash;
  let seenR = new Set(), played = 0, agree = true, last = null; const checks = [];
  for (let k = 0; k < 2100 && played < 3; k++) {   // ~30 s virtual per hand
    await W.step(1);
    const s = await Promise.all(W.P.map(tb));
    const key = s.map(x => [x.e, x.r, x.ph, x.seed, x.who.join('|')].join('/'));
    if (k % 30 === 0) console.log(k, JSON.stringify(s.map(x => [x.me, x.host, x.e, x.r, x.ph, x.who])));
    if (new Set(key).size !== 1 && s.every(x => x.ph === 1)) { agree = false; if (!global.mm) { global.mm = 1; console.log('MISMATCH at', k, JSON.stringify(s.map(x => [x.me, x.host, x.e, x.r, x.ph, x.seed, x.who]))); } }
    // in play, each seated player stands on 17+, hits otherwise
    for (const [i, p] of [A, B, C].entries()) { if (s[i].ph === 1 && s[i].open) await p.evaluate(() => { const D = window.__drive, q = D.casLoad().open; if (!q) return; const h = D.bjHand(q.seed, q.s, q.a); if (h.done) return; D.casAct(h.t >= 17 ? 's' : 'h'); }); }
    if (s[3].ph === 3 && !seenR.has(s[3].r)) { seenR.add(s[3].r); played++; last = s; await W.step(2);
      for (const [i, p] of [A, B, C].entries()) { const L = await p.evaluate(() => window.__drive.CAS.last); if (!L || L.r !== s[3].r) continue;
        const exp = await Dd.evaluate(([i, L]) => { const D = window.__drive, T = D.CAS.T.find(t => t.L.id === 'bj1'); return D.bjPay(L.b, D.bjHand(T.s.seed, i, L.a), D.bjDealer(T.s.seed)); }, [i, L]);
        checks.push([s[3].r, i, L.back, exp]); } }
  }
  console.log('rounds played', played, JSON.stringify(last && last.map(x => [x.me, x.host, x.who, x.cash])));
  ok(played >= 3, 'three hands played with three real players');
  ok(last && last.every(x => JSON.stringify(x.who) === JSON.stringify(['a', 'b', 'c', 0, 0])), 'every page shows a, b, c in seats 0-2', last && last.map(x => x.who));
  ok(agree, 'all four pages agree on round/seed/seats during play');
  console.log('payout checks [round, seat, paid, watcher D computes]', JSON.stringify(checks)); ok(checks.length >= 3 && checks.every(c => c[2] === c[3]), 'each player\'s payout equals what watcher D computes from the shared seed and that player\'s actions');
  await W.step(60);
  const res = {}; for (const [t, p] of [['a', A], ['b', B], ['c', C]]) res[t] = await tb(p);
  const tot = await A.evaluate(() => window.__drive.casLoad());
  console.log('cash', JSON.stringify(Object.fromEntries(Object.entries(res).map(([t, x]) => [t, x.cash - start[t]]))));
  // C closes the page mid-hand
  for (let k = 0; k < 900; k++) { await W.step(1); const s = await tb(C); if (s.ph === 1 && s.open) break; }
  const cOpen = await tb(C); ok(!!cOpen.open, 'C holds an open hand when the page closes'); console.log('C in hand', JSON.stringify(cOpen.open));
  await W.drop('c');
  let hist = []; for (let k = 0; k < 40; k++) { await W.step(30); const s = await Promise.all(W.P.map(tb)); hist.push(s.map(x => [x.host, x.r, x.ph, x.who.join(',')].join(' '))); }
  const s2 = await Promise.all(W.P.map(tb)); console.log('after C left', JSON.stringify(s2.map(x => [x.me, x.host, x.r, x.ph, x.who])));
  ok(s2.every(x => x.who[2] === 0), 'C\'s seat goes back to the AI on every page');
  ok(s2.every(x => x.r > cOpen.r), 'the table keeps going after C left (r ' + cOpen.r + ' -> ' + s2[0].r + ')');
  // the host closes the page mid-hand
  const host = s2[0].host === 'me' ? 'a' : s2[0].host; console.log('host is', host);
  for (let k = 0; k < 900; k++) { await W.step(1); const s = await tb(A); if (s.ph === 1 && s.seed) break; }
  const r0 = (await tb(Dd)).r; await W.drop(host);
  const remain = W.P.map(p => p.tag); console.log('remaining', remain);
  let s3; for (let k = 0; k < 40; k++) { await W.step(30); s3 = await Promise.all(W.P.map(tb)); }
  console.log('after host left', JSON.stringify(s3.map(x => [x.me, x.host, x.e, x.r, x.ph, x.who])));
  const hostIdx = remain.indexOf(host);
  ok(s3.every(x => !x.who.includes(host)), 'the gone host\'s seat is freed on every page');
  ok(s3.some(x => x.host === 'me') && new Set(s3.map(x => x.r)).size === 1 && s3[0].r > r0, 'someone took the table over and the rounds continue (r ' + r0 + ' -> ' + s3[0].r + ')');
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => [window.__presMax, window.__casMax]))); console.log('presence max (main, casino):', JSON.stringify(pm));
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
