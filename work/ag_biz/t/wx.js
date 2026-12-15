// weather and crowds: ice cream up in a heat wave, hot dogs up in fog, rain cuts both; the car wash after rain or a storm; parking up in rain (taxi surge);
// crowds (race lines, mall and casino at night, the club); the income integral follows a forced spell too
const H = require('./bh.js'), ok = H.ok, HR = H.HR;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  const R = (id, k, ms) => p.evaluate(([id, k, ms]) => { const B = window.__biz; window.__wx.wxForce(k); const r = B.bzRate0(B.BZ.defs.get(id), ms); window.__wx.wxForce(null); return r; }, [id, k, ms]);
  const t = await H.now(p), day = t - (t % 540000) + 100000, night = t - (t % 540000) + 450000;
  ok(await p.evaluate(([d, n]) => !window.__biz.bzNight(d) && window.__biz.bzNight(n), [day, night]), 'the model knows day from night on the game clock');
  const ice = {}, dog = {}; for (const k of ['sun', 'heat', 'rain', 'storm', 'fog']) { ice[k] = await R('ice_park', k, day); dog[k] = await R('dog_look', k, day); }
  ok(ice.heat > ice.sun * 1.8 && ice.rain < ice.sun * 0.4 && ice.storm < ice.rain, 'ice cream: heat x' + (ice.heat / ice.sun).toFixed(2) + ', rain x' + (ice.rain / ice.sun).toFixed(2), ice);
  ok(dog.fog > dog.sun * 1.3 && dog.rain < dog.sun && dog.storm < dog.sun && dog.heat < dog.sun, 'hot dogs: fog x' + (dog.fog / dog.sun).toFixed(2) + ', rain x' + (dog.rain / dog.sun).toFixed(2), dog);
  const dn = [await R('dog_look', 'sun', night), await R('ice_park', 'sun', night)]; ok(dn[0] > dog.sun * 0.9 && dn[1] < ice.sun * 0.8, 'at night hot dogs hold up, ice cream drops', [dn, dog.sun, ice.sun]);
  const lot = [await R('lot_mall', 'sun', day), await R('lot_mall', 'rain', day), await R('lot_mall', 'storm', day), await R('lot_mall', 'sun', night), await R('lot_race', 'sun', night)];
  ok(lot[1] > lot[0] * 1.25 && lot[2] > lot[0] * 1.25, 'parking: rain/storm (taxi surge) x' + (lot[1] / lot[0]).toFixed(2), lot);
  ok(lot[3] / lot[0] > lot[4] / (await R('lot_race', 'sun', day)), 'the casino keeps the mall lot busier at night than the Speedway lot', lot);
  const w = [await R('wash', 'sun', day), await R('wash', 'rain', day), await R('wash', 'storm', day)]; ok(w[1] < w[0] * 0.5 && w[2] < w[1], 'car wash: slow in rain and storms', w);
  // after rain: find a dry spell that follows rain or a storm on the real schedule (nothing forced)
  const ar = await p.evaluate(t => { const B = window.__biz, W = window.__wx; W.wxForce(null); let a = null, b = null;
    for (let ms = t; ms < t + 48 * 3600000 && !(a && b); ms += 120000) { const s = W.wxSpell(ms); if (B.bzNight(ms)) continue; if (s.k === 'sun' && (s.prev === 'rain' || s.prev === 'storm') && !a) a = ms; if (s.k === 'sun' && s.prev !== 'rain' && s.prev !== 'storm' && !b) b = ms; }
    const d = B.BZ.defs.get('wash'), A = a, Bm = b;   /* both by day */ return { a, b, after: B.bzAfterRain(A), not: B.bzAfterRain(Bm), ra: B.bzRate0(d, A), rb: B.bzRate0(d, Bm), wa: W.wxAt(A), wb: W.wxAt(Bm) }; }, t);
  ok(ar.after && !ar.not && ar.wa === 'sun' && ar.wb === 'sun' && ar.ra > ar.rb * 1.8, 'car wash: busier in the sun after rain ($' + Math.round(ar.ra) + '/hr) than in plain sun ($' + Math.round(ar.rb) + '/hr)', ar);
  // crowds
  const cr = await p.evaluate(([d, n]) => { const B = window.__biz, D = id => B.BZ.defs.get(id); return { parkD: B.bzCrowd(D('ice_park'), d), parkN: B.bzCrowd(D('ice_park'), n), lookD: B.bzCrowd(D('dog_look'), d), lookN: B.bzCrowd(D('dog_look'), n), north: B.bzCrowd(D('dog_beach'), d), sb: B.bzCrowd(D('ice_beach'), d), southRace: D('ice_beach').crowd.race, race: D('lot_race').crowd.race }; }, [day, night]);
  ok(cr.parkD > 1.5 && cr.lookN > cr.lookD && cr.southRace && cr.race && cr.north < cr.parkD, 'crowds: Central Park by day (race line + mall), the club near Lookout Park at night, the race finish at South Beach', cr);
  // the integral follows the weather: own two stands for an hour of heat vs an hour of sun
  await H.setCash(p, 100000); await p.evaluate(() => { window.__biz.bzBuy('ice_park'); window.__biz.bzBuy('dog_look'); });
  const I = await p.evaluate(HR => { const B = window.__biz, W = window.__wx, L = B.bzLocal(), r = {}; for (const k of ['sun', 'heat', 'rain', 'fog']) { W.wxForce(k); r[k] = [B.bzPending('ice_park', L.b.ice_park.lc + HR), B.bzPending('dog_look', L.b.dog_look.lc + HR)]; } W.wxForce('sun'); return r; }, HR);
  ok(I.heat[0] > I.sun[0] * 1.8 && I.rain[0] < I.sun[0] * 0.5 && I.fog[1] > I.sun[1] * 1.3 && I.rain[1] < I.sun[1], 'an hour of income follows the spell (ice sun ' + I.sun[0] + ' / heat ' + I.heat[0] + ' / rain ' + I.rain[0] + '; hot dogs sun ' + I.sun[1] + ' / fog ' + I.fog[1] + ')', I);
  // the income range: every business at level 3 (mid) in the sun, by day
  const mid = await p.evaluate(d => window.__biz.bizList().map(q => [q.id, Math.round(window.__biz.bzNetHr(q, 2, d))]), day);
  ok(mid.every(q => q[1] >= 400 && q[1] <= 15000), 'mid-level (3) net income per hour, sun by day: ' + mid.map(q => q.join(' $')).join(', '), mid);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
