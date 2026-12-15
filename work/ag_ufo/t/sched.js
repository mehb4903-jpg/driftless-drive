// the UFO schedule, the drops, the photo board and the night market are pure functions of the shared clock: the same on two pages; gaps 20-40 min, events 2-3 min;
// the market opens only after dark, with the same spot and prices on both pages
const H = require('./uh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const a = await H.open(br), b = await H.open(br);
  const sample = p => p.evaluate(t0 => { const U = window.__ufo, out = []; for (let i = 0; i < 400; i++) { const ms = t0 + i * 7 * 60000 + i * 1337; const e = U.ufAt(ms), n = U.ufNext(ms);
      out.push([e ? [e.k, e.a, e.b, e.x, e.z, e.drops.map(d => [d.s, d.p, d.x, d.z, d.t, d.v].join(',')).join(';')].join('|') : '-', n.k + ':' + n.a, U.nwBoard(ms).map(q => q.id + q.k + q.m).join(','),
        U.nmNight(ms), JSON.stringify(U.nmPrices(U.nmNight(ms))), (U.nmSpotOf(U.nmNight(ms)) || {}).nm]); }
    return out; }, H.VT0);
  const A = await sample(a), B = await sample(b); ok(JSON.stringify(A) === JSON.stringify(B), 'two pages agree on 400 sampled times (events, drops, board, prices, market spot)');
  const st = await a.evaluate(t0 => { const U = window.__ufo, k0 = Math.floor(t0 / U.UFP), ev = []; for (let k = k0; k < k0 + 300; k++) ev.push(U.ufEvent(k));
    const gaps = ev.slice(1).map((e, i) => (e.a - ev[i].a) / 60000), durs = ev.map(e => (e.b - e.a) / 60000), drops = ev.map(e => e.drops.length), vals = ev.flatMap(e => e.drops.map(d => d.v));
    const city = ev.filter(e => e.nm === 'downtown').length, ok3 = ev.every(e => e.drops.every(d => d.t >= e.a && d.t < e.b));
    return { gmin: Math.min(...gaps), gmax: Math.max(...gaps), dmin: Math.min(...durs), dmax: Math.max(...durs), nmin: Math.min(...drops), nmax: Math.max(...drops), vmin: Math.min(...vals), vmax: Math.max(...vals), city, ok3 }; }, H.VT0);
  console.log(JSON.stringify(st));
  ok(st.gmin >= 20 && st.gmax <= 40, 'events come 20-40 min apart', [st.gmin, st.gmax]);
  ok(st.dmin >= 2 && st.dmax <= 3, 'each lasts 2-3 min', [st.dmin, st.dmax]);
  ok(st.nmin >= 4 && st.nmax <= 5 && st.ok3, '4-5 drops per event, all during the event');
  ok(st.vmin >= 2000 && st.vmax <= 50000, 'artifact values within $2k-$50k', [st.vmin, st.vmax]);
  ok(st.city > 30 && st.city < 270, 'sites mix downtown junctions and the highway', st.city);
  // the same event on both pages, live: the saucer at the same place
  const e = await H.nextEv(a, H.VT0); for (const p of [a, b]) { await H.setT(p, e.a + 45000); await H.foot(p); await H.at(p, e.x + 60, e.z, Math.PI / 2); await H.tick(p, 4); }
  const sa = await a.evaluate(() => { const U = window.__ufo; return U.ufSaucer(U.UF.ev, window.__vt); }), sb = await b.evaluate(() => { const U = window.__ufo; return U.ufSaucer(U.UF.ev, window.__vt); });
  ok(sa && sb && Math.abs(sa.x - sb.x) < 0.01 && Math.abs(sa.z - sb.z) < 0.01 && sa.beam && sb.beam, 'both pages show the saucer at the same spot with the beam down', [sa, sb]);
  ok(await a.evaluate(() => window.__ufo.UF.saucer.visible && window.__ufo.UF.beam.visible), 'the saucer and beam meshes show');
  // presence carries nothing new
  ok(await a.evaluate(() => { const p = window.__myPres; return !p || !('uf' in p || 'nw' in p || 'nm' in p); }), 'no new presence keys');
  // market: open only at night; both pages agree
  for (const p of [a, b]) { await p.evaluate(() => window.__drive.setTod(0.5)); await H.tick(p, 2); }
  ok(!(await a.evaluate(() => window.__ufo.nmOpen())) && !(await b.evaluate(() => window.__ufo.nmOpen())), 'midday: the market is closed');
  for (const p of [a, b]) { await p.evaluate(() => window.__drive.setTod(0.72)); await H.tick(p, 2); } ok(!(await a.evaluate(() => window.__ufo.nmOpen())), 'dusk before dark (tod 0.72): still closed');
  for (const p of [a, b]) { await p.evaluate(() => window.__drive.setTod(0.0)); await H.tick(p, 2); } ok(await a.evaluate(() => window.__ufo.nmOpen()) && await b.evaluate(() => window.__ufo.nmOpen()), 'midnight: open on both');
  for (const p of [a, b]) { await p.evaluate(() => window.__drive.setTod(0.27)); await H.tick(p, 2); } ok(!(await a.evaluate(() => window.__ufo.nmOpen())), 'after dawn (tod 0.27): closed');
  const ph = await a.evaluate(() => { const U = window.__ufo, D = window.__drive, out = []; D.setTod(-1); for (let s = 0; s < 540; s += 5) { window.__vt = Math.floor(window.__vt / 540000) * 540000 + s * 1000; D.tick(1 / 30); out.push(U.nmOpen() ? 1 : 0); } return out; });
  const openS = ph.reduce((x, y) => x + y, 0) * 5; ok(openS >= 100 && openS <= 220 && ph[0] === 0 && ph[60] === 0, 'on the real clock it opens for one stretch of each 9 min day (' + openS + ' s)', openS);
  const pr = await a.evaluate(() => { const U = window.__ufo, n0 = U.nmNight(window.__vt), L = []; for (let n = n0; n < n0 + 50; n++) { const q = U.nmPrices(n); L.push(...Object.values(q).map(x => x.m)); } return [Math.min(...L), Math.max(...L), JSON.stringify(U.nmPrices(n0)) !== JSON.stringify(U.nmPrices(n0 + 1))]; });
  ok(pr[0] >= 1.2 && pr[1] <= 2 && pr[2], 'prices stay within x1.2-x2 and change from night to night', pr);
  ok(a.errs.length === 0 && b.errs.length === 0, 'no page errors', a.errs.concat(b.errs).slice(0, 3));
  await br.close(); H.done(); })();
