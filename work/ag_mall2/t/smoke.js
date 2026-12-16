// boot smoke: no errors, presence m2 shape, lease a unit, collect at the till, rent a billboard
const H = require('./mh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a');
  await H.tick(p, 30);
  const pr = await p.evaluate(() => ({ m2: window.__myPres && window.__myPres.m2, n: Object.keys(window.__myPres || {}).length, len: JSON.stringify(window.__myPres || {}).length }));
  console.log(pr); ok(/^[0-9a-z]{4}0000$/.test(pr.m2 || ''), 'idle m2 is id + 0000', pr);
  await H.setCash(p, 200000);
  const b = await p.evaluate(() => { const M = window.__mall2; return [M.mlUnitBuy('mall_u1', 'cafe'), M.mlUnitBuy('mall_u1', 'cafe')]; });
  ok(b[0] === 40000 && b[1] === 0, 'lease unit 1 once', b);
  const st = await p.evaluate(() => ({ S: window.__biz.bzState().o.mall_u1, U: window.__mall2.mlUs().u.mall_u1, G: window.__mall2.mlRd().g.mall_u1 })); console.log(JSON.stringify(st));
  await p.evaluate(() => { window.__vt += 3600000; window.__mall2.ML.slT = 1e15; }); await H.tick(p, 3);   /* shoplifters off here (unit.js covers them) */
  const pend = await p.evaluate(() => window.__biz.bzPending('mall_u1')); console.log('pend 1h', pend); ok(pend > 500 && pend < 1500, '1 h accrual ' + pend);
  await p.evaluate(() => window.__drive.mallGo ? window.__drive.mallGo(true) : 0); await H.tick(p, 10);
  await H.atTill(p, 0); await H.tick(p, 6);
  const act = await p.evaluate(() => ({ bz: window.__biz.BZ.act, ml: window.__mall2.ML.act && window.__mall2.ML.act.k, vis: !document.getElementById('bzP').hidden, txt: document.getElementById('bzP').textContent, P: [window.__drive.P.x, window.__drive.P.y, window.__drive.P.z] }));
  console.log(JSON.stringify(act)); ok(act.bz && act.bz.k === 'collect' && act.vis, 'collect prompt at the till');
  const c0 = await H.cash(p); await H.key(p, 'KeyF'); await H.tick(p, 2); const c1 = await H.cash(p); const pend2 = await p.evaluate(() => window.__biz.bzPending('mall_u1')); ok(c1 - c0 >= pend && c1 - c0 <= pend + 40 && pend2 === 0, 'F collects ' + (c1 - c0) + ' (pending was ' + pend + ' an hour in, plus the walk to the till), then 0 pending', [c1 - c0, pend, pend2]);
  const rb = await p.evaluate(() => window.__mall2.mlBoardBuy('bb_s1')); ok(rb === 24000, 'rent billboard');
  await H.tick(p, 30); const m2 = await p.evaluate(() => window.__myPres.m2); console.log('m2', m2); ok(/^[0-9a-z]{4}2100$/.test(m2), 'mask shows unit 1 + board s1 (bit 5)', m2);
  await H.atBoard(p, 3); await H.tick(p, 10); const f = await p.evaluate(() => ({ faces: window.__mall2.ML.faces.map(f => [f.b, f.m.visible, f.key]), frame: window.__mall2.ML.frame.visible, act: window.__biz.BZ.act }));
  console.log(JSON.stringify(f)); await H.shot(p, 'smoke-board.png');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 4)); await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
