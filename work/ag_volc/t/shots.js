// screenshots at deviceScaleFactor 2 into ../shots: the volcano idle (midday, the gold field open), mid-eruption (dusk: glow, lava, ash), and a gold vein
// being mined (on foot, hold at ~60%).
const H = require('./vh'); const { ok, done } = H;
const look = (p, f, t) => p.evaluate(([f, t]) => { const c = window.__drive.cam(); c.position.set(f[0], f[1], f[2]); c.lookAt(t[0], t[1], t[2]); c.updateMatrixWorld(true); window.__drive.draw(); }, [f, t]);
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a', { ctx: { deviceScaleFactor: 2 } }); await H.clearVolc(p); await H.setCash(p, 100000);
  await p.evaluate(() => { const h = document.getElementById('help') || document.querySelector('.help'); if (h) h.hidden = true; });
  const e = await H.nextE(p, H.VT0 + 3600000); const S = await p.evaluate(() => { const s = window.__volc.vcSite(); return { x: s.x, z: s.z, y: s.y }; }); await H.foot(p);
  const view = async (nm, t, tod) => { await p.evaluate(t => window.__drive.setTod(t), tod); await H.setT(p, t); await p.evaluate(S => window.__drive.teleport(S.x + 300, S.z + 300, 0), S); await H.tick(p, 25);
    await look(p, [S.x + 330, S.y + 60, S.z + 330], [S.x, S.y - 10, S.z]); await p.screenshot({ path: H.SHOTS + '/' + nm }); };
  await view('volcano-idle.png', e.a - 50 * 60000, 0.5);
  await view('volcano-erupting.png', e.a + 100000, 0.79);
  await p.evaluate(() => window.__drive.setTod(0.55)); await H.inField(p, e); const v = await H.atVein(p, 2);
  await p.evaluate(() => { window.__volc.VC.kHold = true; }); for (let k = 0; k < 30; k++) { await H.tick(p, 1, 0.1); await p.evaluate(v => { const D = window.__drive; D.P.x = v.x + 1.2; D.P.z = v.z; D.P.vx = D.P.vz = 0; }, v); }
  const mt = await p.evaluate(() => window.__volc.VC.mt); await look(p, [v.x + 7, v.y + 4.5, v.z + 6], [v.x, v.y + 0.6, v.z]); await p.screenshot({ path: H.SHOTS + '/vein-mining.png' }); await p.evaluate(() => { window.__volc.VC.kHold = false; });
  ok(mt > 0.4 && mt < 0.9, 'mid-hold at the vein (' + Math.round(mt * 100) + '%)', mt);
  const fs = require('fs'); for (const f of ['volcano-idle.png', 'volcano-erupting.png', 'vein-mining.png']) { const st = fs.statSync(H.SHOTS + '/' + f); ok(st.size > 50000, f + ' written (' + Math.round(st.size / 1024) + ' KB)'); }
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
