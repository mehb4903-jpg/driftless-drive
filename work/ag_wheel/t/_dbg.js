const H = require('./h.js');
(async () => { const br = await H.browser(); const p = await H.page(br); await H.start(p);
  await p.evaluate(() => { const D = window.__drive; D.MONEY.v = 45000; D.teleport(D.MALLI.x, D.MALLI.z - 101.6, 0); for (let i = 0; i < 5; i++) D.tick(1/30); D.wheelSpin(); for (let i = 0; i < 30; i++) D.tick(1/30); });
  console.log(await p.evaluate(() => localStorage.getItem('dd-wheel')));
  await p.reload(); await new Promise(r => setTimeout(r, 15000));
  console.log(await p.evaluate(() => [!!window.__drive, typeof window.__drive])); console.log(p.errs.slice(0, 5));
  await br.close(); })();
