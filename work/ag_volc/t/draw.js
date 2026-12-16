// draw calls (renderer.info, the same frame drawn with the volcano's five objects shown and hidden, the camera aimed at the summit). In town (2.6 km
// off) idle: +0; in town mid-eruption: +2 (glow sprite, ash points). 300 m from the summit with the gold field open: +4 (merged crown, crust lava mesh, veins, smoke); the same spot
// mid-eruption: +4 (crown, lava, glow, ash; no veins). No shadows on any. No allocation per frame: the geometry and texture counts stay put over 3 s of
// eruption, and the lava geometry is the same object. Triangle counts are printed.
const H = require('./vh'); const { ok, done } = H;
const meas = (p, f, t) => p.evaluate(([f, t]) => { const D = window.__drive, V = window.__volc.VC, L = [V.crown, V.lava, V.glow, V.plume, V.veins], c = D.cam();
  const aim = () => { c.position.set(f[0], f[1], f[2]); c.lookAt(t[0], t[1], t[2]); c.updateMatrixWorld(true); }; aim(); D.draw(); const on = D.ri().calls, vis = L.map(m => m.visible);
  L.forEach(m => { m.visible = false; }); aim(); D.draw(); const off = D.ri().calls; L.forEach((m, i) => { m.visible = vis[i]; }); aim(); D.draw(); return { d: on - off, vis: vis.map(v => v ? 1 : 0).join(''), sh: L.some(m => m.castShadow || m.receiveShadow) }; }, [f, t]);
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearVolc(p); await p.evaluate(() => window.__drive.setTod(0.5)); await H.foot(p);
  const e = await H.nextE(p, H.VT0 + 3600000); const S = await p.evaluate(() => { const s = window.__volc.vcSite(); return { x: s.x, z: s.z, y: s.y }; });
  const near = async () => { const x = S.x + 212, z = S.z + 212; await H.at(p, x, z, Math.atan2(S.x - x, S.z - z)); await H.tick(p, 4); };
  const top = [S.x, S.y - 10, S.z], nearCam = [S.x + 230, S.y + 55, S.z + 230], townCam = async () => { const c = await p.evaluate(() => window.__drive.cam().position.toArray()); return c; };
  await H.setT(p, e.a - 60 * 60000); await H.at(p, 0, 0, Math.atan2(S.x, S.z)); await H.tick(p, 4);
  const tc = await townCam(); let m = await meas(p, tc, top); ok(m.d === 0 && !m.sh, 'in town, idle, looking at the volcano: +0', m);
  await H.setT(p, e.a + 100000); await H.tick(p, 4); m = await meas(p, tc, top); ok(m.d === 2 && m.vis === '00110' && !m.sh, 'in town, mid-eruption, looking at the volcano: +2 (glow, ash)', m); await p.screenshot({ path: H.SHOTS + '/draw-town-erupt.png' });
  await H.setT(p, e.a - 60 * 60000); await near(); m = await meas(p, nearCam, top); ok(m.d === 4 && m.vis === '11011' && !m.sh, '300 m from the summit, the gold field open: +4 (crown, crust, smoke, veins)', m);
  await H.setT(p, e.a + 100000); await near(); m = await meas(p, nearCam, top); ok(m.d === 4 && m.vis === '11110' && !m.sh, 'the same spot mid-eruption: +4 (crown, lava, glow, ash)', m); await p.screenshot({ path: H.SHOTS + '/draw-near-erupt.png' });
  for (let k = 0; k < 20; k++) { await H.tick(p, 10); await p.evaluate(() => window.__drive.draw()); }   /* let the terrain around the spot load and upload first */
  const a0 = await p.evaluate(() => { const D = window.__drive, r = D.ri(); return { g: r.geos, t: r.tex, lg: window.__volc.VC.lava.geometry.uuid, pg: window.__volc.VC.plume.geometry.uuid, vg: window.__volc.VC.veins.geometry.uuid, cg: window.__volc.VC.crown.geometry.uuid }; });
  for (let k = 0; k < 9; k++) { await H.tick(p, 10); await p.evaluate(() => window.__drive.draw()); }
  const a1 = await p.evaluate(() => { const D = window.__drive, r = D.ri(); return { g: r.geos, t: r.tex, lg: window.__volc.VC.lava.geometry.uuid, pg: window.__volc.VC.plume.geometry.uuid, vg: window.__volc.VC.veins.geometry.uuid, cg: window.__volc.VC.crown.geometry.uuid }; });
  ok(a1.g === a0.g && a1.t === a0.t && a1.lg === a0.lg && a1.pg === a0.pg && a1.vg === a0.vg && a1.cg === a0.cg, '3 s of eruption: geometries ' + a0.g + ' -> ' + a1.g + ', textures ' + a0.t + ' -> ' + a1.t + ', the same volcano geometries', [a0, a1]);
  const tri = await p.evaluate(() => { const V = window.__volc.VC, t = x => (x.index ? x.index.count : x.attributes.position.count) / 3; return { crown: t(V.crown.geometry), lava: t(V.lava.geometry), veinEach: t(V.veins.geometry), veins: V.veins.count, ash: V.pn }; });
  console.log('triangles', JSON.stringify(tri)); ok(tri.crown < 20000 && tri.lava < 20000 && tri.veins <= 24, 'cheap: crown ' + tri.crown + ', lava ' + tri.lava + ' triangles, ' + tri.veins + ' vein instances x ' + tri.veinEach + ', ' + tri.ash + ' ash points', tri);
  /* LIGHT? the ash buffer is the 72-point one built at boot; the volcano adds no light and no shadow caster */
  const sc = await p.evaluate(() => { let lights = 0, cast = 0; const V = window.__volc.VC; for (const o of [V.crown, V.lava, V.glow, V.plume, V.veins]) o.traverse(c => { if (c.isLight) lights++; if (c.castShadow) cast++; }); return { lights, cast }; });
  ok(sc.lights === 0 && sc.cast === 0, 'no lights, no shadow casters', sc);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
