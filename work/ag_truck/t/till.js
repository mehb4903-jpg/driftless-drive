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
  ok(!ph.includes('dd-ftill') && !ph.includes('dd-truck') && (!ph.includes('dd-cash') || ph.includes('dd-vault')), 'pagehide: no write of ours (dd-cash only by the base vault flush: ' + ph.join(', ') + ')', ph);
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
  // two tabs on the same storage: one tab runs the truck (Web Lock); the other is refused until the first closes, then pays the first tab's till once
  const tab = async () => { const q = await p.context().newPage(); q.errs = []; q.on('pageerror', e => q.errs.push(String(e))); await q.goto('file://' + H.FILE); await H.boot(q); await H.tick(q, 3); return q; };
  const q = await tab(); const m0 = await H.cash(p);
  ok(await p.evaluate(() => window.__truck.FTL.held) && !(await q.evaluate(() => window.__truck.FTL.held)), 'tab 1 runs the truck; tab 2 waits for it');
  await sell(p, 3); ok((await sell(q, 2)) === 0, 'tab 2 sells nothing');
  const qr = await q.evaluate(() => { const X = window.__truck; return [X.ftCashOut(), X.ftRestock(0), X.ftServe(true), X.FT.srv.on]; });
  ok(qr.join() === '0,0,false,false', 'tab 2: no cash-out, no restock, no serving while tab 1 has the truck', qr);
  await H.tick(q, 2); ok((await q.evaluate(() => window.__truck.ftTill())) === 114, 'tab 2 still shows the $114 till');
  await q.evaluate(() => window.__truck.ftPanel(true)); await H.tick(q, 2); ok(/another tab/.test(await q.evaluate(() => document.getElementById('ftB').textContent)), 'tab 2\'s panel says the truck is open in another tab'); await q.evaluate(() => window.__truck.ftPanel(false));
  const r = await Promise.all([p.evaluate(() => window.__truck.ftCashOut()), q.evaluate(() => window.__truck.ftCashOut())]); ok(r[0] === 114 && r[1] === 0, 'both tabs cash out at once: $114 paid once (by tab 1)', r);
  await sell(p, 2); const m1 = await H.cash(p); await p.close();
  await q.waitForFunction(() => window.__truck.FTL.held, null, { timeout: 5000 }); ok(true, 'tab 1 closed: tab 2 gets the truck');
  const c2 = await H.cash(q); const r2 = await q.evaluate(() => [window.__truck.ftCashOut(), window.__truck.ftCashOut()]); ok(r2[0] === 76 && r2[1] === 0 && (await H.cash(q)) === c2 + 76, 'tab 2 pays tab 1\'s last till ($76) once', r2);
  const tot = await q.evaluate(() => JSON.parse(localStorage.getItem('dd-ftill')).tot); ok(tot === 190 + 114 + 76, 'lifetime sales $' + tot + ' = everything paid out, once');
  // a third tab while tab 2 reloads: whoever holds the lock pays; nothing is paid twice
  const q3 = await tab(); await sell(q, 1); await q.reload(); await H.boot(q); await H.tick(q, 3); await H.tick(q3, 3);
  const h = [await q.evaluate(() => window.__truck.FTL.held), await q3.evaluate(() => window.__truck.FTL.held)]; ok(h[0] !== h[1], 'after the reload exactly one tab holds the truck', h);
  const r3 = [await q.evaluate(() => window.__truck.ftCashOut()), await q3.evaluate(() => window.__truck.ftCashOut())]; ok(r3[0] + r3[1] === 38 && Math.min(...r3) === 0, 'the reloaded tab\'s $38 till is paid once', r3);
  // no Web Locks (older browsers): a heartbeat in dd-ftlock does the same
  const ctx2 = await br.newContext(); await ctx2.addInitScript(() => { try { Object.defineProperty(Navigator.prototype, 'locks', { get: () => undefined }); } catch (e) {} });
  const pg = async () => { const x = await ctx2.newPage(); x.errs = []; x.on('pageerror', e => x.errs.push(String(e))); await x.goto('file://' + H.FILE); await H.boot(x); return x; };
  const A = await pg(); await H.wipe(A); await H.own(A, 100000); await A.evaluate(() => { const X = window.__truck, m = X.tmLoad(true); m.st = [50, 0, 0, 0]; X.tmSave(m); });
  ok(await A.evaluate(() => window.__truck.FTL.mode) === 'hb', 'without Web Locks: heartbeat mode');
  const B = await pg(); await H.tick(B, 3); await sell(A, 2); ok(!(await B.evaluate(() => window.__truck.FTL.held)) && (await B.evaluate(() => window.__truck.ftCashOut())) === 0, 'heartbeat: tab B is refused while tab A is alive');
  await A.close(); await B.evaluate(() => { const o = JSON.parse(localStorage.getItem('dd-ftlock')); o.hb -= 20000; localStorage.setItem('dd-ftlock', JSON.stringify(o)); }); await H.tick(B, 100, 1 / 10);
  ok(await B.evaluate(() => window.__truck.FTL.held), 'heartbeat gone stale: tab B takes over');
  ok((await B.evaluate(() => [window.__truck.ftCashOut(), window.__truck.ftCashOut()])).join() === '76,0', 'tab B pays tab A\'s till once');
  const errs = p.errs.concat(q.errs, q3.errs, A.errs, B.errs);
  ok(errs.length === 0, 'no page errors', errs.slice(0, 3)); await br.close(); H.done(); })();
