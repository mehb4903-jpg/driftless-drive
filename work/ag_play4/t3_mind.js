// 3. Mind Remote with 4 players: A takes B while C and D watch; release; then A on B and C on D at once; refusals; a person link seen by all.
const H = require('./h4.js'), ok = H.ok;
const arm = p => p.evaluate(() => { const D = window.__drive, M = window.__mc; D.OWN.add(M.XG.mind); D.XC[M.XG.mind].n = 1; D.GUN.cool = 0; D.setGun(M.XG.mind); M.MC.imm = 0; });
const aimAtPeer = (p, tag) => p.evaluate(tag => { const D = window.__drive, r = D.NET.rem.get(tag);
  const set = () => { const a = D.xRay(1, 0).a, dx = r.pred.x - a.ox, dz = r.pred.z - a.oz, dy = r.pred.y + 1.0 - a.oy; D.AIM.yaw = Math.atan2(-dx, -dz); D.P.heading = D.AIM.yaw; D.AIM.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
  for (let k = 0; k < 4; k++) { set(); window.__vt += 33; D.tick(1 / 30); } set(); D.GUN.cool = 0; window.__mc.mcFire(); }, tag);
const mcs = p => p.evaluate(() => { const M = window.__mc.MC, D = window.__drive; return { ctl: M.ctl && { id: M.ctl.id, ok: M.ctl.ok }, vic: M.vic && M.vic.from, mo: M.mo && M.mo.k, sh: window.__mc.MCSH.size, lock: !!document.getElementById('mcLock') && !document.getElementById('mcLock').hidden, hud: document.getElementById('mcHud') && !document.getElementById('mcHud').hidden, imm: M.imm > D.NET.now() }; });
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  for (const t of ['a', 'b', 'c', 'd']) await W.add(t);
  const [X, Z] = [1300, 344];
  await H.onFoot(W.get('a'), X, Z + 10); await H.onFoot(W.get('b'), X, Z); await H.onFoot(W.get('c'), X + 8, Z + 6); await H.onFoot(W.get('d'), X - 8, Z + 6);
  await W.step(20);
  const [A, B, C, Dd] = ['a', 'b', 'c', 'd'].map(t => W.get(t));
  await arm(A); await aimAtPeer(A, 'b'); await W.step(10);
  let s = { a: await mcs(A), b: await mcs(B), c: await mcs(C), d: await mcs(Dd) }; console.log('link', JSON.stringify(s));
  ok(s.a.ctl && s.a.ctl.ok && s.b.vic === 'a' && s.b.lock, 'A controls B, B sees the lockout');
  const a0 = await H.me(A), b0 = await H.me(B);
  await A.evaluate(() => { window.__drive.keys.KeyW = true; }); await W.step(60); await A.evaluate(() => { window.__drive.keys.KeyW = false; }); await W.step(5);
  const a1 = await H.me(A), b1 = await H.me(B);
  console.log('A', a0, a1, 'B', b0, b1);
  ok(Math.hypot(b1.x - b0.x, b1.z - b0.z) > 4, 'B walks under A\'s input (' + Math.hypot(b1.x - b0.x, b1.z - b0.z).toFixed(1) + ' m)');
  ok(Math.hypot(a1.x - a0.x, a1.z - a0.z) < 0.5, 'A\'s own body stands still');
  for (const [p, t] of [[C, 'c'], [Dd, 'd']]) { const v = await H.seen(p), vb = v.find(r => r.id === 'b'), va = v.find(r => r.id === 'a');
    ok(Math.hypot(vb.x - b1.x, vb.z - b1.z) < 2 && Math.hypot(va.x - a1.x, va.z - a1.z) < 2 && vb.vis && va.vis, t.toUpperCase() + ' sees B moved and A in place'); }
  // C tries B (already linked) and A (controller): both refused, C's link attempt clears
  await arm(C); await aimAtPeer(C, 'b'); await W.step(100);
  s = { c: await mcs(C), b: await mcs(B) }; ok(!s.c.ctl && s.b.vic === 'a', 'C cannot take B while A has B; C\'s attempt clears ' + JSON.stringify(s));
  // release
  await A.evaluate(() => { window.__drive.GUN.cool = 0; window.__mc.mcFire(); }); await W.step(10);
  let lag = 0; for (; lag < 120; lag++) { if (!(await mcs(B)).vic) break; await W.step(1); } console.log('B freed after', lag + 10, 'frames after A let go');
  s = { a: await mcs(A), b: await mcs(B), c: await mcs(C), d: await mcs(Dd) }; console.log('release', JSON.stringify(s));
  ok(!s.a.ctl && !s.a.hud && !s.b.vic && !s.b.lock && s.b.imm, 'release: link ends on both, B immune');
  // two links at once: A on B, C on D (B immune for 30 s: wait it out)
  for (let i = 0; i < 31; i++) await W.step(30); await W.step(30);
  await H.onFoot(A, X, Z + 10); await H.onFoot(B, X, Z); await H.onFoot(C, X + 8, Z + 6); await H.onFoot(Dd, X + 8, Z - 4); await W.step(10);
  await arm(A); await arm(C); await aimAtPeer(A, 'b'); await aimAtPeer(C, 'd'); await W.step(10);
  s = { a: await mcs(A), b: await mcs(B), c: await mcs(C), d: await mcs(Dd) }; console.log('two', JSON.stringify(s));
  ok(s.a.ctl && s.a.ctl.ok && s.b.vic === 'a' && s.c.ctl && s.c.ctl.ok && s.d.vic === 'c', 'two links at once');
  const b2 = await H.me(B), d2 = await H.me(Dd);
  await A.evaluate(() => { window.__drive.keys.KeyW = true; }); await C.evaluate(() => { window.__drive.keys.KeyA = true; window.__drive.keys.KeyW = true; });
  await W.step(45); for (const p of [A, C]) await p.evaluate(() => { const k = window.__drive.keys; k.KeyW = k.KeyA = false; });
  const b3 = await H.me(B), d3 = await H.me(Dd); console.log('b', b2, b3, 'd', d2, d3);
  ok(Math.hypot(b3.x - b2.x, b3.z - b2.z) > 3 && Math.hypot(d3.x - d2.x, d3.z - d2.z) > 3, 'both victims move');
  // run out by the clock (20 s)
  for (let i = 0; i < 12; i++) await W.step(30);
  { const m = { b: await mcs(B), d: await mcs(Dd) }; ok(m.b.vic === 'a' && m.d.vic === 'c', 'idle links still held at ~14 s ' + JSON.stringify([m.b.vic, m.d.vic])); }
  for (let i = 0; i < 10; i++) await W.step(30);
  s = { a: await mcs(A), b: await mcs(B), c: await mcs(C), d: await mcs(Dd) }; console.log('timeout', JSON.stringify(s));
  ok(!s.a.ctl && !s.c.ctl && !s.b.vic && !s.d.vic && !s.b.lock && !s.d.lock && !s.a.hud && !s.c.hud, 'both links run out cleanly');
  // A becomes a person (trance body) while B, C, D watch
  await arm(A); const who = await A.evaluate(() => { const D = window.__drive, a = D.spawnActor('p4', D.P.x + 6, D.P.y, D.P.z - 6, 0, 777, { st: 1, hp: 50 }); for (let i = 0; i < 3; i++) D.tick(1 / 30); return a ? [a.x, a.y, a.z] : null; });
  await A.evaluate(([x, y, z]) => { const D = window.__drive; for (let k = 0; k < 5; k++) { const a = D.xRay(1, 0).a, dx = x - a.ox, dz = z - a.oz; D.AIM.yaw = Math.atan2(-dx, -dz); D.P.heading = D.AIM.yaw; D.AIM.pitch = Math.atan2(y + 1 - a.oy, Math.hypot(dx, dz)); D.tick(1 / 30); } D.GUN.cool = 0; window.__mc.mcFire(); }, who);
  await W.step(10);
  s = { a: await mcs(A), b: await mcs(B), c: await mcs(C), d: await mcs(Dd) }; console.log('mo', JSON.stringify(s));
  ok(s.a.mo === 1 && s.b.sh === 1 && s.c.sh === 1 && s.d.sh === 1, 'A becomes a person; B, C, D see A\'s trance body');
  const tagVis = await Promise.all([B, C, Dd].map(p => p.evaluate(() => window.__drive.NET.rem.get('a').tag.visible))); ok(tagVis.every(v => !v), 'A\'s name tag is hidden for all watchers');
  await A.evaluate(() => window.__mc.mcEndMo('test')); await W.step(10);
  s = { a: await mcs(A), b: await mcs(B), c: await mcs(C), d: await mcs(Dd) }; ok(!s.a.mo && s.b.sh === 0 && s.c.sh === 0 && s.d.sh === 0, 'trance bodies gone for all ' + JSON.stringify(s));
  const tagVis2 = await Promise.all([B, C, Dd].map(p => p.evaluate(() => window.__drive.NET.rem.get('a').tag.visible))); ok(tagVis2.every(v => v), 'A\'s tag back');
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => window.__presMax))); console.log('presence max per page:', JSON.stringify(pm)); ok(pm.every(n => n < 4096), 'presence under 4 KiB during mind links');
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
