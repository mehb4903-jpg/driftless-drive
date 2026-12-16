// save compatibility. (1) a v132 save (cash, haul, jobs, a Caldera Gold & Mining holding, written by the OLD page) loads in this build with no error; cash,
// haul and holding are as saved; no dd-volc is written until the player acts. (2) the OLD v132 page with a dd-volc (from this build, and junk ones) in
// storage runs with no error and leaves it alone. (3) this build with a junk dd-volc: no error, read as empty, nothing paid. (4) the presence key set
// equals v132's until the player mines.
const H = require('./vh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br);
  const O = await H.pageIn(ctx, 'O', { file: H.OLD }); await H.clearKeys(O); await H.start(O, H.VT0); ok(await O.evaluate(() => !window.__volc && !!window.__mech), 'O runs v132 (no volcano block)');
  await O.evaluate(() => { localStorage.removeItem('dd-volc'); const H2 = window.__haul; H2.haulAdd({ k: 'fish', t: 'cod', n: 'Cod', r: 1, val: 120, at: 0 }); window.__drive.addCash(50000); });
  await O.waitForTimeout(200); const sv = await O.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (/^dd-/.test(k)) o[k] = localStorage.getItem(k); } return o; }); await O.close();
  const p = await H.pageIn(ctx, 'A'); await H.start(p, H.VT0); await H.tick(p, 10);
  const s = await p.evaluate(() => ({ fish: window.__haul.haulList('fish').length, cash: window.__drive.MONEY.v, volc: localStorage.getItem('dd-volc'), haul: localStorage.getItem('dd-haul') }));
  ok(s.fish === 1 && s.cash === 50000 && s.volc === null && s.haul === sv['dd-haul'], 'a v132 save loads: the fish, $50,000; no dd-volc written; dd-haul unchanged', s);
  const e = await H.nextE(p, H.VT0 + 3600000); await H.setT(p, e.a + 8 * 60000); await H.tick(p, 5); await p.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(p, 3);
  const sec = await p.evaluate(() => document.getElementById('vcSec').textContent); await p.evaluate(() => window.__haul.panel(false)); await H.tick(p, 3);
  ok(/permit/i.test(sec) && (await p.evaluate(() => localStorage.getItem('dd-volc'))) === null, 'the Haul panel shows the volcano section; still no dd-volc written', sec.slice(0, 120));
  const presN = await p.evaluate(() => Object.keys(window.__myPres || {}).sort());
  ok(p.errs.length === 0, 'no page errors on this build', p.errs.slice(0, 3));
  /* this build with junk dd-volc */
  for (const v of ['{junk', JSON.stringify({ v: 9, pm: 5, ms: { x: 'y' }, raw: -5, lots: [['<b>', 1e9, 1e12, 0]], seen: 'z' }), JSON.stringify([1, 2]), 'null']) {
    await p.evaluate(v => { localStorage.setItem('dd-volc', v); const V = window.__volc.VC; V.mem = null; V.rdS = undefined; V.rdO = null; V.outS = undefined; V.secSig = ''; V.veinSig = ''; }, v); await H.tick(p, 3);
    await p.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(p, 3); await p.evaluate(() => window.__haul.panel(false));
    const r = await p.evaluate(() => { const V = window.__volc, R = V.vcRd(), G = V.gold(); return { raw: R.raw, lots: R.lots.length, pm: Object.keys(R.pm).length, ms: Object.keys(R.ms).length, g: G, out: V.vcOut() }; });
    ok(p.errs.length === 0 && r.raw === 0 && r.lots === 0 && r.pm === 0 && r.out === null, 'this build with dd-volc ' + v.slice(0, 18) + '…: no error, read as empty', [r, p.errs.slice(0, 2)]); }
  await p.close();
  /* the OLD page with a dd-volc in storage */
  for (const v of [JSON.stringify({ v: 1, pm: { '1': 1 }, ms: { '1': 3 }, raw: 120, rf: 0, lots: [['1:0', 60, 12000, 1]], won: 12000, fee: 15000, seen: 1, n: 1, log: [] }), '{junk', JSON.stringify({ pm: [{}], lots: '<b>' })]) {
    const q = await H.pageIn(ctx, 'O', { file: H.OLD }); await q.evaluate(v => localStorage.setItem('dd-volc', v), v); await q.reload();
    await q.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 120000 }); await H.start(q, H.VT0); await H.tick(q, 30);
    await q.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(q, 3); await q.evaluate(() => window.__haul.panel(false));
    ok(q.errs.length === 0 && (await q.evaluate(() => localStorage.getItem('dd-volc'))) === v, 'v132 with dd-volc ' + v.slice(0, 18) + '…: no error, left alone', q.errs.slice(0, 3)); await q.close(); }
  /* presence keys equal v132's */
  const o2 = await H.pageIn(ctx, 'O', { file: H.OLD }); await H.start(o2, H.VT0); await H.tick(o2, 10); const presO = await o2.evaluate(() => Object.keys(window.__myPres || {}).sort());
  ok(presO.length > 5 && JSON.stringify(presO) === JSON.stringify(presN), 'the presence key set is the same as v132\'s until the player mines (' + presN.length + ' keys)', [presO, presN]);
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
