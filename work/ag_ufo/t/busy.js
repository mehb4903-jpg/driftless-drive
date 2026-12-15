// busy states block our prompts and the camera: fishing, a taxi run, the map, the Jobs panel, the Haul panel, a race entry, our own panels and the photo card;
// the viewfinder hides the newsstand prompt; when each clears, the prompt comes back. Also at the night market.
const H = require('./uh.js'), ok = H.ok;
const st = p => p.evaluate(() => { const U = window.__ufo; return { act: U.UF.act && U.UF.act.k, ufP: !document.getElementById('ufP').hidden, camB: !document.getElementById('nwCamB').hidden, cam: U.NW.cam }; });
const key = (p, code) => p.evaluate(code => { window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); }, code);
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await p.evaluate(() => { for (const k of ['dd-haul', 'dd-ufo', 'dd-news', 'dd-race']) localStorage.removeItem(k); window.__ufo.NW.rec = null; window.__drive.setTod(0.5); });
  await H.foot(p); const k = await p.evaluate(() => window.__ufo.nwKiosk()); const atK = () => H.at(p, k.x - Math.sin(k.yaw) * 2.4, k.z - Math.cos(k.yaw) * 2.4, k.yaw); await atK();
  ok((await st(p)).act === 'news', 'the newsstand prompt shows when free');
  { const f = await p.evaluate(() => { const U = window.__ufo, X = window.__fish.FI; X.st = 1; U.ufPrompt(); const r = { act: U.UF.act, cam: U.nwCam(true), hid: document.getElementById('ufP').hidden }; X.st = 0; U.ufPrompt(); r.back = U.UF.act && U.UF.act.k; return r; });
    ok(!f.act && !f.cam && f.hid && f.back === 'news', 'fishing (the rod out): no prompt, the camera is refused; rod away: the prompt is back', f); }
  const cases = [
    ['a taxi run', () => { const D = window.__drive, J = window.__jobs; J.jbStart('taxi', 'std', { x: D.P.x, z: D.P.z }, { x: D.P.x + 400, z: D.P.z }); }, () => { const J = window.__jobs; J.jbLoad().run = null; J.jbSave(); }],
    ['the Jobs panel', () => window.__ufo.jbPanel(true), () => window.__ufo.jbPanel(false)],
    ['the Haul panel', () => window.__fish.fiPanel(true, 'bag'), () => window.__fish.fiPanel(false)],
    ['a race entry', () => { const R = window.__race, o = R.rcLoad(); o.ent = { rid: 'x1', ro: 0, fee: 0, ti: 0, rank: 1, lk: 0, solo: 0, at: window.__vt }; R.rcSave(); }, () => { const R = window.__race; R.rcLoad().ent = null; R.rcSave(); }],
    ['the assignment board', () => window.__ufo.nwPanel(true), () => window.__ufo.nwPanel(false)],
    ['the photo card', () => window.__ufo.nwRes(true), () => window.__ufo.nwRes(false)],
  ];
  for (const [n, on, off] of cases) {
    await p.evaluate(on); await H.tick(p, 3); const s = await st(p);
    const camRef = await p.evaluate(() => window.__ufo.nwCam(true)); await key(p, 'KeyF'); await H.tick(p, 2); await p.evaluate(() => window.__drive.setAuto(false));   /* F there is the game's (auto-drive) */ const after = await p.evaluate(() => ({ cam: window.__ufo.NW.cam, mpan: window.__ufo.NM.pan }));
    ok(!s.act && !s.ufP && !camRef && !after.cam && !s.camB, n + ': no newsstand prompt, no Camera button, the camera is refused', [s, camRef, after]);
    await p.evaluate(off); await H.tick(p, 1); await p.evaluate(() => { const U = window.__ufo; U.nwPanel(false); U.nmPanel(false); if (U.NW.res) U.nwRes(false); window.__ufo.jbPanel(false); window.__fish.fiPanel(false); }); await H.tick(p, 3);
    const b = await st(p); ok(b.act === 'news' && b.ufP, n + ' over: the prompt is back', b);
  }
  // the map
  await key(p, 'KeyM'); await H.tick(p, 3); let s = await st(p); const cm = await p.evaluate(() => window.__ufo.nwCam(true)); ok(!s.ufP && !cm, 'the map: no prompt, no camera', [s, cm]); await key(p, 'KeyM'); await H.tick(p, 3);
  ok((await st(p)).ufP, 'map closed: the prompt is back');
  // the viewfinder hides the prompt; F shoots there instead of opening the board
  await p.evaluate(() => window.__ufo.nwCam(true)); await H.tick(p, 2); s = await st(p); ok(s.cam && !s.ufP, 'in the viewfinder: no prompt', s);
  await key(p, 'KeyF'); await H.tick(p, 2); ok(await p.evaluate(() => window.__ufo.NW.res && !window.__ufo.NW.pan), 'F in the viewfinder shoots, not the board'); await p.evaluate(() => window.__ufo.nwDiscard()); await H.tick(p, 2);
  // the market: same blocks
  await p.evaluate(() => window.__drive.setTod(0.02)); const sp = await p.evaluate(() => { const U = window.__ufo; return U.nmSpotOf(U.nmNight(window.__vt)); });
  await H.at(p, sp.x + Math.cos(sp.yaw) * 4, sp.z + Math.sin(sp.yaw) * 4, 0); await p.evaluate(() => window.__drive.setAuto(false)); await p.waitForTimeout(600); await H.foot(p); await H.at(p, sp.x + Math.cos(sp.yaw) * 4, sp.z + Math.sin(sp.yaw) * 4, 0); await H.tick(p, 6); ok((await st(p)).act === 'market', 'the market prompt shows when free');
  { const f = await p.evaluate(() => { const U = window.__ufo, X = window.__fish.FI, id = window.__haul.haulAdd({ k: 'fish', t: 'perch', n: 'Pier Perch', r: 0, val: 80 }); X.st = 1; U.ufPrompt(); const r = { act: U.UF.act, sold: U.nmSell(id) }; X.st = 0; U.ufPrompt(); r.back = U.UF.act && U.UF.act.k; r.after = U.nmSell(id); return r; });
    ok(!f.act && f.sold === 0 && f.back === 'market' && f.after > 0, 'fishing: no market prompt and no sale; rod away: both work', f); }
  await p.evaluate(() => { const D = window.__drive, J = window.__jobs; J.jbStart('delivery', J.JBVARS.delivery[0].id, { x: D.P.x, z: D.P.z }, { x: D.P.x + 400, z: D.P.z }); }); await H.tick(p, 2);
  s = await st(p); ok(!s.act && (await p.evaluate(() => window.__ufo.nmSell(window.__haul.haulAdd({ k: 'fish', t: 'perch', n: 'Pier Perch', r: 0, val: 80 })) === 0)), 'a delivery run: no market prompt and nothing sells', s);
  await p.evaluate(() => { const J = window.__jobs; J.jbLoad().run = null; J.jbSave(); }); await H.tick(p, 2); ok((await st(p)).act === 'market', 'run over: the market prompt is back');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
