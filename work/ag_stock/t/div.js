// dividends: shares bought mid-period earn nothing for that period; the fewest shares held through a period are paid, once by id (d:CO:period);
// a second run, a reload, and two tabs (with Web Locks, then with navigator.locks removed) never pay it again; MONEY.v and stored dd-cash agree in every tab.
const H = require('./sh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br); const A = await H.pageIn(ctx, 'A'); await H.clearKeys(A); await H.start(A, H.VT0); await H.clearSk(A);
  const DVP = 4 * 3600000;
  const p = await A.evaluate(([t0, DVP]) => { const K = window.__stock; for (let q = Math.floor(t0 / DVP) + 1; q < Math.floor(t0 / DVP) + 400; q++) if ([0, 1, 2, 3].every(j => K.skDiv(0, q + j) > 0)) return q; return -1; }, [H.VT0, DVP]);
  ok(p > 0, 'found 4 paying periods in a row for VLM from period ' + p);
  const div = q => A.evaluate(q => window.__stock.skDiv(0, q), q);
  const locks = await A.evaluate(async () => { if (!navigator.locks) return 'none'; try { await navigator.locks.request('x-probe', () => 1); return 'works'; } catch (e) { return 'throws: ' + e.name; } }); console.log('Web Locks on this origin:', locks);
  await H.setT(A, p * DVP + 600000); await H.setCash(A, 1000000); await H.trade(A, 'b', 0, 100);
  await H.setT(A, (p + 1) * DVP + 60000); let c0 = await H.cash(A); let r = await A.evaluate(() => window.__stock.skDivPay()); let c1 = await H.cash(A);
  ok(r.pay === 0 && c1 === c0, 'shares bought 10 min into a period earn nothing for it', r);
  await H.setT(A, (p + 1) * DVP + 1800000); await H.trade(A, 's', 0, 30); await H.trade(A, 'b', 0, 50); let R = await H.rd(A); ok(R.h.VLM === 120 && R.lo.VLM[1] === 70, 'sold 30 and bought 50: fewest held this period 70', R.lo);
  await H.setT(A, (p + 2) * DVP + 60000); c0 = await H.cash(A); r = await A.evaluate(() => window.__stock.skDivPay()); c1 = await H.cash(A); const d1 = await div(p + 1);
  ok(r.pay === Math.floor(70 * d1) && c1 - c0 === r.pay && r.pay > 0, 'period ' + (p + 1) + ' pays 70 x ' + d1 + ' = ' + r.pay, r);
  R = await H.rd(A); ok(R.dp.includes('d:VLM:' + (p + 1)) && R.dv === r.pay, 'the id is in the ledger', R.dp);
  r = await A.evaluate(() => window.__stock.skDivPay()); ok(r.pay === 0 && (await H.cash(A)) === c1, 'a second run pays nothing');
  await H.reload(A); await H.tick(A, 10); await A.evaluate(() => window.__stock.skDivPay()); ok((await H.cash(A)) === c1, 'a reload pays nothing more (' + c1 + ')');
  // two tabs
  const B = await H.pageIn(ctx, 'B'); const vt = await A.evaluate(() => window.__vt); await H.start(B, vt); await H.tick(B, 5);
  for (const [q, nolock] of [[p + 3, false], [p + 4, true]]) {
    if (nolock) for (const x of [A, B]) await x.evaluate(() => { try { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); } catch (e) {} });
    const t = q * DVP + 60000; await H.setT(A, t); await H.setT(B, t); const base = await H.cash(A), dq = await div(q - 1), hq = (await H.rd(A)).h.VLM;
    const rs = await Promise.all([A.evaluate(() => window.__stock.skDivPay()), B.evaluate(() => window.__stock.skDivPay()), A.evaluate(() => window.__stock.skDivPay()), B.evaluate(() => window.__stock.skDivPay())]);
    await Promise.all([H.tick(A, 20), H.tick(B, 20)]); await A.waitForTimeout(300);
    const st = await Promise.all([A, B].map(x => x.evaluate(() => [window.__drive.MONEY.v, +localStorage.getItem('dd-cash')])));
    const want = base + Math.floor(hq * dq);
    const paidN = rs.filter(x => x && x.pay > 0).length, led = (await H.rd(A)).dp.filter(x => x === 'd:VLM:' + (q - 1)).length;
    console.log('  ' + (nolock ? 'no locks' : 'locks') + ': settle calls that paid in their own tab: ' + paidN + ' (stale reads without locks collapse onto one stored credit)');
    ok((nolock || paidN === 1) && led === 1 && st.every(s => s[0] === want && s[1] === want), (nolock ? 'no Web Locks' : 'Web Locks') + ': two tabs, period ' + (q - 1) + ' paid once (' + hq + ' x ' + dq + '); cash in both tabs and in storage ' + want, [rs, st, want]);
  }
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
