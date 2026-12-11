const H = require('./h.js');
(async () => { const br = await H.chromium.launch(); const p = await H.page(br, { ctx: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } });
  await H.start(p); await p.evaluate(() => window.__drive.setTouchMode && window.__drive.setTouchMode(true)); await H.copycat(p); await H.tick(p, 5);
  const info = () => p.evaluate(() => { const e = document.getElementById('tMorph'); return { hidden: e.hidden, disp: getComputedStyle(e).display, cls: document.documentElement.className, mm: window.__drive.MM.on, cool: window.__drive.MORPH.cool, closeBtn: !!document.querySelector('#mmX'), ids: [...document.querySelectorAll('#morph button')].slice(0, 3).map(b => b.id + ':' + b.textContent.slice(0, 10)) }; });
  console.log('before', JSON.stringify(await info()));
  await p.evaluate(() => window.__drive.morphOpen()); await H.tick(p, 3); console.log('open', JSON.stringify(await info()));
  await p.keyboard.press('Escape'); await H.tick(p, 3); await p.waitForTimeout(400); await H.tick(p, 3); console.log('esc', JSON.stringify(await info()));
  await br.close(); })();
