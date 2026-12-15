// artifacts: each drop is claimed once per player (a reload cannot claim it again; another player claims their own copy), into the HAUL as k 'ufo';
// a full haul refuses; set completion is saved (and survives selling); the beam lifts traffic away
const H = require('./uh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const a = await H.open(br), b = await H.open(br);
  for (const p of [a, b]) await p.evaluate(() => { localStorage.removeItem('dd-haul'); localStorage.removeItem('dd-ufo'); window.__fish.FI.rec = null; window.__ufo.UF.rec = null; });
  const e = await H.nextEv(a, H.VT0); const d0 = e.drops[0];
  // before the drop time: nothing to claim
  await H.setT(a, d0.t - 4000); await H.foot(a); await H.at(a, d0.x, d0.z, 0); await H.tick(a, 4);
  ok((await H.haul(a)).items.length === 0, 'no pickup before it drops');
  await H.setT(a, d0.t + 4000); await H.tick(a, 6); let hl = await H.haul(a);
  const it = hl.items.find(q => q.k === 'ufo'); ok(!!it && it.t === ['relay', 'garden', 'hull', 'pilot'][d0.s] + '-' + d0.p && it.val === d0.v && it.src === 'ufo' && it.sd === e.k, 'walking onto it claims it into the haul (k ufo, set-piece, value, event id)', it);
  ok(await a.evaluate(k => window.__ufo.ufLoad().got.includes(k), e.k + ':0'), 'the claim key is saved');
  await H.tick(a, 10); ok((await H.haul(a)).items.filter(q => q.k === 'ufo').length === 1, 'standing on the spot does not claim it twice');
  await H.shot(a, 'pickup-claimed.png');
  // sell it, reload: it never comes back
  await H.reload(a, d0.t + 6000); await H.foot(a); await H.at(a, d0.x + 8, d0.z, 0); await H.at(a, d0.x, d0.z, 0); await H.tick(a, 6);
  ok((await H.haul(a)).items.filter(q => q.k === 'ufo').length === 1, 'after a reload the same drop is not claimed again');
  ok((await a.evaluate(([k]) => { const U = window.__ufo; return U.ufClaim(U.ufEvent(k), U.ufEvent(k).drops[0]); }, [e.k])) === null, 'ufClaim refuses a claimed drop');
  // the other player (own storage) claims their own copy of the same drop
  await H.setT(b, d0.t + 4000); await H.foot(b); await H.at(b, d0.x, d0.z, 0); await H.tick(b, 6);
  const ib = (await H.haul(b)).items.find(q => q.k === 'ufo'); ok(!!ib && ib.t === it.t && ib.val === it.val, 'the second player gets the same artifact', ib);
  // the drops render (visible pickups) and claimed ones vanish
  const vis = await a.evaluate(() => window.__ufo.UF.box.count); ok(vis >= 1, 'pickups and the saucer lights render', vis);
  // all the event's drops, by walking to each
  for (const d of e.drops.slice(1)) { await H.setT(a, Math.max(d.t + 3000, d0.t + 7000)); await H.at(a, d.x, d.z, 0); await H.tick(a, 4); }
  hl = await H.haul(a); ok(hl.items.filter(q => q.k === 'ufo').length === e.drops.length, 'every drop of the event claimed once (' + e.drops.length + ')', hl.items.length);
  // after the keep window: the site is gone
  await H.setT(a, e.a + 15 * 60000 + 1000); await H.tick(a, 3); ok(await a.evaluate(() => !window.__ufo.UF.ev), 'the site closes 15 min after the event starts');
  // sets: complete one by claiming from crafted events (find events whose drops hold the missing pieces) - here by ufClaim on drops of later events
  await a.evaluate(() => { localStorage.removeItem('dd-haul'); window.__fish.FI.rec = null; });
  const r = await a.evaluate(k0 => { const U = window.__ufo, got = new Set(), log = []; for (let k = k0 + 1; k < k0 + 400 && got.size < 5; k++) { const e = U.ufEvent(k); for (const d of e.drops) if (d.s === 0 && !got.has(d.p)) { const id = U.ufClaim(e, d); if (id) { got.add(d.p); log.push(k + ':' + d.i); } } }
    return { n: got.size, sets: U.ufSets(), rec: U.ufLoad() }; }, e.k);
  ok(r.n === 5 && r.sets[0].full && r.sets[0].done && r.sets[0].times === 1 && r.sets[0].seen === 31, 'five Grey Relay pieces: the set is complete and saved', r.sets[0]);
  const sv = await a.evaluate(() => JSON.parse(localStorage.getItem('dd-ufo'))); ok(sv.done & 1 && sv.seen[0] === 31 && sv.cmp[0] === 1, 'dd-ufo records the completion (done mask, pieces seen, times)', sv);
  // selling the pieces keeps the record
  await a.evaluate(() => { for (const it of window.__haul.haulList('ufo')) window.__haul.haulSellAt(it.id, 1, 'test'); });
  await H.reload(a); const s2 = await a.evaluate(() => window.__ufo.ufSets()[0]); ok(s2.done && s2.seen === 31 && s2.held === 0, 'after selling and a reload the set stays recorded as completed', s2);
  // a full haul refuses (and does not mark the drop claimed)
  await a.evaluate(() => { for (let i = 0; i < 24; i++) window.__haul.haulAdd({ k: 'fish', t: 'perch', n: 'Pier Perch', r: 0, val: 60 }); });
  const full = await a.evaluate(k => { const U = window.__ufo, e = U.ufEvent(k + 500), id = U.ufClaim(e, e.drops[0]); return [id, U.ufLoad().got.includes(e.k + ':0')]; }, e.k);
  ok(full[0] === null && !full[1], 'a full haul: no claim, the drop stays claimable', full);
  // abduction: a traffic car under the beam floats up and is gone
  await a.evaluate(() => { localStorage.removeItem('dd-haul'); window.__fish.FI.rec = null; });
  const e2 = await H.nextEv(a, e.a + 20 * 60000); await H.setT(a, e2.a + 20000); await H.at(a, e2.x + 40, e2.z, Math.PI / 2); await H.tick(a, 4);
  const lift = await a.evaluate(() => { const U = window.__ufo, D = window.__drive, sp = U.ufSaucer(U.UF.ev, window.__vt), L = D.npcs || []; return { sp, n: L.length }; });
  if (lift.n) {
    const res = await a.evaluate(() => { const U = window.__ufo, D = window.__drive, sp = U.ufSaucer(U.UF.ev, window.__vt); const n = D.npcs.find(q => q.live && q.mode === 0 && !q.pup); if (!n) return { none: 1 };
      n.x = sp.x + 3; n.wz = sp.z + 2; n.y = sp.g; n.z = n.wz; U.UF.liftT = 0; U.UF.liftN = 0; U.ufAbduct(0.1, U.UF.ev, sp); const lifted = !!n.ufL; window.__n = n; return { lifted, y0: n.y }; });
    await H.tick(a, 30); await H.shot(a, 'pickup-abduct.png');
    const r2 = await a.evaluate(() => { const n = window.__n; return { y: n.y, mode: n.mode, live: n.live, ufL: !!n.ufL }; }); for (let i = 0; i < 12 && (await a.evaluate(() => window.__n.live)); i++) await H.tick(a, 30);
    const r3 = await a.evaluate(() => ({ live: window.__n.live, vis: window.__n.mesh.visible }));
    ok(res.lifted && (r2.y > res.y0 + 3 || !r2.live) && !r3.live && !r3.vis, 'a car under the beam is lifted into the saucer and gone', [res, r2, r3]);
  } else ok(false, 'traffic exists to test abduction', lift);
  ok(a.errs.length === 0 && b.errs.length === 0, 'no page errors', a.errs.concat(b.errs).slice(0, 3));
  await br.close(); H.done(); })();
