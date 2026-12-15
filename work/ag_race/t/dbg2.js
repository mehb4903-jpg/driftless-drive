const H = require('./mh.js');
(async () => { const br = await H.chromium.launch(); const W = await H.world(br, ['a', 'b', 'd']); let [A, B, D] = ['a', 'b', 'd'].map(t => W.get(t));
  await H.toStart(A, 0, 0); await H.toStart(B, 0, 1); await W.step(3);
  await A.evaluate(() => window.__race.rcStartLobby(0, 0)); await W.step(5); await B.evaluate(() => window.__race.rcJoin(0)); await W.step(5);
  console.log(JSON.stringify((await H.st(D)).T[0]), await D.evaluate(() => { const r = window.__race.rcBet(0, 'b', 500); return [!!r, document.getElementById('toast').textContent]; }));
  await br.close(); })();
