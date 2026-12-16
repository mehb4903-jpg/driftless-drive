// draw calls (renderer.info, the same frame drawn with our two objects shown and hidden): in a galleon storm, far from the site +0 (both hidden); at the
// surface 60 m off +1 (one merged mesh: hull, masts, deck, cannons, gold); under water at the chests +2 (one InstancedMesh for the chests); the same
// spot outside a galleon storm +0. No shadows. Triangle counts are printed. Shots: shots/draw-*.png.
const H = require('./gh'); const { ok, done } = H;
const meas = p => p.evaluate(() => { const D = window.__drive, G = window.__gal.GN, L = [G.mesh, G.box]; D.draw(); const on = D.ri().calls, vis = L.map(m => m.visible);
  L.forEach(m => { m.visible = false; }); D.draw(); const off = D.ri().calls; L.forEach((m, i) => { m.visible = vis[i]; }); return { d: on - off, vis, sh: L.some(m => m.castShadow || m.receiveShadow) }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearGal(p); await p.evaluate(() => window.__drive.setTod(0.5)); await H.prep(p);
  const w = await H.nextWin(p, H.VT0); await H.inStorm(p, w); await H.foot(p); await H.at(p, 300, 300, 0); await H.tick(p, 4);
  let m = await meas(p); ok(m.d === 0 && !m.vis.some(v => v), 'in a galleon storm, far away: +0', m);
  const ps = await p.evaluate(() => { const G = window.__gal, q = G.gnPose(G.gnCur(Date.now())); return { x: q.x, z: q.z }; });
  await H.at(p, ps.x + 60, ps.z, Math.atan2(60, 0), 0); for (let k = 0; k < 6; k++) { await p.evaluate(ps => { const D = window.__drive; D.P.x = ps.x + 60; D.P.z = ps.z; D.P.y = -0.36; D.P.vx = D.P.vy = D.P.vz = 0; }, ps); await H.tick(p, 1); }
  m = await meas(p); ok(m.d === 1 && m.vis[0] && !m.vis[1] && !m.sh, 'at the surface 60 m off: +1 (the wreck), no shadows', m); await H.shot(p, 'draw-surface.png');
  await H.atChest(p, 2); await H.tick(p, 2); await H.atChest(p, 2); m = await meas(p); ok(m.d === 2 && m.vis[0] && m.vis[1], 'under water at the chests: +2 (wreck + chests)', m); await H.shot(p, 'draw-under.png');
  const tri = await p.evaluate(() => { const G = window.__gal.GN, g = G.mesh.geometry, b = G.box.geometry, t = x => (x.index ? x.index.count : x.attributes.position.count) / 3; return { wreck: t(g), chestEach: t(b), chests: G.box.count }; });
  console.log('triangles', JSON.stringify(tri)); ok(tri.wreck < 20000 && tri.chests <= 18, 'cheap: the wreck ' + tri.wreck + ' triangles, chests ' + tri.chests + ' x ' + tri.chestEach, tri);
  await H.setT(p, w.b + 60000); await H.tick(p, 4); m = await meas(p); ok(m.d === 0 && !m.vis.some(v => v), 'the same spot after the storm: +0', m);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
