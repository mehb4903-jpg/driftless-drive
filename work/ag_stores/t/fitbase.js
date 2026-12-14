// the plain shop card's close button at 844x390 (compare the base and this build)
const { World, place } = require('../tools/harness');
(async () => { const w = await new World().start(); const p = await w.add('a', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }); await w.step(5);
  await w.ev('a', () => { const D = window.__drive; D.setTouchMode(true); if (!D.foot()) D.toggleFoot(); D.mallGo(true); }); for (let i = 0; i < 200 && !(await w.ev('a', () => window.__drive.P.x < -12000)); i++) { await w.step(5); await p.waitForTimeout(50); }
  for (const id of ['guns', 'tune']) { const s = await w.ev('a', id => { const q = window.__drive.SHOPS.find(q => q.def.id === id); return [q.spot[0], q.spot[1], q.yaw]; }, id); await place(w, 'a', s[0], s[1], s[2]);
    for (const page of ['cats', 'items']) { const r = await w.ev('a', page => { const D = window.__drive; D.closeShop(); D.openShop(D.shopNear()); if (page === 'items') { D.SHOP.page = 'items'; D.SHOP.cat = 0; D.drawShop(); } const x = document.getElementById('smX').getBoundingClientRect(), sm = document.querySelector('#shop .sm').getBoundingClientRect(); return [Math.round(x.bottom), Math.round(sm.bottom), document.querySelectorAll('#smL li').length]; }, page); console.log(id, page, JSON.stringify(r)); } }
  await w.end(); })();
