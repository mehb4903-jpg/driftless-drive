// billboard siting: each board on dry ground, off the highway (beside its shoulder), clear of buildings and solid props, off the city streets,
// over 25 m from every other prompt spot (depots, newsstand, night markets, race starts/grids, fishing spots, ATMs, business sites, the other boards);
// on foot in front of each board our prompt shows (and the business prompt does not fight it). Screenshot of each.
const H = require('./mh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A');
  const r = await p.evaluate(() => { const D = window.__drive, B = window.__biz, J = window.__jobs, U = window.__ufo, R = window.__race, F = window.__fish, M = window.__mall2, P = M.probe, out = [];
    const spots = []; const add = (n, x, z) => { if (Number.isFinite(x) && Number.isFinite(z)) spots.push([n, x, z]); };
    for (const d of J.jbDepots()) add('depot ' + d.n, d.rx != null ? d.rx : d.x, d.rz != null ? d.rz : d.z);
    const k = U.nwKiosk(); add('newsstand', k.x, k.z); for (const s of U.nmSpots()) add('market ' + s.nm, s.x, s.z);
    R.rcRoutes().forEach(q => { add('race start ' + q.id, q.W[0][0], q.W[0][1]); for (let i = 0; i < 6; i++) { const s = R.rcSlot(q, i); add('grid ' + q.id, s.x, s.z); } });
    for (const s of F.fiSpots()) add('fish ' + (s.n || s.id || ''), s.x != null ? s.x : s[0], s.z != null ? s.z : s[1]);
    for (const a of D.ATMS) add('atm', a.x, a.z);
    for (const def of B.bizList()) if (!/^(bb_|mall_)/.test(def.id)) { const q = B.bzPos(def); add('biz ' + def.id, q.x, q.z); }
    if (window.__truck && window.__truck.ftSpots) for (const s of window.__truck.ftSpots()) add('truck', s.x, s.z);
    for (const Bd of M.MLB) { const q = M.mlBPos(Bd), y = D.groundAt(q.x, q.z, D.terrainH(q.x, q.z, 5) + 40), t = D.terrainH(q.x, q.z, 5);
      let sd = 1e9; for (const s of D.SOLIDS) sd = Math.min(sd, Math.hypot(s[0] - q.x, s[1] - q.z) - s[2]);
      const box = D.BOXES.filter(b => q.x > b[0] - 1 && q.x < b[1] + 1 && q.z > b[2] - 1 && q.z < b[3] + 1).length;
      let near = null, nd = 1e9; for (const s of spots) { const d = Math.hypot(s[1] - q.x, s[2] - q.z); if (d < nd) { nd = d; near = s[0]; } }
      for (const o of M.MLB) if (o !== Bd) { const w = M.mlBPos(o), d = Math.hypot(w.x - q.x, w.z - q.z); if (d < nd) { nd = d; near = o.id; } }
      const road = Math.abs(q.x - P.roadX(q.z)) - P.halfOf(P.hwAt(q.z)), bridge = !!P.bridgeAt(q.x, q.z), river = P.riverDist(q.x, q.z);
      const street = P.inCity(q.x, q.z, 0) && [q.x, q.z].some(v => { const m = ((v + 1200) % 120 + 120) % 120; return m < 8 || m > 112; });
      out.push({ id: Bd.id, y: Math.round(y * 10) / 10, t: Math.round(t * 10) / 10, sd: Math.round(sd * 10) / 10, box, near, nd: Math.round(nd), street, road: Math.round(road * 10) / 10, bridge, river: Math.round(river) }); }
    return { out, n: spots.length }; });
  ok(r.n > 30, 'collected ' + r.n + ' other prompt spots');
  for (const q of r.out) ok(q.y > 0.6 && q.t > 0.3 && q.sd > 2 && q.box === 0 && q.nd > 25 && !q.street && q.road > 8 && !q.bridge && q.river > 20,
    q.id + ': dry (ground ' + q.y + '), ' + q.road + ' m off the road edge, ' + q.sd + ' m from the nearest solid, ' + q.nd + ' m from the nearest other spot (' + q.near + ')', q);
  await H.setCash(p, 1e6); await H.foot(p); await p.evaluate(() => window.__drive.setTod(0.5));
  for (let i = 0; i < r.out.length; i++) { const q = await p.evaluate(i => window.__mall2.mlBPos(window.__mall2.MLB[i]), i);
    await H.at(p, q.x + Math.sin(q.yaw) * 3, q.z + Math.cos(q.yaw) * 3, q.yaw); await H.tick(p, 4);
    const s = await p.evaluate(() => ({ ml: !document.getElementById('mlP').hidden && document.getElementById('mlP').textContent, bz: !document.getElementById('bzP').hidden, y: window.__drive.P.y }));
    ok(/Billboard/.test(s.ml || '') && !s.bz, r.out[i].id + ': on foot in front of it our prompt shows (' + s.ml + ')', s); await H.shot(p, 'world-' + r.out[i].id + '.png'); }
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
