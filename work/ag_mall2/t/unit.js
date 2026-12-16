// a mall unit, solo: lease it (prompt -> panel -> shop type), recorded once in STATE and on the device, accrual through the business core (1 h, upkeep,
// the 10 h cap), collect at the counter by F and by a tap, a second press pays 0; the Business panel lists it; SafeHaus sells shop security (upkeep from
// now on only); NPC shoplifters (seeded slots, once per slot id, a reload does not repeat one); selling refunds the security once.
const H = require('./mh.js'), ok = H.ok;
const S = p => p.evaluate(() => { const B = window.__biz, M = window.__mall2; return { cash: window.__drive.MONEY.v, o: B.bzState().o.mall_u13, u: M.mlUs().u.mall_u13, g: M.mlRd().g.mall_u13, L: B.bzLocal().b.mall_u13, pend: B.bzState().o.mall_u13 ? B.bzPending('mall_u13') : null }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, null);
  await H.setCash(p, 300000);
  // the prompt at the empty unit 13, then the panel with the shop types
  await H.atTill(p, 1); await H.tick(p, 4);
  const pr = await p.evaluate(() => ({ act: window.__mall2.ML.act && window.__mall2.ML.act.k, t: document.getElementById('mlP').textContent, vis: !document.getElementById('mlP').hidden, bz: !document.getElementById('bzP').hidden }));
  ok(pr.act === 'lease' && pr.vis && !pr.bz && /Mall unit 13 to lease · \$36,000/.test(pr.t), 'the lease prompt at unit 13: ' + pr.t);
  await H.key(p, 'KeyF'); await H.tick(p, 2);
  const pan = await p.evaluate(() => ({ on: window.__mall2.ML.pan, btn: [...document.querySelectorAll('#mlPan button')].map(b => b.dataset.ml).filter(Boolean), foc: (document.querySelector('#mlPan button.foc') || {}).dataset }));
  ok(pan.on && pan.btn.filter(t => /^buy:mall_u13:/.test(t)).length === 4 && pan.foc && /^buy:mall_u13/.test(pan.foc.ml), 'F opens the panel on unit 13 with 4 shop types: ' + pan.btn.filter(t => /^buy:mall_u13/.test(t)).join(' '));
  await H.key(p, 'ArrowRight'); await H.key(p, 'ArrowRight'); const f2 = await p.evaluate(() => document.querySelector('#mlPan button.foc').dataset.ml);
  ok(f2 === 'buy:mall_u13:jewel', 'arrows move along the types: ' + f2);
  await H.key(p, 'Enter'); await H.tick(p, 2); let s = await S(p);
  ok(s.cash === 264000 && s.o && s.o.lv === 0 && s.u && s.u.ty === 'jewel' && s.u.at === s.o.at && s.g && s.g.ty === 'jewel' && s.L && s.L.lc === s.o.at, 'Enter leases it as a jeweller: dd-biz, dd-mallu (STATE) and dd-mallr.g agree, the clock starts now', s);
  ok(await p.evaluate(() => window.__mall2.mlUnitBuy('mall_u13', 'toys')) === 0 && (await S(p)).cash === 264000, 'leasing it again is refused');
  await H.key(p, 'Escape'); await H.tick(p, 2);
  // accrual: 1 h, upkeep, the 10 h cap (sun, day)
  const t0 = await H.M2(p, () => Date.now());
  const r = await p.evaluate(t0 => { const B = window.__biz, d = B.BZ.defs.get('mall_u13'); let day = t0, nt = t0; while (B.bzNight(day)) day += 20000; while (!B.bzNight(nt)) nt += 20000;
    return { g1: Math.round(B.bzRate0(d, day)), gn: Math.round(B.bzRate0(d, nt)), net: Math.round(B.bzNetHr(d, 0, day)), up: d.upkeepPerHr, p1: B.bzPending('mall_u13', t0 + 3600000), p10: B.bzPending('mall_u13', t0 + 10 * 3600000), p11: B.bzPending('mall_u13', t0 + 11 * 3600000), p30: B.bzPending('mall_u13', t0 + 30 * 3600000) }; }, t0);
  console.log(JSON.stringify(r));
  ok(r.g1 === 1375 && r.gn === 2002 && r.up === 230 && r.net === 1145 && r.p1 > 1145 && r.p1 < 2002 - 230, 'jeweller in the sun: $1,375/hr by day (1100 x 1.25 mall crowd), $2,002 at night (x1.3 casino winners x1.4), $230 upkeep; 1 h (day and night) = ' + r.p1);
  ok(r.p10 === r.p11 && r.p11 === r.p30 && r.p10 > 5 * r.p1, 'the 10 h cap: same at 10 h, 11 h and 30 h (' + r.p10 + ')');
  // collect at the counter: the business prompt, F once, then 0
  await p.evaluate(() => { window.__vt += 3600000; window.__mall2.ML.slT = 1e9; }); await H.atTill(p, 1); await H.tick(p, 4);
  const cp = await p.evaluate(() => ({ act: window.__biz.BZ.act, t: document.getElementById('bzP').textContent, ml: !document.getElementById('mlP').hidden }));
  ok(cp.act && cp.act.k === 'collect' && cp.act.id === 'mall_u13' && !cp.ml && /Collect · Jeweller/.test(cp.t), 'at the counter: the business prompt "' + cp.t + '" (and not ours)');
  const pe = (await S(p)).pend, c0 = (await S(p)).cash; await H.key(p, 'KeyF'); await H.tick(p, 2); const c1 = (await S(p)).cash; await H.key(p, 'KeyF'); await H.tick(p, 2); const c2 = (await S(p)).cash;
  ok(Math.abs(c1 - c0 - pe) <= 2 && c2 === c1, 'F collects ' + (c1 - c0) + ' once; a second F pays 0');
  // away from the counter nothing collects
  await H.atTill(p, 1, 8); await p.evaluate(() => { window.__vt += 3600000; }); await H.tick(p, 3);
  ok((await p.evaluate(() => window.__biz.bzCollect('mall_u13'))) === 0, 'away from the counter bzCollect pays 0');
  // the Business panel lists the owned unit (and nothing for the empty one)
  await p.evaluate(() => window.__biz.bzPanel(true)); await H.tick(p, 2);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#bzPan .bzL li')].map(li => li.dataset.id));
  ok(rows.length === 8 && rows.includes('mall_u13') && !rows.includes('mall_u1'), 'the Business panel lists the 7 sites + the leased unit (' + rows.length + ')', rows);
  await p.evaluate(() => window.__biz.bzPanel(false));
  // SafeHaus: the "Shop security" counter rows; buying an alarm from the shop
  const sec = await p.evaluate(() => { const D = window.__drive, d = D.SHOPS.find(s => s.def.id === 'sec').def; return { cats: d.cats, rows: D.shopStock(d, 'Shop security').map(r => r.name + ' ' + r.right) }; });
  ok(sec.cats.includes('Shop security') && sec.rows.length === 3 && /Mall unit 13 · Shop alarm \$9,000/.test(sec.rows[0]), 'SafeHaus has a Shop security category: ' + sec.rows.join(' | '));
  await H.atTill(p, 1); const pA = (await S(p)).pend, upA = await p.evaluate(() => window.__biz.BZ.defs.get('mall_u13').upkeepPerHr), cA = (await S(p)).cash;
  await p.evaluate(() => { const D = window.__drive, d = D.SHOPS.find(s => s.def.id === 'sec').def; D.shopStock(d, 'Shop security')[0].buy(); });
  s = await S(p); const upB = await p.evaluate(() => window.__biz.BZ.defs.get('mall_u13').upkeepPerHr);
  ok(s.cash === cA - 9000 && s.u.sec === 1 && s.g.sec === 1 && upB === upA + 60 && Math.abs(s.pend - pA) <= 2 && s.L.bank >= pA - 2, 'alarm fitted: -$9,000, STATE + device agree, upkeep +$60, what had built up was banked (' + pA + ' -> ' + s.pend + ')', [s.u, s.g, upA, upB, s.L]);
  const tA = await H.M2(p, () => Date.now()); await p.evaluate(() => { window.__vt += 3600000; }); await H.tick(p, 2); const pB = (await S(p)).pend;
  const sg = await p.evaluate(tA => { const B = window.__biz, d = B.BZ.defs.get('mall_u13'), n = B.bzSeg(d, 0, tA, tA + 3600000); d.upkeepPerHr -= 60; const o = B.bzSeg(d, 0, tA, tA + 3600000); d.upkeepPerHr += 60; return [Math.round(n), Math.round(o)]; }, tA);
  ok(Math.abs(pB - pA - sg[0]) <= 3 && sg[1] - sg[0] === 60, 'the next hour earns $60 less than it would have (' + (pB - pA) + ' vs ' + sg[1] + '); the past is not repriced', sg);
  for (const b of [2, 4]) await p.evaluate(b => window.__mall2.mlSecBuy('mall_u13', b), b);
  s = await S(p); ok(s.u.sec === 7 && (await p.evaluate(() => window.__biz.BZ.defs.get('mall_u13').upkeepPerHr)) === 230 + 60 + 140 + 50, 'guard and floor safe too: upkeep $480/hr');
  ok(await p.evaluate(() => window.__mall2.mlSecBuy('mall_u13', 2)) === 0, 'a second guard is refused');
  // shoplifters: with all three, chance ×0.4 and half the amount; find a slot with an event and check it applies once, also after a reload
  const ev = await p.evaluate(() => { const M = window.__mall2, R = M.mlRd(), o = window.__biz.bzState().o.mall_u13, C = M.MLC, H = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const now = Date.now(); for (let s = Math.floor(now / C.SLOT) + 1; s < Math.floor(now / C.SLOT) + 400; s++) { const te = s * C.SLOT + Math.floor(H(R.id + 'mall_u13t' + s) * C.SLOT); if (H(R.id + 'mall_u13p' + s) < C.SLP * 0.5 * 0.8) return { s, te }; } return null; });
  ok(!!ev, 'a shoplifter slot found ahead: ' + JSON.stringify(ev));
  await p.evaluate(te => { window.__vt = te + 5000; window.__mall2.ML.slT = 0; }, ev.te); await H.tick(p, 3); const sl0 = await S(p);
  const sl = await p.evaluate(() => { const R = window.__mall2.mlRd(); return { sl: R.sl, log: R.log.slice(-1)[0] }; });
  const took = sl.log && /A shoplifter took \$([\d,]+)/.exec(sl.log[1]); const tk = took ? +took[1].replace(/,/g, '') : 0;
  ok(sl.sl.includes('sl:mall_u13:' + ev.s) && tk > 0 && tk <= 150, 'the shoplifter took $' + tk + ' (with the safe: at most $150), recorded by slot id', sl);
  await H.reload(p); await p.evaluate(() => { window.__mall2.ML.slT = 0; }); await H.tick(p, 6); const sl1 = await S(p), sl2 = await p.evaluate(() => window.__mall2.mlRd().sl.length);
  ok(sl1.pend >= sl0.pend && sl2 === sl.sl.length, 'after a reload the same slot does not take again', [sl0.pend, sl1.pend]);
  // sell: 50% of lease + security, once; the device and STATE records go
  const before = (await S(p)).cash; await H.atTill(p, 1, 8); const val = await p.evaluate(() => { const B = window.__biz; return B.bzWorth(B.BZ.defs.get('mall_u13'), B.bzState().o.mall_u13); });
  const sold = await p.evaluate(() => [window.__biz.bzSell('mall_u13'), window.__biz.bzSell('mall_u13')]); s = await S(p);
  ok(val === 36000 + 9000 + 18000 + 14000 && sold[0] === 38500 && sold[1] === 0 && s.cash === before + 38500 && !s.o && !s.u && !s.g, 'sold for 50% of $77,000 (lease + security) once; records cleared', [val, sold]);
  ok(await p.evaluate(() => window.__mall2.mlUnitBuy('mall_u13', 'toys')) === 36000 && (await S(p)).u.sec === 0 && (await S(p)).pend === 0, 'a new lease starts with no security and nothing waiting');
  await H.atTill(p, 1); await H.tick(p, 4); await H.shot(p, 'unit-counter.png');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 4)); await p.context().browser().close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
