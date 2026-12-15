const H = require('./fh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, { vt: 1.7e12 });
  await H.foot(p); await H.tick(p, 10); console.log(await p.evaluate(() => Object.keys(window.__drive.OC).join(','))); await p.evaluate(() => { const D = window.__drive, s = D.OC.slips.find(q => q.id === 'harbourN'); D.ocBoard(s); }); await H.tick(p, 5);
  await p.evaluate(() => { const D = window.__drive; D.P.heading = -Math.PI / 2; D.P.vx = D.P.vz = 0; }); await H.tick(p, 30);
  await p.keyboard.down('KeyF'); await H.tick(p, 8); await p.keyboard.up('KeyF'); await H.tick(p, 25);
  console.log(await p.evaluate(() => { const D = window.__drive, X = window.__fish.FI, c = D.cam || null; return JSON.stringify({ P: [D.P.x, D.P.y, D.P.z, D.P.heading], b: [X.bx, X.bz], st: X.st, n: X.box.count, g: D.groundAt(D.P.x, D.P.z, 5) }); }));
  await p.evaluate(() => { window.__fish.FI.box.visible = false; window.__drive.draw(); }); await p.screenshot({ path: __dirname + '/shots/dbg2.png' }); await br.close(); })();
