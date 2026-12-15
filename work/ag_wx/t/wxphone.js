// wxphone.js: the weather icon fits the top HUD plate on phones (844x390 and 390x844), every kind, and on a desktop; no overlap with the tool buttons.
const H = require('./h'), ok = H.ok;
(async () => {
  const br = await H.chromium.launch();
  for (const [w, h, touch] of [[844, 390, true], [390, 844, true], [1280, 720, false]]) {
    const p = await H.page(br, { gfx: 'light', ctx: { viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 } });
    await H.start(p, 1.75e12); await H.tick(p, 10);
    for (const k of ['sun', 'rain', 'fog', 'storm', 'heat']) {
      await p.evaluate(k => window.__wx.wxForce(k), k); await H.tick(p, 8);
      const r = await p.evaluate(() => { const R = el => { const b = el.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height }; };
        const pl = document.getElementById('mainPlate'), ic = document.getElementById('wxIc'), ck = document.getElementById('clock'), vis = [...document.querySelectorAll('#tools > button, #tools .tmenu > button')].filter(b => b.getClientRects().length && getComputedStyle(b).visibility !== 'hidden');
        const tb = vis.map(R).filter(b => b.w > 0 && b.t < 80);
        return { plate: R(pl), ic: R(ic), ck: R(ck), over: pl.scrollWidth > pl.clientWidth + 1, tools: tb, label: ic.getAttribute('aria-label'), svg: !!ic.querySelector('svg'), vw: innerWidth,
          ui: document.documentElement.className }; });
      const inside = r.ic.l >= r.plate.l && r.ic.r <= r.plate.r && r.ic.t >= r.plate.t - 1 && r.ic.b <= r.plate.b + 1 && r.ic.w > 8 && r.ic.l >= r.ck.r;
      const clash = r.tools.filter(b => b.l < r.plate.r && b.r > r.plate.l && b.t < r.plate.b && b.b > r.plate.t);
      ok(inside && !r.over && r.plate.r <= r.vw && clash.length === 0 && r.svg, `${w}x${h} ${k}: icon inside the plate after the clock, plate fits, no clash with the tools`, { ic: r.ic, plate: r.plate, clash, over: r.over });
    }
    await H.shot(p, `wx-hud-${w}x${h}.png`);
    ok(p.errs.length === 0, `${w}x${h}: no page errors`, p.errs.slice(0, 3)); await p.context().close();
  }
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
