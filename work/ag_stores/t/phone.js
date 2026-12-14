// phones (844x390, 390x844, touch): the store card fits (with a photo in it), rows are tall enough to tap, and the Emote / Horn buttons do not cover other controls
const { World, place } = require('../tools/harness');
const res = []; const ok = (name, cond, info) => { res.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); console.log(res[res.length - 1]); };
const OVER = () => { const me = [...document.querySelectorAll('.msT')].filter(e => !e.hidden && e.getClientRects().length > 0); const out = [];
  const others = [...document.querySelectorAll('button,[data-touch-ctl],#stick,#vit,#hud,#mini,.tb')].filter(e => !e.classList.contains('msT') && e.id !== 'hud' && !e.classList.contains('car') && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none');
  for (const m of me) { const a = m.getBoundingClientRect(); if (a.right > innerWidth || a.bottom > innerHeight || a.left < 0 || a.top < 0) out.push(m.id + ' off-screen'); for (const o of others) { if (o.contains(m) || m.contains(o)) continue; const b = o.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue; if (a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1) out.push(m.id + ' over ' + (o.id || o.className || o.tagName)); } }
  return { n: me.length, sizes: me.map(m => [m.id, Math.round(m.getBoundingClientRect().width), Math.round(m.getBoundingClientRect().height)]), out }; };
(async () => {
  const w = await new World().start();
  for (const [W, H] of [[844, 390], [390, 844]]) {
    const nm = 'p' + W; const p = await w.add(nm, { viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await w.step(10);
    await w.ev(nm, () => { const D = window.__drive; D.setTouchMode(true); D.MLS.emo = [1, 3]; D.addCash(1e6); if (!D.foot()) D.toggleFoot(); D.mallGo(true); }); for (let i = 0; i < 200 && !(await w.ev(nm, () => window.__drive.P.x < -12000)); i++) { await w.step(5); await p.waitForTimeout(50); } await w.step(10);
    const sh = await w.ev(nm, () => { const s = window.__drive.SHOPS.find(q => q.def.id === 'photo'); return [s.spot[0], s.spot[1], s.yaw]; }); await place(w, nm, sh[0], sh[1], sh[2]); await w.step(10);
    const ov = await p.evaluate(OVER); ok(W + 'x' + H + ': Emote button shows, 44 px, covers nothing', ov.n === 1 && ov.sizes[0][2] >= 40 && !ov.out.length, ov);
    await w.ev(nm, () => window.__drive.draw()); await p.screenshot({ path: __dirname + '/../phone_' + W + '_hud.png' });
    await w.ev(nm, () => { const D = window.__drive; D.openShop(D.shopNear()); D.SHOP.page = 'items'; D.SHOP.cat = 0; D.SHOP.i = 0; D.drawShop(); D.shopStock(D.SHOP.s.def, 'Photos')[0].buy(); D.SHOP.cat = 1; D.drawShop(); }); await w.step(3);
    await p.waitForTimeout(300);
    const fit = await p.evaluate(() => { const sm = document.querySelector('#shop .sm').getBoundingClientRect(), img = document.querySelector('#smD img') || (document.getElementById('msPic').hidden ? null : document.getElementById('msPic')), li = [...document.querySelectorAll('#smL li')].map(l => Math.round(l.getBoundingClientRect().height)), x = document.getElementById('smX').getBoundingClientRect();
      return { sm: [Math.round(sm.left), Math.round(sm.top), Math.round(sm.right), Math.round(sm.bottom)], vw: innerWidth, vh: innerHeight, img: img ? [Math.round(img.getBoundingClientRect().height), img.complete] : null, li, close: [Math.round(x.width), Math.round(x.height)], xb: Math.round(x.bottom), ib: img ? Math.round(img.getBoundingClientRect().bottom) : 0, btn: [...document.querySelectorAll('.msT')].filter(e => !e.hidden).length }; });
    ok(W + 'x' + H + ': photo card fits on screen with its picture and its close button', fit.xb <= fit.vh + 2 && fit.sm[0] >= 0 && fit.sm[1] >= 0 && fit.sm[2] <= fit.vw && fit.sm[3] <= fit.vh + 1 && fit.img && fit.img[0] > 60 && fit.ib <= fit.vh, fit);
    ok(W + 'x' + H + ': rows and close >= 40 px tall, Emote button hidden while the card is open', fit.li.every(h => h >= 40) && fit.close[1] >= 40 && fit.btn === 0, fit);
    await w.ev(nm, () => window.__drive.draw()); await p.screenshot({ path: __dirname + '/../phone_' + W + '_photo.png' });
    await w.ev(nm, () => { const D = window.__drive; D.closeShop(); D.mallGo(false); }); for (let i = 0; i < 200 && (await w.ev(nm, () => window.__drive.P.x < -12000)); i++) { await w.step(5); await p.waitForTimeout(50); } await w.ev(nm, () => window.__drive.setCar(1)); await w.step(15);
    const ov2 = await p.evaluate(OVER); ok(W + 'x' + H + ': Horn button in a car covers nothing', ov2.n === 1 && !ov2.out.length, ov2);
    await w.ev(nm, () => window.__drive.draw()); await p.screenshot({ path: __dirname + '/../phone_' + W + '_car.png' });
    await w.close(nm);
  }
  ok('no page errors', w.errors.length === 0, w.errors.slice(0, 3));
  await w.end(); console.log(res.filter(r => r.startsWith('PASS')).length + '/' + res.length + ' passed'); process.exit(res.every(r => r.startsWith('PASS')) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
