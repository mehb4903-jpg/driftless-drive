// smoke: the page boots with the galleon block (window.__gal), no page errors; the Haul panel shows the galleon section in the bag and at Bait & Tackle
// (not at the fish market or the scrap buyer); the section names the next galleon storm; no new presence key; the dd-gal ledger starts empty and
// sanitizes; the galleon is hidden away from a galleon storm; the map draws with the galleon waters; window.__gal hooks for the lab and the volcano.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearGal(p);
  ok(await p.evaluate(() => !!(window.__gal && window.__gp && window.__stock && window.__haul)), 'the page has __gal (and the blocks before it)');
  await H.tick(p, 30, 0.1); ok(p.errs.length === 0, 'no page errors after boot', p.errs.slice(0, 3));
  const R0 = await H.rd(p); ok(R0.cl === null && R0.paid.length === 0 && R0.rel === null && R0.done.length === 0, 'an empty ledger', R0);
  for (const m of ['bag', 'tackle', 'fish', 'scrap']) { await p.evaluate(m => window.__haul.panel(true, m), m); await H.tick(p, 3); const s = await p.evaluate(() => { const e = document.getElementById('gnSec'); return e ? e.textContent : null; });
    if (m === 'bag' || m === 'tackle') ok(s && /Sunken galleon/.test(s) && /Next galleon storm in|THE GALLEON IS UP/.test(s) && /Salvage permit/.test(s), m + ': the galleon section is there', s);
    else ok(s === null, m + ': no galleon section', s);
    await p.evaluate(() => window.__haul.panel(false)); await H.tick(p, 2); }
  const pres = await p.evaluate(() => Object.keys(window.__myPres || {})); ok(pres.length > 5 && !pres.some(k => /^g[nl]/.test(k)) && (await p.evaluate(() => window.__presKeys)) <= 48, 'no new presence key (' + pres.length + ' keys sent)', pres);
  const w = await H.nextWin(p, H.VT0); ok(w && w.b - w.a >= 6 * 60000 && w.b - w.a <= 12 * 60000, 'a galleon storm is scheduled (' + new Date(w.a).toISOString() + ', ' + Math.round((w.b - w.a) / 60000) + ' min)', w);
  await H.setT(p, w.a - 120000); await H.tick(p, 3); ok(await p.evaluate(() => !window.__gal.GN.mesh.visible && !window.__gal.GN.box.visible), 'before the storm the galleon is hidden');
  await p.evaluate(() => { const D = window.__drive; D.toggleMap(); }); await H.tick(p, 3); await p.evaluate(() => { window.__drive.toggleMap(); }); await H.tick(p, 2); ok(p.errs.length === 0, 'the map draws', p.errs.slice(0, 2));
  await p.evaluate(() => localStorage.setItem('dd-gal', JSON.stringify({ cl: { id: '<x>', at: 'a' }, paid: ['c:F:9', 'p:!!', 5, 'c:F:1'], mu: [{}], rel: { id: 'nope', t: 'crown' }, seen: 'x', log: 'no' })));
  const Rg = await H.rd(p); ok(Rg.cl === null && Rg.paid.length === 1 && Rg.paid[0] === 'c:F:1' && Rg.rel === null && Rg.seen === 0 && Rg.mu.length === 0, 'a garbage dd-gal is sanitized', Rg);
  await H.clearGal(p); const hooks = await p.evaluate(() => { const G = window.__gal; return [typeof G.relic, typeof G.relicId, typeof G.gnWindows, G.relic(), G.relicId(), G.GNREL.length, G.gnWindows(Date.now(), Date.now() + 864e5).length]; });
  ok(hooks[0] === 'function' && hooks[1] === 'function' && hooks[3] === null && hooks[4] === null && hooks[5] === 6 && hooks[6] >= 1, 'hooks for the salvage lab and the volcano: relic(), relicId(), GNREL, gnWindows()', hooks);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
