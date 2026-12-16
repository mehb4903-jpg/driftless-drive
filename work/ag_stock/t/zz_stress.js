// stress: N rounds of simultaneous orders in two tabs (one context); LOCKS=0 removes navigator.locks. Prints the ledger check each 10 rounds.
const H = require('./sh'); const { ok, done } = H; const N = +process.env.N || 60, NOLOCK = process.env.LOCKS === '0';
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br);
  const A = await H.pageIn(ctx, 'A'); await H.clearKeys(A); await H.start(A, H.VT0); await H.clearSk(A); const B = await H.pageIn(ctx, 'B'); await H.start(B, H.VT0);
  const pid = await Promise.all([A, B].map(async p => { const s = await p.context().newCDPSession(p); const r = await s.send('SystemInfo.getProcessInfo').catch(e => null); return r ? 'n/a' : 'n/a'; }));
  if (NOLOCK) for (const x of [A, B]) await x.evaluate(() => { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); });
  await H.setCash(A, 300000); await B.waitForTimeout(200); await H.clearSk(A); await B.evaluate(() => { window.__stock.SK.mem = null; });
  const prices = await A.evaluate(() => window.__stock.skPrices(window.__stock.skTick(Date.now()))), start = 300000, ids = ['VLM', 'CGC', 'HRT', 'SBP', 'CIN', 'CGM'];
  let okN = 0, worst = -1e9;
  for (let round = 0; round < N; round++) { const i = round % 3, side = round % 4 < 2 ? 'b' : 's';
    const rr = await Promise.all([H.trade(A, side, i, 20), H.trade(B, round % 2 ? 'b' : 's', (i + 1) % 3, 10), H.trade(A, round % 3 ? 's' : 'b', (i + 2) % 3, 5), H.trade(B, 'b', i, 5)]); okN += rr.filter(r => r.ok).length;
    if (round % 10 === 9) { await A.waitForTimeout(150); const R = await H.rd(A), c = +await A.evaluate(() => localStorage.getItem('dd-cash')), w = Object.keys(R.h).reduce((a, k) => a + R.h[k] * prices[ids.indexOf(k)], 0);
      const tot = c + w, d = tot - (start - R.fee); worst = Math.max(worst, tot - start); console.log('round', round + 1, 'ok', okN, 'cash', c, 'worth', w.toFixed(2), 'total-start', (tot - start).toFixed(2), 'vs ledger', d.toFixed(2), JSON.stringify(R.h)); } }
  ok(worst <= 1e-6, (NOLOCK ? 'no locks' : 'locks') + ': no money created over ' + N + ' rounds (worst ' + worst.toFixed(2) + ')');
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
