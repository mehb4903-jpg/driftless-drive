// iOS-style tap (touch pointerdown + plain click) presses once; the camera alert leaves F to the shop; feed from far away;
// penthouse and bunker break-ins in and out; an unanswered claim clears; status line on a phone
const { World, place, crack } = require('./tools/harness');
const res = []; const ok = (name, cond, info) => { res.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); console.log(res[res.length - 1]); };
const D = __dirname + '/';
(async () => { const w = await new World().start();
  try {
    await w.add('vic', { viewport: { width: 1280, height: 720 } }); await w.add('rob', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await w.ev('vic', () => { const D = window.__drive; D.HOME.own.add('hC1'); D.addCash(100000 - D.MONEY.v); D.NET.name = 'Vicky'; D.VK.d = 1; });
    await w.ev('rob', () => { const D = window.__drive; D.NET.name = 'Robin'; D.ARM.v = 100; }); await w.step(10);
    const sh = await w.ev('vic', () => window.__drive.SHOPS.find(q => q.def.id === 'sec').spot); await place(w, 'vic', sh[0], sh[1], 0);
    const s = await w.ev('vic', () => { const s = window.__drive.vkMySpot(); return { x: s.x, z: s.z }; }); await place(w, 'rob', s.x, s.z + 1.2, 0); await w.step(5);
    const k0 = await w.ev('rob', () => { const D = window.__drive; const a = D.VK.act && D.VK.act.k; D.vkKey(); return [a, !!D.VK.game, D.P.x, D.P.z]; }); await w.step(10); const k1 = await w.ev('rob', () => !!window.__drive.VK.game); if (!k1) console.log('DEBUG', k0, await w.toasts('rob'), s);
    const ios = await w.ev('rob', () => { const D = window.__drive, g = D.VK.game, n0 = g.hits + g.miss, b = document.getElementById('vkHit');
      b.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', bubbles: true, cancelable: true })); b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); const g2 = D.VK.game; return [n0, g2 ? g2.hits + g2.miss : 'ended']; });
    ok('iOS-style tap presses once', ios[1] === ios[0] + 1, ios);
    await w.ev('rob', () => { document.querySelector('#vkHud'); }); await w.ev('rob', () => window.__drive.draw()); await w.page('rob').screenshot({ path: D + 'crack_phone_hud.png' });
    const al = await w.ev('vic', () => { const D = window.__drive; return { alert: D.VK.alertT > D.NET.now(), act: D.VK.act && D.VK.act.k, near: !!D.shopNear() }; });
    await w.page('vic').keyboard.press('KeyF'); const shopOn = await w.ev('vic', () => window.__drive.SHOP.on);
    ok('alert active at the SafeHaus counter: F still opens the shop', al.alert && al.act === 'watch' && al.near && shopOn, [al, shopOn]);
    await w.page('vic').keyboard.press('Escape'); await w.page('vic').keyboard.press('Escape'); await w.step(2);
    await w.page('vic').keyboard.press('KeyK'); await w.step(3);
    const far = await w.ev('vic', () => { const D = window.__drive; D.draw(); const r = [...D.NET.rem.values()][0]; return { cam: D.VK.cam, robVis: r.mesh.visible }; });
    await w.page('vic').screenshot({ path: D + 'camfeed_from_mall.png' }); await w.ev('vic', () => window.__drive.vkFeed(-1));
    ok('feed from the mall (24 km away): robber drawn', far.cam === 0 && far.robVis, far);
    await w.ev('rob', () => window.__drive.vkCancel());
    // unanswered claim clears after 45 s
    await w.ev('rob', () => { const D = window.__drive, VK = D.VK; VK.claim = { v: 'abcdefabcd', rid: VK.id + '.zz', spot: null, d: 0, name: 'Ghost', t: D.NET.now() }; VK.pend = ['abcdefabcd', VK.id + '.zz', D.NET.now(), 'Ghost']; });
    await w.step(47 * 5, 0.2); const uc = await w.ev('rob', () => ({ c: window.__drive.VK.claim, p: JSON.parse(localStorage.getItem('dd-vault')).pend }));
    ok('unanswered claim clears after 45 s (and its saved copy)', !uc.c && !uc.p, uc);
    // penthouse
    await w.ev('vic', () => { const D = window.__drive; D.HOME.own.add('pent'); D.VK.d = 0; }); await w.step(5);
    const pe = await w.ev('vic', () => { const h = window.__drive.HOUSES.find(q => q.id === 'pent'); return { lobby: h.lobby, elev: h.elev, y: h.in.y }; });
    await place(w, 'rob', pe.lobby[0], pe.lobby[1] + 1.2, Math.PI); await w.step(5);
    let a = await w.ev('rob', () => { const D = window.__drive; const a = D.VK.act && D.VK.act.k; D.vkKey(); return a; }); await crack(w, 'rob'); await w.page('rob').waitForTimeout(600); await w.step(30);
    let py = await w.ev('rob', () => window.__drive.P.y); ok('penthouse: break in at the lobby, up the lift', a === 'door' && Math.abs(py - pe.y) < 2, [a, py, pe.y]);
    const ps = await w.ev('vic', () => { const s = window.__drive.vkMySpot(); return { x: s.x, z: s.z, key: s.key }; });
    await place(w, 'rob', ps.x, ps.z + 1.2, 0); await w.step(5); py = await w.ev('rob', () => window.__drive.P.y);
    a = await w.ev('rob', () => window.__drive.VK.act && window.__drive.VK.act.k); ok('penthouse: safe prompt inside', ps.key === 'pent' && a === 'crack' && Math.abs(py - pe.y) < 2, [a, py]);
    await place(w, 'rob', pe.elev[0], pe.elev[1], 0); await w.page('rob').waitForTimeout(600); await w.step(30); py = await w.ev('rob', () => window.__drive.P.y); ok('penthouse: a non-owner leaves by the lift', py < pe.y - 30, py);
    // bunker
    await w.ev('vic', () => { const D = window.__drive; D.HOME.own.delete('pent'); D.HOME.own.add('bunk'); }); await w.step(5);
    const bk = await w.ev('vic', () => { const B = window.__drive.BUNK || null; const h = window.__drive.HOUSES.find(q => q.id === 'bunk'); return { key: window.__drive.vkMySpot().key }; });
    const mouth = await w.ev('rob', () => { const D = window.__drive, s = D.vkSpot('bunk'); return { sx: s.x, sz: s.z }; });
    const bm = await w.ev('rob', () => { const h = window.__drive.HOUSES.find(q => q.id === 'bunk'); return h.ring; });
    await place(w, 'rob', bm[0] + 22, bm[1] - 9, Math.PI / 2); await w.step(5);   // ring is at mouth-24, +9
    a = await w.ev('rob', () => { const D = window.__drive; const a = D.VK.act && D.VK.act.k; D.vkKey(); return a; }); await crack(w, 'rob'); await w.step(30);
    const inb = await w.ev('rob', () => window.__drive.P.x < -12000); ok('bunker: break in at the waterfall', bk.key === 'bunk' && a === 'door' && inb, [bk, a, inb]);
    await place(w, 'rob', mouth.sx, mouth.sz + 1.2, 0); await w.step(5); a = await w.ev('rob', () => window.__drive.VK.act && window.__drive.VK.act.k); ok('bunker: safe prompt inside', a === 'crack', a);
    await place(w, 'rob', -24000 - 44, -700, 0); await w.step(30); const out = await w.ev('rob', () => window.__drive.P.x > -12000); ok('bunker: a non-owner leaves by the tunnel', out, out);
    ok('no page errors', w.errors.length === 0, w.errors);
  } catch (e) { ok('exception', false, String(e.stack || e)); }
  await w.end().catch(() => {}); const fails = res.filter(r => r.startsWith('FAIL')).length; console.log(fails ? fails + ' FAILED' : 'ALL PASS'); require('fs').writeFileSync(__dirname + '/t_extra.out.txt', res.join('\n') + '\n'); process.exit(fails ? 1 : 0); })();
