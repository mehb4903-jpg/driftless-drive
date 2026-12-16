// draw calls: away from the newsstand +0 (the ticker is hidden); near it +1 (one plane, one 1024x64 canvas, no shadows); the open panel adds nothing
// to WebGL (2D canvases only); the ticker text scrolls. Screenshot shots/draw-ticker.png.
const H = require('./sh'); const { ok, done } = H;
const meas = p => p.evaluate(() => { const D = window.__drive, T = window.__stock.SK.tick; if (!T) return { none: true, calls: (D.draw(), D.ri().calls) };
  D.draw(); const on = D.ri().calls, v = T.m.visible; T.m.visible = false; D.draw(); const off = D.ri().calls; T.m.visible = v; return { d: on - off, vis: v, sh: T.m.castShadow || T.m.receiveShadow, w: T.cv.width, h: T.cv.height }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await p.evaluate(() => window.__drive.setTod(0.5));
  await H.foot(p); await H.at(p, -1800, 900, 0); await H.tick(p, 4); let m = await meas(p); ok(m.none || (m.d === 0 && !m.vis), 'away: +0', m);
  const k = await p.evaluate(() => window.__ufo.nwKiosk());
  for (const [dd, yo] of [[9, 0], [9, Math.PI], [-9, 0], [-9, Math.PI]]) { await H.at(p, k.x - Math.sin(k.yaw) * dd, k.z - Math.cos(k.yaw) * dd, k.yaw + yo); await p.evaluate(yaw => { const D = window.__drive; D.AIM.yaw = yaw; D.AIM.pitch = 0.1; }, k.yaw + yo); await H.tick(p, 6);
    m = await meas(p); console.log('view', dd, yo.toFixed(2), JSON.stringify(m)); if (m.d === 1) break; } ok(m.d === 1 && m.vis && !m.sh && m.w === 1024 && m.h === 64, 'near the newsstand: +1 (the ticker)', m);
  const off0 = await p.evaluate(() => window.__stock.SK.tick.off); await H.tick(p, 10); const off1 = await p.evaluate(() => window.__stock.SK.tick.off); ok(off1 !== off0, 'the ticker scrolls');
  await H.shot(p, 'draw-ticker.png');
  await p.evaluate(() => window.__stock.skPanel(true)); await H.tick(p, 3); const a = await p.evaluate(() => { const D = window.__drive; D.draw(); return D.ri().calls; });
  await p.evaluate(() => window.__stock.skPanel(false)); await H.tick(p, 3); const b = await p.evaluate(() => { const D = window.__drive; D.draw(); return D.ri().calls; }); ok(a === b, 'the open panel adds no draw calls (' + a + ' vs ' + b + ')');
  await H.at(p, -1800, 900, 0); await H.tick(p, 4); m = await meas(p); ok(m.d === 0 && !m.vis, 'away again: +0', m);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
