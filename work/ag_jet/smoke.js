// start screen + a few seconds of driving: no page errors
const H = require('./h');
(async () => {
  const br = await H.chromium.launch(); const p = await H.page(br);
  await p.waitForTimeout(1500); await p.screenshot({ path: H.path.join(H.OUT, 'smoke-start.png') });
  H.ok(await p.evaluate(() => !!document.getElementById('go')), 'start screen has the Start button');
  await H.start(p); await H.tick(p, 60);
  H.ok(await p.evaluate(() => window.__drive.CARS.some(c => c.id === 'sjet' && c.hidden && c.plane)), 'sjet is a hidden aircraft entry');
  H.ok(await p.evaluate(() => !document.querySelector('#car-sjet')), 'sjet is not in the garage');
  await H.shot(p, 'smoke-drive.png');
  H.ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 5));
  await br.close(); H.done();
})();
