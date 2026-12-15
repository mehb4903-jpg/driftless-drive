const H = require('./uh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  const r = await p.evaluate(() => { const U = window.__ufo, D = window.__drive; const e = U.ufNext(window.__vt); return { e: { k: e.k, a: e.a, b: e.b, x: e.x, z: e.z, nm: e.nm, drops: e.drops.length }, spots: U.nmSpots(), kiosk: U.nwKiosk(), board: U.nwBoard(window.__vt), night: U.nmNightness(), prices: U.nmPrices(U.nmNight(window.__vt)) }; });
  console.log(JSON.stringify(r, null, 1)); console.log(p.errs.slice(0, 5)); await br.close(); })();
