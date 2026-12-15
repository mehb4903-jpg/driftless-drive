// Check 5: both blocks add a `.is-touch .tools.open .tmenu` scroll rule (biz: always, 100vh - 64px - safe area; truck: under max-height 520px,
// 100vh - 92px, so it wins there). At 568x320 and 844x390 (touch) the open menu must scroll with a real touch drag (CDP scroll gesture) and every
// entry must be reachable and tappable (CDP Input.dispatchTouchEvent drags: synthesizeScrollGesture does not scroll anything in this headless build); Business and Truck (the last two) open their panels. Screenshots: shots/menu-<size>-top|bottom.png.
const H = require('./ih.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch();
  for (const [w, h] of [[568, 320], [844, 390]]) { const tag = w + 'x' + h;
    const p = await H.page(br, { ctx: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.start(p); await H.wipe(p); await H.setCash(p, 100000);
    const open = async () => { if (!(await p.evaluate(() => document.getElementById('tools').classList.contains('open')))) { const r = await p.evaluate(() => { const b = document.getElementById('bMenu').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }); await p.touchscreen.tap(r[0], r[1]); await p.waitForTimeout(250); } };
    await open();
    const m = await p.evaluate(() => { const e = document.querySelector('.tools.open .tmenu'), cs = e && getComputedStyle(e), r = e && e.getBoundingClientRect();
      const rules = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules]; } catch (x) { return []; } }).flatMap(r => r.media ? [...r.cssRules].map(c => [r.media.mediaText, c]) : [['', r]]).filter(([, c]) => c.selectorText === '.is-touch .tools.open .tmenu').map(([mq, c]) => [mq, c.style.maxHeight, window.matchMedia(mq || 'all').matches]);
      return e && { mh: cs.maxHeight, ov: cs.overflowY, sh: e.scrollHeight, ch: e.clientHeight, top: Math.round(r.top), bot: Math.round(r.bottom), vh: innerHeight, n: e.querySelectorAll('button').length, rules }; });
    console.log(tag, JSON.stringify(m));
    ok(m && m.ov === 'auto' && m.bot <= h + 1 && m.top >= -1, tag + ': the open menu fits the screen (' + m.top + '..' + m.bot + ' of ' + h + ', max-height ' + m.mh + ', overflow ' + m.ov + ')', m);
    await H.shot(p, 'menu-' + tag + '-top.png');
    const cdp = await p.context().newCDPSession(p);
    const drag = async (x, y) => { x = Math.round(x); y = Math.round(y); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 10 }] }); await p.waitForTimeout(16); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(60); };
    const ids = await p.evaluate(() => [...document.querySelectorAll('.tools.open .tmenu button')].filter(b => b.getClientRects().length).map(b => b.id || b.textContent.trim()));
    const vis = id => p.evaluate(id => { const m = document.querySelector('.tools.open .tmenu'), b = [...m.querySelectorAll('button')].find(x => (x.id || x.textContent.trim()) === id); const r = b.getBoundingClientRect(), mr = m.getBoundingClientRect();
      if (r.top < mr.top - 1 || r.bottom > mr.bottom + 1 || r.bottom > innerHeight + 1) return false; const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === b || b.contains(e); }, id);
    const box = await p.evaluate(() => { const r = document.querySelector('.tools.open .tmenu').getBoundingClientRect(); return [r.x + r.width / 2, r.y + Math.min(r.height / 2, 80)]; });
    let unreached = [], gestures = 0;
    for (const id of ids) { let k = 0; while (!(await vis(id)) && k < 12) { await drag(box[0], box[1] + 40); gestures++; k++; } if (!(await vis(id))) unreached.push(id); }
    const st = await p.evaluate(() => document.querySelector('.tools.open .tmenu').scrollTop);
    ok(unreached.length === 0, tag + ': all ' + ids.length + ' menu entries reached by touch drags (' + gestures + ' drags, scrollTop ' + st + ')', unreached);
    ok(m.sh <= m.ch + 1 || st > 0, tag + ': the menu scrolls when it overflows (' + m.sh + ' > ' + m.ch + ')', [m.sh, m.ch, st]);
    await p.screenshot({ path: H.path.join(__dirname, 'shots', H.SHOTPRE + 'menu-' + tag + '-bottom.png') }); console.log(tag, 'scrollTop at the bottom shot', await p.evaluate(() => document.querySelector('.tools.open .tmenu') && document.querySelector('.tools.open .tmenu').scrollTop));
    for (const [id, flag] of [['bBiz', () => window.__biz.BZ.pan], ['bTruck', () => window.__truck.FT.pan]]) {
      await open(); for (let k = 0; k < 12 && !(await vis(id)); k++) await drag(box[0], box[1] + 40);
      const r = await p.evaluate(id => { const b = document.getElementById(id).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, id); await p.touchscreen.tap(r[0], r[1]); await H.tick(p, 2); await p.waitForTimeout(200);
      const on = await p.evaluate(flag); ok(on, tag + ': tapping ' + id + ' opens its panel'); await H.shot(p, 'menu-' + tag + '-' + id + '.png');
      await p.evaluate(() => { if (window.__biz.BZ.pan) window.__biz.bzPanel(false); if (window.__truck.FT.pan) window.__truck.ftPanel(false); }); await H.tick(p, 2); }
    // the two panels scroll by touch too (a long business list: 5 extra test units)
    await p.evaluate(() => { const B = window.__biz; for (let i = 0; i < 5; i++) B.bizRegister({ id: 'dummy' + i, name: 'Test unit ' + i, kind: 'other', where: 'far', price: 5000, upkeepPerHr: 10, ratePerHr: () => 300, pos: { x: 3000 + i * 50, z: 3000 } }); window.__truck.ftBuy(); });
    for (const [id, on] of [['bzPan', () => window.__biz.bzPanel(true)], ['ftPan', () => window.__truck.ftPanel(true)]]) { await p.evaluate(on); await H.tick(p, 2); await p.waitForTimeout(150);
      const g = await p.evaluate(id => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return { sh: e.scrollHeight, ch: e.clientHeight, x: r.x + r.width / 2, y: r.y + Math.min(r.height - 40, 150) }; }, id);
      await drag(g.x, g.y); await drag(g.x, g.y); const t = await p.evaluate(id => document.getElementById(id).scrollTop, id);
      ok(g.sh > g.ch && t > 0, tag + ': the ' + id + ' panel (' + g.sh + ' > ' + g.ch + ' px) scrolls by touch (scrollTop ' + t + ')', g); await H.shot(p, 'menu-' + tag + '-' + id + '-scrolled.png');
      await p.evaluate(() => { window.__biz.bzPanel(false); window.__truck.ftPanel(false); }); await H.tick(p, 2); }
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
