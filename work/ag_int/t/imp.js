// Check 3: import / fresh-device double payouts. dd-biz and dd-truck are STATE (synced, imported); dd-bizc and dd-ftill are device-local.
// The importer is not in the page, so an import is simulated three ways: keys set then a reload; keys set live in the same tab (no storage
// event); keys set from a second tab (a storage event).
const H = require('./ih.js'), ok = H.ok, HR = H.HR;
const near = (a, b, d) => Math.abs(a - b) <= d;
const S = p => p.evaluate(() => ({ S: window.__biz.bzState(), L: window.__biz.bzLocal(), now: Date.now() }));
const setK = (p, k, v) => p.evaluate(([k, v]) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, [k, v]);
const getK = (p, k) => p.evaluate(k => localStorage.getItem(k), k);
const reload = H.reload;
const atSite = async (p, id) => { const q = await p.evaluate(id => window.__biz.bzPos(window.__biz.BZ.defs.get(id)), id); await H.foot(p); await p.evaluate(([x, z, y]) => { const D = window.__drive; D.teleport(x + Math.sin(y) * 2.6, z + Math.cos(y) * 2.6, y); D.P.vx = D.P.vz = 0; }, [q.x, q.z, q.yaw || 0]); await H.tick(p, 8); };
(async () => { const br = await H.chromium.launch();
  const ctx = await H.ctxNew(br); const p = await H.pageIn(ctx, {}); await H.start(p); await H.wipe(p); await H.setCash(p, 0);
  /* (a) a fresh device: dd-biz says lot_mall was bought 9 h ago; no dd-bizc */
  for (const how of ['reload', 'live', 'tab']) {
    await setK(p, 'dd-biz', null); await setK(p, 'dd-bizc', null); await p.evaluate(() => { window.__biz.BZ.mem = {}; }); await H.tick(p, 2);
    let now = await p.evaluate(() => Date.now()); const rec = { v: 1, ts: now - 9 * HR, o: { lot_mall: { lv: 0, ad: 0, at: now - 9 * HR, bid: 'imp' + how } } };
    if (how === 'reload') { await setK(p, 'dd-biz', rec); await reload(p); }
    else if (how === 'live') { await setK(p, 'dd-biz', rec); await p.evaluate(() => { window.__biz.BZ.mem = {}; }); }
    else { const q2 = await H.pageIn(ctx, {}); await q2.evaluate(r => localStorage.setItem('dd-biz', JSON.stringify(r)), rec); await q2.close(); }   /* another tab of the same profile writes it */
    const pend0 = await p.evaluate(() => window.__biz.bzPending('lot_mall'));
    await H.tick(p, 30 * 6); let s = await S(p); now = s.now;
    ok(pend0 <= 5 && s.L.b.lot_mall && near(s.L.b.lot_mall.lc, now, 8000), how + ': a 9 h old buy with no device clock: pending $' + pend0 + ', the clock starts at first sight (lc ' + Math.round((now - (s.L.b.lot_mall || {}).lc) / 1000) + ' s ago)', s.L);
    await p.evaluate(() => { window.__vt += 3600000; }); const p1 = await p.evaluate(() => window.__biz.bzPending('lot_mall'));
    ok(p1 > 300 && p1 < 3000, how + ': one hour later it has one hour of income ($' + p1 + '), not ten', p1);
  }
  /* (a2) a fresh device that never had a truck: dd-truck says owned, with upgrades; no dd-ftill */
  { await setK(p, 'dd-ftill', null); await setK(p, 'dd-truck', { v: 1, own: 1, col: '#2f6fd1', menu: [1, 1, 0, 0], prop: 1, pr: 3, up: [2, 2, 2], drv: 0, t: (await p.evaluate(() => Date.now())) - 9 * HR }); await reload(p);
    await p.waitForFunction(() => window.__truck.FTL.held, null, { timeout: 5000 }).catch(() => {});
    const c0 = await H.cash(p); const r = await p.evaluate(() => { const X = window.__truck; return { own: X.ftLoad().own, till: X.ftTill(), st: X.tmLoad(true).st, out: X.ftCashOut(true) }; });
    await H.tick(p, 30 * 4); ok(r.own === 1 && r.till === 0 && r.st.every(v => v === 0) && r.out === 0 && (await H.cash(p)) === c0, 'fresh device with an imported truck: owned, till $0, no stock, cash-out pays 0', r); }
  /* (b) sell on this device, then an older dd-biz that still owns it comes back */
  await H.setCash(p, 300000); await setK(p, 'dd-biz', null); await setK(p, 'dd-bizc', null); await p.evaluate(() => { window.__biz.BZ.mem = {}; }); await H.tick(p, 2);
  await p.evaluate(() => { window.__biz.bzBuy('lot_mall'); window.__biz.bzBuy('ice_park'); }); await p.evaluate(() => { window.__vt += 2 * 3600000; });
  const old = await getK(p, 'dd-biz');
  const sold = await p.evaluate(() => window.__biz.bzSell('lot_mall')); ok(sold === 15000, 'sold lot_mall remotely for $' + sold);
  for (const how of ['reload', 'live']) {
    await setK(p, 'dd-biz', old); if (how === 'reload') await reload(p); else await p.evaluate(() => { window.__biz.BZ.mem = {}; });
    await H.tick(p, 30 * 6); const c0 = await H.cash(p);
    const again = await p.evaluate(() => window.__biz.bzSell('lot_mall')); await H.tick(p, 2); const s = await S(p);
    ok(again === 0 && (await H.cash(p)) === c0, how + ': selling the restored record again pays 0', again);
    ok(!s.S.o.lot_mall, how + ': a business sold on this device does not come back from an older save', s.S.o.lot_mall);
  }
  /* (b2) the sale id is not pushed out of the paid ring by later collects */
  { await setK(p, 'dd-biz', old); await p.evaluate(() => { window.__biz.BZ.mem = {}; }); await H.tick(p, 30 * 6); await atSite(p, 'ice_park');
    const n = await p.evaluate(() => { let n = 0; for (let i = 0; i < 125; i++) { window.__vt += 120000; window.__drive.tick(1 / 30); if (window.__biz.bzCollect('ice_park', true) > 0) n++; } return n; });
    const paidHas = await p.evaluate(() => window.__biz.bzLocal().paid.some(x => x.indexOf('s:lot_mall:') === 0));
    await setK(p, 'dd-biz', old); await p.evaluate(() => { window.__biz.BZ.mem = {}; }); await H.tick(p, 30 * 6);
    const c0 = await H.cash(p), again = await p.evaluate(() => window.__biz.bzSell('lot_mall'));
    ok(n >= 120 && again === 0 && (await H.cash(p)) === c0, 'after ' + n + ' collects (sale id still in the 120-id ring: ' + paidHas + ') the old record\'s refund still pays 0 (paid ' + again + ')', [n, again]); }
  /* (c) a higher level imported over a running device clock */
  { await setK(p, 'dd-biz', null); await setK(p, 'dd-bizc', null); await p.evaluate(() => { window.__biz.BZ.mem = {}; }); await H.tick(p, 2); await H.setCash(p, 300000);
    await p.evaluate(() => window.__biz.bzBuy('lot_race')); await p.evaluate(() => { window.__vt += 5 * 3600000; });
    const before = await p.evaluate(() => window.__biz.bzPending('lot_race'));
    const st = JSON.parse(await getK(p, 'dd-biz')); st.o.lot_race.lv = 4; st.ts += 1; await setK(p, 'dd-biz', st); await p.evaluate(() => { window.__biz.BZ.mem = {}; }); await H.tick(p, 30 * 6);
    const after = await p.evaluate(() => window.__biz.bzPending('lot_race'));
    ok(after <= before + 200, 'an imported upgrade (lv 1 -> 5, bought elsewhere) does not reprice the 5 h already earned here ($' + before + ' -> $' + after + ')', [before, after]); }
  /* (d) truck: an older dd-truck with own = 0 while a till is open, then own again: the till pays once */
  { await setK(p, 'dd-ftill', null); await setK(p, 'dd-truck', null); await p.evaluate(() => { const X = window.__truck; X.FT.rec = null; X.FT.tm = null; X.FT.tillId = null; }); await H.setCash(p, 300000);
    await p.evaluate(() => window.__truck.ftBuy()); await p.waitForFunction(() => window.__truck.FTL.held, null, { timeout: 5000 }); await p.evaluate(() => window.__truck.ftRestock(0));
    const tOld = await getK(p, 'dd-truck');
    await p.evaluate(() => { const D = window.__drive; if (D.foot()) D.getIn && D.getIn(); window.__truck.ftDriveIt(); }); await H.tick(p, 3); await H.at(p, -600, -240, 0);
    await p.evaluate(() => window.__truck.ftServe(true)); await H.tick(p, 30 * 90); const till = await p.evaluate(() => window.__truck.ftTill()); const c0 = await H.cash(p);
    const o0 = JSON.parse(tOld); o0.own = 0; o0.t = 1; await setK(p, 'dd-truck', o0); await reload(p); await H.tick(p, 30 * 4);
    const c1 = await H.cash(p), till1 = await p.evaluate(() => window.__truck.ftTill());
    await setK(p, 'dd-truck', tOld); await reload(p); await p.waitForFunction(() => window.__truck.FTL.held, null, { timeout: 5000 }).catch(() => {});
    const out = await p.evaluate(() => window.__truck.ftCashOut(true)), out2 = await p.evaluate(() => window.__truck.ftCashOut(true)); await reload(p); await p.waitForFunction(() => window.__truck.FTL.held, null, { timeout: 5000 }).catch(() => {});
    const out3 = await p.evaluate(() => window.__truck.ftCashOut(true)), c2 = await H.cash(p);
    ok(till > 0 && c1 === c0 && till1 === till && out === till && out2 === 0 && out3 === 0 && c2 === c0 + till, 'truck: till $' + till + ' kept while an older save says not owned, then paid once ($' + out + ', again $' + out2 + ', after reload $' + out3 + ')', { till, c0, c1, till1, out, out2, out3, c2 }); }
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
