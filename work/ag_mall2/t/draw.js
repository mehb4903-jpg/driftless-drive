// draw calls: our meshes on vs off. Away from everything +0; at a billboard: one merged frame mesh + at most 3 lettered faces;
// in the mall with two owned units: one merged fit-out mesh + one sign per owned unit; no shadows; the business block's own 4 meshes untouched.
const H = require('./mh'); const { ok, done } = H;
const meas = p => p.evaluate(() => { const D = window.__drive, M = window.__mall2.ML, ms = [M.frame, M.decor, ...M.faces.map(f => f.m), ...M.signs].filter(Boolean);
  D.draw(); const on = D.ri().calls, v = ms.map(m => m.visible); ms.forEach(m => m.visible = false); D.draw(); const off = D.ri().calls; ms.forEach((m, i) => m.visible = v[i]);
  return { d: on - off, on, off, vis: ms.filter(m => m.visible).length, n: ms.length, sh: ms.some(m => m.castShadow || m.receiveShadow), faces: M.faces.filter(f => f.m.visible).length, canv: M.faces.length,
    grp: window.__biz.BZ.grp.size, tris: ms.reduce((a, m) => a + (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3, 0) }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A');
  await p.evaluate(() => window.__drive.setTod(0.5)); await H.foot(p); await H.at(p, -1800, 900, 0); await H.tick(p, 4);
  let m = await meas(p); ok(m.d === 0 && m.vis === 0 && !m.sh, 'away from everything: +0', m);
  ok(m.canv === 3, 'a fixed pool of 3 billboard canvases (512x256)', m.canv);
  for (const bi of [0, 3, 5]) { const q = await p.evaluate(i => window.__mall2.mlBPos(window.__mall2.MLB[i]), bi); await H.at(p, q.x + Math.sin(q.yaw) * 30, q.z + Math.cos(q.yaw) * 30, q.yaw); await p.evaluate(() => { window.__drive.AIM.pitch = 0.15; }); await H.tick(p, 4); m = await meas(p);
    ok(m.d >= 2 && m.d <= 4 && m.faces >= 1 && m.faces <= 3 && !m.sh, 'billboard ' + bi + ' in view: +' + m.d + ' (frame + ' + m.faces + ' faces)', m); await H.shot(p, 'draw-board' + bi + '.png'); }
  await H.setCash(p, 200000); await p.evaluate(() => { const M = window.__mall2; M.mlUnitBuy('mall_u1', 'jewel'); M.mlUnitBuy('mall_u13', 'cafe'); }); await H.tick(p, 4);
  await H.atTill(p, 0, false); await H.tick(p, 6); m = await meas(p);
  ok(m.d >= 1 && m.d <= 3 && m.faces === 0 && !m.sh, 'in the mall with 2 owned units: +' + m.d + ' (fit-out + signs), no billboard faces', m); await H.shot(p, 'draw-mall.png');
  ok(m.grp === 4, 'the business block still has its 4 site meshes', m.grp);
  await H.at(p, -1800, 900, 0); await H.tick(p, 4); m = await meas(p); ok(m.d === 0, 'back outside, away: +0 (mall fit-out hidden)', m);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
