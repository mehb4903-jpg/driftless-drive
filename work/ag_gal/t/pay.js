// pay once: a banked chest pays once by 'c:claim:i' (the ledger first, then the cash). Reload: the chest stays paid and a replayed carry pays 0. Two bank
// calls at once in one tab pay once. Import: an older dd-haul that still holds the spent chart comes back (reload, and live): the chart cannot be dug, cannot
// open another claim, and the permit is not sold on it. An imported dd-cash survives pagehide (this block writes no dd-cash then). A clock behind the
// ledger moves no money; a full safe refuses and keeps the gold in hand. The relic comes once: replaying the strongbox gives no second relic.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearGal(p);
  const w = await H.nextWin(p, H.VT0); await H.prep(p, { cash: 100000 }); const oldHaul = await p.evaluate(() => localStorage.getItem('dd-haul'));
  const mapId = await p.evaluate(() => window.__haul.haulList('map')[0].id);
  await H.setT(p, w.a - 60000); await p.evaluate(() => window.__gal.gnPermit()); await H.inStorm(p, w);
  await H.pry(p, 0); await H.pry(p, 1); await H.surface(p); let R = await H.rd(p), c1 = await H.cash(p);
  ok(R.paid.includes('c:F:0') && R.paid.includes('c:F:1') && c1 === 75000 + 160000 && R.rel, 'banked the strongbox and a chest: $160,000 and the relic', { c1, paid: R.paid });
  const rel = R.rel.id;
  /* reload, replay */
  await H.reload(p); R = await H.rd(p); ok(R.paid.includes('c:F:1') && R.rel && R.rel.id === rel && (await H.cash(p)) === c1, 'after a reload: paid ids, relic and cash as they were');
  await H.inStorm(p, w, 120000); let r = await p.evaluate(() => { const G = window.__gal; G.GN.carry = { cl: 'F', w: 'x', ii: [0, 1], bank: true }; return G.gnBank(); });
  R = await H.rd(p); ok(r.ok && r.pay === 0 && (await H.cash(p)) === c1 && R.rel.id === rel && R.paid.filter(k => k === 'c:F:0').length === 1, 'a replayed carry of paid chests pays 0, no second relic', r);
  await p.evaluate(() => { window.__gal.GN.carry = null; });
  /* two bank calls at once */
  await H.pry(p, 2); const rr = await p.evaluate(() => { const G = window.__gal; return Promise.all([G.gnBank(), G.gnBank()]); }); await H.tick(p, 3); await p.waitForTimeout(100);
  ok(rr.reduce((a, q) => a + (q.pay || 0), 0) === 60000 && (await H.cash(p)) === c1 + 60000 && (await H.rd(p)).paid.filter(k => k === 'c:F:2').length === 1, 'two bank calls at once pay once ($60,000)', rr);
  await p.evaluate(() => { window.__gal.GN.carry = null; }); const c2 = await H.cash(p);
  /* import: the old haul with the spent chart, by reload and live */
  for (const how of ['reload', 'live']) { await p.evaluate(s => localStorage.setItem('dd-haul', s), oldHaul); if (how === 'reload') await H.reload(p); else await p.evaluate(() => { window.__fish.FI.rec = null; });
    await H.tick(p, 3); const s = await p.evaluate(id => ({ inBag: window.__haul.haulList('map').some(m => m.id === id), maps: window.__gal.fiMaps().map(m => m.id), dig: window.__fish.FI ? 0 : 0 }), mapId);
    const dig = await p.evaluate(id => window.__gal.fiDigPay(id), mapId); await H.tick(p, 2);
    ok(s.inBag && !s.maps.includes(mapId) && dig === 0 && (await H.cash(p)) === c2, how + ': the restored chart is back in the bag, but not on the map and not diggable (pays 0)', [s, dig]); }
  /* the restored chart cannot open another claim */
  await p.evaluate(() => { const G = window.__gal, R = G.gnRd(); for (const i of [3, 4, 5]) R.paid.push('c:F:' + i); R.done.push('F'); R.cl = null; R.last = 0; G.gnWr(R); });
  const nw = await p.evaluate(t => (window.__gal.gnWk(t) + 1) * window.__gal.GNWK + window.__gal.GNW0, w.a), w2 = await H.nextWin(p, nw); await H.setT(p, w2.a - 60000); await H.tick(p, 2);
  r = await p.evaluate(() => window.__gal.gnPermit()); ok(!r.ok && /treasure map/.test(r.why) && (await H.cash(p)) === c2, 'the spent chart does not buy a permit for the weekly hoard', r);
  r = await p.evaluate(() => { const G = window.__gal, R = G.gnRd(); R.paid.push('p:' + G.gnNext(Date.now()).id); G.gnWr(R); return 1; }); await H.inStorm(p, w2);
  r = await p.evaluate(() => window.__gal.gnOpen(1)); ok(!r.ok && /treasure map/.test(r.why), 'nor open the hold, even with a permit', r);
  /* imported dd-cash survives pagehide */
  { const q2 = await H.pageIn(p.ctx, null); await q2.evaluate(() => { const D = window.__drive; D.MONEY.v = 123456; localStorage.setItem('dd-cash', '123456'); }); await q2.close(); }   /* another tab of the profile imports dd-cash (a storage event here) */
  await H.tick(p, 3); const ci = await p.evaluate(() => [localStorage.getItem('dd-cash'), window.__drive.MONEY.v]);
  await p.evaluate(() => { dispatchEvent(new Event('pagehide')); }); const ca = await p.evaluate(() => localStorage.getItem('dd-cash'));
  await H.reload(p); const cr = await p.evaluate(() => [localStorage.getItem('dd-cash'), window.__drive.MONEY.v]);
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/gal.js'), 'utf8');
  ok(ci[0] === '123456' && ci[1] === 123456 && ca === '123456' && cr[0] === '123456' && cr[1] === 123456 && !/pagehide|beforeunload|unload'|visibilitychange/.test(src) && (src.match(/addCash\(/g) || []).length === 2,
    'an imported dd-cash is adopted, survives pagehide and a reload; the block has no unload handler and two addCash calls (fee, payout)', [ci, ca, cr]);
  /* clock behind the ledger */
  await H.prep(p, { maps: 1 }); const now = await p.evaluate(() => Date.now()); await p.evaluate(n => { const G = window.__gal, R = G.gnRd(); R.seen = n + 10 * 60000; G.gnWr(R); }, now);
  const c3 = await H.cash(p); r = await p.evaluate(() => window.__gal.gnOpen(1)); const r2 = await p.evaluate(() => { const G = window.__gal; G.GN.carry = { cl: 'F', w: 'x', ii: [1], bank: true }; return G.gnBank(); });
  ok(!r.ok && /clock/.test(r.why) && !r2.ok && /clock/.test(r2.why) && (await H.cash(p)) === c3, 'a clock 10 min behind the ledger: nothing opens, nothing pays', [r, r2]);
  await p.evaluate(() => { const G = window.__gal, R = G.gnRd(); R.seen = 0; G.gnWr(R); G.GN.carry = null; });
  /* a full safe */
  r = await H.pry(p, 1); const W = r.carry && r.carry.cl; await H.setCash(p, 999990000); const rf = await p.evaluate(() => window.__gal.gnBank()); R = await H.rd(p);
  ok(W && /^W/.test(W) && !rf.ok && /safe is full/.test(rf.why) && !R.paid.includes('c:' + W + ':1') && (await H.cash(p)) === 999990000 && (await p.evaluate(() => !!window.__gal.GN.carry)), 'a full safe: refused, nothing paid, the gold stays in hand', rf);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
