// 4c/6. vault robbery with watchers, then disconnects mid-robbery (robber leaves mid-crack; victim leaves mid-crack; robber leaves after the claim).
const H = require('./h4.js'), ok = H.ok;
const crack = async (W, p, max) => { for (let i = 0; i < (max || 2400); i++) { const st = await p.evaluate(() => { const g = window.__drive.VK.game; if (!g) return 'done'; const d = Math.abs(Math.atan2(Math.sin(g.ang - g.tgt), Math.cos(g.ang - g.tgt))); if (g.pause <= 0 && d < 0.2) { window.__drive.vkPress(); return 'hit'; } return 'run'; }); if (st === 'done') return i; await W.step(1); } throw new Error('crack did not finish'); };
const at = async (p, s, dx, dz, yaw) => { await H.onFoot(p, s.x + dx, s.z + dz, yaw); await p.evaluate(y => { const D = window.__drive; D.P.y = y + 0.1; D.P.vy = 0; }, s.y); };
const vk = p => p.evaluate(() => { const D = window.__drive, V = D.VK; return { id: V.id, cash: D.MONEY.v, game: !!V.game, claim: V.claim && { t: V.claim.t, v: V.claim.v }, act: V.act && V.act.k, cd: V.cd > D.NET.now(), alert: V.alertT > D.NET.now(), hud: document.getElementById('vkHud').hidden ? '' : document.getElementById('vkHud').textContent, ui: !document.getElementById('vkUI').hidden, spots: [...V.spots.keys()], hit: V.hit.size, stay: V.stay.size }; });
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br);
  for (const t of ['a', 'b', 'c', 'd']) await W.add(t);
  const [A, B, C, Dd] = ['a', 'b', 'c', 'd'].map(t => W.get(t));
  // B owns the Brick Townhouse with camera+alarm+turret+dog; D owns another house; A and C have no home
  const houses = await A.evaluate(() => window.__drive.HOUSES.slice(0, 4).map(h => h.id)); console.log('houses', houses);
  await B.evaluate(h => { const D = window.__drive; D.HOME.own.add(h); D.VK.d = 1 | 2 | 16 | 32; D.addCash(100000 - D.MONEY.v); }, houses[0]);
  await Dd.evaluate(h => { const D = window.__drive; D.HOME.own.add(h); D.VK.d = 0; D.addCash(100000 - D.MONEY.v); }, houses[1]);
  for (const p of [A, C]) await p.evaluate(() => { const D = window.__drive; D.addCash(5000 - D.MONEY.v); D.ARM.v = 0; });
  await W.step(10);
  const sB = await B.evaluate(() => { const s = window.__drive.vkMySpot(); return { x: s.x, y: s.y, z: s.z, f: s.f, key: s.key }; });
  const sD = await Dd.evaluate(() => { const s = window.__drive.vkMySpot(); return { x: s.x, y: s.y, z: s.z, f: s.f, key: s.key }; });
  console.log('B safe', sB, 'D safe', sD);
  // C robs B; A watches from 3 m, D far
  await at(C, sB, 0, sB.f * 1.2, sB.f > 0 ? 0 : Math.PI); await at(A, sB, -2.5, sB.f * 2.5);
  await H.onFoot(B, sB.x + 40, sB.z + 40);
  await W.step(15);
  let c = await vk(C); console.log('C', JSON.stringify(c)); ok(c.act === 'crack', 'C gets the crack prompt at B\'s safe');
  await C.evaluate(() => window.__drive.vkKey()); await W.step(10);
  const watch = await A.evaluate(([k]) => { const D = window.__drive, e = D.VK.spots.get(k); return e ? { tur: !!e.tur, dog: !!e.dog, fl: e.tur && e.tur.userData.fl.visible, rot: e.tur && e.tur.rotation.y } : null; }, [sB.key]);
  console.log('A sees B\'s safe defenses', watch); ok(watch && watch.tur && watch.dog, 'watcher A sees the turret and dog at B\'s safe');
  const bAlert = await vk(B); ok(bAlert.alert, 'B is alerted: ' + bAlert.hud);
  await crack(W, C);
  for (let i = 0; i < 600; i++) { const q = await vk(C); if (q.claim && q.claim.t) break; if (!q.claim) { console.log('claim gone', q); break; } await W.step(1); }
  let rob = 0; for (let i = 0; i < 300; i++) { await W.step(1); rob = (await vk(C)).cash; if (rob !== 5000 && !(await vk(C)).claim) break; }
  const after = await Promise.all(W.P.map(vk)); console.log('cash', after.map(x => x.cash), 'C hp', await H.me(C));
  ok(after[1].cash === 70000 && after[2].cash === 33000 && after[0].cash === 5000 && after[3].cash === 100000, 'B -30%, C +28%, A and D unchanged');
  // robber leaves mid-crack: D now has camera + turret + dog; A cracks D's safe, C watches; A closes the page halfway
  await Dd.evaluate(() => { window.__drive.VK.d = 1 | 16 | 32; }); await W.step(5);
  await at(A, sD, 0, sD.f * 1.2, sD.f > 0 ? 0 : Math.PI); await H.onFoot(Dd, sD.x + 30, sD.z + 30); await at(C, sD, -2, sD.f * 3);
  await W.step(15); await A.evaluate(() => window.__drive.vkKey()); await W.step(60);
  const a0 = await vk(A), d0 = await vk(Dd); console.log('A cracking', a0.game, 'D', JSON.stringify(d0));
  ok(a0.game && d0.alert && d0.hit === 1, 'A is cracking D\'s safe; D is alerted and its turret/dog are biting A');
  const tur = p => p.evaluate(k => { const e = window.__drive.VK.spots.get(k); return e && e.tur ? +e.tur.rotation.y.toFixed(3) : null; }, sD.key);
  await W.drop('a'); await W.step(10); const t0 = [await tur(Dd), await tur(C)]; await W.step(30); const t1 = [await tur(Dd), await tur(C)];
  console.log('turret yaw D, C before/after 1 s', t0, t1); ok(t0[0] !== t1[0] && t0[1] !== t1[1], 'after A left the turret goes back to idle sweeping (D and watcher C)');
  for (let i = 0; i < 31; i++) await W.step(30);
  let d1 = await vk(Dd); console.log('D 32 s after A left', JSON.stringify(d1));
  ok(!d1.alert && d1.hud === '' && d1.cash === 100000, 'D: alert clears, cash intact after the robber left mid-crack');
  ok(d1.hit === 0, 'D\'s turret/dog bite record for A is cleared (VK.hit size ' + d1.hit + ')');
  // victim leaves after the claim is posted, before answering: C cracks D's safe, D closes the page the moment C's claim goes out
  await C.evaluate(() => { window.__drive.ARM.v = 100; window.__drive.PH.v = window.__drive.PH.max; });
  await at(C, sD, 0, sD.f * 1.2, sD.f > 0 ? 0 : Math.PI); await W.step(15);
  c = await vk(C); ok(c.act === 'crack', 'C gets the crack prompt at D\'s safe');
  await C.evaluate(() => window.__drive.vkKey()); await W.step(5); ok((await vk(C)).game, 'C is cracking');
  await crack(W, C);
  let posted = false; for (let i = 0; i < 900; i++) { await Promise.all(W.P.map(p => H.tick(p, 1))); const q = await vk(C); if (q.claim && q.claim.t) { posted = true; break; } if (!q.claim) break; await W.sync(); }
  ok(posted, 'C\'s claim is posted'); await W.drop('d');
  let c2 = await vk(C); console.log('C right after D left', JSON.stringify(c2)); ok(c2.claim && /Waiting/.test(c2.hud), 'C waits for the answer');
  for (let i = 0; i < 40; i++) await W.step(30); const c3 = await vk(C); ok(c3.claim, 'still waiting at 40 s');
  for (let i = 0; i < 8; i++) await W.step(30); const c4 = await vk(C); const pend = await C.evaluate(() => window.__drive.VK.pend);
  console.log('C at 48 s', JSON.stringify(c4), 'pend', pend); ok(!c4.claim && c4.hud === '' && !pend && c4.cash === 33000, 'C\'s claim clears after 45 s, nothing paid, nothing pending');
  const pm = await Promise.all(W.P.map(p => p.evaluate(() => window.__presMax))); console.log('presence max:', JSON.stringify(pm));
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
