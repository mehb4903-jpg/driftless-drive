const H = require('../../ag_mall2/t/mh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a');
  const r = await p.evaluate(() => { const Q = window.__mall2.probe, th = (x, z) => Q.terrainH(x, z, 5); const out = [];
    for (let x = -3900; x <= 3900; x += 100) for (let z = -3900; z <= 3900; z += 100) {
      let mx = -1e9, mn = 1e9; for (let a = 0; a < 6.28; a += 0.4) for (const rr of [0, 60, 120, 180]) { const h = th(x + Math.cos(a) * rr, z + Math.sin(a) * rr); mx = Math.max(mx, h); mn = Math.min(mn, h); }
      if (mx > -8) continue; let land = 1e9; for (let a = 0; a < 6.28; a += 0.2) for (let rr = 200; rr < 900; rr += 50) { if (th(x + Math.cos(a) * rr, z + Math.sin(a) * rr) > 0) { land = Math.min(land, rr); break; } }
      out.push([x, z, Math.round(mx), Math.round(mn), land]); }
    return out; });
  const f = r.filter(q => Math.abs(q[0]) <= 3700 && Math.abs(q[1]) <= 3700 && q[4] >= 300 && q[4] < 700 && Math.hypot(q[0] + 150, q[1] - 3760) > 600);
  console.log(f.length); for (const q of f) console.log(q.join(' ')); await br.close(); })();
