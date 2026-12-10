// V114 ocean on the GitHub build: swim + dive (air meter does not kill at once), speedboat at a harbour (drive 10 s), the
// submarine (dive + surface), a wreck chest pays once a day (dd-wreck), reload with dd-car speedboat/sub falls back safely,
// the on-foot camera body position, GPS snapping of a sea waypoint, perf numbers. GFX=light|classic|ultra (default light = LOWPC on desktop).
const { ck, newCtx, main, sleep, URL0, shot } = require('./common');
const GFX = process.env.GFX || 'light';
main(async b => {
  const ctx = await newCtx(b, { viewport: { width: 1100, height: 650 } });
  await ctx.addInitScript(q => { try { if (!sessionStorage.getItem('oc-init')) { sessionStorage.setItem('oc-init', '1'); localStorage.setItem('dd-gfx', q); } } catch (e) {} }, GFX);
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  const go = async () => { await p.waitForSelector('#go', { timeout: 180000 }); await p.click('#go', { noWaitAfter: true, timeout: 120000 }); await sleep(3500); };
  await p.goto(URL0, { timeout: 180000 }); await go();
  const hooks = await p.evaluate(() => !!(__drive.OC && __drive.OCLOOT && __drive.subEnter && __drive.ocBoard && __drive.OC.slips));
  ck(GFX + ': ocean hooks on __drive', hooks); if (!hooks) return;
  await p.waitForFunction(() => __drive.OC.init && __drive.OC.slips.length >= 2, null, { timeout: 120000 }).catch(() => {});
  const slips = await p.evaluate(() => __drive.OC.slips.map(s => ({ id: s.id, x: s.x, z: s.z, s: s.s, hd: s.hd, g: __drive.seaFloor(s.x, s.z, 5) })));
  ck(GFX + ': two harbour slips in water', slips.length === 2 && slips.every(s => s.g < -0.5), slips);
  const s0 = slips[0];
  // on foot: camera body position (GitHub-only on-foot camera scaling still applied through the ocean + Mind Remote wraps)
  await p.evaluate(() => { __drive.P.vx = 0; __drive.P.vz = 0; __drive.toggleFoot(); }); await sleep(4000);
  const proj = () => p.evaluate(() => { const v = new THREE.Vector3(__drive.P.x, __drive.P.y + 0.9, __drive.P.z).project(__drive.camera); return [+v.x.toFixed(3), +v.y.toFixed(3)]; });
  const cams = []; for (let i = 0; i < 2; i++) { cams.push(await proj()); await p.keyboard.press('KeyC'); await sleep(1800); }
  await p.keyboard.press('KeyC'); await sleep(1200);
  ck(GFX + ': on-foot body centre at the same screen spot, chase vs high camera', Math.abs(cams[0][0] - cams[1][0]) < 0.03 && Math.abs(cams[0][1] - cams[1][1]) < 0.04, cams);
  // swim: 45 m off the slip, seaward
  await p.evaluate(s => { __drive.teleport(s.x, s.z + s.s * 45, s.hd); __drive.P.y = -0.3; __drive.P.vy = 0; }, s0); await sleep(3000);   // teleport drops you on the sea floor: start at the surface
  let st = await p.evaluate(() => ({ swim: __drive.OC.swim, y: __drive.P.y, car: __drive.car(), hud: !document.getElementById('ocHud').hidden }));
  const hb = await p.evaluate(() => { const a = document.getElementById('ocHud').getBoundingClientRect(), m = document.getElementById('mini').getBoundingClientRect(); return { hud: [a.left, a.top, a.right, a.bottom].map(Math.round), mini: [m.left, m.top, m.right, m.bottom].map(Math.round) }; });
  ck(GFX + ': desktop swim HUD clear of the minimap', !(hb.hud[0] < hb.mini[2] && hb.mini[0] < hb.hud[2] && hb.hud[1] < hb.mini[3] && hb.mini[1] < hb.hud[3]), hb);
  ck(GFX + ': swimming at the surface (ocHud shown)', st.swim && st.car === 'foot' && st.hud && st.y > -2, st);
  const ri0 = await p.evaluate(() => __drive.ri()); await shot(p, `ocean_${GFX}_surface.png`);
  await p.keyboard.press('ControlLeft'); await p.waitForFunction(() => __drive.P.y < -3, null, { timeout: 30000 }).catch(() => {}); await sleep(1500);
  st = await p.evaluate(() => ({ under: __drive.OC.under, dive: __drive.OC.dive, y: __drive.P.y, air: __drive.OC.air, hp: __drive.PH.v, uw: +getComputedStyle(document.getElementById('ocUW')).opacity }));
  ck(GFX + ': dive: under water, air dropping, alive, overlay on', st.under && st.y < -1 && st.air < 30 && st.hp > 50 && st.uw > 0.3, st);
  const ri1 = await p.evaluate(() => __drive.ri()); await shot(p, `ocean_${GFX}_under.png`);
  await p.keyboard.press('ControlLeft'); await p.keyboard.down('Space'); await p.waitForFunction(() => !__drive.OC.under, null, { timeout: 40000 }).catch(() => {}); await p.keyboard.up('Space'); await sleep(1500);
  st = await p.evaluate(() => ({ under: __drive.OC.under, y: __drive.P.y, air: __drive.OC.air }));
  ck(GFX + ': surface again', !st.under && st.y > -1.5, st);
  // speedboat at the slip
  await p.evaluate(s => { __drive.teleport(s.x + 3, s.z, s.hd); }, s0); await sleep(2500);
  const near = await p.evaluate(() => ({ near: !!__drive.OC.near, act: !document.getElementById('ocAct').hidden }));
  ck(GFX + ': near the moored boat (ocAct shown)', near.near && near.act, near);
  await p.keyboard.press('KeyF'); await sleep(2500);
  const b0 = await p.evaluate(() => ({ car: __drive.car(), x: __drive.P.x, z: __drive.P.z, y: __drive.P.y }));
  await p.keyboard.down('KeyW'); await sleep(10000); await p.keyboard.up('KeyW'); await sleep(500);
  const b1 = await p.evaluate(() => ({ car: __drive.car(), x: __drive.P.x, z: __drive.P.z, y: __drive.P.y }));
  ck(GFX + ': speedboat boarded and driven 10 s on the water', b0.car === 'speedboat' && b1.car === 'speedboat' && Math.hypot(b1.x - b0.x, b1.z - b0.z) > 10 && Math.abs(b1.y) < 2, { b0, b1 });
  await shot(p, `ocean_${GFX}_boat.png`);
  // submarine: dive and surface
  await p.evaluate(() => __drive.subEnter()); await sleep(2500);
  const u0 = await p.evaluate(() => ({ car: __drive.car(), y: __drive.P.y }));
  await p.evaluate(() => { __drive.OC.tDn = true; }); await sleep(6000); await p.evaluate(() => { __drive.OC.tDn = false; });
  const u1 = await p.evaluate(() => ({ car: __drive.car(), y: __drive.P.y, g: __drive.seaFloor(__drive.P.x, __drive.P.z, __drive.P.y) }));
  await shot(p, `ocean_${GFX}_sub.png`); const ri2 = await p.evaluate(() => __drive.ri());
  await p.evaluate(() => { __drive.OC.tUp = true; }); await sleep(7000); await p.evaluate(() => { __drive.OC.tUp = false; });
  const u2 = await p.evaluate(() => ({ car: __drive.car(), y: __drive.P.y, sub: localStorage.getItem('dd-car') }));
  ck(GFX + ': sub dives and surfaces', u0.car === 'sub' && u1.y < u0.y - 1 && u2.y > u1.y + 0.8, { u0, u1, u2 });
  // wreck chest: once a day
  const w = await p.evaluate(() => { const D = __drive, w = D.OC.wrecks[0]; D.getOut && D.getOut(); return { x: w.cw.x, y: w.cw.y, z: w.cw.z, n: D.OC.wrecks.length, cash: D.MONEY.v }; });
  await sleep(1500); await p.evaluate(() => { if (__drive.car() !== 'foot') __drive.toggleFoot(); }); await sleep(1500);
  const put = () => p.evaluate(w => { const D = __drive; D.teleport(w.x, w.z, 0); D.OC.swim = true; D.OC.under = true; D.OC.dive = false; D.P.y = w.y - 0.3; D.P.vy = 0; }, w);
  await put(); await sleep(1200); await put(); await sleep(1500);
  const c1 = await p.evaluate(() => ({ cash: __drive.MONEY.v, g: __drive.OCLOOT.g.slice(), ls: localStorage.getItem('dd-wreck') }));
  await put(); await sleep(1500);
  const c2 = await p.evaluate(() => ({ cash: __drive.MONEY.v, g: __drive.OCLOOT.g.slice() }));
  ck(GFX + ': wreck chest pays $10,000 once (dd-wreck saved), not twice', c1.cash - w.cash === 10000 && c1.g[0] === 1 && c2.cash === c1.cash && /"g":\[1/.test(c1.ls || ''), { w, c1, c2 });
  await p.reload(); await go();
  const c3 = await p.evaluate(() => ({ g: __drive.OCLOOT.g.slice(), cash: __drive.MONEY.v }));
  ck(GFX + ': after reload the chest stays emptied today', c3.g[0] === 1, c3);
  // GPS: a waypoint in the open sea snaps to a road node; the route never leaves the road grid
  await p.evaluate(() => { const D = __drive; D.travelTo(D.POI.find(q => q.id === 'harbourN')); }); await sleep(3000);   // start the route from a road (North Harbour's dock road)
  const gps = await p.evaluate(async s => { const D = __drive, G = window.__gps; const lw = D.OC.wrecks[1], wx = lw.x, wz = lw.z;   // the lake wreck: wet, and inside the GPS map limits (the harbour sea is outside them) G.gpsSet(wx, wz); for (let i = 0; i < 40 && !G.GPS.pts; i++) await new Promise(r => setTimeout(r, 250));
    const pts = G.GPS.pts || []; let wet = 0, minF = 1e9; for (let i = 0; i < pts.length; i++) { const q = pts[i], x = q.x !== undefined ? q.x : q[0], z = q.z !== undefined ? q.z : q[1]; const f = D.seaFloor(x, z, 60); minF = Math.min(minF, f); if (f < -1.5) wet++; }
    const e = pts.length ? pts[pts.length - 1] : null; G.gpsClear(); return { n: pts.length, wet, minF: +minF.toFixed(1), sea: +D.seaFloor(wx, wz, 5).toFixed(1), end: e }; }, s0);
  ck(GFX + ': GPS waypoint in a lake: route built, every route point on a road (none in deep water)', gps.n > 1 && gps.sea < -5 && gps.wet === 0, gps);
  // reload with dd-car = speedboat / sub
  for (const id of ['speedboat', 'sub']) {
    await p.evaluate(id => { localStorage.setItem('dd-car', id); }, id); await p.reload(); await go();
    await p.waitForFunction(() => __drive.car() !== 'speedboat' || __drive.seaFloor(__drive.P.x, __drive.P.z, __drive.P.y + 0.5) < -0.5, null, { timeout: 40000 }).catch(() => {});   // a boat on land moves to the harbour after ~0.4 s of game time
    const r = await p.evaluate(() => ({ car: __drive.car(), x: __drive.P.x, z: __drive.P.z, y: __drive.P.y, g: __drive.seaFloor(__drive.P.x, __drive.P.z, __drive.P.y + 0.5) }));
    ck(GFX + `: boot with dd-car=${id}: safe (a land car, or the boat in harbour water)`, (r.car !== 'sub') && (r.car !== 'speedboat' || r.g < -0.5), r);
  }
  console.log('INFO ri surface/under/sub', JSON.stringify({ ri0, ri1, ri2 }));
  ck(GFX + ': no page errors', errs.length === 0, errs);
});
