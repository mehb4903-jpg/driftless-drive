// save compatibility. (1) a v131 save (haul with a full artifact set and fish, cash, a car) loads in this build with no error; the set counts as before
// (ufHeld), no dd-mech is written until the player acts, dd-haul is unchanged. (2) the OLD v131 page with this build's keys in storage (a dd-mech with a
// kept crawler and drv, dd-unlock {crawler:1}, dd-car 'crawler', and junk) boots with no error, drives a known car and leaves the keys alone. (3) the
// presence key set is the same as v131's (no new field).
const H = require('./mk'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br);
  const O = await H.pageIn(ctx, 'O', { file: H.OLD }); await H.clearKeys(O); await H.start(O, H.VT0); ok(await O.evaluate(() => !window.__mech && !!window.__gal), 'O runs v131 (no crawler block)');
  await O.evaluate(() => { localStorage.removeItem('dd-mech'); const H2 = window.__haul; for (let i = 0; i < 5; i++) H2.haulAdd({ k: 'ufo', t: 'hull-' + i, n: 'Hull ' + i, r: i, val: 6000 + i, sd: 3, src: 'ufo' });
    H2.haulAdd({ k: 'fish', t: 'cod', n: 'Cod', r: 1, val: 120, at: 0 }); window.__drive.addCash(70000); });
  await O.waitForTimeout(200); const hv = await O.evaluate(() => localStorage.getItem('dd-haul')); const held0 = await O.evaluate(() => { const L = window.__haul.haulList('ufo'); return L.length; }); await O.close();
  const p = await H.pageIn(ctx, 'A'); await H.start(p, H.VT0); await H.tick(p, 10);
  const s = await p.evaluate(() => ({ held: window.__mech.ufHeld(2).size, set: window.__mech.cwSetFor(), fish: window.__haul.haulList('fish').length, cash: window.__drive.MONEY.v, mech: localStorage.getItem('dd-mech'), haul: localStorage.getItem('dd-haul'), car: window.__mech.D.car().id }));
  ok(held0 === 5 && s.held === 5 && s.set === 2 && s.fish === 1 && s.cash === 70000 && s.mech === null && s.haul === hv && s.car !== 'crawler', 'a v131 save loads: the hull set counts (5/5), one fish, $70,000; no dd-mech written; dd-haul unchanged', s);
  await p.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(p, 3); ok(/Hull Fragments 5\/5/.test(await p.evaluate(() => document.getElementById('cwSec').textContent)), 'the Haul panel shows the set ready (Hull Fragments 5/5)'); await p.evaluate(() => window.__haul.panel(false));
  const presN = await p.evaluate(() => Object.keys(window.__myPres || {}).sort());
  ok(p.errs.length === 0, 'no page errors on this build', p.errs.slice(0, 3)); await p.close();
  /* the OLD page with this build's keys */
  const good = JSON.stringify({ v: 1, used: ['h1-a', 'h2-b'], mk: { id: 'cw-abcdef', at: 1, set: 3, val: 120000, sd: 5, st: 'kept', how: 'keep', pay: 0 }, paid: ['a:cw-abcdef', 'k:cw-abcdef'], done: [], last: 0, seen: 1, fee: 60000, won: 0, n: 1, drv: 1, log: [] });
  for (const v of [good, '{junk', JSON.stringify({ mk: 5, paid: [{}], drv: '<b>' })]) {
    const q = await H.pageIn(ctx, 'O', { file: H.OLD }); await q.evaluate(v => { localStorage.setItem('dd-mech', v); localStorage.setItem('dd-unlock', JSON.stringify({ crawler: 1 })); localStorage.setItem('dd-car', 'crawler'); }, v); await q.reload();
    await q.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 120000 }); await H.start(q, H.VT0); await H.tick(q, 30);
    await q.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(q, 3); await q.evaluate(() => window.__haul.panel(false)); await q.evaluate(() => { window.__drive.toggleMap(); }); await H.tick(q, 2); await q.evaluate(() => { window.__drive.toggleMap(); });
    const r = await q.evaluate(() => ({ mech: localStorage.getItem('dd-mech'), name: document.querySelector('#hud') ? 1 : 0, ok: Number.isFinite(window.__drive.P.y) }));
    ok(q.errs.length === 0 && r.mech === v && r.ok, 'v131 with dd-mech ' + v.slice(0, 18) + '…, dd-unlock crawler and dd-car crawler: no error, drives a known car, dd-mech left alone', [q.errs.slice(0, 3), r]); await q.close(); }
  /* presence keys equal v131's */
  const o2 = await H.pageIn(ctx, 'O', { file: H.OLD }); await H.start(o2, H.VT0); await H.tick(o2, 10); const presO = await o2.evaluate(() => Object.keys(window.__myPres || {}).sort());
  ok(presO.length > 5 && JSON.stringify(presO) === JSON.stringify(presN), 'the presence key set is the same as v131\'s (' + presN.length + ' keys)', [presO, presN]);
  ok(o2.errs.length === 0, 'no page errors', o2.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
