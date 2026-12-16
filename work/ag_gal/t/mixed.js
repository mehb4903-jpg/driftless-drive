// mixed-version room: A and C on this build, B on v130.html (OLD). In a galleon storm A pries a chest and banks it while B and C are in the room: B and C see
// A, nobody's presence grows (no new field), the payout is A's alone (C's ledger and cash unchanged), no errors on any page. Reloads in the room; presence
// stays under 960 B / 64 keys.
const H = require('./gh'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  await W.add('a'); await W.add('b', { file: process.env.OLD }); await W.add('c'); const [A, B, C] = ['a', 'b', 'c'].map(t => W.get(t));
  ok(await B.evaluate(() => !window.__gal && !!window.__gp), 'B runs v130 (no galleon block)');
  for (const p of [A, C]) await H.clearGal(p); await H.prep(A, { cash: 100000 }); await H.prep(C, { maps: 0, rep: 0 }); const cC = await H.cash(C);
  const w = await H.nextWin(A, H.VT0); await H.setT(A, w.a - 60000); ok((await A.evaluate(() => window.__gal.gnPermit())).ok, 'A buys the permit'); for (const p of W.P) await H.setT(p, w.a + 60000); await W.step(3, 0.1);
  const k0 = await Promise.all(W.P.map(p => p.evaluate(() => Object.keys(window.__myPres || {}).sort().join())));
  const r = await H.pry(A, 0); ok(r.carry && r.carry.ii[0] === 0, 'A pries the strongbox in the storm'); const c0 = await H.cash(A); await H.surface(A); await W.step(6, 0.1);
  ok((await H.cash(A)) === c0 + 100000 && (await H.cash(A)) === 175000 && (await H.rd(A)).rel, 'A banks the strongbox: +$100,000 and the relic', [c0, await H.cash(A)]);
  const k1 = await Promise.all(W.P.map(p => p.evaluate(() => Object.keys(window.__myPres || {}).sort().join()))); ok(JSON.stringify(k0) === JSON.stringify(k1) && k1[0] === k1[1], 'no presence field added on any page, A\'s keys equal B\'s (v130)');
  ok((await H.cash(C)) === cC && !(await H.rd(C)).paid.length && (await C.evaluate(() => localStorage.getItem('dd-gal'))) === null, 'C\'s cash and ledger unchanged (the payout is A\'s alone)');
  await W.reload('b'); await W.step(10, 0.1); await W.reload('a'); await W.step(10, 0.1);
  ok((await H.rd(A)).paid.length === 2 && !!(await H.rd(A)).rel, 'A keeps its ledger across a reload in the mixed room', await H.rd(A));
  for (const [nm, p] of [['B (v130)', B], ['C', C]]) { const seen = await p.evaluate(() => [...window.__drive.NET.rem.values()].map(r => r.name)); ok(seen.length === 2, nm + ' sees the other two', seen); }
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => [window.__presMax, window.__presKeys]))); console.log('presence max / keys', JSON.stringify(pm)); ok(pm.every(x => x[0] < 960 && x[1] <= 64), 'presence under 960 B / 64 keys', pm);
  const errs = W.errs(); ok(errs.length === 0, 'no page errors on A, B (v130) or C', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
