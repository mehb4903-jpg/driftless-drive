process.env.FILE = process.env.FILE || '/tmp/claude-0/s/495735431475/scratchpad/w/v132.html';
const H = require('../../ag_mall2/t/mh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a');
  const r = await p.evaluate(() => { const Q = window.__mall2.probe, out = [];
    for (const [cx, cz] of [[2450, -150], [2500, -500], [2400, -700], [2550, 200], [2350, 900], [-2500, -1000], [2450, 600]]) {
      const ring = []; for (const R of [0, 60, 120, 180, 240, 300]) { let mn = 1e9, mx = -1e9, rv = 1e9; for (let a = 0; a < 6.28; a += 0.2) { const x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R, h = Q.terrainH(x, z, 5); mn = Math.min(mn, h); mx = Math.max(mx, h); rv = Math.min(rv, Q.riverDist(x, z)); } ring.push([R, Math.round(mn), Math.round(mx), Math.round(rv)]); }
      out.push([cx, cz, JSON.stringify(ring)]); }
    return out; });
  console.log(r.map(x => x.join(' ')).join('\n')); await br.close(); })();
