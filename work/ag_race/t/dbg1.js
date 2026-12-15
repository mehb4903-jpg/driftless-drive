const H = require('./mh.js');
(async () => { const br = await H.chromium.launch(); const W = await H.world(br, ['a', 'b']); const [A, B] = ['a', 'b'].map(t => W.get(t));
  await H.toStart(A, 0, 0); await H.toStart(B, 0, 1); await W.step(3);
  console.log(await A.evaluate(() => window.__race.rcStartLobby(0, 1))); await W.step(6);
  console.log('A pres rc', JSON.stringify(await A.evaluate(() => window.__myPres && window.__myPres.rc)), await A.evaluate(() => window.__drive.NET.me));
  console.log('B peers', JSON.stringify(await B.evaluate(() => [Object.keys(window.__peers), !!(window.__peers.a && window.__peers.a.presence.rc), window.__race.RC.peers, [...window.__drive.NET.rem.keys()], window.__race.RC.T[0].host])));
  await br.close(); })();
