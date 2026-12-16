// gamepad: in a car, LB + RB together opens the Grand Prix (no camera change, no horn, no back-to-road); D-pad moves the focus, X cycles the stake, A presses
// (a bet), stick and trigger are held under the panel, B closes and you stay in the car. Single buttons still work: Y alone changes the camera in a car,
// D-pad up honks; on foot LB + RB is still the emote menu; in the plane and the jet LB + RB never opens it.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearGp(p); await H.setCash(p, 300000);
  await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
  const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, [i, v]);
  const press = async i => { await set(i, true); await H.tick(p, 1); await set(i, false); await H.tick(p, 2); };
  const chord = async () => { await set(4, true); await H.tick(p, 1); await set(5, true); await H.tick(p, 1); await set(5, false); await set(4, false); await H.tick(p, 3); };
  const foc = () => p.evaluate(() => { const a = document.querySelector('#gxPan button.foc'); return a ? a.dataset.gx : null; });
  const st = () => p.evaluate(() => ({ pan: window.__gp.GXS.pan, foot: window.__drive.foot(), toast: document.getElementById('toast').textContent, horn: window.__drive.MLR.hornSeq }));
  const clrT = () => p.evaluate(() => { document.getElementById('toast').textContent = ''; });
  await p.evaluate(() => window.__drive.setAuto(false)); await H.setT(p, H.K0 * H.SLOT - 30 * 60000); await H.tick(p, 3); await clrT();
  const s0 = await st(); ok(!s0.foot, 'in a car', s0);
  await chord(); const s1 = await st(); ok(s1.pan && !/camera/i.test(s1.toast) && s1.horn === s0.horn && !s1.foot, 'LB + RB opens the Grand Prix; no camera change, no horn, still in the car', [s0, s1]);
  for (let i = 0; i < 30 && (await foc()) !== 'stake'; i++) await press(13); ok((await foc()) === 'stake', 'D-pad down walks the focus to the stake button');
  await press(2); ok((await p.evaluate(() => window.__gp.GXS.bq)) === 2, 'X cycles the stake ($2,500)');
  await press(13); ok((await foc()) === 'bet:0', 'D-pad down to the first pro');
  const c0 = await H.cash(p); await press(0); await p.waitForTimeout(150); await H.tick(p, 3); const R = await H.rd(p);
  ok(R.bets.length === 1 && R.bets[0].on === 0 && R.bets[0].amt === 2500 && (await H.cash(p)) === c0 - 2500, 'A places the bet ($2,500 on the first pro)', R.bets);
  await p.evaluate(() => { window.__pad.axes[0] = 1; window.__pad.buttons[7] = { pressed: true, value: 1 }; }); await H.tick(p, 3);
  const inp = await p.evaluate(() => [window.__drive.inp.steer, window.__drive.inp.thr]); ok(inp[0] === 0 && inp[1] === 0, 'stick and trigger held under the panel', inp);
  await p.evaluate(() => { window.__pad.axes[0] = 0; window.__pad.buttons[7] = { pressed: false, value: 0 }; }); await H.tick(p, 2);
  await set(1, true); await H.tick(p, 1); await H.tick(p, 3); await set(1, false); await H.tick(p, 3); const s2 = await st(); ok(!s2.pan && !s2.foot, 'B closes it; still in the car', s2);
  await clrT(); await press(3); ok(/camera|first person/i.test((await st()).toast), 'Y alone still changes the camera in a car', await st());
  const h0 = (await st()).horn; await p.evaluate(() => { window.__drive.MLR.hornT = 0; }).catch(() => 0); await press(12); await H.tick(p, 2); const h1 = (await st()).horn; ok(h1 !== h0, 'D-pad up alone still honks', [h0, h1]);
  await H.foot(p); await chord(); const sf = await p.evaluate(() => ({ pan: window.__gp.GXS.pan, emo: !!document.querySelector('#msEmo:not([hidden]), .msEmo:not([hidden])') })); ok(!sf.pan, 'on foot: LB + RB does not open it (the emote menu keeps it)', sf); await press(1); await H.tick(p, 2);
  for (const id of ['plane', 'sjet']) { await p.evaluate(id => { const D = window.__drive, i = D.CARS.findIndex(c => c.id === id); D.setCar(i); }, id); await H.tick(p, 4); await clrT();
    await chord(); const s = await st(); ok(!s.pan, id + ': LB + RB does not open it', s); }
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
