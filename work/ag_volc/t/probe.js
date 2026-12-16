process.env.FILE = process.env.FILE || '/tmp/claude-0/s/495735431475/scratchpad/w/v132.html';
const H = require('../../ag_mall2/t/mh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a');
  const r = await p.evaluate(() => { const D = window.__drive; const out = { poi: D.POI.map(q => [q.id, Math.round(q.x), Math.round(q.z), q.r]) };
    const g = []; for (let z = -3000; z <= 3000; z += 250) { const row = []; for (let x = -3000; x <= 3000; x += 250) row.push(Math.round(D.probe ? 0 : 0) + Math.round(window.__mall2.probe.terrainH(x, z, 5))); g.push(z + ': ' + row.join(' ')); } out.g = g;
    out.keys = Object.keys(D).length; return out; });
  console.log(JSON.stringify(r.poi)); console.log(r.g.join('\n')); await br.close(); })();
