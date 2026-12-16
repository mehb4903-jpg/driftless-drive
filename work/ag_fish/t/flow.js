// catch -> haul -> sell pays once (with reloads), cap, rod upgrades, the Jobs rows, the Haul panel, busy states
const H = require('./fh.js'), ok = H.ok;
(async () => {
  const br = await H.chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1280, height: 720 } });
  const mk = async () => { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.addInitScript(() => { window.__vt = 1.7e12; }); await p.goto('file://' + H.FILE); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 }); await H.start(p, 1.7e12); await p.evaluate(() => { window.__wx.wxForce('sun'); window.__drive.setAuto(false); }); await H.tick(p, 2); return p; };
  let p = await mk(); await p.evaluate(() => localStorage.removeItem('dd-haul')); await p.reload(); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 }); await H.start(p, 1.7e12); await p.evaluate(() => { window.__wx.wxForce('sun'); window.__drive.setAuto(false); window.__drive.addCash(100000 - window.__drive.MONEY.v); }); await H.tick(p, 2);
  await H.pier(p);
  let f = await H.F(p); ok(f.act === 'fish', 'a fishing prompt at the pier rail', f);
  ok(await p.evaluate(() => !document.getElementById('fiP').hidden && /hold F/.test(document.getElementById('fiP').textContent)), 'the prompt says hold F');
  // hold F to cast (keyboard)
  await p.keyboard.down('KeyF'); await H.tick(p, 12); f = await H.F(p); const pw = await p.evaluate(() => window.__fish.FI.pw); ok(f.st === 2 && pw > 0.2, 'holding F charges the cast', [f.st, pw]);
  await p.keyboard.up('KeyF'); await H.tick(p, 3); f = await H.F(p); ok(f.st === 3 || f.st === 4, 'letting go casts', f);
  const bob = await p.evaluate(() => { const X = window.__fish.FI, D = window.__drive; return [X.bx, X.bz, Math.hypot(X.bx - D.P.x, X.bz - D.P.z), D.seaFloor(X.bx, X.bz, 0)]; }); ok(bob[2] > 4 && bob[3] < -1.2, 'the bobber lands in the water', bob);
  ok(await p.evaluate(() => { const v = window.__fish.fiOut(); return v && v[0] === 2; }), 'presence: fh says line out');
  // wait for the bite, then reel by holding F with the autopilot deciding the hold
  await p.evaluate(() => { const X = window.__fish.FI; X.wt = 0.1; X.rnd = (() => { let a = 7; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; })(); });
  await H.tick(p, 50); f = await H.F(p); ok(f.st === 6, 'a bite starts the reel', f);
  await H.shot(p, 'flow-reel.png');
  const hud = await p.evaluate(() => ({ t: document.getElementById('fiT').textContent, bar: !document.getElementById('fiBar').hidden, win: !document.getElementById('fiWin').hidden })); ok(hud.bar && hud.win, 'the tension bar with its green window shows', hud);
  await p.evaluate(() => { window.__fish.FI.auto = true; }); for (let i = 0; i < 40 && (await H.F(p)).st === 6; i++) await H.tick(p, 30);
  const res = await p.evaluate(() => window.__fish.FI.res); ok(res && res.ok, 'the fish is landed', res);
  await H.shot(p, 'flow-caught.png');
  let hl = await H.haul(p); ok(hl.items.length === 1 && hl.items[0].k === 'fish' && hl.items[0].val >= 50 && hl.items[0].val <= 25000, 'the fish is in the haul (not cashed)', hl.items);
  const rep = await p.evaluate(() => window.__jobs.jbLoad().rep.fishing); ok(rep >= 1, 'fishing rep counts', rep);
  // sell once, by id; a second sell pays nothing
  const c0 = await H.cash(p), id = hl.items[0].id, v = hl.items[0].val;
  const paid1 = await p.evaluate(id => window.__haul.haulSellAt(id, 1, 'test'), id), paid2 = await p.evaluate(id => window.__haul.haulSellAt(id, 1, 'test'), id);
  ok(paid1 === v && paid2 === 0 && (await H.cash(p)) === c0 + v, 'haulSellAt pays once', [paid1, paid2, v]);
  // a sold item brought back by an old save is dropped on load
  await p.evaluate(([id, v]) => { const o = JSON.parse(localStorage.getItem('dd-haul')); o.items.push({ id, k: 'fish', t: 'perch', n: 'Pier Perch', r: 0, val: v, at: 1 }); localStorage.setItem('dd-haul', JSON.stringify(o)); }, [id, v]);
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 }); await H.start(p, 1.7e12); await H.tick(p, 2);
  hl = await H.haul(p); ok(!hl.items.some(q => q.id === id), 'an old save cannot bring a sold item back', hl.items.length);
  ok((await p.evaluate(id => window.__haul.haulSellAt(id, 2, 'night'), id)) === 0, 'and it never pays again');
  // take, reload, pay: the taken item is gone for good
  const id2 = await p.evaluate(() => window.__haul.haulAdd({ k: 'salvage', t: 'coins', n: 'Antique coins', r: 2, val: 4000 }));
  const took = await p.evaluate(id => window.__haul.haulTake(id), id2), took2 = await p.evaluate(id => window.__haul.haulTake(id), id2);
  ok(took && took.val === 4000 && took2 === null, 'haulTake hands an item over once', [took, took2]);
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 }); await H.start(p, 1.7e12); await H.tick(p, 2);
  const c1 = await H.cash(p); ok((await p.evaluate(id => window.__haul.haulSellAt(id, 1.5, 'night'), id2)) === 0 && (await H.cash(p)) === c1 && (await H.haul(p)).items.length === 0, 'after a reload the taken item neither sells nor comes back');
  // sell at the fish market (the stall's panel) once, then a reload: no double pay
  const id3 = await p.evaluate(() => window.__haul.haulAdd({ k: 'fish', t: 'snapper', n: 'Copperfin Snapper · 2.0 kg', r: 1, val: 480 }));
  const st = await p.evaluate(() => window.__fish.FI.stalls.find(s => s.k === 'fish')); await H.foot(p); await H.at(p, st.x, st.z + 1.6, 0);
  f = await H.F(p); ok(f.act === 'stall', 'the fish market prompt', f);
  await p.keyboard.press('KeyF'); await H.tick(p, 2); f = await H.F(p); ok(f.pan, 'F opens the fish market');
  await H.shot(p, 'flow-market.png');
  const c2 = await H.cash(p); await p.evaluate(() => { const b = [...document.querySelectorAll('#fiPan button')].find(b => /Sell all/.test(b.textContent)); b.click(); }); await H.tick(p, 2);
  ok((await H.cash(p)) === c2 + 480 && (await H.haul(p)).items.length === 0, 'Sell all at the market pays the base value', [c2, await H.cash(p)]);
  await p.keyboard.press('Escape'); await H.tick(p, 2); ok(!(await H.F(p)).pan, 'Esc closes the panel');
  await p.reload(); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 }); await H.start(p, 1.7e12); await H.tick(p, 2);
  ok((await H.cash(p)) === c2 + 480 && (await p.evaluate(id => window.__haul.haulSellAt(id, 1, 'x'), id3)) === 0, 'reload after the sale: paid once');
  // the cap: 24 slots; maps take none
  await p.evaluate(() => { for (let i = 0; i < 30; i++) window.__haul.haulAdd({ k: 'fish', t: 'perch', n: 'Pier Perch', r: 0, val: 60 }); });
  hl = await H.haul(p); ok(hl.items.length === 24, 'the haul stops at 24 slots', hl.items.length);
  ok((await p.evaluate(() => window.__haul.haulAdd({ k: 'fish', t: 'perch', n: 'x', r: 0, val: 60 }))) === null, 'haulAdd returns null when full');
  ok(!!(await p.evaluate(() => window.__haul.haulAdd({ k: 'map', t: 'chart', n: 'Treasure map', r: 4, val: 0, x: 1, z: 1, w: 20000 }))), 'a map still fits');
  ok((await p.evaluate(() => window.__haul.haulValue(window.__haul.haulList('map')[0]))) === 0 && (await p.evaluate(() => window.__haul.haulSellAt(window.__haul.haulList('map')[0].id, 1, 'x'))) === 0, 'maps are not sold');
  const len = await p.evaluate(() => localStorage.getItem('dd-haul').length); ok(len < 6000, 'a full save stays small (' + len + ' bytes)');
  // a full haul: a landed fish is let go
  await H.pier(p); await p.evaluate(() => { const X = window.__fish; X.fiStart(); X.FI.bx = window.__drive.P.x + 8; X.FI.bz = window.__drive.P.z; X.fiReelInit(); X.FI.ph = 0; X.FI.surgeT = 9; X.FI.prog = 0.999; X.FI.ten = X.FI.cwin; }); await H.tick(p, 3);   /* ph 0, no surge: the green window starts where ten is (a random phase put it out of reach ~14% of the time) */
  ok(await p.evaluate(() => { const r = window.__fish.FI.res; return r && !r.ok && /full/.test(r.t); }), 'a fish landed with a full haul is let go');
  await p.evaluate(() => window.__fish.fiStop()); await p.evaluate(() => window.__fish.fiSellAll('fish', 1, 't'));
  // rod upgrades at Bait & Tackle
  await p.evaluate(() => window.__drive.addCash(100000 - window.__drive.MONEY.v));
  const tk = await p.evaluate(() => window.__fish.FI.stalls.find(s => s.k === 'tackle')); await H.at(p, tk.x, tk.z + 1.6, 0);
  await p.keyboard.press('KeyF'); await H.tick(p, 2); ok(await p.evaluate(() => window.__fish.FI.mode === 'tackle' && window.__fish.FI.pan), 'Bait & Tackle opens');
  await H.shot(p, 'flow-tackle.png');
  const w0 = await p.evaluate(() => window.__fish.FI.hw0 = window.__fish.fiWeights({ rod: 0, wx: 'sun' }));
  await p.evaluate(() => { const b = [...document.querySelectorAll('#fiPan button')].find(b => /Graphite/.test(b.textContent)); b.click(); }); await H.tick(p, 2);
  hl = await H.haul(p); ok(hl.rod === 2 && (await H.cash(p)) === 100000 - 6000, 'buying the Graphite rod costs $6,000', [hl.rod, await H.cash(p)]);
  ok(await p.evaluate(() => { const b = [...document.querySelectorAll('#fiPan button')].find(b => /Fiberglass/.test(b.textContent)); return b.disabled; }), 'lower rods are owned (no buying down)');
  await p.evaluate(() => { const b = [...document.querySelectorAll('#fiPan button')].find(b => /Steel tank/.test(b.textContent)); b.click(); }); await H.tick(p, 2);
  ok((await H.haul(p)).tank === 1 && (await p.evaluate(() => window.__drive.OC.AIRMAX)) === 60, 'the steel tank makes the air meter 60 s');
  const w2 = await p.evaluate(() => window.__fish.fiWeights({ rod: 2, wx: 'sun' })); const share = w => (w[2] + w[3] + w[4]) / w.reduce((a, b) => a + b, 0);
  ok(share(w2) > share(w0) * 1.3, 'a better rod raises rare+ odds', [share(w0).toFixed(3), share(w2).toFixed(3)]);
  const hwv = await p.evaluate(() => { const X = window.__fish, o = window.__haul.load(); const r0 = o.rod; o.rod = 0; X.fiStart(); X.FI.bx = 1; X.FI.bz = 1; X.fiReelInit(); X.FI.fish.r = 0; const a = X.FI.hw; o.rod = 4; X.fiReelInit(); const b = X.FI.hw; o.rod = r0; X.fiStop(); return [a, b]; });
  ok(hwv[1] > hwv[0], 'a better rod widens the green window', hwv);
  await p.keyboard.press('Escape'); await H.tick(p, 2);
  // the Jobs panel: fishing and diving rows are live
  await p.evaluate(() => document.getElementById('bJobs').click()); await H.tick(p, 1);
  const rows = await p.evaluate(() => [...document.querySelectorAll('#jbL li')].map(li => [li.className, li.textContent.slice(0, 40)]));
  ok(rows[3] && rows[3][0] !== 'soon' && /Fishing · rank/.test(rows[3][1]) && rows[4] && /Salvage diving · rank/.test(rows[4][1]) && /Street racing · rank/.test(rows[5][1]), 'Jobs panel: fishing and diving rows are on (racing still drawn)', rows);
  await H.shot(p, 'flow-jobs.png'); await p.evaluate(() => window.__jobs.jbPanel(false));
  // the menu's Haul button and I
  await p.evaluate(() => document.getElementById('bHaul').click()); await H.tick(p, 1); ok((await H.F(p)).pan, 'the Haul menu button opens the panel'); await p.keyboard.press('KeyI'); await H.tick(p, 1); ok(!(await H.F(p)).pan, 'I closes it');
  await p.keyboard.press('KeyI'); await H.tick(p, 1); ok((await H.F(p)).pan, 'I opens it'); await H.shot(p, 'flow-haul.png'); await p.keyboard.press('Escape'); await H.tick(p, 1);
  // busy states: no prompt, F does nothing
  await H.pier(p); ok((await H.F(p)).act === 'fish', 'prompt back at the rail');
  const busy = [['map', 'window.__drive.toggleMap(true)', 'window.__drive.toggleMap(false)'], ['shop', 'Object.assign(window.__drive.SHOP, { on: true, s: { bin: 1 } })', 'window.__drive.SHOP.on = false'],
    ['job run', 'window.__jobs.jbLoad().run = { id: "x", j: "taxi", vr: "std", d: 500, to: [0, 0], t: 0, t0: Date.now(), par: 60 }', 'window.__jobs.jbLoad().run = null'],
    ['race entry', 'window.__race.rcLoad().ent = { rid: "r1", ro: 0, fee: 500, ti: 0, rank: 1, lk: 0, solo: 0, at: 0 }', 'window.__race.rcLoad().ent = null'],
    ['jobs panel', 'window.__jobs.jbPanel(true)', 'window.__jobs.jbPanel(false)'], ['races panel', 'window.__race.rcPanel(true)', 'window.__race.rcPanel(false)'],
    ['dead', 'window.__drive.HP.dead = 3', 'window.__drive.HP.dead = 0']];
  for (const [n, on, off] of busy) { await p.evaluate(on); await H.tick(p, 2); const a = await H.F(p), vis = await p.evaluate(() => !document.getElementById('fiP').hidden);
    await p.keyboard.press('KeyF'); await H.tick(p, 2); const b = await H.F(p); await p.evaluate(off); await H.tick(p, 2);
    ok(!a.act && !vis && b.st === 0, 'busy (' + n + '): no fishing prompt and F does nothing', [a, vis, b]); if (b.st) await p.evaluate(() => window.__fish.fiStop()); await p.evaluate(() => window.__fish.fiPanel(false)); }
  // a busy state while fishing stops it
  await H.pier(p); await p.evaluate(() => window.__fish.fiStart()); await H.tick(p, 2); await p.evaluate(() => window.__drive.toggleMap(true)); await H.tick(p, 2);
  ok((await H.F(p)).st === 0, 'opening the map puts the rod away'); await p.evaluate(() => window.__drive.toggleMap(false));
  // walking off stops fishing
  await p.evaluate(() => window.__fish.fiStart()); await H.tick(p, 2); await p.keyboard.down('KeyD'); await H.tick(p, 40); await p.keyboard.up('KeyD'); await H.tick(p, 2);
  ok((await H.F(p)).st === 0, 'walking away puts the rod away');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); ok((await p.evaluate(() => window.__fish.FI.errs)) === 0, 'no fishing frame errors');
  await br.close(); H.done();
})();
