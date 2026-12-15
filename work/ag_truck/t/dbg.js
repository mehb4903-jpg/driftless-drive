const H = require('./th.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.wipe(p); await H.own(p); await H.drive(p, ...H.SPOT); await H.tick(p, 10);
  await p.evaluate(() => { const X = window.__truck; for (let i = 0; i < 4; i++) { X.ftMenu(i, true); X.ftRestock(i); } });
  await H.key(p, 'KeyF'); 
  for (let i = 0; i < 30; i++) { await H.tick(p, 10, 1 / 10); const r = await p.evaluate(() => { const D = window.__drive, S = window.__truck.FT.srv; return [S.on, D.auto && D.auto(), JSON.stringify(D.inp), D.P.vx.toFixed(2), D.P.vz.toFixed(2), D.P.x.toFixed(2), D.P.z.toFixed(2), S.ax, S.az, (document.getElementById('toast') || {}).textContent, window.__jobs.jbLoad().run, window.__race.rcLoad().ent]; }); console.log(JSON.stringify(r)); if (!r[0]) break; }
  await br.close(); })();
