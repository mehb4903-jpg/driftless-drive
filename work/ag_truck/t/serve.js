// serving on the virtual clock: stock is bought (the money sink), F opens the window, customers walk up and queue, orders come off the stock and into the till
// (not your cash), F again opens the panel, Close window cashes out once. Earnings per minute at base and mid upgrades; the grill serves faster, the fridge holds more,
// the speaker brings more people. Driving off, walking away and starting a job close the window.
const H = require('./th.js'), ok = H.ok;
const sim = (p, secs) => p.evaluate(s => window.__truck.ftSim(s), secs);
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.wipe(p); await H.own(p, 500000); await H.drive(p, ...H.SPOT);
  // nothing in stock: F refuses and opens the panel
  await H.key(p, 'KeyF'); await H.tick(p, 2); let s = await H.st(p); ok(!s.on && s.pan, 'no stock: the window stays shut and the panel opens', s); await H.key(p, 'Escape'); await H.tick(p, 2);
  // restock: money leaves, stock comes in up to the fridge
  let c0 = await H.cash(p); const k = await p.evaluate(() => window.__truck.ftRestock(0)); let tm = await p.evaluate(() => window.__truck.tmLoad(true));
  ok(k === 30 && tm.st[0] === 30 && (await H.cash(p)) === c0 - 30 * 9, 'tacos restocked: 30 x $9 = $270 (fridge 30)', [k, tm.st, c0 - (await H.cash(p))]);
  ok(await p.evaluate(() => window.__truck.ftRestock(0)) === 0, 'a full fridge buys nothing');
  await p.evaluate(() => window.__truck.ftRestock(1)); c0 = await H.cash(p);
  // open the window with F; serve on the game's own frames for 40 s
  await H.key(p, 'KeyF'); await H.tick(p, 2); s = await H.st(p); ok(s.on && s.act === 'pan', 'F opens the serving window', s);
  ok(await p.evaluate(() => { const u = window.__drive.pm().userData; return u.ftSrv && u.ftSrv.visible; }), 'the hatch, counter and awning show');
  await H.tick(p, 400, 1 / 10); s = await H.st(p); tm = await p.evaluate(() => window.__truck.tmLoad(true));
  ok(s.sold >= 2 && s.till > 0 && s.till === s.earn && (await H.cash(p)) === c0, '40 s of frames: ' + s.sold + ' orders, $' + s.till + ' in the till, cash untouched', s);
  ok(tm.st[0] + tm.st[1] < 60 && tm.st[0] + tm.st[1] >= 60 - 2 * s.sold, 'orders came off the stock', tm.st);
  const cu = await p.evaluate(() => { const M = window.__truck.FT.cust; return M && M.visible && M.count; }); ok(cu >= 2, 'customers drawn at the hatch (' + cu + ' boxes)');
  await H.shot(p, 'serve-truck.png');
  ok(/Serving/.test(await p.evaluate(() => document.getElementById('ftP').textContent)), 'the prompt shows the line and the till');
  // F again: the panel; Close window: cash out once
  await H.key(p, 'KeyF'); await H.tick(p, 2); s = await H.st(p); ok(s.pan && s.on, 'F while serving opens the panel', s);
  const till = s.till; await p.evaluate(() => [...document.querySelectorAll('#ftRow button')].find(b => /Close window/.test(b.textContent)).click()); await H.tick(p, 2);
  s = await H.st(p); ok(!s.on && s.till === 0 && (await H.cash(p)) === c0 + till, 'Close window: the till ($' + till + ') paid into your cash once', [s, (await H.cash(p)) - c0]);
  ok(await p.evaluate(() => window.__truck.ftCashOut()) === 0, 'a second cash-out pays nothing');
  await H.key(p, 'Escape'); await H.tick(p, 2);
  // earnings per minute on the sim (the same step the frames use), downtown, sunny, fully stocked
  const rate = async (up, menu) => p.evaluate(([up, menu]) => { const X = window.__truck, o = X.ftLoad(); o.up = up.slice(); o.menu = menu.slice(); X.ftSave(true); const m = X.tmLoad(true); m.st = [1000, 1000, 1000, 1000]; X.tmSave(m);
    X.ftServe(true); X.ftSim(60); const a = X.FT.srv.earn; X.ftSim(120); const b = X.FT.srv.earn, r = { warm: a, perMin: (b - a) / 2, lam: X.FT.ctx.lam, svc: X.ftSvc(), sold: X.FT.srv.sold, lost: X.FT.srv.lost }; X.ftServe(false); return r; }, [up, menu]);
  const base = await rate([0, 0, 0], [1, 1, 0, 0]), mid = await rate([2, 2, 2], [1, 1, 1, 1]), max = await rate([3, 3, 3], [1, 1, 1, 1]);
  ok(base.perMin >= 120 && base.perMin <= 800, 'no upgrades, downtown: $' + Math.round(base.perMin) + '/min', base);
  ok(mid.perMin >= 250 && mid.perMin <= 3000, 'mid upgrades, downtown: $' + Math.round(mid.perMin) + '/min (a few hundred)', mid);
  ok(max.perMin > mid.perMin && max.perMin <= 5000, 'maxed: $' + Math.round(max.perMin) + '/min', max);
  ok(mid.svc < base.svc && Math.abs(base.svc - 7) < 1e-6, 'the grill serves faster: ' + base.svc.toFixed(2) + ' s -> ' + mid.svc.toFixed(2) + ' s');
  ok(mid.lam > base.lam, 'the speaker brings more people: ' + base.lam.toFixed(1) + ' -> ' + mid.lam.toFixed(1) + ' a minute');
  ok(await p.evaluate(() => { const X = window.__truck, o = X.ftLoad(); o.up[1] = 0; const a = X.ftCap(); o.up[1] = 3; const b = X.ftCap(); o.up[1] = 2; return a === 30 && b === 105; }), 'the fridge holds more: 30 -> 105 a line');
  const crowd = await p.evaluate(() => { const X = window.__truck, o = X.ftLoad(); o.up = [2, 2, 2]; o.menu = [1, 1, 1, 1]; const m = X.tmLoad(true); m.st = [1000, 1000, 1000, 1000]; X.tmSave(m);
    const R = window.__race; R.RC.T[0].s.ph = 0; const W = R.rcBuild(R.RCR[0]).W[0]; X.ftServe(true); X.FT.srv.ax = W[0] + 20; X.FT.srv.az = W[1]; X.FT.ctx.t = 0; X.ftSim(60); const a = X.FT.srv.earn; X.ftSim(120);
    const r = { perMin: (X.FT.srv.earn - a) / 2, m: X.FT.ctx.m, why: X.FT.ctx.why }; X.ftServe(false); R.RC.T[0].s.ph = -1; return r; });
  ok(crowd.perMin >= 900 && crowd.perMin <= 4000, 'mid upgrades at a race crowd: $' + Math.round(crowd.perMin) + '/min (into the thousands)', crowd);
  // the worst case: every crowd at once, heat wave, maxed
  const worst = await p.evaluate(() => { const X = window.__truck, o = X.ftLoad(); o.up = [3, 3, 3]; o.menu = [1, 1, 1, 1]; const m = X.tmLoad(true); m.st = [1000, 1000, 1000, 1000]; X.tmSave(m); window.__wx.wxForce('heat');
    const now = window.__drive.NET.now(); for (let i = 0; i < 4; i++) X.FT.wrecks.set('w' + i, { x: -600, z: -240, t: now }); const R = window.__race; R.RC.T[0].s.ph = 0; const W = R.rcBuild(R.RCR[0]).W[0];
    const D = window.__drive; D.teleport(W[0] + 20, W[1], 0); D.P.vx = D.P.vz = 0; X.ftServe(true); X.FT.srv.ax = W[0] + 20; X.FT.srv.az = W[1]; X.FT.ctx.t = 0; X.ftSim(60); const a = X.FT.srv.earn; X.ftSim(120);
    const r = { perMin: (X.FT.srv.earn - a) / 2, m: X.FT.ctx.m, why: X.FT.ctx.why }; X.ftServe(false); R.RC.T[0].s.ph = -1; X.FT.wrecks.clear(); window.__wx.wxForce('sun'); return r; });
  ok(worst.perMin <= 6000 && worst.m >= 3, 'every multiplier stacked: $' + Math.round(worst.perMin) + '/min (crowd x' + worst.m.toFixed(1) + ')', worst);
  // closing on its own: drive off, walk away, a job
  await H.at(p, ...H.SPOT); await p.evaluate(() => { const X = window.__truck, m = X.tmLoad(true); m.st = [200, 200, 200, 200]; X.tmSave(m); }); c0 = await H.cash(p);
  await p.evaluate(() => window.__truck.ftServe(true)); await p.evaluate(() => window.__truck.ftSale(0, 1, 1)); await H.tick(p, 2);
  await p.evaluate(() => { const D = window.__drive; D.teleport(D.P.x + 40, D.P.z, 0); }); await H.tick(p, 3); s = await H.st(p);
  ok(!s.on && s.till === 0 && (await H.cash(p)) === c0 + 38, 'driving off closes the window and cashes out', [s, (await H.cash(p)) - c0]);
  await H.tick(p, 4); await p.evaluate(() => { window.__truck.ftServe(true); window.__drive.getOut(true); }); await H.tick(p, 4); s = await H.st(p); ok(s.on && s.act === 'pan', 'stepping out keeps the window open (you serve from beside it)', s);
  await p.evaluate(() => { const D = window.__drive; D.teleport(D.P.x + 60, D.P.z, 0); }); await H.tick(p, 3); s = await H.st(p); ok(!s.on, 'walking 60 m away closes it', s);
  await p.evaluate(() => { const D = window.__drive; D.teleport(D.P.x - 60, D.P.z, 0); }); await H.tick(p, 4); s = await H.st(p); ok(s.act === 'serve', 'back beside the parked truck: the prompt is back', s);
  await H.key(p, 'KeyF'); await H.tick(p, 2); ok((await H.st(p)).on, 'F on foot opens the window');
  await p.evaluate(() => { const D = window.__drive, J = window.__jobs; J.jbStart('taxi', 'std', { x: D.P.x, z: D.P.z }, { x: D.P.x + 400, z: D.P.z }); }); await H.tick(p, 3);
  ok(!(await H.st(p)).on, 'starting a job closes the window'); await p.evaluate(() => { const J = window.__jobs; J.jbLoad().run = null; J.jbSave(); });
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
