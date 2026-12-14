const H = require('../ag_jet/h.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br); await H.start(p, 1796953657000); await H.copycat(p);
  await p.evaluate(() => { const D = window.__drive; D.MORPH.cool = 0; D.morphTo('sjet'); }); await H.tick(p, 10);
  await p.evaluate(() => { const D = window.__drive, P = D.P; if (D.SJ.hover) D.sjToggle(); P.y = 400; P.grounded = false; P.air = true; P.vz = -70; }); await H.tick(p, 3);
  let r = await p.evaluate(() => { const D = window.__drive; D.SJ.mCool = 0; D.SJ.ammo = 2; Object.defineProperty(window.__mc.MC, 'vic', { get: () => window.__pin || null, set: v => {}, configurable: true }); window.__pin = { from: 'zz', t: window.__drive.NET.now() }; const m = D.sjMissile(); D.keys.KeyX = true; return { m }; });
  let vv = []; for (let i = 0; i < 6; i++) { await H.tick(p, 1); vv.push(await p.evaluate(() => [!!window.__mc.MC.vic, window.__drive.SJ.rounds])); } console.log('vic,rounds per tick', JSON.stringify(vv)); let g = await p.evaluate(() => { const D = window.__drive; D.keys.KeyX = false; const o = { rounds: D.SJ.rounds, ammo: D.SJ.ammo }; window.__pin = null; return o; });
  ok(r.m === false && g.ammo === 2 && g.rounds === 0, 'victim cannot fire missile or cannon ' + JSON.stringify([r, g]));
  r = await p.evaluate(() => { const D = window.__drive; D.SJ.mCool = 0; return D.sjMissile(); }); ok(r === true, 'free player still fires a missile');
  ok(p.errs.length === 0, 'no page errors ' + JSON.stringify(p.errs.slice(0, 2))); await br.close(); H.done(); })();
