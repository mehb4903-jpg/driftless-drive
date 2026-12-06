// Import / Copy save keep the dd-xam refund flags (pr, cr) paid once (keepPaid), whatever save is imported.
const { ck, newCtx, main, sleep, URL0 } = require('./common');
main(async b => {
  const ctx = await newCtx(b, { viewport: { width: 1000, height: 600 } }); const errs = [];
  // a pre-V92 player: 3 coil packs, no flags yet
  await ctx.addInitScript(() => { try { if (!localStorage.getItem('__s')) { localStorage.setItem('__s', '1'); localStorage.setItem('dd-cash', '1000'); localStorage.setItem('dd-guns', '[1]'); localStorage.setItem('dd-xam', '{"duck":0,"coil":3,"globe":0}'); } } catch (e) {} });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const ls = k => p.evaluate(k => localStorage.getItem(k), k); const xam = async () => JSON.parse(await ls('dd-xam'));
  await p.goto(URL0, { timeout: 180000 }); await p.waitForSelector('#go', { timeout: 150000 }); await sleep(1500);
  let x = await xam(), c = await ls('dd-cash'); ck('V92 coil refund pays once on load: 3 x $300', c === '1900' && x.coil === 0 && x.cr === 1 && x.pr === 1, { c, x });
  await p.reload({ timeout: 150000 }); await p.waitForSelector('#go', { timeout: 150000 }); await sleep(1000);
  ck('a reload does not pay again', (await ls('dd-cash')) === '1900');
  const old = { 'dd-xam': { duck: 6, coil: 5, globe: 0 }, 'dd-cash': '1500' };
  await p.click('#impBtn'); await p.fill('#impTxt', JSON.stringify(old)); await p.click('#impGo', { noWaitAfter: true }); await sleep(4000); await p.waitForSelector('#go', { timeout: 150000 }); await sleep(1500);
  x = await xam(); c = await ls('dd-cash'); ck('Import (add) of an older save with coil 5 and no flags: flags stay 1, coil cleared, no second refund', c === '1900' && x.coil === 0 && x.cr === 1 && x.pr === 1 && x.duck === 6, { c, x });
  await p.click('#impBtn'); await p.fill('#impTxt', JSON.stringify({ 'dd-xam': { duck: 1, coil: 7, globe: 0, pr: 0, cr: 0 }, 'dd-cash': '800' })); await p.evaluate(() => { document.getElementById('impReplace').checked = true; }); await p.click('#impGo', { noWaitAfter: true }); await sleep(4000); await p.waitForSelector('#go', { timeout: 150000 }); await sleep(1500);
  x = await xam(); c = await ls('dd-cash'); ck('Import (replace) with pr 0 / cr 0 and coil 7: flags cannot be reset, no refund (cash = imported 800)', c === '800' && x.coil === 0 && x.cr === 1 && x.pr === 1, { c, x });
  await p.click('#impBtn'); await p.click('#impCopy'); await sleep(500); const copied = await p.evaluate(() => document.getElementById('impTxt').value || '');
  ck('Copy my save carries the flags', /"cr\\?":1/.test(copied) || (() => { try { const o = JSON.parse(copied)['dd-xam']; return (typeof o === 'string' ? JSON.parse(o) : o).cr === 1; } catch (e) { return false; } })(), copied.slice(0, 200));
  ck('no page errors', errs.length === 0, errs);
});
