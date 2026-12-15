// inputs: keyboard (F opens, arrows move the focus, Enter starts a lobby, Esc closes), a gamepad (D-pad up opens with no honk and auto-drive off,
// D-pad moves, A activates, B closes without leaving the car), F is not taken with no race prompt, a job prompt goes first,
// and no race prompt (nor F, nor the pad) while busy: on foot, mind-controlled, in the casino, a shop, dead, in the jet, on a job run.
// (Touch taps are covered by phone.js.)
const H = require('./rh.js'), ok = H.ok;
const FOC = p => p.evaluate(() => { const b = document.querySelector('#rcPan .rcB.foc, #rcRes .rcB.foc'); return b ? b.textContent : null; });
(async () => { const br = await H.chromium.launch(); const p = await H.page(br, { room: 'in' }); await H.start(p); await H.prep(p, 100000);
  // F with no race prompt: not taken
  await p.evaluate(() => { const X = window.__race, D = window.__drive; X.rcRoutes(); const q = X.rcAt(X.RCR[0], 600, 0); D.teleport(q[0], q[1], q[2]); D.P.vx = D.P.vz = 0; }); await H.tick(p, 3);
  const f0 = await p.evaluate(() => { const e = new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true, cancelable: true }); window.dispatchEvent(e); const r = { prevented: e.defaultPrevented, act: window.__race.RC.act, pan: window.__race.RC.pan }; window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', key: 'f' })); return r; });
  ok(!f0.prevented && !f0.act && !f0.pan, 'away from a start line: no race prompt, F is left to the game', f0); await p.evaluate(() => window.__drive.setAuto(false)); await H.tick(p, 2);
  // keyboard
  await H.toStart(p, 0); await H.tick(p, 2); const c0 = (await H.st(p)).cash;
  await p.keyboard.press('KeyF'); await H.tick(p, 1); ok(await p.evaluate(() => !!window.__race.RC.pan && !document.getElementById('rcPan').hidden), 'keyboard: F at the start line opens the panel');
  ok(await p.evaluate(() => !window.__jobs.autoOn()), 'keyboard: F did not turn auto-drive on');
  const seen = []; for (let i = 0; i < 8; i++) { await p.keyboard.press('ArrowDown'); seen.push(await FOC(p)); if (/^Start race/.test(seen[seen.length - 1] || '')) break; }
  ok(/^Start race/.test(seen[seen.length - 1] || '') && new Set(seen).size === seen.length, 'keyboard: the arrows walk the buttons to Start race', seen);
  await p.keyboard.press('ArrowUp'); const up = await FOC(p); await p.keyboard.press('ArrowDown'); ok(up !== seen[seen.length - 1] && /^Start race/.test(await FOC(p)), 'keyboard: up goes back', up);
  await p.keyboard.press('Enter'); await H.tick(p, 2); let s = await H.st(p);
  ok(s.ent && s.cash === c0 - 2000 && s.T[0].host === 'me' && s.T[0].ph === 0, 'keyboard: Enter starts a $2,000 lobby (fee taken)', [s.ent, s.cash - c0]);
  const dr = await p.evaluate(() => { const D = window.__drive, x = D.P.x; return x; }); await p.keyboard.down('KeyW'); await H.tick(p, 5); await p.keyboard.up('KeyW');
  ok(await p.evaluate(() => Math.hypot(window.__drive.P.vx, window.__drive.P.vz)) < 0.5, 'keyboard: W does not drive while the panel is open');
  await p.keyboard.press('Escape'); await H.tick(p, 1); ok(await p.evaluate(() => !window.__race.RC.pan && document.getElementById('rcPan').hidden), 'keyboard: Esc closes the panel');
  await p.evaluate(() => window.__race.rcLeave(0)); await H.tick(p, 20, 0.1); s = await H.st(p); ok(!s.ent && s.cash === c0, 'leaving the lobby refunds the fee once', s.cash - c0);
  // gamepad
  await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; window.__drive.setAuto(false); });
  const press = async i => { await p.evaluate(i => { window.__pad.buttons[i] = { pressed: true, value: 1 }; }, i); await H.tick(p, 1); await p.evaluate(i => { window.__pad.buttons[i] = { pressed: false, value: 0 }; }, i); await p.waitForTimeout(30); await H.tick(p, 1); };
  await H.toStart(p, 0); await H.tick(p, 3);
  ok(/D-pad up/.test(await p.evaluate(() => document.getElementById('rcP').textContent)), 'gamepad: the prompt says D-pad up');
  const h0 = await p.evaluate(() => window.__drive.MLR.hornSeq); await press(12); await H.tick(p, 2);
  const g1 = await p.evaluate(() => ({ pan: !!window.__race.RC.pan, auto: window.__jobs.autoOn(), horn: window.__drive.MLR.hornSeq }));
  ok(g1.pan && !g1.auto && g1.horn === h0, 'gamepad: D-pad up opens the panel, no honk, auto-drive stays off', g1);
  const gs = []; for (let i = 0; i < 8; i++) { await press(13); gs.push(await FOC(p)); if (/^Start race/.test(gs[gs.length - 1] || '')) break; }
  ok(/^Start race/.test(gs[gs.length - 1] || ''), 'gamepad: D-pad down walks to Start race', gs);
  const c1 = (await H.st(p)).cash; await press(0); await H.tick(p, 2); s = await H.st(p); ok(s.ent && s.cash === c1 - 2000, 'gamepad: A starts the lobby');
  await press(1); await H.tick(p, 5); const g2 = await p.evaluate(() => ({ pan: !!window.__race.RC.pan, foot: window.__drive.foot() }));
  ok(!g2.pan && !g2.foot, 'gamepad: B closes the panel and does not get out of the car', g2);
  await p.evaluate(() => window.__race.rcLeave(0)); await H.tick(p, 20, 0.1); ok((await H.st(p)).cash === c1, 'left the lobby: refunded');
  await press(12); await H.tick(p, 2); await press(1); await H.tick(p, 2);
  ok(await p.evaluate(() => !window.__race.RC.pan && !window.__drive.foot()), 'gamepad: open and close again, still in the car');
  await p.evaluate(() => { navigator.getGamepads = () => []; }); await H.tick(p, 3);
  // a job prompt goes first
  await H.toStart(p, 0); await H.tick(p, 2);
  const jb = await p.evaluate(() => { const J = window.__jobs; J.JB.act = { k: 'fake', t: 'Pick up' }; const e = new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true, cancelable: true }); window.dispatchEvent(e); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', key: 'f' })); const r = { pan: !!window.__race.RC.pan }; J.JB.act = null; return r; });
  ok(!jb.pan, 'a job prompt showing: F does not open the race panel', jb);
  // busy: no prompt, F does nothing
  const pin = (f, v) => `Object.defineProperty(window.__mc.MC,'${f}',{configurable:true,get(){return ${v};},set(){}})`, unpin = f => `delete window.__mc.MC.${f}; window.__mc.MC.${f}=null`;
  const sj = await p.evaluate(() => window.__drive.CARS.findIndex(c => c.sjet)), ht = await p.evaluate(() => window.__drive.CARS.findIndex(c => c.id === 'hatch'));
  const cases = [['on foot', 'window.__drive.getOut && window.__drive.getOut(true)', 'window.__drive.getIn && window.__drive.getIn()', 1],
    ['mind-controlled (MC.vic)', pin('vic', '{from:"x",name:"X",t:20,end:1e15,last:0}'), unpin('vic'), 1],
    ['controlling someone (MC.ctl)', pin('ctl', '{id:"x"}'), unpin('ctl'), 0],
    ['in the casino (CAS.on)', 'window.__drive.CAS.on=true', 'window.__drive.CAS.on=false', 0],
    ['in a shop (SHOP.on)', "window.__drive.SHOP.s=window.__drive.SHOPS[0]; Object.defineProperty(window.__drive.SHOP,'on',{configurable:true,get(){return true;},set(){}})", "delete window.__drive.SHOP.on; window.__drive.SHOP.on=false; window.__drive.SHOP.s=null", 0],
    ['dead', 'window.__drive.HP.dead=5', 'window.__drive.HP.dead=0', 1],
    ['in the jet', sj >= 0 ? `window.__drive.setCar(${sj})` : '0', `window.__drive.setCar(${ht})`, 1],
    ['on a job run', "window.__jobs.jbLoad().run={id:'t-1',j:'delivery'}", 'window.__jobs.jbLoad().run=null', 0]];
  for (const [name, set, clr, tick] of cases) {
    await H.toStart(p, 0); await H.tick(p, 2); ok(await p.evaluate(() => !!window.__race.RC.act), name + ': (free first: the prompt shows)');
    await p.evaluate(set); if (tick) await H.tick(p, 2);
    const r = await p.evaluate(tick => { const X = window.__race, b = document.getElementById('rcP'), busy = X.rcBusy(), e = new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true, cancelable: true }); window.dispatchEvent(e); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', key: 'f' }));
      return { busy, pan: !!X.RC.pan, act: tick ? !!X.RC.act : null, vis: tick ? !b.hidden : null }; }, tick);
    await p.evaluate(clr); await p.evaluate(() => { if (window.__race.RC.pan) window.__race.rcPanel(false); }); await H.tick(p, 2);
    ok(r.busy && !r.pan && !r.act && !r.vis, name + ': busy, no race prompt, F does not open the panel', r); }
  ok(await p.evaluate(() => !window.__race.rcLoad().ent), 'no entry was made along the way');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 4)); await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
