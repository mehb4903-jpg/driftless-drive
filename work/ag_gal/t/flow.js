// the dive, played: from the surface over the wreck the diver swims down with W (looking down, steering at the chest), pries chests with F (2.5 s),
// carries two at most (a third is locked: "gold is heavy"), swims up with Space; the gold banks on surfacing. Timed with the real swim physics: each trip
// fits the rebreather's 150 s of air, and three trips (the whole hoard) fit the shortest storm (6 min). The captain's strongbox brings the legendary relic.
// Blacking out, or a jump (teleport), loses what you carry (the chests stay shut). The hold empties: $400,000 in all, the claim is done, the relic
// is exported for the salvage lab. The Haul panel shows the relic.
const H = require('./gh'); const { ok, done } = H;
const DT = 1 / 15;
/* swim in the page: steer at (x, z), hold W looking down (or Space to rise), until depth y is reached; returns sim seconds */
const swim = (p, o) => p.evaluate(o => { const D = window.__drive, K = D.keys; let t = 0; K.KeyW = !o.up; K.Space = !!o.up;
  for (let i = 0; i < o.max / o.dt; i++) { const dx = o.x - D.P.x, dz = o.z - D.P.z, h = Math.hypot(dx, dz); D.AIM.yaw = Math.atan2(-dx, -dz);
    D.AIM.pitch = o.up ? 0 : -Math.atan2(Math.max(0, D.P.y - o.y), Math.max(0.3, h)) * 1.0; if (!o.up && h < 0.6) K.KeyW = D.P.y > o.y + 0.3; window.__vt += o.dt * 1000; D.tick(o.dt); t += o.dt; window.__galMinAir = Math.min(window.__galMinAir == null ? 1e9 : window.__galMinAir, D.OC.air);
    if (o.up ? !window.__drive.P || D.P.y >= -0.4 : (D.P.y <= o.y + 0.4 && h < 1.6)) break; }
  K.KeyW = false; K.Space = false; return { t, y: D.P.y, x: D.P.x, z: D.P.z, air: D.OC.air }; }, o);
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearGal(p);
  const w = await H.nextWin(p, H.VT0); await H.prep(p, { cash: 100000 }); await H.setT(p, w.a - 60000); const pm = await p.evaluate(() => window.__gal.gnPermit()); ok(pm.ok, 'permit bought before the storm');
  await H.inStorm(p, w, 30000); const ch = await p.evaluate(() => { const G = window.__gal; return G.gnPose(G.gnCur(Date.now())).ch; });
  let total = 0; const trips = [[0, 1], [2, 3], [4, 5]], c0 = await H.cash(p); let relic = null;
  for (let k = 0; k < trips.length; k++) {
    const A = ch[trips[k][0]]; await H.foot(p); await p.evaluate(a => { const D = window.__drive; D.teleport(a.x + 2, a.z + 2, 0); D.P.y = -0.36; D.P.vx = D.P.vy = D.P.vz = 0; window.__gal.GN.lx = null; }, A); await H.tick(p, 4, DT);
    const rest = await p.evaluate(() => { const D = window.__drive; let t = 0; for (let i = 0; i < 600 && D.OC.air < D.OC.AIRMAX - 0.01; i++) { window.__vt += 100; D.tick(0.1); t += 0.1; } return t; }); total += rest;   /* catch your breath at the surface */
    let tt = 0; await p.evaluate(() => { window.__galMinAir = 1e9; });
    for (const i of trips[k]) { const c = ch[i], d = await swim(p, { x: c.x + 0.6, z: c.z, y: c.y + 0.7, dt: DT, max: 120 }); tt += d.t;
      await H.tick(p, 2, DT); const act = await p.evaluate(() => window.__gal.GN.act); if (!act || act.off) { ok(false, 'trip ' + (k + 1) + ': at chest ' + i + ' the prompt shows', [act, d, c]); continue; }
      await H.key(p, 'KeyF'); let n = 0; while (n++ < 60 && await p.evaluate(() => !!window.__gal.GN.pry)) { await H.tick(p, 3, DT); tt += 3 * DT; } await p.waitForTimeout(100); await H.tick(p, 1, DT); }
    const car = await p.evaluate(() => window.__gal.GN.carry && window.__gal.GN.carry.ii.slice()); ok(car && car.length === 2, 'trip ' + (k + 1) + ': carrying chests ' + JSON.stringify(car), car);
    if (k === 0) { const c = ch[2]; await p.evaluate(c => { const D = window.__drive; D.P.x = c.x + 0.6; D.P.z = c.z; D.P.y = c.y + 0.7; window.__gal.GN.lx = null; }, c); await H.tick(p, 3, DT);
      const a3 = await p.evaluate(() => window.__gal.GN.act); ok(a3 && /two chests a trip/.test(a3.off), 'a third chest is locked: gold is heavy, two a trip', a3); }
    const up = await swim(p, { x: ch[trips[k][1]].x, z: ch[trips[k][1]].z, y: 0, up: true, dt: DT, max: 120 }); tt += up.t; await H.tick(p, 3, DT); await p.waitForTimeout(150); await H.tick(p, 3, DT);
    const R = await H.rd(p); const banked = trips[k].every(i => R.paid.includes('c:F:' + i)); total += tt;
    ok(banked && !(await p.evaluate(() => window.__gal.GN.carry)), 'trip ' + (k + 1) + ': swam down, pried two, swam up in ' + tt.toFixed(0) + ' s (rebreather: 150 s); banked on surfacing', { tt, up: up.t, paid: R.paid });
    const mina = await p.evaluate(() => window.__galMinAir); ok(tt < 150 && mina > 0, 'trip ' + (k + 1) + ' fits the air (' + tt.toFixed(0) + ' s; lowest air ' + mina.toFixed(0) + ' s of 150)', mina); if (k === 0) relic = R.rel; }
  ok(total < 360, 'the whole hoard in ' + total.toFixed(0) + ' s of diving and getting your breath back: it fits the shortest storm (6 min)', total);
  const R = await H.rd(p), c1 = await H.cash(p);
  ok(c1 - c0 === 400000 && R.done.includes('F') && R.cl === null && R.won === 400000, 'the Mother Lode: $400,000 banked, the claim is done', { got: c1 - c0, R });
  ok(relic && /^gal-/.test(relic.id) && relic.idf === 0 && (await p.evaluate(() => window.__gal.relicId())) === relic.id, 'the captain\'s strongbox brought a legendary relic: ' + (relic && relic.n) + ' (unidentified, relicId() exported)', relic);
  await p.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(p, 3); const txt = await p.evaluate(() => document.getElementById('gnSec').textContent); await p.evaluate(() => window.__haul.panel(false));
  ok(txt.includes(relic.n) && /unidentified/.test(txt) && /Mother Lode: raised/.test(txt), 'the Haul panel shows the relic and the raised Mother Lode', txt);
  /* losing the carry: a weekly hoard, then a teleport and a blackout */
  await p.evaluate(() => { const G = window.__gal, R = G.gnRd(); R.last = 0; G.gnWr(R); }); await H.prep(p, { maps: 1 });
  const nw = await p.evaluate(t => (window.__gal.gnWk(t) + 1) * window.__gal.GNWK + window.__gal.GNW0, w.a); const w2 = await H.nextWin(p, nw);
  await H.setT(p, w2.a - 60000); ok((await p.evaluate(() => window.__gal.gnPermit())).ok, 'a permit for a weekly hoard'); await H.inStorm(p, w2);
  let r = await H.pry(p, 1); ok(r.carry && r.carry.ii.includes(1), 'carrying a weekly chest');
  const cb = await H.cash(p); await p.evaluate(() => { window.__drive.teleport(0, 0, 0); }); await H.tick(p, 4); await p.waitForTimeout(100); await H.tick(p, 2);
  let R2 = await H.rd(p); ok(!(await p.evaluate(() => window.__gal.GN.carry)) && !R2.paid.some(k => /^c:W\d+:1$/.test(k)) && (await H.cash(p)) === cb, 'a teleport with gold in hand: it sinks back, nothing paid', R2.paid);
  r = await H.pry(p, 1); ok(r.carry && r.carry.ii.includes(1), 'the chest can be pried again');
  const bo = await p.evaluate(() => { const D = window.__drive, G = window.__gal, y = D.P.y, x = D.P.x, z = D.P.z; D.OC.air = 0.5; G.GN.dropT = 0; let t = 0;
    for (let i = 0; i < 400 && G.GN.carry; i++) { D.P.x = x; D.P.z = z; D.P.y = y; D.P.vy = 0; G.GN.lx = null; window.__vt += 100; D.tick(0.1); t += 0.1; }
    return { t, carry: !!G.GN.carry, swim: D.OC.swim, dropped: G.GN.dropT > 0, y: D.P.y }; });
  await H.tick(p, 3); await p.waitForTimeout(100); R2 = await H.rd(p);
  ok(!bo.carry && !bo.swim && bo.dropped && bo.y > 0 && !R2.paid.some(k => /^c:W\d+:1$/.test(k)) && (await H.cash(p)) === cb, 'out of air: you black out, wash ashore, and the gold sinks back (' + bo.t.toFixed(1) + ' s)', bo);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3));
  await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
