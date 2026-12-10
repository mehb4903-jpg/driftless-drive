const H = require('./h');
(async () => {
  const br = await H.chromium.launch(); const p = await H.page(br); await H.start(p); await H.copycat(p);
  console.log(await p.evaluate(() => { const D = window.__drive; D.teleport(1300, 344, 0); return [D.P.x, D.P.y, D.P.z, D.car()]; }));
  await H.tick(p, 10);
  console.log(await p.evaluate(() => { const D = window.__drive; const r = D.morphTo('sjet'); return [r, D.car(), D.SJ.hover, D.P.grounded, D.P.y, D.P.gy, !!D.pm().userData.sj, !!D.pm().userData.prop]; }));
  await H.tick(p, 30);
  await H.shot(p, 'x-hover-ground.png');
  await p.keyboard.down('Space'); await H.tick(p, 60); await p.keyboard.up('Space');
  console.log(await p.evaluate(() => { const D = window.__drive; return [D.P.y - D.P.gy, D.P.air, D.P.grounded, D.SJ.hover, D.HP.v]; }));
  await H.shot(p, 'x-hover-air.png');
  console.log(p.errs.slice(0, 5)); await br.close();
})();
