// phone (touch mode) at 568x320 and 844x390. The V130 Haul panel bug: open the Jobs panel and close it, press I (a real key: it also leaves touch mode),
// and #fiPan used to dock with a max-height of ~1,000 px (bottom far below the screen, no way to scroll to the end). Now, after both open paths (I after
// the Jobs panel; a tap on the Haul menu button), the panel's bottom is on screen (<= innerHeight - 6), its max-height fits, and a finger drag (CDP touch)
// scrolls it to the last row, which is then on screen. A scrolled panel keeps its place when its content grows. The galleon section's permit button is
// reachable by finger and a tap buys the permit. Under water in a galleon storm the chest prompt is a button a tap presses (prying starts), and it sits on screen.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch();
  for (const vp of [{ width: 568, height: 320 }, { width: 844, height: 390 }]) { const tag = vp.width + 'x' + vp.height;
    const p = await H.open(br, 'a', { vp, ctx: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } }); await H.clearGal(p);
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.setCash(p, 100000); await H.foot(p); await H.tick(p, 4); const cdp = await p.context().newCDPSession(p);
    await p.evaluate(() => { for (let i = 0; i < 12; i++) window.__haul.haulAdd({ k: 'ufo', t: 'artifact', n: 'Shard ' + i, r: 1, val: 100 }); });
    const tapXY = async (x, y) => { await p.touchscreen.tap(x, y); await H.tick(p, 3); };
    const tap = async sel => { const r = await p.evaluate(sel => { const b = document.querySelector(sel); if (!b) return null; const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, sel); if (r) await tapXY(r[0], r[1]); return r; };
    const geo = () => p.evaluate(() => { const e = document.getElementById('fiPan'), r = e.getBoundingClientRect(), s = getComputedStyle(e), L = [...e.querySelectorAll('li')], last = L[L.length - 1], lr = last && last.getBoundingClientRect();
      return { open: !e.hidden, mh: parseFloat(s.maxHeight), top: Math.round(r.top), bot: Math.round(r.bottom), ih: innerHeight, ch: e.clientHeight, sh: e.scrollHeight, st: e.scrollTop, lastBot: lr ? Math.round(lr.bottom) : null, pbot: Math.round(r.bottom), touch: document.documentElement.classList.contains('is-touch') }; });
    const drag = async n => { for (let k = 0; k < n; k++) { const g = await p.evaluate(() => { const r = document.getElementById('fiPan').getBoundingClientRect(); return [r.x + r.width / 2, Math.min(r.bottom - 40, r.top + r.height * 0.7)]; });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: g[0], y: g[1] }] }); for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: g[0], y: g[1] - i * 14 }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(80); await H.tick(p, 2); } };
    for (const path of ['jobs then I', 'menu button']) {
      if (path === 'jobs then I') { await p.evaluate(() => { window.__jobs.jbPanel(true); }); await H.tick(p, 3); await p.waitForTimeout(200); await p.evaluate(() => window.__jobs.jbPanel(false)); await H.tick(p, 2); await p.keyboard.press('KeyI'); }
      else { await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.tick(p, 3); await tap('#bMenu'); await tap('#bHaul'); }
      await H.tick(p, 4); await p.waitForTimeout(350); await H.tick(p, 2); const g = await geo();
      ok(g.open && g.bot <= g.ih - 6 + 0.5 && g.top >= 0 && g.mh <= g.ih, tag + ' ' + path + ': the Haul panel is on screen (top ' + g.top + ', bottom ' + g.bot + ' of ' + g.ih + ', max-height ' + g.mh + ')', g);
      ok(g.sh > g.ch, tag + ' ' + path + ': its content overflows (' + g.sh + ' > ' + g.ch + '), so it must scroll', g);
      await drag(14); await p.waitForTimeout(300); await H.tick(p, 2); const g2 = await geo();
      ok(g2.st + g2.ch >= g2.sh - 3 && g2.lastBot <= g2.pbot + 1 && g2.lastBot <= g2.ih && g2.bot <= g2.ih - 6 + 0.5, tag + ' ' + path + ': a finger drag scrolls it to the end; the last row is on screen (row bottom ' + g2.lastBot + ', scroll ' + g2.st + ')', g2);
      const pb = await p.evaluate(() => { const b = [...document.querySelectorAll('#gnSec button')][0]; if (!b) return null; const r = b.getBoundingClientRect(); return [r.top, r.bottom, innerHeight, b.disabled, r.height]; });
      ok(pb && pb[1] <= pb[2] && pb[0] >= 0 && pb[4] >= 36, tag + ' ' + path + ': the galleon permit button is reachable on screen (' + (pb && pb.map(Math.round).join(',')) + ')', pb);
      /* a scrolled panel keeps its place when its content grows */
      const s0 = (await geo()).st; await p.evaluate(() => { window.__haul.haulAdd({ k: 'ufo', t: 'artifact', n: 'Late shard', r: 1, val: 100 }); }); await H.tick(p, 20); await p.waitForTimeout(300); await H.tick(p, 2);
      const g3 = await geo(); ok(g3.st >= s0 - 40 && g3.bot <= g3.ih - 6 + 0.5, tag + ' ' + path + ': content grows: the scroll stays (' + s0 + ' -> ' + g3.st + '), still on screen', g3);
      await p.evaluate(() => { window.__haul.panel(false); for (const it of window.__haul.haulList('ufo')) if (it.n === 'Late shard') window.__haul.haulTake(it.id); }); await H.tick(p, 3); await p.waitForTimeout(200); }
    /* the permit by finger, then the chest prompt by finger */
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.prep(p, {}); const w = await H.nextWin(p, H.VT0); await H.setT(p, w.a - 60000); await H.tick(p, 3);
    await tap('#bMenu'); await tap('#bHaul'); await H.tick(p, 4); await p.waitForTimeout(300);
    await p.evaluate(() => { const b = document.querySelector('#gnSec button'); b.scrollIntoView({ block: 'center' }); }); await H.tick(p, 2); await p.waitForTimeout(150);
    const c0 = await H.cash(p); await tap('#gnSec button'); await p.waitForTimeout(250); await H.tick(p, 3); const R = await H.rd(p);
    ok(R.paid.includes('p:' + w.id) && (await H.cash(p)) === c0 - 25000, tag + ': a tap on the permit button buys it', R.paid);
    await tap('#fiPx'); await H.tick(p, 3); ok(!(await p.evaluate(() => window.__fish.FI.pan)), tag + ': Close by tap');
    await H.inStorm(p, w); await H.atChest(p, 2); await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.tick(p, 3);
    const pr = await p.evaluate(() => { const b = document.getElementById('gnP'), r = b.getBoundingClientRect(); return { vis: !b.hidden, r: [r.left, r.top, r.right, r.bottom].map(Math.round), w: innerWidth, h: innerHeight, t: b.textContent }; });
    ok(pr.vis && pr.r[0] >= 0 && pr.r[2] <= pr.w && pr.r[3] <= pr.h && pr.r[3] - pr.r[1] >= 40, tag + ': the chest prompt is a button on screen (' + pr.t + ')', pr);
    await H.shot(p, 'phone-' + tag + '.png');
    await tap('#gnP'); ok(await p.evaluate(() => !!window.__gal.GN.pry), tag + ': a tap on it starts prying');
    ok(p.errs.length === 0, tag + ': no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
