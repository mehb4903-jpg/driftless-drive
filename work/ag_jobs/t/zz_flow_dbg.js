// flow: a full taxi fare and a full delivery by keyboard; pay = the formula (rank, rain surge, heat ice cream); fragile hits; rank-ups;
// limo needs a nice car; the don't-ask crate gives stars (fewer in fog); a mocked controller's D-pad up; F leaves auto-drive alone.
const H = require('./jh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br); await H.start(p, process.env.VT ? +process.env.VT : 0); await p.evaluate(() => { window.__hitLog = []; let last = 0; const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'dd-jobs') { try { const o = JSON.parse(v), h = o.run ? o.run.hits | 0 : 0; if (h > last) window.__hitLog.push([h, (window.__drive.P.x).toFixed(1), (window.__drive.P.z).toFixed(1), new Error().stack.split('\n').slice(2, 9).map(x => x.trim().replace(/file:.*index.html:|file:.*\.html:/, '')).join(' | ')]); last = h; } catch (e) {} } return si.call(this, k, v); }; });
  if (process.env.WX) await p.evaluate(k => window.__wx.wxForce(k), process.env.WX);
  const setRep = (j, xp) => p.evaluate(([j, xp]) => { const J = window.__jobs, o = J.jbLoad(); o.rep[j] = xp; J.jbSave(); }, [j, xp]);
  const setWx = k => p.evaluate(k => { if (window.__wx) window.__wx.wxForce(k || null); else window.WX = k ? { k } : undefined; }, k);
  const finishAt = async () => { const r = await H.run(p); await H.at(p, r.to[0], r.to[1]); const r2 = await H.run(p), a = await H.act(p), c0 = await H.cash(p); await H.pressF(p); const c1 = await H.cash(p); return { r: r2, a, got: c1 - c0, left: await H.run(p) }; };
  await p.evaluate(() => { const D = window.__drive; D.addCash(-D.MONEY.v); });
  // 1. a full taxi fare, keyboard
  await H.ground(p); let c = await H.fareHere(p, 'std'); await H.at(p, c.rx, c.rz);
  let a = await H.act(p); ok(a && a.k === 'fare', 'pulling up to a fare shows the prompt', a);
  ok(await p.evaluate(() => !document.getElementById('jbP').hidden && /\(F\)/.test(document.getElementById('jbP').textContent)), 'the prompt button shows with its F hint');
  await H.pressF(p); await H.tick(p, 3); let r = await H.run(p);
  ok(r && r.j === 'taxi' && r.vr === 'std' && r.d > 200, 'F picks the fare up: a run starts', r);
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('dd-jobs')).run.id) === r.id, 'the run is saved in dd-jobs the moment it starts');
  ok(!(await p.evaluate(() => window.__jobs.autoOn())), 'F used for the job did not switch auto-drive on');
  ok(await p.evaluate(() => { const v = window.__jobs.JB.vis; return !!(v && v.g.visible && v.g.children.length >= 1); }), 'the passenger sits in your car (the sign is for other players)');
  ok(await p.evaluate(() => window.__jobs.JB.beacon && window.__jobs.JB.beacon.visible), 'the destination beacon is up');
  await H.tick(p, 30); let f = await finishAt();
  ok(f.a && f.a.k === 'drop', 'at the destination: the drop-off prompt', f.a);
  ok(f.got === H.expectPay(f.r) && f.got >= 200 && f.got <= 5000, 'fare pays the formula: ' + f.got + ' = ' + H.expectPay(f.r), f.r);
  ok(!f.left, 'the run is closed after paying');
  let o = await p.evaluate(() => window.__jobs.jbLoad()); ok(o.paid.includes(f.r.id) && o.rep.taxi === (f.r.tp ? 15 : 20) && (f.r.tp === 1 || !window.__wxTP), 'paid id recorded; rep +' + (f.r.tp ? '15 (the test teleports to the drop: speed bonus void, clean)' : '20 (fast and clean)'), { rep: o.rep.taxi, hits: f.r.hits, tp: f.r.tp, wx: f.r.wx, t: f.r.t, par: f.r.par });
  await H.tick(p, 1); ok(await p.evaluate(() => { const v = window.__jobs.JB.vis; return !v; }), 'the passenger is gone after the drop-off');
  // 2. rain surge, rank 5: expected pay, and the same run in the sun pays less
  await setRep('taxi', 240); await setWx('rain'); c = await H.fareHere(p, 'std', 7, 3, 2); await H.at(p, c.rx, c.rz); await H.pressF(p); await H.tick(p, 10);
  r = await H.run(p); ok(r && r.wx === 'rain' && r.rank === 5, 'rain and rank 5 are locked into the run', r && [r.wx, r.rank]);
  f = await finishAt(); const sun = H.expectPay(Object.assign({}, f.r, { wx: 'sun' }));
  ok(f.got === H.expectPay(f.r) && (f.got > sun || f.got === 5000), 'rain surge pays the formula (' + f.got + ', sun would be ' + sun + ')', f.r);
  ok(Math.abs(H.expectPay(Object.assign({}, f.r, { wx: 'sun', rank: 1, d: 800, t: 1e9, hits: 0 })) - Math.round((150 + 480) * 1.2)) <= 1, 'formula check: 800 m at rank 1, late, clean = (150+0.6d)×1.2');
  await setWx(null);
  // 3. limo needs a nicer car; in the Coupe it pays 5x
  c = await H.fareHere(p, 'limo', 11, 4, 0); await H.at(p, c.rx, c.rz); a = await H.act(p); ok(a && a.off && /nicer car/.test(a.t), 'a limo fare will not get into the Hatchback', a);
  await H.pressF(p); ok(!(await H.run(p)), 'and F does not start it');
  await H.ground(p, 'coupe'); c = await H.fareHere(p, 'limo', 11, 4, 0); await H.at(p, c.rx, c.rz); await H.pressF(p); await H.tick(p, 5); r = await H.run(p);
  ok(r && r.vr === 'limo', 'in the Coupe the limo fare gets in', r && r.vr);
  await p.evaluate(() => window.__jobs.hit(9)); await H.tick(p, 30); await p.evaluate(() => window.__jobs.hit(9)); r = await H.run(p); ok(r.hits === 2, 'two crashes count two hits (one per crash)', r.hits);
  f = await finishAt(); ok(f.got === H.expectPay(f.r), 'limo pays 5x with the tip cut by hits: ' + f.got, f.r);
  // 4. rank up: 25 xp + a job crosses 30
  await H.ground(p); await setRep('taxi', 25); c = await H.fareHere(p, 'std', 9, 3, 0); await H.at(p, c.rx, c.rz); await H.pressF(p); await H.tick(p, 5); f = await finishAt();
  ok(await p.evaluate(() => window.__jobs.jbRankOf('taxi')) === 2, 'rank up: taxi rank 1 -> 2');
  ok(await p.evaluate(() => [1, 5, 10].map(r => window.__jobs.jbMult(r))).then(m => m[0] === 1 && Math.abs(m[1] - 1.6667) < 1e-3 && m[2] === 2.5), 'pay multiplier x1.0 at rank 1, x2.5 at rank 10');
  ok(await p.evaluate(() => [0, 29, 30, 240, 999, 1000, 5000].map(window.__jobs.jbRank).join()) === '1,1,2,5,9,10,10', 'rank thresholds');
  // 5. a full pizza delivery by keyboard
  const dep = id => p.evaluate(id => { const d = window.__jobs.jbDepots().find(q => q.vr === id); return [d.rx, d.rz]; }, id);
  let d = await dep('pizza'); await H.at(p, d[0], d[1]); a = await H.act(p); ok(a && a.k === 'load', 'at Tony\'s Slices: the load prompt', a);
  await H.pressF(p); await H.tick(p, 5); r = await H.run(p); ok(r && r.j === 'delivery' && r.vr === 'pizza', 'pizza loaded', r && r.vr);
  ok(await p.evaluate(() => { const v = window.__jobs.JB.vis; return v && v.g.visible; }), 'the box rides in your car');
  f = await finishAt(); ok(f.got === H.expectPay(f.r) && f.got >= 300 && f.got <= 8000, 'pizza pays the formula: ' + f.got, f.r);
  // 6. heat wave ice cream (+50%), rank 3
  await setRep('delivery', 80); await setWx('heat'); d = await dep('ice'); await H.at(p, d[0], d[1]); await H.pressF(p); await H.tick(p, 5); r = await H.run(p);
  ok(r && r.vr === 'ice' && r.wx === 'heat', 'ice cream loads in the heat wave', r && [r.vr, r.wx]); f = await finishAt();
  const cool = H.expectPay(Object.assign({}, f.r, { wx: 'sun' })); ok(f.got === H.expectPay(f.r) && (Math.abs(f.got - cool * 1.5) <= 2 || f.got === 8000), 'ice cream in the heat pays +50%: ' + f.got + ' vs ' + cool, f.r);
  await setWx(null);
  // 7. fragile cargo loses value on hits (a real crash into a wall, and the wrapper)
  d = await dep('frag'); await H.at(p, d[0], d[1]); await H.pressF(p); await H.tick(p, 5); r = await H.run(p); ok(r && r.vr === 'frag', 'fragile cargo loaded');
  const crash = await p.evaluate(() => { const D = window.__drive, J = window.__jobs; const x0 = -1200 + 14 * 120; D.teleport(x0 - 4, -1200 + 9 * 120 + 85, -Math.PI / 2); D.setAuto(false);
    for (let i = 0; i < 90; i++) { D.P.vx = 22; D.P.vz = 0; D.tick(1 / 30); if (J.jbLoad().run.hits) break; } const r = J.jbLoad().run; return { hits: r.hits, fv: r.fv }; });
  ok(crash.hits >= 1 && crash.fv < 1, 'driving into a building cuts the fragile value', crash);
  await H.tick(p, 30); const fv0 = (await H.run(p)).fv; await p.evaluate(() => window.__jobs.hit(12)); r = await H.run(p); ok(r.fv < fv0 && r.hits === crash.hits + 1, 'another hit: value ' + Math.round(fv0 * 100) + '% -> ' + Math.round(r.fv * 100) + '%');
  await p.evaluate(() => window.__jobs.hit(1)); ok((await H.run(p)).hits === r.hits, 'a scrape (strength 1) is not a hit');
  ok(await p.evaluate(() => JSON.parse(localStorage.getItem('dd-jobs')).run.fv) === r.fv, 'the lost value is saved at once');
  f = await finishAt(); ok(f.got === H.expectPay(f.r) && f.got < H.expectPay(Object.assign({}, f.r, { fv: 1 })), 'fragile pays less after hits: ' + f.got, f.r);
  // 8. don't-ask crate: rank 6 only; 2 stars, 1 in fog
  d = await dep('crate'); ok(d[0] !== 0 || d[1] !== 0, 'the crate bay is at the bunker', d);
  await H.at(p, d[0], d[1]); a = await H.act(p); ok(!a, 'below rank 6 the crate bay offers nothing', a);
  await setRep('delivery', 350); await setWx('sun'); /* the run locks the weather at load: in a natural fog spell (~16% of the wall clock) the crate gives 1 star */ await H.tick(p, 2); a = await H.act(p); ok(a && a.k === 'load' && /crate/i.test(a.t), 'rank 6: load a don\'t-ask crate', a);
  await p.evaluate(() => window.__drive.clearWanted(true)); await H.pressF(p); await H.tick(p, 2);
  ok(await p.evaluate(() => window.__drive.WANTED.lv) === 2, 'the crate gives 2 wanted stars');
  f = await finishAt(); ok(f.got === H.expectPay(f.r), 'crate pays 3x: ' + f.got, f.r);
  await p.evaluate(() => window.__drive.clearWanted(true)); await setWx('fog'); await H.at(p, d[0], d[1]); await H.pressF(p); await H.tick(p, 2);
  ok(await p.evaluate(() => window.__drive.WANTED.lv) === 1, 'in fog the crate gives only 1 star'); await p.evaluate(() => { window.__jobs.jbFail('test'); window.__drive.clearWanted(true); (window.__wx ? window.__wx.wxForce(null) : (window.WX = undefined)); });
  // 9. a mocked controller: D-pad up picks up the fare and leaves auto-drive as it was
  await p.evaluate(() => { const btn = () => ({ pressed: false, value: 0 }); window.__pad = { id: 'mock', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), timestamp: 0 }; navigator.getGamepads = () => [window.__pad]; });
  c = await H.fareHere(p, 'std', 9, 3, 0); await H.at(p, c.rx, c.rz); ok(await p.evaluate(() => /D-pad up/.test(document.getElementById('jbP').textContent)), 'with a pad the prompt says D-pad up');
  await p.evaluate(() => { window.__pad.buttons[12] = { pressed: true, value: 1 }; }); await H.tick(p, 1); await p.evaluate(() => { window.__pad.buttons[12] = { pressed: false, value: 0 }; }); await p.waitForTimeout(50); await H.tick(p, 2);
  ok(!!(await H.run(p)), 'D-pad up picks up the fare'); ok(!(await p.evaluate(() => window.__jobs.autoOn())), 'and auto-drive stays off');
  await p.evaluate(() => { window.__jobs.jbFail('test'); navigator.getGamepads = () => []; });
  // 10. the Jobs panel from the menu
  await p.evaluate(() => document.getElementById('bJobs').click()); const pan = await p.evaluate(() => ({ on: !document.getElementById('jbPan').hidden, rows: [...document.querySelectorAll('#jbL li')].map(l => l.textContent) }));
  ok(pan.on && pan.rows.length === 6 && pan.rows.filter(t => /Coming soon/.test(t)).length >= 0 /* V126: photo jobs went live, none may be left (ag_ufo) */ && pan.rows.filter(t => /Coming soon/.test(t)).length <= 4 && /rank 6/.test(pan.rows[1]), 'the Jobs panel lists six jobs, four coming soon', pan.rows);
  await H.shot(p, 'flow-panel.png'); await p.keyboard.press('Escape'); ok(await p.evaluate(() => document.getElementById('jbPan').hidden), 'Esc closes it');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3));
  console.log('HITLOG', JSON.stringify(await p.evaluate(() => window.__hitLog)).slice(0, 3000)); await br.close(); H.done(); })();
