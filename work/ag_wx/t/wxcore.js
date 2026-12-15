// wxcore.js: schedule determinism, two pages agree, forcing each kind, HUD icon + toast, grip in rain, indoors (mall) no rain, fog effects.
const H = require('./h'), ok = H.ok;
(async () => {
  const br = await H.chromium.launch();
  const A = await H.page(br, { room: 'pa' }), B = await H.page(br, { room: 'pb' });
  // 1. schedule: deterministic, sane, both pages agree
  const sched = p => p.evaluate(() => { const W = window.__wx, out = [], t0 = 1.75e12; for (let i = 0; i < 2000; i++) out.push(W.wxAt(t0 + i * 37000)); return out.join(','); });
  const sa = await sched(A), sb = await sched(B); ok(sa === sb && sa.length > 0, 'wxAt agrees across two pages (2000 samples)');
  ok(sa === await sched(A), 'wxAt is deterministic on repeat calls (cache cleared or not)');
  const st = await A.evaluate(() => { const W = window.__wx; W.S.cache.clear(); const cnt = {}, lens = []; let t = 1.6e12, prev = null, rep = 0, bad = 0;
    for (let n = 0; n < 3000; n++) { const s = W.wxSpell(t); lens.push((s.b - s.a) / 60000); cnt[s.k] = (cnt[s.k] || 0) + (s.b - s.a); if (prev === s.k) rep++; if (W.wxAt(s.a) !== s.k || W.wxAt(s.b - 1) !== s.k) bad++; const nx = W.wxSpell(s.b); if (nx.k !== s.next || nx.prev !== s.k) bad++; prev = s.k; t = s.b; }
    const tot = Object.values(cnt).reduce((a, b) => a + b, 0); const share = {}; for (const k in cnt) share[k] = +(cnt[k] / tot).toFixed(3);
    return { min: Math.min(...lens), max: Math.max(...lens), mean: lens.reduce((a, b) => a + b, 0) / lens.length, rep, bad, share }; });
  console.log('schedule', JSON.stringify(st));
  ok(st.min >= 6 - 1e-6 && st.max <= 12 + 1e-6, 'every spell lasts 6-12 min', st);
  ok(st.rep === 0, 'never the same kind twice in a row (incl. block edges)', st.rep);
  ok(st.bad === 0, 'spell edges, prev and next are consistent', st.bad);
  ok(st.share.sun > 0.3 && Object.keys(st.share).every(k => k === 'sun' || st.share[k] < st.share.sun) && Object.keys(st.share).length === 5, 'sun is the most common, all five kinds occur', st.share);
  // both pages, same virtual clock -> same WX each frame
  const vt = 1.75e12 + 123456; await H.start(A, vt); await H.start(B, vt); await H.tick(A, 30); await H.tick(B, 30);
  const wa = await A.evaluate(() => JSON.stringify(window.__wx.WX)), wb = await B.evaluate(() => JSON.stringify(window.__wx.WX));
  ok(wa === wb, 'WX is identical on two pages at the same shared time ' + wa);
  const presHasWx = await A.evaluate(() => /wx|weather/i.test(JSON.stringify(window.__myPres || {})));
  ok(!presHasWx, 'no weather bytes in presence');
  // find a time inside a spell and walk across a change: toast + icon
  const edge = await A.evaluate(() => { const W = window.__wx, s = W.wxSpell(window.__vt); return { b: s.b, k: s.k, next: s.next }; });
  await A.evaluate(b => { window.__vt = b - 3000; }, edge.b); await H.tick(A, 5);
  const before = await A.evaluate(() => [window.__wx.WX.k, document.getElementById('wxIc').getAttribute('aria-label')]);
  await H.tick(A, 150, 1 / 30);
  const after = await A.evaluate(() => [window.__wx.WX.k, document.getElementById('wxIc').getAttribute('aria-label'), document.getElementById('toast').textContent, window.__wx.WX.t, window.__wx.WX.i]);
  ok(before[0] === edge.k && after[0] === edge.next && after[1].includes(after[0] === 'heat' ? 'Heat' : after[0][0].toUpperCase()) && after[3] > 0 && after[3] < 10 && after[4] < 0.2, 'spell change updates WX.k, t, i and the HUD icon', { before, after, edge });
  ok(/rolling in|clearing|Storm warning|Heat wave/.test(after[2]), 'a toast announces the change: ' + after[2]);
  // 2. forcing each kind: no errors, WX reflects it, rain only when wet kinds
  await A.evaluate(() => { const D = window.__drive; D.setAuto(false); D.teleport(D.roadX(400), 400, 0); });
  for (const k of ['sun', 'rain', 'fog', 'storm', 'heat']) {
    await A.evaluate(k => window.__wx.wxForce(k), k); await H.tick(A, 120);
    const r = await A.evaluate(() => { const W = window.__wx, S = W.S, D = window.__drive, sc = D.scene(); return { k: W.WX.k, i: W.WX.i, rain: !!(S.rain && S.rain.visible), near: sc.fog.near, far: sc.fog.far, grip: S.grip, ic: document.getElementById('wxIc').innerHTML.length }; });
    const wetK = k === 'rain' || k === 'storm';
    ok(r.k === k && r.i === 1 && r.rain === wetK && r.ic > 20 && (k === 'fog' ? r.far < 400 : k === 'sun' ? Math.abs(r.far - 1060) < 5 : true) && (wetK ? r.grip < 0.95 : r.grip === 1), 'forced ' + k + ' applies', r);
  }
  await A.evaluate(() => window.__wx.wxForce('storm')); let flashes = 0, bolt = 0;
  for (let i = 0; i < 120; i++) { await H.tick(A, 3, 1 / 30); const f = await A.evaluate(() => [window.__wx.S.flash, window.__wx.S.bolt.visible]); if (f[0] > 0.3) flashes++; if (f[1]) bolt++; }
  ok(flashes > 0 && bolt > 0, 'storm: lightning flashes and the bolt shows within 12 s', { flashes, bolt });
  await A.evaluate(() => window.__wx.wxForce(null)); await H.tick(A, 3);
  ok(await A.evaluate(() => window.__wx.WX.k === window.__wx.wxAt(window.__vt)), 'wxForce(null) returns to the schedule');
  // 3. grip: same start, same inputs, sun vs rain
  const run = k => A.evaluate(k => { const D = window.__drive, P = D.P; window.__wx.wxForce(k); for (let i = 0; i < 90; i++) { window.__vt += 33; D.tick(1 / 30); }
    const z0 = 900; D.teleport(D.roadX(z0), z0, Math.atan2(D.roadX(z0 + 1) - D.roadX(z0 - 1), 2)); for (let i = 0; i < 20; i++) { window.__vt += 33; D.tick(1 / 30); }
    const sp = 30; P.vx = -Math.sin(P.heading) * sp; P.vz = -Math.cos(P.heading) * sp; P.vf = sp; D.keys.ArrowUp = true; D.keys.ArrowRight = true; const h0 = P.heading; let lat = 0;
    for (let i = 0; i < 40; i++) { window.__vt += 33; D.tick(1 / 30); lat = Math.max(lat, Math.abs(P.vx * Math.cos(P.heading) - P.vz * Math.sin(P.heading))); }
    D.keys.ArrowUp = D.keys.ArrowRight = false; return { lat: +lat.toFixed(3), dh: +(P.heading - h0).toFixed(3), grip: window.__wx.S.grip, carGrip: D.CARS.find(c => c.id === D.car()).grip }; }, k);
  if (await A.evaluate(() => window.__drive.foot())) await A.evaluate(() => window.__drive.getIn && window.__drive.getIn());
  const g0 = await A.evaluate(() => window.__drive.CARS.find(c => c.id === window.__drive.car()).grip);
  const sun = await run('sun'), rain = await run('rain'), sun2 = await run('sun'), storm = await run('storm');
  console.log('grip runs', JSON.stringify({ sun, rain, sun2, storm }));
  ok(Math.abs(sun.dh - sun2.dh) < 0.01, 'grip run is repeatable in sun (within 0.01 rad)', { sun, sun2 });
  ok(Math.abs(rain.dh) < Math.abs(sun.dh) - 0.02 && Math.abs(storm.dh) < Math.abs(sun.dh) - 0.02, 'rain and storm: the same full-lock turn at 108 km/h turns less (tyres let go sooner)', { sun, rain, storm });
  ok(rain.grip > 0.85 && rain.grip < 0.95 && storm.grip < rain.grip && storm.grip > 0.8, 'grip factor is modest (rain ~0.9, storm ~0.84)', { r: rain.grip, s: storm.grip });
  ok(rain.carGrip === g0 && storm.carGrip === g0, 'CAR.grip is restored after each step (no drift of the shared constant)', { g0, r: rain.carGrip });
  // 4. fog: nametag/minimap range numbers
  await A.evaluate(() => window.__wx.wxForce('fog')); await H.tick(A, 90);
  ok(await A.evaluate(() => window.__wx.S.fogA > 0.9), 'fog: minimap/nametag fog factor is on outdoors');
  // 5. indoors: the mall -> no rain, normal fog, grip untouched
  await A.evaluate(() => window.__wx.wxForce('storm')); await H.tick(A, 60);
  await A.evaluate(() => { const D = window.__drive; if (!D.foot()) D.toggleFoot(); D.mallGo(true); }); await A.waitForTimeout(900); await H.tick(A, 30);
  const ind = await A.evaluate(() => { const S = window.__wx.S, sc = window.__drive.scene(); return { x: window.__drive.P.x, rain: S.rain.visible, out: S.out, far: sc.fog.far, flash: S.flash, grip: S.grip, k: window.__wx.WX.k }; });
  ok(ind.x < -12000 && !ind.rain && ind.out === 0 && ind.far === 1060 && ind.flash === 0 && ind.grip === 1 && ind.k === 'storm', 'in the mall: no rain, no flashes, base fog, WX.k still storm', ind);
  await A.evaluate(() => { window.__drive.mallGo(false); }); await A.waitForTimeout(900); await H.tick(A, 30);
  ok(await A.evaluate(() => window.__wx.S.rain.visible && window.__drive.P.x > -12000), 'back outside: rain again');
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 4));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
