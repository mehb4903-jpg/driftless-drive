// smoke: boot, the block is there, prices sane, U opens / closes the panel, the menu button exists, one buy and one sell move cash by price and fee.
const H = require('./sh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearSk(p);
  const x = await p.evaluate(() => { const K = window.__stock; return { n: K.SKCO.length, names: K.SKCO.map(c => c.n), p: K.skPrices(K.skTick(K.skNow())), btn: !!document.getElementById('bStock') }; });
  console.log(JSON.stringify(x)); ok(x.n === 6 && x.btn, '6 companies, Market menu button');
  ok(x.names.every(n => !/rampage|chaos coast/i.test(n)), 'neutral names');
  ok(x.p.every((v, i) => v > 0 && Number.isFinite(v)), 'prices finite');
  await H.key(p, 'KeyU'); await H.tick(p, 2); ok(await p.evaluate(() => window.__stock.SK.pan), 'U opens the panel');
  await H.key(p, 'Escape'); await H.tick(p, 2); ok(!(await p.evaluate(() => window.__stock.SK.pan)), 'Esc closes');
  await H.setCash(p, 100000); const px = await H.price(p, 0); const r = await H.trade(p, 'b', 0, 10); const c1 = await H.cash(p);
  const fee = Math.max(10, Math.round(px * 10 * 0.015)); ok(r.ok && c1 === 100000 - Math.ceil(px * 10 + fee), 'buy 10 at ' + px + ' fee ' + fee, [r, c1]);
  const r2 = await H.trade(p, 's', 0, 10); const c2 = await H.cash(p); ok(r2.ok && c2 === c1 + Math.floor(px * 10) - fee, 'sell 10 same tick', [r2, c2]);
  await H.tick(p, 30); ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
