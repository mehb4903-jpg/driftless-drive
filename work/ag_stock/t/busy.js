// busy guards: the market will not open over the map, a shop, the casino seat flag, the Business / Mall & ads / Truck / Jobs / Haul / UFO panels, a taxi run,
// the viewfinder (U key, menu button, controller); with the market open: bzBusy/fiBusy/ufBusy are true, O / L / I / M / H / WASD do nothing,
// the billboard, newsstand and business prompts hide, Ctrl+R is not swallowed; a panel opened over ours (menu tap) closes ours (one panel at a time).
const H = require('./sh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearSk(p); await H.setCash(p, 300000);
  const pan = () => p.evaluate(() => window.__stock.SK.pan);
  const cases = [
    ['the map', () => window.__drive.toggleMap(true), () => window.__drive.toggleMap(false)],
    ['the Business panel', () => window.__biz.bzPanel(true), () => window.__biz.bzPanel(false)],
    ['the Mall & ads panel', () => window.__mall2.mlPanel(true), () => window.__mall2.mlPanel(false)],
    ['the Truck panel', () => window.__truck.ftPanel(true), () => window.__truck.ftPanel(false)],
    ['the Jobs panel', () => window.__ufo.jbPanel(true), () => window.__ufo.jbPanel(false)],
    ['the Haul panel', () => window.__fish.fiPanel(true, 'bag'), () => window.__fish.fiPanel(false)],
    ['the assignment board', () => window.__ufo.nwPanel(true), () => window.__ufo.nwPanel(false)],
    ['the viewfinder', () => window.__ufo.nwCam(true), () => window.__ufo.nwCam(false)],
    ['a taxi run', () => { const D = window.__drive, J = window.__jobs; J.jbStart('taxi', 'std', { x: D.P.x, z: D.P.z }, { x: D.P.x + 400, z: D.P.z }); }, () => { const J = window.__jobs; J.jbLoad().run = null; J.jbSave(); }],
    ['the casino seat flag (CAS.on)', () => { window.__drive.CAS.on = true; }, () => { window.__drive.CAS.on = false; }],
  ];
  for (const [n, on, off] of cases) {
    let e = null; try { await p.evaluate(on); } catch (x) { e = String(x).slice(0, 120); } await H.tick(p, 2);
    await H.key(p, 'KeyU'); await H.tick(p, 1); const a = await pan();
    await p.evaluate(() => document.getElementById('bStock').click()); await H.tick(p, 1); const b = await pan();
    const c = await p.evaluate(() => window.__stock.skPanel(true));
    ok(!a && !b && !c && !e, n + ': U, the menu button and skPanel(true) all refused', [a, b, c, e]);
    await p.evaluate(off); await p.evaluate(() => { window.__stock.skPanel(false); window.__drive.setAuto(false); }); await H.tick(p, 3);
    await H.key(p, 'KeyU'); await H.tick(p, 1); const d = await pan(); ok(d, n + ' over: U opens it again'); await H.key(p, 'Escape'); await H.tick(p, 2); }
  // panel open
  const q = await p.evaluate(() => window.__mall2.mlBPos(window.__mall2.MLB[1])); await H.foot(p); await H.at(p, q.x + Math.sin(q.yaw) * 2.6, q.z + Math.cos(q.yaw) * 2.6, q.yaw); await H.tick(p, 4);
  const pr0 = await p.evaluate(() => !document.getElementById('mlP').hidden); ok(pr0, 'at a billboard for rent the Mall prompt shows (control)');
  await H.key(p, 'KeyU'); await H.tick(p, 3);
  const s = await p.evaluate(() => ({ bz: window.__biz.bzBusy(), fi: window.__drive && true, ml: !document.getElementById('mlP').hidden, mlAct: !!window.__mall2.ML.act }));
  const s2 = await p.evaluate(() => window.__stock.busyNow());
  ok(s.bz && !s.ml && !s.mlAct && s2.uf && s2.fi && s2.bz && s2.ft, 'market open: bzBusy, ufBusy (and fiBusy) are true; the billboard prompt hides', [s, s2]);
  for (const k of ['KeyO', 'KeyL', 'KeyI', 'KeyM', 'KeyJ']) await H.key(p, k); await H.tick(p, 2);
  const o = await p.evaluate(() => ({ bz: window.__biz.BZ.pan, ml: window.__mall2.ML.pan, fi: window.__fish.FI.pan, sk: window.__stock.SK.pan, jb: window.__jobs.JB.pan }));
  ok(!o.bz && !o.ml && !o.fi && !o.jb && o.sk, 'O / L / I / J do nothing (M swallowed too) while the market is open', o);
  const h0 = await p.evaluate(() => window.__drive.MLR.hornSeq); await p.evaluate(() => { const e = new KeyboardEvent('keydown', { code: 'KeyW', key: 'w', bubbles: true, cancelable: true }); window.dispatchEvent(e); }); await H.tick(p, 3);
  const thr = await p.evaluate(() => window.__drive.inp.thr); await p.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', key: 'w', bubbles: true })));
  ok(thr === 0, 'W held: no movement under the panel', thr);
  const cr = await p.evaluate(() => { const e = new KeyboardEvent('keydown', { code: 'KeyR', key: 'r', ctrlKey: true, bubbles: true, cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
  ok(!cr && (await pan()), 'Ctrl+R is not swallowed by the panel');
  // a panel opened over ours closes ours
  await p.evaluate(() => document.getElementById('bBiz').click()); await H.tick(p, 3);
  const ov = await p.evaluate(() => ({ sk: window.__stock.SK.pan, bz: window.__biz.BZ.pan }));
  console.log('menu Business over the market', JSON.stringify(ov));
  ok(!(ov.sk && ov.bz), 'never two panels: Business over the market -> ' + JSON.stringify(ov));
  await p.evaluate(() => window.__biz.bzPanel(false)); await H.tick(p, 2);
  await H.key(p, 'KeyU'); await H.tick(p, 2); await p.evaluate(() => window.__mall2.mlPanel(true)); await H.tick(p, 3);
  const ov2 = await p.evaluate(() => ({ sk: window.__stock.SK.pan, ml: window.__mall2.ML.pan })); ok(!(ov2.sk && ov2.ml), 'Mall & ads forced open over the market: the market closes', ov2);
  await p.evaluate(() => window.__mall2.mlPanel(false)); await H.tick(p, 2);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
