// phone layouts (touch mode): at 844x390, 568x320 and 390x844 the prompt shows and a tap on it opens the panel; the panel fits the screen,
// its sticky button row (Close) stays on screen at the top and the bottom of the scroll and closes it by tap; a tap on a panel button works;
// the Business panel still opens and fits with our rows in it. Screenshots: shots/phone-<w>x<h>-*.png
const H = require('./mh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch();
  for (const [w, h] of [[844, 390], [568, 320], [390, 844]]) { const tag = w + 'x' + h;
    const p = await H.open(br, 'A', { vp: { width: w, height: h }, ctx: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.setCash(p, 300000); await H.foot(p);
    const q = await p.evaluate(() => window.__mall2.mlBPos(window.__mall2.MLB[0])); await H.at(p, q.x + Math.sin(q.yaw) * 4, q.z + Math.cos(q.yaw) * 4, q.yaw); await H.tick(p, 6);
    const pr = await p.evaluate(() => { const b = document.getElementById('mlP'), r = b.getBoundingClientRect(); return { vis: !b.hidden, t: b.textContent, r: [r.x, r.y, r.width, r.height], fit: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight }; });
    ok(pr.vis && pr.fit && pr.r[3] >= 40 && !/\(F\)|D-pad/.test(pr.t), tag + ': the billboard prompt shows on screen, finger-sized, no key hint (' + pr.t + ')', pr); await H.shot(p, 'phone-' + tag + '-prompt.png');
    await p.touchscreen.tap(pr.r[0] + pr.r[2] / 2, pr.r[1] + pr.r[3] / 2); await H.tick(p, 3);
    ok(await p.evaluate(() => window.__mall2.ML.pan), tag + ': a tap on the prompt opens the panel');
    const g = await p.evaluate(() => { const e = document.getElementById('mlPan'), r = e.getBoundingClientRect(), rows = e.querySelectorAll('.fiRow'), row = rows[rows.length - 1], rr = row.getBoundingClientRect();
      return { r: [r.left, r.top, r.right, r.bottom], fit: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, sh: e.scrollHeight, ch: e.clientHeight, row: [rr.top, rr.bottom], rowIn: rr.top >= r.top && rr.bottom <= r.bottom + 0.5, pos: getComputedStyle(row).position, btn: row.querySelector('button') && row.querySelector('button').textContent, minH: Math.min(...[...e.querySelectorAll('button')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect().height)), hs: e.scrollWidth > e.clientWidth + 1 }; });
    ok(g.fit && !g.hs, tag + ': the panel fits the screen, no sideways scroll', g);
    ok(g.rowIn && g.pos === 'sticky', tag + ': the sticky button row is on screen at the top of the scroll (' + g.btn + ')', g);
    ok(g.minH >= 30, tag + ': buttons at least 30 px tall (' + g.minH + ')', g.minH);
    await H.shot(p, 'phone-' + tag + '-panel.png');
    const g2 = await p.evaluate(() => { const e = document.getElementById('mlPan'); e.scrollTop = 1e6; const r = e.getBoundingClientRect(), rows = e.querySelectorAll('.fiRow'), rr = rows[rows.length - 1].getBoundingClientRect(); return { st: e.scrollTop, rowIn: rr.top >= r.top && rr.bottom <= r.bottom + 0.5 && rr.bottom <= innerHeight + 0.5 }; });
    ok(g2.rowIn, tag + ': and at the bottom of the scroll', g2); await H.shot(p, 'phone-' + tag + '-panel-bottom.png');
    // a tap on this board's Rent button rents it
    await p.evaluate(() => { const b = document.querySelector('#mlPan [data-ml="rent:bb_n1"]'); b.scrollIntoView({ block: 'center' }); }); await H.tick(p, 1);
    const br2 = await p.evaluate(() => { const r = document.querySelector('#mlPan [data-ml="rent:bb_n1"]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.touchscreen.tap(br2[0], br2[1]); await H.tick(p, 3);
    ok(await p.evaluate(() => !!window.__biz.bzState().o.bb_n1), tag + ': a tap on Rent rents the board');
    const cb = await p.evaluate(() => { const rows = document.querySelectorAll('#mlPan .fiRow'), b = [...rows[rows.length - 1].querySelectorAll('button')].pop(), r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, b.textContent]; });
    await p.touchscreen.tap(cb[0], cb[1]); await H.tick(p, 3); ok(!(await p.evaluate(() => window.__mall2.ML.pan)), tag + ': a tap on ' + cb[2] + ' closes the panel');
    // the Business panel with our rows still fits
    await p.evaluate(() => window.__biz.bzPanel(true)); await H.tick(p, 3);
    const bz = await p.evaluate(() => { const e = document.getElementById('bzPan'), r = e.getBoundingClientRect(); return { fit: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 0.5 && r.bottom <= innerHeight + 0.5, txt: /Billboard/.test(e.textContent) }; });
    ok(bz.fit && bz.txt, tag + ': the Business panel lists the billboard and fits', bz); await H.shot(p, 'phone-' + tag + '-biz.png'); await p.evaluate(() => window.__biz.bzPanel(false)); await H.tick(p, 2);
    // the mall till prompt
    await p.evaluate(() => window.__mall2.mlUnitBuy('mall_u1', 'tech')); await H.atTill(p, 0); await H.tick(p, 4);
    const tp = await p.evaluate(() => { const b = document.getElementById('bzP'), r = b.getBoundingClientRect(); return { vis: !b.hidden, t: b.textContent, fit: r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
    ok(tp.vis && tp.fit, tag + ': the till prompt (Collect) shows on screen (' + tp.t + ')', tp); await H.shot(p, 'phone-' + tag + '-till.png');
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
