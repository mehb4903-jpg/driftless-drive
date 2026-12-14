// two players (mock room): b sees a's emote, pet, haircut, tattoo, paint finish and horn; presence stays small; vt still arrives; safe scan marks b's safe
const { World, place } = require('../tools/harness');
const res = []; const ok = (name, cond, info) => { res.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); console.log(res[res.length - 1]); };
(async () => {
  const w = await new World().start();
  try {
    await w.add('a'); await w.add('b'); await w.step(10);
    await w.ev('a', () => { const D = window.__drive, M = D.MLS; M.emo = [1, 2, 3, 4, 5, 6, 7]; M.hairOwn = [1, 2, 3, 4, 5, 6]; M.hair = 2; M.hcOwn = [4]; M.hc = 4; M.tatOwn = [2]; M.tat = 2; M.pets = [1, 2, 3, 4, 5]; M.pet = 1; M.hornOwn = [1, 2, 3, 4, 5, 6]; M.horn = 4; M.paintOwn = [1, 2, 3, 4, 5, 6, 7]; M.paint = { coupe: 6, hatch: 6, pickup: 6, drift: 6 };
      D.FIT.hat = 'none'; D.FIT.jacket = null; D.addCash(9e8); });
    const X = await w.ev('a', () => window.__drive.MALLI.x), Z = await w.ev('a', () => window.__drive.MALLI.z);
    for (const n of ['a', 'b']) await w.ev(n, () => { const D = window.__drive; if (!D.foot()) D.toggleFoot(); D.mallGo(true); });
    await w.step(3); await place(w, 'a', X - 26, Z + 40, 0); await place(w, 'b', X - 26, Z + 34, Math.PI); await w.step(20);
    await w.ev('a', () => window.__drive.msEmote(3)); await w.step(10);
    const seen = await w.ev('b', () => { const D = window.__drive, r = [...D.NET.rem.values()][0]; const m = r.mesh; return { em: r.msEm && r.msEm.id, k: m.userData.msK, parts: (m.userData.msP || []).length, pet: (() => { const o = [...D.MLR.pets.entries()].find(([k]) => k !== 'me'); return o && { vis: o[1].m.visible, pet: o[1].pet, d: Math.hypot(o[1].x - r.pos.x, o[1].z - r.pos.z) }; })(), torso: m.userData.rig.torso.rotation.y }; });
    ok('b sees a dance', seen.em === 3, seen); ok('b sees a\'s afro in pink and the sleeve tattoo', seen.k === '2:4:2' && seen.parts === 3, seen); ok('b sees a\'s dog next to a', seen.pet && seen.pet.vis && seen.pet.pet === 1 && seen.pet.d < 3.5, seen.pet);
    const pa = await w.ev('a', () => JSON.parse(window.__lastPres)); ok('presence has ms and vt', Array.isArray(pa.ms) && !!pa.vt, [pa.ms, !!pa.vt]);
    /* worst case: every field maxed, plus vt at its worst */
    const sz = await w.ev('a', () => { const D = window.__drive, o = JSON.parse(window.__lastPres); o.ms = [7, 999, 5, 6, 7, 4, 7, 6, 999]; const id = 'x'.repeat(16), rid = 'y'.repeat(40); o.vt = { i: id, h: 'pent', d: 63, c: 1799999999999, p: [0, 1, 2, 3].map(() => [id, rid, 999999999999, 9]), k: [id, rid, 1] }; return { all: JSON.stringify(o).length, ms: JSON.stringify(o.ms).length + 5, keys: Object.keys(o).length }; });
    ok('presence: ms worst case <= 40 B, the whole presence well under 4 KiB, keys < 64', sz.ms <= 40 && sz.all < 3000 && sz.keys < 64, sz);
    /* a validated field: rubbish from a peer is ignored */
    ok('msOk rejects rubbish', await w.ev('b', () => { const D = window.__drive; return D.msOk([1, 2]) === null && D.msOk([99, 0, 0, 0, 0, 0, 0, 0, 0]) === null && D.msOk(['x', 0, 0, 0, 0, 0, 0, 0, 0]) === null && D.msOk({}) === null && !!D.msOk([1, 2, 3, 4, 5, 4, 6, 5, 7]); }));
    /* in cars outside: the paint finish and the horn */
    for (const n of ['a', 'b']) { await w.ev(n, () => { const D = window.__drive; D.mallGo(false); }); await w.step(5); await w.ev(n, () => { const D = window.__drive; D.setCar(1); }); }
    await w.step(5); await w.ev('a', () => { const D = window.__drive; D.teleport(0, 300, 0); }); await w.ev('b', () => { const D = window.__drive; D.teleport(6, 300, 0); }); await w.step(20);
    const fin = await w.ev('b', () => { const D = window.__drive, r = [...D.NET.rem.values()][0]; let n = 0; r.mesh.traverse(o => { if (o.userData.msPaint) n++; }); return { foot: r.car.foot, n, f: r.mesh.userData.msF }; }); ok('b sees a\'s neon-glow paint', !fin.foot && fin.n > 0 && String(fin.f).startsWith('6'), fin);
    await w.ev('b', () => { window.__hs = 0; const D = window.__drive; }); const hs0 = await w.ev('b', () => [...window.__drive.NET.rem.values()][0].msHS);
    await w.ev('a', () => window.__drive.msHorn()); await w.step(5); const hs1 = await w.ev('b', () => [...window.__drive.NET.rem.values()][0].msHS); ok('b hears a\'s horn (seq seen once)', hs1 === hs0 + 1, [hs0, hs1]);
    /* the safe scan sees b's safe */
    await w.ev('a', () => { const D = window.__drive; D.mallGo(true); }); await w.step(5); await w.ev('a', () => { const D = window.__drive; if (!D.foot()) D.toggleFoot(); }); await w.step(3);
    const sc = await w.ev('a', () => { const D = window.__drive; const r = D.msStock(D.SHOPDEF[17], 'Scans').find(q => q.name === 'Safe scan'); const c = D.MONEY.v; r.buy(); return { n: D.MLR.marks.filter(m => m.kind === 'safe').length, paid: c - D.MONEY.v, label: D.MLR.marks.map(m => m.label) }; });
    const bs = await w.ev('b', () => { const s = window.__drive.vkMySpot(); return [s.x, s.z]; }); const as = await w.ev('a', () => window.__drive.MLR.marks.filter(m => m.kind === 'safe').map(m => [m.x, m.z]));
    ok('intel: safe scan marks the other player\'s safe ($2,500)', sc.n === 1 && sc.paid === 2500 && as[0][0] === bs[0] && as[0][1] === bs[1], [sc, bs]);
    ok('intel: marks are not saved', await w.ev('a', () => !/marks/.test(localStorage.getItem('dd-mall2'))));
    ok('no page errors', w.errors.length === 0, w.errors.slice(0, 3));
  } catch (e) { console.error(e); ok('ran', false, String(e)); }
  await w.end(); console.log(res.filter(r => r.startsWith('PASS')).length + '/' + res.length + ' passed'); process.exit(res.every(r => r.startsWith('PASS')) ? 0 : 1);
})();
