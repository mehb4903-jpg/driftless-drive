// Check 5: both blocks add a `.is-touch .tools.open .tmenu` scroll rule (biz: always, 100vh - 64px - safe area; truck: under max-height 520px,
// 100vh - 92px, so it wins there). At 568x320 and 844x390 (touch) the open menu must scroll with a real touch drag (CDP scroll gesture) and every
// entry must be reachable and tappable; Business and Truck (the last two) open their panels. Screenshots: shots/menu-<size>-top|bottom.png.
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
    const ids = await p.evaluate(() => [...document.querySelectorAll('.tools.open .tmenu button')].filter(b => b.getClientRects().length).map(b => b.id || b.textContent.trim()));
    const vis = id => p.evaluate(id => { const m = document.querySelector('.tools.open .tmenu'), b = [...m.querySelectorAll('button')].find(x => (x.id || x.textContent.trim()) === id); const r = b.getBoundingClientRect(), mr = m.getBoundingClientRect();
      if (r.top < mr.top - 1 || r.bottom > mr.bottom + 1 || r.bottom > innerHeight + 1) return false; const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === b || b.contains(e); }, id);
    const box = await p.evaluate(() => { const r = document.querySelector('.tools.open .tmenu').getBoundingClientRect(); return [r.x + r.width / 2, r.y + Math.min(r.height / 2, 80)]; });
    let unreached = [], gestures = 0;
    for (const id of ids) { let k = 0; while (!(await vis(id)) && k < 12) { await cdp.send('Input.synthesizeScrollGesture', { x: Math.round(box[0]), y: Math.round(box[1] + 40), yDistance: -60, gestureSourceType: 'touch', speed: 600 }); gestures++; k++; } if (!(await vis(id))) unreached.push(id); }
    const st = await p.evaluate(() => document.querySelector('.tools.open .tmenu').scrollTop);
    ok(unreached.length === 0, tag + ': all ' + ids.length + ' menu entries reached by touch drags (' + gestures + ' drags, scrollTop ' + st + ')', unreached);
    ok(m.sh <= m.ch + 1 || st > 0, tag + ': the menu scrolls when it overflows (' + m.sh + ' > ' + m.ch + ')', [m.sh, m.ch, st]);
    await H.shot(p, 'menu-' + tag + '-bottom.png');
    for (const [id, flag] of [['bBiz', () => window.__biz.BZ.pan], ['bTruck', () => window.__truck.FT.pan]]) {
      await open(); for (let k = 0; k < 12 && !(await vis(id)); k++) await cdp.send('Input.synthesizeScrollGesture', { x: Math.round(box[0]), y: Math.round(box[1] + 40), yDistance: -60, gestureSourceType: 'touch', speed: 600 });
      const r = await p.evaluate(id => { const b = document.getElementById(id).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; }, id); await p.touchscreen.tap(r[0], r[1]); await H.tick(p, 2); await p.waitForTimeout(200);
      const on = await p.evaluate(flag); ok(on, tag + ': tapping ' + id + ' opens its panel'); await H.shot(p, 'menu-' + tag + '-' + id + '.png');
      await p.evaluate(() => { if (window.__biz.BZ.pan) window.__biz.bzPanel(false); if (window.__truck.FT.pan) window.__truck.ftPanel(false); }); await H.tick(p, 2); }
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
