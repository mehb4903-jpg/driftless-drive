// save compatibility. (1) a v130 save (haul with fish and two charts, jobs, cash, written by the OLD page) loads in this build with no error; the charts are on
// the map, digging one pays as before; the fish sell as before; no dd-gal is written until the player acts. (2) the OLD v130 page with a dd-gal (from this
// build, and a junk one) in storage runs with no error and ignores it. (3) the presence key set is the same as v130's (no new field).
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br);
  const O = await H.pageIn(ctx, 'O', { file: H.OLD }); await H.clearKeys(O); await H.start(O, H.VT0); ok(await O.evaluate(() => !window.__gal && !!window.__gp), 'O runs v130 (no galleon block)');
  await O.evaluate(() => { localStorage.removeItem('dd-gal'); const J = window.__jobs, r = J.jbLoad(); r.rep.diving = 400; J.jbSave(); const H2 = window.__haul;
    H2.haulAdd({ k: 'map', t: 'chart', n: 'Treasure map #1', r: 4, val: 0, x: 900, z: -1800, w: 30000, sd: 7 }); H2.haulAdd({ k: 'map', t: 'chart', n: 'Treasure map #2', r: 4, val: 0, x: 910, z: -1810, w: 45000, sd: 8 });
    H2.haulAdd({ k: 'fish', t: 'cod', n: 'Cod', r: 1, val: 120, at: 0 }); H2.haulAdd({ k: 'fish', t: 'cod', n: 'Cod', r: 1, val: 80, at: 0 }); window.__drive.addCash(50000); });
  await O.waitForTimeout(200); const hv = await O.evaluate(() => localStorage.getItem('dd-haul')); await O.close();
  const p = await H.pageIn(ctx, 'A'); await H.start(p, H.VT0); await H.tick(p, 10);
  const s = await p.evaluate(() => ({ maps: window.__gal.fiMaps().length, list: window.__haul.haulList('map').length, fish: window.__haul.haulList('fish').length, cash: window.__drive.MONEY.v, gal: localStorage.getItem('dd-gal'), haul: localStorage.getItem('dd-haul') }));
  ok(s.maps === 2 && s.list === 2 && s.fish === 2 && s.cash === 50000 && s.gal === null && s.haul === hv, 'a v130 save loads: two charts on the map, two fish, $50,000; no dd-gal written; dd-haul unchanged', s);
  const id = await p.evaluate(() => window.__haul.haulList('map')[0].id); const c0 = await H.cash(p); const dg = await p.evaluate(id => window.__gal.fiDigPay(id), id); await H.tick(p, 2);
  ok(dg === 30000 && (await H.cash(p)) === c0 + 30000 && (await p.evaluate(() => window.__gal.fiMaps().length)) === 1, 'digging an unspent chart pays as before ($30,000)', dg);
  ok((await p.evaluate(id => window.__gal.fiDigPay(id), id)) === 0, 'the same chart cannot be dug twice');
  const c1 = await H.cash(p); const sold = await p.evaluate(() => window.__fish.fiSellAll('fish', 1, 'fish')); await H.tick(p, 2);
  ok(sold > 0 && (await H.cash(p)) === c1 + sold && (await p.evaluate(() => window.__haul.haulList('fish').length)) === 0, 'the fish sell as before ($' + sold + ')');
  await p.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(p, 3); ok(/rank 10/.test(await p.evaluate(() => document.getElementById('gnSec').textContent)), 'the Haul panel names what the galleon needs (diving rank 2 of 10 here)'); await p.evaluate(() => window.__haul.panel(false));
  const presN = await p.evaluate(() => Object.keys(window.__myPres || {}).sort());
  ok(p.errs.length === 0, 'no page errors on this build', p.errs.slice(0, 3)); await p.close();
  /* the OLD page with a dd-gal in storage */
  for (const v of [JSON.stringify({ cl: { id: 'F', at: 1, map: 'h1-x' }, done: ['F'], paid: ['c:F:0'], mu: ['h1-x'], rel: { id: 'gal-ab12', t: 0, n: 'x', at: 1, sd: 1 } }), '{junk', JSON.stringify({ cl: 5, paid: [{}], rel: '<b>' })]) {
    const q = await H.pageIn(ctx, 'O', { file: H.OLD }); await q.evaluate(v => localStorage.setItem('dd-gal', v), v); await q.reload();
    await q.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 120000 }); await H.start(q, H.VT0); await H.tick(q, 30);
    await q.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(q, 3); await q.evaluate(() => window.__haul.panel(false));
    ok(q.errs.length === 0 && (await q.evaluate(() => localStorage.getItem('dd-gal'))) === v, 'v130 with dd-gal ' + v.slice(0, 18) + '…: no error, left alone', q.errs.slice(0, 3)); await q.close(); }
  /* presence keys equal v130's */
  const o2 = await H.pageIn(ctx, 'O', { file: H.OLD }); await H.start(o2, H.VT0); await H.tick(o2, 10); const presO = await o2.evaluate(() => Object.keys(window.__myPres || {}).sort());
  ok(presO.length > 5 && JSON.stringify(presO) === JSON.stringify(presN), 'the presence key set is the same as v130\'s (' + presN.length + ' keys)', [presO, presN]);
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
