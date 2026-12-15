const H = require('./fh.js');
(async () => {
  const br = await H.chromium.launch(); const p = await H.open(br);
  const q = await H.pier(p);
  console.log(JSON.stringify(await p.evaluate(() => { const D = window.__drive, X = window.__fish; return { P: [D.P.x, D.P.y, D.P.z], foot: D.foot(), can: X.fiCan(), act: X.FI.act && X.FI.act.t, stalls: X.FI.stalls.map(s => [s.k, s.x|0, s.z|0]), spots: X.fiSpots().map(s => [s.d|0, s.b]), beaches: X.fiBeaches().length, daily: X.fiDailySpot(X.fiDay()), err: X.FI.errs }; })));
  await H.shot(p, 'probe.png'); console.log(p.errs.slice(0, 5)); await br.close();
})();
