// ghost.js: real touch on the Morph button (CDP touch events) at 844x390 and 390x844.
const H = require('./h.js'), ok = H.ok;
(async () => {
  const br = await H.chromium.launch();
  for (const vp of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const p = await H.page(br, { ctx: { viewport: vp, hasTouch: true, isMobile: true } });
    await H.start(p); await p.evaluate(() => window.__drive.setTouchMode && window.__drive.setTouchMode(true)); await H.copycat(p); await H.tick(p, 5);
    const cdp = await p.context().newCDPSession(p);
    const T = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const ctr = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return r.width ? [r.x + r.width / 2, r.y + r.height / 2] : null; }, sel);
    const st = () => p.evaluate(() => ({ on: !!window.__drive.MM.on, as: window.__drive.MORPH.as || null, car: window.__drive.car && window.__drive.car() }));
    let m = await ctr('#tMorph'); ok(!!m, `${vp.width}: Morph button visible ${m}`);
    // 1. quick tap
    await T('touchStart', m[0], m[1]); await p.waitForTimeout(60); await T('touchEnd'); await p.waitForTimeout(150); await H.tick(p, 3);
    let s = await st(); ok(s.on && !s.as, `${vp.width}: quick tap opens the menu without morphing ${JSON.stringify(s)}`);
    // close by tapping Close
    { const x = await ctr('#mmX'); await T('touchStart', x[0], x[1]); await p.waitForTimeout(60); await T('touchEnd'); await H.tick(p, 3); }
    await p.waitForTimeout(400); await H.tick(p, 2); s = await st(); ok(!s.on, `${vp.width}: menu closed ${JSON.stringify(s)}`);
    // 2. long press, released where a card will be
    m = await ctr('#tMorph'); ok(!!m, vp.width + ': Morph button back after closing the menu'); await T('touchStart', m[0], m[1]); await p.waitForTimeout(150); await H.tick(p, 2);
    const card = await p.evaluate(() => { const c = [...document.querySelectorAll('#morph .mmCard, #morph [data-i], #morph button')].find(e => e.getBoundingClientRect().width > 40 && /Police|Sedan/i.test(e.textContent)); if (!c) return null; const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await p.waitForTimeout(650); if (card) await T('touchMove', card[0], card[1]); await p.waitForTimeout(50); await T('touchEnd'); await p.waitForTimeout(150); await H.tick(p, 5);
    s = await st(); ok(!s.as, `${vp.width}: long press released over a card does not morph (card ${card}) ${JSON.stringify(s)}`);
    // 3. deliberate tap on a card morphs
    if (!s.on) { m = await ctr('#tMorph'); await T('touchStart', m[0], m[1]); await p.waitForTimeout(60); await T('touchEnd'); await p.waitForTimeout(700); await H.tick(p, 3); }
    const c2 = await p.evaluate(() => { const c = [...document.querySelectorAll('#morph button, #morph [data-i]')].find(e => e.getBoundingClientRect().width > 40 && /Police/i.test(e.textContent)); if (!c) return null; const r = c.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    ok(!!c2, `${vp.width}: Police card visible`); if (c2) { await T('touchStart', c2[0], c2[1]); await p.waitForTimeout(60); await T('touchEnd'); await p.waitForTimeout(150); await H.tick(p, 10); }
    s = await st(); ok(s.as === 'cop' || /cop/.test(String(s.as)), `${vp.width}: tapping Police morphs ${JSON.stringify(s)}`);
    ok(p.errs.length === 0, `${vp.width}: no page errors ${JSON.stringify(p.errs.slice(0, 2))}`);
    await p.context().close();
  }
  await br.close(); H.done();
})();
