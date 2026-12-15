// fish from the HAUL on the menu: the panel lists caught fish; putting one on the menu takes it out of the HAUL first (haulTake, 't:'+id kept) and then
// saves its premium portions in dd-ftill; it never comes back (reload, second try); premium portions sell first at their own price into the till.
const H = require('./th.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.wipe(p); await H.setCash(p, 100000);
  const id = await p.evaluate(() => window.__haul.haulAdd({ k: 'fish', t: 'trout', n: 'Golden Trout', r: 2, val: 1800 }));
  const junk = await p.evaluate(() => window.__haul.haulAdd({ k: 'salvage', t: 'anchor', n: 'Old Anchor', r: 0, val: 300 }));
  ok(await p.evaluate(id => window.__truck.ftAddFish(id), id) === 0 && (await H.haul(p)).items.some(q => q.id === id), 'no truck: the fish stays in the HAUL');
  await H.own(p, 100000); await H.drive(p, ...H.SPOT);
  ok(await p.evaluate(id => window.__truck.ftAddFish(id), junk) === 0 && (await H.haul(p)).items.some(q => q.id === junk), 'salvage cannot go on the menu');
  // the panel lists it
  await p.evaluate(() => window.__truck.ftPanel(true)); await H.tick(p, 2);
  const lot = await p.evaluate(id => window.__truck.ftFishLot(window.__haul.haulList('fish').find(q => q.id === id)), id);
  const bt = await p.evaluate(() => [...document.querySelectorAll('#ftB button')].map(b => b.textContent).filter(t => /Golden Trout/.test(t)));
  ok(bt.length === 1 && lot.left === 30 && lot.p === 78, 'the panel offers the trout: ' + bt[0], [bt, lot]);
  // track the order of writes: the HAUL save (without the fish) must come before the truck's save (with it)
  await p.evaluate(() => { window.__wr = []; const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'dd-haul' || k === 'dd-ftill') window.__wr.push([k, v.includes('Golden Trout')]); return si.call(this, k, v); }; });
  await p.evaluate(() => [...document.querySelectorAll('#ftB button')].find(b => /Golden Trout/.test(b.textContent)).click()); await H.tick(p, 2);
  const wr = await p.evaluate(() => window.__wr); const hl = await H.haul(p), tm = await p.evaluate(() => window.__truck.tmLoad(true));
  ok(!hl.items.some(q => q.id === id) && hl.paid.includes('t:' + id), 'the fish left the HAUL (t:' + id + ' kept)', hl.paid);
  ok(tm.fish.length === 1 && tm.fish[0].id === id && tm.fish[0].left === 30 && tm.fish[0].p === 78, 'dd-ftill holds 30 premium portions at $78', tm.fish);
  const ih = wr.findIndex(q => q[0] === 'dd-haul' && !q[1]), it = wr.findIndex(q => q[0] === 'dd-ftill' && q[1]); ok(ih >= 0 && it > ih, 'removed from the HAUL (saved) before the portions were saved', wr);
  ok(await p.evaluate(() => window.__truck.ftLoad().menu[2] === 1), 'fish & chips went on the menu');
  ok(await p.evaluate(id => window.__truck.ftAddFish(id), id) === 0 && (await p.evaluate(() => window.__truck.tmLoad(true).fish.length)) === 1, 'the same fish twice: nothing');
  await p.evaluate(() => window.__truck.ftPanel(false));
  // reload: still gone from the HAUL, portions still in the truck
  await H.reload(p); ok(!(await H.haul(p)).items.some(q => q.id === id) && (await p.evaluate(() => window.__truck.tmLoad(true).fish[0].left)) === 30, 'reload: not back in the HAUL, the portions stay');
  // an old HAUL save that still lists the fish cannot bring it back (haulLoad drops ids in paid)
  await p.evaluate(id => { const o = JSON.parse(localStorage.getItem('dd-haul')); o.items.push({ id, k: 'fish', t: 'trout', n: 'Golden Trout', r: 2, val: 1800, at: 1 }); localStorage.setItem('dd-haul', JSON.stringify(o)); window.__fish.FI.rec = null; }, id);
  ok(!(await H.haul(p)).items.some(q => q.id === id), 'an old copy of the fish in the HAUL save is dropped on load');
  // selling: premium first, at its price; then standard stock
  const sale = await p.evaluate(() => { const X = window.__truck, m = X.tmLoad(true); m.st[2] = 5; X.tmSave(m); const a = X.ftSale(2, 2, 1), t = X.tmLoad(true); return { a, left: t.fish[0].left, st: t.st[2], till: X.ftTill() }; });
  ok(sale.a === 156 && sale.left === 28 && sale.st === 5 && sale.till === 156, 'two premium fish & chips: $156 into the till, standard stock untouched', sale);
  const s2 = await p.evaluate(() => { const X = window.__truck, m = X.tmLoad(true); m.fish[0].left = 1; X.tmSave(m); const a = X.ftSale(2, 2, 1), t = X.tmLoad(true); return { a, fish: t.fish.length, st: t.st[2] }; });
  ok(s2.a === 78 + 52 && s2.fish === 0 && s2.st === 4, 'the last premium portion, then standard: $130; the lot is used up', s2);
  const c0 = await H.cash(p), paid = await p.evaluate(() => window.__truck.ftCashOut()); ok(paid === 286 && (await H.cash(p)) === c0 + 286, 'cash out pays $286 once', paid);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
