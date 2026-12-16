// Loop of ag_fish/t/flow.js line 59-60 ("a fish landed with a full haul is let go") in one page.
// FILE=/abs/page.html [N=240] [SEED=1] node t/fishloop.js
// Each iteration: a new virtual clock (Date.now and NET.now, stepped across a 2 h weather block and many 540 s day cycles),
// a seeded Math.random (also used as FI.rnd), weather forced to sun on even iterations and natural on odd ones,
// then H.pier, fiStart, bobber, fiReelInit, prog 0.999, ten = cwin, 3 ticks. Tallies FI.res and logs every miss.
const H = require('../../ag_fish/t/fh.js');
const N = +process.env.N || 240, SEED = +process.env.SEED || 1, FIX = !!process.env.FIX;   // FIX=1: the flow.js fix (window phase 0, no surge) after fiReelInit
(async () => {
  const br = await H.chromium.launch(); const p = await H.open(br, { vt: 1.7e12 });
  await p.evaluate(() => { localStorage.removeItem('dd-haul'); });
  await p.evaluate(() => { for (let i = 0; i < 30; i++) window.__haul.haulAdd({ k: 'fish', t: 'perch', n: 'Pier Perch', r: 0, val: 60 }); });
  const n0 = (await H.haul(p)).items.length; console.log('haul slots', n0);
  await p.evaluate(() => { window.__dn0 = Date.now; Date.now = () => window.__vt; });   // Date.now follows the virtual clock from here on
  const tally = { full: 0, other: {}, none: 0 }, miss = [], byR = {};
  for (let i = 0; i < N; i++) {
    const vt = 1.7e12 + Math.round(i * (2 * 3600 * 1000) / N) + (i * 7919 % 540) * 1000;
    const pre = await p.evaluate(([vt, seed, i]) => {
      const X = window.__fish; X.fiStop(); X.FI.res = null; X.FI.st = 0; X.FI.fish = null;
      window.__vt = vt; let a = seed % 2147483647 || 1; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let k = 0; k < 5; k++) r();
      Math.random = r; X.FI.rnd = r; window.__wx.wxForce(i % 2 ? null : 'sun'); return 0;
    }, [vt, SEED * 100003 + i * 7 + 1, i]);
    await H.pier(p);
    const s0 = await p.evaluate((FIX) => { const X = window.__fish, D = window.__drive; X.fiStart(); X.FI.bx = D.P.x + 8; X.FI.bz = D.P.z; X.fiReelInit(); if (FIX) { X.FI.ph = 0; X.FI.surgeT = 9; } X.FI.prog = 0.999; X.FI.ten = X.FI.cwin;
      const F = X.FI, f = F.fish; return { r: f.r, sp: f.sp.id, hw: +F.hw.toFixed(4), amp: +F.amp.toFixed(3), spd: +F.spd.toFixed(3), ph: +F.ph.toFixed(3), surgeT: +F.surgeT.toFixed(2), ten: F.ten, cwin: F.cwin, rod: window.__haul.load().rod,
        wx: window.__wx && window.__wx.WX ? window.__wx.WX.k : null, wxk: (() => { try { return X.FI && window.__fish.fiWx ? window.__fish.fiWx() : null; } catch (e) { return null; } })(), busy: window.__biz && window.__biz.fiBusy ? window.__biz.fiBusy() : null,
        ml: window.__mall2 ? { pan: !!window.__mall2.ML.pan, raid: !!window.__mall2.ML.raid, act: window.__mall2.ML.act ? window.__mall2.ML.act.k : null } : null, foot: D.foot() }; }, FIX);
    const steps = [];
    for (let k = 0; k < 3; k++) { await H.tick(p, 1); steps.push(await p.evaluate(() => { const F = window.__fish.FI, D = window.__drive; return { st: F.st, ten: +F.ten.toFixed(4), cwin: +F.cwin.toFixed(4), prog: +(F.prog || 0).toFixed(4), d: +Math.hypot(D.P.x - F.ax, D.P.z - F.az).toFixed(2), res: F.res ? F.res.t.slice(0, 40) : null }; })); }
    const res = await p.evaluate(() => window.__fish.FI.res ? { ok: window.__fish.FI.res.ok, t: window.__fish.FI.res.t } : null);
    byR[s0.r] = byR[s0.r] || [0, 0]; byR[s0.r][0]++;
    if (res && !res.ok && /full/.test(res.t)) tally.full++;
    else { byR[s0.r][1]++; if (!res) tally.none++; else tally.other[res.t.slice(0, 30)] = (tally.other[res.t.slice(0, 30)] || 0) + 1; miss.push({ i, vt, s0, steps, res }); }
  }
  await p.evaluate(() => { window.__fish.fiStop(); });
  for (const m of miss) console.log('MISS', JSON.stringify(m));
  const errs = p.errs.length, fe = await p.evaluate(() => window.__fish.FI.errs);
  console.log('FILE', H.FILE, FIX ? '(FIX)' : ''); console.log('runs', N, 'let-go (pass)', tally.full, 'miss', miss.length, '(' + (100 * miss.length / N).toFixed(1) + '%)', 'no result', tally.none, 'other', JSON.stringify(tally.other));
  console.log('by rarity [runs, misses]', JSON.stringify(byR)); console.log('page errors', errs, 'fish frame errors', fe, errs ? p.errs.slice(0, 3) : '');
  await br.close();
})();
