// start-screen smoke in solo (no room) and with each graphics setting: no page errors, frames run, vault works offline
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const FILE = process.env.FILE || (console.error('set FILE'), process.exit(2)), THREE = fs.readFileSync(path.join(__dirname, 'tools/three.min.js'));
(async () => { const b = await chromium.launch(); const out = []; let bad = 0;
  for (const gfx of ['light', 'classic', 'ultra']) {
    const ctx = await b.newContext({ viewport: { width: 960, height: 600 } }); await ctx.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
    await ctx.addInitScript(g => { try { localStorage.setItem('dd-gfx', g); } catch (e) {} }, gfx);
    const p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + FILE); await p.waitForFunction(() => window.__drive && window.__drive.tick, null, { timeout: 120000 });
    const r = await p.evaluate(() => { const D = window.__drive; document.getElementById('go').click(); for (let i = 0; i < 30; i++) D.tick(1 / 30); D.draw(); return { room: !!D.NET.room, errs: D.VK.errs, act: D.vkHomeId() }; });
    await p.waitForTimeout(1500); const line = gfx + ' solo: ' + JSON.stringify(r) + ' pageerrors=' + JSON.stringify(errs); out.push(line); console.log(line); if (errs.length || r.errs) bad++; await ctx.close(); }
  await b.close(); console.log(bad ? 'FAIL' : 'ALL PASS'); fs.writeFileSync(__dirname + '/t_modes.out.txt', out.join('\n') + '\n'); process.exit(bad ? 1 : 0); })();
