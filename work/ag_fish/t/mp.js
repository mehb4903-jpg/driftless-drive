// mp + draw calls: two pages in a mock room. A fishes at the pier: A's presence carries fh, B sees A's rod and line; A digs: B sees dust.
// Bad fh values are ignored. Fish and cash stay local. Draw calls: the fishing meshes add at most +3 (rods, lines, crates = 1 instanced mesh; stalls = 1).
const H = require('./fh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch();
  const A = await H.open(br, { room: 'pa' }), B = await H.open(br, { room: 'pb' });
  const sync = async () => { const [pa, pb] = await Promise.all([A.evaluate(() => [window.__myPres, window.__vt]), B.evaluate(() => [window.__myPres, window.__vt])]);
    await Promise.all([B.evaluate(([pr, vt]) => { if (pr) window.__peers.pa = { peer: 'pa', sameTab: false, kind: 'viewer', presence: pr, updatedAt: vt }; }, pa), A.evaluate(([pr, vt]) => { if (pr) window.__peers.pb = { peer: 'pb', sameTab: false, kind: 'viewer', presence: pr, updatedAt: vt }; }, pb)]); };
  const step = async n => { for (let i = 0; i < n; i++) { await Promise.all([H.tick(A, 1), H.tick(B, 1)]); await sync(); } };
  const q = await H.pier(A); await H.foot(B); await H.at(B, q.x - 14, q.z + 6, -Math.PI / 2 + 0.5);
  await step(10); ok(await A.evaluate(() => window.__myPres && !('fh' in window.__myPres)), 'not fishing: no fh key in the presence');
  const cashB = await H.cash(B), haulB = (await H.haul(B)).items.length;
  // A casts
  await A.keyboard.down('KeyF'); await step(10); await A.keyboard.up('KeyF'); await step(25);
  let pr = await A.evaluate(() => window.__myPres); ok(Array.isArray(pr.fh) && pr.fh[0] === 2 && JSON.stringify(pr.fh).length <= 20, 'A\'s presence carries fh ' + JSON.stringify(pr.fh) + ' (' + JSON.stringify(pr.fh).length + ' B)');
  let rem = await B.evaluate(() => window.__fish.FI.rem.slice()); const ap = await A.evaluate(() => [window.__drive.P.x, window.__drive.P.z]);
  ok(rem.length === 1 && rem[0].st === 2 && Math.hypot(rem[0].px - ap[0], rem[0].pz - ap[1]) < 4, 'B sees A\'s rod and line', rem);
  ok(await B.evaluate(() => { const X = window.__fish.FI; return X.box.visible && X.box.count >= 3 && X.st === 0; }), 'B draws them on its own instanced mesh (B is not fishing)');
  await B.evaluate(() => { window.__drive.AIM.yaw = -Math.PI / 2 + 0.5; }); await step(4); await H.shot(B, 'mp-b-sees-rod.png');
  // draw calls on B: everything of ours on vs off
  const calls = await B.evaluate(() => { const D = window.__drive, X = window.__fish.FI; D.draw(); const on = D.ri().calls; const v = [X.box.visible, X.stallMesh && X.stallMesh.visible]; X.box.visible = false; if (X.stallMesh) X.stallMesh.visible = false; D.draw(); const off = D.ri().calls; X.box.visible = v[0]; if (X.stallMesh) X.stallMesh.visible = v[1]; return { on, off, box: X.box.count, sh: X.box.castShadow || (X.stallMesh && X.stallMesh.castShadow) }; });
  ok(calls.on - calls.off <= 3 && !calls.sh, 'draw calls with a remote rod, stalls in view: +' + (calls.on - calls.off) + ' (' + calls.off + ' -> ' + calls.on + '), no shadows', calls);
  const callsA = await A.evaluate(() => { const D = window.__drive, X = window.__fish.FI; D.draw(); const on = D.ri().calls; const v = [X.box.visible, X.stallMesh.visible]; X.box.visible = false; X.stallMesh.visible = false; D.draw(); const off = D.ri().calls; X.box.visible = v[0]; X.stallMesh.visible = v[1]; return { on, off }; });
  ok(callsA.on - callsA.off <= 3, 'draw calls while fishing: +' + (callsA.on - callsA.off), callsA);
  // A stops: B's rod goes
  await A.evaluate(() => window.__fish.fiStop()); await step(6);
  ok(await A.evaluate(() => !('fh' in window.__myPres)) && await B.evaluate(() => window.__fish.FI.rem.length === 0), 'A stops: fh leaves the presence and B\'s rod goes');
  // A digs: B sees dust
  await A.evaluate(() => { const X = window.__fish.FI, D = window.__drive; X.st = 9; X.dig = { x: Math.round(D.P.x - 3), z: Math.round(D.P.z), id: 'test' }; X.digT = 0; }); await step(3);
  pr = await A.evaluate(() => window.__myPres.fh); ok(pr && pr[0] === 4, 'digging: fh says 4', pr);
  rem = await B.evaluate(() => window.__fish.FI.rem.slice()); ok(rem.length === 1 && rem[0].st === 4, 'B sees A digging (mound + dust)', rem);
  await A.evaluate(() => { const X = window.__fish.FI; X.st = 0; X.dig = null; }); await step(4);
  // bad fh is ignored
  ok(await B.evaluate(() => { const F = window.__fish; return [[5, 0, 0], [0, 1, 1], [1, 0.5, 2], [1, 1], 'x', [1, 99999, 0], { a: 1 }, [1, 0, 0, 0], null].every(v => F.fiOk(v) === null) && !!F.fiOk([3, -100, 200]); }), 'bad fh values are refused');
  await B.evaluate(() => { window.__peers.pa.presence = Object.assign({}, window.__peers.pa.presence, { fh: [2, 'x', 3] }); }); await Promise.all([H.tick(A, 1), H.tick(B, 1)]);
  ok(await B.evaluate(() => window.__fish.FI.rem.length === 0), 'a malformed fh shows nothing');
  await B.evaluate(([x, z]) => { window.__peers.pa.presence = Object.assign({}, window.__peers.pa.presence, { fh: [2, Math.round(x + 900), Math.round(z)] }); }, ap); await Promise.all([H.tick(A, 1), H.tick(B, 1)]);
  ok(await B.evaluate(() => window.__fish.FI.rem.length === 0), 'a bobber 900 m from its player shows nothing');
  ok(await H.cash(B) === cashB && (await H.haul(B)).items.length === haulB, 'B gets no fish or cash from A');
  const sz = await A.evaluate(() => JSON.stringify(window.__myPres).length); console.log('presence size A', sz);
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
