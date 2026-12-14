// mall cops getting stuck: after the alarm, follow each of the 4 officers for 60 s with you hidden in a unit; "stuck" = moved < 0.5 m in 5 s, > 14 m from you and unable to see you (riflemen hold at about 14 m by design)
const { World, place } = require('../tools/harness');
const SP = (process.env.SPOTS || '0,2,5,6,8,11,13,14,17,18,20,23,cas').split(',');
(async () => {
  const w = await new World().start(); const out = [];
  try {
    await w.add('a'); await w.step(5); await w.ev('a', () => { const D = window.__drive; if (!D.foot()) D.toggleFoot(); D.mallGo(true); }); await w.step(60);
    for (const sp of SP) {
      const pos = await w.ev('a', sp => { const D = window.__drive, X = D.MALLI.x, Z = D.MALLI.z; if (sp === 'cas') return [X + 38, Z - 124]; const U = D.MALLP.units[+sp]; return [U.hx + U.sd * 14, U.zm + 4]; }, sp);
      await w.ev('a', () => { const D = window.__drive; for (const a of D.ACT.slice()) if (a.cop) { a.hp = 0; a.st = 2; } D.ACT.length = 0; D.clearWanted(true); if (!D.foot()) D.toggleFoot(); if (D.P.x > -12000) D.mallGo(true); });
      await w.step(40); await place(w, 'a', pos[0], pos[1], 0); await w.step(10); const me = await w.ev('a', () => [Math.round(window.__drive.P.x + 24000), Math.round(window.__drive.P.z)]); await w.ev('a', () => window.__drive.mallAlarm());
      const hist = new Map(), stuck = new Map(), best = new Map(); let first = -1; const dt = 1 / 20;
      for (let i = 0; i < 20 * 60; i++) {
        if (i % 10 === 0) { const L = await w.ev('a', () => { const D = window.__drive; D.PH.v = 100; D.HP.dead = 0; return D.ACT.filter(a => a.cop && a.st !== 2).map(a => [a.src, a.x, a.z, Math.hypot(a.x - D.P.x, a.z - D.P.z), D.mallClear(a.x, a.z, D.P.x, D.P.z, D.mallNav().walls)]); });
          const t = i * dt; for (const [id, x, z, d, sees] of L) { best.set(id, Math.min(best.get(id) || 1e9, d)); if (d < 14 && first < 0) first = t; const h = hist.get(id) || []; h.push([t, x, z, d]); hist.set(id, h);
            const old = h.find(q => q[0] >= t - 5.01); if (t > 8 && old && t - old[0] > 4.9 && Math.hypot(x - old[1], z - old[2]) < 0.5 && d > 14 && !sees) stuck.set(id, [Math.round(x - (-24000)), Math.round(z), Math.round(d)]); } }
        await w.step(1, dt);
      }
      const line = (stuck.size ? 'STUCK ' : 'OK    ') + 'unit ' + sp + ' you at ' + JSON.stringify(me) + ' first cop in 14 m: ' + (first < 0 ? 'never' : first.toFixed(1) + ' s') + ' · closest per cop ' + [...best.values()].map(v => v.toFixed(0)).join('/') + (stuck.size ? ' · stuck at ' + JSON.stringify([...stuck.values()]) : '');
      console.log(line); out.push(line);
    }
    console.log('errors', w.errors.slice(0, 3));
  } catch (e) { console.error(e); }
  await w.end(); process.exit(0);
})();
