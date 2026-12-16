// phone (touch mode) at 568x320 and 844x390, in the crawler. The base Gas / Brake / Drift / stick show (data-veh car); our Leap and Cannon pad shows,
// on screen, overlapping no other control. A held Gas (or the stick pushed up: at 568x320 the base Gas button sits below the screen, as in v131) walks it into a wall and up it (the HUD says how); Leap jumps off; Cannon fires (once per 3 s);
// Drift leaps too; Get out leaves it and Get in gets back in. At the hangar the prompt is a button on screen;
// a tap opens the Haul panel with the crawler section, and its Assemble button is reachable and works by tap.
const H = require('./mk'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch();
  for (const vp of [{ width: 568, height: 320 }, { width: 844, height: 390 }]) { const tag = vp.width + 'x' + vp.height;
    const p = await H.open(br, 'a', { vp, ctx: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } }); await H.clearMech(p); await H.setCash(p, 200000);
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); const cdp = await p.context().newCDPSession(p); const M = (f, a) => p.evaluate(f, a);
    const ctr = sel => M(sel => { const b = document.querySelector(sel); if (!b || !b.getClientRects().length) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel);
    const tap = async sel => { const c = await ctr(sel); if (c) { await p.touchscreen.tap(c[0], c[1]); await H.tick(p, 2); } return c; };
    const hold = async (sel, n) => { const c = await ctr(sel); if (!c) return null; await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1] }] }); for (let i = 0; i < n; i++) await H.tick(p, 1); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await H.tick(p, 1); return c; };
    await H.at(p, 0, 420, 0); await H.ride(p); await M(() => window.__drive.setTouchMode(true, true)); await H.tick(p, 4);
    const lay = await M(() => { const vis = el => el && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'; const R = el => el.getBoundingClientRect();
      const mine = ['tCwJ', 'tCwF'].map(id => document.getElementById(id)), others = [...document.querySelectorAll('#pad button, #tExit, #tMorph, #stick, #thr, #mini, .speed')].filter(vis);
      const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      return { veh: document.getElementById('root') ? document.getElementById('root').dataset.veh : document.documentElement.dataset.veh, show: mine.map(vis), on: mine.map(e => { const r = R(e); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }),
        over: mine.flatMap(e => others.filter(o => hit(R(e), R(o))).map(o => o.id || o.className)), gas: vis(document.getElementById('tG')), drift: vis(document.getElementById('tE')), exit: vis(document.getElementById('tExit')) }; });
    ok(lay.show.every(Boolean) && lay.on.every(Boolean) && lay.over.length === 0 && lay.gas && lay.drift && lay.exit, tag + ': Gas, Drift, Get out and our Leap + Cannon show, on screen, overlapping nothing', lay);
    /* Gas walks it into a wall and up */
    const w = await M(() => { const D = window.__drive, M = window.__mech; for (const arr of D.CITY.boxes) { if (!arr) continue; for (const q of arr) { if (q[4] < 26 || q[4] > 60 || q[1] - q[0] < 16 || q[3] - q[2] < 16) continue; const x = q[0] - 8, z = (q[2] + q[3]) / 2, g = D.groundAt(x, z, 100); if (g > 9 || M.cwBoxAt(x, z, g, M.CWR)) continue; return { x, z }; } } return null; });
    await H.at(p, w.x, w.z, -Math.PI / 2); await M(() => window.__drive.setTouchMode(true, true)); const gasOn = await M(() => { const r = document.getElementById('tG').getBoundingClientRect(); return r.bottom <= innerHeight && r.right <= innerWidth; }); if (gasOn) await hold('#tG', 70); else { const c = await ctr('#stick'); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c[0], y: c[1] }] }); for (let i = 0; i < 70; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: c[0], y: c[1] - 50 }] }); await H.tick(p, 1); } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await H.tick(p, 1); } const cl = await M(() => ({ m: window.__mech.CW.m, y: window.__drive.P.y, hud: document.getElementById('cwHud').hidden ? '' : document.getElementById('cwHud').textContent }));
    ok(cl.m === 'w' && cl.y > 12 && /Gas or stick up/.test(cl.hud), tag + ': a held ' + (gasOn ? 'Gas' : 'stick up (the base Gas button is below the screen here, as in v131)') + ' walks it into the wall and up it; the HUD says how (' + cl.hud + ')', cl);
    await tap('#tCwJ'); await H.tick(p, 2); const lj = await M(() => window.__mech.CW.m); for (let i = 0; i < 30; i++) { await H.tick(p, 2); if (await M(() => window.__mech.CW.m === 'g')) break; } ok(lj === 'a', tag + ': Leap jumps off the wall', lj);
    await H.tick(p, 10); const eOn = await M(() => document.getElementById('tE').getBoundingClientRect().bottom <= innerHeight); await hold('#tE', 2); const dj = await M(() => window.__mech.CW.m); await H.tick(p, 40); ok(dj === 'a', tag + ': Drift leaps too', dj);
    const s0 = await M(() => window.__mech.CW.shots || 0); await tap('#tCwF'); await tap('#tCwF'); const s1 = await M(() => window.__mech.CW.shots || 0); ok(s1 === s0 + 1, tag + ': Cannon fires once (then reloads 3 s)', [s0, s1]);
    await tap('#tExit'); await H.tick(p, 4); const f = await M(() => window.__drive.foot()); ok(f, tag + ': Get out leaves the crawler', f);
    await tap('#tExit'); await H.tick(p, 6); ok(await M(() => !window.__drive.foot() && window.__mech.isCw()), tag + ': Get in again');
    /* the hangar */
    await H.giveSet(p, 1); await H.atSite(p); await M(() => window.__drive.setTouchMode(true, true)); await H.tick(p, 3); const pb = await M(() => { const b = document.getElementById('cwP'); const r = b.getBoundingClientRect(); return [b.hidden, r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, r.height]; });
    ok(!pb[0] && pb[1] && pb[2] >= 40, tag + ': at the hangar the prompt is a button on screen', pb); await tap('#cwP'); await H.tick(p, 3); await p.waitForTimeout(250); await H.tick(p, 2);
    const ab = await M(() => { const b = [...document.querySelectorAll('#cwSec button')].find(q => /Assemble/.test(q.textContent)); if (!b) return null; b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return [r.top >= 0 && r.bottom <= innerHeight, b.disabled, r.height]; });
    ok(ab && ab[0] && !ab[1] && ab[2] >= 36, tag + ': a tap opens the panel; Assemble is on screen and enabled', ab);
    const c0 = await H.cash(p); await tap('#cwSec button'); await p.waitForTimeout(250); await H.tick(p, 3); ok((await H.cash(p)) === c0 - 60000, tag + ': a tap assembles the crawler ($60,000)');
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
