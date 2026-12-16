// billboards between players: rent (NPC income through the business core), a player buys an hour of ad space on another player's billboard:
// paid once on both sides (offer -> accept -> pay by id -> credit by id), with reloads of each side at each step; busy board; owner offline;
// buyer short of cash at accept; what each world shows; presence size; malicious peer text never reaches the DOM.
const H = require('./mh.js'), ok = H.ok;
const st = p => p.evaluate(() => { const M = window.__mall2, R = M.mlRd(); return { cash: window.__drive.MONEY.v, ao: R.ao.map(a => [a.r, a.st, a.p]), ab: R.ab.map(a => [a.r, a.st, a.p]), m2: window.__myPres && window.__myPres.m2 }; });
const adv = (W, ms) => Promise.all(W.P.map(p => p.evaluate(ms => { window.__vt += ms; }, ms)));
const text = (p, bi) => p.evaluate(bi => { const M = window.__mall2, D = window.__drive; return M.mlBoardText(M.MLB[bi], D.NET.now(), window.__biz.bzState(), M.mlRd()).t1; }, bi);
async function until(W, p, f, max, dt) { for (let i = 0; i < (max || 300); i++) { if (await p.evaluate(f)) return i; await W.step(1, dt || 0.1); } return -1; }
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  for (const t of ['a', 'b', 'c']) await W.add(t);
  const [A, B, C] = ['a', 'b', 'c'].map(t => W.get(t));
  await H.setCash(A, 100000); await H.setCash(B, 20000); await H.setCash(C, 1000);
  // rent: NPC advertisers pay through the business core
  ok(await A.evaluate(() => window.__mall2.mlBoardBuy('bb_s1')) === 24000, 'A rents the billboard at the south edge of town ($24,000)');
  await adv(W, 2 * 3600000); await W.step(3, 0.1);
  const rent = await A.evaluate(() => { const B = window.__biz, d = B.BZ.defs.get('bb_s1'); return { pend: B.bzPending('bb_s1'), hr: Math.round(B.bzNetHr(d, 0, Date.now())), n: d.name, kind: d.kind }; });
  ok(rent.pend > 900 && rent.pend < 1300 && rent.hr === 540, 'NPC rent after 2 h: ' + rent.pend + ' (net ' + rent.hr + '/hr = 620 - 80 upkeep)', rent);
  ok(/BIG WAVE|PIER NINE|CLOUDLINE|GOLDEN|TURBO|MOONLIGHT|SEASIDE|OLD MILL|HARBOR/.test(await text(A, 3)) && (await text(C, 3)) === 'THIS SPACE TO RENT', 'A\'s board shows an NPC advertiser; C\'s world shows it to rent');
  // B buys an ad on A's board from the panel: A accepts -> (A reloads before B sees it) -> B pays once -> A credited once
  await B.evaluate(() => { window.__mall2.ML.tx = 'Bo\'s Burgers'; window.__mall2.ML.txSet = true; window.__mall2.mlPanel(true); }); await W.step(3, 0.1);
  const btn = await B.evaluate(() => [...document.querySelectorAll('#mlPan button')].map(b => b.dataset.ml).filter(Boolean).filter(t => /^ad:/.test(t)));
  ok(btn.length === 1 && /:3$/.test(btn[0]), 'B\'s panel offers A\'s billboard: ' + btn);
  await B.evaluate(t => document.querySelector('#mlPan button[data-ml="' + t + '"]').click(), btn[0]); await B.evaluate(() => window.__mall2.mlPanel(false));
  const ad = (await A.evaluate(() => window.__mall2.MLB[3].adP)); const a0 = await st(A), b0 = await st(B);
  ok(b0.ab.length === 1 && b0.ab[0][1] === 0 && b0.cash === 20000, 'B offered (nothing paid yet): ' + JSON.stringify(b0.ab));
  await H.tick(B, 3, 0.1); await W.sync(); await H.tick(A, 3, 0.1); const a1 = await st(A); ok(a1.ao.length === 1 && a1.ao[0][1] === 1 && a1.cash === a0.cash, 'A\'s game accepted (ledger), not credited yet', a1.ao);
  await W.reload('a'); await W.step(2, 0.1);
  const n1 = await until(W, B, () => window.__mall2.mlRd().ab.slice(-1)[0].st === 3, 200); await W.step(10, 0.1);
  const a2 = await st(A), b2 = await st(B); console.log('ad 1', n1, JSON.stringify(a2), JSON.stringify(b2));
  ok(n1 >= 0 && b2.cash === 20000 - ad && a2.cash === a0.cash + ad && a2.ao[0][1] === 3 && b2.ab[0][1] === 3, 'paid once on both sides with A reloaded after accepting: B -' + ad + ', A +' + ad);
  ok((await text(A, 3)) === 'BO\'S BURGERS' && (await text(B, 3)) === 'BO\'S BURGERS', 'A\'s board shows B\'s business; so does B\'s world');
  await W.step(15, 0.1); ok((await text(C, 3)) === 'BO\'S BURGERS', 'C (a third player) sees the ad from B\'s presence: ' + await text(C, 3));
  await H.atBoard(C, 3, 22); await C.evaluate(() => { const D = window.__drive; D.AIM.yaw += Math.PI; D.AIM.pitch = 0.15; }); await H.tick(C, 4); await H.shot(C, 'ads-C-sees-B.png');
  await W.reload('a'); await W.step(20, 0.1); await W.reload('b'); await W.step(20, 0.1); const a3 = await st(A), b3 = await st(B);
  ok(a3.cash === a2.cash && b3.cash === b2.cash, 'reloading A and B after the ad: no second credit or debit', [a3.cash, b3.cash]);
  // a second offer on the same board while the ad runs: busy, nothing moves
  await B.evaluate(() => window.__mall2.mlAdOffer(window.__mall2.ML.peers.find(r => r.m2.own & 32).m2.id, 3)); const n2 = await until(W, B, () => window.__mall2.mlRd().ab.slice(-1)[0].st === 8, 100); const b4 = await st(B), a4 = await st(A);
  ok(n2 >= 0 && b4.cash === b3.cash && a4.cash === a3.cash, 'a second ad on a busy board is refused; nothing moves', b4.ab);
  // after the hour: B pays, then reloads before A credits: no double debit, A credited once
  await adv(W, 61 * 60000); await W.step(5, 0.1);
  ok(/BIG WAVE|PIER NINE|CLOUDLINE|GOLDEN|TURBO|MOONLIGHT|SEASIDE|OLD MILL|HARBOR/.test(await text(A, 3)), 'after the hour A\'s board is back to NPC ads');
  await B.evaluate(() => window.__mall2.mlAdOffer(window.__mall2.ML.peers.find(r => r.m2.own & 32).m2.id, 3));
  await H.tick(B, 3, 0.1); await W.sync(); await H.tick(A, 4, 0.1); await W.sync(); await H.tick(B, 3, 0.1);
  const b5 = await st(B); ok(b5.ab.slice(-1)[0][1] === 2 && b5.cash === b4.cash - ad, 'B paid (st 2) once A accepted', b5.ab.slice(-1));
  await W.reload('b'); const n3 = await until(W, A, () => window.__mall2.mlRd().ao.slice(-1)[0].st === 3, 200); await W.step(15, 0.1);
  const a6 = await st(A), b6 = await st(B); ok(n3 >= 0 && b6.cash === b4.cash - ad && a6.cash === a4.cash + ad && b6.ab.slice(-1)[0][1] === 3, 'B reloaded after paying: debited once, A credited once', [b6.cash, a6.cash]);
  // buyer short of cash when the owner accepts: the offer is withdrawn; A never credits
  await adv(W, 61 * 60000); await W.step(3, 0.1); await B.evaluate(() => window.__mall2.mlAdOffer(window.__mall2.ML.peers.find(r => r.m2.own & 32).m2.id, 3));
  await H.setCash(B, 100); const n4 = await until(W, A, () => window.__mall2.mlRd().ao.slice(-1)[0].st === 9, 100); await W.step(10, 0.1); const a7 = await st(A), b7 = await st(B);
  ok(n4 >= 0 && a7.cash === a6.cash && b7.cash === 100 && b7.ab.slice(-1)[0][1] === 9, 'B could not pay at accept: withdrawn, A not credited', [a7.ao.slice(-1), b7.ab.slice(-1)]);
  // owner offline: the offer expires, nothing paid
  await H.setCash(B, 20000); await adv(W, 3 * 60000); await W.step(3, 0.1);
  const aid = await B.evaluate(() => window.__mall2.ML.peers.find(r => r.m2.own & 32).m2.id); await W.freeze('a');
  await B.evaluate(id => window.__mall2.mlAdOffer(id, 3), aid); await W.step(1, 0.1); await B.evaluate(() => { delete window.__peers.a; }); await W.step(20, 0.5);
  ok((await B.evaluate(() => window.__mall2.mlRd().ab.slice(-1)[0].st)) === 0, 'offer waits while the owner is away');
  await W.step(120, 0.5); const b8 = await st(B); ok(b8.ab.slice(-1)[0][1] === 8 && b8.cash === 20000, 'the offer to an owner who left expires after 60 s; nothing paid', b8.ab.slice(-1));
  // presence size: the longest message (an offer with a 14-character name) and the whole presence
  const sz = await B.evaluate(() => { const M = window.__mall2; return JSON.stringify({ m2: '0000' + 'ff' + 'ff' + 'B' + 'zzzz' + 'zzzz' + '5' + 'Bo\'s Burgers!!' }).length - 2; });
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => [window.__presMax, window.__presKeys, window.__m2Max])));
  console.log('presence max / keys / m2', JSON.stringify(pm), 'worst m2', sz); ok(sz < 40 && pm.every(x => x[2] < 40 && x[1] <= 64 && x[0] < 960), 'm2 worst case ' + sz + ' B (< 40); presence peak ' + Math.max(...pm.map(x => x[0])) + ' B, ' + Math.max(...pm.map(x => x[1])) + ' keys');
  // malicious peer text: a fake peer (not in the harness world) pushes markup, over-long and binary text; only the clean one shows, nothing reaches the DOM
  const evil = ['<img src=x onerror=window.__pwned=1>', 'AAAAAAAAAAAAAAAAAAAAAA', '‮evil\u0000', 'ok"},{"x":1', 'Fine Tacos'];
  const res = [];
  for (const tx of evil) { const m2 = 'evl1' + '00' + '00' + 'A' + '3' + 'zzzz' + tx;
    await C.evaluate(([m2]) => { window.__peers.e = { peer: 'e', sameTab: false, kind: 'viewer', updatedAt: window.__vt, presence: Object.assign(JSON.parse(JSON.stringify(window.__myPres)), { n: 'Evil<b>', m2, p: [0, 5, 0] }) }; }, [m2]);
    await H.tick(C, 8, 0.1); res.push([tx, await text(C, 3)]); }
  await C.evaluate(() => { window.__peers.e.presence = Object.assign({}, window.__peers.e.presence, { m2: { toString() { return 'x'; } } }); }); await H.tick(C, 5, 0.1);
  await C.evaluate(() => { window.__peers.e.presence = Object.assign({}, window.__peers.e.presence, { m2: 'evl1' + 'ff' + 'ff' + 'R' + 'zzzz' + '1234' + '7' }); }); await H.tick(C, 5, 0.1);
  await C.evaluate(() => window.__mall2.mlPanel(true)); await H.tick(C, 5, 0.1);
  const dom = await C.evaluate(() => ({ pwned: !!window.__pwned, imgs: document.querySelectorAll('img[onerror]').length, html: /<img|onerror|Evil<b>/.test(document.getElementById('mlPan').innerHTML) }));
  await C.evaluate(() => { delete window.__peers.e; window.__mall2.mlPanel(false); }); await H.tick(C, 5, 0.1);
  console.log(JSON.stringify(res), JSON.stringify(dom));
  ok(res.slice(0, 4).every(r => r[1] === 'THIS SPACE TO RENT') && res[4][1] === 'FINE TACOS', 'peer text: markup, over-long, control and quote text are ignored; a clean name shows', res);
  ok(!dom.pwned && dom.imgs === 0 && !dom.html, 'nothing from the peer reached the DOM as markup', dom);
  const errs = W.errs().concat((W.frozen ? W.frozen.errs : [])); ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
