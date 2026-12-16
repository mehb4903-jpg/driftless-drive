// save compatibility for the new keys: dd-mallu (STATE) imports (older / newer / other lease / fresh device), dd-mallr (device-local) reload and
// re-delivery cases (robbery credit, a forged answer, ad credit, shoplifter slot), an imported dd-biz that brings back a sold unit, and no dd-cash writes.
const H = require('./zz_mh_orig.js'), ok = H.ok;
const S = p => p.evaluate(() => { const B = window.__biz, M = window.__mall2; return { cash: window.__drive.MONEY.v, o: B.bzState().o.mall_u1, u: M.mlUs().u.mall_u1, g: M.mlRd().g.mall_u1, L: B.bzLocal().b.mall_u1, pend: B.bzState().o.mall_u1 ? B.bzPending('mall_u1') : null, up: (B.BZ.defs.get('mall_u1') || {}).upkeepPerHr, reg: B.BZ.defs.has('mall_u1') }; });
const imp = (p, k, o) => p.evaluate(([k, o]) => { localStorage.setItem(k, JSON.stringify(o)); }, [k, o]);
const get = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), k);
(async () => { const br = await H.chromium.launch();
  const src = H.fs.readFileSync(H.path.join(__dirname, '../src/mall2.js'), 'utf8');
  ok(!/pagehide|visibilitychange/.test(src) && !/setItem\(\s*'dd-cash'/.test(src), 'the block has no pagehide/visibilitychange handler and never writes dd-cash');
  const p = await H.open(br, 'a'); await H.setCash(p, 300000);
  await p.evaluate(() => window.__mall2.mlUnitBuy('mall_u1', 'cafe')); await p.evaluate(() => { for (const b of [1, 2, 4]) window.__mall2.mlSecBuy('mall_u1', b); window.__vt += 3 * 3600000; window.__mall2.ML.slT = 1e9; }); await H.tick(p, 3);
  let s = await S(p); ok(s.u.sec === 7 && s.g.sec === 7 && s.up === 120 + 250, 'cafe with alarm + guard + safe: upkeep $370', s);
  // 1. an OLDER dd-mallu (no security) is imported: the device banks what built up at sec 7, then runs at sec 0 from now; no money moves
  const U7 = await get(p, 'dd-mallu'), c0 = s.cash, pd0 = s.pend;
  await imp(p, 'dd-mallu', { v: 1, ts: U7.ts - 5000, u: { mall_u1: { at: s.o.at, ty: 'cafe', sec: 0 } } }); await H.tick(p, 40); s = await S(p);
  ok(s.g.sec === 0 && s.up === 120 && Math.abs(s.pend - pd0) <= 3 && s.cash === c0, 'older dd-mallu (sec 0) imported live: device follows from now on, pending ' + pd0 + ' -> ' + s.pend + ' (not repriced), cash unchanged', s);
  // 2. a NEWER dd-mallu with another shop type: banked at cafe rates, jeweller from now; through a reload too
  await imp(p, 'dd-mallu', { v: 1, ts: Date.now() + 1e6, u: { mall_u1: { at: s.o.at, ty: 'jewel', sec: 7 } } }); const pd1 = s.pend; await H.reload(p); await p.evaluate(() => { window.__mall2.ML.slT = 1e9; }); await H.tick(p, 40); s = await S(p);
  ok(s.g.ty === 'jewel' && s.g.sec === 7 && s.up === 230 + 250 && Math.abs(s.pend - pd1) <= 3, 'newer dd-mallu (jeweller) imported + reload: banked ' + pd1 + ', jeweller from now (' + s.pend + ')', s); console.log('DBGLOG', JSON.stringify(await p.evaluate(() => window.__mall2.mlRd().log.slice(-2))));
  // 3. a dd-mallu record for an OLDER lease (another at) is ignored: the device keeps what its clock runs at
  await imp(p, 'dd-mallu', { v: 1, ts: Date.now() + 2e6, u: { mall_u1: { at: s.o.at - 99999, ty: 'toys', sec: 0 } } }); await H.tick(p, 40); const s3 = await S(p);
  ok(s3.g.ty === 'jewel' && s3.g.sec === 7 && Math.abs(s3.pend - s.pend) <= 3, 'a dd-mallu record from an older lease (other at) is ignored', s3.g);
  // 4. junk in both keys: no errors, defaults
  await imp(p, 'dd-mallu', { v: 1, ts: 'x', u: { mall_u1: 'zz', evil: { at: 1 } } }); await p.evaluate(() => localStorage.setItem('dd-mallr', '{"id":"<b>","ra":[1,2],"rp":{"v":"x"},"ab":"no","log":[[1,{}]]}')); await H.tick(p, 40);
  const jk = await p.evaluate(() => ({ R: window.__mall2.mlRd(), U: window.__mall2.mlUs() })); ok(/^[0-9a-z]{4}$/.test(jk.R.id) && jk.R.rp === null && jk.R.ra.length === 0 && !jk.U.u.evil, 'junk dd-mallr / dd-mallu are cleaned (new device id ' + jk.R.id + ')');
  // 5. a fresh device: dd-biz (owned) and dd-mallu arrive by import, no dd-mallr / dd-bizc: registered, the clock starts now (nothing back-paid)
  const q = await H.open(br, 'b'); const at9 = await H.M2(q, () => Date.now() - 9 * 3600000);
  await imp(q, 'dd-biz', { v: 1, ts: Date.now(), o: { mall_u1: { lv: 2, ad: 0, at: at9, bid: 'x' } } }); await imp(q, 'dd-mallu', { v: 1, ts: Date.now(), u: { mall_u1: { at: at9, ty: 'tech', sec: 2 } } });
  await H.reload(q); await H.tick(q, 50); let f = await S(q);
  ok(f.reg && f.pend === 0 && f.g && f.g.ty === 'tech' && f.g.sec === 2 && f.L && Math.abs(f.L.lc - await H.M2(q, () => Date.now())) < 8000, 'fresh device: the unit is registered with the imported type/security, pending $0 (no 9 h back-pay)', f);
  await q.evaluate(() => { window.__vt += 3600000; window.__mall2.ML.slT = 1e9; }); await H.tick(q, 3); f = await S(q);
  const oneH = await q.evaluate(() => { const B = window.__biz, d = B.BZ.defs.get('mall_u1'), t = Date.now(); return Math.round(B.bzSeg(d, 2, t - 3600000, t)); });
  ok(Math.abs(f.pend - oneH) <= 30 && f.pend < 3000, 'one hour later it pays one hour (' + f.pend + ' ~ ' + oneH + ')');
  // 6. robbery credit: a forged / repeated answer pays once by raid id, clamped; reload with the answer still showing pays nothing more
  const fake = (pg, m2) => pg.evaluate(m2 => { const me = window.__myPres; window.__peers.v = { peer: 'v', sameTab: false, kind: 'viewer', updatedAt: window.__vt, presence: Object.assign(JSON.parse(JSON.stringify(me)), { n: 'Vic', m2, p: [0, 5, 0] }) }; }, m2);
  await q.evaluate(() => { const M = window.__mall2, R = M.mlRd(); R.rp = { v: 'vic1', r: 'ab12', u: 0, t: window.__drive.NET.now(), nm: 'Vic' }; M.mlWr(R); });
  const cq0 = await H.cash(q); await fake(q, 'vic10100rab120zzzz'); await H.tick(q, 10, 0.1); const cq1 = await H.cash(q);
  ok(cq1 - cq0 === 20000, 'an answer of $1.68M is clamped to $20,000, paid once (' + (cq1 - cq0) + ')');
  await H.tick(q, 20, 0.1); await H.reload(q); await fake(q, 'vic10100rab120zzzz'); await H.tick(q, 20, 0.1); const cq2 = await H.cash(q);
  ok(cq2 === cq1, 'reload with the same answer still in the room: nothing more');
  await fake(q, 'vic10100rzz990zzzz'); await H.tick(q, 20, 0.1); ok((await H.cash(q)) === cq1, 'an answer for a raid this device never claimed pays nothing');
  await q.evaluate(() => { delete window.__peers.v; });
  // 7. ad credit on the owner: a buyer that keeps saying "paid" (k) or replays it after the owner reloads is credited once
  await H.setCash(q, 100000); await q.evaluate(() => window.__mall2.mlBoardBuy('bb_n1')); await H.tick(q, 30, 0.1); const qid = await q.evaluate(() => window.__mall2.mlRd().id);
  await fake(q, 'buy10000B' + qid + 'cd340Pier Nine'); await H.tick(q, 10, 0.1); const ao = await q.evaluate(() => window.__mall2.mlRd().ao.slice(-1)[0]); const ca0 = await H.cash(q);
  await fake(q, 'buy10000kcd34'); await H.tick(q, 10, 0.1); const ca1 = await H.cash(q); await H.tick(q, 20, 0.1); await H.reload(q); await fake(q, 'buy10000kcd34'); await H.tick(q, 20, 0.1); const ca2 = await H.cash(q);
  const adp = await q.evaluate(() => window.__mall2.MLB[0].adP);
  ok(ao && ao.st === 1 && ca1 - ca0 === adp && ca2 === ca1, 'owner: accepted, credited ' + adp + ' once on "paid", nothing after a reload with "paid" still showing', [ao, ca0, ca1, ca2]);
  await fake(q, 'buy10000kffff'); await H.tick(q, 10, 0.1); ok((await H.cash(q)) === ca2, 'a "paid" for an offer never accepted credits nothing');
  await q.evaluate(() => { delete window.__peers.v; });
  // 8. sold here, then an older dd-biz brings the unit back (the glue's dd-bizg drops it): no second refund, no security refund, no income
  const sOld = await get(q, 'dd-biz'), uOld = await get(q, 'dd-mallu'); const cs0 = await H.cash(q); const sold = await q.evaluate(() => window.__biz.bzSell('mall_u1')); const cs1 = await H.cash(q);
  await imp(q, 'dd-biz', sOld); await imp(q, 'dd-mallu', uOld); await H.reload(q); await H.tick(q, 40); const r8 = await S(q); const again = await q.evaluate(() => window.__biz.bzSell('mall_u1'));
  ok(sold > 0 && cs1 - cs0 === sold && !r8.o && !r8.g && again === 0 && (await H.cash(q)) === cs1, 'sold ($' + sold + '), then the old dd-biz + dd-mallu imported: dropped again, no second refund', r8);
  // 9. the device-local key is per device: dd-mallr is not part of dd-biz/dd-mallu and a fresh device starts with an empty ledger
  const r9 = await H.open(br, 'c'); ok((await r9.evaluate(() => { const R = window.__mall2.mlRd(); return R.ra.length + R.rg.length + R.ao.length + R.ab.length + R.sl.length; })) === 0, 'a fresh device has an empty dd-mallr ledger');
  const errs = p.errs.concat(q.errs, r9.errs); ok(errs.length === 0, 'no page errors', errs.slice(0, 4)); await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
