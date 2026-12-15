// gamepad smoke test: D-pad up at our prompt collects (no horn), in a car too (auto-drive stays off); at a stand for sale it opens the panel on Buy;
// in the panel the D-pad moves the focus, A presses, B closes; driving input is held while the panel is open; keyboard O/Esc and arrows
const H = require('./bh.js'), ok = H.ok, HR = H.HR;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.setCash(p, 300000); await p.evaluate(() => { window.__biz.bzBuy('ice_park'); window.__biz.bzBuy('wash'); }); await H.setT(p, (await H.now(p)) + 2 * HR);
  await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
  const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, [i, v]);
  const press = async i => { await set(i, true); await H.tick(p, 1); await set(i, false); await H.tick(p, 2); };
  // in a car at the car wash (the game starts in a car)
  { const q = await p.evaluate(() => window.__biz.bzPos(window.__biz.BZ.defs.get('wash'))); await H.at(p, q.x, q.z + 4, 0); await p.evaluate(() => window.__drive.setAuto(false)); await H.tick(p, 4);
    const s0 = await p.evaluate(() => ({ act: window.__biz.BZ.act, foot: window.__drive.foot() })); const cw = await H.cash(p); await press(12); await H.tick(p, 3);
    ok(!s0.foot && s0.act && s0.act.k === 'collect' && (await H.cash(p)) > cw, 'in a car at the car wash D-pad up collects', [s0, cw, await H.cash(p)]);
    await H.tick(p, 3); ok(!(await p.evaluate(() => document.getElementById('bAuto').getAttribute('aria-pressed') === 'true')), 'and auto-drive stays off'); }
  await H.foot(p); await H.atBiz(p, 'ice_park'); await H.tick(p, 3);
  ok(/D-pad up/.test(await p.evaluate(() => document.getElementById('bzP').textContent)), 'the prompt says D-pad up with a pad');
  const h0 = await p.evaluate(() => window.__drive.MLR.hornSeq), c0 = await H.cash(p); await press(12); await H.tick(p, 2);
  const c1 = await H.cash(p); ok(c1 > c0 && (await p.evaluate(() => window.__drive.MLR.hornSeq)) === h0, 'D-pad up collects ' + (c1 - c0) + ', no horn', [c0, c1]);
  await press(12); ok((await H.cash(p)) === c1, 'pressing again pays nothing');
  // for sale: D-pad up opens the panel on Buy
  await H.atBiz(p, 'dog_look'); await H.tick(p, 3); await press(12);
  let s = await p.evaluate(() => ({ pan: window.__biz.BZ.pan, foc: (document.querySelector('#bzPan .foc') || {}).textContent }));
  ok(s.pan && /^Buy \$6,000/.test(s.foc || ''), 'at a stand for sale D-pad up opens the panel on Buy', s);
  const f0 = await p.evaluate(() => window.__biz.BZ.fi); await press(13); const f1 = await p.evaluate(() => window.__biz.BZ.fi); await press(12); const f2 = await p.evaluate(() => window.__biz.BZ.fi);
  ok(f1 === f0 + 1 && f2 === f0, 'D-pad down/up move the focus', [f0, f1, f2]);
  await set(7, true); await p.evaluate(() => { window.__pad.axes = [0.9, 0, 0, 0]; }); await H.tick(p, 3); const inp = await p.evaluate(() => ({ ...window.__drive.inp })); await set(7, false); await p.evaluate(() => { window.__pad.axes = [0, 0, 0, 0]; });
  ok(inp.thr === 0 && inp.steer === 0, 'driving input is held while the panel is open', inp);
  const cb = await H.cash(p); await press(0); await H.tick(p, 2); ok((await H.cash(p)) === cb - 6000 && (await p.evaluate(() => !!window.__biz.bzState().o.dog_look)), 'A presses the focused Buy');
  await press(1); ok(!(await p.evaluate(() => window.__biz.BZ.pan)), 'B closes the panel');
  // keyboard: O opens, arrows move, Esc closes
  await p.evaluate(() => { navigator.getGamepads = () => []; }); await H.tick(p, 2);
  await H.key(p, 'KeyO'); await H.tick(p, 2); ok(await p.evaluate(() => window.__biz.BZ.pan), 'keyboard: O opens the panel');
  const k0 = await p.evaluate(() => window.__biz.BZ.fi); await H.key(p, 'ArrowDown'); const k1 = await p.evaluate(() => window.__biz.BZ.fi); ok(k1 === k0 + 1, 'keyboard: arrows move the focus');
  await H.key(p, 'Escape'); await H.tick(p, 2); ok(!(await p.evaluate(() => window.__biz.BZ.pan)), 'keyboard: Esc closes it');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
