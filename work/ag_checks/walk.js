// walk (no teleport inside the casino) from the casino floor around the cage to the Mind Remote pickup
const H = require('../ag_jet/h.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br); await H.start(p);
  await p.evaluate(() => { const D = window.__drive; if (!D.foot()) D.getOut(true); }); await H.tick(p, 5);
  await p.evaluate(() => { const D = window.__drive, M = D.MALLI; D.teleport(M.x - 2, M.z - 118, 0); }); await H.tick(p, 10);
  const res = await p.evaluate(async () => { const D = window.__drive, M = D.MALLI, P = D.P, out = [];
    const g0 = (D.GUN && D.GUN.own) ? D.GUN.own[18] : null; let best = 1e9;
    // greedy walker: aim at target; if stuck, try side-steps
    const goal = [M.x - 7.6, M.z - 139.4]; let stuck = 0, last = [P.x, P.z];
    const wps = [[M.x - 20, M.z - 122], [M.x - 22, M.z - 136], [M.x - 7.6, M.z - 139.4]];
    for (const w of wps) for (let i = 0; i < 900; i++) { const dx = w[0] - P.x, dz = w[1] - P.z; if (Math.hypot(dx, dz) < 0.8) break;
      D.AIM.yaw = Math.atan2(-dx, -dz) + (stuck > 20 ? (stuck % 80 < 40 ? 1.2 : -1.2) : 0); D.keys.KeyW = true; D.tick(1 / 30);
      const mv = Math.hypot(P.x - last[0], P.z - last[1]); stuck = mv < 0.01 ? stuck + 1 : Math.max(0, stuck - 2); last = [P.x, P.z];
      best = Math.min(best, Math.hypot(goal[0] - P.x, goal[1] - P.z)); }
    D.keys.KeyW = false; for (let i = 0; i < 10; i++) D.tick(1 / 30);
    return { best: +best.toFixed(2), at: [+(P.x - M.x).toFixed(1), +(P.z - M.z).toFixed(1)], log: (window.__mc.MC.log || []).slice(-3), hasRemote: window.__drive.XC ? !!(window.__drive.XC[18] && window.__drive.XC[18].own !== false) : null, gun: D.GUN.i, toast: document.getElementById('toast').textContent };
  });
  console.log(JSON.stringify(res)); ok(res.best < 1.2, 'walked to within ' + res.best + ' m of the pickup'); ok(res.gun === 18 || /remote/i.test(res.toast), 'picked up / equipped the remote: gun ' + res.gun + ' toast ' + res.toast);
  ok(p.errs.length === 0, 'no page errors'); await br.close(); H.done(); })();
