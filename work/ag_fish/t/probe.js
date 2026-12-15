const H = require('../../ag_jet/h.js');
(async () => {
  const br = await H.chromium.launch(); const p = await H.page(br); await H.start(p);
  await p.evaluate(() => { const D = window.__drive; D.toggleFoot(); }); await H.tick(p, 5);
  const r = await p.evaluate(() => { const D = window.__drive, OC = D.OC; const o = {};
    o.wrecks = OC.wrecks.map(w => [w.x|0, w.z|0, w.y.toFixed(1), w.cw.y.toFixed(1), w.name]);
    o.harb = D.POI.filter(q => /harbour/.test(q.id)).map(q => [q.id, q.x|0, q.z|0, q.h]);
    const hn = D.POI.find(q => q.id === 'harbourN'); o.prof = []; for (let r = 0; r <= 2400; r += 150) o.prof.push([r, D.groundAt(hn.x + 160, hn.z - r, 0).toFixed(1)]);
    o.air = OC.AIRMAX; o.XLIM = 0; o.foot = D.foot();
    return o; });
  console.log(JSON.stringify(r));
  await br.close();
})();
