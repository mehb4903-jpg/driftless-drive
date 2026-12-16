// a mixed-version room: A and C on this build, B on v127.html (OLD). A owns a mall unit and a billboard; C robs A's till and buys an ad on A's
// billboard while B is in the room and at the same counter. No page errors anywhere; B ignores m2 (no prompt, no state); A and C work as usual.
const H = require('./mh.js'), ok = H.ok;
async function until(W, p, f, max, dt) { for (let i = 0; i < (max || 300); i++) { if (await p.evaluate(f)) return i; await W.step(1, dt || 0.1); } return -1; }
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  await W.add('a'); await W.add('b', { file: H.OLD }); await W.add('c');
  const [A, B, C] = ['a', 'b', 'c'].map(t => W.get(t));
  ok(await B.evaluate(() => !window.__mall2), 'B runs an older build without the mall2 block (' + H.path.basename(H.OLD) + ', biz ' + await B.evaluate(() => !!window.__biz) + ')');
  await H.setCash(A, 200000); await H.setCash(C, 20000); await H.setCash(B, 20000);
  await A.evaluate(() => { window.__mall2.mlUnitBuy('mall_u1', 'toys'); window.__mall2.mlBoardBuy('bb_n1'); }); await Promise.all(W.P.map(p => p.evaluate(() => { window.__vt += 2 * 3600000; })));
  const tl = await H.atTill(A, 0, -14); await H.foot(B); await H.at(B, tl.x - tl.sd * 1.2, tl.z + 1.2, tl.sd > 0 ? -Math.PI / 2 : Math.PI / 2, tl.y + 0.1); await H.atTill(C, 0, 0.5); await W.step(10, 0.1);
  const bseen = await B.evaluate(() => { const D = window.__drive; return [...D.NET.rem.values()].map(r => ({ n: r.name, m2: r.pres && r.pres.m2 })); });
  ok(bseen.length === 2 && bseen.every(x => typeof x.m2 === 'string'), 'B receives A\'s and C\'s presence with m2 in it: ' + JSON.stringify(bseen));
  ok(await B.evaluate(() => [...document.querySelectorAll('button')].filter(b => !b.hidden && b.offsetParent && /Rob the till/.test(b.textContent)).length) === 0, 'B (v127) shows no robbery prompt at A\'s counter');
  const cs = await C.evaluate(() => ({ act: window.__mall2.ML.act && window.__mall2.ML.act.k, peers: window.__mall2.ML.peers.length })); ok(cs.act === 'rob' && cs.peers === 1, 'C sees one mall2 peer (A; B has no m2) and gets the rob prompt', cs);
  const pend0 = await A.evaluate(() => window.__biz.bzPending('mall_u1'));
  await H.key(C, 'KeyF'); const n = await until(W, C, () => window.__mall2.mlRd().rg.length > 0, 200);
  const ra = await A.evaluate(() => window.__mall2.mlRd().ra); const cc = await H.cash(C), cb = await H.cash(B);
  ok(n > 0 && ra.length === 1 && ra[0][3] === 0 && cc === 20000 + ra[0][4] && cb === 20000, 'C robbed A once with B in the room (+' + ra[0][4] + '); B untouched', ra);
  // C buys an ad on A's billboard; B is there too
  await C.evaluate(() => { const M = window.__mall2; M.ML.tx = 'C Rides'; M.ML.txSet = true; M.mlAdOffer(M.ML.peers[0].m2.id, 0); });
  const n2 = await until(W, C, () => (window.__mall2.mlRd().ab.slice(-1)[0] || {}).st === 3, 200); await W.step(5, 0.1);
  const adp = await A.evaluate(() => window.__mall2.MLB[0].adP); const ca = await H.cash(A);
  ok(n2 >= 0 && (await H.cash(C)) === cc - adp && ca === 200000 - 40000 - 24000 + adp, 'C bought an hour on A\'s billboard: paid once, credited once');
  // B drives past the billboard: renders it with its v127 code (nothing to show) and keeps running
  { const q = await C.evaluate(() => window.__mall2.mlBPos(window.__mall2.MLB[0])); await H.foot(B); await H.at(B, q.x + Math.sin(q.yaw) * 20, q.z + Math.cos(q.yaw) * 20, q.yaw); } await H.atBoard(C, 0, 22); await W.step(20, 0.1);
  await H.tick(B, 3); await H.shot(B, 'mixed-v127-at-board.png');
  await C.evaluate(() => { const D = window.__drive; D.AIM.yaw += Math.PI; }); await H.tick(C, 3); await H.shot(C, 'mixed-new-at-board.png');
  // a reload of the old client and of A, more steps
  await W.reload('b'); await W.reload('a'); await W.step(30, 0.1);
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => [window.__presMax, window.__presKeys, window.__m2Max])));
  console.log('presence max / keys / m2', JSON.stringify(pm)); ok(pm.every(x => x[0] < 960 && x[1] <= 64 && x[2] < 40), 'presence under 960 B and 64 keys; m2 under 40 B', pm);
  const errs = W.errs(); ok(errs.length === 0, 'no page errors on A, B (v127) or C', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
