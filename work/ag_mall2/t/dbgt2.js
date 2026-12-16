const H = require('./mh');
(async () => {
  const br = await H.chromium.launch();
  const p = await H.open(br, 'pr', { file: process.env.A });
  const r = await p.evaluate(() => { const D = window.__drive, g = (x, z) => D.groundAt(x, z, 0), out = {};
    out.wr = window.__fish ? null : null;
    for (const [nm, hx, hz, s] of [['N', -21, -3200, -1], ['S', -137, 3200, 1]]) { const row = []; for (let dx = -1200; dx <= 1200; dx += 200) { const col = []; for (let r = 200; r <= 1600; r += 200) col.push(Math.round(g(hx + dx, hz + s * r))); row.push([dx, col.join(',')]); } out[nm] = row; }
    return out; });
  console.log(JSON.stringify(r, null, 0));
  await br.close();
})();
