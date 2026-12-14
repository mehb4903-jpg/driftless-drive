// owed V115 check: mall police raised by the alarm reach a player hiding in the casino just outside the security room (and other far spots)
const { World, place } = require('../tools/harness');
(async () => {
  const w = await new World().start(); const out = [];
  try {
    await w.add('a'); await w.step(5);
    const M = await w.ev('a', () => { const D = window.__drive; return { X: D.MALLI.x, Z: D.MALLI.z }; });
    const spots = [['casino, outside the security room', M.X + 38, M.Z - 124], ['casino NW corner', M.X - 48, M.Z - 137], ['unit 1 (far west, north)', M.X - 46, M.Z - 70], ['unit 24 (far east, south)', M.X + 46, M.Z + 70], ['security-room door gap', M.X + 41.5, M.Z - 126.5]];
    for (const [name, x, z] of spots) {
      await w.ev('a', () => { const D = window.__drive; for (const a of D.ACT.slice()) if (a.cop) { a.hp = 0; a.st = 2; } D.ACT.length = 0; D.clearWanted && D.clearWanted(true); });
      await w.ev('a', () => { const D = window.__drive; if (!D.foot()) D.toggleFoot(); D.mallGo(true); });
      await w.step(3);
      await place(w, 'a', x, z, 0);
      const at = await w.ev('a', () => { const D = window.__drive, p = D.P; return [Math.round(p.x - D.MALLI.x), Math.round(p.z - D.MALLI.z)]; });
      await w.ev('a', () => window.__drive.mallAlarm());
      let t = 0, best = 1e9, hit = -1, how = ''; const dt = 1 / 20;
      for (let i = 0; i < 20 * 90; i++) {
        if (i % 10 === 0) { const r = await w.ev('a', () => { const D = window.__drive; const hurt = D.PH.v < 100 || D.ARM.v < (window.__arm0 || 0); window.__arm0 = D.ARM.v; D.PH.v = 100; D.HP.v = D.HP.max; D.HP.dead = 0; const c = D.ACT.filter(a => a.cop && a.st !== 2); let m = 1e9; for (const a of c) m = Math.min(m, Math.hypot(a.x - D.P.x, a.z - D.P.z)); return { m, n: c.length, hurt }; });
          best = Math.min(best, r.m); if (r.m < 12 || r.hurt) { hit = t; how = r.hurt ? 'shot at you' : 'within 12 m'; break; } }
        await w.step(1, dt); t += dt;
      }
      const line = (hit >= 0 ? 'PASS ' : 'FAIL ') + name + ' at ' + JSON.stringify(at) + (hit >= 0 ? ' reached in ' + hit.toFixed(1) + ' s (' + how + ')' : ' closest ' + best.toFixed(1) + ' m in 90 s');
      console.log(line); out.push(line);
    }
    console.log('errors', w.errors.slice(0, 5));
  } catch (e) { console.error(e); }
  await w.end(); process.exit(out.every(l => l.startsWith('PASS')) ? 0 : 1);
})();
