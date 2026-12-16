// pay once: the government sale pays once by 's:id' (the ledger first, then the cash): first ever max($450,000, 3.6 x the pieces), later ones at most one a
// week, 72 h apart, max($150,000, 3.6 x). Reload: still paid once, nothing to sell. Import: an older dd-mech (unsold) is refused by the haul's 'm:id' mark; an older dd-haul that still holds the spent pieces cannot build
// again. Night market: full 1.65 x, partial 55 %, or a sting (no pay, seized, three stars), fixed at assembly (a reload does not reroll). Two sells at once in one tab: paid once. A clock behind the
// ledger moves no money. An imported dd-cash survives pagehide (this block writes no dd-cash then). Every payout stays within $1,000,000.
const H = require('./mk'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearMech(p); await H.setCash(p, 1000000); await H.foot(p); await H.atSite(p);
  const M = (f, a) => p.evaluate(f, a); const as = async () => { const r = await M(() => window.__mech.cwAssemble()); await H.settle(p); return r; };
  const sell = async how => { const r = await M(h => window.__mech.cwSell(h), how); await H.settle(p); return r; };
  /* first: the pilot set to the government */
  const oldHaul = await M(() => localStorage.getItem('dd-haul') || ''); await H.giveSet(p, 3); const haulWithSet = await M(() => localStorage.getItem('dd-haul'));
  let r = await as(); ok(r.ok && r.val === 120000, 'a pilot crawler (pieces worth $120,000)', r); const c0 = await H.cash(p); const mechBefore = await M(() => localStorage.getItem('dd-mech'));
  const two = await M(() => Promise.all([window.__mech.cwSell('gov'), window.__mech.cwSell('gov')])); await H.settle(p); let c1 = await H.cash(p);
  ok(two.filter(q => q.ok).length === 1 && c1 - c0 === 450000 && two.find(q => q.ok).pay === 450000, 'the first government sale pays $450,000, once (two calls at once)', [two, c1 - c0]);
  let R = await H.rd(p); ok(R.mk.st === 'sold' && R.paid.includes('s:' + R.mk.id) && R.done.includes('F') && R.won === 450000, 'the ledger: sold, s:id, tier F', R);
  await H.reload(p); await H.atSite(p); r = await sell('gov'); ok(!r.ok && (await H.cash(p)) === c1, 'after a reload: nothing to sell, cash ' + c1, r);
  /* import the older dd-mech (the crawler still unsold): the haul's mark refuses it */
  { const mechAfter = await M(() => localStorage.getItem('dd-mech')); await M(s => localStorage.setItem('dd-mech', s), mechBefore); await H.reload(p); await H.atSite(p);
    const a = await sell('gov'), b = await M(() => window.__mech.cwKeep()); await H.settle(p); ok(!a.ok && !b.ok && /already gone/.test(a.why) && (await H.cash(p)) === c1, 'an imported older dd-mech (unsold): neither sold again nor kept', [a, b]);
    await M(s => localStorage.setItem('dd-mech', s), mechAfter); await H.reload(p); await H.atSite(p); }
  /* import an older dd-haul that still holds the spent set */
  await M(s => localStorage.setItem('dd-haul', s), haulWithSet); await H.reload(p); await H.atSite(p); r = await as(); ok(!r.ok && (await H.cash(p)) === c1 && /complete artifact set/.test(r.why), 'an imported older dd-haul with the spent pieces: no second crawler', r);
  await M(s => localStorage.setItem('dd-haul', s || '{}'), oldHaul); await H.reload(p); await H.atSite(p);
  /* a second crawler: the week tier and the 72 h cooldown */
  await H.giveSet(p, 0); r = await as(); ok(r.ok, 'a relay crawler'); r = await sell('gov'); ok(!r.ok && /next sale in|this week/.test(r.why), 'the same week: refused (' + r.why + ')', r);
  const now = await M(() => Date.now()); const t2 = await M(n => { const M = window.__mech; return (M.cwWk(n) + 1) * M.CWWK + M.CWW0 + 3600000; }, now);
  await H.setT(p, Math.max(t2, now + 72 * 3600000 + 60000)); await H.tick(p, 2); c1 = await H.cash(p); r = await sell('gov'); const c2 = await H.cash(p);
  ok(r.ok && r.pay === 150000 && c2 - c1 === 150000 && /^W\d+$/.test(r.tier), 'next week: the relay crawler pays the $150,000 floor (3.6 x $20,000 is less)', [r, c2 - c1]);
  /* the night market: each buyer, fixed at assembly */
  const seeds = await M(() => { const M = window.__mech, o = {}; for (let sd = 1; sd < 500 && Object.keys(o).length < 3; sd++) { const b = M.cwBuyer({ sd }); if (!(b in o)) o[b] = sd; } return o; });
  let wk = await M(() => window.__mech.cwWk(Date.now()));
  for (const b of ['full', 'part', 'sting']) {
    wk++; const tt = await M(w => w * window.__mech.CWWK + window.__mech.CWW0 + 3600000, wk); await H.setT(p, tt); await H.night(p, true); await H.tick(p, 2);
    await H.giveSet(p, 3); r = await as(); ok(r.ok, b + ': a pilot crawler'); await M(sd => { const M = window.__mech, R = M.cwRd(); R.mk.sd = sd; M.cwWr(R); }, seeds[b]);
    await H.reload(p); await H.night(p, true); await H.atSite(p); const bb = await M(() => window.__mech.cwBuyer(window.__mech.cwRd().mk)); ok(bb === b, b + ': the buyer survives a reload', bb);
    const w0 = await M(() => window.__drive.WANTED.lv); c1 = await H.cash(p); r = await sell('nm'); const c3 = await H.cash(p), R3 = await H.rd(p);
    const full = Math.min(1000000, Math.round(432000 * 1.65 / 1000) * 1000);
    if (b === 'full') ok(r.ok && r.pay === full && c3 - c1 === full && R3.mk.st === 'sold', 'night market, an honest buyer: ' + full + ' (1.65 x $432,000)', [r, c3 - c1]);
    if (b === 'part') ok(r.ok && r.pay === Math.round(full * 0.55 / 1000) * 1000 && c3 - c1 === r.pay && R3.mk.st === 'sold', 'night market, a short-paying buyer: 55 % (' + r.pay + ')', [r, c3 - c1]);
    if (b === 'sting') ok(r.ok && r.pay === 0 && c3 === c1 && R3.mk.st === 'seized' && (await M(() => window.__drive.WANTED.lv)) >= 3 && !R3.done.includes('W' + wk), 'night market, a sting: no pay, seized, three stars, the week not used', [r, w0, R3.done]);
    r = await sell('nm'); ok(!r.ok && (await H.cash(p)) === c3, b + ': a second sale pays nothing', r);
    await M(() => window.__drive.clearWanted && window.__drive.clearWanted()); await H.night(p, false); }
  /* a clock behind the ledger */
  await H.giveSet(p, 1); await M(() => { const M = window.__mech, R = M.cwRd(); R.seen = Date.now() + 10 * 60000; M.cwWr(R); }); c1 = await H.cash(p); r = await as(); ok(!r.ok && /clock/.test(r.why) && (await H.cash(p)) === c1, 'a clock behind the ledger: refused', r);
  await M(() => { const M = window.__mech, R = M.cwRd(); R.seen = 0; M.cwWr(R); });
  /* an imported dd-cash survives pagehide */
  { const q2 = await H.pageIn(p.ctx, null); await q2.evaluate(() => { const D = window.__drive; D.MONEY.v = 123456; localStorage.setItem('dd-cash', '123456'); }); await q2.close(); }   /* another tab of the profile imports dd-cash (a storage event here) */
  await H.tick(p, 3); const ci = await M(() => [localStorage.getItem('dd-cash'), window.__drive.MONEY.v]);
  await M(() => { dispatchEvent(new Event('pagehide')); }); const ca = await M(() => localStorage.getItem('dd-cash'));
  await H.reload(p); const cr = await M(() => [localStorage.getItem('dd-cash'), window.__drive.MONEY.v]);
  const src = require('fs').readFileSync(require('path').join(__dirname, '../src/mech.js'), 'utf8');
  ok(ci[0] === '123456' && ci[1] === 123456 && ca === '123456' && cr[0] === '123456' && cr[1] === 123456 && !/pagehide|beforeunload|unload'|visibilitychange/.test(src) && (src.match(/addCash\(/g) || []).length === 2,
    'an imported dd-cash is adopted, survives pagehide and a reload; the block has no unload handler and two addCash calls (fee, payout)', [ci, ca, cr]);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
