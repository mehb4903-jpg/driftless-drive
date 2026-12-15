// phone: at 844x390 and 390x844 (touch) the job prompt and the job HUD fit and cover no other control (stick, pedals, buttons, minimap);
// tapping the prompt picks up the fare and delivers; the Jobs panel opens from the Menu by taps and fits; the prompt hides while it is open.
const H = require('./jh.js'), ok = H.ok;
const OVER = sel => { const me = [...document.querySelectorAll(sel)].filter(e => !e.hidden && e.getClientRects().length > 0); const out = [];
  const others = [...document.querySelectorAll('button,[data-touch-ctl],#stick,#vit,#mini,.tb,#wanted,#cash')].filter(e => !me.includes(e) && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && !e.closest('#jbPan') && !e.closest('#start'));
  for (const m of me) { const a = m.getBoundingClientRect(); if (a.right > innerWidth + 0.5 || a.bottom > innerHeight + 0.5 || a.left < -0.5 || a.top < -0.5) out.push(m.id + ' off-screen');
    for (const o of others) { if (o.contains(m) || m.contains(o)) continue; const b = o.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue; if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) out.push(m.id + ' covers ' + (o.id || o.className || o.tagName)); } }
  return { n: me.length, r: me.map(m => { const a = m.getBoundingClientRect(); return [m.id, Math.round(a.left), Math.round(a.top), Math.round(a.width), Math.round(a.height)]; }), out }; };
(async () => { const br = await H.chromium.launch();
  for (const [W, Hh] of [[844, 390], [390, 844]]) { const tag = W + 'x' + Hh;
    const p = await H.page(br, { ctx: { viewport: { width: W, height: Hh }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }); await H.start(p);
    await p.evaluate(() => window.__drive.setTouchMode(true)); ok(await p.evaluate(() => window.__drive.isTouch()), tag + ': touch mode');
    await H.ground(p); const c = await H.fareHere(p, 'std'); await H.at(p, c.rx, c.rz); await H.tick(p, 2);
    let o = await p.evaluate(OVER, '#jbP'); ok(o.n === 1 && !o.out.length && o.r[0][4] >= 44, tag + ': the fare prompt fits, 44 px tall, covers nothing', o);
    ok(await p.evaluate(() => !/\(F\)/.test(document.getElementById('jbP').textContent)), tag + ': no key hint on touch');
    await H.shot(p, 'phone-' + tag + '-prompt.png');
    await p.tap('#jbP'); await H.tick(p, 3); const r = await H.run(p); ok(!!r, tag + ': a tap on the prompt picks up the fare');
    o = await p.evaluate(OVER, '#jbHud'); ok(o.n === 1 && !o.out.length, tag + ': the job HUD line fits and covers nothing', o);
    await H.shot(p, 'phone-' + tag + '-ride.png');
    await H.at(p, r.to[0], r.to[1]); o = await p.evaluate(OVER, '#jbP,#jbHud'); ok(o.n === 2 && !o.out.length, tag + ': drop-off prompt and HUD together cover nothing', o);
    const c0 = await H.cash(p); await p.tap('#jbP'); ok(await H.cash(p) > c0, tag + ': a tap delivers and pays');
    // the Jobs panel from the Menu, by taps
    const c2 = await H.fareHere(p, 'std', 7, 3, 2); await H.at(p, c2.rx, c2.rz);
    await p.tap('#bMenu'); await p.waitForTimeout(100); await p.tap('#bJobs'); await p.waitForTimeout(400);
    const pan = await p.evaluate(() => { const e = document.getElementById('jbPan'), a = e.getBoundingClientRect(), x = document.getElementById('jbX').getBoundingClientRect(); return { on: !e.hidden, r: [Math.round(a.left), Math.round(a.top), Math.round(a.right), Math.round(a.bottom)], x: [Math.round(x.bottom), Math.round(x.height)], sh: e.scrollHeight - e.clientHeight, vw: innerWidth, vh: innerHeight, menu: document.getElementById('tools').classList.contains('open'), ui: document.documentElement.classList.contains('uiPanel') }; });
    ok(pan.on && !pan.menu && pan.r[0] >= 0 && pan.r[1] >= 0 && pan.r[2] <= pan.vw && pan.r[3] <= pan.vh && pan.x[0] <= pan.vh && pan.x[1] >= 44, tag + ': the Jobs panel opens from the Menu and fits with its Close button', pan);
    await H.tick(p, 2); await p.waitForTimeout(250); ok(await p.evaluate(() => { const b = document.getElementById('jbP'); return b.hidden || getComputedStyle(b).display === 'none'; }), tag + ': the prompt steps aside while the panel is open');
    await H.shot(p, 'phone-' + tag + '-panel.png');
    await p.tap('#jbX'); ok(await p.evaluate(() => document.getElementById('jbPan').hidden), tag + ': Close shuts it');
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); H.done(); })();
