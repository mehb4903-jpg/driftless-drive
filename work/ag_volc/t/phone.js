// phone (touch mode) at 568x320 and 844x390. The volcano section of the Haul panel is reachable by finger and a tap buys the permit. At a vein the
// prompt is a button (>= 44 px tall, on screen, on top, clear of the stick and the visible touch buttons). Holding a finger on it (CDP touch) for 5 s
// mines the vein; a finger lifted after 1 s mines nothing. The countdown HUD stays on screen.
const H = require('./vh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch();
  for (const vp of [{ width: 568, height: 320 }, { width: 844, height: 390 }]) { const tag = vp.width + 'x' + vp.height;
    const p = await H.open(br, 'a', { vp, ctx: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } }); await H.clearVolc(p);
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.setCash(p, 100000); await H.foot(p); await H.tick(p, 4); const cdp = await p.context().newCDPSession(p);
    const tapXY = async (x, y) => { await p.touchscreen.tap(x, y); await H.tick(p, 3); };
    const tap = async sel => { const r = await p.evaluate(sel => { const b = document.querySelector(sel); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel); if (r) await tapXY(r[0], r[1]); return r; };
    const e = await H.nextE(p, H.VT0 + 3600000); await H.setT(p, e.a + 8 * 60000); await H.tick(p, 3);
    /* the permit by finger */
    await tap('#bMenu'); await tap('#bHaul'); await H.tick(p, 4); await p.waitForTimeout(300);
    await p.evaluate(() => { const b = document.querySelector('#vcSec button'); b.scrollIntoView({ block: 'center' }); }); await H.tick(p, 2); await p.waitForTimeout(150);
    const pb = await p.evaluate(() => { const b = document.querySelector('#vcSec button'), r = b.getBoundingClientRect(); return [r.top, r.bottom, innerHeight, r.height, b.textContent]; });
    ok(pb[0] >= 0 && pb[1] <= pb[2] && pb[3] >= 36, tag + ': the volcano permit button is on screen (' + pb.slice(0, 4).map(Math.round).join(',') + ')', pb);
    const c0 = await H.cash(p); await tap('#vcSec button'); await p.waitForTimeout(250); await H.tick(p, 3);
    ok((await H.rd(p)).pm[e.id] && (await H.cash(p)) === c0 - 15000, tag + ': a tap on the permit button buys it', await H.rd(p));
    await tap('#fiPx'); await H.tick(p, 3); ok(!(await p.evaluate(() => window.__fish.FI.pan)), tag + ': Close by tap');
    /* the vein prompt */
    const v = await H.atVein(p, 0); await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.tick(p, 3);
    const pr = await p.evaluate(() => { const b = document.getElementById('vcP'), r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, top = document.elementFromPoint(cx, cy);
      const hit = [...document.querySelectorAll('#stick,[id^="t"]')].filter(q => q !== b && q.offsetParent && q.getBoundingClientRect().width > 0 && getComputedStyle(q).visibility !== 'hidden' && /^(stick|t[A-Z])/.test(q.id)).filter(q => { const s = q.getBoundingClientRect(); return !(s.right <= r.left || s.left >= r.right || s.bottom <= r.top || s.top >= r.bottom); }).map(q => q.id);
      const hu = document.getElementById('vcHud').getBoundingClientRect();
      return { vis: !b.hidden, r: [r.left, r.top, r.right, r.bottom].map(Math.round), w: innerWidth, h: innerHeight, t: b.textContent, onTop: top === b || b.contains(top), hit, hud: [hu.left, hu.top, hu.right, hu.bottom].map(Math.round), hudVis: !document.getElementById('vcHud').hidden }; });
    ok(pr.vis && pr.r[0] >= 0 && pr.r[2] <= pr.w && pr.r[1] >= 0 && pr.r[3] <= pr.h && pr.r[3] - pr.r[1] >= 44 && pr.onTop && /Hold to mine/.test(pr.t), tag + ': the vein prompt is a button on screen, on top (' + pr.t + ')', pr);
    ok(pr.hit.length === 0, tag + ': it is clear of the stick and the touch buttons', pr.hit);
    ok(!pr.hudVis || (pr.hud[0] >= 0 && pr.hud[2] <= pr.w && pr.hud[3] <= pr.h && (pr.hud[3] <= pr.r[1] || pr.hud[1] >= pr.r[3])), tag + ': the volcano HUD is on screen and clear of the prompt', [pr.hudVis, pr.hud]);
    const cx = (pr.r[0] + pr.r[2]) / 2, cy = (pr.r[1] + pr.r[3]) / 2;
    const pin = () => p.evaluate(v => { const D = window.__drive; D.P.x = v.x + 1.2; D.P.z = v.z; D.P.vx = D.P.vz = 0; }, v);
    /* a short touch */
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] }); for (let k = 0; k < 10; k++) { await H.tick(p, 1, 0.1); await pin(); }
    const m1 = await p.evaluate(() => window.__volc.VC.mt), mtx = await p.evaluate(() => [document.getElementById('vcP').textContent, document.getElementById('vcHud').hidden]); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(60); await H.tick(p, 2); await pin();
    const s1 = await p.evaluate(() => [window.__volc.VC.tHold, window.__volc.vcRd().lots.length]);
    ok(m1 > 0.1 && /Mining the gold vein/.test(mtx[0]) && mtx[1] && !s1[0] && s1[1] === 0, tag + ': a finger held 1 s starts mining (' + mtx[0] + ' on the button), lifted: nothing mined', [m1, mtx, s1]);
    /* the full hold */
    await H.shot(p, 'phone-' + tag + '.png');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: cx, y: cy }] }); for (let k = 0; k < 58; k++) { await H.tick(p, 1, 0.1); await pin(); if (k % 10 === 9) await p.waitForTimeout(30); }
    await p.waitForTimeout(150); await H.tick(p, 2); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await H.tick(p, 2);
    const R = await H.rd(p); ok(R.lots.length === 1, tag + ': a finger held 5 s on the prompt mines the vein ($' + (R.lots[0] && R.lots[0][2]) + ')', R.lots);
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
