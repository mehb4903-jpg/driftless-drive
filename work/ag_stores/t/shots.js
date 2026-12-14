// storefront screenshots: stand in the hall just outside each new unit, facing in
const { World, place } = require('../tools/harness');
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
(async () => { const w = await new World().start(); const p = await w.add('a', { viewport: { width: 1100, height: 640 } }); await w.step(60);
  await w.ev('a', () => { const D = window.__drive; if (!D.foot()) D.toggleFoot(); D.mallGo(true); D.setTod && D.setTod(0.5); }); await w.step(20); await p.waitForTimeout(2500); await w.step(10);
  const units = await w.ev('a', () => { const D = window.__drive; return Object.keys(D.SHOPDEF).map(Number).filter(n => !['clothes','guns','mods','shoes','decals','tune','furn','sec'].includes(D.SHOPDEF[n].id)).map(n => { const U = D.MALLP.units[n]; return { n, id: D.SHOPDEF[n].id, x: U.hx + U.sd * 8 - U.sd * 3.5, z: U.zm, yaw: U.sd > 0 ? -Math.PI / 2 : Math.PI / 2 }; }); });
  for (const u of units) { if (ONLY && !ONLY.includes(u.id)) continue; await place(w, 'a', u.x, u.z, u.yaw); await w.ev('a', y => { window.__drive.AIM.yaw = y; window.__drive.AIM.pitch = -0.05; }, u.yaw); await w.step(20); await w.ev('a', () => window.__drive.draw()); await p.screenshot({ path: __dirname + '/../shot_' + u.id + '.png' }); console.log('shot', u.id, u.n + 1); }
  console.log('errors', JSON.stringify(w.errors)); await w.end(); })().catch(e => { console.error(e); process.exit(1); });
