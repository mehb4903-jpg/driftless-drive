const H = require('../../ag_mall2/t/mh');
(async () => { const br = await H.chromium.launch();
  for (const file of [H.FILE, H.OLD]) {
    const p = await H.open(br, 'x', { file, vp: { width: 568, height: 320 }, ctx: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.setCash(p, 100000); await H.foot(p); await H.tick(p, 4);
    await p.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyI', key: 'i', bubbles: true }))); await H.tick(p, 2);
    console.log(file.split('/').slice(-2).join('/'), JSON.stringify(await p.evaluate(() => { const e = document.getElementById('fiPan'), s = getComputedStyle(e);
      return { hid: e.hidden, ov: s.overflowY, sh: e.scrollHeight, ch: e.clientHeight, disp: s.display, kids: [...e.children].map(c => c.tagName + '.' + c.className + ':' + getComputedStyle(c).overflowY + ':' + c.scrollHeight + '/' + c.clientHeight) }; })));
    await p.context().close(); }
  await br.close(); })();
