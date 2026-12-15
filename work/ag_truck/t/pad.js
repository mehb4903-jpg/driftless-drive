// gamepad smoke: D-pad up at the truck opens the window (no horn), D-pad up again opens the panel; in the panel the D-pad moves the focus, A presses, B closes
// (none of them reach the game: no horn, no jump, no gas); after that RT drives the truck away and the window closes. Keyboard: arrows + Enter in the panel.
const H = require('./th.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.wipe(p); await H.own(p); await H.drive(p, ...H.SPOT); await p.evaluate(() => { const X = window.__truck, m = X.tmLoad(true); m.st = [200, 200, 0, 0]; X.tmSave(m); }); await H.tick(p, 3);
  await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
  const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, [i, v]);
  const press = async i => { await set(i, true); await H.tick(p, 2); await set(i, false); await H.tick(p, 2); };
  await p.evaluate(() => { window.__horns = 0; const D = window.__drive; if (D.MLR) D.MLR.hornT = 0; }); await H.tick(p, 3);
  ok(/D-pad up/.test(await p.evaluate(() => document.getElementById('ftP').textContent)), 'with a pad the prompt says D-pad up');
  const hs0 = await p.evaluate(() => window.__drive.MLR ? window.__drive.MLR.hornSeq : 0);
  await press(12); let s = await H.st(p); const hs1 = await p.evaluate(() => window.__drive.MLR ? window.__drive.MLR.hornSeq : 0);
  ok(s.on && hs1 === hs0, 'D-pad up: the window opens, no horn', [s, hs0, hs1]);
  await press(12); s = await H.st(p); ok(s.pan && (await p.evaluate(() => window.__drive.MLR ? window.__drive.MLR.hornSeq : 0)) === hs0, 'D-pad up again: the panel, no horn', s);
  const f0 = await p.evaluate(() => window.__truck.FT.fi); await press(13); await press(13); const f1 = await p.evaluate(() => window.__truck.FT.fi); await press(12); const f2 = await p.evaluate(() => window.__truck.FT.fi);
  ok(f1 === f0 + 2 && f2 === f0 + 1, 'D-pad down/up move the focus', [f0, f1, f2]);
  // focus the Close window button in the sticky row and press A
  await p.evaluate(() => { const X = window.__truck, L = [...document.querySelectorAll('#ftPan button')].filter(b => !b.disabled); X.FT.fi = L.findIndex(b => /Close window/.test(b.textContent)); X.ftFocus(0); });
  const y0 = await p.evaluate(() => window.__drive.P.y); await press(0); s = await H.st(p); const y1 = await p.evaluate(() => window.__drive.P.y);
  ok(!s.on && s.pan && Math.abs(y1 - y0) < 0.05, 'A presses the focused button (Close window), no jump', [s, y0, y1]);
  await set(7, true); await H.tick(p, 4); const thr = await p.evaluate(() => window.__drive.inp.thr); await set(7, false); await H.tick(p, 2);
  ok(thr === 0, 'RT inside the panel does not drive', thr);
  await press(1); s = await H.st(p); ok(!s.pan, 'B closes the panel');
  // open the window again with the pad, then drive away with RT
  await press(12); ok((await H.st(p)).on, 'D-pad up opens the window again');
  await set(7, true); await H.tick(p, 90, 1 / 15); await set(7, false); await H.tick(p, 3); s = await H.st(p); const sp = await p.evaluate(() => Math.hypot(window.__drive.P.vx, window.__drive.P.vz));
  ok(!s.on && sp > 2, 'RT drives off and the window closes (' + sp.toFixed(1) + ' m/s)', s);
  // keyboard in the panel
  await p.evaluate(() => window.__truck.ftPanel(true)); await H.tick(p, 2); const k0 = await p.evaluate(() => window.__truck.FT.fi); await H.key(p, 'ArrowDown'); const k1 = await p.evaluate(() => window.__truck.FT.fi);
  ok(k1 === k0 + 1, 'keyboard: arrows move the focus'); await H.key(p, 'Escape'); ok(!(await H.st(p)).pan, 'keyboard: Esc closes');
  await p.evaluate(() => window.__truck.ftServe(false)); await p.evaluate(() => window.__drive.setCar(1)); await H.at(p, -1800, 900, 0); await H.tick(p, 15); await p.waitForTimeout(800); const c0 = await p.evaluate(() => window.__drive.MLR.hornSeq); await set(12, true); await H.tick(p, 2); await set(12, false); await H.tick(p, 2); const c1 = await p.evaluate(() => window.__drive.MLR.hornSeq);
  ok(c1 > c0, 'control: D-pad up in another car is still the horn (' + c0 + ' -> ' + c1 + ')');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
