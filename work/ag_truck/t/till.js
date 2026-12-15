// the till pays once by id: sales sit in dd-ftill under this tab's till id; a cash-out re-reads the key, saves the ids as paid FIRST (cash not yet moved),
// then addCash once. Across a reload (still there, paid once, never again) and two tabs on the same storage (each till paid exactly once; a tab whose till
// was paid by the other starts a fresh one). pagehide writes neither dd-cash nor dd-ftill.
const H = require('./th.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.wipe(p); await H.own(p, 100000); await H.drive(p, ...H.SPOT);
  await p.evaluate(() => { const X = window.__truck, m = X.tmLoad(true); m.st = [100, 100, 100, 100]; X.tmSave(m); });
  const sell = (q, n) => q.evaluate(n => { let a = 0; for (let i = 0; i < n; i++) a += window.__truck.ftSale(0, 1, 1); return a; }, n);
  const a1 = await sell(p, 5); ok(a1 === 190 && (await p.evaluate(() => window.__truck.ftTill())) === 190, '5 tacos: $190 in the till');
  const id1 = await p.evaluate(() => window.__truck.FT.tillId); const tm = await p.evaluate(() => JSON.parse(localStorage.getItem('dd-ftill'))); ok(tm.open[id1] === 190, 'saved under the till id ' + id1, tm.open);
  // reload: the till is still there; pagehide on the way out writes no cash
  const c0 = await H.cash(p);
  const ph = await p.evaluate(() => { const w = []; const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { w.push(k); return si.call(this, k, v); }; window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: false })); Storage.prototype.setItem = si; return w; });
  ok(!ph.includes('dd-cash') && !ph.includes('dd-ftill'), 'pagehide writes neither dd-cash nor dd-ftill', ph);
  await H.reload(p); ok((await p.evaluate(() => window.__truck.ftTill())) === 190 && (await H.cash(p)) === c0, 'reload: $190 still in the till, cash unchanged');
  // cash-out order: the paid id is saved while the cash is still the old amount
  await p.evaluate(() => { window.__wr = []; const D = window.__drive, si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'dd-ftill' || k === 'dd-cash') window.__wr.push([k, D.MONEY.v, k === 'dd-ftill' ? JSON.parse(v).paid.slice() : null]); return si.call(this, k, v); }; });
  const paid = await p.evaluate(() => window.__truck.ftCashOut()); const wr = await p.evaluate(() => window.__wr);
  const iT = wr.findIndex(q => q[0] === 'dd-ftill' && q[2].includes(wr.length && q[2][q[2].length - 1])), iC = wr.findIndex(q => q[0] === 'dd-cash');
  ok(paid === 190 && (await H.cash(p)) === c0 + 190, 'cash-out pays $190');
  ok(iT >= 0 && iC > iT && wr[iT][1] === c0 && wr[iT][2].includes(id1), 'the paid id is saved first (cash still $' + c0 + '), then dd-cash', wr);
  await H.reload(p); ok((await p.evaluate(() => [window.__truck.ftTill(), window.__truck.ftCashOut()])).join() === '0,0' && (await H.cash(p)) === c0 + 190, 'reload: nothing to pay again');
  // a save edited to re-open a paid till id is refused
  await p.evaluate(id => { const o = JSON.parse(localStorage.getItem('dd-ftill')); o.open[id] = 190; localStorage.setItem('dd-ftill', JSON.stringify(o)); }, id1);
  ok((await p.evaluate(() => window.__truck.ftCashOut())) === 0, 'a paid till id that turns up open again pays nothing');
  // two tabs on the same storage
  const q = await p.context().newPage(); q.errs = []; q.on('pageerror', e => q.errs.push(String(e))); await q.goto('file://' + H.FILE); await H.boot(q);
  const m0 = await H.cash(p);
  await sell(p, 3); await sell(q, 2); ok((await p.evaluate(() => window.__truck.ftTill())) === 190 && (await q.evaluate(() => window.__truck.ftTill())) === 190, 'tab 1 sells 3, tab 2 sells 2: both see $190 open');
  const idA = await p.evaluate(() => window.__truck.FT.tillId), idB = await q.evaluate(() => window.__truck.FT.tillId); ok(idA && idB && idA !== idB, 'each tab has its own till id');
  const pB = await q.evaluate(() => window.__truck.ftCashOut()); const pA = await p.evaluate(() => window.__truck.ftCashOut());
  ok(pB === 190 && pA === 0, 'tab 2 cashes out both tills ($190); tab 1 then gets nothing', [pA, pB]);
  // tab 1 keeps selling: its old till was paid by tab 2, so a fresh one starts
  await sell(p, 1); const idA2 = await p.evaluate(() => window.__truck.FT.tillId); ok(idA2 !== idA, 'tab 1 starts a fresh till after tab 2 paid the old one');
  const pA2 = await p.evaluate(() => window.__truck.ftCashOut()), pB2 = await q.evaluate(() => window.__truck.ftCashOut()); ok(pA2 === 38 && pB2 === 0, 'the fresh till pays once ($38)', [pA2, pB2]);
  // dd-cash is per tab memory + storage; count what each tab added
  const tot = await p.evaluate(() => JSON.parse(localStorage.getItem('dd-ftill')).tot); ok(tot === 190 + 190 + 38, 'lifetime sales $' + tot + ' = everything paid out ($418), once');
  // both tabs race a cash-out on the same open till
  await sell(p, 2); const r = await Promise.all([p.evaluate(() => window.__truck.ftCashOut()), q.evaluate(() => window.__truck.ftCashOut())]); ok(r[0] + r[1] === 76 && Math.min(...r) === 0, 'both tabs cash out at once: $76 paid once', r);
  ok(p.errs.length === 0 && q.errs.length === 0, 'no page errors', p.errs.concat(q.errs).slice(0, 3)); await br.close(); H.done(); })();
