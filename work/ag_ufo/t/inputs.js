// inputs: keyboard (P camera, Space/F shoot with no jump, Esc closes; F at the newsstand, arrows + Enter in the board; F/H/J/I/B left to the game elsewhere;
// Enter in the Jobs panel), a gamepad (hold Y camera, a tap of Y still changes the view, D-pad down still crouches; A shoot, B close; D-pad up at the newsstand with no horn; D-pad + A + B in panels; A in Jobs),
// touch (Camera, Shoot, the card's Close, the prompt)
const H = require('./uh.js'), ok = H.ok;
const key = (p, code) => p.evaluate(code => { const e = new KeyboardEvent('keydown', { code, key: code.slice(-1).toLowerCase(), bubbles: true, cancelable: true }); window.dispatchEvent(e); window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code.slice(-1).toLowerCase(), bubbles: true })); return e.defaultPrevented; }, code);
const st = p => p.evaluate(() => { const U = window.__ufo; return { cam: U.NW.cam, res: U.NW.res, pan: U.NW.pan, mpan: U.NM.pan, acc: U.nwAcc() && U.nwAcc().id, act: U.UF.act && U.UF.act.k, jb: window.__jobs.JB.pan, fi: U.NW.fi }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await p.evaluate(() => { for (const k of ['dd-haul', 'dd-ufo', 'dd-news']) localStorage.removeItem(k); window.__ufo.NW.rec = null; window.__drive.setTod(0.5); });
  await H.foot(p); await H.at(p, -1800, 900, 0);
  // ── keyboard ──
  for (const c of ['KeyF', 'KeyH', 'KeyJ', 'KeyI', 'KeyB']) { await key(p, c); await H.tick(p, 2); const s = await st(p); ok(!s.cam && !s.pan && !s.res, 'keyboard: ' + c.slice(3) + ' away from our prompts does nothing of ours', s);
    await key(p, 'Escape'); await H.tick(p, 2); }
  await H.reload(p); await p.evaluate(() => window.__drive.setTod(0.5)); await H.foot(p); await H.at(p, -1800, 900, 0);
  await key(p, 'KeyP'); await H.tick(p, 2); ok((await st(p)).cam, 'keyboard: P opens the viewfinder');
  const y0 = await p.evaluate(() => window.__drive.P.y); await p.keyboard.down('Space'); await H.tick(p, 3); const sp = await p.evaluate(() => ({ j: window.__drive.inp.jump, y: window.__drive.P.y })); await p.keyboard.up('Space'); await H.tick(p, 2);
  let s = await st(p); ok(s.res && !s.cam && sp.j === 0 && Math.abs(sp.y - y0) < 0.05, 'keyboard: Space takes the picture (no jump)', [s, sp, y0]);
  await key(p, 'Escape'); await H.tick(p, 2); s = await st(p); ok(!s.res && !s.cam, 'keyboard: Esc puts the card away', s);
  await key(p, 'KeyP'); await H.tick(p, 2); await key(p, 'KeyP'); await H.tick(p, 2); ok(!(await st(p)).cam, 'keyboard: P again closes the viewfinder');
  const k = await p.evaluate(() => window.__ufo.nwKiosk()); await H.at(p, k.x - Math.sin(k.yaw) * 2.4, k.z - Math.cos(k.yaw) * 2.4, k.yaw); await H.tick(p, 4);
  s = await st(p); ok(s.act === 'news' && /\(F\)/.test(await p.evaluate(() => document.getElementById('ufP').textContent)), 'keyboard: the newsstand prompt says F', s);
  ok(await key(p, 'KeyF'), 'keyboard: F at the prompt is ours'); await H.tick(p, 2); s = await st(p); ok(s.pan, 'keyboard: F opens the board');
  await key(p, 'ArrowDown'); await H.tick(p, 1); const fi1 = (await st(p)).fi; await key(p, 'ArrowUp'); await H.tick(p, 1); const fi0 = (await st(p)).fi; ok(fi1 === fi0 + 1, 'keyboard: arrows move the focus', [fi0, fi1]);
  await key(p, 'Enter'); await H.tick(p, 2); s = await st(p); ok(!!s.acc, 'keyboard: Enter takes the focused assignment', s);
  await key(p, 'KeyF'); await H.tick(p, 2); ok(!(await st(p)).pan, 'keyboard: F closes the board');
  await p.evaluate(() => window.__ufo.nwDrop && window.__ufo.nwDrop()); await H.tick(p, 1);
  await p.evaluate(() => window.__ufo.jbPanel(true)); await H.tick(p, 2); await key(p, 'KeyP'); await H.tick(p, 1); ok(!(await st(p)).cam, 'keyboard: P with the Jobs panel open does nothing');
  await key(p, 'Enter'); await H.tick(p, 2); s = await st(p); ok(s.pan && !s.jb, 'keyboard: Enter in the Jobs panel opens the assignments', s); await key(p, 'Escape'); await H.tick(p, 2);
  // ── gamepad ──
  await H.at(p, -1800, 900, 0);
  await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
  const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, [i, v]);
  const press = async i => { await set(i, true); await H.tick(p, 1); await set(i, false); await H.tick(p, 2); };
  const toastT = () => p.evaluate(() => (document.getElementById('toast') || {}).textContent || '');
  await H.tick(p, 3); await press(13); await H.tick(p, 2); s = await st(p); const pz = await p.evaluate(() => window.__drive.POSE.v); ok(!s.cam && pz === 1, 'gamepad: D-pad down on foot still crouches (no camera)', [s, pz]); await press(13); await H.tick(p, 3);
  const c0 = await toastT(); await press(3); await H.tick(p, 2); const c1 = await toastT(); s = await st(p); ok(!s.cam && /camera|First person/.test(c1) && c1 !== c0, 'gamepad: a tap of Y still changes the view (on release)', [c0, c1]);
  await press(3); await press(3); await H.tick(p, 2);   /* back round to the chase view */
  await set(3, true); for (let i = 0; i < 20; i++) await H.tick(p, 1); s = await st(p); const c2 = await toastT(); await set(3, false); await H.tick(p, 3); const c3 = await toastT();
  ok(s.cam && (await st(p)).cam && c3 === c2, 'gamepad: holding Y opens the viewfinder (and is no view change)', [s, c2, c3]);
  ok(/A shoot/.test(await p.evaluate(() => document.getElementById('nwVfH').textContent)), 'gamepad: the viewfinder hint says A');
  const gy = await p.evaluate(() => window.__drive.P.y); await set(0, true); await H.tick(p, 2); const gj = await p.evaluate(() => window.__drive.inp.jump); await set(0, false); await H.tick(p, 3);
  s = await st(p); ok(s.res && gj === 0 && Math.abs((await p.evaluate(() => window.__drive.P.y)) - gy) < 0.05, 'gamepad: A takes the picture (no jump)', [s, gj]);
  await press(1); s = await st(p); ok(!s.res && !s.cam, 'gamepad: B puts the card away', s);
  await set(3, true); for (let i = 0; i < 20; i++) await H.tick(p, 1); await set(3, false); await H.tick(p, 2); ok((await st(p)).cam, 'gamepad: hold Y again'); await press(3); ok(!(await st(p)).cam, 'gamepad: Y closes the viewfinder');
  await set(3, true); for (let i = 0; i < 20; i++) await H.tick(p, 1); await set(3, false); await H.tick(p, 2); await press(1); ok(!(await st(p)).cam, 'gamepad: B closes the viewfinder');
  await H.at(p, k.x - Math.sin(k.yaw) * 2.4, k.z - Math.cos(k.yaw) * 2.4, k.yaw); await H.tick(p, 4);
  ok(/D-pad up/.test(await p.evaluate(() => document.getElementById('ufP').textContent)), 'gamepad: the prompt says D-pad up');
  const h0 = await p.evaluate(() => window.__drive.MLR.hornSeq); await press(12); await H.tick(p, 2); s = await st(p);
  ok(s.pan && (await p.evaluate(() => window.__drive.MLR.hornSeq)) === h0, 'gamepad: D-pad up opens the board, no horn', s);
  await press(13); const g1 = (await st(p)).fi; await press(12); const g0 = (await st(p)).fi; ok(g1 === g0 + 1, 'gamepad: the D-pad moves the focus', [g0, g1]);
  await press(0); s = await st(p); ok(!!s.acc, 'gamepad: A takes the focused assignment', s);
  await press(1); ok(!(await st(p)).pan, 'gamepad: B closes the board'); await p.evaluate(() => window.__ufo.nwDrop && window.__ufo.nwDrop());
  await p.evaluate(() => window.__ufo.jbPanel(true)); await H.tick(p, 2); await press(0); s = await st(p); ok(s.pan && !s.jb, 'gamepad: A in the Jobs panel opens the assignments', s); await press(1);
  await p.evaluate(() => { navigator.getGamepads = () => []; }); await H.tick(p, 2);
  // ── touch ──
  await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.at(p, -1800, 900, 0); await H.tick(p, 3);
  ok(await p.evaluate(() => !document.getElementById('nwCamB').hidden), 'touch: the Camera button shows');
  await p.evaluate(() => document.getElementById('nwCamB').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }))); await H.tick(p, 2);
  s = await st(p); ok(s.cam && await p.evaluate(() => !document.getElementById('nwCtl').hidden && document.getElementById('nwCamB').hidden), 'touch: Camera opens the viewfinder with Shoot and Close', s);
  ok(/Shoot · Close/.test(await p.evaluate(() => document.getElementById('nwVfH').textContent)), 'touch: the hint names the buttons');
  await p.evaluate(() => document.querySelector('#nwShoot').click()); await H.tick(p, 2); ok((await st(p)).res, 'touch: Shoot takes the picture');
  await p.evaluate(() => document.querySelector('#nwRx').click()); await H.tick(p, 2); ok(!(await st(p)).res, 'touch: Close puts the card away');
  await H.at(p, k.x - Math.sin(k.yaw) * 2.4, k.z - Math.cos(k.yaw) * 2.4, k.yaw); await H.tick(p, 4);
  ok(await p.evaluate(() => document.getElementById('nwCamB').hidden && !document.getElementById('ufP').hidden && !/\(/.test(document.getElementById('ufP').textContent)), 'touch: at the newsstand the prompt replaces the Camera button (no key hint)');
  await p.evaluate(() => document.querySelector('#ufP').click()); await H.tick(p, 2); ok((await st(p)).pan, 'touch: tapping the prompt opens the board'); await p.evaluate(() => document.querySelector('#nwPx').click()); await H.tick(p, 2); ok(!(await st(p)).pan, 'touch: Close closes it');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
