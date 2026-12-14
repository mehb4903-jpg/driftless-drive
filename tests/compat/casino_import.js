// Casino single player + Import safety: Copy save never carries dd-casino / dd-casbet (device-local), Import never replays a casino escrow.
const { ck, newCtx, main, sleep, URL0 } = require('./common');
main(async b => {
  const ctx = await newCtx(b, { viewport: { width: 1000, height: 600 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL0, { timeout: 180000 }); await p.waitForSelector('#go', { timeout: 180000 });
  const solo = await p.evaluate(() => typeof __drive.casBack === 'function' && typeof __drive.casLoad === 'function');
  ck('casino hooks on __drive (casBack, casLoad)', solo);
  if (!solo) return;
  // an open hand: bet 100 already taken (cash 4900), seed chosen so the hand wins
  const seed = await p.evaluate(() => { const D = __drive; for (let s = 1; s < 5000; s++) { if (D.casBack('rl', s, 'R:100') > 100) return s; } });
  await p.evaluate(seed => { localStorage.setItem('dd-cash', '4900'); localStorage.setItem('dd-casbet', '100'); localStorage.setItem('dd-casino', JSON.stringify({ open: { t: 'rl1', s: 2, r: 7, seed, b: 100, a: 'R:100' }, paid: [] })); }, seed);
  // export while the hand is open: no casino keys
  await p.evaluate(() => { document.getElementById('impBtn').click(); }); await sleep(300);
  const exp = await p.evaluate(() => { const t = document.getElementById('impTxt'); t.value = ''; document.getElementById('impCopy').click(); return new Promise(r => setTimeout(() => r(t.value), 400)); });
  ck('Copy save holds no dd-casino / dd-casbet', exp.length > 2 && !/dd-cas(ino|bet)/.test(exp), exp.slice(0, 200));
  await p.evaluate(() => { window.__ddReload = true; }); await p.reload(); await p.waitForSelector('#go', { timeout: 150000 }); await sleep(800);
  const s1 = await p.evaluate(seed => { const D = __drive, back = D.casBack('rl', seed, 'R:100'), o = D.casLoad(); return { m: D.MONEY.v, back, open: o.open, paid: o.paid }; }, seed);
  ck('load settles the open hand once', s1.m === 4900 + s1.back && !s1.open && s1.paid.includes('rl1:7:' + seed), s1);
  // import an old save (pre-bet cash 4900... and one with the open hand smuggled in), 'add' mode
  const imp = async (obj, replace) => { await p.evaluate(({ obj, replace }) => { document.getElementById('impBtn').click(); document.getElementById('impTxt').value = JSON.stringify(obj); document.getElementById('impReplace').checked = replace; document.getElementById('impGo').click(); }, { obj, replace }); await sleep(1500); await p.waitForSelector('#go', { timeout: 150000 }); await sleep(800); };
  const evil = { 'dd-cash': '4900', 'dd-casino': JSON.stringify({ open: { t: 'rl1', s: 2, r: 7, seed, b: 100, a: 'R:100' }, paid: [] }), 'dd-casbet': '500' };
  await imp(evil, false);
  let s2 = await p.evaluate(() => ({ m: __drive.MONEY.v, cas: localStorage.getItem('dd-casino'), bet: localStorage.getItem('dd-casbet') }));
  ck("Import 'add' of an old save with an escrow: no re-award, dd-casino untouched", s2.m === s1.m && !JSON.parse(s2.cas).open && s2.bet === '100', s2);
  await imp(evil, true);
  s2 = await p.evaluate(() => ({ m: __drive.MONEY.v, cas: JSON.parse(localStorage.getItem('dd-casino')), bet: localStorage.getItem('dd-casbet') }));
  ck("Import 'replace': cash replaced as designed (4900), escrow NOT replayed, paid list kept", s2.m === 4900 && !s2.cas.open && s2.cas.paid.includes('rl1:7:' + seed) && s2.bet === '100', s2);
  await p.evaluate(() => { window.__ddReload = true; }); await p.reload(); await p.waitForSelector('#go', { timeout: 150000 }); await sleep(800);
  ck('reload after imports: still no payout', await p.evaluate(() => __drive.MONEY.v === 4900));
  ck('no page errors', errs.length === 0, errs);
});
