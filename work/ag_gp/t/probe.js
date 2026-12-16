const H = require('../../ag_mall2/t/mh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, null);
  const r = await p.evaluate(() => { const X = window.__race, D = window.__drive, R = X.rcBuild({ id: 'gx', n: 'GP', loop: 0, laps: 1, w: 10, hw: [-2600, 3000] });
    let hits = [], dy = 0; for (let i = 0; i < R.X.length; i += 5) { const x = R.X[i], z = R.Z[i]; for (const b of D.BOXES) if (x > b[0] - 1 && x < b[1] + 1 && z > b[2] - 1 && z < b[3] + 1) { hits.push([Math.round(x), Math.round(z), b.map(v => Math.round(v))]); break; } }
    let t = 0; for (let i = 1; i < R.X.length; i++) { const v = Math.min(R.V[i], 44); t += (R.S[i] - R.S[i - 1]) / v; }
    return { L: R.L, lc: R.lc, cps: R.cps.length, n: R.X.length, hits: hits.slice(0, 12), nh: hits.length, t44: t, W0: R.W[0], Wn: R.W[R.W.length - 1], sh: R.sh }; });
  console.log(JSON.stringify(r)); await br.close(); })();
