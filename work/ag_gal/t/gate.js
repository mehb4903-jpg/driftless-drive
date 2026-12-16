// gating: the hold opens only with an undug treasure map (all four fragments), diving rank 10, a salvage permit for that storm, and in a galleon storm.
// Each missing piece: the chest prompt is locked and says why, pressing only toasts it, gnOpen refuses, no money moves, the map stays. The permit is sold
// only when you could use it (rank, a map or an open hold, a claim you could open), once per storm, and is not refunded. After the Mother Lode: the
// weekly hoard wants a fresh map, 72 h after your last claim opened, once a week.
const H = require('./gh'); const { ok, done } = H;
const st = p => p.evaluate(() => { const G = window.__gal; return { act: G.GN.act && Object.assign({}, G.GN.act), maps: window.__haul.haulList('map').length, R: G.gnRd(), cash: window.__drive.MONEY.v }; });
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearGal(p);
  const w = await H.nextWin(p, H.VT0), w2 = await H.nextWin(p, w.b), wk = 7 * 864e5;
  /* rank 5, a map, cash */
  await H.prep(p, { rep: 300, cash: 200000 }); await H.inStorm(p, w);
  let pr = await p.evaluate(() => window.__gal.gnPermit()); ok(!pr.ok && /rank 10/.test(pr.why) && (await H.cash(p)) === 200000, 'rank 5: the permit is not sold (' + pr.why + ')', pr);
  await H.atChest(p, 1); await H.tick(p, 2); let s = await st(p); ok(s.act && /rank 10/.test(s.act.off) && /locked/i.test(s.act.t), 'rank 5: the chest prompt is locked and says why', s.act);
  await p.evaluate(() => window.__gal.gnDo()); await H.tick(p, 3); ok(!(await p.evaluate(() => window.__gal.GN.pry)) && /rank 10/.test(await p.evaluate(() => document.getElementById('toast').textContent)), 'pressing it only toasts the reason');
  let r = await p.evaluate(() => window.__gal.gnOpen(1)); ok(!r.ok && /rank/.test(r.why), 'gnOpen refuses (rank)', r);
  /* rank 10, no map */
  await p.evaluate(() => { const J = window.__jobs, o = J.jbLoad(); o.rep.diving = 1000; J.jbSave(); for (const m of window.__haul.haulList('map')) window.__haul.haulTake(m.id); });
  pr = await p.evaluate(() => window.__gal.gnPermit()); ok(!pr.ok && /treasure map/.test(pr.why) && (await H.cash(p)) === 200000, 'rank 10 without a map: no permit (' + pr.why + ')', pr);
  await p.evaluate(() => { const F = window.__fish, h = F.haulLoad(); h.frags = 3; F.haulSave(); });
  await p.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(p, 3); const sec = await p.evaluate(() => document.getElementById('gnSec').textContent); await p.evaluate(() => window.__haul.panel(false));
  ok(/Treasure map: none yet/.test(sec) && /3\/4/.test(sec) && /Diving rank 10\/10: yes/.test(sec), 'the section lists what is missing (map: 3/4 fragments; rank 10 yes)', sec);
  await p.evaluate(() => window.__fish.fiFrag('test')); s = await st(p); ok(s.maps === 1, 'the fourth fragment makes a map');
  /* no permit */
  await H.atChest(p, 1); await H.tick(p, 2); s = await st(p); ok(s.act && /permit/.test(s.act.off), 'with a map but no permit: locked (' + (s.act && s.act.off) + ')', s.act);
  r = await p.evaluate(() => window.__gal.gnOpen(1)); ok(!r.ok && /permit/.test(r.why) && (await st(p)).maps === 1, 'gnOpen refuses without a permit; the map stays', r);
  /* outside the storm: nothing to see, nothing to open; the permit sold now is for the next storm */
  await H.setT(p, w.b + 60000); await H.tick(p, 3); s = await st(p); ok(!s.act && !(await p.evaluate(() => window.__gal.GN.mesh.visible)), 'after the storm: no prompt, no galleon');
  r = await p.evaluate(() => window.__gal.gnOpen(1)); ok(!r.ok && /only shows in a galleon storm/.test(r.why), 'gnOpen refuses outside a storm', r);
  pr = await p.evaluate(() => window.__gal.gnPermit()); s = await st(p); ok(pr.ok && pr.w.id === w2.id && s.cash === 175000 && s.R.paid.includes('p:' + w2.id) && s.R.fee === 25000, 'the permit bought between storms is for the next one (' + $id(w2) + ', $25,000)', pr);
  pr = await p.evaluate(() => window.__gal.gnPermit()); ok(!pr.ok && /hold the permit/.test(pr.why) && (await H.cash(p)) === 175000, 'a second permit for the same storm is refused', pr);
  /* in that storm: open */
  await H.inStorm(p, w2); const a = await H.pry(p, 1); s = await st(p); ok(a.carry && a.carry.ii[0] === 1 && s.R.cl && s.R.cl.id === 'F' && s.maps === 0 && s.R.mu.length === 1, 'in the storm with all three: the chest opens, the Mother Lode claim opens, the chart is spent', [a, s.R]);
  await H.surface(p); s = await st(p); ok(s.cash === 175000 + 60000, 'banked $60,000 on surfacing', s.cash);
  /* the next storm without a permit: locked even with the hold open */
  const w3 = await H.nextWin(p, w2.b); await H.inStorm(p, w3); await H.atChest(p, 2); await H.tick(p, 2); s = await st(p); ok(s.act && /permit/.test(s.act.off), 'next storm, hold open, no permit: locked', s.act);
  pr = await p.evaluate(() => window.__gal.gnPermit()); ok(pr.ok, 'with the hold open the permit is sold without a map'); 
  /* finish the Mother Lode (ledger), then the weekly hoard */
  await p.evaluate(() => { const G = window.__gal, R = G.gnRd(); for (const i of [0, 2, 3, 4, 5]) R.paid.push('c:F:' + i); R.done.push('F'); R.cl = null; G.gnWr(R); });
  const w4 = await H.nextWin(p, w3.b); await H.setT(p, w4.a - 120000); await H.prep(p, { maps: 1 }); pr = await p.evaluate(() => window.__gal.gnPermit()); ok(!pr.ok && /settling/.test(pr.why), 'after the Mother Lode: the weekly hoard waits 72 h after the last claim opened (' + pr.why + ')', pr);
  let t = await p.evaluate(() => window.__gal.gnRd().last) + 72 * 3600000; let w5 = await H.nextWin(p, t); await H.setT(p, w5.a - 60000);
  await p.evaluate(() => { for (const m of window.__haul.haulList('map')) window.__haul.haulTake(m.id); }); pr = await p.evaluate(() => window.__gal.gnPermit()); ok(!pr.ok && /treasure map/.test(pr.why), '72 h on, without a map: it wants a fresh map', pr);
  await H.prep(p, { maps: 1 }); pr = await p.evaluate(() => window.__gal.gnPermit()); ok(pr.ok, 'with a fresh map the permit for the weekly hoard is sold', pr); await H.inStorm(p, w5);
  const b = await H.pry(p, 3); s = await st(p); const W = 'W' + await p.evaluate(t => window.__gal.gnWk(t), w5.a); ok(b.carry && s.R.cl && s.R.cl.id === W && s.maps === 0, 'the weekly hoard opens (' + W + ') with the fresh map', s.R.cl);
  const c0 = s.cash; await H.surface(p); ok((await H.cash(p)) === c0 + 25000, 'a weekly chest pays $25,000');
  await p.evaluate(W => { const G = window.__gal, R = G.gnRd(); for (const i of [0, 1, 2, 4, 5]) R.paid.push('c:' + W + ':' + i); R.done.push(W); R.cl = null; G.gnWr(R); }, W); await H.prep(p, { maps: 1 });
  let w6 = await H.nextWin(p, w5.b + 73 * 3600000);
  const sameWk = await p.evaluate(([a, b]) => window.__gal.gnWk(a) === window.__gal.gnWk(b), [w6.a, w5.a]);
  if (sameWk) { await H.setT(p, w6.a - 60000); pr = await p.evaluate(() => window.__gal.gnPermit()); ok(!pr.ok && /this week/.test(pr.why), 'one weekly hoard a week (' + pr.why + ')', pr); }
  else ok(true, 'one weekly hoard a week (no second storm left in that week to try)');
  const nw = await p.evaluate(t => (window.__gal.gnWk(t) + 1) * window.__gal.GNWK + window.__gal.GNW0, w5.a); const w7 = await H.nextWin(p, nw); await H.setT(p, w7.a - 60000);
  pr = await p.evaluate(() => window.__gal.gnPermit()); ok(pr.ok, 'the next week: the hoard is back', pr);
  /* low cash */
  await H.setCash(p, 1000); const w8 = await H.nextWin(p, w7.b); await H.setT(p, w8.a - 60000); pr = await p.evaluate(() => window.__gal.gnPermit()); ok(!pr.ok && /not enough cash/.test(pr.why) && (await H.cash(p)) === 1000, 'not enough cash: refused', pr);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
function $id(w) { return w.id; }
