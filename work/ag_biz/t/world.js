// the sites: on dry ground (not in the sea), clear of buildings and solid props, off the city streets, and away from every other prompt spot
// (delivery depots, the newsstand, night market docks, race start lines and grids, fishing spots, ATMs) so prompts never fight
const H = require('./bh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  const r = await p.evaluate(() => { const D = window.__drive, B = window.__biz, J = window.__jobs, U = window.__ufo, R = window.__race, F = window.__fish, out = [];
    const spots = []; const add = (n, x, z) => { if (Number.isFinite(x) && Number.isFinite(z)) spots.push([n, x, z]); };
    for (const d of J.jbDepots()) add('depot ' + d.n, d.rx != null ? d.rx : d.x, d.rz != null ? d.rz : d.z);
    const k = U.nwKiosk(); add('newsstand', k.x, k.z); for (const s of U.nmSpots()) add('market ' + s.nm, s.x, s.z);
    R.rcRoutes().forEach((q, ro) => { add('race start ' + q.id, q.W[0][0], q.W[0][1]); for (let i = 0; i < 6; i++) { const s = R.rcSlot(q, i); add('grid ' + q.id, s.x, s.z); } });
    for (const s of F.fiSpots()) add('fish ' + (s.n || s.id || ''), s.x != null ? s.x : s[0], s.z != null ? s.z : s[1]);
    for (const a of D.ATMS) add('atm', a.x, a.z);
    for (const def of B.bizList()) { const q = B.bzPos(def), y = D.groundAt(q.x, q.z, D.terrainH(q.x, q.z, 5) + 40), t = D.terrainH(q.x, q.z, 5);
      let sd = 1e9; for (const s of D.SOLIDS) sd = Math.min(sd, Math.hypot(s[0] - q.x, s[1] - q.z) - s[2]);
      const box = D.BOXES.filter(b => q.x > b[0] - 1 && q.x < b[1] + 1 && q.z > b[2] - 1 && q.z < b[3] + 1).length;
      let near = null, nd = 1e9; for (const s of spots) { const d = Math.hypot(s[1] - q.x, s[2] - q.z); if (d < nd) { nd = d; near = s[0]; } }
      const street = D.inCity(q.x, q.z, 0) && [q.x, q.z].some(v => { const m = ((v + 1200) % 120 + 120) % 120; return m < 8 || m > 112; });
      out.push({ id: def.id, y: Math.round(y * 10) / 10, t: Math.round(t * 10) / 10, sd: Math.round(sd * 10) / 10, box, near, nd: Math.round(nd), street }); }
    return { out, n: spots.length }; });
  ok(r.n > 30, 'collected ' + r.n + ' other prompt spots');
  for (const q of r.out) ok(q.y > 0.6 && q.t > 0.3 && q.sd > 2 && q.box === 0 && q.nd > 25 && !q.street, q.id + ': dry (ground ' + q.y + '), ' + q.sd + ' m from the nearest solid, off the streets, ' + q.nd + ' m from the nearest other spot (' + q.near + ')', q);
  // the prompt shows at every site on foot, facing the stand and (beaches) with your back to it, facing the water where the Fish prompt would be
  await H.setCash(p, 1e6); await H.foot(p);
  for (const q of r.out) for (const back of [0, 1]) {
    const pos = await p.evaluate(id => window.__biz.bzPos(window.__biz.BZ.defs.get(id)), q.id), yaw = pos.yaw || 0;
    if (back && !/beach/.test(q.id)) continue;
    await H.at(p, pos.x + Math.sin(yaw) * 2.6, pos.z + Math.cos(yaw) * 2.6, back ? yaw + Math.PI : yaw); await H.tick(p, 4);
    const s = await p.evaluate(() => ({ act: window.__biz.BZ.act && window.__biz.BZ.act.id, vis: !document.getElementById('bzP').hidden, fish: window.__fish.FI.act && window.__fish.FI.act.k, fishV: !!document.getElementById('fiP') && !document.getElementById('fiP').hidden }));
    ok(s.act === q.id && s.vis && !s.fishV, q.id + (back ? ' facing the water' : '') + ': our prompt shows (and no Fish prompt over it)', s); }
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
