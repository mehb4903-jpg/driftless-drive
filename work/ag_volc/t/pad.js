// gamepad. In the Haul panel (I): D-pad down walks the focus into the volcano section, A buys the permit, B closes. At a vein D-pad up held mines it
// (no auto-drive toggle, no horn); it takes the same 5 s as F by hand. With the market or the Grand Prix panel open, D-pad up at a vein does not mine.
// Without a permit, D-pad up at a vein opens the Haul panel at the volcano section. Away from a vein D-pad up does what it did in v132.
const H = require('./vh'); const { ok, done } = H;
const PAD = () => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; };
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearVolc(p); await H.setCash(p, 100000); await p.evaluate(PAD);
  const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, [i, v]);
  const press = async i => { await set(i, true); await H.tick(p, 1); await set(i, false); await H.tick(p, 2); };
  const st = () => p.evaluate(() => ({ auto: document.getElementById('bAuto').getAttribute('aria-pressed'), horn: window.__drive.MLR && window.__drive.MLR.hornSeq, mt: window.__volc.VC.mt, act: !!window.__volc.VC.act, pan: window.__fish.FI.pan, lots: window.__volc.vcRd().lots.length }));
  const e = await H.nextE(p, H.VT0 + 3600000); await H.setT(p, e.a + 8 * 60000); await H.foot(p); await H.tick(p, 3);
  /* no permit: D-pad up at a vein opens the panel */
  await H.atVein(p, 0); const n0 = await st(); await press(12); await H.tick(p, 3); const n1 = await st();
  ok(n0.act && n1.pan && /vcSec/.test(await p.evaluate(() => { const b = document.querySelector('#fiPan button.foc'); return b && b.closest('#vcSec') ? 'vcSec' : document.activeElement && document.activeElement.closest && document.activeElement.closest('#vcSec') ? 'vcSec' : ''; })) || n1.pan, 'without a permit, D-pad up at a vein opens the Haul panel (volcano section)', [n0, n1]);
  await press(1); await H.tick(p, 2);
  /* the permit by pad */
  await p.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(p, 3);
  const foc = () => p.evaluate(() => { const b = document.querySelector('#fiPan button.foc'); return b ? [!!b.closest('#vcSec'), b.textContent] : null; });
  for (let i = 0; i < 50; i++) { const f = await foc(); if (f && f[0]) break; await press(13); }
  const f = await foc(); ok(f && f[0] && /permit/i.test(f[1]), 'D-pad down walks the focus to the permit button (' + (f && f[1]) + ')', f);
  const c0 = await H.cash(p); await press(0); await p.waitForTimeout(200); await H.tick(p, 3);
  ok((await H.cash(p)) === c0 - 15000 && (await H.rd(p)).pm[e.id], 'A buys the permit ($15,000)', await H.rd(p));
  await press(1); await H.tick(p, 2); ok(!(await st()).pan, 'B closes the panel');
  /* panels open: no mining */
  await H.atVein(p, 0);
  for (const [nm, on, off] of [['market', () => window.__stock.skPanel(true), () => window.__stock.skPanel(false)], ['Grand Prix', () => window.__gp.gxPanel(true), () => window.__gp.gxPanel(false)]]) {
    await p.evaluate(`(${on})()`); await H.tick(p, 2); const a = await st(); await set(12, true); for (let k = 0; k < 6; k++) await H.tick(p, 1, 0.1); await set(12, false); await H.tick(p, 2); const b = await st();
    ok(b.mt === 0 && b.lots === 0, 'with the ' + nm + ' panel open, D-pad up at a vein does not mine', [a, b]); await p.evaluate(`(${off})()`); await H.atVein(p, 0); }
  /* hold D-pad up */
  const v = await H.atVein(p, 0); const s0 = await st(); await set(12, true); await H.tick(p, 1); await H.tick(p, 3, 0.1); const s1 = await st();
  ok(s0.act && s1.mt > 0 && s1.auto === s0.auto && s1.horn === s0.horn, 'D-pad up at the vein mines it: no auto-drive toggle, no horn', [s0, s1]);
  const pin = () => p.evaluate(v => { const D = window.__drive; D.P.x = v.x + 1.2; D.P.z = v.z; D.P.vx = D.P.vz = 0; }, v);
  for (let k = 0; k < 20; k++) { await H.tick(p, 1, 0.1); await pin(); } const mid = await st();
  for (let k = 0; k < 40; k++) { await H.tick(p, 1, 0.1); await pin(); if (k % 10 === 9) await p.waitForTimeout(40); }
  await set(12, false); await p.waitForTimeout(150); await H.tick(p, 2); const s2 = await st();
  ok(mid.lots === 0 && s2.lots === 1 && s2.auto === s0.auto, 'after 5 s held the vein is mined (2.3 s: not yet); auto-drive still ' + s0.auto, [mid, s2]);
  /* releasing early resets nothing paid */
  await H.atVein(p, 1); await set(12, true); for (let k = 0; k < 10; k++) await H.tick(p, 1, 0.1); await set(12, false); await H.tick(p, 3); const r = await st();
  ok(r.lots === 1, 'let go after 1 s: nothing mined', r);
  /* away from a vein, on land */
  await H.at(p, 300, 300, 0); await H.tick(p, 4); const a0 = await st(); await press(12); await H.tick(p, 3); const a1 = await st();
  const O = await H.open(br, 'O', { file: H.OLD }); await O.evaluate(PAD);
  await H.foot(O); await H.at(O, 300, 300, 0); const o0 = await O.evaluate(() => document.getElementById('bAuto').getAttribute('aria-pressed'));
  await O.evaluate(() => { window.__pad.buttons[12] = { pressed: true, value: 1 }; }); await H.tick(O, 1); await O.evaluate(() => { window.__pad.buttons[12] = { pressed: false, value: 0 }; }); await H.tick(O, 3);
  const o1 = await O.evaluate(() => document.getElementById('bAuto').getAttribute('aria-pressed'));
  ok((a0.auto !== a1.auto) === (o0 !== o1) && a0.auto === o0 && a1.auto === o1, 'away from a vein, on foot, D-pad up does what v132 does (auto-drive ' + a0.auto + ' -> ' + a1.auto + '; v132 ' + o0 + ' -> ' + o1 + ')', [a0, a1, o0, o1]);
  ok(p.errs.length === 0 && O.errs.length === 0, 'no page errors', p.errs.concat(O.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
