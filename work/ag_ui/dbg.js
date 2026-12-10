const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: +process.env.W, height: +process.env.H }, hasTouch: !!process.env.T, isMobile: !!process.env.T });
 const p = await ctx.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CON', m.text().slice(0,200)); });
 await p.goto('file://' + process.env.FILE); await p.waitForFunction(() => window.__drive); await p.evaluate(() => document.getElementById('go').click());
 await p.waitForFunction(() => !document.getElementById('hud').hidden); await p.waitForTimeout(1500);
 console.log(await p.evaluate(process.env.JS)); await b.close(); })();
