// solo: one player at the Downtown Dash start line races three NPCs: prompt, F opens the panel, Start pays the fee (recorded first), 20 s lobby,
// grid lock (held still), green light, checkpoints in order, the finish, the purse paid once (podium × rank), rep, results screen, history.
const H = require('./rh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br, { room: 'so' }); await H.start(p); await H.prep(p, 100000);
  await H.toStart(p, 0); await H.tick(p, 2);
  const pr = await p.evaluate(() => ({ act: window.__race.RC.act, txt: document.getElementById('rcP').textContent, vis: !document.getElementById('rcP').hidden }));
  ok(pr.vis && pr.act && pr.act.ro === 0 && /Downtown Dash/.test(pr.txt) && /\(F\)/.test(pr.txt), 'the race prompt shows at the start line, with F', pr);
  await p.keyboard.press('KeyF'); await H.tick(p, 1);
  const pan = await p.evaluate(() => ({ on: !document.getElementById('rcPan').hidden, btns: [...document.querySelectorAll('#rcPan button')].map(b => b.textContent + (b.disabled ? '[x]' : '')), auto: window.__jobs.autoOn() }));
  ok(pan.on && pan.btns.some(t => /^Start race · \$2,000$/.test(t)), 'F opens the race panel with Start race · $2,000', pan.btns);
  ok(!pan.auto, 'F did not turn auto-drive on');
  const c0 = (await H.st(p)).cash;
  await p.evaluate(() => { [...document.querySelectorAll('#rcPan button')].find(b => /^Start race/.test(b.textContent)).click(); });
  let s = await H.st(p); ok(s.ent && s.ent.fee === 2000 && s.ent.lk === 0 && s.cash === c0 - 2000, 'the fee is taken and the entry saved', { ent: s.ent, d: s.cash - c0 });
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('dd-race')).ent); ok(saved && saved.rid === s.ent.rid, 'dd-race holds the entry before the start');
  ok(s.T[0].host === 'me' && s.T[0].ph === 0 && s.T[0].ent.length === 1, 'we host the lobby', s.T[0]);
  await p.keyboard.press('Escape'); await H.tick(p, 1);
  // lobby: 20 s; the grid locks at 3 s with the NPCs
  await H.tick(p, 175, 0.1); s = await H.st(p); ok(s.T[0].lk === 1 && s.T[0].npc === 1 && s.ent.lk === 1 && s.ent.solo === 1, 'the grid locks with NPCs (solo)', s.T[0]);
  const g0 = await p.evaluate(() => [window.__drive.P.x, window.__drive.P.z]);
  await p.keyboard.down('KeyW'); await H.tick(p, 10, 0.1); await p.keyboard.up('KeyW');
  const g1 = await p.evaluate(() => [window.__drive.P.x, window.__drive.P.z, document.getElementById('rcCd').textContent, !document.getElementById('rcCd').hidden]);
  ok(Math.hypot(g1[0] - g0[0], g1[1] - g0[1]) < 0.5 && g1[3], 'held on the grid during the countdown (' + g1[2] + ')', [g0, g1]);
  await H.tick(p, 20, 0.1); s = await H.st(p); ok(s.T[0].ph === 1 && s.me.go, 'green light', s.T[0]);
  await p.evaluate(() => { window.__race.RC.auto = 30; });
  let hudSeen = ''; for (let i = 0; i < 90; i++) { await H.tick(p, 10, 0.1); if (i === 10) { hudSeen = await p.evaluate(() => document.getElementById('rcHt').textContent); await H.shot(p, 'solo-racing.png'); } s = await H.st(p); if (s.res) break; }
  ok(/^P\d\/4/.test(hudSeen), 'the HUD shows the position out of 4: ' + hudSeen);
  console.log('me', JSON.stringify(s.me), 'res', JSON.stringify(s.T[0].res));

  const d = s.done.find(q => q[0] === s.paid[s.paid.length - 1].slice(2));
  ok(s.res && !s.ent && s.paid.some(k => k.startsWith('e:')), 'the race settles, the results screen is up and the entry is closed', { res: s.res, ent: s.ent });
  const pos = s.T[0].res.findIndex(q => q[0] === s.id), exp = pos >= 0 && pos < 3 ? Math.round(2000 * [1.6, 0.9, 0.4][pos]) : 0;
  ok(s.T[0].res.length === 4 && s.cash === c0 - 2000 + exp, 'paid the purse for P' + (pos + 1) + ' once: ' + exp, { cash: s.cash - c0, res: s.T[0].res });
  ok(s.rep === (pos === 0 ? 25 : pos < 3 ? 15 : 10), 'racing rep added to dd-jobs: ' + s.rep);
  const nm = await p.evaluate(() => [...document.querySelectorAll('#rcRl li')].map(l => l.textContent)); ok(nm.length === 4, 'the results list has 4 rows', nm);
  ok(Object.keys(s.hist).length === 4 && Object.values(s.hist).every(h => h[1] === 1), 'win history counts the 4 racers', s.hist);
  await H.shot(p, 'solo-results.png');
  await H.tick(p, 30, 0.1); const s2 = await H.st(p); ok(s2.cash === s.cash, 'no second payment');
  await p.keyboard.press('Escape'); ok(await p.evaluate(() => document.getElementById('rcRes').hidden), 'Esc closes the results');
  // the jobs panel lists racing with a rank now
  await p.evaluate(() => window.__race.jbPanel(true)); const rows = await p.evaluate(() => [...document.querySelectorAll('#jbL li')].map(l => l.textContent + '|' + l.className));
  ok(rows.length === 6 && /Street racing · rank 1/.test(rows[5]) && !/Coming soon/.test(rows[5]) && rows.filter(t => /Coming soon/.test(t)).length === 3, 'the Jobs panel: racing has a rank, the other three still say Coming soon', rows);
  await H.shot(p, 'solo-jobs-panel.png'); await p.evaluate(() => window.__race.jbPanel(false));
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
