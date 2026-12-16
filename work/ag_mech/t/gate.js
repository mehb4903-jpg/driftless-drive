// gating: assembly needs five pieces of ONE set held now (not the 'ever completed' mask), at the hangar, with the $60,000 fee; four pieces, the wrong
// place, too little cash or a crawler already waiting are refused and change nothing. A good assembly takes exactly the five pieces (cheapest complete
// set first), the fee once, and writes the spent ids. The night market sale waits for dark. Keep: base unlock('crawler'), the Garage card opens, one
// crawler kept at a time. The spent pieces cannot be sold at the night market (haulSellAt) or counted as a set (ufHeld), even from an older dd-haul.
const H = require('./mk'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); await H.clearMech(p); await H.setCash(p, 500000); await H.foot(p);
  const as = async () => { const r = await p.evaluate(() => window.__mech.cwAssemble()); await H.settle(p); return r; };
  const st = () => p.evaluate(() => ({ cash: window.__drive.MONEY.v, ufo: window.__haul.haulList('ufo').length, mk: window.__mech.cwRd().mk, used: window.__mech.cwRd().used.length }));
  /* no set, at the hangar */
  await H.atSite(p); let r = await as(); ok(!r.ok && /complete artifact set/.test(r.why), 'no artifacts: refused (' + r.why + ')', r);
  await H.giveSet(p, 3, 4); r = await as(); let s = await st(); ok(!r.ok && s.cash === 500000 && s.ufo === 4 && !s.mk, 'four pilot pieces: refused, nothing changed', [r, s]);
  /* the whole pilot set, away from the hangar */
  await p.evaluate(() => window.__haul.haulAdd({ k: 'ufo', t: 'pilot-4', n: 'Locket', r: 4, val: 43200, sd: 9, src: 'ufo' })); await H.at(p, 0, 300, 0); r = await as(); s = await st();
  ok(!r.ok && /hangar/.test(r.why) && s.cash === 500000 && s.ufo === 5, 'a full set away from the hangar: refused', [r, s]);
  /* too little cash */
  await H.atSite(p); await H.setCash(p, 59999); r = await as(); s = await st(); ok(!r.ok && /not enough cash/.test(r.why) && s.cash === 59999 && s.ufo === 5 && !s.mk, 'too little cash for the fee: refused', [r, s]);
  /* the relay set too: the cheapest complete set goes first */
  await H.setCash(p, 500000); const relay = await H.giveSet(p, 0); r = await as(); s = await st(); const R1 = await H.rd(p);
  ok(r.ok && r.set === 0 && s.cash === 440000 && s.ufo === 5 && s.mk && s.mk.st === 'built' && relay.every(id => R1.used.includes(id)) && R1.paid.includes('a:' + r.id), 'assembly: the cheapest complete set (Grey Relay) is spent, $60,000 once, the ids are in the ledger', [r, s]);
  r = await as(); s = await st(); ok(!r.ok && /waiting for your decision/.test(r.why) && s.cash === 440000 && s.ufo === 5, 'a second assembly while a crawler waits: refused', [r, s]);
  /* night market by day */
  await H.night(p, false); r = await p.evaluate(() => window.__mech.cwSell('nm')); await H.settle(p); ok(!r.ok && /after dark/.test(r.why), 'the night-market buyer waits for dark', r);
  /* keep */
  r = await p.evaluate(() => window.__mech.cwKeep()); await H.settle(p); const k = await p.evaluate(() => [window.__drive.UNL.crawler, document.getElementById('car-crawler').classList.contains('locked'), window.__mech.cwRd().mk.st]);
  ok(r.ok && k[0] && !k[1] && k[2] === 'kept' && (await H.cash(p)) === 440000, 'keep: unlock(crawler), the Garage card opens, no money moves', [r, k]);
  r = await p.evaluate(() => window.__mech.cwSell('gov')); await H.settle(p); ok(!r.ok && (await H.cash(p)) === 440000, 'a kept crawler cannot be sold', r);
  /* the pilot set: a second crawler; it cannot be kept too */
  r = await as(); ok(r.ok && r.set === 3, 'a second crawler from the pilot set', r); r = await p.evaluate(() => window.__mech.cwKeep()); await H.settle(p); ok(!r.ok && /already keep/.test(r.why), 'one crawler kept at a time: the second must be sold', r);
  /* the spent pieces */
  const spent = (await H.rd(p)).used; const sell = await p.evaluate(ids => { const H = window.__haul; window.__fish.FI.rec = null; const h = window.__fish.haulLoad(); for (const id of ids) if (!h.items.some(q => q.id === id)) h.items.push({ id, k: 'ufo', t: 'relay-' + ids.indexOf(id) % 5, n: 'x', r: 1, val: 2000, at: 0 });
    return [H.haulSellAt(ids[0], 2, 'night'), window.__mech.ufHeld(0).size, window.__mech.cwSetFor()]; }, spent);
  ok(sell[0] === 0 && sell[1] === 0 && sell[2] < 0, 'spent pieces back in the haul: not sold again (0), not a set, not a crawler', sell);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
