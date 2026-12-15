// phone fit at 844x390, 568x320 and 390x844 (touch): the Camera button, the viewfinder and its Shoot/Close, the result card, the assignment board,
// the newsstand prompt and the night-market panel stay on screen and clear of the key HUD and the touch controls; buttons are 44 px; Close is tappable
const H = require('./uh.js'), ok = H.ok;
const SIZES = [[844, 390], [568, 320], [390, 844]];
const measure = () => {
  const vis = el => { if (!el) return null; if (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true })) return null; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 ? r : null; };
  const ov = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  const key = ['#mini', '#vit', '#fps', '#mainPlate', '#bMenu', '#ocHud', '#rcHud', '#jbHud', '#fiHud'].map(s => [s, vis(document.querySelector(s))]).filter(q => q[1]);
  const ctl = [...document.querySelectorAll('#stick,#pad button,#qbar,#tExit,#tMorph,#wbar,#fiCamB')].map(e => ['#' + (e.id || e.textContent), vis(e)]).filter(q => q[1]);
  const mine = ['#ufP', '#nwCamB', '#nwCtl', '#nwVfT', '#nwVfH', '#nwPan', '#nwRes', '#nmPan'].map(s => [s, vis(document.querySelector(s))]).filter(q => q[1]);
  const f = [], vw = innerWidth, vh = innerHeight;
  for (const [s, r] of mine) { if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) f.push('offscreen ' + s + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    for (const [k, q] of key) if (ov(r, q)) f.push(s + ' over ' + k); for (const [k, q] of ctl) if (ov(r, q) && s !== '#nwCamB') f.push(s + ' over control ' + k); }
  const cb = vis(document.querySelector('#nwCamB')); if (cb) for (const [k, q] of ctl) if (ov(cb, q)) f.push('#nwCamB over control ' + k);
  for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) if (ov(mine[i][1], mine[j][1])) f.push(mine[i][0] + ' over ' + mine[j][0]);
  for (const s of ['#ufP', '#nwCamB', '#nwShoot', '#nwX']) { const r = vis(document.querySelector(s)); if (r && Math.min(r.width, r.height) < 43.5) f.push('small ' + s + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); }
  for (const b of document.querySelectorAll('#nwPan button,#nwRes button,#nmPan button')) { const r = vis(b); if (r && Math.min(r.width, r.height) < 33.5) f.push('small panel button ' + b.textContent.slice(0, 14) + ' ' + Math.round(r.height)); }
  return f;
};
const tappable = (p, sel) => p.evaluate(sel => { const b = [...document.querySelectorAll(sel)].find(e => e.offsetParent || e.getClientRects().length); if (!b) return 'none'; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === b || b.contains(e); }, sel);
(async () => {
  const br = await H.chromium.launch();
  for (const [w, h] of SIZES) {
    const tag = w + 'x' + h, p = await H.page(br, { ctx: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
    await p.waitForFunction(() => window.__drive && window.__drive.SJ && window.__ufo, null, { timeout: 120000 });
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.boot(p);
    await p.evaluate(() => { for (const k of ['dd-haul', 'dd-ufo', 'dd-news']) localStorage.removeItem(k); window.__fish.FI.rec = null; window.__ufo.UF.rec = null; window.__ufo.NW.rec = null; window.__drive.setTod(0.5); });
    await H.foot(p); await H.at(p, -1800, 900, 0); await p.waitForTimeout(300); await H.tick(p, 3);
    const run = async (n, shot) => { await p.waitForTimeout(350); await H.tick(p, 1); const f = await p.evaluate(measure); ok(f.length === 0, tag + ' ' + n + ': on screen, clear of the HUD and controls', f); if (shot) await H.shot(p, 'phone-' + tag + '-' + n + '.png'); };
    ok(await p.evaluate(() => !document.getElementById('nwCamB').hidden), tag + ': the Camera button shows on foot'); await run('cambtn', true);
    ok(await tappable(p, '#nwCamB'), tag + ': Camera is on top and tappable');
    await p.tap('#nwCamB'); await H.tick(p, 2);
    ok(await p.evaluate(() => window.__ufo.NW.cam && !document.getElementById('nwCtl').hidden && document.getElementById('nwCamB').hidden), tag + ': tapping it opens the viewfinder with Shoot / Close'); await run('viewfinder', true);
    ok((await tappable(p, '#nwShoot')) === true && (await tappable(p, '#nwX')) === true, tag + ': Shoot and Close are tappable');
    await p.tap('#nwShoot'); await H.tick(p, 3);
    ok(await p.evaluate(() => window.__ufo.NW.res && !window.__ufo.NW.cam), tag + ': Shoot takes the picture; the card shows'); await run('card', true);
    ok((await tappable(p, '#nwRes button:last-of-type')) === true, tag + ': the card\'s buttons are tappable');
    await p.evaluate(() => window.__ufo.nwDiscard()); await H.tick(p, 2);
    // the newsstand
    const k = await p.evaluate(() => window.__ufo.nwKiosk()); await H.at(p, k.x - Math.sin(k.yaw) * 2.4, k.z - Math.cos(k.yaw) * 2.4, k.yaw); await H.tick(p, 4);
    ok(await p.evaluate(() => !document.getElementById('ufP').hidden && window.__ufo.UF.act && window.__ufo.UF.act.k === 'news'), tag + ': the newsstand prompt shows'); await run('kiosk');
    await p.tap('#ufP'); await H.tick(p, 3);
    ok(await p.evaluate(() => window.__ufo.NW.pan), tag + ': tapping the prompt opens the board'); await run('board', true);
    ok((await tappable(p, '#nwPan .fiFt button')) === true, tag + ': the board\'s Close is tappable');
    await p.evaluate(() => window.__ufo.nwPanel(false)); await H.tick(p, 2);
    // the night market, with a full haul to scroll
    await p.evaluate(() => { const A = window.__haul.haulAdd; for (let i = 0; i < 20; i++) A({ k: ['fish', 'salvage', 'ufo', 'photo'][i % 4], t: i % 4 === 2 ? 'relay-' + (i % 5) : 'perch', n: 'Item number ' + i + ' · long name here', r: i % 5, val: 400 + i * 250 }); window.__drive.setTod(0.02); });
    const sp = await p.evaluate(() => { const U = window.__ufo; return U.nmSpotOf(U.nmNight(window.__vt)); });
    await H.at(p, sp.x + Math.cos(sp.yaw) * 4, sp.z + Math.sin(sp.yaw) * 4, 0); await H.tick(p, 6);
    ok(await p.evaluate(() => window.__ufo.UF.act && window.__ufo.UF.act.k === 'market'), tag + ': the market prompt shows'); await run('mprompt');
    await p.tap('#ufP'); await H.tick(p, 3); ok(await p.evaluate(() => window.__ufo.NM.pan), tag + ': the market panel opens'); await run('market', true);
    ok((await tappable(p, '#nmPan .fiFt button')) === true, tag + ': the market Close is tappable');
    ok((await tappable(p, '#nmPan .fiL li:last-child button')) === true, tag + ': the last Sell row can be reached');
    await p.evaluate(() => window.__ufo.nmPanel(false));
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close();
  }
  await br.close(); H.done();
})();
