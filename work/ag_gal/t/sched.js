// schedule: the galleon storms are a pure function of the shared clock and the V123 weather schedule. Over 4 weeks: each window is a whole storm spell
// (wxSpell says storm, same start and end), the first storm that begins after the cycle's seeded offset (an independent scan here agrees), one per 8 h
// cycle at most, 6-12 min long, 15-24 a week. A page in another time zone and locale gets the same windows and the same wreck position. gnCur is exact
// at the edges; the wreck lies in deep water inside the galleon circle, inside the map (no edge-of-map turn-back); she shows only inside a window.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a');
  const q = await H.pageIn(await H.ctxNew(br, { ctx: { timezoneId: 'Pacific/Auckland', locale: 'de-DE' } }), 'q'); await H.start(q, H.VT0);
  const A = H.VT0, B = H.VT0 + 28 * 864e5;
  const wa = await p.evaluate(([a, b]) => window.__gal.gnWindows(a, b), [A, B]), wb = await q.evaluate(([a, b]) => window.__gal.gnWindows(a, b), [A, B]);
  ok(wa.length > 0 && JSON.stringify(wa) === JSON.stringify(wb), 'another time zone and locale: the same ' + wa.length + ' galleon storms over 4 weeks');
  const chk = await p.evaluate(([a, b]) => { const G = window.__gal, X = window.__wx, CYC = G.GNCYC, bad = [], perWk = {};
    const ind = c => { const t0 = c * CYC + Math.floor(X.R(c, 7311) * (G.GNOFF / 60000)) * 60000; let t = t0; while (t < (c + 1) * CYC) { const s = X.wxSpell(t); if (s.a >= t0 && s.k === 'storm') return [s.a, s.b]; t = Math.max(s.b, t + 1000); } return null; };
    const ws = G.gnWindows(a, b); let prevC = -1;
    for (const w of ws) { const s = X.wxSpell(w.a + 1000), m = X.wxSpell(Math.floor((w.a + w.b) / 2)), d = (w.b - w.a) / 60000, i = ind(w.c);
      if (s.k !== 'storm' || s.a !== w.a || s.b !== w.b || m.k !== 'storm') bad.push(['spell', w]); if (d < 6 || d > 12.01) bad.push(['len', d]);
      if (!i || i[0] !== w.a || i[1] !== w.b) bad.push(['scan', w, i]); if (w.c === prevC) bad.push(['twice', w.c]); prevC = w.c;
      if (w.a < w.c * CYC || w.a >= (w.c + 1) * CYC) bad.push(['cycle', w]);
      const k = Math.floor((w.a - G.GNW0) / G.GNWK); perWk[k] = (perWk[k] || 0) + 1; }
    let none = 0; for (let c = Math.ceil(a / CYC); c < Math.floor(b / CYC); c++) if (!G.gnWin(c)) none++;
    const e = ws[3]; const edge = [G.gnCur(e.a - 1), G.gnCur(e.a), G.gnCur(e.b - 1), G.gnCur(e.b)].map(x => x ? x.id : null);
    const C = G.gnCentre(), poses = ws.slice(0, 12).map(w => { const q = G.gnPose(w); return [Math.hypot(q.x - C.x, q.z - C.z), window.__drive.groundAt(q.x, q.z, 0), q.x, q.z]; });
    return { bad, perWk: Object.values(perWk), none, edge, eid: e.id, poses, n: ws.length };
  }, [A, B]);
  ok(chk.bad.length === 0, 'every window is a whole storm spell, the first after the seeded offset (independent scan), one per cycle, 6-12 min', chk.bad.slice(0, 4));
  const full = chk.perWk.slice(1, -1); ok(full.length >= 3 && full.every(n => n >= 15 && n <= 24), 'galleon storms in each full week: ' + full.join(', ') + ' (about 3 a day; ' + chk.none + ' of 84 cycles had none)', chk.perWk);
  ok(chk.edge[0] === null && chk.edge[1] === chk.eid && chk.edge[2] === chk.eid && chk.edge[3] === null, 'gnCur is exact at the edges (a - 1 ms: none; a: up; b - 1: up; b: none)', chk.edge);
  ok(chk.poses.every(x => x[0] <= 110 && x[1] < -52 && Math.abs(x[3]) < 4160 - 50 && Math.abs(x[2]) < 4160), 'she lies in deep water (' + Math.round(Math.max(...chk.poses.map(x => x[1]))) + ' m or deeper) inside the 110 m circle, inside the map', chk.poses.slice(0, 3));
  const w = wa[2], pa = await p.evaluate(w => { const q = window.__gal.gnPose(w); return [q.x, q.z, q.yaw, q.ch]; }, w), pb = await q.evaluate(w => { const q = window.__gal.gnPose(w); return [q.x, q.z, q.yaw, q.ch]; }, w);
  ok(JSON.stringify(pa) === JSON.stringify(pb), 'the wreck and its chests lie at the same spot on both pages');
  /* she shows only in the window */
  const C = await p.evaluate(w => window.__gal.gnPose(w), w); await H.foot(p);
  const vis = async t => { await H.setT(p, t); await p.evaluate(c => { const D = window.__drive; D.teleport(c.x + 40, c.z + 40, 0); D.P.y = -20; window.__gal.GN.lx = null; }, C); await H.tick(p, 3); return p.evaluate(() => window.__gal.GN.mesh.visible); };
  const v = [await vis(w.a - 60000), await vis(w.a + 60000), await vis(w.b + 60000)]; ok(!v[0] && v[1] && !v[2], 'near her: hidden a minute before, shown in the storm, hidden a minute after', v);
  await H.setT(p, w.a + 60000); await p.evaluate(() => { window.__drive.teleport(0, 0, 0); }); await H.tick(p, 3); ok(!(await p.evaluate(() => window.__gal.GN.mesh.visible)), 'in the storm but far away (downtown): hidden');
  ok(p.errs.length === 0 && q.errs.length === 0, 'no page errors', p.errs.concat(q.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
