// screenshots (vault, camera feed, crack UI on a phone with touch, shop, apartments) and the phone touch controls of the crack UI
const { World, place, crack } = require('./tools/harness');
const res = []; const ok = (name, cond, info) => { res.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); console.log(res[res.length - 1]); };
const D = __dirname + '/';
(async () => {
  const w = await new World().start();
  try {
    await w.add('vic', { viewport: { width: 1280, height: 720 } }); await w.add('rob', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await w.ev('vic', () => { const D = window.__drive; D.HOME.own.add('hC1'); D.addCash(100000 - D.MONEY.v); D.NET.name = 'Vicky'; D.VK.d = 63; });
    await w.ev('rob', () => { const D = window.__drive; D.NET.name = 'Robin'; D.ARM.v = 0; }); await w.step(10);
    const s = await w.ev('vic', () => { const s = window.__drive.vkMySpot(); return { x: s.x, y: s.y, z: s.z }; });
    await place(w, 'vic', s.x - 3, s.z + 6, 0.5); await place(w, 'rob', s.x, s.z + 1.2, 0); await w.step(10);
    await w.ev('vic', () => window.__drive.draw()); await w.page('vic').screenshot({ path: D + 'vault.png' });
    const k0 = await w.ev('rob', () => { const D = window.__drive; const a = D.VK.act; const r = { a: a && a.k, P: [D.P.x, D.P.y, D.P.z], rem: [...D.NET.rem.values()].map(r => r.vt && [r.vt.h, r.vt.i]) }; D.vkKey(); r.g = !!D.VK.game; return r; }); await w.step(20); const k1 = await w.ev('rob', () => !!window.__drive.VK.game); if (!k1) console.log('DEBUG', JSON.stringify(k0), await w.toasts('rob'));
    await w.ev('rob', () => window.__drive.draw()); await w.page('rob').screenshot({ path: D + 'crack_phone.png' });
    const before = await w.ev('rob', () => { const g = window.__drive.VK.game; return g && g.hits + g.miss; });
    await w.page('rob').tap('#vkHit'); const after = await w.ev('rob', () => { const g = window.__drive.VK.game; return g && g.hits + g.miss; });
    const bb = await w.page('rob').evaluate(() => ['vkHit', 'vkX', 'vkUI'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [id, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }));
    ok('phone: tapping Set pin presses', after === before + 1, [before, after]);
    ok('phone: crack panel on screen, buttons >= 44 px', bb.every(q => q[1] >= 0 && q[2] >= 0 && q[1] + q[3] <= 390 && q[2] + q[4] <= 844) && bb.slice(0, 2).every(q => q[4] >= 44), bb);
    await w.page('rob').tap('#vkX'); ok('phone: Stop closes it', await w.ev('rob', () => !window.__drive.VK.game && document.getElementById('vkUI').hidden));
    await w.page('rob').setViewportSize({ width: 844, height: 390 }); await w.step(3); await w.ev('rob', () => window.__drive.vkKey()); await w.step(5);
    const bl = await w.page('rob').evaluate(() => { const r = document.getElementById('vkUI').getBoundingClientRect(); return [r.top, r.bottom, r.left, r.right]; });
    ok('phone landscape: crack panel fits', bl[1] > 0 && bl[0] >= 0 && bl[1] <= 390 && bl[2] >= 0 && bl[3] <= 844, bl); await w.ev('rob', () => window.__drive.draw()); await w.page('rob').screenshot({ path: D + 'crack_phone_landscape.png' });
    await w.ev('rob', () => window.__drive.vkCancel()); await w.page('rob').setViewportSize({ width: 390, height: 844 }); await w.step(3); const kk = await w.ev('rob', () => { const D = window.__drive, a = D.VK.act; D.vkKey(); return [a && a.k, !!D.VK.game, D.P.x, D.P.z]; }); await crack(w, 'rob'); await w.step(1); const kt = await w.toasts('rob');
    const hud = await w.page('rob').evaluate(() => { const e = document.getElementById('vkHud'), r = e.getBoundingClientRect(); return { t: e.textContent, hid: e.hidden, r: [r.left, r.top, r.right, r.bottom] }; });
    ok('phone: robber status line on screen (or already paid)', kt.some(m => /from Vicky/.test(m)) || !hud.hid && /Opening|Waiting/.test(hud.t) && hud.r[0] >= 0 && hud.r[2] <= 390, [hud, kk, kt]);
    await w.ev('rob', () => window.__drive.draw()); await w.page('rob').screenshot({ path: D + 'opening_phone.png' });
    await w.step(60);
    await w.ev('vic', () => { const D = window.__drive; D.vkFeed(0); D.tick(1 / 30); D.draw(); }); await w.page('vic').screenshot({ path: D + 'camfeed.png' }); await w.ev('vic', () => window.__drive.vkFeed(-1));
    await w.ev('vic', () => { const D = window.__drive; D.vkPanel(true); D.draw(); }); await w.page('vic').screenshot({ path: D + 'own_safe.png' }); await w.ev('vic', () => window.__drive.vkPanel(false));
    const sh = await w.ev('vic', () => window.__drive.SHOPS.find(q => q.def.id === 'sec').spot); await place(w, 'vic', sh[0], sh[1], 0); await w.step(5);
    await w.ev('vic', () => { document.getElementById('shopP').click(); }); await w.page('vic').keyboard.press('Enter'); await w.step(2);
    await w.ev('vic', () => window.__drive.draw()); await w.page('vic').screenshot({ path: D + 'shop.png' });
    ok('shop panel open on Cameras', await w.ev('vic', () => window.__drive.SHOP.on && /Cameras/.test(document.getElementById('smH').textContent)));
    await w.page('vic').keyboard.press('Escape'); await w.page('vic').keyboard.press('Escape');
    const A = await w.ev('vic', () => window.__drive.VKAPT); await place(w, 'vic', A.dx + 4, A.z0 - 14, 0.3); await w.step(10);
    await w.ev('vic', A => { const D = window.__drive, c = D.cam(); c.position.set(A.dx + 14, A.y + 7, A.z0 - 16); c.lookAt(A.dx, A.y + 1.5, A.z0 + 2); D.draw(); }, A); await w.page('vic').screenshot({ path: D + 'apartments.png' });
    ok('no page errors', w.errors.length === 0, w.errors);
  } catch (e) { ok('exception', false, String(e.stack || e)); }
  await w.end().catch(() => {});
  const fails = res.filter(r => r.startsWith('FAIL')).length; console.log(fails ? fails + ' FAILED' : 'ALL PASS'); require('fs').writeFileSync(__dirname + '/t_shots.out.txt', res.join('\n') + '\n'); process.exit(fails ? 1 : 0);
})();
