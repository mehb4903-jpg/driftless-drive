// smoke: start screen, start, walk into the casino, no page errors; screenshot of the start screen
const H = require('./h.js'), ok = H.ok;
(async () => { const br = await H.browser(), p = await H.page(br);
  await p.waitForTimeout(1500); await p.screenshot({ path: H.path.join(H.OUT, 'shot_start.png') });
  ok(await p.evaluate(() => !!document.getElementById('cgA') && document.getElementById('cgA').offsetParent === null), '#cgA exists and is hidden at start');
  await H.start(p); await H.goTo(p, -24000 - 24, -126, 0); await H.tick(p, 10);
  const s = await H.st(p); ok(!s.err, 'no games error ' + s.err); ok(p.errs.length === 0, 'no page errors ' + p.errs.join('\n').slice(0, 800));
  ok(await p.evaluate(() => window.__games.CG.built), 'meshes built in the casino');
  await br.close(); H.done(); })();
