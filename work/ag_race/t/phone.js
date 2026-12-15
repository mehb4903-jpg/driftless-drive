// phone: at 844x390, 568x320 and 390x844 (touch) the race prompt is 44 px tall, has no key hint and covers no other control; a tap opens the race panel,
// which fits with a 44 px Close; Start is tapped; the race HUD (arrow, position line, countdown) fits and covers nothing; the results screen fits and its Close works.
const H = require('./rh.js'), ok = H.ok;
const OVER = sel => { const me = [...document.querySelectorAll(sel)].filter(e => !e.hidden && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none'); const out = [];
  const others = [...document.querySelectorAll('button,[data-touch-ctl],#stick,#vit,#mini,.tb,#wanted,#cash,#jbHud')].filter(e => !me.includes(e) && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && !e.closest('#rcPan') && !e.closest('#rcRes') && !e.closest('#start'));
  for (const m of me) { const a = m.getBoundingClientRect(); if (a.right > innerWidth + 0.5 || a.bottom > innerHeight + 0.5 || a.left < -0.5 || a.top < -0.5) out.push(m.id + ' off-screen');
    for (const o of others) { if (o.contains(m) || m.contains(o)) continue; const b = o.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue; if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) out.push(m.id + ' covers ' + (o.id || o.className || o.tagName)); } }
  return { n: me.length, r: me.map(m => { const a = m.getBoundingClientRect(); return [m.id, Math.round(a.left), Math.round(a.top), Math.round(a.width), Math.round(a.height)]; }), out }; };
const FIT = ([sel, xs]) => { const e = document.querySelector(sel), a = e.getBoundingClientRect(), x = document.querySelector(xs).getBoundingClientRect();
  return { on: !e.hidden && a.width > 0, r: [Math.round(a.left), Math.round(a.top), Math.round(a.right), Math.round(a.bottom)], x: [Math.round(x.left), Math.round(x.top), Math.round(x.right), Math.round(x.bottom), Math.round(x.height)], vw: innerWidth, vh: innerHeight,
    fit: a.left >= -0.5 && a.top >= -0.5 && a.right <= innerWidth + 0.5 && a.bottom <= innerHeight + 0.5 && x.top >= -0.5 && x.bottom <= innerHeight + 0.5 && x.right <= innerWidth + 0.5 && x.height >= 44, ui: document.documentElement.classList.contains('uiPanel') }; };
(async () => { const br = await H.chromium.launch();
  for (const [W, Hh] of [[844, 390], [568, 320], [390, 844]]) { const tag = W + 'x' + Hh;
    const p = await H.page(br, { room: 'ph' + W, ctx: { viewport: { width: W, height: Hh }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } }); await H.start(p); await H.prep(p, 100000);
    await p.evaluate(() => window.__drive.setTouchMode(true)); ok(await p.evaluate(() => window.__drive.isTouch()), tag + ': touch mode');
    await H.toStart(p, 0); await H.tick(p, 2);
    let o = await p.evaluate(OVER, '#rcP'); ok(o.n === 1 && !o.out.length && o.r[0][4] >= 44, tag + ': the race prompt fits, 44 px tall, covers nothing', o);
    ok(await p.evaluate(() => !/\(F\)|D-pad/.test(document.getElementById('rcP').textContent)), tag + ': no key hint on touch');
    await H.shot(p, 'phone-' + tag + '-prompt.png');
    await p.tap('#rcP'); await H.tick(p, 1); await p.waitForTimeout(300);
    let f = await p.evaluate(FIT, ['#rcPan', '#rcX']); ok(f.on && f.fit && f.ui, tag + ': a tap opens the race panel; it fits with a 44 px Close; touch controls step aside', f);
    ok(await p.evaluate(() => { const b = document.getElementById('rcP'); return b.hidden || getComputedStyle(b).display === 'none'; }), tag + ': the prompt hides while the panel is open');
    const tall = await p.evaluate(() => [...document.querySelectorAll('#rcPan button')].filter(b => b.getClientRects().length).map(b => Math.round(b.getBoundingClientRect().height))); ok(tall.every(h => h >= 40), tag + ': panel buttons are finger-sized (≥ 40 px)', tall);
    const vis = await p.evaluate(() => { const b = [...document.querySelectorAll('#rcPan button')].find(b => /^Start race/.test(b.textContent)), a = b.getBoundingClientRect(), x = document.getElementById('rcX').closest('.rcRow').getBoundingClientRect(); return [Math.round(a.top), Math.round(a.bottom), Math.round(x.top)]; });
    ok(vis[1] <= vis[2] + 1, tag + ': on open, Start race is fully visible above the Close row', vis);
    await H.shot(p, 'phone-' + tag + '-panel.png');
    const st = await p.evaluate(() => { const b = [...document.querySelectorAll('#rcPan button')].find(b => /^Start race/.test(b.textContent)); if (!b) return null; b.scrollIntoView({ block: 'nearest' }); const a = b.getBoundingClientRect(); return [a.left + a.width / 2, a.top + a.height / 2, a.bottom <= innerHeight]; });
    ok(st && st[2], tag + ': Start race is reachable (scrolled into view)', st);
    const c0 = (await H.st(p)).cash; await p.touchscreen.tap(st[0], st[1]); await H.tick(p, 1);
    ok((await H.st(p)).cash === c0 - 2000, tag + ': a tap on Start race takes the $2,000 fee');
    await p.tap('#rcX'); await H.tick(p, 1); await p.waitForTimeout(300); const cl = await p.evaluate(() => [document.getElementById('rcPan').hidden, document.documentElement.className, window.__race.RC.pan]); ok(cl[0] && !/uiPanel/.test(cl[1]), tag + ': Close shuts it and the touch controls return', cl);
    await H.tick(p, 175, 0.1); o = await p.evaluate(OVER, '#rcHud,#rcCd'); ok(o.n >= 1 && !o.out.length, tag + ': the race HUD and countdown fit and cover nothing', o);
    await H.shot(p, 'phone-' + tag + '-grid.png');
    for (let i = 0; i < 60; i++) { await H.tick(p, 5, 0.1); if (await p.evaluate(() => window.__race.RC.me && window.__race.RC.me.go)) break; }
    await p.evaluate(() => { window.__race.RC.auto = 34; }); await H.tick(p, 40, 0.1);
    o = await p.evaluate(OVER, '#rcHud'); const ht = await p.evaluate(() => document.getElementById('rcHt').textContent); ok(o.n === 1 && !o.out.length && /^P\d\/4/.test(ht), tag + ': the position line fits mid-race and covers nothing', [o, ht]);
    await H.shot(p, 'phone-' + tag + '-race.png');
    for (let i = 0; i < 200; i++) { await H.tick(p, 5, 0.1); if (await p.evaluate(() => window.__race.RC.resOn)) break; }
    f = await p.evaluate(FIT, ['#rcRes', '#rcRx']); ok(f.on && f.fit, tag + ': the results screen fits with a 44 px Close', f);
    const rv = await p.evaluate(() => [Math.round(document.getElementById('rcRs').getBoundingClientRect().bottom), Math.round(document.getElementById('rcRx').closest('.rcRow').getBoundingClientRect().top)]);
    ok(rv[0] <= rv[1] + 1, tag + ': the results summary line is not under the Close row', rv);
    await H.shot(p, 'phone-' + tag + '-results.png');
    await p.tap('#rcRx'); await H.tick(p, 1); ok(await p.evaluate(() => !window.__race.RC.resOn && document.getElementById('rcRes').hidden), tag + ': a tap closes the results');
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
