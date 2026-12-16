// gamepad smoke test: in a car at a billboard for rent, D-pad up opens our panel on that board (no horn, auto-drive stays off);
// in the panel the D-pad moves the focus, A presses (rents the board), B closes; driving input is held while the panel is open;
// at a leased unit's till D-pad up collects through the business block; with no prompt D-pad up is still the horn.
const H = require('./mh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A');
  await H.setCash(p, 300000);
  await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
  const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, [i, v]);
  const press = async i => { await set(i, true); await H.tick(p, 1); await set(i, false); await H.tick(p, 2); };
  const horn = () => p.evaluate(() => window.__drive.MLR.hornSeq);
  const foc = () => p.evaluate(() => { const a = document.querySelector('#mlPan button.foc'); return a ? (a.dataset.ml || a.textContent) : null; });
  // in a car (the game starts in one) beside billboard 0
  const q = await p.evaluate(() => window.__mall2.mlBPos(window.__mall2.MLB[0]));
  await H.at(p, q.x + Math.sin(q.yaw) * 4, q.z + Math.cos(q.yaw) * 4, q.yaw); await p.evaluate(() => window.__drive.setAuto(false)); await H.tick(p, 6);
  const s0 = await p.evaluate(() => ({ act: window.__mall2.ML.act && window.__mall2.ML.act.k, foot: window.__drive.foot(), t: document.getElementById('mlP').textContent }));
  ok(!s0.foot && s0.act === 'board' && /D-pad up/.test(s0.t), 'in a car at a billboard for rent: the prompt says D-pad up', s0);
  const h0 = await horn(); await press(12); await H.tick(p, 3);
  ok(await p.evaluate(() => window.__mall2.ML.pan), 'D-pad up opens the Mall & ads panel');
  ok((await horn()) === h0, 'no horn'); ok(!(await p.evaluate(() => document.getElementById('bAuto').getAttribute('aria-pressed') === 'true')), 'auto-drive stays off');
  const f0 = await foc(); ok(f0 === 'rent:bb_n1', 'the focus starts on that board\'s Rent button', f0);
  await press(13); const f1 = await foc(); await press(12); const f2 = await foc(); ok(f1 && f1 !== f0 && f2 === f0, 'D-pad down/up move the focus', [f0, f1, f2]);
  // driving input is held while the panel is open
  await p.evaluate(() => { window.__pad.axes[0] = 1; window.__pad.buttons[7] = { pressed: true, value: 1 }; }); await H.tick(p, 3);
  const inp = await p.evaluate(() => { const i = window.__drive.inp; return [i.steer, i.thr]; }); ok(inp[0] === 0 && inp[1] === 0, 'stick and trigger are held while the panel is open', inp);
  await p.evaluate(() => { window.__pad.axes[0] = 0; window.__pad.buttons[7] = { pressed: false, value: 0 }; }); await H.tick(p, 2);
  const c0 = await H.cash(p); await press(0); await H.tick(p, 3);
  const r = await p.evaluate(() => ({ own: !!window.__biz.bzState().o.bb_n1, pan: window.__mall2.ML.pan })); const c1 = await H.cash(p);
  ok(r.own && c0 - c1 === q.price || r.own && c0 - c1 > 0, 'A rents the board (' + (c0 - c1) + ')', [r, c0, c1]);
  await press(1); ok(!(await p.evaluate(() => window.__mall2.ML.pan)), 'B closes the panel');
  ok((await horn()) === h0, 'still no horn after A/B in the panel');
  // with no prompt anywhere near, D-pad up is the horn as before
  await H.at(p, -1800, 900, 0); await p.evaluate(() => window.__drive.setAuto(false)); await H.tick(p, 6); await p.waitForTimeout(800);
  const h1 = await horn(); await press(12); ok((await horn()) !== h1, 'away from our spots D-pad up is still the horn');
  // on foot at a leased unit's till: D-pad up collects (business block), no panel
  await p.evaluate(() => window.__mall2.mlUnitBuy('mall_u1', 'cafe')); await p.evaluate(() => { window.__vt += 3600000; }); await H.tick(p, 2);
  await H.atTill(p, 0); await H.tick(p, 4); const c2 = await H.cash(p); await press(12); await H.tick(p, 3); const c3 = await H.cash(p);
  ok(c3 > c2 && !(await p.evaluate(() => window.__mall2.ML.pan)), 'at the till D-pad up collects ' + (c3 - c2), [c2, c3]);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
