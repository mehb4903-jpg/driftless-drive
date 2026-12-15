// ground: every route sample (each 4 m, on the centre line and 4 m to each side), every checkpoint and every grid slot is on open, drivable ground:
// 1 m above the ground is not inside a building, box or solid (worldHit), the ground is above the sea, and the climb between samples is gentle.
// Sanity: the same test does find the buildings 40 m off the Dash (inside the city blocks).
const H = require('./rh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br, { room: 'gr' }); await H.start(p); await H.prep(p, 100000);
  const rs = await p.evaluate(() => { const X = window.__race, D = window.__drive; X.rcRoutes(); const out = [];
    for (const R of X.RCR) { const bad = [], seen = new Set(); let maxG = 0, minY = 1e9, n = 0, py = null;
      let hy = null; const test = (x, z, why, hint) => { const y = D.groundAt(x, z, hint); n++; minY = Math.min(minY, y); if (!(y > -0.5)) bad.push([why, Math.round(x), Math.round(z), 'sea ' + y.toFixed(1)]); else if (D.worldHit(x, y + 1, z)) bad.push([why, Math.round(x), Math.round(z), 'solid']); return y; };
      const c0 = X.rcAt(R, 0, 0); hy = D.groundAt(c0[0], c0[1], 400) + 3;   /* the road height (not a roof): each sample is hinted from the one before */
      for (let s = 0; s < R.L; s += 4) { const c = X.rcAt(R, s, 0); const y = test(c[0], c[1], 's' + Math.round(s), hy); hy = y + 3; if (py !== null) maxG = Math.max(maxG, Math.abs(y - py) / 4); py = y;
        for (const lat of [-4, 4]) { const q = X.rcAt(R, s, lat); test(q[0], q[1], 's' + Math.round(s) + (lat < 0 ? 'L' : 'R'), hy); } }
      R.cps.forEach((c, i) => test(c.x, c.z, 'cp' + i, D.groundAt(c.x, c.z, 400) + 3));   /* (checkpoints and slots: also tested by the samples around them) */
      for (let k = 0; k < 4; k++) { const q = X.rcAt(R, -9 - 7 * Math.floor(k / 2), k % 2 ? 3 : -3); test(q[0], q[1], 'slot' + k, c0[0] === undefined ? 400 : D.groundAt(c0[0], c0[1], 400) + 3); }
      out.push({ id: R.id, L: Math.round(R.L), cps: R.cps.length, n, bad: bad.slice(0, 8), nb: bad.length, maxG: +maxG.toFixed(3), minY: +minY.toFixed(1) }); }
    return out; });
  const sane = await p.evaluate(() => { const X = window.__race, D = window.__drive, R = X.RCR[0]; let h = 0, n = 0; for (let s = 20; s < R.L; s += 20) for (const lat of [-40, 40]) { const q = X.rcAt(R, s, lat), y = D.groundAt(q[0], q[1], 12); n++; if (D.worldHit(q[0], y + 1, q[1])) h++; } return [h, n]; });
  ok(sane[0] > sane[1] * 0.2, 'sanity: 40 m off the Dash the check finds buildings (' + sane[0] + ' of ' + sane[1] + ')');
  for (const r of rs) { console.log(JSON.stringify(r)); ok(r.nb === 0, r.id + ': ' + r.n + ' samples, checkpoints and grid slots on open ground (none in a building, box, solid or the sea)', r.bad);
    ok(r.maxG < 0.5, r.id + ': the steepest step is gentle (' + r.maxG + ')'); }
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
