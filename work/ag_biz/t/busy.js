// busy guards: the rod out, a taxi run, the Jobs / Haul / race panels, a race entry, the UFO board, viewfinder and photo card, the map, a shop: no prompt, no collect,
// the panel will not open; when each clears the prompt is back. Our panel open: the newsstand, job and fishing prompts stay hidden and the horn is quiet.
const H = require('./bh.js'), ok = H.ok, HR = H.HR;
const st = p => p.evaluate(() => { const B = window.__biz; return { act: B.BZ.act && B.BZ.act.k, vis: !document.getElementById('bzP').hidden }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.setCash(p, 100000); await p.evaluate(() => window.__biz.bzBuy('ice_park')); const t0 = await H.now(p); await H.setT(p, t0 + HR);
  await H.foot(p); await H.atBiz(p, 'ice_park'); ok((await st(p)).act === 'collect', 'the Collect prompt shows when free');
  { const f = await p.evaluate(() => { const B = window.__biz, X = window.__fish.FI, c0 = window.__drive.MONEY.v; X.st = 1; B.bzPrompt(); const r = { act: B.BZ.act, col: B.bzCollect('ice_park'), pan: B.bzPanel(true), c: window.__drive.MONEY.v - c0 }; X.st = 0; B.bzPrompt(); r.back = B.BZ.act && B.BZ.act.k; return r; });
    ok(!f.act && f.col === 0 && !f.pan && f.c === 0 && f.back === 'collect', 'the rod out: no prompt, no collect, no panel; rod away: the prompt is back', f); }
  const cases = [
    ['a taxi run', () => { const D = window.__drive, J = window.__jobs; J.jbStart('taxi', 'std', { x: D.P.x, z: D.P.z }, { x: D.P.x + 400, z: D.P.z }); }, () => { const J = window.__jobs; J.jbLoad().run = null; J.jbSave(); }],
    ['the Jobs panel', () => window.__ufo.jbPanel(true), () => window.__ufo.jbPanel(false)],
    ['the Haul panel', () => window.__fish.fiPanel(true, 'bag'), () => window.__fish.fiPanel(false)],
    ['a race entry', () => { const R = window.__race, o = R.rcLoad(); o.ent = { rid: 'x1', ro: 0, fee: 0, ti: 0, rank: 1, lk: 0, solo: 0, at: window.__vt }; R.rcSave(); }, () => { const R = window.__race; R.rcLoad().ent = null; R.rcSave(); }],
    ['the assignment board', () => window.__ufo.nwPanel(true), () => window.__ufo.nwPanel(false)],
    ['the viewfinder', () => window.__ufo.nwCam(true), () => window.__ufo.nwCam(false)],
    ['the photo card', () => window.__ufo.nwRes(true), () => window.__ufo.nwRes(false)],
    ['the map', () => window.__drive.toggleMap(true), () => window.__drive.toggleMap(false)],
  ];
  for (const [n, on, off] of cases) {
    await p.evaluate(on); await H.tick(p, 3); const s = await st(p); const c0 = await H.cash(p);
    const r = await p.evaluate(() => ({ col: window.__biz.bzCollect('ice_park'), pan: window.__biz.bzPanel(true), busy: window.__biz.bzBusy() }));
    await H.key(p, 'KeyO'); await H.tick(p, 1); const pan2 = await p.evaluate(() => window.__biz.BZ.pan);
    ok(!s.act && !s.vis && r.col === 0 && !r.pan && !pan2 && r.busy && (await H.cash(p)) === c0, n + ': no prompt, no collect, the panel stays shut', [s, r, pan2]);
    await p.evaluate(off); await H.tick(p, 1); await p.evaluate(() => { const U = window.__ufo; U.nwPanel(false); if (U.NW.res) U.nwRes(false); if (U.NW.cam) U.nwCam(false); U.jbPanel(false); window.__fish.fiPanel(false); window.__drive.setAuto(false); }); await H.tick(p, 3);
    const b = await st(p); ok(b.act === 'collect' && b.vis, n + ' over: the prompt is back', b);
  }
  // our panel open: other prompts hide, fishing is busy, the horn is quiet; the panel's own buttons still work
  await p.evaluate(() => window.__biz.bzPanel(true)); await H.tick(p, 2);
  const k = await p.evaluate(() => window.__ufo.nwKiosk()); await p.evaluate(([x, z]) => { window.__drive.teleport(x, z, 0); }, [k.x - Math.sin(k.yaw) * 2.4, k.z - Math.cos(k.yaw) * 2.4]); await H.tick(p, 4);
  let o = await p.evaluate(() => ({ pan: window.__biz.BZ.pan, uf: window.__ufo.UF.act, ufV: !document.getElementById('ufP').hidden, fb: window.__biz.fiBusy(), h0: window.__drive.MLR.hornSeq }));
  await p.evaluate(() => { window.__drive.MLR.hornT = 0; window.__biz.msHorn(); }); const h1 = await p.evaluate(() => window.__drive.MLR.hornSeq);
  ok(o.pan && !o.uf && !o.ufV && o.fb && h1 === o.h0, 'our panel open at the newsstand: its prompt hides, fishing counts as busy, no horn', [o, h1]);
  const up = await p.evaluate(() => window.__biz.bzUpgrade('ice_park')); ok(up > 0, 'the panel\'s Upgrade works while it is open (our own panel is not "busy")', up);
  await p.evaluate(() => window.__biz.bzPanel(false)); await H.tick(p, 4); o = await p.evaluate(() => ({ uf: window.__ufo.UF.act && window.__ufo.UF.act.k })); ok(o.uf === 'news', 'panel closed: the newsstand prompt is back', o);
  ok(await p.evaluate(() => !window.__biz.BZ.act), 'and ours is not there (nothing of ours at the newsstand)');
  // our prompt yields to a job prompt on the same spot (a fare at the curb) and fishing yields to ours
  await H.atBiz(p, 'ice_park'); const y = await p.evaluate(() => { const r = { fy: window.__biz.fiYield() }; window.__jobs.JB.act = { k: 'fare', t: 'x' }; r.y = window.__biz.bzYield(); window.__jobs.JB.act = null; return r; });
  ok(y.fy && y.y, 'fishing yields to our prompt; ours yields to a job prompt', y);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
