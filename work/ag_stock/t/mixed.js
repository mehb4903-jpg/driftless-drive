// mixed-version room: A and C on this build, B on v128.html (OLD, default ../../v128.html). Everyone moves, A and C trade and open the market, B reloads;
// no page errors anywhere; we add no presence key (A's top-level keys are a subset of B's kinds of keys); A and C show the same prices.
const H = require('./sh'), ok = H.ok;
const OLD = process.env.OLD || H.path.join(H.W, 'v128.html');
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  await W.add('a'); await W.add('b', { file: OLD }); await W.add('c'); const [A, B, C] = ['a', 'b', 'c'].map(t => W.get(t));
  ok(await B.evaluate(() => !window.__stock && !!window.__mall2), 'B runs v128 (no stock block)');
  await H.setCash(A, 100000); await H.setCash(C, 100000); await W.step(10, 0.1);
  await H.trade(A, 'b', 0, 10); await H.trade(C, 'b', 4, 20); await A.evaluate(() => window.__stock.skPanel(true)); await C.evaluate(() => window.__stock.skPanel(true)); await W.step(20, 0.1);
  const pa = await A.evaluate(() => window.__stock.skPrices(window.__stock.skTick(Date.now()))), pc = await C.evaluate(() => window.__stock.skPrices(window.__stock.skTick(Date.now())));
  ok(JSON.stringify(pa) === JSON.stringify(pc), 'A and C see the same prices ' + JSON.stringify(pa));
  const ka = await A.evaluate(() => Object.keys(window.__myPres || {}).sort()), kb = await B.evaluate(() => Object.keys(window.__myPres || {}).sort());
  ok(ka.length > 0 && ka.every(k => kb.includes(k) || ['bo', 'ftk', 'beam', 'frz', 'oil', 'pre', 'ice'].includes(k)), 'no new presence key from the market (A ' + ka.length + ' keys, B ' + kb.length + ')', [ka.filter(k => !kb.includes(k))]);
  const seen = await B.evaluate(() => [...window.__drive.NET.rem.values()].map(r => r.name)); ok(seen.length === 2, 'B sees A and C', seen);
  await A.evaluate(() => window.__stock.skPanel(false)); await W.reload('b'); await W.step(20, 0.1); await W.reload('a'); await W.step(20, 0.1);
  ok((await H.rd(A)).h.VLM === 10, 'A keeps its shares across a reload in the mixed room');
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => [window.__presMax, window.__presKeys]))); console.log('presence max / keys', JSON.stringify(pm)); ok(pm.every(x => x[0] < 960 && x[1] <= 64), 'presence under 960 B / 64 keys', pm);
  const errs = W.errs(); ok(errs.length === 0, 'no page errors on A, B (v128) or C', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
