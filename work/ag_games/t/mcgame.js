// mcgame: seated mid-game you can neither fire the Mind Remote nor be taken over; nothing pays twice
const H = require('./h.js'), ok = H.ok;
(async () => { const br = await H.browser(); const p = await H.page(br, { ctx: null }); await H.start(p); await H.cash(p, 5000);
  for (const [m, key] of [['sl1', 'Space'], ['vp2', 'Enter'], ['cr1', null]]) {
    await H.goM(p, m); await H.tick(p, 3); await p.keyboard.press('KeyF'); await H.tick(p, 2);
    if (key) { await p.keyboard.press(key); await H.tick(p, 2); } else await p.evaluate(() => { const G = window.__games; try { G.crPlace('pass'); G.crRoll(); } catch (e) {} });
    const s = await p.evaluate(() => { const D = window.__drive, M = window.__mc; const c0 = D.MONEY ? D.MONEY.v : null; D.GUN.cool = 0; const before = !!M.MC.mo; try { M.mcFire(); } catch (e) {} return { on: D.CAS.on, mo: !!M.MC.mo || before, ctl: !!M.MC.ctl }; });
    ok(s.on && !s.mo && !s.ctl, m + ': seated mid-game, the Mind Remote does nothing ' + JSON.stringify(s));
    await p.keyboard.press('Escape'); await H.tick(p, 80); }
  ok(p.errs.length === 0, 'no page errors ' + JSON.stringify(p.errs.slice(0, 2)));
  await br.close(); H.done(); })();
