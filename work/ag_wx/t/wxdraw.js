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
      // the world keeps moving between kinds (traffic, chunks), so compare the SAME frame with the weather's own objects hidden and shown
      const c = await p.evaluate(() => { const D = window.__drive, r = D.rend(), S = window.__wx.S, cnt = () => { D.draw(); return r.info.render.calls; };
        const rv = S.rain ? S.rain.visible : false; if (S.rain) S.rain.visible = false; S.bolt.visible = false; const off = cnt();
        if (S.rain) S.rain.visible = rv; const on = cnt(); S.bolt.visible = true; const bolt = cnt(); S.bolt.visible = false;
        let objs = 0; D.scene().traverse(o => { if (o.userData && o.userData.wx) objs++; }); return { off, on, bolt, objs, rain: rv }; });
      row[k] = c;
      if (pr === 'ultra' || pr === 'lighttouch') await H.shot(p, 'wx-' + pr + '-' + k + '.png');
    }
    if (pr === 'ultra') { await p.evaluate(() => { window.__drive.setTod(0.9); window.__wx.wxForce('storm'); }); await H.tick(p, 60);
      await p.evaluate(() => { const S = window.__wx.S; S.bolt.visible = true; S.bolt.position.set(window.__drive.cam().position.x + 300, 0, window.__drive.cam().position.z - 500); }); await H.shot(p, 'wx-ultra-storm-night-bolt.png'); }
    table[pr] = row; console.log(pr, JSON.stringify(row));
    const d = k => row[k].on - row[k].off;
    ok(['sun', 'rain', 'fog', 'storm', 'heat'].every(k => d(k) <= 1 && row[k].bolt - row[k].off <= 2 && row[k].objs === (mode.n ? 2 : 1)), pr + ': at most +2 draw calls in any weather (rain +1, bolt +1 only during a flash); weather objects: rain (if any) + bolt', row);
    ok(d('sun') === 0 && d('fog') === 0 && d('heat') === 0, pr + ': sun, fog and heat add no draw calls');
    if (mode.n === 0) ok(d('rain') === 0 && d('storm') === 0, pr + ': no rain streaks on this preset (low-power PC)');
    else ok(d('rain') === 1 && d('storm') === 1, pr + ': rain and storm streaks are exactly one draw call');
    ok(p.errs.length === 0, pr + ': no page errors', p.errs.slice(0, 3));
    await p.context().close();
  }
  console.log('DRAWCALLS', JSON.stringify(table));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
