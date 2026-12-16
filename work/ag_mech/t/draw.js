// draw calls (renderer.info, the same frame drawn with our objects shown and hidden): the ridden crawler +3 (merged body, the visor/cannon glow, one
// InstancedMesh for the 42 leg segments); the hangar +1 within 500 m,
// +0 far away; a crawler waiting at the hangar +3 more; a remote crawler +3. No castShadow / receiveShadow anywhere in any crawler or the hangar.
const H = require('./mk'); const { ok, done } = H;
const meas = (p, which) => p.evaluate(w => { const D = window.__drive, M = window.__mech, C = M.CW; const L = (w === 'player' ? [M.D.mesh()] : w === 'hangar' ? [C.hangar] : w === 'disp' ? [C.disp] : [...M.D.rem().values()].map(r => r.mesh)).filter(Boolean);
  D.draw(); const on = D.ri().calls, vis = L.map(m => m.visible); L.forEach(m => { m.visible = false; }); D.draw(); const off = D.ri().calls; L.forEach((m, i) => { m.visible = vis[i]; });
  return { d: on - off, vis, sh: L.reduce((a, m) => a + M.D.shadows(m) + (() => { let n = 0; m.traverse(c => { if (c.receiveShadow) n++; }); return n; })(), 0) }; }, which);
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br); const p = await W.add('a'); await H.clearMech(p); await H.foot(p); await H.at(p, 0, 420, 0); await H.ride(p);
  let m = await meas(p, 'player'); ok(m.d === 3 && m.sh === 0, 'the ridden crawler: +3 draw calls, no shadows', m);
  const tri = await p.evaluate(() => { const m = window.__mech.D.mesh(); let t = 0, legs = 0; m.traverse(c => { if (c.isMesh) { const g = c.geometry, n = (g.index ? g.index.count : g.attributes.position.count) / 3; if (c.isInstancedMesh) legs = n * c.count; else t += n; } }); return { body: t, legs }; });
  console.log('triangles', JSON.stringify(tri)); ok(tri.body + tri.legs < 6000, 'cheap: ' + tri.body + ' body + ' + tri.legs + ' leg triangles', tri);
  await H.at(p, 3000, -2000, 0); m = await meas(p, 'hangar'); ok(m.d === 0 && !m.vis[0], 'far from the hangar: +0', m);
  await H.atSite(p); await p.evaluate(() => { const M = window.__mech, R = M.cwRd(); R.mk = { id: 'cw-abcdef', at: Date.now(), set: 3, val: 120000, sd: 5, st: 'built', how: '', pay: 0 }; M.cwWr(R); M.CW.dispId = ''; }); await H.tick(p, 3);
  m = await meas(p, 'hangar'); ok(m.d === 1 && m.vis[0] && m.sh === 0, 'at the hangar: +1 (one merged mesh), no shadows', m);
  m = await meas(p, 'disp'); ok(m.d === 3 && m.vis[0] && m.sh === 0, 'the crawler waiting there: +3, no shadows', m);
  const b = await W.add('b'); await H.foot(b); await H.at(b, 20, 420, 0); await H.ride(b); await H.at(p, 0, 440, 0); await W.step(20);
  m = await meas(p, 'rem'); const rc = await p.evaluate(() => [...window.__mech.D.rem().values()].map(r => r.carId)); ok(m.d === 3 && rc.includes('crawler') && m.sh === 0, 'a remote crawler: +3, no shadows', [m, rc]);
  ok(p.errs.length === 0 && b.errs.length === 0, 'no page errors', p.errs.concat(b.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
