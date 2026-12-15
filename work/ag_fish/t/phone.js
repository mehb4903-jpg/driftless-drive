// phone fit at 844x390, 568x320 and 390x844 (touch): the prompt, the fishing HUD and its buttons, the Haul panel (24 items), Bait & Tackle and the Jobs panel
// stay on screen, clear of the key HUD and the touch controls; buttons are 44 px (panel rows 34 px); Close is reachable.
const H = require('./fh.js'), ok = H.ok;
const SIZES = [[844, 390], [568, 320], [390, 844]];
const measure = () => {
  const vis = el => { if (!el) return null; if (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true })) return null; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 ? r : null; };
  const ov = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
  const key = ['#mini', '#vit', '#fps', '#mainPlate', '#bMenu', '#ocHud', '#rcHud', '#jbHud'].map(s => [s, vis(document.querySelector(s))]).filter(q => q[1]);
  const ctl = [...document.querySelectorAll('#stick,#pad button,#qbar,#tExit,#tMorph,#wbar')].map(e => ['#' + (e.id || e.textContent), vis(e)]).filter(q => q[1]);
  const mine = ['#fiP', '#fiHud', '#fiCtl', '#fiPan', '#jbPan'].map(s => [s, vis(document.querySelector(s))]).filter(q => q[1]);
  const f = [], vw = innerWidth, vh = innerHeight;
  for (const [s, r] of mine) { if (r.left < -1 || r.top < -1 || r.right > vw + 1 || r.bottom > vh + 1) f.push('offscreen ' + s + ' ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
    for (const [k, q] of key) if (ov(r, q)) f.push(s + ' over ' + k); for (const [k, q] of ctl) if (ov(r, q)) f.push(s + ' over control ' + k); }
  for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) if (ov(mine[i][1], mine[j][1])) f.push(mine[i][0] + ' over ' + mine[j][0]);
  for (const s of ['#fiP', '#fiBtn', '#fiX', '#fiPx', '#jbX']) { const r = vis(document.querySelector(s)); if (r && Math.min(r.width, r.height) < 43.5) f.push('small ' + s + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); if (r && (r.bottom > vh + 1 || r.top < -1)) f.push('unreachable ' + s); }
  for (const b of document.querySelectorAll('#fiPan button')) { const r = vis(b); if (r && Math.min(r.width, r.height) < 33.5) f.push('small panel button ' + b.textContent.slice(0, 14) + ' ' + Math.round(r.height)); }
  return f;
};
(async () => {
  const br = await H.chromium.launch();
  for (const [w, h] of SIZES) {
    const tag = w + 'x' + h, ctx = await br.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }), p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
    await p.addInitScript(() => { window.__vt = 1.7e12; }); await p.goto('file://' + H.FILE); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 });
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.start(p, 1.7e12); await p.evaluate(() => { window.__wx.wxForce('sun'); localStorage.removeItem('dd-haul'); window.__fish.FI.rec = null; window.__drive.addCash(200000); }); await H.tick(p, 2);
    await H.pier(p); await p.waitForTimeout(400); await H.tick(p, 2);
    const run = async (n, shot) => { await p.waitForTimeout(350); await H.tick(p, 1); const f = await p.evaluate(measure); ok(f.length === 0, tag + ' ' + n + ': on screen, clear of the HUD and controls', f); if (shot) await H.shot(p, 'phone-' + tag + '-' + n + '.png'); };
    ok(await p.evaluate(() => !document.getElementById('fiP').hidden), tag + ': prompt shows'); await run('prompt', true);
    await p.evaluate(() => { const X = window.__fish; X.fiDo(false); X.FI.bx = window.__drive.P.x + 10; X.FI.bz = window.__drive.P.z; X.fiReelInit(); X.FI.surgeT = 99; }); await H.tick(p, 3);
    ok(await p.evaluate(() => !document.getElementById('fiHud').hidden && !document.getElementById('fiCtl').hidden), tag + ': reel HUD and buttons show'); await run('reel', true);
    await p.evaluate(() => window.__fish.fiStop()); await H.tick(p, 2);
    await p.evaluate(() => { for (let i = 0; i < 24; i++) window.__haul.haulAdd({ k: i % 2 ? 'fish' : 'salvage', t: 'perch', n: (i % 2 ? 'Copperfin Snapper · 3.4 kg' : 'Antique coins · 41 m'), r: i % 5, val: 500 + i * 300 }); window.__haul.haulAdd({ k: 'map', t: 'chart', n: 'Treasure map #1', r: 4, val: 0, x: 100, z: 100, w: 30000 }); window.__fish.fiPanel(true, 'bag'); });
    await run('haul', true);
    const cl = await p.evaluate(() => { const b = document.getElementById('fiPx'), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === b; }); ok(cl, tag + ': Close is on top and tappable');
    await p.evaluate(() => window.__fish.fiPanel(true, 'fish')); await run('market', w === 568);
    await p.evaluate(() => window.__fish.fiPanel(true, 'tackle')); await run('tackle', true);
    await p.evaluate(() => window.__fish.fiPanel(false)); await p.evaluate(() => document.getElementById('bJobs').click()); await run('jobs', true);
    const jx = await p.evaluate(() => { const b = document.getElementById('jbX'), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e === b; }); ok(jx, tag + ': Jobs Close is on top and tappable');
    await p.evaluate(() => window.__jobs.jbPanel(false));
    // the menu with the new Haul button
    await p.evaluate(() => document.getElementById('bMenu').click()); await p.waitForTimeout(300);
    const mb = await p.evaluate(() => { const m = document.getElementById('tMenu'), b = document.getElementById('bHaul'), r = b.getBoundingClientRect(), mr = m.getBoundingClientRect(); return { r: [r.top, r.bottom, r.height], m: [mr.top, mr.bottom], vh: innerHeight, sc: m.scrollHeight > m.clientHeight + 2 }; });
    ok(mb.r[2] >= 34 && (mb.r[1] <= mb.vh + 1 || mb.sc), tag + ': the menu has a reachable Haul button', mb); await H.shot(p, 'phone-' + tag + '-menu.png');
    await p.evaluate(() => document.getElementById('bMenu').click());
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await ctx.close();
  }
  await br.close(); H.done();
})();
