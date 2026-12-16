const H = require('./gh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a');
  const w = await H.nextWin(p, H.VT0); await H.inStorm(p, w);
  const info = await p.evaluate(() => { const G = window.__gal, T = window.THREE, q = G.gnPose(G.gnCur(Date.now())); const v = new T.Vector3(0, 73, -9).applyMatrix4(q.m), v2 = new T.Vector3(0, 71, 9).applyMatrix4(q.m); return { fore: [v.x, v.y, v.z], miz: v2.y, x: q.x, z: q.z, yaw: q.yaw }; });
  console.log(JSON.stringify(info));
  /* from the surface, 90 m off, looking at her */
  await H.foot(p); const look = async (dx, dz, y, pitch, name) => { await p.evaluate(([x, z, y, pitch]) => { const D = window.__drive; D.teleport(x, z, 0); D.P.y = y; D.P.vx = D.P.vy = D.P.vz = 0; }, [info.x + dx, info.z + dz, y, pitch]);
    for (let k = 0; k < 8; k++) { await p.evaluate(([x, z, y, pitch, tx, tz]) => { const D = window.__drive; D.P.x = x; D.P.z = z; D.P.y = y; D.P.vx = D.P.vy = D.P.vz = 0; D.AIM.yaw = Math.atan2(-(tx - x), -(tz - z)); D.AIM.pitch = pitch; window.__gal.GN.lx = null; }, [info.x + dx, info.z + dz, y, pitch, info.x, info.z]); await H.tick(p, 1); }
    console.log(name, JSON.stringify(await p.evaluate(() => ({ ri: window.__drive.ri(), vis: [window.__gal.GN.mesh.visible, window.__gal.GN.box.visible], y: window.__drive.P.y })))); await H.shot(p, name); };
  await look(70, 70, -0.36, 0.35, 'ex_masts.png');
  await look(18, 18, -50, -0.45, 'ex_above.png');
  await look(10, 4, -60, -0.25, 'ex_near.png');
  await br.close(); })();
