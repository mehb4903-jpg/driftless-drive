// salvage (depth bands, oxygen, tanks), storm beach crates, the daily fragment on two pages, 4 fragments -> a dig that pays once, storm/rod odds
const H = require('./fh.js'), ok = H.ok;
const reload = async p => { await p.reload(); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 }); await H.start(p, 1.7e12); await p.evaluate(() => { window.__wx.wxForce('sun'); window.__drive.setAuto(false); }); await H.tick(p, 3); };
(async () => {
  const br = await H.chromium.launch();
  // ── odds (pure functions) ──
  let p = await H.open(br, { vt: 1.7e12 });
  const odds = await p.evaluate(() => { const X = window.__fish; let s = 12345; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const run = c => { const r = [0, 0, 0, 0, 0], sp = {}; let v = 0; for (let i = 0; i < 20000; i++) { const q = X.fiRoll(c, rnd); r[q.r]++; sp[q.sp.id] = (sp[q.sp.id] || 0) + 1; v += q.val; } return { r, sp, v: v / 20000 }; };
    return { sun: run({ rod: 0, wx: 'sun', night: 0 }), storm: run({ rod: 0, wx: 'storm', night: 0 }), night: run({ rod: 0, wx: 'sun', night: 1 }), rod4: run({ rod: 4, wx: 'sun', night: 0 }), vals: X.FISH.map(f => f.v), salv: [0, 1, 2, 3].map(b => { let t = 0; for (let i = 0; i < 4000; i++) t += X.fiSalvRoll(b, rnd, 1).val; return t / 4000; }) }; });
  const rare = o => (o.r[2] + o.r[3] + o.r[4]) / 20000;
  console.log('rarity sun', odds.sun.r, 'storm', odds.storm.r, 'night', odds.night.r, 'rod4', odds.rod4.r, 'avg $', Math.round(odds.sun.v), Math.round(odds.storm.v), 'salvage avg by band', odds.salv.map(Math.round));
  ok(rare(odds.storm) > 2 * rare(odds.sun), 'storms more than double rare+ odds', [rare(odds.sun), rare(odds.storm)]);
  ok(odds.storm.r[4] > 4 * Math.max(1, odds.sun.r[4]), 'storms raise legendary odds a lot', [odds.sun.r[4], odds.storm.r[4]]);
  ok(!odds.sun.sp.seel && odds.storm.sp.seel > 0, 'the Stormcaller Eel only bites in a storm', [odds.sun.sp.seel, odds.storm.sp.seel]);
  ok((odds.storm.sp.tjack || 0) > 2 * (odds.sun.sp.tjack || 0), 'Thunderjacks come out in storms', [odds.sun.sp.tjack, odds.storm.sp.tjack]);
  ok((odds.night.sp.ribbon || 0) > 2 * (odds.sun.sp.ribbon || 0) && rare(odds.night) > rare(odds.sun), 'night shifts the odds a bit (Neon Ribbonfish)', [odds.sun.sp.ribbon, odds.night.sp.ribbon]);
  ok(rare(odds.rod4) > 1.5 * rare(odds.sun), 'the best rod raises rare+ odds', [rare(odds.sun), rare(odds.rod4)]);
  ok(odds.vals.length === 15 && Math.min(...odds.vals.map(v => v[0])) === 50 && Math.max(...odds.vals.map(v => v[1])) === 25000, '15 species, $50 to $25k');
  ok(odds.salv[0] < odds.salv[1] && odds.salv[1] < odds.salv[2] && odds.salv[2] < odds.salv[3] && odds.salv[0] >= 500 && odds.salv[3] <= 20000, 'deeper salvage is worth more', odds.salv.map(Math.round));
  // ── oxygen: base lungs, then a deep run-out; the tank changes it ──
  await p.evaluate(() => { const o = window.__haul.load(); o.tank = 0; window.__haul.save(); });
  const deep = await p.evaluate(() => { const D = window.__drive, w = D.OC.wrecks.find(q => !q.lake); return { x: w.x + 25, z: w.z + 25 }; });
  await H.foot(p); await H.at(p, deep.x, deep.z, 0);
  await p.evaluate(() => { const D = window.__drive; D.P.y = -40; D.OC.dive = true; }); await H.tick(p, 10);
  const a0 = await p.evaluate(() => { const D = window.__drive; return { air: D.OC.air, max: D.OC.AIRMAX, under: D.OC.under, y: D.P.y, dep: document.getElementById('fiDep').textContent, low: document.getElementById('fiDep').classList.contains('low') }; });
  ok(a0.under && a0.max === 30 && a0.y < -30, 'diving deep on lungs only (air 30 s)', a0);
  ok(/Depth \d+ m \/ 30/.test(a0.dep) && a0.low, 'the air HUD shows depth against the 30 m limit, in red', a0);
  await H.shot(p, 'world-deep.png');
  await H.tick(p, 60); const a1 = await p.evaluate(() => window.__drive.OC.air); ok(a0.air - a1 > 3.5 && a0.air - a1 < 4.5, 'below the limit air goes twice as fast (2 s in, ~4 s gone)', [a0.air, a1]);
  for (let i = 0; i < 30 && (await p.evaluate(() => window.__drive.OC.swim)); i++) await H.tick(p, 30);
  const wash = await p.evaluate(() => { const D = window.__drive; return { swim: D.OC.swim, y: D.P.y, air: D.OC.air, g: D.groundAt(D.P.x, D.P.z, 100) }; });
  ok(!wash.swim && wash.y > 0 && wash.air === 30, 'out of air: you black out and wash ashore', wash);
  await p.evaluate(() => { const o = window.__haul.load(); o.tank = 3; window.__haul.save(); }); await H.at(p, deep.x, deep.z, 0); await p.evaluate(() => { const D = window.__drive; D.P.y = -40; D.OC.dive = true; }); await H.tick(p, 10);
  await p.evaluate(() => { window.__drive.OC.air = window.__drive.OC.AIRMAX; }); await H.tick(p, 60); const a2 = await p.evaluate(() => ({ air: window.__drive.OC.air, max: window.__drive.OC.AIRMAX, dep: document.getElementById('fiDep').textContent }));
  ok(a2.max === 150 && 150 - a2.air > 1.6 && 150 - a2.air < 2.4 && /\/ 90/.test(a2.dep), 'with the rebreather: 150 s and normal use at 40 m', a2);
  // ── salvage: a shallow and a deep spot; each pays its loot once a day ──
  await p.evaluate(() => { const o = window.__haul.load(); o.items = []; o.sv = { d: -1, g: [] }; window.__haul.save(); window.__fish.FI.rnd = (() => { let a = 99; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })(); });
  const sp = await p.evaluate(() => { const S = window.__fish.fiSpots(); const sh = S.filter(s => s.b === 0).sort((a, b) => a.d - b.d)[1], dp = S.filter(s => s.b === 3).sort((a, b) => b.d - a.d)[0]; return { sh, dp, n: S.length, bands: [0, 1, 2, 3].map(b => S.filter(s => s.b === b).length) }; });
  ok(sp.n >= 18 && sp.bands.every(n => n >= 2), 'salvage spots at every depth band', sp.bands);
  const grab = async s => { await H.at(p, s.x, s.z, 0); await p.evaluate(s => { const D = window.__drive; D.P.x = s.x; D.P.z = s.z; D.P.y = s.y + 0.6; D.OC.dive = false; D.OC.air = D.OC.AIRMAX; }, s); await H.tick(p, 3); return H.haul(p); };
  let hl = await grab(sp.sh); const it0 = hl.items.find(q => q.k === 'salvage');
  ok(it0 && it0.val >= 500 && hl.sv.g.includes(sp.sh.i), 'a shallow spot gives salvage (' + (it0 && it0.n) + ')', it0);
  hl = await grab(sp.dp); const it1 = hl.items.filter(q => q.k === 'salvage')[1];
  ok(it1 && it1.r >= 1 && hl.sv.g.includes(sp.dp.i), 'a deep spot (' + Math.round(sp.dp.d) + ' m) gives deep loot (' + (it1 && it1.n) + ')', it1);
  ok((await p.evaluate(() => window.__jobs.jbLoad().rep.diving)) >= 10, 'diving rep counts');
  await grab(sp.dp); hl = await H.haul(p); ok(hl.items.filter(q => q.k === 'salvage').length === 2, 'a spot gives its loot once');
  await reload(p); await H.foot(p); hl = await grab(sp.dp); ok(hl.items.filter(q => q.k === 'salvage').length === 2 && hl.sv.g.length === 2, 'and still once after a reload');
  // the sub cannot pick salvage up
  const left = await p.evaluate(() => { const o = window.__haul.load(); return window.__fish.fiSpots().find(s => !o.sv.g.includes(s.i) && s.d > 8); });
  await p.evaluate(() => window.__drive.subEnter()); await H.tick(p, 3); await p.evaluate(s => { const D = window.__drive; D.P.x = s.x; D.P.z = s.z; D.P.y = s.y + 1; }, left); await H.tick(p, 3);
  ok((await H.haul(p)).sv.g.length === 2, 'the submarine cannot pick salvage up');
  await p.evaluate(() => window.__drive.getOut(true)); await H.tick(p, 3);
  // ── storms wash crates onto the beaches ──
  await p.evaluate(() => { const o = window.__haul.load(); o.items = []; window.__haul.save(); });
  ok((await p.evaluate(() => window.__fish.fiStormNow().length)) === 0, 'no beach crates in the sun');
  await p.evaluate(() => window.__wx.wxForce('storm')); await H.tick(p, 3);
  const cr = await p.evaluate(() => window.__fish.fiStormNow()); ok(cr.length >= 1 && cr.length <= 3, cr.length + ' crate(s) washed up in the storm', cr);
  const gb = await p.evaluate(c => c.map(q => window.__drive.groundAt(q.x, q.z, 50)), cr); ok(gb.every(g => g > 0 && g < 6), 'on beaches, just above the water', gb);
  await H.foot(p); await H.at(p, cr[0].x + 8, cr[0].z, 0); await H.shot(p, 'world-storm-crate.png');
  await H.at(p, cr[0].x, cr[0].z, 0); hl = await H.haul(p); ok(hl.items.length === 1 && hl.items[0].k === 'salvage' && hl.sc.includes(cr[0].key), 'walking over a crate takes it', hl.items);
  await reload(p); await p.evaluate(() => window.__wx.wxForce('storm')); await H.tick(p, 3); await H.foot(p); await H.at(p, cr[0].x, cr[0].z, 0);
  ok((await H.haul(p)).items.length === 1, 'a crate is taken once (after a reload too)');
  await p.evaluate(() => window.__wx.wxForce('sun')); await H.tick(p, 2);
  // ── 4 fragments: a map; dig its spot once ──
  await p.evaluate(() => { const o = window.__haul.load(); o.items = []; o.frags = 3; window.__haul.save(); window.__fish.fiFrag('test'); });
  hl = await H.haul(p); const map = hl.items.find(q => q.k === 'map'); ok(map && hl.frags === 0 && map.w >= 10000 && map.w <= 100000 && Number.isFinite(map.x), 'the fourth fragment makes a map worth $10k-$100k (' + (map && map.w) + ')', map);
  const m2 = await p.evaluate(() => { const o = window.__haul.load(), X = window.__fish; const a = X.fiLand(X.fiHash(o.sd, 1)), b = X.fiLand(X.fiHash(o.sd, 2)); return [a, b]; });
  ok(m2[0].x === map.x && (m2[1].x !== m2[0].x || m2[1].z !== m2[0].z), 'each map has its own seeded spot');
  await H.foot(p); await H.at(p, map.x + 1, map.z, 0); let f = await H.F(p); ok(f.act === 'dig', 'a dig prompt at the X', f);
  await H.shot(p, 'world-dig-x.png');
  const c0 = await H.cash(p); await p.keyboard.press('KeyF'); await H.tick(p, 15); ok((await p.evaluate(() => window.__fish.fiOut()))[0] === 4, 'presence: fh says digging');
  await H.shot(p, 'world-dig.png'); await H.tick(p, 80);
  hl = await H.haul(p); ok((await H.cash(p)) === c0 + map.w && !hl.items.some(q => q.k === 'map') && hl.paid.includes('d:' + map.id), 'digging pays the map once', [c0, await H.cash(p), map.w]);
  f = await H.F(p); ok(f.act !== 'dig', 'no dig prompt once it is dug');
  ok((await p.evaluate(id => window.__fish.fiDigPay(id), map.id)) === 0, 'fiDigPay never pays a dug map again');
  await p.evaluate(m => { const o = JSON.parse(localStorage.getItem('dd-haul')); o.items.push(m); localStorage.setItem('dd-haul', JSON.stringify(o)); }, map); await reload(p);
  ok(!(await H.haul(p)).items.some(q => q.id === map.id) && (await p.evaluate(id => window.__fish.fiDigPay(id), map.id)) === 0, 'an old save cannot bring the dug map back');
  ok(p.errs.length === 0, 'no page errors (page 1)', p.errs.slice(0, 3));
  await p.context().close();
  // ── the daily fragment: same place on two pages, claimed once on each ──
  const A = await H.open(br, { vt: 1.7e12 + 3600e3 }), B = await H.open(br, { vt: 1.7e12 + 3600e3 + 5000 });
  for (const q of [A, B]) await q.evaluate(() => { localStorage.removeItem('dd-haul'); window.__fish.FI.rec = null; });
  const dA = await A.evaluate(() => window.__fish.fiDailySpot(window.__fish.fiDay())), dB = await B.evaluate(() => window.__fish.fiDailySpot(window.__fish.fiDay()));
  ok(dA.x === dB.x && dA.z === dB.z && dA.day === dB.day, 'both pages hide today\'s fragment in the same place', [dA, dB]);
  const tomorrow = await A.evaluate(() => window.__fish.fiDailySpot(window.__fish.fiDay() + 1)); ok(tomorrow.x !== dA.x, 'a new spot tomorrow');
  ok(Math.hypot(dA.cx - dA.x, dA.cz - dA.z) < dA.R, 'the map circle contains it');
  for (const [q, n] of [[A, 'A'], [B, 'B']]) { await H.foot(q); await H.at(q, dA.x + 6, dA.z, Math.PI / 2); if (n === 'A') await H.shot(q, 'world-daily.png'); await H.at(q, dA.x, dA.z, 0);
    const h1 = await H.haul(q); ok(h1.frags === 1 && h1.dh === dA.day, 'page ' + n + ' claims the fragment', h1.frags);
    await H.at(q, dA.x + 20, dA.z, 0); await H.at(q, dA.x, dA.z, 0); ok((await H.haul(q)).frags === 1, 'page ' + n + ': only once'); }
  await reload(A); await H.foot(A); await H.at(A, dA.x, dA.z, 0); ok((await H.haul(A)).frags === 1, 'after a reload: still once');
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors (daily)', A.errs.concat(B.errs).slice(0, 3));
  await br.close(); H.done();
})();
