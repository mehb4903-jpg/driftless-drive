// jetpad.js: mocked controller. Jet: D-pad up = missile (no auto-drive, no throttle), D-pad down = flares, X = cannon w/o boost, LB+RB = hover toggle.
// Light Aircraft after the jet: D-pad moves throttle, PL restored. Car: D-pad up toggles auto-drive.
const H = require('./h.js'), ok = H.ok, { chromium } = require('playwright');
const PAD = () => { const mk = () => ({ id: 'test pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), timestamp: 0 });
  window.__padMk = () => (window.__pad = mk()); window.__padSet = (i, v) => { const b = window.__pad.buttons[i]; b.pressed = !!v; b.value = v ? 1 : 0; };
  Object.defineProperty(navigator, 'getGamepads', { value: () => (window.__pad ? [window.__pad] : []), configurable: true }); };
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(PAD); await p.goto('file://' + H.FILE); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 });
  await H.start(p, 1796953657000); await H.copycat(p);
  const ev = f => p.evaluate(f); const press = async (bs, n) => { await p.evaluate(bs => bs.forEach(b => window.__padSet(b, 1)), bs); await H.tick(p, n || 3); await p.evaluate(bs => bs.forEach(b => window.__padSet(b, 0)), bs); await H.tick(p, 3); };
  await ev(() => window.__padMk()); await H.tick(p, 5);
  const auto0 = () => ev(() => document.getElementById('bAuto').getAttribute('aria-pressed'));
  // car first: D-pad up toggles auto-drive
  let a = await auto0(); await press([12]); let b = await auto0(); ok(a !== b, `car: D-pad up toggles auto-drive (${a} -> ${b})`); if (b === 'true') await press([12]);
  // jet
  await ev(() => { window.__drive.MORPH.cool = 0; window.__drive.morphTo('sjet'); }); await H.tick(p, 10);
  // get airborne in jet mode
  await ev(() => { const D = window.__drive, P = D.P; if (D.SJ.hover) D.sjToggle(); P.y = 400; P.grounded = false; P.air = true; P.vx = 0; P.vz = -70; P.vy = 0; }); await H.tick(p, 3);
  let r0 = await ev(() => { const D = window.__drive; return { fired: D.SJ.fired, ammo: D.SJ.ammo, thr: D.P.throttle, fl: D.SJ.flCool, hover: D.SJ.hover, sjet: !!D.CAR().sjet }; }).catch(async () => ev(() => { const D = window.__drive; return { fired: D.SJ.fired, ammo: D.SJ.ammo, thr: D.P.throttle, fl: D.SJ.flCool, hover: D.SJ.hover }; }));
  a = await auto0(); await press([12]); let r1 = await ev(() => { const D = window.__drive; return { fired: D.SJ.fired, ammo: D.SJ.ammo, thr: D.P.throttle }; }); b = await auto0();
  ok(r1.fired > r0.fired || r1.ammo < r0.ammo, `jet: D-pad up fires a missile ${JSON.stringify([r0, r1])}`);
  ok(a === b, `jet: D-pad up does not toggle auto-drive (${a} -> ${b})`);
  ok(Math.abs(r1.thr - r0.thr) < 0.05, `jet: D-pad up leaves throttle (${r0.thr} -> ${r1.thr})`);
  await press([13]); let r2 = await ev(() => ({ fl: window.__drive.SJ.flCool, n: window.__drive.SJ.flares.length, rf: window.__drive.SJ.flareT }));
  ok(r2.fl > 0 || r2.n > 0 || r2.rf > 0, `jet: D-pad down drops flares ${JSON.stringify(r2)}`);
  let g0 = await ev(() => ({ r: window.__drive.SJ.rounds, fuel: window.__drive.SJ.fuel, ab: window.__drive.SJ.ab })); await press([2], 15);
  let g1 = await ev(() => ({ r: window.__drive.SJ.rounds, fuel: window.__drive.SJ.fuel, ab: window.__drive.SJ.ab, boost: window.__drive.inp.boost }));
  ok(g1.r > g0.r, `jet: X fires the cannon (${g0.r} -> ${g1.r})`); ok(!g1.ab && !g1.boost, `jet: X does not boost ${JSON.stringify(g1)}`);
  let h0 = await ev(() => window.__drive.SJ.hover); await press([4, 5]); let h1 = await ev(() => window.__drive.SJ.hover); ok(h0 !== h1, `jet: LB+RB toggles hover (${h0} -> ${h1})`);
  // R3 opens the morph menu
  await press([11]); let mm = await ev(() => window.__drive.MM.on); ok(!!mm, 'R3 opens the morph menu'); if (mm) await press([1]);
  // light aircraft after the jet
  await ev(() => { const D = window.__drive; D.MORPH.cool = 0; D.morphTo('plane'); }); await H.tick(p, 10);
  let pl = await ev(() => { const D = window.__drive; return { vmax: D.PL.vmax, vne: D.PL.vne, thrust: D.PL.thrust, plane: !!(D.car && D.car() === 'plane') }; });
  ok(Math.abs(pl.vmax - 145 / 3.6) < 0.01 && Math.abs(pl.thrust - 9.3) < 0.01, `PL restored after jet ${JSON.stringify(pl)}`);
  await ev(() => { const P = window.__drive.P; P.throttle = 0; }); let t0 = await ev(() => window.__drive.P.throttle); await press([12], 20); let t1 = await ev(() => window.__drive.P.throttle);
  ok(t1 > t0, `plane: D-pad up still moves the throttle (${t0} -> ${t1})`);
  ok(errs.length === 0, 'no page errors ' + JSON.stringify(errs.slice(0, 3)));
  await br.close(); H.done();
})();
