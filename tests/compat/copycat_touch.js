// GitHub regression: the Morph tap's own click used to land on a menu card (instant morph or close) at 851x393.
// touch: tap the Morph button, the menu opens inside the screen, thumbnails render, tap the Police card -> car is cop; per gfx level
const { ck, newCtx, main, sleep, devices, URL0 } = require('./common');
main(async b => {
  for (const [gfx, w, h] of [['light', 568, 320], ['classic', 851, 393], ['none', 393, 851]]) {
    const ctx = await newCtx(b, { ...devices['Pixel 5'], viewport: { width: w, height: h } });
    await ctx.addInitScript(g => { try { if (g !== 'none') localStorage.setItem('dd-gfx', g); localStorage.setItem('dd-car', 'copycat'); localStorage.setItem('dd-unlock', JSON.stringify({ copycat: 1 })); } catch (e) {} }, gfx);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(URL0, { timeout: 180000 }); await p.waitForSelector('#go', { timeout: 150000 });
    const cdp = await ctx.newCDPSession(p); const tap = async bb => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bb.x + bb.width / 2, y: bb.y + bb.height / 2, id: 0 }] }); await sleep(40); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
    await tap(await p.locator('#go').boundingBox()); await sleep(3500);
    const tag = `${gfx} ${w}x${h}`;
    const mb = await p.waitForSelector('#tMorph:not([hidden])', { timeout: 60000 }).then(() => p.locator('#tMorph').boundingBox()).catch(() => null);
    ck(tag + ' Morph button shown in the Copycat', !!mb, mb);
    if (mb) { await tap(mb); await sleep(1500); }
    const m = await p.evaluate(() => { const r = document.querySelector('#morph .mmIn').getBoundingClientRect(); return { on: __drive.MM.on, box: [r.left, r.top, r.right, r.bottom].map(Math.round), vw: innerWidth, vh: innerHeight, gfx: __drive.GFXQ ? __drive.GFXQ() : null }; });
    ck(tag + ' menu opens inside the screen', m.on && m.box[0] >= 0 && m.box[1] >= 0 && m.box[2] <= m.vw && m.box[3] <= m.vh, m);
    await sleep(6000);
    const th = await p.evaluate(() => __drive.MM.items.filter(it => it.im && it.im.getAttribute('src')).length);
    ck(tag + ' thumbnails render', th > 0, th);
    const card = p.locator('#morph .mmC', { hasText: 'Police' }).first(); await card.scrollIntoViewIfNeeded().catch(() => {}); await tap(await card.boundingBox()); await sleep(2500);
    const s = await p.evaluate(() => ({ car: __drive.car(), on: __drive.MM.on, saved: localStorage.getItem('dd-car') }));
    ck(tag + ' tap Police: you are the cruiser, menu closed, dd-car copycat', s.car === 'cop' && !s.on && s.saved === 'copycat', s);
    ck(tag + ' no page errors', errs.length === 0, errs); await ctx.close();
  }
});
