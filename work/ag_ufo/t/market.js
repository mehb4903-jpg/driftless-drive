// the night market: closed by day, open after dark at the night's spot; offers = value x the night's price; a sale pays once (reloads too);
// a complete artifact set sold together gets x1.5 (each piece still pays once); away from the stalls nothing sells
const H = require('./uh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await p.evaluate(() => { for (const k of ['dd-haul', 'dd-ufo', 'dd-news']) localStorage.removeItem(k); }); await H.reload(p); await H.setCash(p, 1000); await H.foot(p);
  const add = () => p.evaluate(() => { const A = window.__haul.haulAdd, S = window.__ufo.UFSETS[0], ids = {};
    ids.fish = A({ k: 'fish', t: 'snapper', n: 'Copperfin Snapper · 2.0 kg', r: 1, val: 1000 }); ids.salv = A({ k: 'salvage', t: 'gold', n: 'Gold bar', r: 3, val: 12000 }); ids.photo = A({ k: 'photo', t: 'crash', n: 'Photo · Crash scene · B', r: 1, val: 500 });
    ids.set = [0, 1, 2, 3, 4].map(i => A({ k: 'ufo', t: 'relay-' + i, n: S.p[i] + ' · ' + S.n, r: i, val: 2000 + i * 1000, src: 'ufo' })); ids.dup = A({ k: 'ufo', t: 'relay-0', n: 'Antenna Lens · Grey Relay', r: 0, val: 2100 }); return ids; });
  const ids = await add();
  const nid = await p.evaluate(() => window.__ufo.nmNight(window.__vt)), sp = await p.evaluate(n => window.__ufo.nmSpotOf(n), nid), pr = await p.evaluate(n => window.__ufo.nmPrices(n), nid);
  console.log(sp.nm, JSON.stringify(pr));
  // by day: nothing
  await p.evaluate(() => window.__drive.setTod(0.5)); await H.at(p, sp.x + Math.cos(sp.yaw) * 4, sp.z + Math.sin(sp.yaw) * 4, 0); await H.tick(p, 6);
  ok(await p.evaluate(() => !window.__ufo.nmOpen() && !window.__ufo.UF.act && !(window.__ufo.NM.mesh && window.__ufo.NM.mesh.visible)), 'by day: no market, no prompt');
  ok((await p.evaluate(id => window.__ufo.nmSell(id), ids.fish)) === 0, 'by day nothing sells');
  // after dark
  await p.evaluate(() => window.__drive.setTod(0.02)); await H.tick(p, 8);
  let st = await p.evaluate(() => ({ open: window.__ufo.nmOpen(), act: window.__ufo.UF.act && window.__ufo.UF.act.k, vis: !!window.__ufo.NM.mesh && window.__ufo.NM.mesh.visible }));
  ok(st.open && st.act === 'market' && st.vis, 'after dark: the stalls stand and the prompt shows', st);
  await H.shot(p, 'market-prompt.png');
  await p.keyboard.press('KeyF'); await H.tick(p, 3); ok(await p.evaluate(() => window.__ufo.NM.pan), 'F opens the market panel');
  const pan = await p.evaluate(() => ({ t: document.getElementById('nmPan').textContent, rows: [...document.querySelectorAll('#nmPan .fiL li')].map(li => li.querySelector('span').textContent + '=' + li.querySelector('b').textContent) }));
  ok(pan.rows.length === 9 && pan.rows.some(r => r === 'Copperfin Snapper · 2.0 kg=$' + Math.round(1000 * pr.fish.m).toLocaleString('en-US')) && /Fish ×/.test(pan.t) && pan.t.includes(pr.fish.who) && /Sell the Grey Relay set/.test(pan.t), 'the panel lists each item with tonight\'s offer, the buyers and the set', pan.rows);
  await H.shot(p, 'market-panel.png');
  // one fish, by its button
  const c0 = await H.cash(p); await p.evaluate(() => { const li = [...document.querySelectorAll('#nmPan .fiL li')].find(l => /Copperfin/.test(l.textContent)); li.querySelector('button').click(); }); await H.tick(p, 2);
  const c1 = await H.cash(p); ok(c1 - c0 === Math.round(1000 * pr.fish.m), 'the fish sells at x' + pr.fish.m + ' (' + (c1 - c0) + ')', [c0, c1]);
  await H.reload(p); await p.evaluate(() => window.__drive.setTod(0.02)); await H.foot(p); await H.at(p, sp.x + Math.cos(sp.yaw) * 4, sp.z + Math.sin(sp.yaw) * 4, 0); await H.tick(p, 6);
  ok((await H.cash(p)) === c1 && (await p.evaluate(id => window.__ufo.nmSell(id), ids.fish)) === 0 && (await H.cash(p)) === c1, 'after a reload the fish neither sells again nor comes back');
  // the set, with the bonus
  const m = Math.min(5, pr.ufo.m * 1.5), want = [2000, 3000, 4000, 5000, 6000].reduce((a, v) => a + Math.round(v * m), 0);
  const c2 = await H.cash(p); const paid = await p.evaluate(() => window.__ufo.nmSellSet(0)); const c3 = await H.cash(p);
  ok(paid === want && c3 - c2 === want, 'the complete set sells together at x' + m.toFixed(2) + ' (' + paid + ')', [paid, want]);
  let hl = await H.haul(p); ok(hl.items.filter(q => q.k === 'ufo').length === 1 && hl.items.find(q => q.k === 'ufo').id === ids.dup, 'only the five set pieces went; the spare piece stays');
  ok(await p.evaluate(() => window.__ufo.ufLoad().sold[0] === 1), 'the set sale is recorded');
  ok((await p.evaluate(() => window.__ufo.nmSellSet(0))) === 0, 'an incomplete set gets no set sale');
  await H.reload(p); await p.evaluate(() => window.__drive.setTod(0.02)); await H.foot(p); await H.at(p, sp.x + Math.cos(sp.yaw) * 4, sp.z + Math.sin(sp.yaw) * 4, 0); await H.tick(p, 4);
  ok((await H.cash(p)) === c3 && (await p.evaluate(ids => ids.map(id => window.__haul.haulSellAt(id, 2, 'night')).reduce((a, b) => a + b, 0), ids.set)) === 0, 'after a reload no set piece pays again');
  // a reload in the middle of a set sale: the pieces sold so far stay sold, the rest sell (once) at the plain price
  await p.evaluate(() => { const A = window.__haul.haulAdd, S = window.__ufo.UFSETS[1]; [0, 1, 2, 3, 4].forEach(i => A({ k: 'ufo', t: 'garden-' + i, n: S.p[i], r: i, val: 4000, src: 'ufo' })); });
  const mid = await p.evaluate(() => { const U = window.__ufo, h = U.ufHeld(1), ids = [...h.values()]; window.__haul.haulSellAt(ids[0], 2, 'night'); window.__haul.haulSellAt(ids[1], 2, 'night'); return ids; });   /* two pieces paid, then the page goes */
  await H.reload(p); await p.evaluate(() => window.__drive.setTod(0.02)); await H.foot(p); await H.at(p, sp.x + Math.cos(sp.yaw) * 4, sp.z + Math.sin(sp.yaw) * 4, 0); await H.tick(p, 4);
  const c4 = await H.cash(p), again = await p.evaluate(ids => ids.slice(0, 2).map(id => window.__haul.haulSellAt(id, 2, 'night')), mid), rest = await p.evaluate(() => window.__ufo.nmSellSet(1)), all = await p.evaluate(() => window.__ufo.nmSellAll()), c5 = await H.cash(p);
  ok(again.every(v => v === 0) && rest === 0 && all > 0 && c5 - c4 === all, 'mid-sale reload: the two sold pieces never pay again; the other three sell once, without the set bonus', [again, rest, all]);
  // away from the stalls
  const id9 = await p.evaluate(() => window.__haul.haulAdd({ k: 'fish', t: 'perch', n: 'Pier Perch', r: 0, val: 80 }));
  await H.at(p, sp.x + 80, sp.z, 0); await H.tick(p, 3); ok((await p.evaluate(id => window.__ufo.nmSell(id), id9)) === 0, 'away from the stalls nothing sells');
  // the panel closes when the night ends
  await H.at(p, sp.x + Math.cos(sp.yaw) * 4, sp.z + Math.sin(sp.yaw) * 4, 0); await p.evaluate(() => window.__ufo.nmPanel(true)); await H.tick(p, 2); await p.evaluate(() => window.__drive.setTod(0.45)); await H.tick(p, 4);
  ok(await p.evaluate(() => !window.__ufo.NM.pan), 'dawn: the market panel closes');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3));
  await br.close(); H.done(); })();
