// two tabs of one player (one browser context: shared localStorage, dd-cash adopted across tabs by the biz block's storage listener; each tab its own
// presence in the room, both with the same m2 device id). Adapted from ag_int/t/cash.js (two tabs, one ledger) on the mh.js world.
// (a) robbery while the owner has two tabs open: exactly one debit from the unit and one robber credit per raid; also with the owner's first tab frozen
//     (a background tab whose stale presence the robber sees first).
// (b) a billboard ad while the owner has two tabs open, and while the buyer has two tabs open: each side pays or receives exactly once; also frozen-first.
// FILE=/abs/index.html node t/tabs2.js
const H = require('./mh.js'), ok = H.ok;
const adv = (W, ms) => Promise.all(W.P.map(p => p.evaluate(ms => { window.__vt += ms; }, ms)));
async function until(W, p, f, max, dt, arg) { for (let i = 0; i < (max || 400); i++) { if (await p.evaluate(f, arg)) return i; await W.step(1, dt || 0.1); } return -1; }
/* a second tab of `base`'s player: same context (localStorage), its own presence tag; the clock set to base's */
async function tab(W, base, tag) { const vt = await base.evaluate(() => window.__vt); const p = await H.pageIn(base.ctx, tag); const nm = await base.evaluate(() => window.__drive.NET.name);
  await p.evaluate(n => { window.__drive.NET.name = n; }, nm); await H.start(p, vt); W.P.push(p); await W.sync(); return p; }
const settle = async (W) => { for (const p of W.P) await p.waitForTimeout(60); await W.step(2, 0.1); for (const p of W.P) await p.waitForTimeout(60); };
const money = p => p.evaluate(() => ({ v: window.__drive.MONEY.v, ls: +localStorage.getItem('dd-cash') }));
const uSt = p => p.evaluate(() => { const M = window.__mall2, R = M.mlRd(), B = window.__biz; return { pend: B.bzPending('mall_u1'), ra: R.ra.map(a => [a[1], a[3], a[4], a[6]]), lc: (B.bzLocal().b.mall_u1 || {}).lc, t: Date.now() }; });

