// 4a. mall: all 4 in the mall; emotes, pets, horn (presence ms); prize wheel seen by the others; two spins at once.
const H = require('./h4.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  for (const t of ['a', 'b', 'c', 'd']) await W.add(t);
  const T = ['a', 'b', 'c', 'd'], P = T.map(t => W.get(t));
  for (const [i, p] of P.entries()) await p.evaluate(i => { const D = window.__drive, M = D.MLS; M.emo = [1, 2, 3, 4, 5, 6, 7]; M.pets = [1, 2, 3, 4, 5]; M.pet = i + 1; M.hornOwn = [1, 2, 3, 4, 5, 6]; M.horn = i + 1; D.addCash(500000 - D.MONEY.v); if (!D.foot()) D.toggleFoot(); D.mallGo(true); }, i);
  await W.step(5); await P[0].waitForTimeout(2000); await W.step(5);
  const MX = await P[0].evaluate(() => [window.__drive.MALLI.x, window.__drive.MALLI.z]);
  const spots = [[-26, 40], [-26, 34], [-20, 40], [-20, 34]];
  for (const [i, p] of P.entries()) await H.onFoot(p, MX[0] + spots[i][0], MX[1] + spots[i][1], i * 1.5);
  await W.step(20);
  let inMall = await Promise.all(P.map(p => p.evaluate(() => window.__drive.P.x < -12000))); ok(inMall.every(v => v), 'all four inside the mall ' + inMall);
  const vis = await Promise.all(P.map(p => H.seen(p))); console.log(JSON.stringify(vis.map(v => v.map(r => [r.id, r.vis, r.x, r.z]))));
  ok(vis.every(v => v.length === 3 && v.every(r => r.vis)), 'each sees the other three in the mall');
  // emotes, each a different one
  for (const [i, p] of P.entries()) await p.evaluate(i => window.__drive.msEmote(i + 1), i);
  await W.step(6);
  const em = await Promise.all(P.map(p => p.evaluate(() => { const D = window.__drive; return [...D.NET.rem.values()].map(r => [r.id, r.msEm && r.msEm.id, (() => { const o = D.MLR.pets.get(r.id); return o ? [o.pet, o.m.visible] : null; })()]); })));
  console.log('emotes/pets seen', JSON.stringify(em));
  ok(em.every((v, i) => v.every(([id, e, pt]) => e === T.indexOf(id) + 1)), 'each sees the others\' emotes');
  ok(em.every((v, i) => v.every(([id, e, pt]) => pt && pt[0] === T.indexOf(id) + 1 && pt[1])), 'each sees the others\' pets');
  const petN = await Promise.all(P.map(p => p.evaluate(() => window.__drive.MLR.pets.size))); ok(petN.every(n => n === 4), 'four pets per page ' + petN);
  // a pet left behind when its owner leaves the mall? owner gets in a car -> pet hidden for others
  // horn: everyone outside in cars
  for (const p of P) await p.evaluate(() => { const D = window.__drive; D.mallGo(false); }); await W.step(5); await P[0].waitForTimeout(2000); await W.step(5);
  for (const [i, p] of P.entries()) await p.evaluate(i => { const D = window.__drive; if (D.foot()) D.getIn(); D.setCar(1); D.teleport(1300 + i * 7, 344, 0); }, i);
  await W.step(20);
  const hs0 = await Promise.all(P.map(p => p.evaluate(() => Object.fromEntries([...window.__drive.NET.rem.values()].map(r => [r.id, r.msHS])))));
  await P[0].evaluate(() => window.__drive.msHorn()); await P[2].evaluate(() => window.__drive.msHorn()); await W.step(6);
  const hs1 = await Promise.all(P.map(p => p.evaluate(() => Object.fromEntries([...window.__drive.NET.rem.values()].map(r => [r.id, r.msHS])))));
  console.log('horn seq', JSON.stringify(hs0), JSON.stringify(hs1));
  ok([1, 3].every(i => hs1[i].a === hs0[i].a + 1 && hs1[i].c === hs0[i].c + 1) && hs1[0].c === hs0[0].c + 1 && hs1[2].a === hs0[2].a + 1 && hs1[0].b === hs0[0].b, 'horns heard by the others (seq +1), no phantom horns');
  const pets2 = await Promise.all(P.map(p => p.evaluate(() => [...window.__drive.MLR.pets.entries()].filter(([k, o]) => o.m.visible).map(([k]) => k))));
  console.log('visible pets while all in cars', JSON.stringify(pets2)); ok(pets2.every(v => v.length === 0), 'no pets shown while everyone is driving');
  // wheel: all 4 in the casino
  for (const p of P) await p.evaluate(() => { const D = window.__drive; if (!D.foot()) D.toggleFoot(); D.mallGo(true); }); await W.step(3); await P[0].waitForTimeout(2000); await W.step(5);
  const wpos = [[0, -101.6], [-3, -98], [3, -98], [0, -96]];
  for (const [i, p] of P.entries()) await H.onFoot(p, MX[0] + wpos[i][0], MX[1] + wpos[i][1], 0);
  for (let i = 0; i < 10; i++) await W.step(30);   // join the casino room
  const rm = await Promise.all(P.map(p => p.evaluate(() => !!window.__drive.CAS.rm))); ok(rm.every(v => v), 'all four joined the casino room ' + rm);
  const r0 = await P[0].evaluate(() => { const D = window.__drive; return D.wheelSpin(); }); await W.step(4);
  const sp = await P[0].evaluate(() => window.__drive.WHEEL.mine);
  const w1 = await Promise.all(P.slice(1).map(p => p.evaluate(() => { const W = window.__drive.WHEEL; return W.anim && { remote: W.anim.remote, seg: W.anim.seg, who: W.anim.who }; })));
  console.log('spin', r0, JSON.stringify(sp), JSON.stringify(w1));
  ok(r0 && w1.every(a => a && a.remote && a.seg === sp.seg && a.who === 'PA'), 'B, C, D see A\'s spin, same segment, named');
  for (let i = 0; i < 14; i++) await W.step(30);
  const w2 = await Promise.all(P.map(p => p.evaluate(() => { const D = window.__drive, W = D.WHEEL; return { anim: !!W.anim, seg: D.whSegAt(W.ang), saw: W.log.filter(l => l[0] === 'saw').length, cash: D.MONEY.v }; })));
  console.log('after', JSON.stringify(w2)); ok(w2.every(w => !w.anim && w.seg === sp.seg), 'every wheel ends on A\'s segment');
  ok(w2.slice(1).every(w => w.cash === 500000), 'only A\'s cash moved');
  // two spins at the same moment: B and C. A and D watch
  const both = await Promise.all([P[1], P[2]].map(p => p.evaluate(() => { const D = window.__drive; D.wheelSpin(); return D.WHEEL.mine && D.WHEEL.mine.seg; })));
  await W.step(4);
  const w3 = await Promise.all([P[0], P[3]].map(p => p.evaluate(() => { const W = window.__drive.WHEEL; return W.anim && { seg: W.anim.seg, who: W.anim.who }; })));
  for (let i = 0; i < 14; i++) await W.step(30);
  const w4 = await Promise.all([P[0], P[3]].map(p => p.evaluate(() => window.__drive.WHEEL.log.filter(l => l[0] === 'saw').map(l => l.slice(2)))));
  console.log('two spins: B seg', both[0], 'C seg', both[1], 'A/D watched', JSON.stringify(w3), JSON.stringify(w4));
  ok(w4[0].length === 2 && w4[1].length === 3, 'watchers see both simultaneous spins: A should log 2 (B, C), D 3 (A, B, C)', w4);
  const pays = await Promise.all([P[1], P[2]].map(p => p.evaluate(() => { const D = window.__drive; return { pay: D.WHEEL.log.filter(l => l[0] === 'pay').map(l => l[2]), seg: D.whSegAt(D.WHEEL.ang) }; })));
  console.log('B/C own result', JSON.stringify(pays)); ok(pays[0].pay.includes(both[0]) && pays[1].pay.includes(both[1]) && pays[0].seg === both[0] && pays[1].seg === both[1], 'B and C are each paid on their own segment and their own wheels show it');
  const pm = await Promise.all(P.map(p => p.evaluate(() => [window.__presMax, window.__casMax]))); console.log('presence max (main, casino):', JSON.stringify(pm)); ok(pm.every(([a, b]) => a < 4096 && b < 4096), 'presence sizes under 4 KiB');
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
