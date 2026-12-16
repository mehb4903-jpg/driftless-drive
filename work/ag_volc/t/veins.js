// veins: seeded by the eruption and the static terrain only, so two pages (another time zone, another session, one with a crater blasted and different
// weather) get the same flows and the same six veins with the same yields, over 30 eruptions. Flows run downhill from the crater 60-280 m; veins sit on
// dry ground on a flow (four at the toes, two halfway), at least 8 m apart, within 330 m of the summit; 6.0-16.0 oz each. The yield is the same on both
// pages at the same time, halves every 45 min after the veins open, floors at 30%, and is $2,000/oz. A full eruption is worth $72k-$192k fresh.
const H = require('./vh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a');
  const q = await H.pageIn(await H.ctxNew(br, { ctx: { timezoneId: 'America/Denver', locale: 'fr-FR' } }), 'q'); await H.start(q, H.VT0 + 5 * 3600000);
  await q.evaluate(() => { if (window.__wx) window.__wx.wxForce('storm'); });
  const A = H.VT0, B = H.VT0 + 4 * 864e5;
  const dump = pg => pg.evaluate(([a, b]) => { const V = window.__volc; return V.vcWindows(a, b).slice(0, 30).map(e => { const F = V.vcFlows(e); return { id: e.id, fl: F.flows.map(f => [f.L, f.P.length, f.P[f.P.length - 1][0].toFixed(3)]),
    v: F.veins.map(v => [v.x.toFixed(3), v.z.toFixed(3), v.y.toFixed(3), v.oz, V.vcYield(e, v.i, e.a + 7 * 60000 + 30 * 60000).pay]) }; }); }, [A, B]);
  const da = await dump(p), db = await dump(q); ok(da.length === 30 && JSON.stringify(da) === JSON.stringify(db), 'two pages (other zone, locale, weather, clock) get the same flows, veins and yields for 30 eruptions');
  const chk = await p.evaluate(([a, b]) => { const V = window.__volc, Q = window.__mall2.probe, S = V.vcSite(), bad = []; let lo = 1e9, hi = 0, tot = [];
    for (const e of V.vcWindows(a, b).slice(0, 30)) { const F = V.vcFlows(e); let sum = 0;
      for (const f of F.flows) { if (f.L < 60 || f.L > 290) bad.push(['len', e.id, f.f, f.L]); const h0 = Q.terrainH(f.P[0][0], f.P[0][1], 5), h1 = Q.terrainH(f.P[f.P.length - 1][0], f.P[f.P.length - 1][1], 5); if (!(h1 < h0 - 15)) bad.push(['downhill', e.id, f.f, h0, h1]); }
      for (const v of F.veins) { const h = Q.terrainH(v.x, v.z, 5), d = Math.hypot(v.x - S.x, v.z - S.z); if (h < 1.5 || Math.abs(h - v.y) > 1e-6 || d > 330) bad.push(['spot', e.id, v.i, h, d]);
        const fl = F.flows[v.f], q2 = V.vcAlong(fl, v.s); if (Math.hypot(q2[0] - v.x, q2[1] - v.z) > 1e-6) bad.push(['onflow', e.id, v.i]);
        if (v.oz < 60 || v.oz > 160) bad.push(['oz', v.oz]); sum += v.oz * V.VCOZ / 10; lo = Math.min(lo, v.oz); hi = Math.max(hi, v.oz);
        for (const w of F.veins) if (w.i > v.i && Math.hypot(w.x - v.x, w.z - v.z) < 8) bad.push(['close', e.id, v.i, w.i]); }
      tot.push(sum); }
    const e = V.vcWindows(a, b)[2], o = e.a + V.VCOPEN, y = t => V.vcYield(e, 0, t), v0 = V.vcFlows(e).veins[0];
    const dec = [y(o).pay === v0.oz * 200, y(o + 45 * 60000).oz === Math.round(v0.oz * 0.5), y(o + 90 * 60000).oz === Math.round(v0.oz * 0.25 < 0.3 * v0.oz ? v0.oz * 0.3 : v0.oz * 0.25), y(o + 5 * 3600000).oz === Math.round(v0.oz * 0.3), y(o + 10 * 60000).pay < y(o).pay];
    return { bad, lo, hi, min: Math.min(...tot), max: Math.max(...tot), avg: Math.round(tot.reduce((s, x) => s + x, 0) / tot.length), dec }; }, [A, B]);
  ok(chk.bad.length === 0, 'flows run 60-290 m downhill from the crater; veins sit on their flow, on dry ground, apart, within 330 m', chk.bad.slice(0, 4));
  ok(chk.lo >= 60 && chk.hi <= 160 && chk.min >= 72000 && chk.max <= 192000, 'veins hold ' + chk.lo / 10 + '-' + chk.hi / 10 + ' oz; a fresh eruption is worth $' + chk.min + '-$' + chk.max + ' (avg $' + chk.avg + ')', chk);
  ok(chk.dec.every(Boolean), 'the yield is $2,000/oz, halves every 45 min after the veins open and floors at 30%', chk.dec);
  ok(p.errs.length === 0 && q.errs.length === 0, 'no page errors', p.errs.concat(q.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
