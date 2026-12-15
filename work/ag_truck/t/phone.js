// phone fit at 844x390, 568x320 and 390x844 (touch): the prompt (44 px, on screen, clear of the key HUD and the touch controls), the panel on screen with
// its sticky button row (Close) visible and tappable at the top and at the bottom of the scroll, 34 px panel buttons, the touch menu's Truck button. Screenshots.
const H = require('./th.js'), ok = H.ok;
const SIZES = [[844, 390], [568, 320], [390, 844]];
const measure = () => {
  const vis = el => { if (!el) return null; if (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true })) return null; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 ? r : null; };
  const ov = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  const key = ['#mini', '#vit', '#fps', '#mainPlate', '#bMenu', '#ocHud', '#rcHud', '#jbHud', '#fiHud'].map(s => [s, vis(document.querySelector(s))]).filter(q => q[1]);
  const ctl = [...document.querySelectorAll('#stick,#pad button,#qbar,#tExit,#tMorph,#wbar')].map(e => ['#' + (e.id || e.textContent), vis(e)]).filter(q => q[1]);
  const mine = ['#ftP', '#ftPan'].map(s => [s, vis(document.querySelector(s))]).filter(q => q[1]);
  const f = [], vw = innerWidth, vh = innerHeight;
  for (const [s, r] of mine) { if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) f.push('offscreen ' + s + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    for (const [k, q] of key) if (ov(r, q)) f.push(s + ' over ' + k); for (const [k, q] of ctl) if (ov(r, q)) f.push(s + ' over control ' + k); }
  const pr = vis(document.querySelector('#ftP')); if (pr && Math.min(pr.width, pr.height) < 43.5) f.push('small prompt ' + Math.round(pr.height));
  for (const b of document.querySelectorAll('#ftPan button')) { const r = vis(b); if (r && Math.min(r.width, r.height) < 33.5) f.push('small panel button ' + (b.textContent || b.title).slice(0, 14) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
  return f;
};
const tappable = (p, sel) => p.evaluate(sel => { const b = [...document.querySelectorAll(sel)].find(e => e.offsetParent || e.getClientRects().length); if (!b) return 'none'; const r = b.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) return 'offscreen'; const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === b || b.contains(e); }, sel);
(async () => {
  const br = await H.chromium.launch();
  for (const [w, h] of SIZES) {
    const tag = w + 'x' + h, p = await H.page(br, { ctx: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
    await p.waitForFunction(() => window.__drive && window.__drive.SJ && window.__truck, null, { timeout: 120000 });
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.boot(p);
    await H.wipe(p); await p.evaluate(() => window.__drive.setTod(0.5)); await H.own(p); await H.drive(p, ...H.SPOT);
    await p.evaluate(() => { const X = window.__truck; X.ftProp(4); X.ftMenu(3, true); const m = X.tmLoad(true); m.st = [60, 60, 0, 60]; X.tmSave(m); window.__haul.haulAdd({ k: 'fish', t: 'bass', n: 'Sea Bass', r: 1, val: 600 }); });
    await p.waitForTimeout(300); await H.tick(p, 3);
    const run = async (n, shot) => { await p.waitForTimeout(350); await H.tick(p, 1); const f = await p.evaluate(measure); ok(f.length === 0, tag + ' ' + n + ': on screen, clear of the HUD and controls', f); if (shot) await H.shot(p, 'phone-' + tag + '-' + n + '.png'); };
    ok(await p.evaluate(() => !document.getElementById('ftP').hidden && !/\(F\)/.test(document.getElementById('ftP').textContent)), tag + ': the prompt shows (no key hint on touch)');
    await run('prompt', true);
    ok(await tappable(p, '#ftP') === true, tag + ': the prompt is tappable');
    await p.evaluate(() => document.getElementById('ftP').click()); await H.tick(p, 20, 1 / 10); ok((await H.st(p)).on, tag + ': tapping the prompt opens the window');
    await H.tick(p, 150, 1 / 10); await run('serving', true);
    await p.evaluate(() => document.getElementById('ftP').click()); await H.tick(p, 2); ok((await H.st(p)).pan, tag + ': tapping it again opens the panel');
    await run('panel', true);
    ok(await tappable(p, '#ftRow button:last-child') === true, tag + ': Close in the sticky row is tappable at the top of the panel');
    await p.evaluate(() => { const e = document.getElementById('ftPan'); e.scrollTop = e.scrollHeight; }); await H.tick(p, 1); await run('panel-bottom', true);
    ok(await tappable(p, '#ftRow button:last-child') === true, tag + ': and at the bottom of the scroll');
    const ps = await p.evaluate(() => { const e = document.getElementById('ftPan'); return { sh: e.scrollHeight, ch: e.clientHeight, w: e.getBoundingClientRect().width }; });
    ok(ps.w <= w - 16, tag + ': the panel fits the width (' + Math.round(ps.w) + ' px' + (ps.sh > ps.ch ? ', scrolls ' + ps.sh + '/' + ps.ch : '') + ')', ps);
    // tap Close window in the sticky row, then Close
    await p.evaluate(() => [...document.querySelectorAll('#ftRow button')].find(b => /Close window/.test(b.textContent)).click()); await H.tick(p, 2); ok(!(await H.st(p)).on, tag + ': Close window from the sticky row');
    await p.evaluate(() => document.querySelector('#ftRow button:last-child').click()); await H.tick(p, 2); ok(!(await H.st(p)).pan, tag + ': Close closes the panel');
    // the touch menu: Truck is in it and opens the panel
    await p.evaluate(() => document.getElementById('bMenu').click()); await H.tick(p, 2); await p.waitForTimeout(250);
    const tb = await p.evaluate(() => { const b = document.getElementById('bTruck'); b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { ok: e === b, r: [r.left, r.top, r.right, r.bottom].map(Math.round), h: Math.round(r.height) }; });
    ok(tb.ok && tb.r[2] <= w + 1 && tb.r[3] <= h + 1, tag + ': the touch menu shows a tappable Truck button', tb); await H.shot(p, 'phone-' + tag + '-menu.png');
    await p.evaluate(() => document.getElementById('bTruck').click()); await H.tick(p, 2); await p.waitForTimeout(250); ok((await H.st(p)).pan, tag + ': Truck opens the panel'); await H.tick(p, 2); await run('panel-from-menu', false);
    await p.evaluate(() => window.__truck.ftPanel(false)); await H.tick(p, 2);
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close();
  }
  await br.close(); H.done(); })();
