// wxextra.js: one thunder per flash (back-to-back flash seconds), wet roads are darker, fog hides far nametags, no rain on the Moon,
// and a lightning screenshot on open ground.
const H = require('./h'), ok = H.ok;
(async () => {
  const br = await H.chromium.launch(); const A = await H.page(br, { room: 'pa' });
  await H.start(A, 1.75e12); await A.evaluate(() => { const D = window.__drive; D.setAuto(false); D.setTod(0.42); const z0 = 400; D.teleport(D.roadX(z0), z0, Math.atan2(D.roadX(z0 + 1) - D.roadX(z0 - 1), 2)); });
  await H.tick(A, 20);
  // 1. two flash seconds in a row with overlapping windows: exactly two flashes fire, fid never goes back
  const s = await A.evaluate(() => { const R = window.__wx.R; for (let s = 1.75e9 + 1; s < 1.75e9 + 400000; s++) { if (R(s, 777) <= 0.13 && R(s - 1, 777) <= 0.13) { const a0 = (s - 1) * 1000 + R(s - 1, 778) * 700, a1 = s * 1000 + R(s, 778) * 700; if (a0 + 900 > a1) return s; } } return 0; });
  ok(s > 0, 'found back-to-back flash seconds with overlapping windows: ' + s);
  await A.evaluate(() => window.__wx.wxForce('storm')); await H.tick(A, 120);
  const fr = await A.evaluate(s => { const D = window.__drive, S = window.__wx.S; window.__vt = (s - 2) * 1000; const ids = []; let back = 0, changes = 0, prev = S.fid;
    for (let i = 0; i < 120; i++) { window.__vt += 1000 / 30; D.tick(1 / 30); if (S.fid !== prev) { changes++; if (S.fid < prev) back++; ids.push(S.fid); prev = S.fid; } } return { changes, back, ids }; }, s);
  ok(fr.back === 0 && fr.changes === 2, 'one flash (bolt + thunder) per flash second, never re-fired', fr);
  // 2. wet roads: a road pixel is darker after 40 s of rain than in sun (same spot, same time of day)
  const lum = () => A.evaluate(() => { const D = window.__drive, r = D.rend(), gl = r.getContext(); D.draw(); const W = gl.drawingBufferWidth, Hh = gl.drawingBufferHeight, x = Math.round(W * 0.3), y = Math.round(Hh * 0.14), px = new Uint8Array(32 * 32 * 4);
    gl.readPixels(x, y, 32, 32, gl.RGBA, gl.UNSIGNED_BYTE, px); let L = 0; for (let i = 0; i < px.length; i += 4) L += 0.3 * px[i] + 0.59 * px[i + 1] + 0.11 * px[i + 2]; return +(L / 1024).toFixed(1); });
  await A.evaluate(() => window.__wx.wxForce('sun')); await H.tick(A, 400, 1 / 10); const lSun = await lum();
  await A.evaluate(() => window.__wx.wxForce('rain')); await H.tick(A, 400, 1 / 10); const lRain = await lum(), wet = await A.evaluate(() => window.__wx.S.wet);
  ok(wet > 0.95 && lRain < lSun * 0.95, 'wet road is darker than dry (road luminance ' + lSun + ' -> ' + lRain + ', wet ' + wet.toFixed(2) + ')');
  await H.shot(A, 'wx-' + (process.env.GFX || 'ultra') + '-rain-wet40s.png');
  // 3. fog shortens nametag range: a peer 800 m away keeps its tag in sun, loses it in fog
  await A.evaluate(() => { const me = window.__myPres; const pr = JSON.parse(JSON.stringify(me)); pr.p[2] += 800; window.__peers.pz = { peer: 'pz', sameTab: false, kind: 'viewer', presence: pr, updatedAt: window.__vt }; });
  const tag = async k => { await A.evaluate(k => window.__wx.wxForce(k), k); await H.tick(A, 150);
    return A.evaluate(() => { const D = window.__drive, r = D.NET.rem.get('pz'); return r ? { tag: !!(r.tag && r.tag.visible), d: Math.round(Math.hypot(r.pos.x - D.P.x, r.pos.z - D.P.z)) } : null; }); };
  const tSun = await tag('sun'), tFog = await tag('fog'), tSun2 = await tag('sun');
  ok(tSun && tSun.tag && tFog && !tFog.tag && tSun2.tag, 'fog hides the nametag of a player 800 m away; sun shows it again', { tSun, tFog, tSun2 });
  await A.evaluate(() => { delete window.__peers.pz; });
  // 4. lightning on open ground at night: look at it
  await A.evaluate(() => { const D = window.__drive; D.setTod(0.92); window.__wx.wxForce('storm'); D.teleport(D.roadX(-2600), -2600, 0); }); await H.tick(A, 120);
  let best = 0; for (let i = 0; i < 400 && best < 0.6; i++) { await H.tick(A, 1); best = await A.evaluate(() => window.__wx.S.flash); }
  await A.evaluate(() => { const D = window.__drive, S = window.__wx.S, c = D.cam(); const dx = S.bolt.position.x - c.position.x, dz = S.bolt.position.z - c.position.z, d = Math.hypot(dx, dz); S.bolt.position.set(c.position.x + dx / d * 500 * 0 + (-Math.sin(D.P.heading)) * 600, 0, c.position.z + (-Math.cos(D.P.heading)) * 600); S.bolt.visible = true; });
  await H.shot(A, 'wx-' + (process.env.GFX || 'ultra') + '-storm-flash.png'); ok(best > 0.6, 'a real flash reached ' + best.toFixed(2));
  // 5. the Moon: no rain, no weather tint, WX.k unchanged
  await A.evaluate(() => { const D = window.__drive; D.teleport(24000, 0, 0); }); await H.tick(A, 30);
  const moon = await A.evaluate(() => { const S = window.__wx.S, sc = window.__drive.scene(); return { x: window.__drive.P.x, rain: S.rain.visible, out: S.out, far: sc.fog.far, k: window.__wx.WX.k }; });
  ok(moon.x > 12000 && !moon.rain && moon.out === 0 && moon.far === 1060 && moon.k === 'storm', 'on the Moon: no rain, base fog, WX.k still storm', moon);
  ok(A.errs.length === 0, 'no page errors', A.errs.slice(0, 3));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
