// phone layouts (touch mode) at 844x390, 568x320 and 390x844: the Market menu button opens the panel by tap; the panel fits, no sideways scroll;
// the sticky row (x1 / x10 / x100 / Close) is on screen at the top and the bottom of the scroll; buttons >= 30 px; a CDP finger drag scrolls the panel
// (passive touchmove fix); a tap on Buy buys, x100 by tap switches the amount; a tap on Close closes. Screenshots shots/phone-*.png.
const H = require('./sh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch();
  for (const [w, h] of [[844, 390], [568, 320], [390, 844]]) { const tag = w + 'x' + h;
    const p = await H.open(br, 'A', { vp: { width: w, height: h }, ctx: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } }); await H.clearSk(p);
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.setCash(p, 300000); await H.foot(p); await H.tick(p, 3);
    await H.trade(p, 'b', 0, 10); await H.trade(p, 'b', 4, 30);
    const tap = async sel => { const r = await p.evaluate(sel => { const b = document.querySelector(sel); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel); await p.touchscreen.tap(r[0], r[1]); await H.tick(p, 3); };
    await p.touchscreen.tap(await p.evaluate(() => { const r = document.getElementById('bMenu').getBoundingClientRect(); return r.x + r.width / 2; }), await p.evaluate(() => { const r = document.getElementById('bMenu').getBoundingClientRect(); return r.y + r.height / 2; })); await H.tick(p, 2);
    await H.shot(p, 'phone-' + tag + '-menu.png');
    await tap('#bStock'); ok(await p.evaluate(() => window.__stock.SK.pan), tag + ': a tap on the Market menu button opens the panel');
    const g = await p.evaluate(() => { const e = document.getElementById('skPan'), r = e.getBoundingClientRect(), row = document.getElementById('skQ'), rr = row.getBoundingClientRect();
      return { fit: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, hs: e.scrollWidth > e.clientWidth + 1, sh: e.scrollHeight, ch: e.clientHeight, rowIn: rr.top >= r.top && rr.bottom <= r.bottom + 0.5, pos: getComputedStyle(row).position,
        minH: Math.min(...[...e.querySelectorAll('button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect().height)), cv: !!e.querySelector('canvas.skCv'), sp: e.querySelectorAll('canvas.skSp').length }; });
    ok(g.fit && !g.hs, tag + ': the panel fits, no sideways scroll', g); ok(g.rowIn && g.pos === 'sticky', tag + ': sticky row on screen at the top of the scroll', g);
    ok(g.minH >= 30, tag + ': buttons >= 30 px (' + g.minH + ')'); ok(g.cv && g.sp === 6, tag + ': holdings chart + 6 sparklines');
    await H.shot(p, 'phone-' + tag + '-panel.png');
    // finger drag
    const cdp = await p.context().newCDPSession(p);
    const st0 = await p.evaluate(() => document.getElementById('skPan').scrollTop);
    const pt = await p.evaluate(() => { const r = document.querySelector('#skPan .fiL li:nth-child(3)').getBoundingClientRect(); return [Math.round(r.x + 20), Math.round(Math.min(innerHeight - 70, r.y + r.height / 2))]; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pt[0], y: pt[1] }] });
    for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: pt[0], y: pt[1] - i * 12 }] }); await p.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(120);
    const st1 = await p.evaluate(() => document.getElementById('skPan').scrollTop);
    ok(g.sh <= g.ch + 1 || st1 > st0 + 20, tag + ': a finger drag scrolls the panel (' + st0 + ' -> ' + st1 + ', overflow ' + (g.sh - g.ch) + ')', [st0, st1, g.sh, g.ch]);
    const g2 = await p.evaluate(() => { const e = document.getElementById('skPan'); e.scrollTop = 1e6; const r = e.getBoundingClientRect(), rr = document.getElementById('skQ').getBoundingClientRect(); return rr.top >= r.top && rr.bottom <= r.bottom + 0.5 && rr.bottom <= innerHeight + 0.5; });
    ok(g2, tag + ': sticky row on screen at the bottom of the scroll'); await H.shot(p, 'phone-' + tag + '-bottom.png');
    await tap('#skQ [data-sk="q:100"]'); ok((await p.evaluate(() => window.__stock.SK.q)) === 100, tag + ': a tap on x100 sets the amount');
    const h0 = (await H.rd(p)).h.HRT || 0; await tap('#skPan [data-sk="buy:HRT"]'); await p.waitForTimeout(100); await H.tick(p, 2);
    ok(((await H.rd(p)).h.HRT || 0) === h0 + 100, tag + ': a tap on Buy buys 100 HRT');
    await tap('#skPx'); ok(!(await p.evaluate(() => window.__stock.SK.pan)), tag + ': a tap on Close closes');
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
