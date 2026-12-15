// phone fit at 844x390, 568x320 (and 390x844), touch: the prompt and the panel stay on screen and clear of the key HUD and the touch controls; the prompt is 44 px and
// tapping it collects; the Business menu button opens the panel; with a long list (dummy businesses registered) the last row's buttons and the sticky Close are tappable
const H = require('./bh.js'), ok = H.ok, HR = H.HR;
const SIZES = [[844, 390], [568, 320], [390, 844]];
const measure = () => {
  const vis = el => { if (!el) return null; if (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true })) return null; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 ? r : null; };
  const ov = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  const key = ['#mini', '#vit', '#fps', '#mainPlate', '#bMenu', '#ocHud', '#rcHud', '#jbHud', '#fiHud'].map(s => [s, vis(document.querySelector(s))]).filter(q => q[1]);
  const ctl = [...document.querySelectorAll('#stick,#pad button,#qbar,#tExit,#tMorph,#wbar,#fiCamB,#nwCamB')].map(e => ['#' + (e.id || e.textContent), vis(e)]).filter(q => q[1]);
  const mine = ['#bzP', '#bzPan'].map(s => [s, vis(document.querySelector(s))]).filter(q => q[1]);
  const f = [], vw = innerWidth, vh = innerHeight;
  for (const [s, r] of mine) { if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) f.push('offscreen ' + s + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    for (const [k, q] of key) if (ov(r, q)) f.push(s + ' over ' + k); for (const [k, q] of ctl) if (ov(r, q)) f.push(s + ' over control ' + k); }
  const pr = vis(document.querySelector('#bzP')); if (pr && pr.height < 43.5) f.push('small prompt ' + Math.round(pr.height));
  for (const b of document.querySelectorAll('#bzPan button')) { const r = vis(b); if (r && Math.min(r.width, r.height) < 33.5) f.push('small panel button ' + b.textContent.slice(0, 14) + ' ' + Math.round(r.height)); }
  return f;
};
const tappable = (p, sel) => p.evaluate(sel => { const b = [...document.querySelectorAll(sel)].filter(e => e.offsetParent || e.getClientRects().length).pop(); if (!b) return 'none'; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === b || b.contains(e) || [r.x, r.y, e && (e.id || e.className)].join(' '); }, sel);
(async () => {
  const br = await H.chromium.launch();
  for (const [w, h] of SIZES) {
    const tag = w + 'x' + h, p = await H.page(br, { ctx: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
    await H.clear(p); await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.boot(p);
    await p.evaluate(() => { const B = window.__biz; for (let i = 0; i < 5; i++) B.bizRegister({ id: 'dummy' + i, name: 'Test unit ' + i + ' with a long name', kind: 'other', where: 'somewhere far', price: 5000 + i, upkeepPerHr: 10, ratePerHr: () => 300, pos: { x: 3000 + i * 50, z: 3000 } }); window.__drive.addCash(500000); for (const id of ['ice_park', 'wash', 'lot_mall', 'dummy4']) B.bzBuy(id); window.__drive.setTod(0.5); });
    await H.setT(p, (await H.now(p)) + HR); await H.foot(p); await H.atBiz(p, 'ice_park'); await p.waitForTimeout(300); await H.tick(p, 3);
    const run = async (n, shot) => { await p.waitForTimeout(350); await H.tick(p, 1); const f = await p.evaluate(measure); ok(f.length === 0, tag + ' ' + n + ': on screen, clear of the HUD and controls', f); if (shot) await H.shot(p, 'phone-' + tag + '-' + n + '.png'); };
    ok(await p.evaluate(() => !document.getElementById('bzP').hidden && /^Collect/.test(document.getElementById('bzP').textContent) && !/\(F\)/.test(document.getElementById('bzP').textContent)), tag + ': the Collect prompt shows (no key hint on touch)');
    await run('prompt', true); ok((await tappable(p, '#bzP')) === true, tag + ': the prompt is on top and tappable');
    const c0 = await H.cash(p); await p.tap('#bzP'); await H.tick(p, 2); ok((await H.cash(p)) > c0, tag + ': tapping it collects', [c0, await H.cash(p)]);
    // the Business button in the touch menu
    await p.evaluate(() => { const m = document.getElementById('bMenu'); if (m) m.click(); }); await p.waitForTimeout(200);
    const mb = await tappable(p, '#bBiz'); ok(mb === true, tag + ': the Business button in the menu is reachable', mb);
    await p.evaluate(() => document.getElementById('bBiz').click()); await H.tick(p, 3); await p.waitForTimeout(300);
    ok(await p.evaluate(() => window.__biz.BZ.pan), tag + ': it opens the panel'); await run('panel', true);
    ok((await tappable(p, '#bzPx')) === true, tag + ': Close is tappable (sticky row)');
    ok((await tappable(p, '#bzPan .bzL li:last-child button')) === true, tag + ': the last row\'s button can be reached');
    const px = await p.evaluate(() => { const r = document.getElementById('bzPx').getBoundingClientRect(); return r.bottom <= innerHeight + 1; }); ok(px, tag + ': Close stays inside the screen with the list scrolled');
    await H.shot(p, 'phone-' + tag + '-panel-end.png');
    const sell = await tappable(p, '#bzPan li[data-id="dummy4"] button[data-bz="sell"]'); ok(sell === true, tag + ': Sell on an owned row is tappable', sell);
    await p.tap('#bzPx'); await H.tick(p, 2); ok(!(await p.evaluate(() => window.__biz.BZ.pan)), tag + ': tapping Close closes it');
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close();
  }
  await br.close(); H.done();
})();
