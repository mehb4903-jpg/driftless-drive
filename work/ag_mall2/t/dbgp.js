const H = require('./mh');
(async () => {
  const br = await H.chromium.launch();
  const p = await H.open(br, 'pr', { file: process.env.A, vp: { width: 568, height: 320 }, ctx: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
  await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.setCash(p, 100000); await H.foot(p); await H.tick(p, 4);
  await p.evaluate(() => { window.__dk = []; window.__jobs.jbPanel(true); });
  await H.tick(p, 2); await p.waitForTimeout(300);
  console.log('jobs open', JSON.stringify(await p.evaluate(() => window.__dk)));
  await p.evaluate(() => { window.__dk = []; window.__jobs.jbPanel(false); document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyI', key: 'i', bubbles: true })); });
  await H.tick(p, 4); await p.waitForTimeout(300);
  console.log('fi open', JSON.stringify(await p.evaluate(() => [window.__dk, document.documentElement.className, window.__drive.isTouch()])));
  await br.close();
})();
