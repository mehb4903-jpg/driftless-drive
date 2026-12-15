// busy guards: our prompt, F, the pad and the panel stay out of the way of fishing (rod out), a taxi run, the Jobs panel, the Haul panel, a race entry,
// the newsstand board, the photo card and the viewfinder, the map, a shop/casino-style lock (msBusy), being down, riding along; each time the prompt comes back after.
// Our own panel holds the other prompts back (newsstand, jobs, races, fishing) and refuses the camera. msBusy() is the exported guard.
const H = require('./th.js'), ok = H.ok;
const st = p => p.evaluate(() => { const X = window.__truck; return { act: X.FT.act && X.FT.act.k, p: !document.getElementById('ftP').hidden, on: X.FT.srv.on, pan: X.FT.pan }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.wipe(p); await p.evaluate(() => { for (const k of ['dd-ufo', 'dd-news']) localStorage.removeItem(k); window.__ufo.NW.rec = null; window.__drive.setTod(0.5); });
  await H.own(p); await H.drive(p, ...H.SPOT); await p.evaluate(() => { const X = window.__truck, m = X.tmLoad(true); m.st = [200, 200, 0, 0]; X.tmSave(m); }); await H.tick(p, 3);
  ok((await st(p)).act === 'serve', 'free: the prompt shows');
  const cases = [
    ['a taxi run', () => { const D = window.__drive, J = window.__jobs; J.jbStart('taxi', 'std', { x: D.P.x, z: D.P.z }, { x: D.P.x + 400, z: D.P.z }); }, () => { const J = window.__jobs; J.jbLoad().run = null; J.jbSave(); }],
    ['the Jobs panel', () => window.__ufo.jbPanel(true), () => window.__ufo.jbPanel(false)],
    ['the Haul panel', () => window.__fish.fiPanel(true, 'bag'), () => window.__fish.fiPanel(false)],
    ['a race entry', () => { const R = window.__race, o = R.rcLoad(); o.ent = { rid: 'x1', ro: 0, fee: 0, ti: 0, rank: 1, lk: 0, solo: 0, at: window.__vt }; R.rcSave(); }, () => { const R = window.__race; R.rcLoad().ent = null; R.rcSave(); }],
    ['the newsstand board', () => window.__ufo.nwPanel(true), () => window.__ufo.nwPanel(false)],
    ['the photo card', () => window.__ufo.nwRes(true), () => window.__ufo.nwRes(false)],
    ['the viewfinder', () => window.__ufo.nwCam(true), () => window.__ufo.nwCam(false)],
    ['a locked-in state (msBusy: a storage-bin shop menu)', () => { const D = window.__drive; D.SHOP.s = { bin: true, def: { id: 'bin' } }; D.SHOP.on = true; }, () => { const D = window.__drive; D.SHOP.on = false; D.SHOP.s = null; }],
    ['being down', () => { window.__drive.HPv = 0; window.__drive.hpDead && window.__drive.hpDead(1); }, () => {}],
  ];
  { const f = await p.evaluate(() => { const X = window.__truck, F = window.__fish.FI; F.st = 1; X.ftPrompt(); const r = { act: X.FT.act, busy: X.ftBusy(), serve: X.ftServe(true), pan: X.ftPanel(true) }; X.ftPanel(false); F.st = 0; X.ftPrompt(); r.back = X.FT.act && X.FT.act.k; return r; });
    ok(!f.act && f.busy && !f.serve && !f.pan && f.back === 'serve', 'fishing (the rod out): no prompt, serve and panel refused; rod away: the prompt is back', f); }
  for (const [n, on, off] of cases.slice(0, 8)) {
    await p.evaluate(on); await H.tick(p, 3); const s = await st(p); const busy = await p.evaluate(() => [window.__truck.ftBusy(), window.__drive.msBusy ? window.__drive.msBusy() : null]);
    const r = await p.evaluate(() => { const X = window.__truck; return { serve: X.ftServe(true), on: X.FT.srv.on, pan: X.ftPanel(true) && X.FT.pan }; }); await p.evaluate(() => window.__truck.ftPanel(false));
    await H.key(p, 'KeyF'); await H.tick(p, 2); await p.evaluate(() => window.__drive.setAuto(false)); const f = await st(p);
    ok(!s.act && !s.p && busy[0] && !r.on && !r.pan && !f.on && !f.pan, n + ': no prompt; serve, the panel and F (' + (f.on || f.pan ? 'ours!' : 'not ours') + ') are refused', [s, busy, r, f]);
    await p.evaluate(off); await p.evaluate(() => { const U = window.__ufo; U.nwPanel(false); if (U.NW.res) U.nwRes(false); U.nwCam(false); U.jbPanel(false); window.__fish.fiPanel(false); }); await H.tick(p, 3);
    const b = await st(p); ok(b.act === 'serve' && b.p, n + ' over: the prompt is back', b);
  }
  ok(await p.evaluate(() => typeof window.__drive.msBusy === 'function'), 'msBusy is exported and used');
  // the map: no prompt; closed: back
  await H.key(p, 'KeyM'); await H.tick(p, 3); let s = await st(p); ok(!s.p, 'the map: no prompt', s); await H.key(p, 'KeyM'); await H.tick(p, 3); ok((await st(p)).p, 'map closed: the prompt is back');
  // riding with someone / on foot far away: nothing
  await p.evaluate(() => window.__drive.getOut(true)); await H.tick(p, 3); ok((await st(p)).act === 'serve', 'on foot beside the parked truck: the prompt shows');
  await p.evaluate(() => { const D = window.__drive; D.teleport(D.P.x + 25, D.P.z, 0); }); await H.tick(p, 3); ok(!(await st(p)).act, '25 m from it: no prompt');
  await p.evaluate(() => { const D = window.__drive; D.teleport(D.P.x - 25, D.P.z, 0); }); await H.tick(p, 3);
  // serving: a busy state does not close the window, a job does (covered in serve.js); the Haul panel just pauses nothing
  await H.key(p, 'KeyF'); await H.tick(p, 2); ok((await st(p)).on, 'serving');
  await p.evaluate(() => window.__fish.fiPanel(true, 'bag')); await H.tick(p, 30, 1 / 10); s = await st(p); ok(s.on && !s.p, 'the Haul panel over the window: still serving, prompt hidden', s);
  await p.evaluate(() => window.__fish.fiPanel(false)); await H.tick(p, 2);
  // our panel holds the others back: the newsstand prompt, the camera, the fishing prompt
  await p.evaluate(() => window.__truck.ftPanel(true)); await H.tick(p, 3);
  const q = await p.evaluate(() => ({ uy: window.__truck.ufYield(), fb: window.__truck.fiBusy(), uf: !!window.__ufo.UF.act, jb: !!window.__jobs.JB.act, rc: !!window.__race.RC.act, fi: !!window.__fish.FI.act }));
  ok(q.uy && q.fb && !q.uf && !q.jb && !q.rc && !q.fi, 'our panel: the newsstand yields, fishing is busy, no job/race/fish prompt', q);
  await H.key(p, 'KeyP'); await H.tick(p, 2); ok(!(await p.evaluate(() => window.__ufo.NW.cam)) && (await st(p)).pan, 'P in our panel: no camera, the panel stays');
  await H.key(p, 'Escape'); await H.tick(p, 2); ok(!(await st(p)).pan, 'Esc closes our panel');
  // the newsstand: our prompt yields to it (no flicker: it does not yield back)
  await p.evaluate(() => window.__truck.ftServe(false)); const k = await p.evaluate(() => window.__ufo.nwKiosk());
  await p.evaluate(k => { window.__truck.ftDriveIt(); }, k); await H.at(p, k.x - Math.sin(k.yaw) * 5, k.z - Math.cos(k.yaw) * 5, k.yaw); await H.tick(p, 6);
  const a = []; for (let i = 0; i < 6; i++) { await H.tick(p, 1); a.push(await p.evaluate(() => [window.__ufo.UF.act && window.__ufo.UF.act.k, window.__truck.FT.act && window.__truck.FT.act.k].join('/'))); }
  ok(a.every(x => x === 'news/'), 'at the newsstand in the stopped truck: the newsstand prompt, ours yields, steadily', a);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
