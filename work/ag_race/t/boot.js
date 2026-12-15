// boot: the page loads, starts, the race block exists, no errors
const H = require('../../ag_jet/h.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br, { room: 'bt' }); await H.start(p); await H.tick(p, 30);
  const r = await p.evaluate(() => { const X = window.__race; X.rcRoutes(); return { has: !!X, routes: X.RCR.map(R => [R.id, Math.round(R.L), R.cps.length, Math.round(R.lc), R.X.length]), hud: !document.getElementById('rcHud').hidden }; });
  console.log(JSON.stringify(r)); ok(r.has, 'race block loaded');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
