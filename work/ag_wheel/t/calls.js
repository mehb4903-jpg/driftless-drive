// calls.js: draw calls and triangles at three casino views, for FILE (any version). Usage: FILE=... node calls.js
const { chromium } = require('playwright');
(async () => { const br = await chromium.launch(), p = await br.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto('file://' + process.env.FILE); await p.waitForFunction(() => window.__drive && window.__drive.tick, null, { timeout: 60000 });
  await p.evaluate(() => { const D = window.__drive; D.DTMAX.paused = true; document.getElementById('go').click(); for (let i = 0; i < 5; i++) D.tick(1 / 30); if (!D.foot()) D.getOut(true); D.teleport(D.MALLI.x, D.MALLI.z - 95, 0); for (let i = 0; i < 20; i++) D.tick(1 / 30); });
  const out = {}; for (const car of [1, 0]) for (const [n, v] of [['wheel', [3, 4.2, -92, 2, 4.5, -107]], ['floor', [-40, 8.6, -84, 10, 2, -118]], ['hall', [-26, 1.6, -60, -26, 1.6, -100]]]) {
    out[n + (car ? '' : '-nocar')] = await p.evaluate(([v, car]) => { const D = window.__drive, M = D.MALLI, c = D.cam(), W = D.WHEEL; D.tick(1 / 30); if (W && W.carM) W.carM.visible = !!car; c.position.set(M.x + v[0], M.y + v[1], M.z + v[2]); c.lookAt(M.x + v[3], M.y + v[4], M.z + v[5]); D.draw(); const r = D.ri(); return r.calls + '/' + Math.round(r.tris / 1000) + 'k'; }, [v, car]); }
  console.log(JSON.stringify(out)); await br.close(); })();
