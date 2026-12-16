process.env.FILE = process.env.FILE || '/tmp/claude-0/s/495735431475/scratchpad/w/v132.html';
const H = require('../../ag_mall2/t/mh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a');
  const r = await p.evaluate(() => { const Q = window.__mall2.probe, pk = [];
    for (let x = 1850; x <= 3000; x += 20) for (let z = -1500; z <= 1500; z += 20) { const h = Q.terrainH(x, z, 5); let mx = true;
      for (const [dx, dz] of [[60, 0], [-60, 0], [0, 60], [0, -60], [40, 40], [-40, 40], [40, -40], [-40, -40], [120, 0], [-120, 0], [0, 120], [0, -120]]) if (Q.terrainH(x + dx, z + dz, 5) > h) { mx = false; break; }
      if (mx) { let lo = 1e9; for (let a = 0; a < 6.28; a += 0.3) lo = Math.min(lo, Q.terrainH(x + Math.cos(a) * 250, z + Math.sin(a) * 250, 5)); pk.push([x, z, Math.round(h), Math.round(lo)]); } }
    pk.sort((a, b) => (b[2] - b[3]) - (a[2] - a[3])); return pk.slice(0, 15); });
  console.log(JSON.stringify(r)); await br.close(); })();
