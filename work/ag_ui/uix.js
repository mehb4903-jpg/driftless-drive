// uix.js - behaviour tests for the phone UI pass: cancel buttons work and are touch-only, html.uiPanel / uiPlace toggle,
// generic [role=dialog] / [data-dock] / [data-modal] panels dock and are released, inline styles restored.
// Usage: FILE=/abs/path/index.html node uix.js
const { chromium } = require('playwright');
const FILE = process.env.FILE; if (!FILE) { console.error('set FILE'); process.exit(2); }
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };
async function boot(browser, w, h, touch) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  const p = await ctx.newPage(); p.setDefaultTimeout(90000); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + FILE); await p.waitForFunction(() => window.__drive && document.getElementById('go'), null, { timeout: 120000 });
  await p.evaluate(t => __drive.setTouchMode(t, true), touch);
  await p.evaluate(() => document.getElementById('go').click());
  await p.waitForFunction(() => !document.getElementById('hud').hidden, null, { timeout: 120000 }); await p.waitForTimeout(1200);
  await p.evaluate(() => { const D = __drive; D.DTMAX.paused = true; if (!D.foot()) D.getOut(true); for (let i = 0; i < 3; i++) D.tick(1 / 60); });
  return { p, ctx, errs };
}
const cls = (p, c) => p.evaluate(c => document.documentElement.classList.contains(c), c);
const vis = (p, s) => p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; }, s);
(async () => {
  const browser = await chromium.launch();
  { // ---- touch, portrait
    const { p, ctx, errs } = await boot(browser, 390, 844, true);
    ok(!(await cls(p, 'uiPanel')), 'touch: no uiPanel with nothing open');
    ok(await vis(p, '#stick'), 'touch: stick visible with nothing open');
    // ATM keypad
    await p.evaluate(() => { const D = __drive; Object.assign(D.HACK, { on: true, kind: 'atm', atm: D.ATMS[0], code: '123', guess: '', pend: 0, tries: 0, t: 35 }); document.getElementById('hack').hidden = false; });
    await p.waitForTimeout(50);
    ok(await cls(p, 'uiPanel'), 'hack: uiPanel set right after the panel opens (observer path)');
    ok(!(await vis(p, '#stick')) && !(await vis(p, '#pad')), 'hack: stick and pad hidden');
    ok(await vis(p, '#uiHkX'), 'hack: "Walk away" visible on touch');
    await p.tap('#uiHkX'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !__drive.HACK.on && document.getElementById('hack').hidden), 'hack: Walk away closes the keypad');
    ok((await p.evaluate(() => document.getElementById('toast').textContent)) === 'You walked away from the ATM', 'hack: toast says you walked away');
    ok(!(await cls(p, 'uiPanel')) && await vis(p, '#stick'), 'hack: uiPanel cleared and stick back');
    // mining
    await p.evaluate(() => { const D = __drive; D.MINE.carry = 0; D.mineStart(D.ORES[0] || {}); }); await p.waitForTimeout(300);
    ok(await vis(p, '#uiMnX'), 'mine: "Stop drilling" visible');
    await p.tap('#uiMnX'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !__drive.MINE.game && document.getElementById('mineUI').hidden), 'mine: Stop drilling ends the game');
    // armored truck doors
    await p.evaluate(() => { const D = __drive; D.ATK.act = 'crack'; D.atkKey(); }); await p.waitForTimeout(300);
    ok(await vis(p, '#uiAkX'), 'atk: "Stop" visible');
    await p.tap('#uiAkX'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => !__drive.ATK.game && document.getElementById('atkUI').hidden), 'atk: Stop ends the crack game');
    // casino: docks, inline styles restored on leave
    await p.evaluate(() => { const D = __drive; D.casSit(D.CAS.T.find(t => t.L.g === 'bj'), 0); }); await p.waitForTimeout(50);
    const cs = await p.evaluate(() => { const c = document.getElementById('cas').getBoundingClientRect(), m = document.getElementById('mini').getBoundingClientRect(); return { dock: document.getElementById('cas').hasAttribute('data-ui-dock'), top: c.top, mb: m.bottom }; });
    ok(cs.dock && cs.top >= cs.mb, 'cas: docked under the minimap before the first timer tick (' + Math.round(cs.top) + ' >= ' + Math.round(cs.mb) + ')');
    await p.evaluate(() => __drive.casLeave()); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const c = document.getElementById('cas'); return !c.hasAttribute('data-ui-dock') && !c.style.left && !c.style.top && !c.style.position; }), 'cas: inline dock styles removed on leave');
    // generic [role=dialog] (a future rig / vault panel, styled like #cas)
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'gx'; d.setAttribute('role', 'dialog'); d.style.cssText = 'position:fixed;left:50%;top:60px;transform:translateX(-50%);width:360px;height:300px;background:#246;z-index:41'; document.body.appendChild(d); });
    await p.waitForTimeout(300);
    const g = await p.evaluate(() => { const a = document.getElementById('gx').getBoundingClientRect(), m = document.getElementById('mini').getBoundingClientRect(); return { dock: document.getElementById('gx').hasAttribute('data-ui-dock'), ov: a.left < m.right && a.right > m.left && a.top < m.bottom && a.bottom > m.top }; });
    ok(await cls(p, 'uiPanel'), 'generic role=dialog: uiPanel on');
    ok(g.dock && !g.ov, 'generic role=dialog: docked clear of the minimap');
    await p.evaluate(() => { document.getElementById('gx').hidden = true; }); await p.waitForTimeout(300);
    ok(!(await cls(p, 'uiPanel')), 'generic role=dialog hidden: uiPanel off');
    ok(await p.evaluate(() => document.getElementById('gx').style.top === '60px' && document.getElementById('gx').style.transform === 'translateX(-50%)'), 'generic role=dialog: original inline styles restored');
    await p.evaluate(() => document.getElementById('gx').remove());
    // [data-dock] with a preferred width
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'gd'; d.setAttribute('data-dock', ''); d.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:200px;--dkPW:300px;background:#642'; document.body.appendChild(d); });
    await p.waitForTimeout(300);
    const dd = await p.evaluate(() => { const r = document.getElementById('gd').getBoundingClientRect(); return { w: r.width, l: r.left, r: r.right }; });
    ok(await cls(p, 'uiPanel') && dd.w <= 300.5 && dd.l >= 0 && dd.r <= 390, 'data-dock: docked at its --dkPW width (' + Math.round(dd.w) + ' px)');
    await p.evaluate(() => document.getElementById('gd').remove()); await p.waitForTimeout(300);
    ok(!(await cls(p, 'uiPanel')), 'data-dock removed: uiPanel off');
    // [data-modal]: full screen, controls hidden, not moved
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'gm'; d.setAttribute('data-modal', ''); d.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.5)'; document.body.appendChild(d); });
    await p.waitForTimeout(300);
    ok(await cls(p, 'uiPanel') && !(await vis(p, '#stick')) && !(await p.evaluate(() => document.getElementById('gm').hasAttribute('data-ui-dock'))), 'data-modal: uiPanel on, stick hidden, not docked');
    await p.evaluate(() => document.getElementById('gm').remove()); await p.waitForTimeout(300);
    // furniture placing: uiPlace, stick stays, quick bar goes
    await p.evaluate(() => { document.getElementById('plBar').hidden = false; }); await p.waitForTimeout(300);
    ok(await cls(p, 'uiPlace') && !(await cls(p, 'uiPanel')) && await vis(p, '#stick') && !(await vis(p, '#qbar')), 'place: uiPlace on, stick kept, quick bar hidden');
    await p.evaluate(() => { document.getElementById('plBar').hidden = true; }); await p.waitForTimeout(300);
    ok(!(await cls(p, 'uiPlace')), 'place: uiPlace off after');
    // toast z-order
    ok((await p.evaluate(() => getComputedStyle(document.getElementById('toast')).zIndex)) === '90', 'toast z-index 90 on touch');
    ok(errs.length === 0, 'touch: no page errors ' + errs.join(' | '));
    await ctx.close();
  }
  { // ---- desktop: cancel buttons stay hidden, weapon bar hidden while seated
    const { p, ctx, errs } = await boot(browser, 1366, 768, false);
    await p.evaluate(() => { const D = __drive; Object.assign(D.HACK, { on: true, kind: 'atm', atm: D.ATMS[0], code: '123', guess: '', pend: 0, tries: 0, t: 35 }); document.getElementById('hack').hidden = false; });
    await p.waitForTimeout(300);
    ok(!(await vis(p, '#uiHkX')), 'desktop: no Walk away button');
    await p.evaluate(() => { __drive.HACK.on = false; document.getElementById('hack').hidden = true; });
    await p.evaluate(() => { const D = __drive; D.MINE.carry = 0; D.mineStart(D.ORES[0] || {}); }); await p.waitForTimeout(300);
    ok(!(await vis(p, '#uiMnX')), 'desktop: no Stop drilling button');
    await p.evaluate(() => __drive.mineCancel ? __drive.mineCancel() : (__drive.MINE.game = null, document.getElementById('mineUI').hidden = true));
    await p.evaluate(() => { const D = __drive; D.ATK.act = 'crack'; D.atkKey(); }); await p.waitForTimeout(300);
    ok(!(await vis(p, '#uiAkX')), 'desktop: no Stop button');
    await p.evaluate(() => __drive.atkCancel()); await p.waitForTimeout(300);
    const wb0 = await vis(p, '#wbar');
    await p.evaluate(() => { const D = __drive; D.casSit(D.CAS.T.find(t => t.L.g === 'bj'), 0); }); await p.waitForTimeout(300);
    ok(await cls(p, 'uiPanel') && !(await vis(p, '#wbar')), 'desktop: weapon bar hidden while seated (was ' + (wb0 ? 'visible' : 'hidden') + ' before)');
    await p.evaluate(() => __drive.casLeave()); await p.waitForTimeout(300);
    ok(!(await cls(p, 'uiPanel')) && (await vis(p, '#wbar')) === wb0, 'desktop: weapon bar back after leaving');
    ok(errs.length === 0, 'desktop: no page errors ' + errs.join(' | '));
    await ctx.close();
  }
  { // ---- soak: landscape phone, frames running, seated for 8 s while the plate widens; the docked panel must not jump
    const { p, ctx, errs } = await boot(browser, 844, 390, true);
    await p.evaluate(() => { __drive.DTMAX.paused = false; const D = __drive; D.casSit(D.CAS.T.find(t => t.L.g === 'bj'), 0); });
    await p.waitForTimeout(600);
    const S = [];
    for (let i = 0; i < 80; i++) {
      if (i === 40) await p.evaluate(() => { document.getElementById('cash').textContent = '$12,345,678'; });
      S.push(await p.evaluate(() => { const c = document.getElementById('cas'), r = c.getBoundingClientRect(), m = document.getElementById('mini').getBoundingClientRect(), pl = document.getElementById('mainPlate').getBoundingClientRect();
        const ov = a => a.left < r.right && a.right > r.left && a.top < r.bottom && a.bottom > r.top; return { l: Math.round(r.left), t: Math.round(r.top), on: !c.hidden && document.documentElement.classList.contains('uiPanel'), ov: ov(m) || ov(pl) }; }));
      await p.waitForTimeout(100);
    }
    const ls = new Set(S.map(x => x.l + ',' + x.t));
    ok(S.every(x => x.on), 'soak: seated and uiPanel on for all 80 samples');
    const pre = new Set(S.slice(0, 40).map(x => x.l + ',' + x.t)), moves = S.filter((x, i) => i && (x.l !== S[i - 1].l || x.t !== S[i - 1].t)).length;
    ok(pre.size === 1, 'soak: docked #cas still while the HUD is unchanged (' + [...pre].join(' ') + ')');
    ok(moves <= 1, 'soak: at most one move after the plate widened (' + moves + ' moves: ' + [...ls].join(' ') + ')');
    ok(S.every(x => !x.ov), 'soak: #cas never over the minimap or plate');
    ok(errs.length === 0, 'soak: no page errors ' + errs.join(' | '));
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
})();
