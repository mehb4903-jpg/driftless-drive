// the register API for later blocks: a business with a moving position (a food truck), its own rate; bad defs are refused; a throwing or wild rate is clamped;
// ids that are not registered (yet) survive a save; ownership without a clock on this device starts now (nothing back-paid)
const H = require('./bh.js'), ok = H.ok, HR = H.HR;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await p.evaluate(() => { localStorage.setItem('dd-biz', JSON.stringify({ v: 1, ts: 5, o: { truck_x: { lv: 2, ad: 0, at: 5, bid: 'q' } } })); });
  await H.setCash(p, 100000); await p.evaluate(() => window.__biz.bzBuy('ice_park'));
  ok(await p.evaluate(() => !!window.__biz.bzState().o.truck_x && !!window.__biz.bzState().o.ice_park), 'an id nobody registered yet is kept when we save');
  const bad = await p.evaluate(() => { const B = window.__biz, r = []; for (const d of [null, { id: 'X', ratePerHr: () => 1 }, { id: 'ok_id' }, { id: 'a', ratePerHr: () => 1 }]) { try { B.bizRegister(d); r.push('took'); } catch (e) { r.push('refused'); } } return r; });
  ok(bad.every(x => x === 'refused'), 'bad defs are refused', bad);
  await p.evaluate(() => { const B = window.__biz; window.__tpos = { x: -1800, z: 900 };
    B.bizRegister({ id: 'truck_t', name: 'Food truck', kind: 'truck', where: 'wherever it is parked', price: 20000, upkeepPerHr: 100, ratePerHr: ms => 1100, pos: () => window.__tpos, col: '#7ee04b' });
    B.bizRegister({ id: 'boom', name: 'Broken', price: 1000, ratePerHr: () => { throw new Error('x'); }, pos: { x: 5000, z: 5000 } });
    B.bizRegister({ id: 'wild', name: 'Wild', price: 1000, ratePerHr: () => 1e12, pos: { x: 5100, z: 5000 } }); });
  await H.tick(p, 2); const gm = await p.evaluate(() => { const B = window.__biz; return { n: B.BZ.grp.size, has: [...B.BZ.grp.values()].some(q => Math.hypot(q.cx - 5050, q.cz - 5000) < 100) }; });
  ok(gm.n === 6 && gm.has, 'businesses registered after the first frame get their own merged mesh (the moving truck draws its own)', gm);
  const cl = await p.evaluate(() => { const B = window.__biz, d = id => B.BZ.defs.get(id), t = Date.now(); return [B.bzRate0(d('boom'), t), B.bzRate0(d('wild'), t), B.bzNetHr(d('truck_t'), 0, t)]; });
  ok(cl[0] === 0 && cl[1] === 1e5 && cl[2] === 1000, 'a throwing rate counts as 0, a wild one is clamped to $100k/hr; net = rate - upkeep', cl);
  await p.evaluate(() => window.__biz.bzBuy('truck_t')); const t0 = (await H.st(p)).L.b.truck_t.lc; await H.setT(p, t0 + HR); await H.tick(p, 2);
  const pe = await H.pend(p, 'truck_t'); ok(pe >= 999 && pe <= 1002, 'an hour of the truck: ' + pe, pe);
  await H.foot(p); await H.at(p, -1800 + 2, 900, 0); ok(await p.evaluate(() => window.__biz.BZ.act && window.__biz.BZ.act.id === 'truck_t'), 'its prompt shows where the truck is');
  await p.evaluate(() => { window.__tpos = { x: -1700, z: 900 }; }); await H.tick(p, 2); ok(await p.evaluate(() => !window.__biz.BZ.act), 'the truck moved: no prompt here');
  await H.at(p, -1700 + 1, 900, 0); const g = await p.evaluate(() => window.__biz.bzCollect('truck_t')); ok(g === pe || g === pe + 1, 'collected at its new spot: ' + g, [g, pe]);
  ok(await p.evaluate(() => window.__biz.bzPanDraw && (window.__biz.bzPanel(true), document.querySelectorAll('#bzPan .bzL li').length)) === 10, 'the panel lists registered businesses too'); await p.evaluate(() => window.__biz.bzPanel(false));
  // owned by state but no clock on this device: it starts now
  await p.evaluate(() => { const L = JSON.parse(localStorage.getItem('dd-bizc')); delete L.b.ice_park; localStorage.setItem('dd-bizc', JSON.stringify(L)); window.__biz.BZ.mem = {}; });
  ok((await H.pend(p, 'ice_park')) === 0, 'no clock here: nothing pending'); await p.evaluate(() => { window.__biz.BZ.adoptT = 0; }); await H.tick(p, 2);
  const L = (await H.st(p)).L.b.ice_park, nw = await H.now(p); ok(L && Math.abs(L.lc - nw) < 2000, 'the clock starts now', [L, nw]);
  await H.setT(p, nw + HR); ok((await H.pend(p, 'ice_park')) > 0, 'and income builds from there');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
