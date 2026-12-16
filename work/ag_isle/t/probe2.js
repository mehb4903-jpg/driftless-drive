const H = require('../../ag_mall2/t/mh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.tick(p, 5);
  const r = await p.evaluate(() => { const D = window.__drive, Q = window.__mall2.probe, th = (x, z) => Q.terrainH(x, z, 5); const out = [];
    const ex = []; for (const id of ['harbourN', 'harbourS', 'pier', 'airfield']) { const q = D.POI.find(o => o.id === id); if (q) ex.push([id, Math.round(q.x), Math.round(q.z)]); }
    let wr = []; try { wr = window.__drive.OC ? [] : []; } catch (e) {}
    for (let x = -3680; x <= 3680; x += 40) for (let z = -3680; z <= 3680; z += 40) { if (Math.max(Math.abs(x), Math.abs(z)) < 3400) continue;
      let mx = -1e9; for (let a = 0; a < 6.28; a += 0.3) for (const rr of [0, 50, 100, 150]) { mx = Math.max(mx, th(x + Math.cos(a) * rr, z + Math.sin(a) * rr)); }
      if (mx > -4) continue; let land = 1e9; for (let a = 0; a < 6.28; a += 0.15) for (let rr = 150; rr < 700; rr += 20) { if (th(x + Math.cos(a) * rr, z + Math.sin(a) * rr) > 0) { land = Math.min(land, rr); break; } }
      if (land < 230) continue; out.push([x, z, Math.round(mx), land, Math.max(Math.abs(x), Math.abs(z))]); }
    return { ex, out, hxn: D.roadX ? D.roadX(-3200) : 0, hxs: D.roadX ? D.roadX(3200) : 0 }; });
  console.log(JSON.stringify(r.ex), r.hxn, r.hxs); const f = r.out.sort((a, b) => a[4] - b[4]); console.log(f.length); for (const q of f.slice(0, 120)) console.log(q.join(' ')); await br.close(); })();
