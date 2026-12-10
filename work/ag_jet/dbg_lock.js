const H = require('./h');
(async () => {
  const br = await H.chromium.launch(); const p = await H.page(br); await H.start(p); await H.copycat(p);
  const ev = (f, a) => p.evaluate(f, a);
  await ev(() => { const D = window.__drive; D.morphTo('sjet'); D.teleport(0, -500, 0); D.P.y += 20; }); await H.tick(p, 30);
  const aimAt = async (dist, ny) => ev(([dist, ny]) => { const D = window.__drive, P = D.P; let n = D.SJ._tn; if (!n || !n.live || n.mode === 6) { n = D.npcs.filter(q => q.live && q.mode < 4 && Math.abs(q.x) < 3000).sort((a, b) => Math.hypot(a.x - P.x, a.wz - P.z) - Math.hypot(b.x - P.x, b.wz - P.z))[0]; D.SJ._tn = n; }
    P.heading = n.yaw; const fx = -Math.sin(P.heading), fz = -Math.cos(P.heading);
    P.x = n.x - fx * dist; P.z = n.wz - fz * dist; P.y = n.y + (ny || 0); P.vx = P.vz = P.vy = 0; P.grounded = false; D.SJ.pp = 0; D.SJ.pr = 0; return { hp: n.hp, mode: n.mode }; }, [dist, ny]);
  for (let i = 0; i < 12; i++) { await aimAt(110, 4); await H.tick(p, 1); console.log(await ev(() => { const D = window.__drive, c = D.SJ.cand, n = D.SJ._tn; return { t: D.SJ.lockT.toFixed(2), same: c === n, c: c ? [c.x.toFixed(1), c.wz.toFixed(1), c.player, c.copT, c.mode] : null, n: [n.x.toFixed(1), n.wz.toFixed(1), n.mode, n.yaw.toFixed(2)], inC: D.SJ.cands.includes(n), P: [D.P.x.toFixed(1), D.P.z.toFixed(1), D.P.heading.toFixed(2)], rot: D.mesh().rotation.y.toFixed(2) }; })); }
  await br.close();
})();
