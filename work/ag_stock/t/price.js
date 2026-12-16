// the shared price: two pages with the same mocked Date.now give identical prices (now and the 90-tick series); a later clock differs;
// wxForce does not change the price (fresh page, caches cleared, a time inside a SCHEDULED storm, forced sun vs forced storm vs natural);
// event direction from the schedule: across a scheduled storm Coast Insurance's event term falls and Velocity Motors' rises; a seeded pile-up
// lifts the dealer's term; a UFO slot lowers the insurer's; bounds over 30 days; a 90-day threshold strategy at the cap (balance number for the report);
// the block's text has no 'Rampage' / 'Chaos Coast'.
const H = require('./sh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch();
  const A = await H.open(br, 'A'), B = await H.open(br, 'B', { vt: H.VT0 });
  const snap = p => p.evaluate(() => { const K = window.__stock, k = K.skTick(Date.now()); K.SK.pc.clear(); K.SK.sc.clear(); return { k, p: K.skPrices(k), s: K.SKCO.map(c => K.skSeries(c.i, k)) }; });
  for (const vt of [H.VT0, H.VT0 + 3 * H.HR + 17 * 60000, 1797390090000]) { await H.setT(A, vt); await H.setT(B, vt); const a = await snap(A), b = await snap(B);
    ok(JSON.stringify(a) === JSON.stringify(b), 'two pages, same clock ' + vt + ': identical prices and series ' + JSON.stringify(a.p)); }
  { await H.setT(A, H.VT0 + 3600000); const a = await snap(A); await H.setT(B, H.VT0); const b = await snap(B); ok(JSON.stringify(a.p) !== JSON.stringify(b.p), 'an hour later the prices differ', [a.p, b.p]); }
  // find a scheduled storm and a scheduled sun spell
  const sp = await A.evaluate(t0 => { const W = window.__wx; let st = null, su = null; for (let t = t0; t < t0 + 30 * 86400000 && !(st && su); t += 60000) { const s = W.wxSpell(t); if (!st && s.k === 'storm' && s.b - s.a >= 8 * 60000 && s.prev !== 'storm') st = s; if (!su && s.k === 'sun' && s.prev === 'sun') su = s; } return { st }; }, H.VT0);
  ok(!!sp.st, 'a scheduled storm found ' + JSON.stringify(sp.st));
  const mid = sp.st.a + Math.floor((sp.st.b - sp.st.a) * 0.8);
  const forceRes = await A.evaluate(([mid]) => { const K = window.__stock, W = window.__wx, out = {}; window.__vt = mid; const k = K.skTick(mid);
    for (const f of [null, 'sun', 'storm', 'heat']) { W.wxForce(f); K.SK.pc.clear(); K.SK.sc.clear(); out[f || 'natural'] = K.skPrices(k).join(','); } W.wxForce('sun'); return out; }, [mid]);
  ok(new Set(Object.values(forceRes)).size === 1, 'wxForce(null/sun/storm/heat) inside a scheduled storm: the same price ' + forceRes.natural, forceRes);
  const b2 = await B.evaluate(([mid]) => { const K = window.__stock; window.__vt = mid; window.__wx.wxForce('storm'); K.SK.pc.clear(); K.SK.sc.clear(); return K.skPrices(K.skTick(mid)).join(','); }, [mid]);
  ok(b2 === forceRes.natural, 'another page with a forced storm agrees', [b2]);
  // direction across the storm
  const dir = await A.evaluate(([a, b]) => { const K = window.__stock, ka = K.skTick(a) - 1, kb = K.skTick(b) - 1, ea = K.skEvTerm(ka), eb = K.skEvTerm(kb); return { ea, eb, sig: K.skSig(K.skTick(a) + 2) }; }, [sp.st.a, sp.st.b]);
  ok(dir.eb[4] < dir.ea[4] - 2, 'across the storm Coast Insurance\'s event term falls (' + dir.ea[4].toFixed(2) + ' -> ' + dir.eb[4].toFixed(2) + ')', dir);
  ok(dir.eb[0] > dir.ea[0] + 1, 'and Velocity Motors\' rises (crash weather) (' + dir.ea[0].toFixed(2) + ' -> ' + dir.eb[0].toFixed(2) + ')');
  ok(dir.eb[3] > dir.ea[3], 'and oil\'s rises (rigs shut)');
  const ev = await A.evaluate(t0 => { const K = window.__stock, out = {}; for (const kind of ['pile', 'jack', 'rob', 'lift', 'trem', 'erup']) { const L = K.skEvents(kind, t0, t0 + 3 * 86400000); if (!L.length) continue; const k = L[0].t / 60000; const s = K.skSig(k), s0 = K.skSig(k - 1);
    out[kind] = { n: L.length, c: L[0].c, d: s[L[0].c] - s0[L[0].c] }; } return out; }, H.VT0);
  console.log('events over 3 days', JSON.stringify(ev));
  ok(ev.pile && ev.pile.d >= 3.5 && ev.pile.c === 0, 'a seeded pile-up lifts the dealer\'s signal', ev.pile);
  ok(ev.jack && ev.jack.d <= -3.5 && ev.jack.c === 1, 'a seeded jackpot lowers the casino\'s', ev.jack);
  ok(ev.rob && ev.rob.d <= -3.5 && ev.lift && ev.lift.d <= -0.5 && ev.rob.c === 2, 'mall robberies and shoplifting waves lower the mall\'s', [ev.rob, ev.lift]);
  ok(ev.trem && ev.trem.d >= 3.5 && ev.trem.c === 5 && ev.erup, 'volcano tremors / venting move gold', [ev.trem, ev.erup]);
  const uf = await A.evaluate(t0 => { const U = window.__ufo, K = window.__stock; const e = U.ufEvent(Math.floor(t0 / U.UFP) + 1), k = Math.floor((e.a + 30000) / 60000) + 1; return { on: U.ufOn(e, k * 60000 + 30000), d: K.skSig(k)[4] - (K.SKWX[window.__wx.wxAt(k * 60000 + 30000)] || [0, 0, 0, 0, 0])[4] }; }, H.VT0);
  ok(uf.on && Math.abs(uf.d + 0.3) < 1e-9, 'a scheduled UFO visit is a claim on Coast Insurance', uf);
  // bounds and a 90-day threshold strategy (buy 2,000 at <= 0.85 p0, sell at >= 1.15 p0, fees in)
  const sim = await A.evaluate(t0 => { const K = window.__stock, k0 = Math.floor(t0 / 60000), days = 90, out = { lo: K.SKCO.map(() => 1e9), hi: K.SKCO.map(() => 0), pnl: 0, trips: 0, maxPos: 0 };
    const pos = K.SKCO.map(() => 0), basis = K.SKCO.map(() => 0);
    for (let k = k0; k < k0 + days * 1440; k += 5) { const p = K.skPrices(k); K.SKCO.forEach((c, i) => { const v = p[i]; out.lo[i] = Math.min(out.lo[i], v / c.p0); out.hi[i] = Math.max(out.hi[i], v / c.p0);
      if (!pos[i] && v <= c.p0 * 0.85) { const g = v * 2000; pos[i] = 2000; basis[i] = Math.ceil(g + K.skFee(g)); }
      else if (pos[i] && v >= c.p0 * 1.15) { const g = v * 2000; out.pnl += Math.floor(g) - K.skFee(g) - basis[i]; pos[i] = 0; out.trips++; } });
      out.maxPos = Math.max(out.maxPos, K.SKCO.reduce((a, c, i) => a + pos[i] * p[i], 0)); }
    out.perWeek = Math.round(out.pnl / (days / 7)); return out; }, H.VT0);
  console.log('90-day sim', JSON.stringify(sim));
  ok(sim.lo.every(x => x >= 0.4 - 1e-9) && sim.hi.every(x => x <= 2.6 + 1e-9), 'prices stay within 0.4x..2.6x of base over 90 days', [sim.lo, sim.hi]);
  ok(sim.maxPos < 2e6, 'largest position at the cap ' + Math.round(sim.maxPos) + ' (far under the 1e9 cash cap)');
  const src = H.fs.readFileSync(H.path.join(__dirname, '../src/stock.js'), 'utf8'); ok(!/rampage|chaos coast/i.test(src), 'no "Rampage" or "Chaos Coast" anywhere in the block');
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3));
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
