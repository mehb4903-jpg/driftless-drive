// buying and customizing: the Truck panel's Buy button, the Velocity Motors row, the Garage card, paint / prop / menu / upgrades (each paid once),
// all STATE in dd-truck and back after a reload (and back in the truck if you were driving it). Newer wins: another tab's newer record is adopted, an older one is not.
const H = require('./th.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.wipe(p); await H.setCash(p, 100000);
  // not owned: no prompt, no card, the panel offers it
  ok(await p.evaluate(() => document.getElementById('car-ftruck').hidden && !window.__truck.ftLoad().own), 'not owned: no Garage card');
  await H.key(p, 'Escape'); await p.evaluate(() => document.getElementById('bTruck').click()); await H.tick(p, 2);
  let s = await H.st(p); const btn = await p.evaluate(() => [...document.querySelectorAll('#ftB button')].map(b => b.textContent));
  ok(s.pan && btn.some(t => /Buy it/.test(t)), 'menu Truck opens the panel with a Buy button', btn);
  // the Velocity Motors row
  const row = await p.evaluate(() => { const D = window.__drive, r = D.msStock(D.SHOPDEF[5], 'Secret rides'); return r.map(q => q.name + '|' + q.right); });
  ok(row.includes('Food Truck|$45,000'), 'Velocity Motors (Secret rides) lists the Food Truck at $45,000', row);
  await p.evaluate(() => [...document.querySelectorAll('#ftB button')].find(b => /Buy it/.test(b.textContent)).click()); await H.tick(p, 2);
  s = await H.st(p); ok(s.own === 1 && (await H.cash(p)) === 55000, 'Buy: owned, $45,000 paid', [s.own, await H.cash(p)]);
  ok(await p.evaluate(() => !document.getElementById('car-ftruck').hidden), 'owned: the Garage card shows');
  ok(await p.evaluate(() => { const D = window.__drive, r = D.msStock(D.SHOPDEF[5], 'Secret rides').find(q => q.name === 'Food Truck'); const c = D.MONEY.v; r.buy(); return r.right === 'Owned' && D.MONEY.v === c; }), 'the showroom row says Owned and charges nothing again');
  await p.evaluate(() => window.__truck.ftPanel(false)); await H.tick(p, 1);
  // drive it
  await H.drive(p, ...H.SPOT); s = await H.st(p); ok(s.car === 'ftruck', 'Drive it puts you in the truck', s);
  const m0 = await p.evaluate(() => { const u = window.__drive.pm().userData; return { deco: !!u.ftDeco && u.ftDeco.visible, srv: !!(u.ftSrv && u.ftSrv.visible), col: u.ftCol }; });
  ok(m0.deco && !m0.srv && m0.col === '#e2483a', 'the truck wears its decoration (no hatch open yet)', m0);
  // customize: paint, prop, menu, upgrades
  let c0 = await H.cash(p); ok(await p.evaluate(() => window.__truck.ftPaint('#2f6fd1')) && (await H.cash(p)) === c0 - 400, 'paint: $400');
  c0 = await H.cash(p); ok(await p.evaluate(() => window.__truck.ftProp(1)) && (await H.cash(p)) === c0 - 2000, 'giant burger: $2,000');
  c0 = await H.cash(p); await p.evaluate(() => { window.__truck.ftProp(0); window.__truck.ftProp(1); }); ok((await H.cash(p)) === c0, 'switching back to a prop you own is free');
  await p.evaluate(() => { const X = window.__truck; X.ftMenu(3, true); X.ftMenu(0, false); });
  ok(await p.evaluate(() => { const X = window.__truck; X.ftMenu(1, false); X.ftMenu(2, false); const r = X.ftMenu(3, false); return r === false && X.ftLoad().menu[3] === 1; }), 'the menu cannot be emptied');
  await p.evaluate(() => { const X = window.__truck; X.ftMenu(1, true); });
  c0 = await H.cash(p); await p.evaluate(() => { const X = window.__truck; X.ftUpgrade(0); X.ftUpgrade(0); X.ftUpgrade(1); X.ftUpgrade(2); });
  ok((await H.cash(p)) === c0 - 6000 - 15000 - 4000 - 5000, 'upgrades: grill 2, fridge 1, speaker 1 cost $30,000', c0 - (await H.cash(p)));
  await H.tick(p, 3);
  const m1 = await p.evaluate(() => { const u = window.__drive.pm().userData; return { col: u.ftCol, dk: u.ftDk }; }); ok(m1.col === '#2f6fd1' && m1.dk === '#2f6fd11', 'repainted body and the burger on the roof', m1);
  const rec = await p.evaluate(() => JSON.parse(localStorage.getItem('dd-truck')));
  ok(rec.own === 1 && rec.col === '#2f6fd1' && rec.prop === 1 && rec.pr === 3 && JSON.stringify(rec.menu) === '[0,1,0,1]' && JSON.stringify(rec.up) === '[2,1,1]' && rec.drv === 1 && rec.t > 0, 'dd-truck holds the STATE', rec);
  ok(await p.evaluate(() => localStorage.getItem('dd-ftill') === null || !JSON.parse(localStorage.getItem('dd-ftill')).own), 'no customization in the money key');
  await H.shot(p, 'buy-truck.png');
  // reload: all of it is back, and you are in the truck
  await H.reload(p); s = await H.st(p); const r2 = await p.evaluate(() => { const X = window.__truck, o = X.ftLoad(), u = window.__drive.pm().userData; return { o, col: u.ftCol, dk: u.ftDk, card: !document.getElementById('car-ftruck').hidden }; });
  ok(s.car === 'ftruck' && r2.o.own === 1 && r2.o.col === '#2f6fd1' && r2.o.prop === 1 && JSON.stringify(r2.o.up) === '[2,1,1]' && r2.col === '#2f6fd1' && r2.dk === '#2f6fd11' && r2.card, 'reload: owned, painted, burger, upgrades, back in the truck', [s, r2]);
  // a reload after driving something else starts in that car (the truck waits in the Garage)
  await p.evaluate(() => window.__drive.setCar(1)); await H.reload(p); s = await H.st(p); ok(s.car === 'coupe' && s.own === 1, 'drove another car: the reload starts in it', s);
  await p.evaluate(() => document.getElementById('car-ftruck').click()); await H.tick(p, 2); ok((await H.st(p)).car === 'ftruck', 'the Garage card picks the truck');
  // newer wins across tabs (same browser context, shared localStorage)
  const q = await p.context().newPage(); q.errs = []; q.on('pageerror', e => q.errs.push(String(e))); await q.goto('file://' + H.FILE); await H.boot(q);
  const t1 = await p.evaluate(() => window.__truck.ftLoad().t);
  await q.evaluate(() => { const X = window.__truck; window.__drive.addCash(1000); X.ftPaint('#ff6fd0'); }); await H.tick(p, 2);
  ok(await p.evaluate(() => window.__truck.ftLoad().col) === '#ff6fd0', 'tab 2 repaints: tab 1 adopts the newer record');
  await q.evaluate(t1 => { const o = JSON.parse(localStorage.getItem('dd-truck')); o.col = '#16171a'; o.t = t1 - 5000; localStorage.setItem('dd-truck', JSON.stringify(o)); }, t1); await H.tick(p, 2);
  ok(await p.evaluate(() => window.__truck.ftLoad().col) === '#ff6fd0', 'an older record from another tab is ignored');
  ok(await p.evaluate(() => { const X = window.__truck, a = { t: 5, col: '#111111' }, b = { t: 9, col: '#222222' }; return X.ftMerge(a, b) === b && X.ftMerge(b, a) === b; }), 'ftMerge: newer wins');
  // not enough cash
  await H.wipe(p); await H.setCash(p, 1000); ok(await p.evaluate(() => window.__truck.ftBuy()) === false && (await H.cash(p)) === 1000, 'cannot buy without $45,000');
  ok(p.errs.length === 0 && q.errs.length === 0, 'no page errors', p.errs.concat(q.errs).slice(0, 3)); await br.close(); H.done(); })();
