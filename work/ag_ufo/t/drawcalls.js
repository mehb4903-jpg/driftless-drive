// draw calls: everything of ours on vs off. A UFO event in view (saucer + beam + pickups/lights instanced) <= +3; the night market <= +3;
// the newsstand kiosk alone +1; away from all of it +0. No shadow casting.
const H = require('./uh.js'), ok = H.ok;
const meas = p => p.evaluate(() => { const D = window.__drive, U = window.__ufo, ms = [U.UF.saucer, U.UF.beam, U.UF.box, U.NM.mesh, U.NM.glow, U.NM.sign].filter(Boolean);
  D.draw(); const on = D.ri().calls, v = ms.map(m => m.visible); ms.forEach(m => m.visible = false); D.draw(); const off = D.ri().calls; ms.forEach((m, i) => m.visible = v[i]);
  return { d: on - off, on, off, vis: ms.filter(m => m.visible).length, sh: ms.some(m => m.castShadow) }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await p.evaluate(() => { localStorage.removeItem('dd-haul'); localStorage.removeItem('dd-ufo'); window.__fish.FI.rec = null; window.__ufo.UF.rec = null; });
  // nothing nearby, daytime
  await p.evaluate(() => window.__drive.setTod(0.5)); await H.foot(p); await H.at(p, -1800, 900, 0); await H.tick(p, 4);
  let m = await meas(p); ok(m.d === 0 && m.vis === 0, 'away from everything: +0', m);
  // the newsstand kiosk
  const k = await p.evaluate(() => window.__ufo.nwKiosk()); await H.at(p, k.x + 10, k.z, Math.PI / 2); await H.tick(p, 3);
  m = await meas(p); ok(m.d <= 1, 'at the newsstand: +' + m.d, m);
  // a UFO event, hovering with its beam and its drops down
  const e = await H.nextEv(p, H.VT0); const t = e.drops[e.drops.length - 1].t + 4000;
  await H.setT(p, t); await H.at(p, e.x + 30, e.z + 30, Math.atan2(-(e.x - e.x - 30), -(e.z - e.z - 30))); await p.evaluate(() => { window.__drive.AIM.pitch = 0.5; }); await H.tick(p, 6);
  const st = await p.evaluate(() => { const U = window.__ufo; return { s: U.UF.saucer.visible, b: U.UF.beam.visible, n: U.UF.box.count }; });
  m = await meas(p); ok(st.s && st.b && st.n > 12 && m.d <= 3 && !m.sh, 'UFO event in view (saucer, beam, ' + st.n + ' lights/pickups): +' + m.d + ' (' + m.off + ' -> ' + m.on + ')', [st, m]);
  await H.shot(p, 'draw-ufo.png');
  // the night market
  const sp = await p.evaluate(() => { const U = window.__ufo; window.__drive.setTod(0.02); return U.nmSpotOf(U.nmNight(window.__vt)); });
  await H.setT(p, t + 20 * 60000); await p.evaluate(() => window.__drive.setTod(0.02));
  const sp2 = await p.evaluate(() => { const U = window.__ufo; return U.nmSpotOf(U.nmNight(window.__vt)); });
  await H.at(p, sp2.x + Math.cos(sp2.yaw) * 12, sp2.z + Math.sin(sp2.yaw) * 12, 0); await H.tick(p, 6);
  m = await meas(p); ok(m.vis >= 3 && m.d <= 3 && !m.sh, 'night market in view: +' + m.d + ' (' + m.off + ' -> ' + m.on + ')', m);
  // leaving: the market meshes are freed
  await H.at(p, sp2.x + 1200, sp2.z, 0); await H.tick(p, 4); ok(await p.evaluate(() => !window.__ufo.NM.mesh), 'far from the market its meshes are disposed');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
