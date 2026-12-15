// wxdraw.js: draw calls per weather kind and preset (renderer.info after one frozen frame), plus a screenshot of each kind.
// PRESETS (env) = comma list of ultra,classic,light,lighttouch (default all). Screenshots (ultra and lighttouch) go to t/out/.
const H = require('./h'), ok = H.ok;
const PRESETS = (process.env.PRESETS || 'ultra,classic,light,lighttouch').split(',');
(async () => {
  const br = await H.chromium.launch(), table = {};
  for (const pr of PRESETS) {
    const touch = pr === 'lighttouch', gfx = touch ? 'light' : pr;
    const p = await H.page(br, { gfx, ctx: touch ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } : {} });
    await H.start(p, 1.75e12);
    const mode = await p.evaluate(() => { const D = window.__drive; return { q: D.GFXQ(), n: window.__wx.S.rain ? window.__wx.S.rain.userData.n : 0, touch: document.documentElement.classList.contains('is-touch') }; });
    ok(gfx === 'light' ? mode.q === 'light' : mode.q === gfx, pr + ': preset is ' + mode.q + ', ' + mode.n + ' rain streaks', mode);
    await p.evaluate(() => { const D = window.__drive; D.setAuto(false); D.setTod(0.42); const z0 = 400; D.teleport(D.roadX(z0), z0, Math.atan2(D.roadX(z0 + 1) - D.roadX(z0 - 1), 2)); });
    await H.tick(p, 30);
    const row = {};
    for (const k of ['sun', 'rain', 'fog', 'storm', 'heat']) {
      await p.evaluate(k => window.__wx.wxForce(k), k); await H.tick(p, 120);
      // freeze: hide the bolt for the steady count, then count it separately on a flash
      const c = await p.evaluate(() => { const D = window.__drive, r = D.rend(), S = window.__wx.S; const bv = S.bolt.visible; S.bolt.visible = false; D.draw(); const c = r.info.render.calls; S.bolt.visible = bv; return c; });
      row[k] = c;
      if (k === 'storm') { const cb = await p.evaluate(() => { const D = window.__drive, r = D.rend(), S = window.__wx.S; S.bolt.visible = true; D.draw(); const c = r.info.render.calls; S.bolt.visible = false; return c; }); row['storm+bolt'] = cb; }
      if (pr === 'ultra' || pr === 'lighttouch') await H.shot(p, 'wx-' + pr + '-' + k + '.png');
    }
    if (pr === 'ultra') { await p.evaluate(() => { window.__drive.setTod(0.9); window.__wx.wxForce('storm'); }); await H.tick(p, 60);
      await p.evaluate(() => { const S = window.__wx.S; S.bolt.visible = true; S.bolt.position.set(window.__drive.cam().position.x + 300, 0, window.__drive.cam().position.z - 500); }); await H.shot(p, 'wx-ultra-storm-night-bolt.png'); }
    table[pr] = row; console.log(pr, JSON.stringify(row));
    ok(row.rain - row.sun <= 2 && row.storm - row.sun <= 2 && row['storm+bolt'] - row.sun <= 2 && row.fog === row.sun && row.heat === row.sun, pr + ': at most +2 draw calls in any weather, none for fog/heat', row);
    if (mode.n === 0) ok(row.rain === row.sun, pr + ': no rain streaks on this preset (low-power PC), still no extra calls', row);
    else ok(row.rain === row.sun + 1, pr + ': rain is exactly one draw call', row);
    ok(p.errs.length === 0, pr + ': no page errors', p.errs.slice(0, 3));
    await p.context().close();
  }
  console.log('DRAWCALLS', JSON.stringify(table));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
