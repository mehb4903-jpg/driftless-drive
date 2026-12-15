// the HAUL contract as a later system (UFO artifacts, photos, the night market) will use it: a foreign kind survives a reload,
// lists, shows in the panel, sells once at a multiplier (with a reload between), takes once. Plus: the V114 wreck chests keep plain air drain.
const H = require('./fh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1280, height: 720 } });
  const mk = async () => { const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e))); await p.addInitScript(() => { window.__vt = 1.7e12; }); await p.goto('file://' + H.FILE); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 }); await H.start(p, 1.7e12); await p.evaluate(() => { window.__wx.wxForce('sun'); window.__drive.setAuto(false); }); return p; };
  let p = await mk(); await p.evaluate(() => localStorage.removeItem('dd-haul')); await p.close(); p = await mk();
  const id = await p.evaluate(() => window.__haul.haulAdd({ k: 'ufo', t: 'artifact', n: 'Humming shard', r: 3, val: 5000, extra: 1 }));
  ok(typeof id === 'string' && /^h[0-9a-z]+-[0-9a-z]+$/.test(id), 'haulAdd of a foreign kind returns an id', id);
  ok(await p.evaluate(() => [window.__haul.haulAdd({ k: 'UFO', t: 'a', n: 'x', val: 1 }), window.__haul.haulAdd({ k: 'ufo', t: 'A B', n: 'x', val: 1 }), window.__haul.haulAdd({ k: 'ufo', t: 'a', val: 1 }), window.__haul.haulAdd(null)].every(v => v === null)), 'bad items are refused (k a-z 2..12, t a-z0-9_- 1..24, n a string)');
  await p.close(); p = await mk();
  let it = await p.evaluate(() => window.__haul.haulList('ufo')); ok(it.length === 1 && it[0].id === id && it[0].val === 5000 && it[0].r === 3 && !('extra' in it[0]), 'it survives a reload; haulList(\'ufo\') returns it; unknown fields are dropped', it);
  ok(await p.evaluate(id => window.__haul.haulValue(window.__haul.haulList('ufo')[0]) === 5000, id), 'haulValue = its val');
  await p.evaluate(() => window.__fish.fiPanel('bag')); const row = await p.evaluate(() => document.getElementById('fiPan').textContent); ok(/Humming shard/.test(row) && p.errs.length === 0, 'the Haul panel lists it without errors');
  await p.evaluate(() => window.__fish.fiPanel(false)); await H.tick(p, 2);
  // sell at x1.5: the id is recorded before the cash; a reload in between, a retry pays nothing
  const c0 = await H.cash(p); const paid = await p.evaluate(id => window.__haul.haulSellAt(id, 1.5, 'night market'), id); ok(paid === 7500 && await H.cash(p) === c0 + 7500, 'haulSellAt(id, 1.5) pays 7500', paid);
  await p.close(); p = await mk(); const c1 = await H.cash(p);
  ok(await p.evaluate(id => window.__haul.haulSellAt(id, 1.5, 'night market'), id) === 0 && await H.cash(p) === c1 && (await p.evaluate(() => window.__haul.haulList('ufo').length)) === 0, 'after a reload the same id pays 0 and is gone');
  // take once
  const id2 = await p.evaluate(() => window.__haul.haulAdd({ k: 'photo', t: 'shot', n: 'Lighthouse at dusk', val: 800 }));
  const tk = await p.evaluate(id => window.__haul.haulTake(id), id2); ok(tk && tk.id === id2 && tk.n === 'Lighthouse at dusk', 'haulTake returns the item', tk);
  await p.close(); p = await mk();
  ok(await p.evaluate(id => window.__haul.haulTake(id) === null && window.__haul.haulSellAt(id, 1, 'x') === 0 && window.__haul.haulList().every(q => q.id !== id), id2), 'after a reload a taken id gives null, sells for 0');
  // the V114 wreck chests: no double drain near them, even at 40 m on lungs
  await p.evaluate(() => { const o = window.__haul.load(); o.tank = 0; window.__haul.save(); });
  const w = await p.evaluate(() => { const w = window.__drive.OC.wrecks.find(q => !q.lake); return { x: w.cw.x + 6, z: w.cw.z, cx: w.x + 25, cz: w.z + 25 }; });
  const drain = async (x, z) => { await H.foot(p); await H.at(p, x, z, 0); await p.evaluate(() => { const D = window.__drive; D.P.y = -40; D.OC.dive = true; }); await H.tick(p, 10); await p.evaluate(() => { window.__drive.OC.air = window.__drive.OC.AIRMAX; }); const a = await p.evaluate(() => window.__drive.OC.air); await H.tick(p, 60); const b = await p.evaluate(() => [window.__drive.OC.air, window.__drive.P.y]); await p.evaluate(() => { const D = window.__drive; D.OC.dive = false; }); return [a - b[0], b[1]]; };
  const near = await drain(w.x, w.z); ok(near[0] > 1.6 && near[0] < 2.5 && near[1] < -30, 'beside the trawler\'s chest air drains at the V124 rate (2 s in, ~2 s gone)', near);
  const far = await drain(w.cx, w.cz); ok(far[0] > 3.5 && far[0] < 4.5, '35 m away the 30 m limit applies again (~4 s gone)', far);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
