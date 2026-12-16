// two tabs of one player (one context, shared localStorage): a due round settled in both tabs at once pays once; both tabs enter the same round at once:
// one entry, one fee; both bet $3,000 at once: the $5,000 cap holds (one bet); a tab with a stale MONEY.v adopts the stored cash before paying; MONEY.v =
// stored dd-cash in both tabs after every step. Without Web Locks (storage shared): entry, bet and settle are all refused, cash and dd-gp unchanged.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br);
  const A = await H.pageIn(ctx, 'A'); await H.clearKeys(A); await H.start(A, H.VT0); await H.clearGp(A); const B = await H.pageIn(ctx, 'B'); await H.start(B, H.VT0);
  const both = f => Promise.all([A, B].map(x => x.evaluate(f))), all = (f, a) => Promise.all([A, B].map(x => x.evaluate(f, a)));
  const cashSt = () => both(() => [window.__drive.MONEY.v, +localStorage.getItem('dd-cash')]);
  const same = s => s.every(q => q[0] === s[0][1] && q[1] === s[0][1]);
  const K = H.K0; await H.setCash(A, 200000); await B.waitForTimeout(200);
  // settle in both at once
  const ft = await H.seedEnt(A, K, 55); await all(t => { window.__vt = t; }, K * H.SLOT + 36 * 60000 + 1000); await both(() => { window.__gp.GXS.mem = null; });
  const pay = await A.evaluate(([k, ft]) => window.__gp.GXPURSE[window.__gp.gxField(k).filter(q => q.t < ft).length] || 0, [K, ft]);
  const rs = await Promise.all([H.settle(A), H.settle(B)]); await A.waitForTimeout(300); await H.tick(A, 2); await H.tick(B, 2); let st = await cashSt();
  ok(rs.reduce((a, r) => a + (r.pay || 0), 0) === pay && st[0][1] === 200000 + pay && same(st), 'a due round settled in both tabs at once pays ' + pay + ' once; both tabs show the stored cash', [rs, st]);
  // enter at once
  await all(t => { window.__vt = t; }, H.openAt(K + 1)); const en = await Promise.all([H.enter(A), H.enter(B)]); await A.waitForTimeout(300); await H.tick(A, 2); await H.tick(B, 2); st = await cashSt();
  const R1 = await H.rd(A); ok(en.filter(r => r && r.ok).length === 1 && R1.ent.filter(e => e.k === K + 1).length === 1 && st[0][1] === 200000 + pay - 15000 && same(st), 'both tabs enter round ' + (K + 1) + ' at once: one entry, one fee', [en, st]);
  await both(() => { const G = window.__gp.GXS; G.run = null; G.frz = null; });
  // bet at once
  await all(t => { window.__vt = t; }, (K + 2) * H.SLOT - 20 * 60000); const bs = await Promise.all([A.evaluate(() => window.__gp.gxBet(1, 2500)), B.evaluate(() => window.__gp.gxBet(2, 2500)), A.evaluate(() => window.__gp.gxBet(3, 2500))]);
  await A.waitForTimeout(300); await H.tick(A, 2); await H.tick(B, 2); st = await cashSt(); const R2 = await H.rd(A);
  ok(bs.filter(r => r.ok).length === 2 && R2.bets.reduce((a, b) => a + b.amt, 0) === 5000 && st[0][1] === 200000 + pay - 15000 - 5000 && same(st), 'three $2,500 bets from two tabs at once: the $5,000 cap holds', [bs.map(r => r.ok), st]);
  // stale MONEY.v
  const ft2 = await H.seedEnt(A, K + 3, 60); await all(t => { window.__vt = t; }, (K + 3) * H.SLOT + 36 * 60000 + 1000); const pay2 = await A.evaluate(([k, ft]) => window.__gp.GXPURSE[window.__gp.gxField(k).filter(q => q.t < ft).length] || 0, [K + 3, ft2]);
  const bets = await B.evaluate(k => { const G = window.__gp, R = G.gxRd(), w = G.gxField(k)[0].j; return R.bets.filter(b => b.k === k).reduce((a, b) => a + (b.on === w ? Math.round(b.amt * b.odds) : 0), 0); }, K + 2);
  const stored = +await A.evaluate(() => localStorage.getItem('dd-cash')); await B.evaluate(() => { window.__drive.MONEY.v = 999999; }); await H.settle(B); await A.waitForTimeout(300); await H.tick(A, 2); await H.tick(B, 2); st = await cashSt();
  ok(st[0][1] === stored + pay2 + bets && same(st), 'a tab with a stale MONEY.v adopts the stored cash before paying: ' + stored + ' + ' + (pay2 + bets), [st, stored, pay2, bets]);
  // no locks
  for (const x of [A, B]) await x.evaluate(() => { try { Object.defineProperty(navigator, 'locks', { value: undefined, configurable: true }); } catch (e) {} });
  await H.seedEnt(A, K + 5, 55).catch(() => 0);
  const gp0 = await A.evaluate(() => localStorage.getItem('dd-gp')), c0 = await cashSt();
  await all(t => { window.__vt = t; }, H.openAt(K + 4)); const n1 = await Promise.all([H.enter(A), H.enter(B)]);
  await all(t => { window.__vt = t; }, (K + 5) * H.SLOT - 20 * 60000); const n2 = await Promise.all([A.evaluate(() => window.__gp.gxBet(1, 500)), B.evaluate(() => window.__gp.gxBet(1, 500))]);
  await all(t => { window.__vt = t; }, (K + 5) * H.SLOT + 36 * 60000 + 1000); const n3 = await Promise.all([H.settle(A), H.settle(B)]); await H.tick(A, 12); await H.tick(B, 12); await A.waitForTimeout(300);
  const gp1 = await A.evaluate(() => localStorage.getItem('dd-gp')), c1 = await cashSt();
  ok(n1.concat(n2, n3).every(r => !r.ok && !(r.pay > 0) && /Web Locks/.test(r.why || '')) && gp1 === gp0 && c1[0][1] === c0[0][1] && same(c1), 'no Web Locks: entries, bets and settles refused in both tabs; cash and dd-gp unchanged', [n1, n2, n3]);
  await A.evaluate(() => window.__gp.gxPanel(true)); await H.tick(A, 2); ok(await A.evaluate(() => /no Web Locks/.test(document.getElementById('gxB').textContent)), 'the panel says the Grand Prix takes no money here');
  for (const x of [A, B]) await x.evaluate(() => { delete navigator.locks; });
  const src = H.fs.readFileSync(H.path.join(__dirname, '../src/gp.js'), 'utf8'); ok(!/pagehide|beforeunload|unload|visibilitychange/.test(src) && !/setItem\(\s*'dd-cash'/.test(src), 'the block has no pagehide/unload handler and never writes dd-cash itself');
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
