// 1. session health: 4 players join, drive and walk; everyone sees the other 3 with the right names/positions; no errors; presence size; perf
const H = require('./h4.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br); const t0 = Date.now();
  for (const t of ['a', 'b', 'c', 'd']) await W.add(t);
  console.log('loaded', (Date.now() - t0) / 1000, 's');
  await W.step(10);
  // a, b drive cars along a road; c, d walk near them
  const base = await W.get('a').evaluate(() => [window.__drive.P.x, window.__drive.P.z]);
  console.log('a at', base);
  const [X, Z] = [1300, 344];
  await W.get('a').evaluate(([x, z]) => { const D = window.__drive; D.setAuto(false); if (D.foot()) D.getIn(); D.setCar(1); D.teleport(x, z, 0); }, [X, Z]);
  await W.get('b').evaluate(([x, z]) => { const D = window.__drive; D.setAuto(false); if (D.foot()) D.getIn(); D.setCar(2); D.teleport(x + 8, z, 0); }, [X, Z]);
  await H.onFoot(W.get('c'), X + 4, Z + 10); await H.onFoot(W.get('d'), X - 4, Z + 10);
  await W.step(20);
  let maxErrPos = 0, names = true, cnt = true;
  for (let k = 0; k < 40; k++) {   // ~ 40 * 90 frames / 30 = 120 s virtual
    await Promise.all(['a', 'b'].map(t => W.get(t).evaluate(k => { const D = window.__drive; D.keys.KeyW = k % 4 !== 3; D.keys.KeyA = k % 6 === 1; D.keys.KeyD = k % 6 === 4; }, k)));
    await Promise.all(['c', 'd'].map(t => W.get(t).evaluate(k => { const D = window.__drive; D.keys.KeyW = true; D.keys.KeyA = k % 5 === 2; D.keys.KeyD = k % 5 === 0; }, k)));
    await W.step(90);
    if (k % 5 === 4 || k === 39) {
      const mine = {}; for (const p of W.P) mine[p.tag] = await H.me(p);
      for (const p of W.P) { const s = await H.seen(p); if (s.length !== 3) { cnt = false; console.log('count', p.tag, s.length); }
        for (const r of s) { const t = r.id; if (r.n !== 'P' + t.toUpperCase()) { names = false; console.log('name', p.tag, r); } const m = mine[t]; const e = Math.hypot(m.x - r.x, m.z - r.z); maxErrPos = Math.max(maxErrPos, e); if (e > 6) console.log('pos err', p.tag, 'sees', t, e.toFixed(1), r, m); } }
      console.log('k', k, JSON.stringify(mine));
    }
  }
  ok(cnt, 'every page sees exactly 3 others'); ok(names, 'names correct'); ok(maxErrPos < 6, 'positions within 6 m (max ' + maxErrPos.toFixed(2) + ')');
  const sz = await Promise.all(W.P.map(p => p.evaluate(() => ({ max: window.__presMax, now: JSON.stringify(window.__myPres).length, keys: Object.keys(window.__myPres).length }))));
  console.log('presence', JSON.stringify(sz)); ok(sz.every(s => s.max < 4096 && s.keys <= 64), 'presence under 4 KiB and 64 keys');
  // perf: put all 4 together in view of A
  await W.get('a').evaluate(([x, z]) => { const D = window.__drive; D.teleport(x, z, 0); }, [X, Z]);
  await W.get('b').evaluate(([x, z]) => { const D = window.__drive; D.teleport(x - 6, z - 25, 0); }, [X, Z]);
  await H.onFoot(W.get('c'), X + 5, Z - 20); await H.onFoot(W.get('d'), X - 2, Z - 18);
  for (const p of W.P) await p.evaluate(() => { const k = window.__drive.keys; for (const c in k) k[c] = false; });
  await W.step(30);
  const A = W.get('a');
  const solo = await A.evaluate(() => { const D = window.__drive; const vis = [...D.NET.rem.values()].map(r => r.mesh.visible); D.draw(); const a = D.ri(); for (const r of D.NET.rem.values()) { r.mesh.visible = false; r.tag.visible = false; } D.draw(); const b = D.ri(); return { vis, with3: a, without: b }; });
  console.log('drawcalls', JSON.stringify(solo)); ok(solo.with3.calls - solo.without.calls < 120, 'draw calls added by 3 remote players: ' + (solo.with3.calls - solo.without.calls));
  const fps = await A.evaluate(() => { const D = window.__drive, gl = D.rend().getContext(), px = new Uint8Array(4);
    const run = on => { for (const r of D.NET.rem.values()) { r.mesh.visible = on; r.tag.visible = on; } D.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); const t = performance.now(); for (let i = 0; i < 10; i++) { D.draw(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); } return 10000 / (performance.now() - t); };
    const w = run(true), wo = run(false), w2 = run(true); return { with3: +((w + w2) / 2).toFixed(2), without: +wo.toFixed(2) }; });
  console.log('headless swiftshader draw rate (frames/s, flushed with readPixels):', JSON.stringify(fps), '(not representative of a GPU; only the ratio means anything)');
  await A.evaluate(() => window.__drive.draw()); await A.screenshot({ path: __dirname + '/session_a.png' });
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 5));
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
