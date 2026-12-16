// save compatibility for the new keys. dd-gp is MONEY-LIKE and device-local (never synced or imported); the trophy lives in dd-unlock (synced, as every
// secret car). The importer is not in the page, so imports are simulated by writing keys: after a reload, live in this tab, and from a second tab.
// (1) an imported dd-unlock with the trophy pays nothing (the cash is keyed by week id in dd-gp); (2) an imported higher dd-cash (max merge) arriving
// while a payout is due: the payout lands on top of it once, MONEY.v = stored; (3) a dd-gp written by another tab (storage event) is adopted, a due
// round paid there is not paid again here; (4) a junk / forged dd-gp is sanitized: no page error, no pay for invalid rows; (5) a finish that fails the
// pace check (too fast for the car) settles as a DNF; (6) a dd-car of 'gptrophy' without the unlock boots in a normal car.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const ctx = await H.ctxNew(br); const p = await H.pageIn(ctx, 'A'); await H.clearKeys(p); await H.start(p, H.VT0); await H.clearGp(p); const K = H.K0;
  await H.setCash(p, 50000);
  for (const how of ['reload', 'live', 'tab']) { const c0 = await H.cash(p); const v = JSON.stringify({ gptrophy: 1 });
    if (how === 'reload') { await p.evaluate(v => localStorage.setItem('dd-unlock', v), v); await H.reload(p); }
    else if (how === 'live') await p.evaluate(v => localStorage.setItem('dd-unlock', v), v);
    else { const q = await H.pageIn(ctx, 'B'); await q.evaluate(v => localStorage.setItem('dd-unlock', v), v); await q.close(); }
    await H.tick(p, 20); await H.settle(p); ok((await H.cash(p)) === c0 && !(await H.rd(p)).wp.length, how + ': an imported dd-unlock with the trophy pays nothing', [c0, await H.cash(p)]); }
  await p.evaluate(() => localStorage.removeItem('dd-unlock'));
  // imported dd-cash while a payout is due
  for (const how of ['reload', 'live', 'tab']) { await H.clearGp(p); const kk = K + (how === 'reload' ? 0 : how === 'live' ? 1 : 2); await H.setT(p, H.openAt(kk)); const ft = await H.seedEnt(p, kk, 55);
    const pay = await p.evaluate(([k, ft]) => window.__gp.GXPURSE[window.__gp.gxField(k).filter(q => q.t < ft).length] || 0, [kk, ft]); const imp = 777777 + kk % 7;
    await H.setT(p, kk * H.SLOT + 36 * 60000 + 1000);
    if (how === 'reload') { await p.evaluate(v => localStorage.setItem('dd-cash', String(v)), imp); await H.reload(p); await H.setT(p, kk * H.SLOT + 36 * 60000 + 1000); }
    else if (how === 'live') await p.evaluate(v => localStorage.setItem('dd-cash', String(v)), imp);
    else { const q = await H.pageIn(ctx, 'B'); await q.evaluate(v => localStorage.setItem('dd-cash', String(v)), imp); await q.close(); }
    await p.waitForTimeout(100); const base = +await p.evaluate(() => localStorage.getItem('dd-cash')); const paid0 = (await H.rd(p)).paid.includes('r:' + kk);
    await H.settle(p); await H.tick(p, 10); await H.settle(p); const s = await p.evaluate(() => [window.__drive.MONEY.v, +localStorage.getItem('dd-cash')]);
    const want = paid0 ? base : base + pay;   /* a reload settles at boot: then base already holds the payout */
    ok(s[0] === want && s[1] === want && (how !== 'live' || base === imp), how + ': imported dd-cash ' + imp + ' (stored before the step ' + base + (paid0 ? ', paid at boot' : '') + ') then the due round: +' + pay + ' once on the stored value, MONEY.v = stored', [s, want]); }
  // another tab writes dd-gp
  await H.clearGp(p); await H.setT(p, H.openAt(K + 3)); const ftB = await H.seedEnt(p, K + 3, 55); await H.setT(p, (K + 3) * H.SLOT + 36 * 60000 + 1000);
  const q = await H.pageIn(ctx, 'B'); await H.start(q, (K + 3) * H.SLOT + 36 * 60000 + 1000); await q.evaluate(() => window.__gp.gxSettleNow()); await q.waitForTimeout(200); const cq = +await q.evaluate(() => localStorage.getItem('dd-cash')); await q.close();
  await H.tick(p, 4); await H.settle(p); await H.tick(p, 10); ok((await H.cash(p)) === cq && (await H.rd(p)).res.filter(r => r[0] === K + 3).length === 1, 'a round settled by another tab is adopted here and not paid again (' + cq + ')');
  // junk dd-gp
  const c5 = await H.cash(p); await p.evaluate(() => localStorage.setItem('dd-gp', JSON.stringify({ ent: [{ k: 'x' }, { k: 1, ft: -5, sp: 'no' }], res: [[1, 2]], bets: [{ id: '<b>', k: 1, on: 99, amt: 1e9, odds: 1e6 }], paid: [5, 'zz'], wp: 'q', seen: 'later', log: [[1, 2]] })));
  await p.evaluate(() => { window.__gp.GXS.mem = null; }); await H.tick(p, 4); await H.settle(p); await H.tick(p, 10); const R = await H.rd(p);
  ok((await H.cash(p)) === c5 && R.bets.length === 0 && R.res.every(r => r[3] === 0) && R.ent.length === 0 && R.paid.every(x => /^[erwb]:/.test(x)), 'a junk dd-gp is sanitized: bad rows dropped, an entry with no valid finish settles as a DNF, nothing paid', R);
  await p.evaluate(() => localStorage.setItem('dd-gp', '{not json')); await p.evaluate(() => { window.__gp.GXS.mem = null; }); await H.tick(p, 4); await H.settle(p); ok((await H.cash(p)) === c5, 'a corrupt dd-gp: nothing paid, no error');
  // too fast for the car
  await H.clearGp(p); await H.setT(p, H.openAt(K + 6)); await H.seedEnt(p, K + 6, 95); await H.setT(p, (K + 6) * H.SLOT + 36 * 60000 + 1000); const c6 = await H.cash(p); await H.settle(p);
  const rr = (await H.rd(p)).res.find(r => r[0] === K + 6); ok(rr && rr[1] === 0 && (await H.cash(p)) === c6, 'a finish too fast for the car (95 m/s in a Coupe) settles as a DNF', rr);
  // dd-car gptrophy without the unlock
  await p.evaluate(() => { localStorage.setItem('dd-car', 'gptrophy'); localStorage.removeItem('dd-unlock'); }); await H.reload(p); ok((await p.evaluate(() => window.__drive.car())) !== 'gptrophy', 'dd-car gptrophy without the unlock boots in another car');
  const keys = await p.evaluate(() => Object.keys(localStorage).filter(k => /^dd-/.test(k)).sort()); ok(!keys.some(k => /^dd-gp./.test(k)), 'one new key only (dd-gp): ' + keys.filter(k => /gp/.test(k)));
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
