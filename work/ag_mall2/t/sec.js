// SafeHaus security against robbery (the owner's game decides; mlAnswer is the one decision point):
// - real 2-player raid on an alarmed unit: the owner is alerted while the robber is at the till; the robber must stay 12 s (not 8); one outcome, paid once
// - a 9 s stay at an alarmed till is refused (code 2)
// - guard: ~45% of raids stopped (code 4); alarm: ~30% scared off (code 5); refusals pay nothing, are written to the ledger, and put the shop on alert
//   (a retry with a new raid id inside 15 min gets code 1)
// - cut and cap: 25% / $6,000 without a safe, 10% / $2,500 with the floor safe
const H = require('./mh.js'), ok = H.ok;
const adv = (W, ms) => Promise.all(W.P.map(p => p.evaluate(ms => { window.__vt += ms; }, ms)));
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br); await W.add('a'); await W.add('b'); const [A, B] = ['a', 'b'].map(t => W.get(t));
  await H.setCash(A, 400000); await H.setCash(B, 5000);
  await A.evaluate(() => { const M = window.__mall2; M.mlUnitBuy('mall_u1', 'cafe'); M.mlUnitBuy('mall_u13', 'cafe'); M.mlSecBuy('mall_u13', 1); }); await adv(W, 4 * 3600000); await W.step(5, 0.1);
  // 1. a real raid on unit 13 (alarm)
  await H.atTill(A, 1, -14); await H.atTill(B, 1); await W.step(10, 0.1);
  const p0 = await B.evaluate(() => window.__mall2.ML.act && window.__mall2.ML.act.k); ok(p0 === 'rob', 'B gets the rob prompt at A\'s alarmed unit');
  await H.key(B, 'KeyF'); let al = -1, done1 = -1;
  for (let i = 0; i < 260; i++) { await W.step(1, 0.1);
    if (al < 0 && await A.evaluate(() => [...window.__mall2.ML.stay.values()].some(s => s.al))) al = i;
    if (await A.evaluate(() => window.__mall2.mlRd().ra.length > 0)) { done1 = i; break; } }
  const ra = await A.evaluate(() => window.__mall2.mlRd().ra), cb = await H.cash(B);
  ok(al >= 0 && al < 40, 'the owner is alerted within ' + ((al + 11) / 10) + ' s of the robber reaching the till');
  ok(done1 >= 115 && ra.length === 1 && [0, 5].includes(ra[0][3]), 'the robber had to stay 12 s (claim answered after ' + (done1 / 10) + ' s), code ' + ra[0][3], ra);
  await W.step(30, 0.1); const cb2 = await H.cash(B); await W.step(40, 0.1); const cb3 = await H.cash(B); ok(cb2 === 5000 + ra[0][4] && cb3 === cb2, 'B paid once: ' + ra[0][4] + ' (cash ' + cb + ' -> ' + cb2 + ' -> ' + cb3 + ')');
  // 2. direct decisions with fake peers
  const r = await A.evaluate(() => { const M = window.__mall2, ML = M.ML, now = window.__drive.NET.now(), out = {};
    const ask = (u, pid, rid, stayMs, clear) => { if (clear) { const R = M.mlRd(); R.cd = {}; M.mlWr(R); } ML.stay.set(pid + ':' + u, { in: now - stayMs, out: null, inside: true });
      M.mlAnswer({ m2: { id: pid }, name: 'T' }, { k: 'R', v: M.mlRd().id, r: rid, u }, now); const R = M.mlRd(), a = R.ra[R.ra.length - 1]; return { code: a[3], pay: a[4], take: a[6], rid: a[1], cd: (R.cd[u] || 0) > now }; };
    out.short = ask(1, 'zs01', 'q001', 9000, true);
    // guard on unit 1 only (no alarm): 400 raids by 400 raid ids
    M.mlSecBuy('mall_u1', 2); const pend0 = window.__biz.bzPending('mall_u1'); let n4 = 0, n0 = 0, pay4 = 0, led = 0, cov = 0;
    for (let i = 0; i < 400; i++) { const len0 = M.mlRd().ra.length; const a = ask(0, 'g' + ('00' + i.toString(36)).slice(-3), 'r' + ('00' + i.toString(36)).slice(-3), 13000, true); if (a.code === 4) { n4++; pay4 += a.pay; if (a.cd) cov++; } else if (a.code === 0 || a.code === 3) n0++; if (M.mlRd().ra.length >= Math.min(60, len0 + 1)) led++; }
    out.guard = { n4, n0, pay4, led, cov };
    // the retry after a refusal: same robber, new raid id, inside the cover -> code 1
    let ref = null; for (let i = 0; i < 50 && !ref; i++) { const a = ask(0, 'gzz1', 'x' + ('00' + i.toString(36)).slice(-3), 13000, true); if (a.code === 4) ref = a; }
    out.retry = ask(0, 'gzz1', 'y001', 13000, false);
    // alarm only on unit 13: 400 raids (12 s stays)
    let n5 = 0, m0 = 0, pay5 = 0; for (let i = 0; i < 400; i++) { const a = ask(1, 'h' + ('00' + i.toString(36)).slice(-3), 's' + ('00' + i.toString(36)).slice(-3), 13000, true); if (a.code === 5) { n5++; pay5 += a.pay; } else if (a.code === 0 || a.code === 3) m0++; }
    out.alarm = { n5, m0, pay5 };
    return out; });
  ok(r.short.code === 2 && r.short.pay === 0, 'a 9 s stay at an alarmed till is refused (code 2)', r.short);
  ok(r.guard.n4 > 140 && r.guard.n4 < 220 && r.guard.pay4 === 0 && r.guard.cov === r.guard.n4, 'guard: ' + r.guard.n4 + '/400 raids stopped (~45%), paid 0, each one put the shop on alert', r.guard);
  ok(r.guard.led === 400, 'every answer is written to the ledger', r.guard.led);
  ok(r.retry.code === 1, 'after the guard stopped a raid, the same robber retrying with a new raid id gets code 1 (on alert)', r.retry);
  ok(r.alarm.n5 > 90 && r.alarm.n5 < 150 && r.alarm.pay5 === 0, 'alarm: ' + r.alarm.n5 + '/400 raids scared off (~30%), paid 0', r.alarm);
  // 3. cut and cap: a rich till (test rate) on unit 1 (guard, no safe) and unit 13 (alarm, then + safe); raid ids picked to pass the guard/alarm
  const c = await A.evaluate(() => { const M = window.__mall2, ML = M.ML, B = window.__biz, out = {};
    const pick = (u, pid, sec) => { for (let i = 0; i < 300; i++) { const rid = 'c' + ('00' + i.toString(36)).slice(-3), h = (s => { let h = 2166136261; for (let j = 0; j < s.length; j++) { h ^= s.charCodeAt(j); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; });
        if ((sec & 2) && h(pid + rid + M.mlRd().id) < 0.45) continue; if ((sec & 1) && h(rid + pid) < 0.3) continue; return rid; } return null; };
    const ask = (u, pid, rid) => { const now = window.__drive.NET.now(), R0 = M.mlRd(); R0.cd = {}; M.mlWr(R0); ML.stay.set(pid + ':' + u, { in: now - 13000, out: null, inside: true });
      M.mlAnswer({ m2: { id: pid }, name: 'T' }, { k: 'R', v: M.mlRd().id, r: rid, u }, now); const R = M.mlRd(), a = R.ra[R.ra.length - 1]; return { code: a[3], take: a[6], pay: a[4] }; };
    for (const id of ['mall_u1', 'mall_u13']) { const d = B.BZ.defs.get(id); d._r0 = d.ratePerHr; d.ratePerHr = () => 20000; }
    return out; });
  await adv(W, 3 * 3600000); await W.step(3, 0.1);
  const c2 = await A.evaluate(() => { const M = window.__mall2, ML = M.ML, B = window.__biz;
    const h = s => { let h = 2166136261; for (let j = 0; j < s.length; j++) { h ^= s.charCodeAt(j); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
    const pick = (pid, sec) => { for (let i = 0; i < 300; i++) { const rid = 'c' + ('00' + i.toString(36)).slice(-3); if ((sec & 2) && h(pid + rid + M.mlRd().id) < 0.45) continue; if ((sec & 1) && h(rid + pid) < 0.3) continue; return rid; } return null; };
    const ask = (u, pid, sec) => { const now = window.__drive.NET.now(), R0 = M.mlRd(); R0.cd = {}; M.mlWr(R0); ML.stay.set(pid + ':' + u, { in: now - 13000, out: null, inside: true });
      const pend = B.bzPending(MLid[u]); M.mlAnswer({ m2: { id: pid }, name: 'T' }, { k: 'R', v: M.mlRd().id, r: pick(pid, sec), u }, now); const R = M.mlRd(), a = R.ra[R.ra.length - 1]; return { pend, code: a[3], take: a[6], pay: a[4], after: B.bzPending(MLid[u]) }; };
    const MLid = ['mall_u1', 'mall_u13'];
    const big = ask(0, 'cap1', 2), small = (() => { const R = M.mlRd(); return null; })();
    // a smaller till: restore unit 13's rate, so 25% is under the cap (alarm only, no safe yet)
    const d13 = B.BZ.defs.get('mall_u13');
    const a13 = ask(1, 'cap2', 1);
    M.mlSecBuy('mall_u13', 4); const s13 = ask(1, 'cap3', 1);
    for (const id of MLid) { const d = B.BZ.defs.get(id); d.ratePerHr = d._r0; }
    return { big, a13, s13 }; });
  ok(c2.big.code === 0 && c2.big.take === 6000 && c2.big.pay === 4800 && Math.abs(c2.big.pend - c2.big.after - 6000) <= 2, 'no safe, big till (' + c2.big.pend + '): the take is capped at $6,000 (robber gets $4,800)', c2.big);
  ok(c2.a13.code === 0 && c2.a13.take === 6000, 'unit 13 without a safe: capped at $6,000 too', c2.a13);
  ok(c2.s13.code === 0 && c2.s13.take === Math.min(2500, Math.floor(c2.s13.pend * 0.10)) && c2.s13.take === 2500, 'with the floor safe: 10% capped at $2,500 (' + c2.s13.pend + ' pending -> ' + c2.s13.take + ')', c2.s13);
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
