// merged: on a build merged with the weather agent (FILE), the jobs read the real WX: rain surges a fare, heat boosts ice cream, fog softens crates.
const H = require('./jh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br); await H.start(p);
  ok(await p.evaluate(() => !!window.__wx), 'the weather block is in this build'); if (!(await p.evaluate(() => !!window.__wx))) { await br.close(); return H.done(); }
  const force = async k => { await p.evaluate(k => window.__wx.wxForce(k), k); await H.tick(p, 3); return p.evaluate(() => window.__wx.WX.k); };
  await H.ground(p); ok(await force('rain') === 'rain', 'weather forced to rain');
  const c = await H.fareHere(p, 'std'); await H.at(p, c.rx, c.rz); await H.pressF(p); await H.tick(p, 3); let r = await H.run(p);
  ok(r && r.wx === 'rain', 'the fare picks up the real rain', r && r.wx); await H.at(p, r.to[0], r.to[1]); const s = await H.run(p), c0 = await H.cash(p); await H.pressF(p);
  ok(await H.cash(p) - c0 === H.expectPay(s) && H.expectPay(s) > H.expectPay(Object.assign({}, s, { wx: 'sun' })), 'rain surge paid');
  ok(await force('fog') === 'fog', 'weather forced to fog'); await p.evaluate(() => { const J = window.__jobs, o = J.jbLoad(); o.rep.delivery = 350; J.jbSave(); window.__drive.clearWanted(true); });
  const d = await p.evaluate(() => { const q = window.__jobs.jbDepots().find(x => x.vr === 'crate'); return [q.rx, q.rz]; }); await H.at(p, d[0], d[1]); await H.pressF(p); await H.tick(p, 2);
  ok(await p.evaluate(() => window.__drive.WANTED.lv) === 1, 'fog: the crate gives 1 star');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
