// panel screenshots: the arcade game running, the pawn shop, the emote menu (desktop 1100x640)
const { World, place } = require('../tools/harness');
(async () => { const w = await new World().start(); const p = await w.add('a', { viewport: { width: 1100, height: 640 } }); await w.step(30);
  await w.ev('a', () => { const D = window.__drive; D.addCash(50000); D.MLS.emo = [1, 3, 5]; if (!D.foot()) D.toggleFoot(); D.mallGo(true); }); await w.step(20); await p.waitForTimeout(2500); await w.step(10);
  const go = async id => { const s = await w.ev('a', id => { const q = window.__drive.SHOPS.find(q => q.def.id === id); return [q.spot[0], q.spot[1], q.yaw]; }, id); await place(w, 'a', s[0], s[1], s[2]); await w.ev('a', () => { const D = window.__drive; D.closeShop(); D.openShop(D.shopNear()); }); };
  await go('arcade'); await w.ev('a', () => { const D = window.__drive; D.SHOP.page = 'items'; D.SHOP.cat = 0; D.drawShop(); D.msArcStart(); D.drawShop(); }); await w.step(7); await w.ev('a', () => window.__drive.draw()); await p.screenshot({ path: __dirname + '/../panel_arcade.png' });
  await go('pawn'); await w.ev('a', () => { const D = window.__drive; D.shopStock(D.SHOPDEF[3], 'SMGs').find(q => /\$/.test(q.right)).buy(); D.SHOP.page = 'items'; D.SHOP.cat = 0; D.drawShop(); }); await w.ev('a', () => window.__drive.draw()); await p.screenshot({ path: __dirname + '/../panel_pawn.png' });
  await w.ev('a', () => { const D = window.__drive; D.closeShop(); D.teleport(D.MALLP.halls[0], D.MALLI.z + 40, 0); }); await w.step(3); await w.ev('a', () => window.__drive.msEmoMenu()); await w.ev('a', () => window.__drive.draw()); await p.screenshot({ path: __dirname + '/../panel_emotes.png' });
  await w.ev('a', () => { const D = window.__drive; D.shopPick(); }); await w.step(12); await w.ev('a', () => window.__drive.draw()); await p.screenshot({ path: __dirname + '/../emote_wave.png' });
  console.log('errors', JSON.stringify(w.errors)); await w.end(); })();
