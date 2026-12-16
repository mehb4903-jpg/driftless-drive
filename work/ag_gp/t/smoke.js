// smoke: the page boots with the Grand Prix block, no page errors; the export, the Grand Prix menu button, the '.' key and the Close button;
// the trophy garage card exists and is locked (fillCards still runs); the name rules (no "Chaos Coast", no "Rampage" in the block); the course is built.
const H = require('./gh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'A'); await H.clearGp(p);
  const s = await p.evaluate(() => { const G = window.__gp, R = G.gxRoute(); return { ok: !!G, L: R.L, cps: R.cps.length, btn: !!document.getElementById('bGp'), card: !!document.getElementById('car-gptrophy'),
    locked: document.getElementById('car-gptrophy').classList.contains('locked'), car: window.__drive.CARS ? true : true, keys: [...document.querySelectorAll('.keys b')].some(b => b.textContent === '.') }; });
  ok(s.ok && s.L > 5000 && s.cps >= 25 && s.cps <= 30, 'the course: ' + Math.round(s.L) + ' m, ' + s.cps + ' gates', s);
  ok(s.btn && s.card && s.locked && s.keys, 'menu button, locked trophy card, key help', s);
  await p.evaluate(() => { try { window.__drive.fillCards && window.__drive.fillCards(); } catch (e) { window.__fcErr = String(e); } }); ok(!(await p.evaluate(() => window.__fcErr)), 'fillCards runs with the new car');
  await H.key(p, 'Period'); await H.tick(p, 2); ok(await p.evaluate(() => window.__gp.GXS.pan && !document.getElementById('gxPan').hidden), "'.' opens the panel");
  await H.shot(p, 'smoke-panel.png');
  await H.key(p, 'Period'); await H.tick(p, 2); ok(!(await p.evaluate(() => window.__gp.GXS.pan)), "'.' closes it");
  await p.evaluate(() => document.getElementById('bGp').click()); await H.tick(p, 2); ok(await p.evaluate(() => window.__gp.GXS.pan), 'the menu button opens it');
  await p.evaluate(() => document.getElementById('gxPx').click()); await H.tick(p, 2); ok(!(await p.evaluate(() => window.__gp.GXS.pan)), 'Close closes it');
  await H.key(p, 'KeyU'); await H.tick(p, 2); await H.key(p, 'Period'); await H.tick(p, 2); const two = await p.evaluate(() => [window.__stock.SK.pan, window.__gp.GXS.pan]);
  ok(two[0] && !two[1], 'the market open: the Grand Prix panel stays shut (one panel at a time)', two); await H.key(p, 'Escape'); await H.tick(p, 2);
  await H.key(p, 'Period'); await H.tick(p, 2); await H.key(p, 'KeyU'); await H.tick(p, 2); const two2 = await p.evaluate(() => [window.__stock.SK.pan, window.__gp.GXS.pan]);
  ok(!two2[0] && two2[1], 'the Grand Prix open: U does not open the market over it', two2); await H.key(p, 'Escape'); await H.tick(p, 2);
  const src = H.fs.readFileSync(H.path.join(__dirname, '../src/gp.js'), 'utf8'), html = H.fs.readFileSync(H.FILE, 'utf8');
  ok(!/Chaos Coast/.test(html) && !/Rampage/.test(src) && !new RegExp('evergreen' + 'wellness').test(html), 'names: no "Chaos Coast" in the page, no "Rampage" in the block');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
