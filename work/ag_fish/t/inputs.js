// inputs: keyboard (hold F casts, F/Space reel, Esc stops, F left alone with no prompt, jobs/races/boat prompts go first), a gamepad (D-pad up takes the rod out,
// no honk or auto-drive; A holds; B stops without getting into a car; panel focus), touch (the prompt, the hold button, Stop), from the boat
const H = require('./fh.js'), ok = H.ok;
(async () => {
  const br = await H.chromium.launch(); const p = await H.open(br, { vt: 1.7e12 }); await p.evaluate(() => { localStorage.removeItem('dd-haul'); window.__fish.FI.rec = null; });
  // keyboard: F not taken away from water
  await H.foot(p); { const h = await p.evaluate(() => window.__drive.POI.find(q => q.id === 'harbourN')); await H.at(p, h.x - 60, h.z + 120, Math.PI); }
  const f0 = await p.evaluate(() => { const e = new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true, cancelable: true }); window.dispatchEvent(e); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', key: 'f' })); return { prevented: e.defaultPrevented, st: window.__fish.FI.st }; });
  ok(!f0.prevented && f0.st === 0, 'away from water F is left to the game', f0); await p.evaluate(() => window.__drive.setAuto(false)); ok(!(await p.evaluate(() => window.__fish.fiBusy())), 'and nothing else opened');
  await H.pier(p);
  // keyboard: Space reels, Esc stops
  await p.keyboard.down('KeyF'); await H.tick(p, 8); await p.keyboard.up('KeyF'); await H.tick(p, 2); await p.evaluate(() => { window.__fish.FI.wt = 0.05; }); await H.tick(p, 45);
  ok((await H.F(p)).st === 6, 'keyboard: cast, bite, reeling');
  const t0 = await p.evaluate(() => { const X = window.__fish.FI; X.surgeT = 99; X.surge = 0; X.ten = 0.4; return X.ten; }); await p.keyboard.down('Space'); await H.tick(p, 10);
  const t1 = await p.evaluate(() => ({ ten: window.__fish.FI.ten, jump: window.__drive.inp.jump, y: window.__drive.P.y })); await p.keyboard.up('Space'); await H.tick(p, 10); const t2 = await p.evaluate(() => window.__fish.FI.ten);
  ok(t1.ten > t0 + 0.15 && t2 < t1.ten - 0.1 && t1.jump === 0, 'keyboard: holding Space winds the tension up (no jump), letting go eases it', [t0, t1, t2]);
  await p.keyboard.press('Escape'); await H.tick(p, 2); ok((await H.F(p)).st === 0 && !(await p.evaluate(() => window.__drive.foot && document.getElementById('map').hidden === false)), 'keyboard: Esc puts the rod away');
  // jobs and races prompts go first
  const jb = await p.evaluate(() => { const J = window.__jobs; J.JB.act = { k: 'fake', t: 'Pick up' }; window.__drive.tick(1 / 30); const r = { act: window.__fish.FI.act }; J.JB.act = null; return r; });
  ok(!jb.act, 'a job prompt showing: no fishing prompt', jb);
  // the moored speedboat prompt goes first
  const slip = await p.evaluate(() => { const s = window.__drive.OC.slips.find(q => q.id === 'harbourN'); return { x: s.x, z: s.z, px: s.px }; });
  await H.at(p, slip.x - 4, slip.z, -Math.PI / 2, 0.4); const sb = await p.evaluate(() => ({ near: !!window.__drive.OC.near, act: window.__fish.FI.act && window.__fish.FI.act.k })); ok(sb.near && !sb.act, 'next to the moored boat its prompt wins', sb);
  // gamepad
  await H.pier(p);
  await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
  const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, [i, v]);
  const press = async i => { await set(i, true); await H.tick(p, 1); await set(i, false); await H.tick(p, 1); };
  await H.tick(p, 2); ok(/D-pad up/.test(await p.evaluate(() => document.getElementById('fiP').textContent)), 'gamepad: the prompt says D-pad up');
  const h0 = await p.evaluate(() => window.__drive.MLR.hornSeq); await press(12); await H.tick(p, 2);
  const g1 = await p.evaluate(() => ({ st: window.__fish.FI.st, auto: window.__jobs.autoOn(), horn: window.__drive.MLR.hornSeq })); ok(g1.st === 1 && !g1.auto && g1.horn === h0, 'gamepad: D-pad up takes the rod out (no honk, no auto-drive)', g1);
  ok(/Hold A/.test(await p.evaluate(() => document.getElementById('fiS').textContent)), 'gamepad: the HUD says hold A');
  await set(0, true); await H.tick(p, 10); const g2 = await p.evaluate(() => ({ st: window.__fish.FI.st, pw: window.__fish.FI.pw, jump: window.__drive.inp.jump })); await set(0, false); await H.tick(p, 2);
  ok(g2.st === 2 && g2.pw > 0.1 && g2.jump === 0, 'gamepad: holding A charges the cast (no jump)', g2); ok([3, 4].includes((await H.F(p)).st), 'gamepad: letting go of A casts');
  await press(1); await H.tick(p, 3); const g3 = await p.evaluate(() => ({ st: window.__fish.FI.st, foot: window.__drive.foot() })); ok(g3.st === 0 && g3.foot, 'gamepad: B puts the rod away and you stay on foot', g3);
  await H.tick(p, 3); await press(12); await H.tick(p, 2); await set(0, true); await H.tick(p, 6); await set(0, false); await H.tick(p, 2); await p.evaluate(() => { window.__fish.FI.wt = 0.05; }); await H.tick(p, 45);
  await p.evaluate(() => { const X = window.__fish.FI; X.surgeT = 99; X.surge = 0; X.ten = 0.4; }); await set(0, true); await H.tick(p, 8); const g4 = await p.evaluate(() => window.__fish.FI.ten); await set(0, false);
  ok((await H.F(p)).st === 6 && g4 > 0.5, 'gamepad: holding A reels', g4); await press(1); await H.tick(p, 2);
  // gamepad in the Haul panel
  await p.evaluate(() => window.__haul.haulAdd({ k: 'fish', t: 'perch', n: 'Pier Perch', r: 0, val: 70 })); const st = await p.evaluate(() => window.__fish.FI.stalls.find(s => s.k === 'fish'));
  await H.at(p, st.x, st.z + 1.6, 0); await press(12); await H.tick(p, 2); ok(await p.evaluate(() => window.__fish.FI.pan && window.__fish.FI.mode === 'fish'), 'gamepad: D-pad up opens the fish market');
  const foc = () => p.evaluate(() => { const b = document.querySelector('#fiPan .fiB.foc'); return b ? b.textContent : null; });
  const fa = await foc(); await press(13); const fb = await foc(); ok(fa && fb && fa !== fb, 'gamepad: D-pad down moves the focus', [fa, fb]);
  await press(14); const c0 = await H.cash(p); await press(0); await H.tick(p, 2); ok((await H.cash(p)) === c0 + 70, 'gamepad: A sells (Sell all focused)');
  await press(1); await H.tick(p, 2); ok(await p.evaluate(() => !window.__fish.FI.pan && window.__drive.foot()), 'gamepad: B closes the panel, still on foot');
  await p.evaluate(() => { navigator.getGamepads = () => []; }); await H.tick(p, 3);
  // from the speedboat (keyboard): prompt, no auto-drive
  await p.evaluate(() => { const D = window.__drive, s = D.OC.slips.find(q => q.id === 'harbourN'); D.ocBoard(s); }); await H.tick(p, 5);
  await p.evaluate(() => { const D = window.__drive; D.P.heading = -Math.PI / 2; D.P.vx = D.P.vz = 0; }); await H.tick(p, 10);
  let f = await H.F(p); ok(f.act === 'fish', 'a fishing prompt in the stopped speedboat', f);
  await p.keyboard.down('KeyF'); await H.tick(p, 8); await p.keyboard.up('KeyF'); await H.tick(p, 3); const bo = await p.evaluate(() => ({ st: window.__fish.FI.st, auto: window.__jobs.autoOn(), fh: window.__fish.fiOut() }));
  ok([3, 4].includes(bo.st) && !bo.auto && bo.fh[0] === 2, 'boat: hold F casts (auto-drive stays off)', bo);
  await H.shot(p, 'inputs-boat.png');
  await p.keyboard.down('KeyW'); await H.tick(p, 60); await p.keyboard.up('KeyW'); ok((await H.F(p)).st === 0, 'boat: driving off reels in');
  // touch
  await p.evaluate(() => { const D = window.__drive; D.getOut(true); }); await H.tick(p, 3);
  await p.evaluate(() => window.__drive.setTouchMode(true)); await H.pier(p); await H.tick(p, 2);
  const tp = await p.evaluate(() => { const b = document.getElementById('fiP'), r = b.getBoundingClientRect(); return { vis: !b.hidden, h: r.height, t: b.textContent }; }); ok(tp.vis && tp.h >= 44 && !/\(/.test(tp.t), 'touch: a 44 px prompt with no key hint', tp);
  const tap = id => p.evaluate(id => { const b = document.getElementById(id); b.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', pointerId: 7, bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', pointerId: 7, bubbles: true })); b.click(); }, id);
  await tap('fiP'); await H.tick(p, 2); ok((await H.F(p)).st === 1, 'touch: tapping the prompt takes the rod out');
  const bt = await p.evaluate(() => { const b = document.getElementById('fiBtn'), x = document.getElementById('fiX'), c = document.getElementById('fiCtl'); return { vis: !c.hidden, h: b.getBoundingClientRect().height, hx: x.getBoundingClientRect().height, t: b.textContent }; });
  ok(bt.vis && bt.h >= 44 && bt.hx >= 44 && bt.t === 'Cast', 'touch: Cast and Stop buttons (44 px+)', bt);
  const box = await p.evaluate(() => { const r = document.getElementById('fiBtn').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
  const tp2 = (t, id) => p.evaluate(([t, id]) => { const b = document.getElementById(id); b.dispatchEvent(new PointerEvent(t, { pointerType: 'touch', pointerId: 8, bubbles: true, cancelable: true })); }, [t, id]);
  await tp2('pointerdown', 'fiBtn'); await H.tick(p, 10); const tc = await p.evaluate(() => ({ st: window.__fish.FI.st, pw: window.__fish.FI.pw })); await tp2('pointerup', 'fiBtn'); await H.tick(p, 2);
  ok(tc.st === 2 && tc.pw > 0.1 && [3, 4].includes((await H.F(p)).st), 'touch: hold Cast to charge, let go to cast', tc);
  await H.shot(p, 'inputs-touch.png');
  await tap('fiX'); await H.tick(p, 2); ok((await H.F(p)).st === 0, 'touch: Stop puts the rod away');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); ok((await p.evaluate(() => window.__fish.FI.errs)) === 0, 'no fishing frame errors');
  await br.close(); H.done();
})();
