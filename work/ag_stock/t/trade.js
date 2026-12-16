// trading: buy/sell with the 1.5% fee and the $10 minimum; refused without the cash; the 2,000-share limit; selling more than held; the cash cap;
// a double tap (two orders at once) is one order; the same order id twice is one trade; a clock set back behind the last trade cannot trade;
// holdings survive a reload; the panel's Buy/Sell buttons (Enter twice on the 5th company buys that company twice: focus is by tag);
// NO PUMP: your own wrecks, a $50k casino win and mall raids leave the shared price as it was (sell at the same tick = exactly two fees lost),
// and only move the separate "your view" number.
const H = require('./sh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearSk(p); await H.setCash(p, 1000000);
  const px = await H.price(p, 2), fee = q => Math.max(10, Math.round(px * q * 0.015));
  let c0 = await H.cash(p), r = await H.trade(p, 'b', 2, 1); let c1 = await H.cash(p);
  ok(r.ok && r.fee === 10 && c0 - c1 === Math.ceil(px + 10), 'buy 1 HRT at ' + px + ': minimum fee $10, paid ' + (c0 - c1), r);
  r = await H.trade(p, 'b', 2, 500); let c2 = await H.cash(p); ok(r.ok && r.fee === fee(500) && c1 - c2 === Math.ceil(px * 500 + fee(500)), 'buy 500: fee 1.5% = ' + fee(500), r);
  r = await H.trade(p, 's', 2, 501); let c3 = await H.cash(p); ok(r.ok && c3 - c2 === Math.floor(px * 501) - fee(501), 'sell 501: gross minus fee ' + fee(501), r);
  let R = await H.rd(p); ok(!R.h.HRT && R.fee === 10 + fee(500) + fee(501) && R.tx.length === 3, 'holding gone; fees paid tracked ' + R.fee, R);
  // limits
  r = await H.trade(p, 'b', 5, 2001); ok(!r.ok && /2,000/.test(r.why), 'more than 2,000 shares refused: ' + r.why);
  r = await H.trade(p, 'b', 5, 2000); ok(r.ok, 'exactly 2,000 shares allowed'); r = await H.trade(p, 'b', 5, 1); ok(!r.ok, 'one more refused: ' + r.why);
  r = await H.trade(p, 's', 0, 1); ok(!r.ok && /hold 0/.test(r.why), 'selling what you do not hold refused: ' + r.why);
  r = await H.trade(p, 's', 5, 2000); ok(r.ok, 'sold the 2,000');
  await H.setCash(p, 50); r = await H.trade(p, 'b', 0, 1); ok(!r.ok && /cash/.test(r.why) && (await H.cash(p)) === 50 && !(await H.rd(p)).h.VLM, 'no cash, no buy, no shares: ' + r.why);
  await H.setCash(p, 200000); await H.trade(p, 'b', 0, 10); await H.setCash(p, 999999990); r = await H.trade(p, 's', 0, 10); ok(!r.ok && r.why === 'cash cap' && (await H.rd(p)).h.VLM === 10, 'a sale that would pass the 1e9 cash cap is refused, shares kept');
  await H.setCash(p, 200000);
  // double tap and duplicate ids
  c0 = await H.cash(p); const two = await p.evaluate(() => { const K = window.__stock; K.SK.q = 10; return Promise.all([K.skOrder('b', 1), K.skOrder('b', 1)]); });
  R = await H.rd(p); ok(two.filter(x => x && x.ok).length === 1 && R.h.CGC === 10, 'a double tap buys once (10 CGC)', two);
  r = await H.trade(p, 's', 1, 5, 'abc123'); const r2 = await H.trade(p, 's', 1, 5, 'abc123'); R = await H.rd(p); ok(r.ok && !r2.ok && R.h.CGC === 5, 'the same order id twice is one trade (' + r2.why + ')');
  // clock set back
  const vt = await p.evaluate(() => window.__vt); await H.setT(p, vt - 10 * 60000); r = await H.trade(p, 'b', 1, 1); ok(!r.ok && /clock/.test(r.why), 'a clock 10 min behind the last trade cannot trade: ' + r.why);
  await H.setT(p, vt + 60000);
  // reload keeps holdings
  await H.reload(p); R = await H.rd(p); ok(R.h.CGC === 5 && R.h.VLM === 10, 'holdings survive a reload', R.h);
  // the panel: Enter twice on company 5's Buy
  await H.setCash(p, 500000); await H.key(p, 'KeyU'); await H.tick(p, 2); await H.key(p, 'Digit2');
  for (let i = 0; i < 30; i++) { const f = await p.evaluate(() => { const b = document.querySelector('#skPan button.foc'); return b && b.dataset.sk; }); if (f === 'buy:CIN') break; await H.key(p, 'ArrowDown'); }
  await H.key(p, 'Enter'); await H.tick(p, 3); await H.key(p, 'Enter'); await H.tick(p, 3);
  R = await H.rd(p); const foc = await p.evaluate(() => document.querySelector('#skPan button.foc').dataset.sk);
  ok(R.h.CIN === 20 && foc === 'buy:CIN', 'Enter twice on Coast Insurance\'s Buy (x10) buys 20 CIN; focus stays on it', [R.h, foc]);
  await p.evaluate(() => document.querySelector('#skPan [data-sk="sell:CIN"]').click()); await H.tick(p, 3); R = await H.rd(p); ok(R.h.CIN === 10, 'a click on Sell sells 10', R.h);
  await H.key(p, 'Escape'); await H.tick(p, 2);
  // NO PUMP
  await H.setCash(p, 500000);
  for (const i of [0, 1, 2]) { const before = await p.evaluate(i => { const K = window.__stock; K.SK.pc.clear(); K.SK.sc.clear(); return K.skPrice(i); }, i);
    const q = 1000; c0 = await H.cash(p); const R0 = await H.rd(p); const have = R0.h[['VLM', 'CGC', 'HRT'][i]] || 0; await H.trade(p, 'b', i, q);
    await p.evaluate(i => { const D = window.__drive, K = window.__stock;
      if (i === 0) { if (D.foot()) D.toggleFoot(); D.HP.v = 100; D.damage(4000); }
      if (i === 1) K._test.cas(50000);
      if (i === 2) { const o = JSON.parse(localStorage.getItem('dd-mallr') || '{}'); o.rg = (o.rg || []).concat(['aaaa:bbbb', 'aaaa:cccc', 'aaaa:dddd']); localStorage.setItem('dd-mallr', JSON.stringify(o)); }
    }, i);
    if (i === 1) { const cc = await H.cash(p); c0 += 50000; }
    await H.tick(p, 1, 0.001); await p.evaluate(() => { window.__stock.SK.pollT = 0; }); await H.tick(p, 1, 0.001);
    const after = await p.evaluate(i => { const K = window.__stock; K.SK.pc.clear(); K.SK.sc.clear(); return K.skPrice(i); }, i);
    const view = await p.evaluate(i => { const K = window.__stock; return K.skView(K.skNRd(), i, K.skNow()); }, i);
    const sr = await H.trade(p, 's', i, q); const c9 = await H.cash(p);
    const fees = Math.max(10, Math.round(before * q * 0.015)) * 2;
    ok(after === before && sr.px === before, ['dealer after your own wreck (damage -> wreckOut)', 'casino after a $50k win', 'mall after 3 own raids'][i] + ': price unchanged ' + before + ' -> ' + after);
    ok(c9 - c0 <= 0 && c0 - c9 >= fees - 1 && Math.abs(view) > 0.005, '  buy 1,000 then sell: ' + (c9 - c0) + ' (two fees ~' + fees + '); your view moved ' + (view * 100).toFixed(1) + '% only', [c0, c9, view]); }
  const nn = await p.evaluate(() => window.__stock.skNRd().news.map(x => x[1])); console.log(JSON.stringify(nn)); ok(nn.length === 3, 'three news lines from the real hooks (wreck, casino win, mall raids)', nn);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
