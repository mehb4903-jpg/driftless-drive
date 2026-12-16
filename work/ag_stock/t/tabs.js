// two tabs of one player (one browser context, shared localStorage, the V127 dd-cash storage listener):
// - both tabs sell the same 100 shares at once: one sale, one credit, MONEY.v = stored dd-cash in both tabs;
// - a tab with a stale MONEY.v (missed storage event) buys: it adopts the stored cash first, so the other tab's spend is not undone (no free shares);
// - 12 rounds of mixed orders fired in both tabs at once; then the same with navigator.locks removed;
//   check: no money is created: final cash + shares at the (fixed) price <= start; with locks the ledger matches exactly;
// - a reload right after a sale does not sell again; the block never writes dd-cash itself and has no pagehide handler.
const H = require('./sh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br);
  const A = await H.pageIn(ctx, 'A'); await H.clearKeys(A); await H.start(A, H.VT0); await H.clearSk(A); const B = await H.pageIn(ctx, 'B'); await H.start(B, H.VT0);
  const both = f => Promise.all([A, B].map(x => x.evaluate(f)));
  const cashSt = () => both(() => [window.__drive.MONEY.v, +localStorage.getItem('dd-cash')]);
  await H.setCash(A, 500000); await H.tick(B, 2); await B.waitForTimeout(200);
  ok((await cashSt()).every(s => s[0] === 500000 && s[1] === 500000), 'both tabs see $500,000');
  await H.trade(A, 'b', 0, 100); await B.waitForTimeout(200); const c0 = await H.cash(A), px = await H.price(A, 0);
  const rs = await Promise.all([H.trade(A, 's', 0, 100), H.trade(B, 's', 0, 100)]); await B.waitForTimeout(300); await H.tick(A, 2); await H.tick(B, 2);
  const st = await cashSt(), want = c0 + Math.floor(px * 100) - Math.max(10, Math.round(px * 100 * 0.015));
  ok(rs.filter(r => r.ok).length === 1 && st.every(s => s[0] === want && s[1] === want) && !(await H.rd(B)).h.VLM, 'both tabs sell the same 100 at once: one sale, one credit (' + want + ') in both tabs and storage', [rs, st]);
  // stale MONEY.v in B
  await B.evaluate(() => { window.__drive.MONEY.v = 999999; }); const before = +await A.evaluate(() => localStorage.getItem('dd-cash'));
  const rb = await H.trade(B, 'b', 1, 10); await A.waitForTimeout(300); const s2 = await cashSt(); const cost = before - s2[1][1];
  ok(rb.ok && cost > 0 && cost < 2000 && s2.every(s => s[0] === s2[0][1] && s[1] === s2[0][1]), 'a tab with a stale MONEY.v adopts the stored cash before buying: paid ' + cost + ' from ' + before, [rb, s2]);
  for (const nolock of [false, true]) {
    if (nolock) for (const x of [A, B]) await x.evaluate(() => { try { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); } catch (e) {} });
    await H.setCash(A, 300000); await B.waitForTimeout(200); await H.clearSk(A); await B.evaluate(() => { const S = window.__stock.SK; S.mem = null; }); await B.waitForTimeout(100);
    const prices = await A.evaluate(() => window.__stock.skPrices(window.__stock.skTick(Date.now()))), start = 300000; let okN = 0;
    for (let round = 0; round < 12; round++) { const i = round % 3, side = round % 4 < 2 ? 'b' : 's';
      const rr = await Promise.all([H.trade(A, side, i, 20), H.trade(B, round % 2 ? 'b' : 's', (i + 1) % 3, 10)]); okN += rr.filter(r => r.ok).length; await A.waitForTimeout(60); }
    await A.waitForTimeout(300); await Promise.all([H.tick(A, 3), H.tick(B, 3)]);
    let R = await H.rd(A); const s3 = await cashSt(); let worth = Object.keys(R.h).reduce((a, k) => a + R.h[k] * prices[['VLM', 'CGC', 'HRT', 'SBP', 'CIN', 'CGM'].indexOf(k)], 0);
    let fees = R.fee, total = s3[0][1] + worth;
    console.log((nolock ? 'no locks' : 'locks') + ': ok orders ' + okN + ', holdings ' + JSON.stringify(R.h) + ', cash ' + s3[0][1] + ', worth ' + worth.toFixed(2) + ', fees in ledger ' + fees);
    if (nolock && !s3.every(s => s[0] === s3[0][1])) { console.log('  no locks: a late storage event left a tab\'s MONEY.v at ' + JSON.stringify(s3) + ' (the V127 listener); the next money step re-adopts'); await H.trade(B, 'b', 5, 1); await H.trade(A, 'b', 5, 1); await A.waitForTimeout(300); s3.splice(0, 2, ...(await cashSt())); }
    ok(s3.every(s => s[0] === s3[0][1] && s[1] === s3[0][1]), (nolock ? 'no locks' : 'locks') + ': MONEY.v equals stored dd-cash in both tabs', s3);
    R = await H.rd(A); worth = Object.keys(R.h).reduce((a, k) => a + R.h[k] * prices[['VLM', 'CGC', 'HRT', 'SBP', 'CIN', 'CGM'].indexOf(k)], 0); fees = R.fee; total = s3[0][1] + worth;
    ok(total <= start + 1e-6, (nolock ? 'no locks' : 'locks') + ': no money created: cash + shares ' + total.toFixed(2) + ' <= ' + start, [total, start]);
    if (!nolock) ok(Math.abs(start - fees - total) <= 12 * 2, 'locks: cash + shares = start - fees in the ledger (to rounding): ' + (start - fees).toFixed(0) + ' vs ' + total.toFixed(0)); }
  // reload right after a sale
  await H.setCash(A, 100000); await H.trade(A, 'b', 2, 10); const sid = 'zz99yy'; await H.trade(A, 's', 2, 10, sid); const cA = await H.cash(A); await H.reload(A); await H.tick(A, 10);
  const again = await H.trade(A, 's', 2, 10, sid); ok(!again.ok && (await H.cash(A)) === cA, 'after a reload the same sale is refused (' + again.why + '), cash unchanged');
  const src = H.fs.readFileSync(H.path.join(__dirname, '../src/stock.js'), 'utf8'); ok(!/pagehide|beforeunload|unload/.test(src) && !/setItem\(\s*'dd-cash'/.test(src), 'the block has no pagehide/unload handler and never writes dd-cash itself (only addCash)');
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
