// mine flow. While the lava is hot there is no vein prompt and vcMine is refused. Without a permit the vein prompt says so and F opens the Haul panel.
// The permit costs $15,000. Hold F at a vein by hand: about 5 s, then it pays the vein's yield at that moment (ledger mask, raw gold, lot) once; letting go
// at 3 s pays nothing and holding again finishes it. A mined vein shows no prompt and refuses. With the lunar drill out it takes 2.5 s; in the Starhull
// Crawler 1.5 s from 10 m; in a road car the prompt says get out. Later veins pay less (the yield decays). After mining, presence carries vc = [eruption,
// mask]; a second player sees "1 got here first" and still mines and is paid from the schedule (a fake peer claiming every vein changes nothing).
const H = require('./vh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const W = new H.Q(br); const p = await W.add('a'); await H.clearVolc(p); await H.setCash(p, 100000); await H.foot(p);
  const e = await H.nextE(p, H.VT0 + 3600000);
  /* hot lava */
  await H.setT(p, e.a + 60000); await H.tick(p, 2); await p.evaluate(id => { const V = window.__volc, R = V.vcRd(); R.pm[id] = Date.now(); V.vcWr(R); }, e.id);
  await H.atVein(p, 0); let a = await p.evaluate(() => window.__volc.VC.act); let r = await p.evaluate(() => window.__volc.vcMine(0)); await H.settle(p);
  ok(!a && !r.ok && /still hot/.test(r.why), 'while the lava is hot: no vein prompt, mining refused (' + r.why + ')', [a, r]);
  await H.clearVolc(p);
  /* no permit */
  await H.inField(p, e, 8 * 60000, false); await H.atVein(p, 0); a = await p.evaluate(() => window.__volc.VC.act); const t0 = await p.evaluate(() => document.getElementById('vcP').textContent);
  ok(a && a.off && /permit/.test(a.off) && /permit needed/i.test(t0), 'no permit: the prompt says so (' + t0 + ')', a);
  await H.key(p, 'KeyF'); await H.tick(p, 3); await p.waitForTimeout(100); ok(await p.evaluate(() => window.__fish.FI.pan && !!document.getElementById('vcSec')), 'F at the vein opens the Haul panel at the volcano section');
  await p.evaluate(() => window.__haul.panel(false)); await H.tick(p, 2);
  r = await p.evaluate(() => window.__volc.vcMine(0)); await H.settle(p); ok(!r.ok && /permit/.test(r.why), 'vcMine without a permit is refused', r);
  const c0 = await H.cash(p); r = await p.evaluate(() => window.__volc.vcPermit()); await H.settle(p); ok(r.ok && (await H.cash(p)) === c0 - 15000 && (await H.rd(p)).pm[e.id], 'the permit costs $15,000', r);
  /* by hand, with a real F hold; letting go early pays nothing */
  await H.atVein(p, 0); await p.evaluate(() => { document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true, cancelable: true })); });
  for (let k = 0; k < 45; k++) { await H.tick(p, 1, 1 / 15); await p.evaluate(() => { const D = window.__drive, V = window.__volc, v = V.vcFlows(V.vcPhase(Date.now()).e).veins[0]; D.P.x = v.x + 1.2; D.P.z = v.z; D.P.vx = D.P.vz = 0; }); }
  const mid = await p.evaluate(() => [window.__volc.VC.mt, document.getElementById('vcP').textContent, document.getElementById('vcHud').hidden]);
  await p.evaluate(() => { document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', key: 'f', bubbles: true })); }); await H.tick(p, 15, 1 / 15); const c1 = await H.cash(p);
  ok(mid[0] > 0.5 && mid[0] < 0.7 && /Mining the gold vein… \d+%/.test(mid[1]) && mid[2] && c1 === c0 - 15000, 'holding F 3 s by hand: ' + Math.round(mid[0] * 100) + '% (' + mid[1] + '); let go: nothing paid', mid);
  const tool = await p.evaluate(() => [window.__volc.vcTool(), window.__volc.vcHoldT()]); ok(tool[0] === 'hand' && tool[1] === 5, 'by hand: 5 s', tool);
  const want = await p.evaluate(() => { const V = window.__volc; return V.vcYield(V.vcPhase(Date.now()).e, 0, Date.now()); });
  let m = await H.mine(p, 0, 2.6, 'key'); const c2 = await H.cash(p); let R = await H.rd(p);
  ok(m.r && m.r.ok && Math.abs(m.r.pay - want.pay) <= want.pay * 0.02 && c2 === c1 + m.r.pay && R.ms[e.id] === 1 && R.raw === m.r.oz && R.lots.length === 1 && R.lots[0][0] === 'v:' + e.id + ':0' && R.won === m.r.pay,
    'holding F again finishes it: vein 1 pays ' + (m.r && m.r.pay) + ' (' + (m.r && m.r.oz / 10) + ' oz); ledger mask, raw gold and the lot recorded', [m.r, want, R.ms]);
  ok(/Gold! /.test(await p.evaluate(() => document.getElementById('toast').textContent)), 'a toast says so');
  await H.atVein(p, 0); a = await p.evaluate(() => window.__volc.VC.act); r = await p.evaluate(() => window.__volc.vcMine(0)); await H.settle(p);
  ok(!a && !r.ok && /already/.test(r.why) && (await H.cash(p)) === c2, 'a mined vein: no prompt, refused', [a, r]);
  /* the drill */
  await p.evaluate(() => { const D = window.__drive; D.MINE.own = true; D.MINE.tool = true; }); await H.atVein(p, 1); await p.evaluate(() => { window.__drive.MINE.tool = true; });
  const td = await p.evaluate(() => [window.__volc.vcTool(), window.__volc.vcHoldT()]); m = await H.mine(p, 1, 2.75); ok(td[0] === 'drill' && td[1] === 2.5 && m.r && m.r.ok && m.r.i === 1, 'with the lunar drill out: 2.5 s (vein 2 paid ' + (m.r && m.r.pay) + ')', [td, m.r]);
  await p.evaluate(() => { window.__drive.MINE.tool = false; });
  /* a road car: get out */
  await p.evaluate(() => { const D = window.__drive; D.setCar(1); }); await H.tick(p, 3); await H.atVein(p, 2); a = await p.evaluate(() => window.__volc.VC.act);
  ok(a && a.off && /get out/.test(a.off), 'in a road car the prompt says get out', a);
  /* the crawler, 8 m off */
  await p.evaluate(() => { const D = window.__drive, M = window.__mech; D.unlock(M.CWCAR.id); D.setCar(M.CWI); }); await H.tick(p, 4); await H.atVein(p, 2, 8);
  const tc = await p.evaluate(() => [window.__volc.vcTool(), window.__volc.vcHoldT(), !!window.__volc.VC.act]);
  await p.evaluate(() => { window.__volc.VC.kHold = true; }); for (let k = 0; k < 26; k++) { await H.tick(p, 1, 1 / 15); await p.evaluate(() => { const D = window.__drive, V = window.__volc, v = V.vcFlows(V.vcPhase(Date.now()).e).veins[2]; D.P.x = v.x + 8; D.P.z = v.z; D.P.vx = D.P.vz = 0; }); }
  await p.waitForTimeout(150); await H.tick(p, 2); await p.evaluate(() => { window.__volc.VC.kHold = false; }); R = await H.rd(p);
  ok(tc[0] === 'crawler' && tc[1] === 1.5 && tc[2] && (R.ms[e.id] & 4), 'in the Starhull Crawler, 8 m off: 1.5 s (vein 3 paid)', [tc, R.ms]);
  await p.evaluate(() => { const D = window.__drive; D.getOut(true); }); await H.foot(p);
  /* later veins pay less */
  await H.setT(p, e.a + 7 * 60000 + 60 * 60000); await H.tick(p, 2); const w2 = await p.evaluate(() => { const V = window.__volc, ev = V.vcPhase(Date.now()).e, v = V.vcFlows(ev).veins[3]; return { now: V.vcYield(ev, 3, Date.now()).pay, fresh: v.oz * 200 }; });
  m = await H.mine(p, 3, 6); ok(m.r && m.r.ok && m.r.pay < w2.fresh * 0.45 && Math.abs(m.r.pay - w2.now) <= w2.fresh * 0.02, 'an hour later vein 4 pays ' + (m.r && m.r.pay) + ' of a fresh ' + w2.fresh, [m.r, w2]);
  /* presence and a second player */
  await W.step(4); const pr = await p.evaluate(() => window.__myPres.vc); R = await H.rd(p); ok(Array.isArray(pr) && pr[0] === e.k % 1000000 && pr[1] === R.ms[e.id] && JSON.stringify({ vc: pr }).length - 2 <= 40, 'presence vc = ' + JSON.stringify(pr) + ' (' + (JSON.stringify({ vc: pr }).length - 2) + ' B)', pr);
  const b = await W.add('b'); await H.clearVolc(b); await H.foot(b); for (const x of W.P) await H.setT(x, e.a + 7 * 60000 + 61 * 60000); await W.step(6, 0.1);
  await b.evaluate(id => { const V = window.__volc, R = V.vcRd(); R.pm[id] = Date.now(); V.vcWr(R); }, e.id); await H.atVein(b, 0); await W.step(3, 0.1); await H.atVein(b, 0);
  const ba = await b.evaluate(() => window.__volc.VC.act); ok(ba && ba.pn === 1 && /1 got here first/.test(await b.evaluate(() => document.getElementById('vcP').textContent)), 'B at vein 1 sees "1 got here first" (from A\'s presence)', ba);
  await b.evaluate(() => { const r = window.__drive.NET.rem.values().next().value; r.pres = Object.assign({}, r.pres, { vc: [r.pres.vc[0], 63] }); });
  const by = await b.evaluate(() => { const V = window.__volc; return V.vcYield(V.vcPhase(Date.now()).e, 0, Date.now()).pay; }); const cb = await H.cash(b); m = await H.mine(b, 0, 6);
  ok(m.r && m.r.ok && Math.abs(m.r.pay - by) <= by * 0.02 && (await H.cash(b)) === cb + m.r.pay, 'B mines vein 1 and is paid from the schedule ($' + (m.r && m.r.pay) + '); a peer claiming every vein changes nothing', m.r);
  const bad = await b.evaluate(() => { const V = window.__volc, e = V.vcPhase(Date.now()).e, r = window.__drive.NET.rem.values().next().value, keep = r.pres.vc, out = [];
    for (const v of [[e.k % 1e6, 64], [e.k % 1e6, -1], [e.k % 1e6, 1.5], 'x', [1, 2, 3], [e.k % 1e6 + 1, 1], null, { a: 1 }]) { r.pres = Object.assign({}, r.pres, { vc: v }); out.push(V.vcPeerN(e, 0)); } r.pres.vc = keep; return out; });
  ok(bad.every(n => n === 0), 'malformed or foreign vc presence is ignored', bad);
  const errs = W.errs(); ok(errs.length === 0, 'no page errors', errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
