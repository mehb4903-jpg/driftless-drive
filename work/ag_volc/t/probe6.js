const H = require('./vh');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearVolc(p);
  const e = await H.nextE(p, H.VT0 + 3600000); await H.foot(p); await p.evaluate(() => window.__drive.setTod(0.55)); await H.inField(p, e); const v = await H.atVein(p, 2);
  for (const [nm, i] of [['all', -1], ['crown', 0], ['lava', 1], ['plume', 3], ['veins', 4]]) { await p.evaluate(i => { const V = window.__volc.VC, L = [V.crown, V.lava, V.glow, V.plume, V.veins]; window.__vis = L.map(m => m.visible); if (i >= 0) L[i].visible = false; window.__drive.draw(); }, i);
    await p.screenshot({ path: H.SHOTS + '/probe-' + nm + '.png' }); await p.evaluate(() => { const V = window.__volc.VC, L = [V.crown, V.lava, V.glow, V.plume, V.veins]; L.forEach((m, k) => { m.visible = window.__vis[k]; }); }); }
  console.log(await p.evaluate(() => { const V = window.__volc.VC; return [V.crown, V.lava, V.glow, V.plume, V.veins].map(m => m.visible); }), v, await p.evaluate(() => window.__drive.cam().position.toArray()));
  await br.close(); })();
