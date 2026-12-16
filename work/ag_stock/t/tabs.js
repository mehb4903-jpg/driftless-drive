// two tabs of one player (one browser context, shared localStorage, the V127 dd-cash storage listener):
// - both tabs sell the same 100 shares at once: one sale, one credit, MONEY.v = stored dd-cash in both tabs;
// - a tab with a stale MONEY.v (missed storage event) buys: it adopts the stored cash first, so the other tab's spend is not undone (no free shares);
// - 12 rounds of mixed orders fired in both tabs at once: with locks the stored cash, holdings and fees match the orders' own results exactly;
//   then with navigator.locks removed (V129): every order is refused, cash and dd-stocks unchanged, so no money can be created;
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
        const ids = ['VLM', 'CGC', 'HRT', 'SBP', 'CIN', 'CGM'], prices = await A.evaluate(() => window.__stock.skPrices(window.__stock.skTick(Date.now()))), start = 300000;
    const sk0 = nolock ? await A.evaluate(() => localStorage.getItem('dd-stocks')) : null; let okN = 0, net = 0, dv = 0, fee = 0; const sh = {}, why = new Set();
    for (let round = 0; round < 12; round++) { const i = round % 3, side = round % 4 < 2 ? 'b' : 's';
      const rr = await Promise.all([H.trade(A, side, i, 20), H.trade(B, round % 2 ? 'b' : 's', (i + 1) % 3, 10)]);
      for (const r of rr) if (r && r.ok) { okN++; net += r.net; dv += r.dv || 0; fee += r.fee; sh[r.id] = (sh[r.id] || 0) + (r.side === 'b' ? r.q : -r.q); } else if (r) why.add(r.why);
      await A.waitForTimeout(60); }
    await A.waitForTimeout(300); await Promise.all([H.tick(A, 3), H.tick(B, 3)]);
    const R = await H.rd(A), s3 = await cashSt(), worth = Object.keys(R.h).reduce((a, k) => a + R.h[k] * prices[ids.indexOf(k)], 0), total = s3[0][1] + worth;
    console.log((nolock ? 'no locks' : 'locks') + ': ok orders ' + okN + ', holdings ' + JSON.stringify(R.h) + ', cash ' + s3[0][1] + ', worth ' + worth.toFixed(2) + ', fees in ledger ' + R.fee + (why.size ? ', refused: ' + [...why].join(' / ') : ''));
    ok(s3.every(s => s[0] === s3[0][1] && s[1] === s3[0][1]), (nolock ? 'no locks' : 'locks') + ': MONEY.v equals stored dd-cash in both tabs', s3);
    ok(total <= start + 1e-6, (nolock ? 'no locks' : 'locks') + ': no money created: cash + shares ' + total.toFixed(2) + ' <= ' + start, [total, start]);
    if (!nolock) { const hOk = ids.every(k => (R.h[k] || 0) === (sh[k] || 0));
      ok(okN > 0 && s3[0][1] === start + net + dv && hOk && R.fee === fee, 'locks: exact: stored cash = start + the ' + okN + ' orders\' own nets (' + (start + net + dv) + '), holdings = their shares, ledger fees = their fees (' + fee + ')', [s3[0][1], start + net + dv, R.h, sh, R.fee, fee]); }
    else ok(okN === 0 && s3[0][1] === start && (await A.evaluate(() => localStorage.getItem('dd-stocks'))) === sk0 && [...why].every(w => /Web Locks/.test(w)), 'no locks: all 24 orders refused (no lock, no trade): cash ' + start + ' and dd-stocks unchanged', [okN, s3, [...why]]); }
  for (const x of [A, B]) await x.evaluate(() => { delete navigator.locks; });   /* locks back for the rest */
  // a late storage event: B's older dd-cash value delivered to A after A's own newer write (the V127 listener takes e.newValue)
  const stNow = await A.evaluate(() => localStorage.getItem('dd-cash')); const late = await A.evaluate(() => { dispatchEvent(new StorageEvent('storage', { key: 'dd-cash', oldValue: '1', newValue: '123', storageArea: localStorage })); return [window.__drive.MONEY.v, +localStorage.getItem('dd-cash')]; });
  ok(late[0] === +stNow && late[1] === +stNow, 'a late dd-cash storage event with an older value: MONEY.v stays at the stored ' + stNow + ' (V129 listener re-reads storage)', late);
  // reload right after a sale
  await H.setCash(A, 100000); await H.trade(A, 'b', 2, 10); const sid = 'zz99yy'; await H.trade(A, 's', 2, 10, sid); const cA = await H.cash(A); await H.reload(A); await H.tick(A, 10);
  const again = await H.trade(A, 's', 2, 10, sid); ok(!again.ok && (await H.cash(A)) === cA, 'after a reload the same sale is refused (' + again.why + '), cash unchanged');
  const src = H.fs.readFileSync(H.path.join(__dirname, '../src/stock.js'), 'utf8'); ok(!/pagehide|beforeunload|unload/.test(src) && !/setItem\(\s*'dd-cash'/.test(src), 'the block has no pagehide/unload handler and never writes dd-cash itself (only addCash)');
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
