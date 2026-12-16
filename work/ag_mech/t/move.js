// movement: in the crawler W walks; into a tall building it climbs the wall (pitched up the face), keeps climbing, pulls itself over the edge and walks the
// roof (never below the roof top while on it), then walks off the far edge and lands on the street. S climbs down; Space leaps off a wall. It steps onto a
// car-height block and over traffic (NPC cars do not stop it). It never ends below the ground: random drops over city, hills, sea edge and the crater
// keep P.y >= ground; a NaN or a deep fall is rescued; dropped in the sea it is back on a road. Respawn (R, D-pad down) or a short teleport off a
// wall: on the ground, level. Frozen, it crawls. R / respawn puts it back on a road, on the ground. Getting out on a wall drops it to the foot.
const H = require('./mk'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearMech(p); await H.at(p, 0, 420, 0); await H.ride(p);
  const M = (f, a) => p.evaluate(f, a); const st = () => M(() => { const D = window.__drive, C = window.__mech.CW; return { x: D.P.x, y: D.P.y, z: D.P.z, m: C.m, pit: C.pit, g: D.groundAt(D.P.x, D.P.z, D.P.y + 0.5), h: D.P.heading }; });
  /* a tall building with an open street on its west side */
  const w = await M(() => { const D = window.__drive, M = window.__mech; for (const arr of D.CITY.boxes) { if (!arr) continue; for (const q of arr) { if (q[4] < 26 || q[4] > 60 || q[1] - q[0] < 16 || q[3] - q[2] < 16) continue; const x = q[0] - 8, z = (q[2] + q[3]) / 2, g = D.groundAt(x, z, 100);
    if (g > 9 || M.cwBoxAt(x, z, g, M.CWR) || M.cwBoxAt(x - 6, z, g, M.CWR)) continue; return { q, x, z }; } } return null; });
  ok(!!w, 'a tower to climb (top ' + (w && w.q[4].toFixed(1)) + ' m)', w);
  await H.at(p, w.x, w.z, -Math.PI / 2); await H.keyDown(p, 'KeyW', true); let s, wall = false, maxPit = 0, top = false, below = false;
  for (let i = 0; i < 90; i++) { await H.tick(p, 3); s = await st(); if (s.m === 'w') { wall = true; maxPit = Math.max(maxPit, s.pit); } if (wall && s.m === 'g' && s.y > w.q[4] - 0.6) { top = true; break; } }
  ok(wall && maxPit > 1.2, 'walking into the tower: it climbs the wall, pitched up the face (pitch ' + maxPit.toFixed(2) + ')', s);
  ok(top && s.x > w.q[0] && s.x < w.q[1], 'over the edge: it stands on the roof (y ' + s.y.toFixed(1) + ', top ' + w.q[4].toFixed(1) + ')', s);
  /* walk across the roof and off the far edge */
  let onRoof = 0, minRoof = 1e9, landed = null;
  for (let i = 0; i < 120; i++) { await H.tick(p, 2); s = await st(); if (s.x > w.q[0] + 1 && s.x < w.q[1] - 1 && s.z > w.q[2] + 1 && s.z < w.q[3] - 1) { onRoof++; minRoof = Math.min(minRoof, s.y); } if (s.x > w.q[1] + 4 && s.m === 'g' && s.y < 12) { landed = s; break; } if (s.m === 'w') break; }
  await H.keyDown(p, 'KeyW', false);
  ok(onRoof > 5 && minRoof >= w.q[4] - 0.3, 'it walks across the roof, never below the roof top (' + onRoof + ' frames, min y ' + minRoof.toFixed(2) + ')', [onRoof, minRoof]);
  ok(!!landed || s.m === 'w', 'off the far edge it drops and lands on the street (or grabs the next wall)', s);
  /* S climbs down, Space leaps off */
  await H.at(p, w.x, w.z, -Math.PI / 2); await H.keyDown(p, 'KeyW', true); for (let i = 0; i < 40; i++) { await H.tick(p, 2); if ((await st()).m === 'w' && (await st()).y > 14) break; } await H.keyDown(p, 'KeyW', false);
  const yW = (await st()).y; await H.keyDown(p, 'KeyS', true); await H.tick(p, 15); await H.keyDown(p, 'KeyS', false); const yD = (await st()).y; ok((await st()).m === 'w' && yD < yW - 2, 'S climbs down the wall (' + yW.toFixed(1) + ' -> ' + yD.toFixed(1) + ')');
  await H.keyDown(p, 'Space', true); await H.tick(p, 2); await H.keyDown(p, 'Space', false); const lp = await st(); for (let i = 0; i < 60; i++) { await H.tick(p, 2); if ((await st()).m === 'g') break; } s = await st();
  ok(lp.m === 'a' && s.m === 'g' && s.x < w.q[0] - 1 && Math.abs(s.y - s.g) < 0.3, 'Space leaps off the wall and it lands on the street', [lp, s]);
  /* exit on a wall: dropped to the foot first */
  await H.at(p, w.x, w.z, -Math.PI / 2); await H.keyDown(p, 'KeyW', true); for (let i = 0; i < 40; i++) { await H.tick(p, 2); if ((await st()).m === 'w' && (await st()).y > 12) break; } await H.keyDown(p, 'KeyW', false);
  await M(() => window.__drive.getOut()); await H.tick(p, 6); const ex = await M(() => { const D = window.__drive, pk = window.__mech.D.park(); return { foot: D.foot(), pm: pk && pk.model.position.y, pg: pk && D.groundAt(pk.x, pk.z, pk.y + 0.5), rx: pk && pk.model.rotation.x, y: D.P.y }; });
  ok(ex.foot && Math.abs(ex.pm - ex.pg) < 0.6 && Math.abs(ex.rx) < 0.05, 'getting out on a wall: the crawler is parked at the foot, level', ex);
  await M(() => window.__mech.D.getIn()); await H.tick(p, 6); ok(await M(() => window.__mech.isCw() && !window.__drive.foot() && window.__mech.CW.m === 'g'), 'back in: on the ground');
  /* a car-height block and traffic */
  await H.at(p, 0, 420, 0); const blk = await M(() => { const D = window.__drive, y = D.groundAt(0, 395, 50); D.BOXES.push([-2, 2, 393, 397, y + 1.6]); return y; });
  await H.keyDown(p, 'KeyW', true); let maxY = -1e9; for (let i = 0; i < 40; i++) { await H.tick(p, 2); s = await st(); maxY = Math.max(maxY, s.y); if (s.z < 380) break; } await H.keyDown(p, 'KeyW', false);
  await M(() => window.__drive.BOXES.pop()); ok(s.z < 385 && maxY > blk + 1.2 && s.m !== 'w', 'it steps onto a car-height block and walks on (z ' + s.z.toFixed(1) + ', top ' + (maxY - blk).toFixed(2) + ' m up)', s);
  { await H.at(p, 0, 420, 0); const pin = () => M(() => { const D = window.__drive, n = D.npcs.find(q => q.live); if (!n) return null; n.x = D.P.x + 0.3; n.wz = D.P.z - 2.5; n.y = D.groundAt(n.x, n.wz, D.P.y + 1); n.yaw = Math.PI / 2; return 1; });
    const x0 = (await st()).x, z0 = (await st()).z; let pinned = 0; await H.keyDown(p, 'KeyW', true); for (let i = 0; i < 45; i++) { if (await pin()) pinned++; await H.tick(p, 1); } await H.keyDown(p, 'KeyW', false); s = await st();
    ok(pinned > 40 && z0 - s.z > 12 && Math.abs(s.x - x0) < 0.3, 'traffic: an NPC car held across its path every frame does not stop or shove it (walked ' + (z0 - s.z).toFixed(1) + ' m, sideways ' + Math.abs(s.x - x0).toFixed(2) + ')', [pinned, x0, z0, s]); }
  /* never below the ground */
  let bad = []; const pts = [[0, 300], [250, -250], [-700, 900], [1500, 1500], [-1900, 200], [-1870, 230], [3000, -2000], [-2500, -2500], [800, 1190], [4000, 4000]];
  for (const [x, z] of pts) { await M(([x, z]) => { const D = window.__drive; D.teleport(x, z, 0.7); D.P.y += 30; window.__mech.CW.m = 'a'; }, [x, z]); for (let i = 0; i < 25; i++) { await H.keyDown(p, 'KeyW', i % 3 !== 0); await H.tick(p, 2); s = await st(); if (!(Number.isFinite(s.y) && s.y >= s.g - 0.06)) bad.push([x, z, s]); } }
  await H.keyDown(p, 'KeyW', false); ok(bad.length === 0, 'drops and walks over city, hills, the crater and the coast: never below the ground (' + pts.length + ' places)', bad.slice(0, 3));
  await M(() => { window.__drive.P.y = NaN; }); await H.tick(p, 3); s = await st(); ok(Number.isFinite(s.y) && Math.abs(s.y - s.g) < 0.5 && s.m === 'g', 'a NaN height is rescued onto the ground', s);
  await M(() => { window.__drive.P.y = -900; }); await H.tick(p, 3); s = await st(); ok(s.y >= s.g - 0.05, 'a fall below the world is rescued', s);
  /* the sea: a leap off the coast lands it in deep water; it is back on a road soon (as a car) */
  { const sea = await M(() => { const D = window.__drive; for (let x = -1200; x > -6000; x -= 40) { const g = D.groundAt(x, 200, 50); if (g < -8) return { x, g }; } for (let z = 1300; z < 6000; z += 40) { const g = D.groundAt(0, z, 50); if (g < -8) return { x: 0, z, g }; } return null; });
    ok(!!sea, 'deep sea found', sea); await M(s => { const D = window.__drive; D.teleport(s.x, s.z || 200, 0); D.P.y = 6; window.__mech.CW.m = 'a'; }, sea); for (let i = 0; i < 40; i++) await H.tick(p, 3); await p.waitForTimeout(700); await H.tick(p, 10); s = await st();   /* base respawn waits 380 ms of real time */
    ok(s.y > -1 && s.m === 'g' && Math.abs(s.y - s.g) < 0.6, 'dropped into deep sea: back on a road within seconds, on the ground', s); }
  /* respawn from a wall (R and the pad's D-pad down), and a short teleport from a wall */
  for (const how of ['R', 'pad', 'tp']) { await H.tick(p, 30); await H.at(p, w.x, w.z, -Math.PI / 2); await H.keyDown(p, 'KeyW', true); for (let i = 0; i < 70; i++) { await H.tick(p, 2); s = await st(); if (s.m === 'w' && s.y > 15) break; }
    const on = s.m === 'w' && s.y > 15; if (!on) console.log('not on wall', how, JSON.stringify(s), await M(() => [document.getElementById('bAuto').getAttribute('aria-pressed'), window.__drive.inp.thr, window.__mech.D.car().id, window.__drive.foot()]));
    if (how === 'R') await H.key(p, 'KeyR'); else if (how === 'pad') { await M(() => { const b = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, b), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; window.__pad.buttons[13] = { pressed: true, value: 1 }; }); await H.tick(p, 1); await M(() => { window.__pad.buttons[13] = { pressed: false, value: 0 }; }); }
    else await M(([x, z]) => window.__mech.D.teleport(x - 10, z, 0), [w.x, w.z]);   /* the in-game binding (travel, the GP grid), not __drive's copy */
    await H.keyDown(p, 'KeyW', false); await H.tick(p, 70); await p.waitForTimeout(700); await H.tick(p, 10); s = await st(); await M(() => { navigator.getGamepads = () => []; });
    ok(on && s.m === 'g' && Math.abs(s.y - s.g) < 0.6 && Math.abs(s.pit) < 0.05, (how === 'tp' ? 'a short teleport' : how === 'R' ? 'R' : 'D-pad down') + ' from high on a wall: on the ground, level', [on, s]); }
  /* frozen: it crawls (as a car) */
  await H.at(p, 0, 420, 0); await M(() => { window.__drive.P.frozenT = 3; }); const zf0 = (await st()).z; await H.keyDown(p, 'KeyW', true); await H.tick(p, 60); await H.keyDown(p, 'KeyW', false); const zf1 = (await st()).z;
  ok(zf0 - zf1 < 9 && zf0 - zf1 > 0.2, 'iced by a missile: it crawls (' + (zf0 - zf1).toFixed(1) + ' m in 2 s, about 30 m when thawed)', [zf0, zf1]); await M(() => { window.__drive.P.frozenT = 0; });
  /* respawn */
  await M(() => window.__mech.D.respawn(false)); await H.tick(p, 60); await p.waitForTimeout(700); await H.tick(p, 10); s = await st(); const rd = await M(() => { const D = window.__drive; return window.__mech.isCw() && !D.foot(); });
  ok(rd && s.m === 'g' && Math.abs(s.y - s.g) < 0.6, 'respawn: back on the road, on the ground, still the crawler', s);
  await H.keyDown(p, 'KeyR', true); await H.tick(p, 1); await H.keyDown(p, 'KeyR', false); await H.key(p, 'KeyR'); await H.tick(p, 60); s = await st(); ok(s.m === 'g' && Math.abs(s.y - s.g) < 0.6, 'R: the same', s);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
