// shots: the three new spots in 3D, plus draw calls in the casino with and without the new meshes
const H = require('./h.js'), ok = H.ok;
(async () => { const br = await H.browser(), p = await H.page(br); await H.start(p); const X = -24000, Z = 0;
  const view = async (x, z, h, name) => { await H.goTo(p, X + x, Z + z, h); await p.evaluate(h => { const D = window.__drive; D.AIM.yaw = h; D.AIM.pitch = -0.1; for (let i = 0; i < 20; i++) D.tick(1 / 30); }, h); await H.shot(p, name); return p.evaluate(() => window.__drive.ri()); };
  const a = await view(-24, -121.5, 0, 'shot_3d_craps.png'), b = await view(45.5, -107.8, -Math.PI / 2, 'shot_3d_vp.png'), c = await view(-45.5, -101.8, Math.PI / 2, 'shot_3d_slots.png');
  const off = await p.evaluate(() => { const D = window.__drive, G = window.__games; G.CG.grp.visible = false; D.draw(); const r = D.ri(); G.CG.grp.visible = true; D.draw(); return [r.calls, D.ri().calls]; });
  console.log('calls craps/vp/slots views', a.calls, b.calls, c.calls, 'tris', a.tris, b.tris, c.tris, '; slots view without/with the new meshes', off);
  ok(off[1] - off[0] <= 4, 'the new meshes add at most 4 draw calls: ' + (off[1] - off[0]));
  ok(p.errs.length === 0, 'no page errors ' + p.errs.join(' ').slice(0, 300)); await br.close(); H.done(); })();
