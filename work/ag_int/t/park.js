// Check 1: the food truck parked at a business site (lot_mall). Both blocks bind F, D-pad up and a tap on the prompt.
// Priority: in the truck (stopped, or serving) the truck owns the prompt; on foot at the site the business does (the truck yields
// unless there is nothing to collect). One press does one thing; never two panels at once; collecting while serving leaves the till alone.
const H = require('./ih.js'), ok = H.ok, HR = H.HR;
const SITE = 'lot_mall';
const st = p => p.evaluate(id => { const B = window.__biz, X = window.__truck, D = window.__drive, L = B.bzLocal();
  return { cash: D.MONEY.v, bz: B.BZ.pan, ft: X.FT.pan, on: X.FT.srv.on, foot: D.foot(), car: D.car && D.car(), paid: L.paid.length, lc: L.b[id] && L.b[id].lc, till: X.ftTill(), bzAct: B.BZ.act && B.BZ.act.k, ftAct: X.FT.act && X.FT.act.k,
    pend: B.bzPending(id), auto: D.auto }; }, SITE);
async function setup(p) {
  await H.wipe(p); await H.setCash(p, 500000);
  await p.evaluate(id => window.__biz.bzBuy(id), SITE); await p.evaluate(() => window.__truck.ftBuy()); await p.waitForFunction(() => window.__truck.FTL.held, null, { timeout: 5000 });
  await p.evaluate(() => window.__truck.ftRestock(0));
  await p.evaluate(() => { const D = window.__drive; if (D.foot()) D.getIn && D.getIn(); window.__truck.ftDriveIt(); }); await H.tick(p, 3);
  const q = await p.evaluate(id => window.__biz.bzPos(window.__biz.BZ.defs.get(id)), SITE);
  await p.evaluate(() => { window.__vt += 3600000; }); await H.at(p, q.x, q.z, 0); await H.tick(p, 8); return q;
}
(async () => { const br = await H.chromium.launch();
  /* ── keyboard ── */
  { const p = await H.page(br, {}); await H.start(p); const q = await setup(p);
    let s = await st(p), pr = await H.prompts(p);
    ok(s.car === 'ftruck' && !s.foot && s.pend > 0, 'in the truck, stopped inside ' + SITE + ' (pending ' + s.pend + ')', s);
    ok(pr.length === 1 && pr[0] === 'ftP', 'in the truck: exactly one prompt, the truck\'s', pr);
    let s0 = s; await H.key(p, 'KeyF'); await H.tick(p, 3); s = await st(p);
    ok(s.on && s.cash === s0.cash && s.paid === s0.paid && !s.bz && !s.ft, 'F in the truck opens the serving window only (no collect, no panel)', [s0, s]);
    pr = await H.prompts(p); ok(pr.length === 1 && pr[0] === 'ftP', 'serving: one prompt, the truck\'s', pr);
    await H.tick(p, 30 * 20); s = await st(p); ok(s.till > 0, 'serving sells (till ' + s.till + ')', s);
    s0 = s; await H.key(p, 'KeyF'); await H.tick(p, 2); s = await st(p);
    ok(s.ft && !s.bz && s.paid === s0.paid && s.on, 'F again opens the truck panel only', [s0, s]);
    await H.key(p, 'KeyO'); await H.tick(p, 2); s = await st(p); ok(s.ft && !s.bz, 'O with the truck panel open: no second panel', s);
    await p.evaluate(() => document.getElementById('bBiz').click()); await H.tick(p, 2); s = await st(p); ok(s.ft && !s.bz, 'menu Business with the truck panel open: no second panel', s);
    s0 = s; await H.key(p, 'KeyF'); await H.tick(p, 2); s = await st(p); ok(!s.ft && !s.bz && s.paid === s0.paid && s.cash === s0.cash, 'F in the truck panel closes it, and does not collect', [s0, s]);
    // collect while serving, still in the truck: O -> panel Collect
    await H.key(p, 'KeyO'); await H.tick(p, 2); s = await st(p); ok(s.bz && !s.ft, 'O in the truck (serving) opens the business panel', s);
    await p.evaluate(() => document.getElementById('bTruck').click()); await H.tick(p, 2); s = await st(p); ok(s.bz && !s.ft, 'menu Truck with the business panel open: no second panel', s);
    s0 = s; await H.key(p, 'KeyF'); await H.tick(p, 2); s = await st(p); ok(!s.bz && !s.ft && s.on && s.cash === s0.cash && s.paid === s0.paid, 'F at the truck with the business panel open just closes the business panel', [s0, s]);
    await H.key(p, 'KeyO'); await H.tick(p, 2);
    s0 = await st(p); const has = await p.evaluate(id => !!document.querySelector('#bzPan li[data-id="' + id + '"] button[data-bz="collect"]'), SITE);
    await p.evaluate(id => document.querySelector('#bzPan li[data-id="' + id + '"] button[data-bz="collect"]').click(), SITE); await H.tick(p, 2); s = await st(p);
    ok(has && s.cash - s0.cash >= s0.pend && s.cash - s0.cash <= s0.pend + 5 && s.paid === s0.paid + 1 && s.on && s.till >= s0.till, 'panel Collect while serving pays ' + s0.pend + ' once; still serving, till kept', [s0, s]);
    await H.key(p, 'Escape'); await H.tick(p, 2);
    // on foot at the site while serving: the business prompt wins
    await p.evaluate(() => { window.__vt += 3600000; }); await H.tick(p, 2); await p.waitForTimeout(1100);   /* the business block's display cache is 1 s of real time */
    await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; D.getOut(true); }); await H.tick(p, 4);
    await p.evaluate(([x, z]) => { const D = window.__drive; D.teleport(x + 2.6, z, Math.PI / 2); D.P.vx = D.P.vz = 0; }, [q.x, q.z]); await H.tick(p, 8);
    s = await st(p); pr = await H.prompts(p);
    ok(s.foot && s.on && pr.length === 1 && pr[0] === 'bzP', 'on foot at the site, truck serving beside: one prompt, the business\'s', [s, pr]);
    s0 = s; await H.key(p, 'KeyF'); await H.tick(p, 2); s = await st(p);
    ok(s.cash - s0.cash >= s0.pend && s.cash - s0.cash <= s0.pend + 5 && s.paid === s0.paid + 1 && s.on && !s.ft && !s.bz && s.till >= s0.till, 'F on foot collects ' + s0.pend + ' once; still serving, no panel, till kept', [s0, s]);
    await p.waitForTimeout(1100);
    await H.tick(p, 3); pr = await H.prompts(p); s = await st(p);
    ok(pr.length === 1 && pr[0] === 'ftP', 'nothing left to collect: the truck prompt comes back (one prompt)', [pr, s]);
    s0 = s; await H.key(p, 'KeyF'); await H.tick(p, 2); s = await st(p); ok(s.ft && !s.bz && s.cash === s0.cash, 'F then opens the truck panel only', [s0, s]);
    await H.key(p, 'Escape'); await H.tick(p, 2);
    // the truck panel open on foot, F: closes it only
    ok(p.errs.length === 0, 'keyboard: no page errors', p.errs.slice(0, 3)); await H.shot(p, 'park-foot.png'); await p.context().close(); }
  /* ── the other two shared spots: one prompt each way ── */
  { const p = await H.page(br, {}); await H.start(p); await setup(p); await H.setCash(p, 500000);
    for (const id of ['lot_race', 'ice_beach']) { await p.evaluate(id => window.__biz.bzBuy(id), id); const q = await p.evaluate(id => window.__biz.bzPos(window.__biz.BZ.defs.get(id)), id);
      await p.evaluate(() => { const D = window.__drive; if (D.foot()) D.getIn && D.getIn(); if (D.car() !== 'ftruck') window.__truck.ftDriveIt(); }); await H.tick(p, 3);
      await p.evaluate(() => { window.__vt += 3600000; }); await H.at(p, q.x, q.z, q.yaw || 0); await H.tick(p, 8); await p.waitForTimeout(1100); await H.tick(p, 2);
      const a = await H.prompts(p), car = await p.evaluate(() => window.__drive.car());
      await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; D.getOut(true); }); await H.tick(p, 4);
      await p.evaluate(([x, z, y]) => { const D = window.__drive; D.teleport(x + Math.sin(y) * 2.6, z + Math.cos(y) * 2.6, y); D.P.vx = D.P.vz = 0; }, [q.x, q.z, q.yaw || 0]); await H.tick(p, 8);
      const b = await H.prompts(p), pd = await p.evaluate(id => window.__biz.bzPending(id), id);
      ok(car === 'ftruck' && a.length === 1 && a[0] === 'ftP' && b.length === 1 && b[0] === 'bzP', id + ': in the truck one prompt (truck), on foot one prompt (business, $' + pd + ')', [car, a, b]); }
    ok(p.errs.length === 0, 'other spots: no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  /* ── gamepad ── */
  { const p = await H.page(br, {}); await H.start(p);
    await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
    const set = (i, v) => p.evaluate(([i, v]) => { window.__pad.buttons[i] = { pressed: v, value: v ? 1 : 0 }; }, [i, v]);
    const press = async i => { await set(i, true); await H.tick(p, 1); await set(i, false); await H.tick(p, 2); };
    const q = await setup(p); let s0 = await st(p), pr = await H.prompts(p); const h0 = await p.evaluate(() => window.__drive.MLR.hornSeq);
    ok(pr.length === 1 && pr[0] === 'ftP', 'pad, in the truck: one prompt', pr);
    await press(12); let s = await st(p);
    ok(s.on && s.cash === s0.cash && s.paid === s0.paid && !s.bz && !s.ft, 'D-pad up in the truck: opens the window only (no collect)', [s0, s]);
    ok((await p.evaluate(() => window.__drive.MLR.hornSeq)) === h0, 'no horn');
    await press(12); s = await st(p); ok(s.ft && !s.bz, 'D-pad up again: truck panel only', s);
    s0 = await st(p); await press(12); await press(13); s = await st(p); ok(s.ft && !s.bz && s.paid === s0.paid && s.cash === s0.cash && s.on, 'D-pad inside the open truck panel moves its focus: no collect, no second panel', [s0, s]);
    await press(1); s = await st(p); ok(!s.ft && !s.bz, 'B closes it', s);
    await H.key(p, 'KeyO'); await H.tick(p, 2); s0 = await st(p); await press(13); await press(12); s = await st(p);
    ok(s.bz && !s.ft && s.on === s0.on && s.paid === s0.paid && s.cash === s0.cash, 'D-pad inside the business panel (in the truck) moves its focus: no truck panel, window unchanged', [s0, s]);
    await press(1); s = await st(p); ok(!s.ft && !s.bz, 'B closes the business panel', s);
    await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; D.getOut(true); }); await H.tick(p, 4);
    await p.evaluate(([x, z]) => { const D = window.__drive; D.teleport(x + 2.6, z, Math.PI / 2); D.P.vx = D.P.vz = 0; }, [q.x, q.z]); await H.tick(p, 8);
    s0 = await st(p); pr = await H.prompts(p); await press(12); s = await st(p);
    ok(pr.length === 1 && pr[0] === 'bzP' && s.cash - s0.cash >= s0.pend && s.cash - s0.cash <= s0.pend + 5 && s.paid === s0.paid + 1 && !s.ft && !s.bz && s.on, 'pad on foot: D-pad up collects once, opens nothing', [pr, s0, s]);
    ok((await p.evaluate(() => window.__drive.MLR.hornSeq)) === h0, 'still no horn');
    ok(p.errs.length === 0, 'pad: no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  /* ── touch ── */
  { const p = await H.page(br, { ctx: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
    await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.start(p); const q = await setup(p);
    let s0 = await st(p), pr = await H.prompts(p);
    ok(pr.length === 1 && pr[0] === 'ftP', 'touch, in the truck: one prompt', pr);
    const tapC = async id => { const r = await p.evaluate(id => { const e = document.getElementById(id), r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, id); await p.touchscreen.tap(r[0], r[1]); await H.tick(p, 2); };
    await tapC(pr[0]); let s = await st(p); ok(s.on && s.cash === s0.cash && s.paid === s0.paid && !s.bz && !s.ft, 'a tap opens the window only', [s0, s]);
    await H.shot(p, 'park-touch-truck.png');
    await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; D.getOut(true); }); await H.tick(p, 4);
    await p.evaluate(([x, z]) => { const D = window.__drive; D.teleport(x + 2.6, z, Math.PI / 2); D.P.vx = D.P.vz = 0; }, [q.x, q.z]); await H.tick(p, 8);
    s0 = await st(p); pr = await H.prompts(p); ok(pr.length === 1 && pr[0] === 'bzP', 'touch on foot: one prompt, the business\'s', pr);
    await H.shot(p, 'park-touch-foot.png');
    if (pr.length) await tapC(pr[0]); s = await st(p);
    ok(s.cash - s0.cash >= s0.pend && s.cash - s0.cash <= s0.pend + 5 && s.paid === s0.paid + 1 && !s.ft && !s.bz && s.on, 'a tap collects once, opens nothing', [s0, s]);
    ok(p.errs.length === 0, 'touch: no page errors', p.errs.slice(0, 3)); await p.context().close(); }
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
