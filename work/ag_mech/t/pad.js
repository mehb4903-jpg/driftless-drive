// gamepad and keyboard. In the crawler: pad X fires the chest cannon (one rocket, then nothing for 3 s, then again), keyboard X the same, neither with a panel open; pad A and Space
// leap; the triggers walk; pad B and Z get out (and back in). At the hangar D-pad up (or F) opens the Haul panel with the focus in the crawler section
// (no auto-drive toggle, no horn); D-pad down walks the focus, A presses the button (the assembly). Away from the hangar D-pad up does what v131 does in a car.
const H = require('./mk'); const { ok, done } = H;
const mock = p => p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearMech(p); await mock(p); await H.setCash(p, 200000);
  const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: !!v, value: v ? 1 : 0 }; }, [i, v]);
  const press = async i => { await set(i, true); await H.tick(p, 1); await set(i, false); await H.tick(p, 2); };
  const rk = () => p.evaluate(() => window.__mech.CW.shots || 0); const M = (f, a) => p.evaluate(f, a);
  const st = () => M(() => ({ auto: document.getElementById('bAuto').getAttribute('aria-pressed'), horn: window.__drive.MLR && window.__drive.MLR.hornSeq, pan: window.__fish.FI.pan, cw: window.__mech.isCw(), foot: window.__drive.foot(), m: window.__mech.CW.m }));
  await H.at(p, 0, 420, 0); await H.ride(p);
  /* the cannon */
  let r0 = await rk(); await press(2); let r1 = await rk(); await press(2); let r2 = await rk(); await H.tick(p, 95); await press(2); let r3 = await rk();
  ok(r1 === r0 + 1 && r2 === r1 && r3 === r2 + 1, 'pad X fires the chest cannon: one rocket, none within 3 s, then again (' + [r0, r1, r2, r3] + ')', [r0, r1, r2, r3]);
  await H.tick(p, 95); r0 = await rk(); await H.key(p, 'KeyX'); await H.tick(p, 2); r1 = await rk(); ok(r1 === r0 + 1, 'keyboard X fires it too', [r0, r1]); ok(await M(() => window.__mech.D.rockets() >= 1), 'a real rocket is in the air (launchRocket)');
  ok(await M(() => window.__mech.CWGUN >= 2.4), 'the cannon reloads no faster than the bazooka (3 s >= 2.4 s)');
  for (const [nm, on, off] of [['Grand Prix', () => window.__gp.gxPanel(true), () => window.__gp.gxPanel(false)], ['market', () => window.__stock.skPanel(true), () => window.__stock.skPanel(false)], ['Haul', () => window.__haul.panel(true, 'bag'), () => window.__haul.panel(false)]]) {
    await H.tick(p, 95); await p.evaluate(`(${on})()`); await H.tick(p, 3); const q0 = await rk(); await press(2); await H.key(p, 'KeyX'); await H.tick(p, 2); const q1 = await rk(); await p.evaluate(`(${off})()`); await H.tick(p, 3);
    ok(q1 === q0, 'with the ' + nm + ' panel open, pad X and keyboard X do not fire the cannon', [q0, q1]); }
  /* walking with the trigger, leaping with A */
  const z0 = await M(() => window.__drive.P.z); await M(() => { window.__pad.buttons[7] = { pressed: true, value: 1 }; }); await H.tick(p, 30); await set(7, false); await H.tick(p, 2); const z1 = await M(() => window.__drive.P.z);
  ok(z0 - z1 > 5, 'the right trigger walks (' + (z0 - z1).toFixed(1) + ' m)'); await H.tick(p, 30);
  await set(0, true); await H.tick(p, 2); const a = await st(); await set(0, false); await H.tick(p, 40); ok(a.m === 'a' && (await st()).m === 'g', 'pad A leaps (and it lands)', a);
  await H.keyDown(p, 'Space', true); await H.tick(p, 2); const sp = await st(); await H.keyDown(p, 'Space', false); await H.tick(p, 40); ok(sp.m === 'a', 'Space leaps', sp);
  /* B out and back in; Z the same */
  await press(1); await H.tick(p, 4); let s = await st(); ok(s.foot && !s.cw, 'pad B gets out', s); await press(1); await H.tick(p, 6); s = await st(); ok(!s.foot && s.cw, 'pad B gets back in', s);
  await H.key(p, 'KeyZ'); await H.tick(p, 4); s = await st(); ok(s.foot, 'Z gets out', s); await H.key(p, 'KeyZ'); await H.tick(p, 6); s = await st(); ok(!s.foot && s.cw, 'Z gets back in', s);
  /* the hangar */
  await H.giveSet(p, 0); await H.atSite(p); await H.tick(p, 3); ok(!!(await M(() => window.__mech.CW.act)), 'in the crawler at the hangar: the prompt is up');
  const s0 = await st(); await press(12); await H.tick(p, 3); s = await st(); const foc = await M(() => { const b = document.querySelector('#fiPan button.foc'); return b ? [!!b.closest('#cwSec'), b.textContent] : null; });
  ok(s.pan && s.auto === s0.auto && s.horn === s0.horn && foc && foc[0], 'D-pad up at the hangar opens the Haul panel, focus in the crawler section; no auto-drive toggle, no horn (' + (foc && foc[1]) + ')', [s0, s, foc]);
  for (let i = 0; i < 12; i++) { const f = await M(() => { const b = document.querySelector('#fiPan button.foc'); return b ? b.textContent : ''; }); if (/Assemble/.test(f)) break; await press(13); }
  const c0 = await H.cash(p); await press(0); const mA = await M(() => window.__mech.CW.m); await p.waitForTimeout(200); await H.tick(p, 3); ok(mA === 'g', 'pad A on a panel button does not leap', mA); ok((await H.cash(p)) === c0 - 60000 && (await H.rd(p)).mk && (await H.rd(p)).mk.st === 'built', 'A presses Assemble: the crawler is built ($60,000)', await H.rd(p));
  await press(1); await H.tick(p, 2); ok(!(await st()).pan, 'B closes the panel');
  await H.key(p, 'KeyF'); await H.tick(p, 3); ok((await st()).pan, 'F at the hangar opens the panel'); await M(() => window.__haul.panel(false)); await H.tick(p, 2);
  /* away from the hangar, D-pad up does what v131 does in a car */
  await H.at(p, 0, 300, 0); await H.tick(p, 3); const a0 = await st(); await press(12); await H.tick(p, 3); const a1 = await st();
  const O = await H.open(br, 'O', { file: H.OLD }); await mock(O); await H.at(O, 0, 300, 0); const o0 = await O.evaluate(() => document.getElementById('bAuto').getAttribute('aria-pressed'));
  await O.evaluate(() => { window.__pad.buttons[12] = { pressed: true, value: 1 }; }); await H.tick(O, 1); await O.evaluate(() => { window.__pad.buttons[12] = { pressed: false, value: 0 }; }); await H.tick(O, 3);
  const o1 = await O.evaluate(() => document.getElementById('bAuto').getAttribute('aria-pressed'));
  ok(a0.auto === o0 && a1.auto === o1, 'away from the hangar D-pad up does what v131 does in a car (auto-drive ' + a0.auto + ' -> ' + a1.auto + '; v131 ' + o0 + ' -> ' + o1 + ')', [a0, a1, o0, o1]);
  ok(p.errs.length === 0 && O.errs.length === 0, 'no page errors', p.errs.concat(O.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
