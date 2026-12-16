const H = require('./mh');
(async () => {
  const br = await H.chromium.launch();
  const p = await H.open(br, 'pr', { file: process.env.A });
  const r = await p.evaluate(() => { const D = window.__drive, out = { hist: {}, min: 1e9, minAt: null, cand: [] }; const tH = D.terrainH || null;
    const g = (x, z) => D.groundAt(x, z, 0);
    for (let x = -5000; x <= 5000; x += 50) for (let z = -5000; z <= 5000; z += 50) { const h = g(x, z); const b = Math.floor(h / 10) * 10; out.hist[b] = (out.hist[b] || 0) + 1; if (h < out.min) { out.min = h; out.minAt = [x, z]; } if (h < -68 && h > -82) out.cand.push([x, z, Math.round(h)]); }
    out.n = out.cand.length; out.cand = out.cand.filter((q, i) => i % Math.max(1, Math.floor(out.cand.length / 40)) === 0);
    out.wrecks = window.__drive.POI.filter(p => /harbour/.test(p.id)).map(p => [p.id, p.x, p.z]); return out; });
  console.log(JSON.stringify(r));
  await br.close();
})();
