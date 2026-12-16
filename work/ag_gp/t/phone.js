// phone layouts (touch mode) at 844x390, 568x320 and 390x844: the Grand Prix menu button opens the panel by tap; it fits, no sideways scroll; Close stays
// on screen (sticky) at the top and the bottom of the scroll; buttons >= 30 px; a CDP finger drag scrolls the panel; a tap on the stake cycles it; a tap on
// Close closes. During a run the touch gas and brake stay visible and tappable, the HUD fits the screen and does not cover them. Shots: shots/phone-*.png.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch();
  for (const [w, h] of [[844, 390], [568, 320], [390, 844]]) { const tag = w + 'x' + h;
    const p = await H.open(br, 'A', { vp: { width: w, height: h }, ctx: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } }); await H.clearGp(p);
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.setCash(p, 300000); await H.setT(p, H.K0 * H.SLOT - 30 * 60000); await H.tick(p, 3);
    const tapXY = async (x, y) => { await p.touchscreen.tap(x, y); await H.tick(p, 3); };
    const tap = async sel => { const r = await p.evaluate(sel => { const b = document.querySelector(sel); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel); await tapXY(r[0], r[1]); };
    await tap('#bMenu'); await tap('#bGp'); ok(await p.evaluate(() => window.__gp.GXS.pan), tag + ': a tap on the Grand Prix menu button opens the panel');
    const g = await p.evaluate(() => { const e = document.getElementById('gxPan'), r = e.getBoundingClientRect(), row = document.getElementById('gxRow'), rr = row.getBoundingClientRect();
      return { fit: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, hs: e.scrollWidth > e.clientWidth + 1, sh: e.scrollHeight, ch: e.clientHeight, rowIn: rr.top >= r.top && rr.bottom <= r.bottom + 0.5, pos: getComputedStyle(row).position,
        minH: Math.min(...[...e.querySelectorAll('button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect().height)) }; });
    ok(g.fit && !g.hs, tag + ': the panel fits, no sideways scroll', g); ok(g.rowIn && g.pos === 'sticky', tag + ': Close on screen (sticky)', g); ok(g.minH >= 30, tag + ': buttons >= 30 px (' + g.minH + ')');
    await H.shot(p, 'phone-' + tag + '-panel.png');
    const cdp = await p.context().newCDPSession(p); const st0 = await p.evaluate(() => document.getElementById('gxPan').scrollTop);
    const pt = await p.evaluate(() => { const r = document.querySelector('#gxPan .gxT').getBoundingClientRect(); return [Math.round(r.x + 30), Math.round(Math.min(innerHeight - 80, Math.max(60, r.y + 20)))]; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pt[0], y: pt[1] }] });
    for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: pt[0], y: pt[1] - i * 12 }] }); await p.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(120); const st1 = await p.evaluate(() => document.getElementById('gxPan').scrollTop);
    ok(g.sh <= g.ch + 1 || st1 > st0 + 20, tag + ': a finger drag scrolls the panel (' + st0 + ' -> ' + st1 + ', overflow ' + (g.sh - g.ch) + ')', [st0, st1, g.sh, g.ch]);
    const g2 = await p.evaluate(() => { const e = document.getElementById('gxPan'); e.scrollTop = 1e6; const r = e.getBoundingClientRect(), rr = document.getElementById('gxRow').getBoundingClientRect(); return rr.top >= r.top && rr.bottom <= r.bottom + 0.5 && rr.bottom <= innerHeight + 0.5; });
    ok(g2, tag + ': Close on screen at the bottom of the scroll'); await H.shot(p, 'phone-' + tag + '-bottom.png');
    const q0 = await p.evaluate(() => window.__gp.GXS.bq); await tap('#gxPan [data-gx="stake"]'); ok((await p.evaluate(() => window.__gp.GXS.bq)) === (q0 + 1) % 4, tag + ': a tap on the stake cycles it');
    await tap('#gxPx'); ok(!(await p.evaluate(() => window.__gp.GXS.pan)), tag + ': a tap on Close closes');
    // a run on touch
    await H.setT(p, H.openAt(H.K0)); await H.tick(p, 2); const r = await H.enter(p); await H.tick(p, 14, 0.25);
    const t = await p.evaluate(() => { const sy = [scrollX, scrollY, document.scrollingElement.scrollTop]; window.scrollTo(0, 0); const vis = id => { const e = document.getElementById(id); if (!e || e.hidden || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden') return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }; return { sy, g: vis('tG'), b: vis('tB'), hud: vis('gxHud'), W: innerWidth, H: innerHeight }; });
    const over = (a, b) => a && b && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    ok(r.ok && t.g && t.b && t.hud && t.hud[2] <= t.W + 0.5 && t.hud[0] >= 0 && !over(t.hud, t.g) && !over(t.hud, t.b), tag + ': racing on touch: gas and brake visible, the HUD fits and covers neither', t);
    const gb = t.g; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: (gb[0] + gb[2]) / 2, y: Math.min((gb[1] + gb[3]) / 2, t.H - 3) }] });   /* at 568x320 the base puts the gas pedal partly below the screen (v129 too) */ await H.tick(p, 3); const thr = await p.evaluate(() => window.__drive.inp.thr);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); ok(thr > 0, tag + ': the touch gas drives during the run (thr ' + thr + ')');
    await H.shot(p, 'phone-' + tag + '-run.png');
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
