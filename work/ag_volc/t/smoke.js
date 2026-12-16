// smoke: the page boots with the volcano block (window.__volc) and no page errors; Mount Cinderback sits on a natural peak east of the city (inside the
// island, away from the city, the airfield, the road and the UFO hangar), its crown has no trees; the ground there is the base ground (groundAt unchanged);
// the Haul panel shows the volcano section; the map draws the volcano; the ticker carries the countdown; a garbage dd-volc is sanitized; presence
// gains only 'vc' and only after mining; setSite(fn) moves the eruptions (the Volcano Lair hook) and setSite(null) restores them.
const H = require('./vh'); const { ok, done } = H;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br, 'a'); const o = await H.open(br, 'o', { file: H.OLD }); await H.clearVolc(p);
  ok(await p.evaluate(() => !!(window.__volc && window.__mech && window.__gal && window.__stock)), 'the page has __volc (and the blocks before it)');
  await H.tick(p, 30, 0.1); ok(p.errs.length === 0, 'no page errors after boot', p.errs.slice(0, 3));
  const S = await p.evaluate(() => window.__volc.vcSite());
  const where = await p.evaluate(S => { const D = window.__drive, Q = window.__mall2.probe; const ufo = D.POI.find(q => q.id === 'ufo2'), air = D.POI.find(q => q.id === 'airfield');
    let higher = 0; for (let a = 0; a < 6.28; a += 0.25) for (const r of [20, 60, 120]) if (Q.terrainH(S.x + Math.cos(a) * r, S.z + Math.sin(a) * r, 5) > S.y + 0.01) higher++;
    return { x: S.x, z: S.z, y: S.y, higher, city: Math.max(Math.abs(S.x), Math.abs(S.z)) - 1200, ufo: Math.hypot(S.x - ufo.x, S.z - ufo.z), air: Math.hypot(S.x - air.x, S.z - air.z), road: Math.abs(S.x - Q.roadX(S.z)), carrier: Math.abs(Math.hypot(S.x, S.z) - 2250) }; }, S);
  ok(where.higher === 0 && where.y > 60 && where.city > 1000 && where.ufo > 1500 && where.air > 900 && where.road > 1500 && Math.abs(where.x) < 3000 && Math.abs(where.z) < 3000 && where.carrier > 250,
    'Mount Cinderback is a natural summit (' + Math.round(where.y) + ' m) at (' + Math.round(where.x) + ', ' + Math.round(where.z) + '), far from the city, airfield, road, UFO hangar and the carrier orbit', where);
  const g = await Promise.all([p, o].map(q => q.evaluate(S => { const Q = window.__mall2.probe, out = []; for (let k = 0; k < 40; k++) { const a = k * 0.7, r = (k * 37) % 300; out.push(Math.round(Q.groundAt(S.x + Math.cos(a) * r, S.z + Math.sin(a) * r, 500) * 1000)); } return out.join(','); }, S)));
  ok(g[0] === g[1], 'the ground on the volcano is the same as on v132 (groundAt, 40 samples)');
  await p.evaluate(S => { window.__drive.teleport(S.x + 60, S.z + 60, 0); }, S); await H.tick(p, 40, 0.1); await p.waitForTimeout(300); await H.tick(p, 20, 0.1);
  const trees = await p.evaluate(S => window.__volc.D.treesNear(S.x, S.z, 120), S); ok(trees === 0, 'no trees or boulders on the crown (' + trees + ' within 120 m)', trees);
  ok(await p.evaluate(() => window.__volc.VC.crown.visible), 'the crown and rim show near it');
  await p.evaluate(() => window.__haul.panel(true, 'bag')); await H.tick(p, 3); const sec = await p.evaluate(() => { const e = document.getElementById('vcSec'); return e ? e.textContent : null; });
  ok(sec && /Volcano gold/.test(sec) && /Mining permit/.test(sec) && /(next eruption|gold veins in|veins cool)/i.test(sec), 'the bag shows the volcano section', sec && sec.slice(0, 200)); await p.evaluate(() => window.__haul.panel(false)); await H.tick(p, 2);
  await p.evaluate(() => { window.__drive.toggleMap(); }); await H.tick(p, 3); await p.evaluate(() => { window.__drive.toggleMap(); }); await H.tick(p, 2); ok(p.errs.length === 0, 'the map draws', p.errs.slice(0, 2));
  const md = await p.evaluate(() => { const calls = []; const g = { beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {}, arc() {}, fillText(t) { calls.push(t); }, set font(v) {}, set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {} }; window.__volc.vcMapDraw(g, 1, true); return calls; });
  ok(md.length === 1 && /Mount Cinderback · (erupts in|ERUPTING|veins cool)/.test(md[0]), 'the map label carries the countdown: ' + md[0], md);
  ok(/^VOLCANO: (next eruption \d\d:\d\d UTC \(in |MOUNT|gold veins)/.test(await p.evaluate(() => window.__volc.vcTickerTxt())), 'the newsstand ticker line: ' + await p.evaluate(() => window.__volc.vcTickerTxt()));
  await p.evaluate(() => localStorage.setItem('dd-volc', JSON.stringify({ pm: { abcd1: 5, '<x>': 1, zz: 'a' }, ms: { abcd1: 3, abcd2: 99, abcd3: -1 }, raw: 'x', rf: 50, lots: [['v:abcd1:2', 10, 2000, 5], ['bad', 1, 1, 1]], seen: 'q', log: 'no' })));
  const Rg = await H.rd(p); ok(Object.keys(Rg.pm).length === 1 && Rg.ms.abcd1 === 3 && Object.keys(Rg.ms).length === 1 && Rg.raw === 0 && Rg.rf === 0 && Rg.lots.length === 1 && Rg.seen === 0 && Rg.log.length === 0, 'a garbage dd-volc is sanitized', Rg);
  await H.clearVolc(p); await H.tick(p, 10);
  const pres = await p.evaluate(() => Object.keys(window.__myPres || {})); ok(pres.length > 5 && !pres.includes('vc') && (await p.evaluate(() => window.__presKeys)) <= 49, 'no vc in presence before mining (' + pres.length + ' keys)', pres);
  const ss = await p.evaluate(() => { const V = window.__volc; V.setSite(() => ({ x: 500, z: 500, y: 20, r: 10, h: () => 20 })); const a = V.vcSite(), e = V.vcCur(Date.now()), f = V.vcFlows(e).veins[0]; V.setSite(null); const b = V.vcSite(); return [a.x, a.z, a.ext, Math.hypot(f.x - 500, f.z - 500) < 400, b.x !== 500 && !b.ext]; });
  ok(ss[0] === 500 && ss[1] === 500 && ss[2] && ss[3] && ss[4], 'setSite(fn) moves the eruptions and veins (the Volcano Lair hook); setSite(null) restores Mount Cinderback', ss);
  ok(p.errs.length === 0 && o.errs.length === 0, 'no page errors', p.errs.concat(o.errs).slice(0, 3)); await br.close(); done(); })().catch(e => { console.error(e); process.exit(1); });
