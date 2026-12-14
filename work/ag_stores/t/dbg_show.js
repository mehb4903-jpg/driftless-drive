const { World, place } = require('../tools/harness');
(async () => { const w = await new World().start(); const p = await w.add('a', { viewport: { width: 1100, height: 640 } }); await w.step(30);
  await w.ev('a', () => { const D = window.__drive; if (!D.foot()) D.toggleFoot(); D.mallGo(true); }); await w.step(60);
  const s = await w.ev('a', () => { const D = window.__drive, sh = D.SHOPS.find(q => q.def.id === 'show'); return [sh.x - sh.sd * 12, sh.z, sh.sd > 0 ? -Math.PI / 2 : Math.PI / 2]; });
  await place(w, 'a', s[0], s[1], s[2]); await w.ev('a', y => { window.__drive.AIM.yaw = y; }, s[2]); await w.step(20);
  console.log(JSON.stringify(await w.ev('a', () => { const m = window.__drive.MLR.showM; return m && { p: m.position.toArray().map(Math.round), s: m.scale.x, v: m.visible, par: !!m.parent, key: window.__drive.MLR.showKey }; })));
  await w.ev('a', () => window.__drive.draw()); await p.screenshot({ path: __dirname + '/../shot_show2.png' }); await w.end(); })();
