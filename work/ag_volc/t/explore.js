const H = require('./vh'); const { ok, done } = H;
const look = (p, f, t) => p.evaluate(([f, t]) => { const c = window.__drive.cam(); c.position.set(f[0], f[1], f[2]); c.lookAt(t[0], t[1], t[2]); c.updateMatrixWorld(true); window.__drive.draw(); }, [f, t]);
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearVolc(p); await H.tick(p, 10);
  const e = await H.nextE(p, H.VT0); const S = await p.evaluate(() => window.__volc.vcSite());
  await p.evaluate(() => window.__drive.setTod(0.5)); await H.foot(p);
  for (const [nm, dt] of [['idle', -60 * 60000], ['erupt', 100000], ['field', 9 * 60000]]) {
    await H.setT(p, e.a + dt); await p.evaluate(S => { const D = window.__drive; D.teleport(S.x + 300, S.z + 300, 0); }, S); await H.tick(p, 25);
    await look(p, [S.x + 330, S.y + 60, S.z + 330], [S.x, S.y - 10, S.z]); await p.screenshot({ path: H.SHOTS + '/explore-' + nm + '.png' }); }
  console.log('errs', p.errs.slice(0, 3)); await br.close(); })().catch(e => { console.error(e); process.exit(1); });
