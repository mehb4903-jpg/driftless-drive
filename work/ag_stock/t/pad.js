// gamepad smoke test: in a car, L3+R3 (click both sticks) opens the market (no morph menu, no camera change, no horn); D-pad moves the focus, A presses
// (twice on the 5th company's Buy buys that company twice), X cycles the amount, B closes and you are still in the car (B never reaches the base);
// stick and trigger are held under the panel; prompts under the panel do not fire on D-pad up (newsstand, owned business collect, billboard).
const H = require('./sh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearSk(p); await H.setCash(p, 300000);
  await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
  const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, [i, v]);
  const press = async i => { await set(i, true); await H.tick(p, 1); await set(i, false); await H.tick(p, 2); };
  const foc = () => p.evaluate(() => { const a = document.querySelector('#skPan button.foc'); return a ? a.dataset.sk : null; });
  const st = () => p.evaluate(() => ({ pan: window.__stock.SK.pan, foot: window.__drive.foot(), cam: window.__drive.camMode ? window.__drive.camMode() : null, horn: window.__drive.MLR.hornSeq, mm: window.__drive.MM ? window.__drive.MM.on : null }));
  await p.evaluate(() => window.__drive.setAuto(false)); await H.tick(p, 3);
  const s0 = await st(); ok(!s0.foot, 'in a car', s0);
  await set(10, true); await H.tick(p, 2); await set(11, true); await H.tick(p, 1); await set(10, false); await set(11, false); await H.tick(p, 3);
  const s1 = await st(); ok(s1.pan && s1.horn === s0.horn && !s1.foot && !s1.mm, 'L3+R3 opens the market; no horn, no morph menu, still in the car', [s0, s1]);
  // move to CIN's Buy
  for (let i = 0; i < 30 && (await foc()) !== 'buy:CIN'; i++) await press(13);
  ok((await foc()) === 'buy:CIN', 'D-pad down walks the focus to Coast Insurance\'s Buy');
  await press(0); await p.waitForTimeout(80); await H.tick(p, 2); await press(0); await p.waitForTimeout(80); await H.tick(p, 2);
  const R = await H.rd(p); ok(R.h.CIN === 20 && Object.keys(R.h).length === 1 && (await foc()) === 'buy:CIN', 'A twice buys 20 CIN, nothing else; focus stays', [R.h, await foc()]);
  await press(2); ok((await p.evaluate(() => window.__stock.SK.q)) === 100, 'X cycles the amount to x100');
  await press(2); await press(2); ok((await p.evaluate(() => window.__stock.SK.q)) === 10, 'X x2 more: x1 then x10');
  await p.evaluate(() => { window.__pad.axes[0] = 1; window.__pad.buttons[7] = { pressed: true, value: 1 }; }); await H.tick(p, 3);
  const inp = await p.evaluate(() => [window.__drive.inp.steer, window.__drive.inp.thr]); ok(inp[0] === 0 && inp[1] === 0, 'stick and trigger held under the panel', inp);
  await p.evaluate(() => { window.__pad.axes[0] = 0; window.__pad.buttons[7] = { pressed: false, value: 0 }; }); await H.tick(p, 2);
  await set(1, true); await H.tick(p, 1); await H.tick(p, 3); await set(1, false); await H.tick(p, 3);
  const s2 = await st(); ok(!s2.pan && !s2.foot, 'B closes the panel and you stay in the car (B held over several frames)', s2);
  // prompts under the panel
  await H.foot(p); const k = await p.evaluate(() => window.__ufo.nwKiosk()); await H.at(p, k.x - Math.sin(k.yaw) * 2.4, k.z - Math.cos(k.yaw) * 2.4, k.yaw); await H.tick(p, 4);
  const np = await p.evaluate(() => !!window.__ufo.UF.act); ok(np, 'at the newsstand the news prompt shows (control)');
  await set(10, true); await set(11, true); await H.tick(p, 2); await set(10, false); await set(11, false); await H.tick(p, 2);
  await press(12); await H.tick(p, 3); const nw = await p.evaluate(() => ({ nw: window.__ufo.NW.pan, sk: window.__stock.SK.pan, act: !!window.__ufo.UF.act }));
  ok(nw.sk && !nw.nw && !nw.act, 'market open at the newsstand: D-pad up does not open the assignment board', nw);
  await press(1); await H.tick(p, 2);
  await p.evaluate(() => window.__biz.bzBuy('ice_park')); await p.evaluate(() => { window.__vt += 3600000; }); await H.tick(p, 2);
  const q = await p.evaluate(() => window.__biz.bzPos(window.__biz.BZ.defs.get('ice_park'))); await H.at(p, q.x + Math.sin(q.yaw || 0) * 2.6, q.z + Math.cos(q.yaw || 0) * 2.6, q.yaw || 0); await H.tick(p, 4);
  const bp = await p.evaluate(() => window.__biz.BZ.act && window.__biz.BZ.act.k); ok(bp === 'collect', 'at an owned business the Collect prompt shows (control)', bp);
  await p.evaluate(() => window.__stock.skPanel(true)); await H.tick(p, 2); const c0 = await H.cash(p); await press(12); await H.tick(p, 3); const c1 = await H.cash(p);
  ok(c1 === c0 && (await p.evaluate(() => window.__stock.SK.pan)), 'market open there: D-pad up does not collect', [c0, c1]);
  await press(1); await H.tick(p, 2); await press(12); await H.tick(p, 3); const c2 = await H.cash(p); ok(c2 > c1, 'market closed: D-pad up collects again (+' + (c2 - c1) + ')');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
