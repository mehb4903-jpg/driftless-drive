const H = require('./mh');
(async () => {
  const br = await H.chromium.launch();
  const p = await H.open(br, 'pr', { file: process.env.A });
  const r = await p.evaluate(() => { const D = window.__drive, g = (x, z) => D.groundAt(x, z, 0), out = [];
    for (let z = 3500; z <= 3850; z += 50) { const row = []; for (let x = -900; x <= 700; x += 100) row.push(Math.round(g(x, z))); out.push(z + ': ' + row.join(',')); } return out; });
  console.log(r.join('\n'));
  await br.close();
})();
