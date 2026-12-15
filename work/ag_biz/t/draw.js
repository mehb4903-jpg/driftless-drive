// draw calls: our meshes on vs off. Away from every site +0; downtown (four sites in one merged mesh) +1; each beach and the Speedway +1; no shadows; screenshots of each kind
const H = require('./bh.js'), ok = H.ok;
const meas = p => p.evaluate(() => { const D = window.__drive, ms = [...window.__biz.BZ.grp.values()].map(q => q.m);
  D.draw(); const on = D.ri().calls, v = ms.map(m => m.visible); ms.forEach(m => m.visible = false); D.draw(); const off = D.ri().calls; ms.forEach((m, i) => m.visible = v[i]);
  return { d: on - off, on, off, vis: ms.filter(m => m.visible).length, n: ms.length, sh: ms.some(m => m.castShadow || m.receiveShadow), mats: new Set(ms.map(m => m.material.uuid)).size, tris: ms.reduce((a, m) => a + m.geometry.attributes.position.count / 3, 0) }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await p.evaluate(() => window.__drive.setTod(0.5)); await H.foot(p); await H.at(p, -1800, 900, 0); await H.tick(p, 4);
  let m = await meas(p); ok(m.d === 0 && m.vis === 0, 'away from every site: +0', m);
  ok(m.n === 4 && m.mats === 1 && !m.sh && m.tris < 6000, m.n + ' site meshes, one shared material, no shadows, ' + m.tris + ' triangles', m);
  for (const [id, name, off] of [['ice_park', 'ice', 6], ['dog_look', 'dog', 6], ['wash', 'wash', 14], ['lot_mall', 'lotmall', 9], ['ice_beach', 'beachS', 7], ['dog_beach', 'beachN', 7], ['lot_race', 'lotrace', 12]]) {
    await H.atBiz(p, id, off); await p.evaluate(() => { window.__drive.AIM.pitch = 0.25; }); await H.tick(p, 4); m = await meas(p);
    ok(m.d === 1 && m.vis === 1 && !m.sh, id + ' in view: +' + m.d + ' (' + m.off + ' -> ' + m.on + ')', m); await H.shot(p, 'site-' + name + '.png'); }
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
