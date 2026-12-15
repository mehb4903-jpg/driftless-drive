const H = require('./th.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.wipe(p); await H.own(p, 100000); await H.drive(p, ...H.SPOT);
  await p.evaluate(() => { const X = window.__truck, m = X.tmLoad(true); m.st = [100, 100, 100, 100]; X.tmSave(m); });
  const q = await p.context().newPage(); q.on('console', m => console.log('Q:', m.text())); await q.goto('file://' + H.FILE); await H.boot(q);
  console.log(await q.evaluate(() => [localStorage.getItem('dd-ftill'), localStorage.getItem('dd-truck')]));
  console.log(await q.evaluate(() => { const X = window.__truck; return [X.ftSale(0, 1, 1), JSON.stringify(X.tmLoad(true))]; }));
  console.log(await p.evaluate(() => localStorage.getItem('dd-ftill')));
  await br.close(); })();
