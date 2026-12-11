// smoke.js - start screen loads with no page errors at a phone and a desktop size. FILE=/abs/index.html node smoke.js
const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); let bad = 0;
  for (const [w, h, t] of [[390, 844, true], [1366, 768, false]]) { const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: t, isMobile: t }); const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + process.env.FILE); await p.waitForFunction(() => window.__drive && document.getElementById('go'), null, { timeout: 120000 }); await p.waitForTimeout(3000);
    const st = await p.evaluate(() => ({ start: !document.getElementById('start').hidden, panel: document.documentElement.classList.contains('uiPanel'), hb: getComputedStyle(document.documentElement).getPropertyValue('--uiHudB') }));
    console.log(w + 'x' + h, JSON.stringify(st), 'errors:', errs.length, errs.join(' | ')); if (errs.length || !st.start || st.panel) bad++; await ctx.close(); }
  await b.close(); console.log(bad ? 'SMOKE FAIL' : 'SMOKE OK'); process.exit(bad ? 1 : 0); })();
