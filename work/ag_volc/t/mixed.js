// mixed-version room: A and C on this build, B on v132.html (OLD). In an open gold field A buys a permit and mines vein 1 while B and C are in the room:
// everyone sees everyone, A's presence gains only the vc field (16 B) and only after mining, B (v132) takes it without error, C sees "1 got here first"
// (display only), the payout is A's alone (C's ledger and cash unchanged), no errors on any page. Reloads in the room; presence stays under 960 B / 64 keys.
const H = require('./vh'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  await W.add('a'); await W.add('b', { file: process.env.OLD }); await W.add('c'); const [A, B, C] = ['a', 'b', 'c'].map(t => W.get(t));
  ok(await B.evaluate(() => !window.__volc && !!window.__mech), 'B runs v132 (no volcano block)');
  for (const p of [A, C]) await H.clearVolc(p); await H.setCash(A, 100000); const cC = await H.cash(C);
  const e = await H.nextE(A, H.VT0 + 3600000); for (const p of W.P) await H.setT(p, e.a + 8 * 60000); await W.step(3, 0.1);
  const k0 = await Promise.all(W.P.map(p => p.evaluate(() => Object.keys(window.__myPres || {}).sort().join())));
  ok(k0[0] === k0[1] && k0[2] === k0[1], 'before mining, A\'s and C\'s presence keys equal B\'s (v132)', k0);
  ok((await A.evaluate(() => window.__volc.vcPermit())).ok, 'A buys the permit'); await H.foot(A);
  const m = await H.mine(A, 0, 6); await W.step(6, 0.1);
  ok(m.r && m.r.ok && (await H.cash(A)) === 85000 + m.r.pay, 'A mines vein 1: +$' + (m.r && m.r.pay), m.r);
  const k1 = await Promise.all(W.P.map(p => p.evaluate(() => [Object.keys(window.__myPres || {}).sort().join(), JSON.stringify((window.__myPres || {}).vc || null)])));
  const extra = k1[0][0].split(',').filter(k => !k0[0].split(',').includes(k));
  ok(extra.join() === 'vc' && k1[1][0] === k0[1] && k1[2][0] === k0[2] && JSON.stringify({ vc: JSON.parse(k1[0][1]) }).length <= 40, 'after mining only A adds the vc field (' + k1[0][1] + '); B and C unchanged', k1);
  const seenB = await B.evaluate(() => [...window.__drive.NET.rem.values()].map(r => [r.name, r.pres && r.pres.vc]));
  ok(seenB.some(q => Array.isArray(q[1])), 'B (v132) holds A\'s vc field in its peer table, unread', seenB);
  await H.foot(C); await H.atVein(C, 0); const pc = await C.evaluate(() => { const V = window.__volc; return [V.VC.act && V.VC.act.pn, document.getElementById('vcP').textContent, V.vcPeerN(V.vcPhase(Date.now()).e, 0)]; });
  ok(pc[0] === 1 && pc[2] === 1, 'C at vein 1 counts 1 peer who mined it (prompt: ' + pc[1] + '; no permit, so no price line)', pc);
  await C.evaluate(id => { const V = window.__volc, R = V.vcRd(); R.pm[id] = Date.now(); V.vcWr(R); }, e.id); await H.atVein(C, 0); const pt = await C.evaluate(() => document.getElementById('vcP').textContent);
  ok(/1 got here first/.test(pt), 'with a permit C sees "1 got here first" (' + pt + ')', pt);
  ok((await H.cash(C)) === cC && (await H.rd(C)).lots.length === 0 && !(await H.rd(C)).raw, 'C\'s cash and ledger unchanged (the payout is A\'s alone; peer data pays nothing)');
  await W.reload('b'); await W.step(10, 0.1); await W.reload('a'); await W.step(10, 0.1);
  const RA = await H.rd(A); ok(RA.lots.length === 1 && (RA.ms[e.id] | 0) === 1, 'A keeps its ledger across a reload in the mixed room', RA);
  for (const [nm, p] of [['B (v132)', B], ['C', C]]) { const seen = await p.evaluate(() => [...window.__drive.NET.rem.values()].map(r => r.name)); ok(seen.length === 2, nm + ' sees the other two', seen); }
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => [window.__presMax, window.__presKeys]))); console.log('presence max / keys', JSON.stringify(pm)); ok(pm.every(x => x[0] < 960 && x[1] <= 64), 'presence under 960 B / 64 keys', pm);
  const errs = W.errs(); ok(errs.length === 0, 'no page errors on A, B (v132) or C', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
