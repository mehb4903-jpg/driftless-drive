// draw calls: while racing, the race adds at most 3 draw calls (arches: 1 InstancedMesh, NPC cars: 1 InstancedMesh); shots of the arch and the NPC cars
const H = require('./rh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br, { room: 'dc' }); await H.start(p); await H.prep(p, 100000);
  await H.toStart(p, 0); await p.evaluate(() => window.__race.rcStartLobby(0, 1)); await H.tick(p, 175, 0.1); await H.tick(p, 25, 0.1);
  await p.evaluate(() => { window.__race.RC.auto = 12; }); await H.tick(p, 30, 0.1);   // slow: the NPCs pull ahead, in view
  const calls = () => p.evaluate(() => { const D = window.__drive, X = window.__race.RC; D.draw(); const on = D.ri().calls; const a = [X.arch.visible, X.cars.visible, X.arch.count, X.cars.count]; X.arch.visible = false; X.cars.visible = false; D.draw(); const off = D.ri().calls; X.arch.visible = a[0]; X.cars.visible = a[1]; return { on, off, a }; });
  const c = await calls(); console.log(JSON.stringify(c));
  ok(c.a[0] && c.a[1] && c.a[2] >= 1 && c.a[3] >= 1, 'arches and NPC cars are showing', c.a);
  ok(c.on - c.off <= 3 && c.on - c.off >= 1, 'the race adds ' + (c.on - c.off) + ' draw calls (≤ 3)');
  const sh = await p.evaluate(() => [window.__race.RC.arch.castShadow, window.__race.RC.cars.castShadow]); ok(!sh[0] && !sh[1], 'no shadow casting from race meshes');
  await H.shot(p, 'dc-npcs.png');
  // the arch in view, from behind the start line on the Oval
  await p.evaluate(() => { const X = window.__race, o = X.rcLoad(); X.RC.auto = 0; }); 
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
