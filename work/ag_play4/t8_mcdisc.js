// 6. disconnects mid mind-control: controller closes the page; victim closes the page; controller's tab freezes (presence stays, frames stop)
const H = require('./h4.js'), ok = H.ok;
const arm = p => p.evaluate(() => { const D = window.__drive, M = window.__mc; D.OWN.add(M.XG.mind); D.XC[M.XG.mind].n = 1; D.GUN.cool = 0; D.setGun(M.XG.mind); M.MC.imm = 0; });
const aimAtPeer = (p, tag) => p.evaluate(tag => { const D = window.__drive, r = D.NET.rem.get(tag);
  const set = () => { const a = D.xRay(1, 0).a, dx = r.pred.x - a.ox, dz = r.pred.z - a.oz, dy = r.pred.y + 1.0 - a.oy; D.AIM.yaw = Math.atan2(-dx, -dz); D.P.heading = D.AIM.yaw; D.AIM.pitch = Math.atan2(dy, Math.hypot(dx, dz)); };
  for (let k = 0; k < 4; k++) { set(); window.__vt += 33; D.tick(1 / 30); } set(); D.GUN.cool = 0; window.__mc.mcFire(); }, tag);
const mcs = p => p.evaluate(() => { const M = window.__mc.MC, D = window.__drive, l = document.getElementById('mcLock'), h = document.getElementById('mcHud'); return { ctl: M.ctl && { id: M.ctl.id, ok: M.ctl.ok }, vic: M.vic && M.vic.from, mo: M.mo && M.mo.k, sh: window.__mc.MCSH.size, lock: !!l && !l.hidden, hud: !!h && !h.hidden, x: +D.P.x.toFixed(1), z: +D.P.z.toFixed(1) }; });
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  for (const t of ['a', 'b', 'c', 'd', 'e', 'f']) await W.add(t);
  const g = t => W.get(t); const [X, Z] = [1300, 344];
  await H.onFoot(g('a'), X, Z + 10); await H.onFoot(g('b'), X, Z); await H.onFoot(g('c'), X + 8, Z + 6); await H.onFoot(g('d'), X - 8, Z + 6); await H.onFoot(g('e'), X + 30, Z); await H.onFoot(g('f'), X + 30, Z + 10);
  await W.step(20);
  // 1. A controls B, A closes the page
  await arm(g('a')); await aimAtPeer(g('a'), 'b'); await W.step(10);
  ok((await mcs(g('b'))).vic === 'a', 'A has B');
  await g('a').evaluate(() => { window.__drive.keys.KeyW = true; }); await W.step(10);
  await W.drop('a'); let n = 0; for (; n < 150; n++) { if (!(await mcs(g('b'))).vic) break; await W.step(1); }
  let s = await mcs(g('b')); console.log('B freed', n, 'frames after A left', JSON.stringify(s)); ok(!s.vic && !s.lock && n < 75, 'B is freed within 2.5 s of A leaving (' + n + ' frames)');
  // 2. C controls B... B immune for 30 s; use C on D, D closes the page
  await arm(g('c')); await aimAtPeer(g('c'), 'd'); await W.step(10); ok((await mcs(g('d'))).vic === 'c', 'C has D');
  await W.drop('d'); n = 0; for (; n < 150; n++) { if (!(await mcs(g('c'))).ctl) break; await W.step(1); }
  s = await mcs(g('c')); console.log('C after D left', n, JSON.stringify(s)); ok(!s.ctl && !s.hud && n < 75, 'C\'s link ends when D leaves');
  const camOK = await g('c').evaluate(() => { const D = window.__drive, c = D.cam().position; return Math.hypot(c.x - D.P.x, c.z - D.P.z) < 15; }); ok(camOK, 'C\'s camera is back on C');
  // 3. E controls F with W held, then E's tab freezes (its presence stays in the room, its frames stop)
  await arm(g('e')); await aimAtPeer(g('e'), 'f'); await W.step(10); ok((await mcs(g('f'))).vic === 'e', 'E has F');
  await g('e').evaluate(() => { window.__drive.keys.KeyW = true; }); await W.step(10);
  const f0 = await mcs(g('f')); await W.freeze('e');
  const tr = []; for (let k = 0; k < 20; k++) { await W.step(30); const q = await mcs(g('f')); tr.push([k + 1, q.vic, q.x, q.z]); if (!q.vic) break; }
  console.log('F after E froze (sec, vic, x, z):', JSON.stringify(tr));
  const freedAt = tr.findIndex(q => !q[1]); ok(freedAt >= 0 && freedAt <= 3, 'F is freed within ~3 s of E\'s tab freezing (freed after ' + (freedAt < 0 ? '>20' : freedAt + 1) + ' s; walked ' + Math.hypot(tr[tr.length - 1][2] - f0.x, tr[tr.length - 1][3] - f0.z).toFixed(0) + ' m on the frozen input)');
  // 4. a player who became a person leaves: watchers drop the trance body
  await arm(g('c')); const who = await g('c').evaluate(() => { const D = window.__drive, a = D.spawnActor('p5', D.P.x + 6, D.P.y, D.P.z - 6, 0, 555, { st: 1, hp: 50 }); for (let i = 0; i < 3; i++) D.tick(1 / 30); return a ? [a.x, a.y, a.z] : null; });
  await g('c').evaluate(([x, y, z]) => { const D = window.__drive; for (let k = 0; k < 5; k++) { const a = D.xRay(1, 0).a, dx = x - a.ox, dz = z - a.oz; D.AIM.yaw = Math.atan2(-dx, -dz); D.P.heading = D.AIM.yaw; D.AIM.pitch = Math.atan2(y + 1 - a.oy, Math.hypot(dx, dz)); D.tick(1 / 30); } D.GUN.cool = 0; window.__mc.mcFire(); }, who);
  await W.step(10); const sh0 = await mcs(g('b')); ok(sh0.sh === 1, 'B sees C\'s trance body');
  await W.drop('c'); await W.step(5); const sh1 = await mcs(g('b')); ok(sh1.sh === 0, 'B drops it when C leaves');
  const sc = await g('b').evaluate(() => { let n = 0; window.__drive.scene().traverse(o => { if (o.userData && o.userData.mcShell) n++; }); return n; }); ok(sc === 0, 'no trance body left in B\'s scene');
  // 5. F controls B, then B's tab freezes: F's link should end (2 s of silence), not hang for the full 20 s
  for (let i = 0; i < 32; i++) await W.step(30);
  await H.onFoot(g('f'), X, Z + 10); await H.onFoot(g('b'), X, Z); await W.step(10);
  await arm(g('f')); await aimAtPeer(g('f'), 'b'); await W.step(10); const fb = await mcs(g('f')); ok(fb.ctl && fb.ctl.ok, 'F has B ' + JSON.stringify(fb));
  await W.freeze('b'); const tr2 = []; for (let k = 0; k < 22; k++) { await W.step(30); const q = await mcs(g('f')); tr2.push([k + 1, !!q.ctl, q.hud]); if (!q.ctl) break; }
  console.log('F after B froze (sec, ctl, hud):', JSON.stringify(tr2)); const e2 = tr2.findIndex(q => !q[1]);
  ok(e2 >= 0 && e2 <= 3, 'F\'s link ends within ~3 s of the victim\'s tab freezing (ended after ' + (e2 < 0 ? '>22' : e2 + 1) + ' s)');
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => [window.__presMax, window.__casMax]))); console.log('presence max (main, casino) per page:', JSON.stringify(pm));
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
