// draw calls: away from both ends +0 (everything hidden); near the start while a round is open +2 (one merged mesh for the grandstands and gantries,
// one InstancedMesh for the crowd); near it with the round closed +1 (no crowd); during your run +1 more (one InstancedMesh: ghost pros + the next gate);
// no shadows; the open panel adds nothing. Shots: shots/draw-*.png.
const H = require('./gh'); const { ok, done } = H;
const meas = p => p.evaluate(() => { const D = window.__drive, G = window.__gp.GXS, L = [G.mesh, G.crowd, G.ghost].filter(Boolean); D.draw(); const on = D.ri().calls, vis = L.map(m => m.visible);
  L.forEach(m => { m.visible = false; }); D.draw(); const off = D.ri().calls; L.forEach((m, i) => { m.visible = vis[i]; }); return { d: on - off, vis, sh: L.some(m => m.castShadow || m.receiveShadow) }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearGp(p); await p.evaluate(() => window.__drive.setTod(0.5)); await H.setCash(p, 100000);
  await H.setT(p, H.openAt(H.K0)); await H.foot(p); await H.at(p, 300, 300, 0); await H.tick(p, 4); let m = await meas(p); ok(m.d === 0 && !m.vis.some(v => v), 'away: +0', m);
  const e = await p.evaluate(() => { const G = window.__gp, R = G.gxRoute(), q = G.gxEnds()[0]; return q; });
  await H.at(p, e[0] + 40, e[1] + 60, Math.atan2(40, 60)); await p.evaluate(e => { const D = window.__drive; D.AIM.pitch = 0.05; }, e); await H.tick(p, 6); m = await meas(p);
  ok(m.d === 2 && m.vis[0] && m.vis[1] && !m.sh, 'near the start, round open: +2 (stands + crowd), no shadows', m); await H.shot(p, 'draw-start.png');
  await H.setT(p, H.K0 * H.SLOT + 50 * 60000); await H.tick(p, 4); m = await meas(p); ok(m.d === 1 && m.vis[0] && !m.vis[1], 'round closed: +1 (no crowd)', m);
  await p.evaluate(() => window.__gp.gxPanel(true)); await H.tick(p, 3); const a = await p.evaluate(() => { const D = window.__drive; D.draw(); return D.ri().calls; });
  await p.evaluate(() => window.__gp.gxPanel(false)); await H.tick(p, 3); const b = await p.evaluate(() => { const D = window.__drive; D.draw(); return D.ri().calls; }); ok(a === b, 'the open panel adds no draw calls (' + a + ' vs ' + b + ')');
  await H.setT(p, H.openAt(H.K0 + 1)); await H.tick(p, 2); await p.evaluate(() => { const D = window.__drive; D.setCar(1); }); await H.tick(p, 3); const r = await H.enter(p); await H.tick(p, 14, 0.25); await p.evaluate(() => { window.__gp.GXS.auto = 50; }); await H.tick(p, 8, 0.25);
  m = await meas(p); ok(r.ok && m.d === 3 && m.vis[2], 'during your run near the start: +3 (stands, crowd, ghosts + gate)', [r, m]); await H.shot(p, 'draw-run.png');
  await H.tick(p, 120, 0.25); m = await meas(p); ok(m.d === 1 && m.vis[2] && !m.vis[0], 'mid-course: +1 (only the ghosts + gate)', m);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
