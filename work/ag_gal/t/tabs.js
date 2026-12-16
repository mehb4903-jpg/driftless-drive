// two tabs of one player (one context, shared localStorage). Both bank the same chest at once: paid once, MONEY.v = stored dd-cash in both. Both buy the
// permit at once: one fee. Both open a weekly hoard at once with one map: one claim, the map taken once. A tab whose cached haul still shows the spent
// chart cannot dig it. A tab with a stale MONEY.v adopts the stored cash before paying. Without Web Locks (storage shared): permit, opening and banking
// are refused, cash and dd-gal unchanged, the panel says so. A failing lock request is refused too.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br);
  const A = await H.pageIn(ctx, 'A'); await H.clearKeys(A); await H.start(A, H.VT0); await H.clearGal(A); const B = await H.pageIn(ctx, 'B'); await H.start(B, H.VT0);
  const both = (f, a) => Promise.all([A, B].map(x => x.evaluate(f, a)));
  const cashSt = () => both(() => [window.__drive.MONEY.v, +localStorage.getItem('dd-cash')]);
  const same = s => s.every(q => q[0] === s[0][1] && q[1] === s[0][1]);
  const w = await H.nextWin(A, H.VT0); await H.prep(A, { cash: 200000 }); await B.waitForTimeout(200); await both(() => { window.__fish.FI.rec = null; window.__jobs.JB.rec = null; });   /* the jobs record is cached per tab (base): B rereads it */
  /* the permit at once */
  await both(t => { window.__vt = t; }, w.a - 60000); const pr = await Promise.all([A.evaluate(() => window.__gal.gnPermit()), B.evaluate(() => window.__gal.gnPermit())]); await A.waitForTimeout(200); await H.tick(A, 2); await H.tick(B, 2);
  let st = await cashSt(); ok(pr.filter(r => r.ok).length === 1 && st[0][1] === 175000 && same(st), 'both tabs buy the permit at once: one fee', [pr, st]);
  /* both bank the same chest at once */
  await both(t => { window.__vt = t; }, w.a + 60000); await H.tick(A, 2); await H.tick(B, 2); const a = await H.pry(A, 1); ok(a.carry && a.carry.ii[0] === 1, 'A pried chest 1 (the claim opens)');
  await B.evaluate(() => { window.__gal.GN.carry = { cl: 'F', w: 'x', ii: [1], bank: true }; });
  const bk = await Promise.all([A.evaluate(() => window.__gal.gnBank()), B.evaluate(() => window.__gal.gnBank())]); await A.waitForTimeout(200); await H.tick(A, 2); await H.tick(B, 2); st = await cashSt();
  ok(bk.reduce((s, r) => s + (r.pay || 0), 0) === 60000 && st[0][1] === 235000 && same(st) && (await H.rd(A)).paid.filter(k => k === 'c:F:1').length === 1, 'both tabs bank chest 1 at once: paid once ($60,000); both show the stored cash', [bk, st]);
  await both(() => { window.__gal.GN.carry = null; });
  /* a stale MONEY.v */
  await H.pry(A, 2); await B.evaluate(() => { window.__drive.MONEY.v = 999999; }); const stored = +await A.evaluate(() => localStorage.getItem('dd-cash'));
  await A.evaluate(() => { window.__drive.MONEY.v = 5; }); const r = await A.evaluate(() => window.__gal.gnBank()); await A.waitForTimeout(150); await H.tick(A, 2); await H.tick(B, 2); st = await cashSt();
  ok(r.pay === 60000 && st[0][1] === stored + 60000 && st[0][0] === stored + 60000, 'a tab with a stale MONEY.v adopts the stored cash before paying: ' + stored + ' + 60000', [r, st, stored]);
  await both(() => { window.__gal.GN.carry = null; });
  /* the weekly hoard opened at once in both tabs with one map */
  await A.evaluate(() => { const G = window.__gal, R = G.gnRd(); for (const i of [0, 3, 4, 5]) R.paid.push('c:F:' + i); R.done.push('F'); R.cl = null; R.last = 0; G.gnWr(R); }); await H.prep(A, { maps: 1 });
  const nw = await A.evaluate(t => (window.__gal.gnWk(t) + 1) * window.__gal.GNWK + window.__gal.GNW0, w.a), w2 = await H.nextWin(A, nw);
  await both(t => { window.__vt = t; }, w2.a - 60000); await both(() => { window.__fish.FI.rec = null; }); const p2 = await A.evaluate(() => window.__gal.gnPermit()); ok(p2.ok, 'a permit for the weekly hoard');
  await both(t => { window.__vt = t; }, w2.a + 60000); const mapId = await B.evaluate(() => { window.__fish.FI.rec = null; window.__jobs.JB.rec = null; return window.__haul.haulList('map')[0].id; });   /* B caches the haul with the map in it */
  const op = await Promise.all([A.evaluate(() => window.__gal.gnOpen(1)), B.evaluate(() => window.__gal.gnOpen(2))]); await A.waitForTimeout(150);
  const R2 = await H.rd(A); const maps = await A.evaluate(() => { window.__fish.FI.rec = null; return window.__haul.haulList('map').length; });
  ok(op.every(q => q.ok) && op[0].cl === op[1].cl && /^W/.test(R2.cl.id) && R2.mu.length === 2 && maps === 0, 'both tabs open the hoard at once: one claim (' + R2.cl.id + '), the map taken once', [op, R2.cl, R2.mu]);
  /* a stale cached haul in B still holds the chart: it cannot be dug */
  await B.evaluate(m => { const F = window.__fish; F.FI.rec = null; const h = F.haulLoad(); if (!h.items.some(q => q.id === m)) h.items.push({ id: m, k: 'map', t: 'chart', n: 'Treasure map #1', r: 4, val: 0, at: 0, x: 900, z: -1800, w: 20000, sd: 7 }); }, mapId);
  const c0 = await H.cash(B); const dg = await B.evaluate(m => [window.__gal.fiMaps().some(q => q.id === m), window.__gal.fiDigPay(m)], mapId); await H.tick(B, 2);
  ok(!dg[0] && dg[1] === 0 && (await H.cash(B)) === c0, 'a tab whose cached haul still holds the spent chart: not on the map, not diggable', dg);
  await B.evaluate(() => { window.__fish.FI.rec = null; });
  /* no Web Locks */
  for (const x of [A, B]) await x.evaluate(() => { try { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); } catch (e) {} });
  const g0 = await A.evaluate(() => localStorage.getItem('dd-gal')), c1 = (await cashSt())[0][1]; await both(() => { window.__gal.GN.carry = { cl: window.__gal.gnRd().cl.id, w: 'x', ii: [1], bank: true }; });
  const nl = await Promise.all([A.evaluate(() => window.__gal.gnBank()), B.evaluate(() => window.__gal.gnOpen(3)), A.evaluate(() => window.__gal.gnPermit())]); await H.tick(A, 2);
  ok(nl.every(q => !q.ok && /Web Locks/.test(q.why)) && (await cashSt())[0][1] === c1 && (await A.evaluate(() => localStorage.getItem('dd-gal'))) === g0, 'no Web Locks with shared storage: banking, opening and the permit are refused; cash and dd-gal unchanged', nl.map(q => q.why));
  await A.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(A, 3); ok(/closed here/.test(await A.evaluate(() => document.getElementById('gnSec').textContent)), 'the panel says the galleon is closed here'); await A.evaluate(() => window.__haul.panel(false));
  /* a lock request that fails */
  await A.evaluate(() => { Object.defineProperty(navigator, 'locks', { value: { request: () => Promise.reject(new Error('no')) }, configurable: true }); });
  const lf = await A.evaluate(() => window.__gal.gnBank()); ok(!lf.ok && /lock failed/.test(lf.why) && (await cashSt())[0][1] === c1, 'a failing lock request is refused', lf);
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
