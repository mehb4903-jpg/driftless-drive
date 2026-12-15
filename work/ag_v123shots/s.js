const H = require('../ag_jet/h.js');
(async () => { const br = await H.chromium.launch();
  for (const [w, h, name] of [[844, 390, 'job844'], [568, 320, 'job568']]) {
    const p = await H.page(br, { room: 'sh' + w, ctx: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true } }); await H.start(p);
    await p.evaluate(() => { const D = window.__drive; D.setAuto(false); if (D.foot()) D.getOut(true); window.__wx.wxForce('sun'); });
    await p.evaluate(() => { const J = window.__jobs; const f = J.JB.fares[0] || J.jbAddFare(); if (f) J.jbAcceptFare(f); });
    await H.tick(p, 40); await p.screenshot({ path: name + '.png' }); await p.close(); }
  for (const [k, night, name] of [['fog', false, 'fog'], ['storm', true, 'storm_night']]) {
    const p = await H.page(br, { room: 'w' + k, ctx: { viewport: { width: 1100, height: 640 } } }); await H.start(p);
    await p.evaluate(([k, night]) => { const D = window.__drive; D.setAuto(true); window.__wx.wxForce(k); if (night && D.setTime) D.setTime(23); }, [k, night]);
    await H.tick(p, 240); await p.screenshot({ path: name + '.png' }); await p.close(); }
  await br.close(); })();
