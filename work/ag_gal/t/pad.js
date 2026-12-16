// gamepad. In the Haul panel (tackle stall or I): D-pad down walks the focus into the galleon section, A buys the permit, B closes. At a chest under water
// D-pad up pries it (no auto-drive toggle, no horn), held under the pry; it starts the same 2.5 s pry as F. With the market or the Grand Prix panel open,
// D-pad up at a chest does not pry. Away from a chest D-pad up does what it did before (on foot: auto-drive toggle as in v130).
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearGal(p); await H.prep(p, { cash: 100000 });
  await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
  const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, [i, v]);
  const press = async i => { await set(i, true); await H.tick(p, 1); await set(i, false); await H.tick(p, 2); };
  const st = () => p.evaluate(() => ({ auto: document.getElementById('bAuto').getAttribute('aria-pressed'), horn: window.__drive.MLR && window.__drive.MLR.hornSeq, pry: !!window.__gal.GN.pry, carry: window.__gal.GN.carry && window.__gal.GN.carry.ii.slice(), pan: window.__fish.FI.pan }));
  const w = await H.nextWin(p, H.VT0); await H.setT(p, w.a - 5 * 60000); await H.foot(p); await H.tick(p, 3);
  /* the permit by pad in the Haul panel */
  await p.evaluate(() => window.__haul.panel(true, 'tackle')); await H.tick(p, 3);
  const foc = () => p.evaluate(() => { const b = document.querySelector('#fiPan button.foc'); return b ? [!!b.closest('#gnSec'), b.textContent] : null; });
  for (let i = 0; i < 40; i++) { const f = await foc(); if (f && f[0]) break; await press(13); }
  const f = await foc(); ok(f && f[0] && /permit/i.test(f[1]), 'D-pad down walks the focus to the permit button (' + (f && f[1]) + ')', f);
  const c0 = await H.cash(p); await press(0); await p.waitForTimeout(200); await H.tick(p, 3);
  ok((await H.cash(p)) === c0 - 25000 && (await H.rd(p)).paid.includes('p:' + w.id), 'A buys the permit ($25,000)', await H.rd(p));
  await press(1); await H.tick(p, 2); ok(!(await st()).pan, 'B closes the panel');
  /* at a chest */
  await H.setT(p, w.a + 60000); await H.tick(p, 3); await H.atChest(p, 1); await H.tick(p, 2); ok(!!(await p.evaluate(() => window.__gal.GN.act)), 'at chest 1: the prompt is up');
  for (const [nm, on, off] of [['market', () => window.__stock.skPanel(true), () => window.__stock.skPanel(false)], ['Grand Prix', () => window.__gp.gxPanel(true), () => window.__gp.gxPanel(false)]]) {
    await p.evaluate(`(${on})()`); await H.tick(p, 2); const a = await st(); await press(12); await H.tick(p, 3); const b = await st();
    ok(!b.pry && !b.carry && b.auto === a.auto, 'with the ' + nm + ' panel open, D-pad up at a chest does not pry', [a, b]); await p.evaluate(`(${off})()`); await H.atChest(p, 1); await H.tick(p, 2); }
  const s0 = await st(); await set(12, true); await H.tick(p, 1); const s1 = await st(); await H.tick(p, 10); await set(12, false); await H.tick(p, 1);
  ok(s1.pry && s1.auto === s0.auto && s1.horn === s0.horn, 'D-pad up at the chest pries it: no auto-drive toggle, no horn', [s0, s1]);
  for (let k = 0; k < 14; k++) { await H.tick(p, 3, 1 / 15); await p.evaluate(() => { const G = window.__gal, D = window.__drive, c = G.gnPose(G.gnCur(Date.now())).ch[1]; D.P.x = c.x + 0.8; D.P.z = c.z; D.P.y = c.y + 0.6; D.P.vx = D.P.vy = D.P.vz = 0; G.GN.lx = null; }); }
  await p.waitForTimeout(150); await H.tick(p, 2); const s2 = await st(); ok(s2.carry && s2.carry[0] === 1 && s2.auto === s0.auto, 'after 2.5 s the chest is carried; auto-drive still ' + s0.auto, s2);
  /* away from any chest, on land */
  await H.at(p, 300, 300, 0); await H.tick(p, 4); await p.evaluate(() => { window.__gal.GN.carry = null; }); const a0 = await st(); await press(12); await H.tick(p, 3); const a1 = await st();
  const O = await H.open(br, 'O', { file: H.OLD }); await O.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
  await H.foot(O); await H.at(O, 300, 300, 0); const o0 = await O.evaluate(() => document.getElementById('bAuto').getAttribute('aria-pressed'));
  await O.evaluate(() => { window.__pad.buttons[12] = { pressed: true, value: 1 }; }); await H.tick(O, 1); await O.evaluate(() => { window.__pad.buttons[12] = { pressed: false, value: 0 }; }); await H.tick(O, 3);
  const o1 = await O.evaluate(() => document.getElementById('bAuto').getAttribute('aria-pressed'));
  ok((a0.auto !== a1.auto) === (o0 !== o1) && a0.auto === o0 && a1.auto === o1, 'away from a chest, on foot, D-pad up does what v130 does (auto-drive ' + a0.auto + ' -> ' + a1.auto + '; v130 ' + o0 + ' -> ' + o1 + ')', [a0, a1, o0, o1]);
  ok(p.errs.length === 0 && O.errs.length === 0, 'no page errors', p.errs.concat(O.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
