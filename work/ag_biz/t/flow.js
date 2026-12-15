// flow: buy (once, through addCash), accrual on the clock (mocked Date.now), the 10 h cap, upkeep, collect in person (once, across a reload and a double tap),
// upgrade banks the old level, the repair bay and race crowds (live extras), sell (50%, once), the map marker
const H = require('./bh.js'), ok = H.ok, HR = H.HR;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  // ── the repair bay and the crashes ──
  await H.setCash(p, 200000); await p.evaluate(() => { window.__biz.bzBuy('wash'); }); ok((await p.evaluate(() => window.__biz.bzAddon('wash'))) === 12000, 'the car wash repair bay add-on costs $12,000');
  const bn0 = (await H.st(p)).L.b.wash.bn; const tw = (await H.st(p)).L.b.wash.lc;
  ok((await p.evaluate(() => window.__biz.bzBonus('wash', 500))) === 0, 'extras right after buying: $0 (the hourly bound)');
  await H.setT(p, tw + HR); await H.at(p, -120, -300, 0); await H.tick(p, 30); ok(!(await p.evaluate(() => window.__drive.foot())), 'in a car for the crash test');
  await p.evaluate(() => { window.__biz.hit(9); }); const bn1 = (await H.st(p)).L.b.wash.bn;
  await p.evaluate(() => { window.__biz.hit(9); }); const bn2 = (await H.st(p)).L.b.wash.bn;
  const n = await p.evaluate(() => { const D = window.__drive, n = D.npcs.find(q => q.live && !q.wreck); if (!n) return -1; window.__biz.wreckNpc(n); return 1; });
  const bn3 = (await H.st(p)).L.b.wash.bn;
  ok(bn1 - bn0 === 150 && bn2 === bn1 && (n < 0 || bn3 - bn2 === 80), 'your crash +$150 (a second inside 1.5 s does not count), a traffic wreck +$80', [bn0, bn1, bn2, bn3, n]);
  /* a crash farm: 60 crashes in a minute (cooldown skipped) cannot pass $2,500 per hour since the last collect; a collect restarts the bound at zero */
  const farm = await p.evaluate(() => { const B = window.__biz; for (let i = 0; i < 60; i++) { B.BZ.hitT = -1e9; B.hit(9); } return B.bzLocal().b.wash.bn; });
  ok(farm <= 2500 + 10 && farm >= 2400, 'a crash farm stops at the hourly bound: $' + farm, farm);
  { const q = await p.evaluate(() => window.__biz.bzPos(window.__biz.BZ.defs.get('wash'))); await H.at(p, q.x, q.z + 4, 0); await H.tick(p, 3);
    const g = await p.evaluate(() => window.__biz.bzCollect('wash')); const after = await p.evaluate(() => { const B = window.__biz; for (let i = 0; i < 30; i++) { B.BZ.hitT = -1e9; B.hit(9); } return B.bzLocal().b.wash.bn; });
    ok(g > 2400 && after === 0, 'collected ' + g + '; crashing on right after a collect earns nothing more', [g, after]); }
  await H.setCash(p, 200000); await H.foot(p);
  // ── buy at the stand ──
  await H.atBiz(p, 'ice_park'); let a = await p.evaluate(() => window.__biz.BZ.act);
  ok(a && a.k === 'buy' && a.id === 'ice_park' && /for sale/.test(await p.evaluate(() => document.getElementById('bzP').textContent)), 'at an unowned stand the prompt offers it for sale', a);
  ok(await H.key(p, 'KeyF'), 'F at the prompt is ours'); await H.tick(p, 2);
  let s = await p.evaluate(() => ({ pan: window.__biz.BZ.pan, foc: (document.querySelector('#bzPan .foc') || {}).textContent }));
  ok(s.pan && /Buy \$6,500/.test(s.foc || ''), 'F opens the panel with Buy focused', s);
  const tb = await H.now(p); await H.key(p, 'Enter'); await H.tick(p, 2);
  let c = await H.cash(p), S = await H.st(p); const t0 = S.L.b.ice_park.lc; ok(c === 200000 - 6500 && S.S.o.ice_park && t0 >= tb && t0 - tb < 1000, 'Enter buys it: $6,500 through addCash, owned, the clock starts now', [c, S]);
  ok(await p.evaluate(() => localStorage.getItem('dd-cash')) === String(200000 - 6500), 'dd-cash written by addCash');
  ok((await p.evaluate(() => window.__biz.bzBuy('ice_park'))) === 0 && (await H.cash(p)) === 193500, 'buying it again does nothing (recorded once)');
  await H.key(p, 'Escape'); await H.tick(p, 2); ok(!(await p.evaluate(() => window.__biz.BZ.pan)), 'Esc closes the panel');
  ok(await p.evaluate(() => window.__biz.bzPending('ice_park')) === 0, 'nothing pending at the start');
  // ── accrual and the cap ──
  const P = async dt => p.evaluate(([id, t]) => window.__biz.bzPending(id, t), ['ice_park', t0 + dt]);
  const p1 = await P(HR), p2 = await P(2 * HR), p10 = await P(10 * HR), p11 = await P(11 * HR), p30 = await P(30 * HR);
  ok(p1 > 300 && p1 < 2500, '1 h of a level-1 stand in the sun: ' + p1, p1);
  ok(Math.abs(p2 - 2 * p1) < 0.12 * p2, '2 h is about twice 1 h: ' + p2);
  ok(p10 > 8 * p1 && p11 === p10 && p30 === p10, 'the 10 h cap: ' + p10 + ' at 10 h, the same at 11 h and 30 h', [p10, p11, p30]);
  ok(await p.evaluate(t => window.__biz.bzCalc('ice_park', t).cap, t0 + 12 * HR) === 1, 'cap progress is full past 10 h');
  // ── upkeep ──
  const up = await p.evaluate(([t0, HR]) => { const B = window.__biz, d = B.BZ.defs.get('ice_park'), g = Object.assign({}, d, { upkeepPerHr: 0 }); return { gross: B.bzSeg(g, 0, t0, t0 + 10 * HR), net: B.bzSeg(d, 0, t0, t0 + 10 * HR), k: d.upkeepPerHr }; }, [t0, HR]);
  ok(Math.abs(up.gross - up.net - 10 * up.k) < 0.5 && Math.floor(up.net) === p10, 'upkeep comes off: gross ' + Math.round(up.gross) + ' - 10 h x $' + up.k + ' = ' + p10, up);
  // ── collect: in person, once ──
  await H.setT(p, t0 + 3 * HR); await H.tick(p, 3); const due = await H.pend(p, 'ice_park'); const c0 = await H.cash(p);
  ok(/Collect/.test(await p.evaluate(() => document.getElementById('bzP').textContent)), 'owned: the prompt says Collect');
  await H.key(p, 'KeyF'); await H.tick(p, 2); const c1 = await H.cash(p); S = await H.st(p);
  ok(c1 - c0 === due && due > 0, 'F collects ' + due, [c0, c1, due]);
  ok(S.L.b.ice_park.lc >= t0 + 3 * HR && S.L.b.ice_park.lc < t0 + 3 * HR + 2000 && S.L.paid.includes('ice_park:' + t0), 'the paid id and the new clock are saved', S.L);
  ok(await p.evaluate(() => localStorage.getItem('dd-cash')) === String(c1), 'and dd-cash after');
  const dbl = await p.evaluate(() => [window.__biz.bzCollect('ice_park'), window.__biz.bzCollect('ice_park')]); ok(dbl[0] === 0 && dbl[1] === 0 && (await H.cash(p)) === c1, 'a double tap pays nothing more', dbl);
  await H.reload(p, t0 + 3 * HR); await H.foot(p); await H.atBiz(p, 'ice_park');
  ok((await H.cash(p)) === c1 && (await H.pend(p, 'ice_park')) === 0, 'after a reload: cash kept, nothing pending');
  await H.key(p, 'KeyF'); await H.tick(p, 2); ok((await H.cash(p)) === c1, 'F after the reload pays nothing');
  // away from the stand: no collect
  await H.setT(p, t0 + 4 * HR); await H.at(p, -1800, 900, 0); const away = await p.evaluate(() => window.__biz.bzCollect('ice_park')); ok(away === 0 && (await H.pend(p, 'ice_park')) > 0, 'away from the stand nothing is collected (income waits)');
  // ── upgrade: the old level is banked ──
  const pre = await H.pend(p, 'ice_park'), cu = await H.cash(p); const cost = await p.evaluate(() => window.__biz.bzUpgrade('ice_park')); const post = await H.pend(p, 'ice_park');
  ok(cost === 3250 && (await H.cash(p)) === cu - 3250 && Math.abs(post - pre) <= 1, 'upgrade costs $3,250 and keeps what built up (' + pre + ' -> ' + post + ')', [cost, pre, post]);
  const r = await p.evaluate(([t]) => { const B = window.__biz, d = B.BZ.defs.get('ice_park'); return [B.bzNetHr(d, 0, t), B.bzNetHr(d, 1, t)]; }, [t0 + 4 * HR]);
  ok(r[1] > r[0] * 1.3, 'level 2 earns more per hour', r);
  // ── race crowds: a race entry at the Speedway feeds the lot there ──
  await p.evaluate(() => window.__biz.bzBuy('lot_race')); await H.setT(p, (await H.now(p)) + HR / 2);
  const lb = await p.evaluate(() => { const B = window.__biz, R = window.__race, o = R.rcLoad(); o.ent = { rid: 'tz1', ro: 3, fee: 500, ti: 0, rank: 1, lk: 0, solo: 1, at: window.__vt }; R.rcSave();
    const before = B.bzLocal().b.lot_race.bn; B.BZ.liveT = 0; B.BZ.flushT = 0; for (let i = 0; i < 40; i++) { B.BZ.liveT = 0; B.bzLiveStep(1); } const after = B.bzLocal().b.lot_race.bn; o.ent = null; R.rcSave(); return [before, after, B.bzRaceLive().length]; });
  ok(lb[1] > lb[0], 'a race on at the Speedway adds to the lot there: ' + lb[0] + ' -> ' + lb[1], lb);
  // ── sell: 50%, once; a re-buy starts from zero ──
  const w = await p.evaluate(() => { const B = window.__biz, d = B.BZ.defs.get('ice_park'); return B.bzWorth(d, B.bzState().o.ice_park); }); const cs = await H.cash(p);
  const sold = await p.evaluate(() => window.__biz.bzSell('ice_park')); S = await H.st(p);
  ok(sold === Math.floor(w * 0.5 / 10) * 10 && (await H.cash(p)) === cs + sold && !S.S.o.ice_park && !S.L.b.ice_park, 'sell refunds 50% of $' + w + ' = ' + sold + ' and it is gone', [sold, w]);
  ok((await p.evaluate(() => window.__biz.bzSell('ice_park'))) === 0 && (await H.cash(p)) === cs + sold, 'a second sell pays nothing');
  await p.evaluate(() => window.__biz.bzBuy('ice_park')); ok((await H.pend(p, 'ice_park')) === 0, 're-bought: nothing pending (no free income)');
  // ── the panel and the map ──
  await p.evaluate(() => window.__biz.bzPanel(true)); await H.tick(p, 2);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#bzPan .bzL li')].map(li => [li.dataset.id, [...li.querySelectorAll('button')].map(b => b.dataset.bz).join(',')]));
  ok(rows.length === 7 && rows.find(r => r[0] === 'wash')[1] === 'up,sell' && rows.find(r => r[0] === 'dog_look')[1] === 'buy', 'the panel lists all 7 (owned: upgrade/sell; for sale: buy)', rows);
  await p.evaluate(() => window.__biz.bzPanel(false));
  const m0 = await p.evaluate(() => window.__biz.BZ.mapN || 0); await H.key(p, 'KeyM'); await H.tick(p, 3); const m1 = await p.evaluate(() => window.__biz.BZ.mapN || 0); await H.shot(p, 'map.png'); await H.key(p, 'KeyM'); await H.tick(p, 2);
  ok(m1 > m0, 'drawMap draws our markers', [m0, m1]);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
