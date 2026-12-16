// robbery between players (3 pages, mock room): one payout per raid id, the 15-minute cover (enforced by the owner's game), the owner must be online,
// a reconnect mid-raid (robber reloads after posting the claim; owner reloads after answering, before the robber saw it), the robber leaves mid-raid.
const H = require('./mh.js'), ok = H.ok;
const st = p => p.evaluate(() => { const M = window.__mall2, R = M.mlRd(), B = window.__biz; return { cash: window.__drive.MONEY.v, pend: B.bzState().o.mall_u1 ? B.bzPending('mall_u1') : null, ra: R.ra.length, rg: R.rg.length, rp: R.rp, raid: !!M.ML.raid,
  act: M.ML.act && M.ML.act.k, pt: !document.getElementById('mlP').hidden ? document.getElementById('mlP').textContent : '', lc: (B.bzLocal().b.mall_u1 || {}).lc, m2: window.__myPres && window.__myPres.m2, cd: R.cd }; });
const adv = (W, ms) => Promise.all(W.P.map(p => p.evaluate(ms => { window.__vt += ms; }, ms)));
async function untilP(W, p, f, max, dt) { for (let i = 0; i < (max || 400); i++) { if (await p.evaluate(f)) return i; await W.step(1, dt || 0.1); } return -1; }
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  for (const t of ['a', 'b', 'c']) await W.add(t);
  const [A, B, C] = ['a', 'b', 'c'].map(t => W.get(t));
  await H.setCash(A, 100000); await H.setCash(B, 5000); await H.setCash(C, 5000);
  ok(await A.evaluate(() => window.__mall2.mlUnitBuy('mall_u1', 'cafe')) === 40000, 'A leases unit 1 as a coffee bar');
  await adv(W, 3 * 3600000); await W.step(5, 0.1);
  // A stands in the mall away from the till; B at the till; C watches from the hall
  const tl = await H.atTill(A, 0, -14); await H.atTill(B, 0); await H.atTill(C, 0, 6); await W.step(10, 0.1);
  let a0 = await st(A), b0 = await st(B); console.log('A', JSON.stringify(a0), '\nB', JSON.stringify(b0));
  ok(/^[0-9a-z]{4}0100$/.test(a0.m2), 'A presence advertises unit 1 (m2 ' + a0.m2 + ')');
  ok(b0.act === 'rob' && /Rob the till/.test(b0.pt), 'B gets "Rob the till" at A\'s counter: ' + b0.pt);
  // B robs: F starts the raid, the stay runs, the claim goes out, A's game answers, B is credited once
  const lc0 = a0.lc; await H.key(B, 'KeyF'); await W.step(2, 0.1); ok((await st(B)).raid, 'F starts the raid (HUD: ' + await B.evaluate(() => document.getElementById('mlHud').textContent) + ')');
  const n1 = await untilP(W, B, () => { const R = window.__mall2.mlRd(); return R.rg.length > 0; }, 200);
  let a1 = await st(A), b1 = await st(B), c1 = await st(C); const R1 = await A.evaluate(() => window.__mall2.mlRd().ra);
  console.log('after raid steps', n1, 'A', a1.cash, a1.pend, 'B', b1.cash, 'ledger', JSON.stringify(R1));
  const take = R1.length ? R1[0][6] : -1, pay = R1.length ? R1[0][4] : -1;
  ok(n1 > 80 && R1.length === 1 && R1[0][3] === 0 && Math.abs(take - Math.floor(a0.pend * 0.25)) <= 5 && pay === Math.floor(take * 0.8), 'A\'s game answered once: took 25% of ~' + a0.pend + ' = ' + take + ', sent ' + pay + ' (after ' + n1 + ' steps of 0.1 s)');
  ok(b1.cash === 5000 + pay && c1.cash === 5000 && a1.cash === a0.cash, 'B +' + pay + ' once; C and A\'s cash unchanged (the loss is from the till, not the safe)', [b1.cash, c1.cash, a1.cash]);
  ok(Math.abs(a1.pend - (a0.pend - take)) <= 3 && a1.lc === lc0, 'A\'s pending fell by the take (' + a0.pend + ' -> ' + a1.pend + ') and the collect clock did not move');
  await W.step(40, 0.1); const b2 = await st(B), a2 = await st(A); ok(b2.cash === b1.cash && a2.ra === 1 && b2.rg === 1, 'no second payout after 4 more seconds', [b2.cash, a2.ra, b2.rg]);
  // the cover: B's prompt says so and refuses; C forces a claim anyway and A's game refuses it (code 1)
  ok(/on alert/.test(b2.pt), 'B\'s prompt shows the cover: ' + b2.pt); await H.key(B, 'KeyF'); await W.step(2, 0.1); ok(!(await st(B)).raid, 'B cannot start another raid during the cover');
  await H.atTill(C, 0); await W.step(3, 0.1);
  await C.evaluate(() => { const M = window.__mall2, r = M.ML.peers.find(q => (q.m2.own & 1)); M.ML.raid = { u: 0, v: r.m2.id, nm: 'PA', t0: window.__drive.NET.now(), need: 8000, rid: 'zz' + (Math.random() * 1e3 | 0).toString(36).padStart(2, '0') }; });
  const n2 = await untilP(W, C, () => window.__mall2.mlRd().rg.length > 0, 200); const c2 = await st(C), a3 = await st(A), R3 = await A.evaluate(() => window.__mall2.mlRd().ra);
  ok(n2 > 0 && c2.cash === 5000 && R3.length === 2 && R3[1][3] === 1 && Math.abs(a3.pend - a2.pend) <= 3, 'a forced claim during the cover: A answers "covered" (code 1), nothing moves', R3[1]);
  await H.atTill(C, 0, 6);
  // after the cover: rob again; B reloads right after posting the claim (before seeing the answer): credited once
  await adv(W, 16 * 60000); await W.step(5, 0.1); const a4 = await st(A), b4 = await st(B); ok(!/on alert/.test(b4.pt) && b4.act === 'rob', 'cover over after 15 min');
  await H.key(B, 'KeyF'); const n3 = await untilP(W, B, () => !!window.__mall2.mlRd().rp, 200); ok(n3 > 0, 'B\'s claim posted');
  await H.tick(A, 1); await W.sync(); await H.tick(A, 3); await W.reload('b'); await W.step(10, 0.1);   /* A has seen it; B reconnects */
  const n4 = await untilP(W, B, () => window.__mall2.mlRd().rg.length >= 2, 100); const a5 = await st(A), b5 = await st(B), R5 = await A.evaluate(() => window.__mall2.mlRd().ra);
  const pay2 = R5[2] ? R5[2][4] : -1; console.log('after robber reload', n4, b5.cash, b4.cash, JSON.stringify(R5[2]));
  ok(n4 >= 0 && R5.length === 3 && R5[2][3] === 0 && b5.cash === b4.cash + pay2 && b5.rg === 2, 'B reloaded after its claim: credited once (+' + pay2 + ')', [b4.cash, b5.cash, R5.length]);
  await W.reload('b'); await W.step(20, 0.1); ok((await st(B)).cash === b5.cash && (await st(A)).ra === 3, 'another reload of B pays nothing more');
  // owner reloads after answering, before the robber saw the answer
  await adv(W, 16 * 60000); await W.step(5, 0.1); await H.atTill(B, 0); await W.step(3, 0.1); const b6 = await st(B), a6 = await st(A);
  await H.key(B, 'KeyF'); for (let i = 0; i < 200; i++) { await H.tick(B, 1, 0.1); await H.tick(A, 1, 0.1); await H.tick(C, 1, 0.1); if (await B.evaluate(() => !!window.__mall2.mlRd().rp)) break; await W.sync(); }
  await H.tick(B, 3, 0.1); await W.sync(); await H.tick(A, 4, 0.1); const ans = await A.evaluate(() => window.__mall2.mlRd().ra.length); await W.reload('a'); await W.step(15, 0.1);
  const a7 = await st(A), b7 = await st(B), R7 = await A.evaluate(() => window.__mall2.mlRd().ra); const pay3 = R7[3] ? R7[3][4] : -1; console.log('DBG', JSON.stringify(await A.evaluate(()=>window.__mall2.mlRd().log.slice(-3))), JSON.stringify({a6p:a6.pend,a7p:a7.pend,R7:R7[3],a6vt:0}), JSON.stringify(await A.evaluate(()=>[window.__vt, window.__wx && window.__wx.WX && window.__wx.WX.k])));
  ok(ans === 4 && R7.length === 4 && R7[3][3] === 0 && b7.cash === b6.cash + pay3 && Math.abs(a7.pend - (a6.pend - R7[3][6])) <= 3, 'A reloaded after answering: the answer comes from its ledger, taken once, paid once (+' + pay3 + ')', [ans, R7.length, b6.cash, b7.cash]);
  // the robber leaves mid-raid: nothing posted, nothing paid
  await adv(W, 16 * 60000); await W.step(5, 0.1); await H.key(B, 'KeyF'); await W.step(30, 0.1); await H.atTill(B, 0, 8); await W.step(10, 0.1); const b8 = await st(B);
  ok(!b8.raid && !b8.rp && b8.cash === b7.cash, 'B walked away mid-raid: cancelled, nothing claimed');
  // the owner must be online: A leaves; no prompt; a claim posted to an owner who just left times out after 45 s with nothing paid
  await H.atTill(B, 0); await W.step(3, 0.1); await H.key(B, 'KeyF'); const n5 = await untilP(W, B, () => !!window.__mall2.mlRd().rp, 200);
  const ra8 = (await A.evaluate(() => window.__mall2.mlRd().ra)).length;
  await W.drop('a'); await W.step(5, 0.1); const b9 = await st(B); ok(n5 > 0 && b9.act !== 'rob' && !/Rob/.test(b9.pt), 'A left: no rob prompt at the counter (owner offline): ' + b9.pt, b9);
  await W.step(400, 0.125); const b10 = await st(B); console.log('B 50 s after A left', JSON.stringify(b10));
  ok(!b10.rp && b10.cash === b8.cash, 'the claim A never answered clears after 45 s; nothing paid', b10);
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => [window.__presMax, window.__presKeys, window.__m2Max])));
  console.log('presence max / keys / m2 bytes:', JSON.stringify(pm)); ok(pm.every(x => x[2] < 40), 'm2 under 40 B in flight', pm);
  await H.shot(B, 'rob-B.png');
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
