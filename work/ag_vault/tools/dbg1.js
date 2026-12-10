const { World, place } = require('./harness');
(async () => { const w = await new World().start();
  await w.add('vic'); await w.add('rob');
  await w.ev('vic', () => { const D = window.__drive; D.HOME.own.add('hC1'); });
  await w.step(10);
  const s = await w.ev('vic', () => { const s = window.__drive.vkMySpot(); return { x: s.x, y: s.y, z: s.z }; });
  await place(w, 'rob', s.x, s.z + 1.2, 0); await w.step(10);
  console.log(JSON.stringify(await w.ev('rob', () => { const D = window.__drive; return { P: [D.P.x, D.P.y, D.P.z], foot: D.foot(), started: D.NET && true, rem: [...D.NET.rem.values()].map(r => ({ init: r.init, vt: r.vt, pres: !!r.pres, presvt: r.pres && r.pres.vt })), act: D.VK.act, errs: D.VK.errs, me: D.VK.id }; })));
  console.log(w.errors); await w.end(); })();
