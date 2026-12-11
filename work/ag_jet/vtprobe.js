/* finds fixed clock values that put traffic near z=-2600 on the country road (test helper) */
const H = require('./h.js');
(async () => { const br = await H.chromium.launch(); const p = await H.page(br);
  const base = Date.now() + 120000; await H.start(p, Math.round(base / 1000) * 1000);
  for (let k = 0; k < 12; k++) { const vt = (Math.round(base / 1000) + k * 37) * 1000;
    await p.evaluate((vt) => { window.__vt = vt; const D = window.__drive; D.teleport(D.roadX(-2600), -2600, 0); }, vt); await H.tick(p, 90);
    const c = await p.evaluate(() => { const D = window.__drive, P = D.P; return D.npcs.filter(q => q.live && q.mode < 4 && q.type !== 'truck' && Math.hypot(q.x - P.x, q.wz - P.z) < 400).length; });
    console.log(vt, c); }
  await br.close(); })();