async function robWorld(br, frozenFirst) {
  const W = new H.Q(br); const A1 = await W.add('a'); await H.setCash(A1, 100000);
  ok(await A1.evaluate(() => window.__mall2.mlUnitBuy('mall_u1', 'cafe')) === 40000, (frozenFirst ? '[frozen] ' : '') + 'A leases unit 1 (tab A1)');
  const A2 = await tab(W, A1, 'a2'); const B = await W.add('b'); await H.setCash(B, 5000);
  ok(await A2.evaluate(() => !!window.__biz.BZ.defs.get('mall_u1') && window.__mall2.mlRd().id) === await A1.evaluate(() => window.__mall2.mlRd().id), 'tab A2 owns the unit too, with the same device id');
  await adv(W, 3 * 3600000); await W.step(5, 0.1);
  await H.atTill(A1, 0, -14); await H.atTill(A2, 0, -12); await H.atTill(B, 0); await W.step(10, 0.1);
  const m2 = await Promise.all([A1, A2].map(p => p.evaluate(() => window.__myPres && window.__myPres.m2)));
  ok(m2[0] && m2[1] && m2[0].slice(0, 4) === m2[1].slice(0, 4), 'both owner tabs advertise the unit with one id: ' + m2.join(' / '));
  return { W, A1, A2, B };
}
async function raid(W, A, B, label) {   /* B robs A's unit once (cover over); returns what moved */
  await H.atTill(B, 0); await W.step(3, 0.1);
  const u0 = await uSt(A), a0 = await money(A), b0 = await money(B), rg0 = await B.evaluate(() => window.__mall2.mlRd().rg.length);
  const pt = await B.evaluate(() => document.getElementById('mlP').hidden ? '' : document.getElementById('mlP').textContent);
  await H.key(B, 'KeyF'); await W.step(2, 0.1);
  const n = await until(W, B, (rg0) => { const R = window.__mall2.mlRd(); return R.rg.length > rg0 || (!R.rp && !window.__mall2.ML.raid); }, 700, 0.1, rg0);
  await settle(W); await W.step(20, 0.1); await settle(W);
  const u1 = await uSt(A), a1 = await money(A), b1 = await money(B), rg1 = await B.evaluate(() => window.__mall2.mlRd().rg.length);
  const others = await Promise.all(W.P.filter(p => p !== B).map(p => money(p)));
  const add = u1.ra.slice(u0.ra.length), e = add[0] || [], take = e[3], pay = e[2];
  const log = await B.evaluate(() => window.__mall2.mlRd().log.slice(-1)[0]);
  console.log(label, 'prompt', JSON.stringify(pt), 'steps', n, 'ledger+', JSON.stringify(add), 'pend', u0.pend, '->', u1.pend, 'B', b0.v, '->', b1.v, 'owner tabs', JSON.stringify(others), 'robber log', JSON.stringify(log));
  ok(add.length === 1 && e[1] === 0, label + ': the owner\'s ledger got exactly one answer (code ' + e[1] + ')', add);
  const acc = await A.evaluate(([t0, t1]) => { const B = window.__biz, d = B.BZ.defs.get('mall_u1'); return Math.ceil(Math.max(0, B.bzNetHr(d, 0, t0)) * (t1 - t0) / 3600000); }, [u0.t, u1.t]);   /* income that accrued meanwhile */
  ok(u1.pend - (u0.pend - take) >= -3 && u1.pend - (u0.pend - take) <= acc + 3 && u1.lc === u0.lc, label + ': the unit was debited once: pending ' + u0.pend + ' -> ' + u1.pend + ' (take ' + take + ', +' + acc + ' accrued meanwhile)');
  ok(rg1 === rg0 + 1 && b1.v === b0.v + pay && b1.ls === b1.v, label + ': the robber was credited once: +' + (b1.v - b0.v) + ' (pay ' + pay + ')', [b0, b1, rg0, rg1]);
  ok(others.every(m => m.v === a0.v && m.ls === a0.v), label + ': the owner\'s cash is untouched in every tab ($' + a0.v + ')', others);
  return { take, pay };
}
async function adWorld(br, ownerTabs, buyerTabs, frozenFirst) {
  const W = new H.Q(br); const A1 = await W.add('a'); await H.setCash(A1, 100000);
  ok(await A1.evaluate(() => window.__mall2.mlBoardBuy('bb_s1')) === 24000, 'A rents billboard bb_s1');
  const B1 = await W.add('b'); await H.setCash(B1, 20000);
  const A2 = ownerTabs > 1 ? await tab(W, A1, 'a2') : null, B2 = buyerTabs > 1 ? await tab(W, B1, 'b2') : null;
  await W.step(10, 0.1); return { W, A1, A2, B1, B2 };
}
async function adBuy(W, A, Bs, label, buyerTab) {   /* the buyer (from buyerTab) offers; returns the movement on both sides */
  const ad = await A.evaluate(() => window.__mall2.MLB[3].adP); const a0 = await money(A), b0 = await money(buyerTab);
  const n0 = await A.evaluate(() => window.__mall2.mlRd().ao.length);
  const sent = await buyerTab.evaluate(() => { const M = window.__mall2; M.ML.tx = 'Bo\'s Burgers'; const r = M.ML.peers.find(q => (q.m2.own >> (2 + 3)) & 1); return r ? M.mlAdOffer(r.m2.id, 3) : 'no owner peer'; });
  ok(sent === true, label + ': the offer is sent', sent);
  const n = await until(W, buyerTab, () => { const a = window.__mall2.mlRd().ab.slice(-1)[0]; return a && (a.st === 3 || a.st === 8 || a.st === 7); }, 400, 0.1);
  await settle(W); await W.step(30, 0.1); await settle(W);
  const ao = await A.evaluate(() => window.__mall2.mlRd().ao.map(a => [a.r, a.st, a.p])), ab = await buyerTab.evaluate(() => window.__mall2.mlRd().ab.map(a => [a.r, a.st, a.p]));
  const own = await Promise.all(W.P.filter(p => p.tag[0] === 'a').map(money)), buy = await Promise.all(W.P.filter(p => p.tag[0] === 'b').map(money));
  console.log(label, 'steps', n, 'ad', ad, 'ao', JSON.stringify(ao), 'ab', JSON.stringify(ab), 'owner tabs', JSON.stringify(own), 'buyer tabs', JSON.stringify(buy));
  ok(n >= 0 && ab.slice(-1)[0][1] === 3 && ao.length === n0 + 1 && ao.slice(-1)[0][1] === 3, label + ': one accepted, paid, confirmed ad in each ledger', [ao, ab]);
  ok(own.every(m => m.v === a0.v + ad && m.ls === a0.v + ad), label + ': the owner received exactly once in every tab: $' + a0.v + ' -> ' + own.map(m => m.v).join('/') + ' (+' + ad + ')', own);
  ok(buy.every(m => m.v === b0.v - ad && m.ls === b0.v - ad), label + ': the buyer paid exactly once in every tab: $' + b0.v + ' -> ' + buy.map(m => m.v).join('/') + ' (-' + ad + ')', buy);
}

