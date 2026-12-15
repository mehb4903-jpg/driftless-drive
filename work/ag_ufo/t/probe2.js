const H = require('./uh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  const r = await p.evaluate(() => { const D = window.__drive; const segs = []; let cur = null; const det = []; for (const zz of [-2624, 2056]) for (let z = zz - 8; z <= zz + 88; z += 4) { const x = D.roadX(z), t = D.terrainH(x, z, 5); det.push([z, +D.bridgeAt(z).toFixed(2), +t.toFixed(1), +(D.roadY(z) - t).toFixed(1), +(D.terrainH(x + 9, z, 5) - t).toFixed(1), +(D.terrainH(x - 9, z, 5) - t).toFixed(1), +(D.terrainH(x+14,z,5)).toFixed(1), +(D.terrainH(x-14,z,5)).toFixed(1)]); } console.log(JSON.stringify(det));
    for (let z = -3200; z <= 3200; z += 8) { const b = D.bridgeAt(z), x = D.roadX(z), t = D.terrainH(x, z, 5), ry = D.roadY(z);
      if (b > 0.9) { if (!cur) { cur = { z0: z, tmin: t, tmax: t, gap: ry - t }; segs.push(cur); } cur.z1 = z; cur.tmin = Math.min(cur.tmin, t); cur.tmax = Math.max(cur.tmax, t); cur.gap = Math.max(cur.gap, ry - t); } else cur = null; }
    window.__det = det; return segs.map(s => ({ z0: s.z0, z1: s.z1, tmin: +s.tmin.toFixed(1), tmax: +s.tmax.toFixed(1), gap: +s.gap.toFixed(1) })); });
  console.log(JSON.stringify(r)); console.log(JSON.stringify(await p.evaluate(() => window.__det))); await br.close(); })();
