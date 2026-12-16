const H = require('./mh');
(async () => {
  const br = await H.chromium.launch();
  for (const file of [process.env.A, process.env.B]) for (const nb of [0, 6, 12]) {
    const p = await H.open(br, 'pr', { file, vp: { width: 568, height: 320 }, ctx: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.setCash(p, 100000); await H.foot(p); await H.tick(p, 4);
    await p.evaluate(n => { for (let i = 0; i < n; i++) window.__haul.haulAdd({ k: 'ufo', t: 'artifact', n: 'S' + i, r: 1, val: 100 }); window.__jobs.jbPanel(true); window.__jobs.jbPanel(false); document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyI', key: 'i', bubbles: true })); }, nb);
    await H.tick(p, 4); await p.waitForTimeout(300);
    const g = await p.evaluate(() => { const e = document.getElementById('fiPan'), r = e.getBoundingClientRect(), s = getComputedStyle(e); const L = [...e.querySelectorAll('li')]; return { open: !e.hidden, mh: s.maxHeight, oy: s.overflowY, ch: e.clientHeight, sh: e.scrollHeight, top: Math.round(r.top), bot: Math.round(r.bottom), ih: innerHeight, rows: L.length }; });
    console.log(file.split('/').pop(), 'bag', nb, JSON.stringify(g)); await p.context().close();
  }
  await br.close();
})();