(async () => { const br = await H.chromium.launch();
  /* (a) robbery, two live owner tabs, several raids (the tabs tick concurrently) */
  { const { W, A1, A2, B } = await robWorld(br, false);
    for (let k = 0; k < 4; k++) { await raid(W, k % 2 ? A2 : A1, B, '(a) raid ' + (k + 1) + ', owner 2 tabs'); await adv(W, 16 * 60000); await W.step(5, 0.1); }
    ok(W.errs().length === 0, '(a) no page errors', W.errs().slice(0, 3)); await Promise.all(br.contexts().map(c => c.close())); }
  /* (a') the owner's first tab is frozen (background: its stale presence stays in the room, listed first); the second tab answers */
  { const { W, A1, A2, B } = await robWorld(br, true);
    await W.freeze('a'); await W.step(5, 0.1);
    const order = await B.evaluate(() => window.__mall2.ML.peers.map(r => r.m2.id + (r.m2.q ? r.m2.q.k : '-')));
    console.log('robber sees owner peers', JSON.stringify(order));
    await raid(W, A2, B, '(a\') raid, owner tab 1 frozen');
    await adv(W, 16 * 60000); await W.step(5, 0.1); await raid(W, A2, B, '(a\') second raid, owner tab 1 frozen');
    ok(W.errs().length === 0, '(a\') no page errors', W.errs().slice(0, 3)); await Promise.all(br.contexts().map(c => c.close())); }
  /* (b) ads: owner with two tabs */
  { const { W, A1, A2, B1 } = await adWorld(br, 2, 1);
    await adBuy(W, A1, [B1], '(b) ad 1, owner 2 tabs', B1); await adv(W, 61 * 60000); await W.step(5, 0.1); await adBuy(W, A2, [B1], '(b) ad 2, owner 2 tabs', B1);
    ok(W.errs().length === 0, '(b) owner 2 tabs: no page errors', W.errs().slice(0, 3)); await Promise.all(br.contexts().map(c => c.close())); }
  /* (b) ads: buyer with two tabs (the offer from either) */
  { const { W, A1, B1, B2 } = await adWorld(br, 1, 2);
    await adBuy(W, A1, [B1, B2], '(b) ad 1, buyer 2 tabs (offer from B1)', B1); await adv(W, 61 * 60000); await W.step(5, 0.1); await adBuy(W, A1, [B1, B2], '(b) ad 2, buyer 2 tabs (offer from B2)', B2);
    ok(W.errs().length === 0, '(b) buyer 2 tabs: no page errors', W.errs().slice(0, 3)); await Promise.all(br.contexts().map(c => c.close())); }
  /* (b') frozen first tabs: the owner's first tab frozen; then the buyer's first tab frozen */
  { const { W, A1, A2, B1 } = await adWorld(br, 2, 1); await W.freeze('a'); await W.step(5, 0.1);
    await adBuy(W, A2, [B1], '(b\') ad, owner tab 1 frozen', B1);
    ok(W.errs().length === 0, '(b\') owner frozen: no page errors', W.errs().slice(0, 3)); await Promise.all(br.contexts().map(c => c.close())); }
  { const { W, A1, B1, B2 } = await adWorld(br, 1, 2); await W.freeze('b'); await W.step(5, 0.1);
    await adBuy(W, A1, [B2], '(b\') ad, buyer tab 1 frozen (offer from B2)', B2);
    ok(W.errs().length === 0, '(b\') buyer frozen: no page errors', W.errs().slice(0, 3)); await Promise.all(br.contexts().map(c => c.close())); }
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
