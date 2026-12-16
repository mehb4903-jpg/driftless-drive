const H = require('../../ag_mall2/t/mh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, null);
  console.log(JSON.stringify(await p.evaluate(() => { const Pr = window.__mall2.probe, out = []; for (let z = -2700; z <= 3100; z += 50) { const x = Pr.roadX(z); out.push([z, Math.round(Pr.riverDist(x, z)), Math.round(Pr.bridgeAt(z) * 10) / 10, Math.round(Pr.terrainH(x + 24, z, 5) - Pr.terrainH(x, z, 5))]); } return out.filter(q => (q[0] < -2000 || q[0] > 2500)); })));
  await br.close(); })();
