// schedule: the eruptions are a pure function of the shared clock, one per 3 h slot at minute 30..150 of it (1 h to 5 h apart, 8 a day). Over 4 weeks a
// page in another time zone and locale gets the same eruptions; the market's skEvents('erup', a, b) returns exactly the same times (one shared source:
// the V129 'erup' row is retuned and skEvTick wrapped), and Caldera Gold & Mining's signal jumps by +2.5 at each eruption tick and at no other erup tick.
// vcCur / vcNext / vcPhase are exact at the edges (rumble 10 min before, lava 4 min, cooling to 7 min, then the field until the next eruption).
// A round-trip on 2,000 CGM shares across an eruption loses money after the 1.5% fees (no scheduled pump).
const H = require('./vh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a');
  const q = await H.pageIn(await H.ctxNew(br, { ctx: { timezoneId: 'Pacific/Auckland', locale: 'de-DE' } }), 'q'); await H.start(q, H.VT0);
  const A = H.VT0, B = H.VT0 + 28 * 864e5;
  const wa = await p.evaluate(([a, b]) => window.__volc.vcWindows(a, b), [A, B]), wb = await q.evaluate(([a, b]) => window.__volc.vcWindows(a, b), [A, B]);
  ok(wa.length > 200 && JSON.stringify(wa) === JSON.stringify(wb), 'another time zone and locale: the same ' + wa.length + ' eruptions over 4 weeks');
  const chk = await p.evaluate(([a, b]) => { const V = window.__volc, K = window.__stock, ws = V.vcWindows(a, b), bad = [];
    const sk = K.skEvents('erup', a, b).map(e => e.t); if (JSON.stringify(sk) !== JSON.stringify(ws.map(e => e.a))) bad.push(['market', sk.length, ws.length, sk.slice(0, 3), ws.slice(0, 3).map(e => e.a)]);
    let gmin = 1e15, gmax = 0, perDay = {}; for (let i = 0; i < ws.length; i++) { const e = ws[i], m = (e.a - e.j * V.VCSLOT) / 60000; if (m < 30 || m > 150 || e.a % 60000) bad.push(['slot', e]);
      if (i) { const g = e.a - ws[i - 1].a; gmin = Math.min(gmin, g); gmax = Math.max(gmax, g); } const d = Math.floor(e.a / 864e5); perDay[d] = (perDay[d] || 0) + 1; }
    const E = K.SKEV.find(x => x.k === 'erup'); let sigBad = 0, sigN = 0; for (const e of ws.slice(0, 40)) { const k = e.a / 60000, s = K.skSig(k)[5], s0 = K.skSig(k - 1)[5], s1 = K.skSig(k + 1)[5]; sigN++;
      if (!(s - s0 >= 2.5 - 1e-9 || s - s1 >= 2.5 - 1e-9)) sigBad++; }
    const e3 = ws[5], ph = t => { const x = V.vcPhase(t); return x.ph + ':' + x.e.id; }, nx = t => V.vcNext(t).id, cur = t => V.vcCur(t).id;
    const edges = [cur(e3.a - 1) !== e3.id, cur(e3.a) === e3.id, nx(e3.a - 1) === e3.id, nx(e3.a) !== e3.id, ph(e3.a - V.VCRUM - 1).startsWith('open'), ph(e3.a - V.VCRUM).startsWith('rumble'), ph(e3.a) === 'erupt:' + e3.id,
      ph(e3.a + V.VCHOT - 1) === 'erupt:' + e3.id, ph(e3.a + V.VCHOT) === 'cool:' + e3.id, ph(e3.a + V.VCOPEN - 1) === 'cool:' + e3.id, /^(open|rumble):/.test(ph(e3.a + V.VCOPEN)) && ph(e3.a + V.VCOPEN).endsWith(e3.id)];
    return { bad, gmin: gmin / 60000, gmax: gmax / 60000, perDay: Object.values(perDay).slice(1, -1), sigBad, sigN, E: [E.L, E.p, E.s], edges };
  }, [A, B]);
  ok(chk.bad.length === 0, 'skEvents(\'erup\') returns exactly the volcano\'s eruptions; each at minute 30..150 of its 3 h slot', chk.bad.slice(0, 3));
  ok(chk.gmin >= 60 && chk.gmax <= 300 && chk.perDay.every(n => n >= 7 && n <= 9), 'eruptions ' + chk.gmin + ' to ' + chk.gmax + ' min apart, 7-9 a day (' + chk.perDay.slice(0, 7).join(',') + ')', chk);
  ok(chk.sigBad === 0 && chk.E[0] === 3 * 3600000 && chk.E[1] === 1 && chk.E[2] === 2.5, 'Caldera Gold & Mining\'s signal jumps +2.5 at each of ' + chk.sigN + ' eruptions (the market reacts to real eruptions)', chk);
  ok(chk.edges.every(Boolean), 'vcCur / vcNext / vcPhase are exact at the edges (rumble, lava, cooling, field)', chk.edges);
  const pump = await p.evaluate(([a, b]) => { const V = window.__volc, K = window.__stock, ws = V.vcWindows(a, b).slice(0, 80), rt = (k0, k1) => { const g = K.skPrices(k0)[5] * 2000, s = K.skPrices(k1)[5] * 2000; return s - K.skFee(s) - g - K.skFee(g); };
    let fx = 0, best = 0, base = 0; for (const e of ws) { const k = e.a / 60000; fx += rt(k - 1, k + 2); let hi = -1e9; for (let d = 0; d <= 30; d++) hi = Math.max(hi, rt(k - 1, k + d)); best += hi;
      const r = k + 47; let hb = -1e9; for (let d = 0; d <= 31; d++) hb = Math.max(hb, rt(r - 1, r + d)); base += hb; }
    return { fixed: Math.round(fx / ws.length), hindsight: Math.round(best / ws.length), hindsightNoEruption: Math.round(base / ws.length) }; }, [A, B]);
  console.log('CGM round trip on 2,000 shares, bought 1 min before an eruption:', JSON.stringify(pump));
  ok(pump.fixed < 0 && pump.hindsight - pump.hindsightNoEruption < 2700, 'buying 2,000 CGM a minute before each eruption and selling 2 min after loses after fees ($' + pump.fixed + ' a trip); even a hindsight-best exit gains only $' + (pump.hindsight - pump.hindsightNoEruption) + ' over the same trick at ordinary minutes', pump);
  ok(p.errs.length === 0 && q.errs.length === 0, 'no page errors', p.errs.concat(q.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
