// V114 dd-wreck (the daily wreck chests, $10,000 each) is DEVICE-LOCAL (never leaves the device): Copy save never carries it, Import ('add' or 'replace')
// never writes it (so it cannot re-open a chest already paid today), and the account-sync key list does not name it.
const { ck, newCtx, main, sleep, URL0 } = require('./common');
main(async b => {
  const ctx = await newCtx(b, { viewport: { width: 1000, height: 600 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL0, { timeout: 180000 }); await p.waitForSelector('#go', { timeout: 180000 });
  const day = await p.evaluate(() => Math.floor(Date.now() / 86400000));
  const paid = JSON.stringify({ d: day, g: [1, 1] });
  await p.evaluate(v => { localStorage.setItem('dd-cash', '5000'); localStorage.setItem('dd-wreck', v); }, paid);
  await p.evaluate(() => { document.getElementById('impBtn').click(); }); await sleep(300);
  const exp = await p.evaluate(() => { const t = document.getElementById('impTxt'); t.value = ''; document.getElementById('impCopy').click(); return new Promise(r => setTimeout(() => r(t.value), 400)); });
  ck('Copy save holds no dd-wreck', exp.length > 2 && !/dd-wreck/.test(exp), exp.slice(0, 160));
  const imp = async (obj, replace) => { await p.evaluate(({ obj, replace }) => { document.getElementById('impBtn').click(); document.getElementById('impTxt').value = JSON.stringify(obj); document.getElementById('impReplace').checked = replace; document.getElementById('impGo').click(); }, { obj, replace }); await sleep(1500); await p.waitForSelector('#go', { timeout: 150000 }); await sleep(800); };
  const evil = { 'dd-cash': '5000', 'dd-wreck': JSON.stringify({ d: day, g: [0, 0] }) };
  for (const replace of [false, true]) {
    await imp(evil, replace);
    const s = await p.evaluate(() => ({ ls: localStorage.getItem('dd-wreck'), g: __drive.OCLOOT ? __drive.OCLOOT.g.slice() : null }));
    ck(`Import '${replace ? 'replace' : 'add'}' with dd-wreck: chests stay emptied (no re-award)`, s.ls === paid && s.g && s.g[0] === 1 && s.g[1] === 1, s);
  }
  // account sync (Firebase module): its KEYS list must not name dd-wreck (static check of the served source)
  const src = await p.evaluate(() => fetch(location.href).then(r => r.text()));
  const keyLines = src.split('\n').filter(l => /KEYS = \[\.\.\.SETS/.test(l));
  ck('Import and account KEYS lists (2) exclude dd-wreck', keyLines.length === 2 && keyLines.every(l => !/dd-wreck/.test(l)), keyLines.map(l => l.slice(0, 80)));
  ck('dd-wreck device-only comment in both modules', (src.match(/dd-wreck \(V114[^\n]*DEVICE-LOCAL/g) || []).length === 2);
  ck('no page errors', errs.length === 0, errs);
});
