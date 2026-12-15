const H = require('../../ag_jet/h.js');
(async () => { const br = await H.chromium.launch(); const p = await H.page(br); await H.start(p);
  let t = Date.now(); await H.tick(p, 100, 0.1); console.log('100 ticks', Date.now() - t, 'ms');
  const r = await p.evaluate(() => { const D = window.__drive; const L = i => -1200 + 120 * i; const out = [];
    for (const [i, j] of [[3,16],[3,13],[6,13],[6,10],[9,10],[9,6],[15,11],[15,14],[17,14],[17,11]]) { const x = L(i), z = L(j); out.push([i, j, +D.groundAt(x, z, 100).toFixed(2)]); }
    return { out, rw: [D.RW.x, D.RW.z, D.RW.pts.length, D.RW.h], laneOff: typeof laneOff, hw: [1300, 1600, 2000, 2400, 2800].map(z => [z, +D.roadX(z).toFixed(1), +D.hwAt(z).toFixed(2), +D.groundAt(D.roadX(z), z, 200).toFixed(1), +D.bridgeAt(z).toFixed(2)]) }; });
  console.log(JSON.stringify(r)); console.log(p.errs); await br.close(); })();
