// the less travelled paths: every photo subject kind turns up and grades (wanted, a downed player, a race finish, a rare catch); Keep with a full haul
// refuses and keeps the card; the set bonus on the best night is paid as quoted (no clamp below x3); abductions take only cruising traffic, and the
// lifted cars go back into the traffic pool
const H = require('./uh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await p.evaluate(() => { for (const k of ['dd-haul', 'dd-ufo', 'dd-news']) localStorage.removeItem(k); window.__ufo.NW.rec = null; window.__fish.FI.rec = null; window.__ufo.UF.rec = null; window.__drive.setTod(0.5); });
  await H.foot(p); await H.at(p, -1800, 900, 0); await p.evaluate(() => { window.__drive.AIM.pitch = 0; }); await H.tick(p, 3);
  // ── subjects ──
  const sj = await p.evaluate(() => { const D = window.__drive, U = window.__ufo, c = D.cam(), f = new (c.position.constructor)(); c.getWorldDirection(f); const g = D.groundAt;
    const ahead = d => { const x = c.position.x + f.x * d, z = c.position.z + f.z * d; return { x, z, y: g(x, z, D.P.y + 20) }; }, out = {};
    // remote players: one wanted (2 stars), one downed
    const a = ahead(25), b = ahead(18), fake = (id, pres, q) => ({ id, init: true, pres, pred: { x: q.x, y: q.y, z: q.z }, mesh: { visible: true }, car: { foot: true } });
    D.NET.rem.set('zzw', fake('zzw', { wl: [2, 0] }, a)); D.NET.rem.set('zzd', fake('zzd', { w: 1 }, b));
    try { const L = U.nwSubjects(); out.wanted = L.find(q => q.k === 'wanted'); out.down = L.find(q => q.k === 'crash' && /^x/.test(q.sk)); out.gw = out.wanted && U.nwGrade(out.wanted); out.best = (U.nwBest() || {}).q; } finally { D.NET.rem.delete('zzw'); D.NET.rem.delete('zzd'); }
    // a race: an NPC at the finish line while racing
    const X = window.__race, T = X.RC.T[0], R = X.RCR[T.ro], fin = R.cps[R.cps.length - 1], s0 = T.s, n0 = X.RC.npcs;
    T.s = { rid: 'zr1', e: 0, hb: 0, ph: 1, tl: 0, el: 30, ti: 0, sd: 1, ent: [], lk: 0, npc: 1, nn: [], np: [], res: null }; X.RC.npcs = [{ k: 0, i: 0, s: fin.s - 10, lat: 0, v: 30 }];
    try { const L = U.nwSubjects(); out.race = L.find(q => q.k === 'race'); } finally { T.s = s0; X.RC.npcs = n0; }
    return JSON.parse(JSON.stringify(out)); });
  ok(sj.wanted && sj.wanted.m === 1.4 && sj.gw && sj.gw.sc > 0.5 && sj.best && sj.best.k === 'wanted', 'a remote player with 2 stars is a wanted subject (x1.4), in frame it grades and is the best shot', sj);
  ok(sj.down && sj.down.m === 1.2, 'a downed remote player is a crash scene', sj.down);
  ok(sj.race && sj.race.sk === 'rzr1', 'a racer near the finish while racing is a race subject', sj.race);
  // a rare catch through the fishing block's own landing
  const fs = await p.evaluate(() => { const F = window.__fish.FI, U = window.__ufo; F.fish = { sp: { id: 'snapper', n: 'Copperfin Snapper' }, kg: 3.1, r: 3, val: 2400 }; U.fiLanded(true); F.st = 0; F.res = null;
    const q = U.nwSubjects().find(q => q.k === 'fish'); return { q, tr: U.UF.trophy }; });
  ok(fs.q && fs.q.m === 1.5 && /^f/.test(fs.q.sk), 'landing an epic fish makes you a rare-catch subject for a minute (x1.5)', fs);
  await H.setT(p, H.VT0 + 61000); await H.tick(p, 2); ok(!(await p.evaluate(() => window.__ufo.nwSubjects().some(q => q.k === 'fish'))), 'after 60 s the trophy shot is gone');
  // ── Keep with a full haul ──
  await p.evaluate(() => { const A = window.__haul.haulAdd; while (window.__haul.load().items.length < 24) A({ k: 'fish', t: 'perch', n: 'Pier Perch', r: 0, val: 60 }); });
  const kp = await p.evaluate(() => { const U = window.__ufo, D = window.__drive, c = D.cam(), f = new (c.position.constructor)(); c.getWorldDirection(f);
    U.UF.sub.push({ k: 'crash', sk: 'cfull1', x: c.position.x + f.x * 15, y: c.position.y + f.y * 15, z: c.position.z + f.z * 15, m: 1 }); U.nwCam(true); const pd = U.nwShoot(); const id = U.nwKeep(); const o = U.nwLoad();
    const r = { pd: !!pd, id, pend: !!o.pend, shot: o.shot.includes('cfull1'), card: U.NW.res, n: window.__haul.load().items.length }; U.UF.sub.length = 0; return r; });
  ok(kp.pd && kp.id === null && kp.pend && !kp.shot && kp.card && kp.n === 24, 'Keep with a full haul refuses up front: the card, the pending photo and the subject stay', kp);
  await p.evaluate(() => { window.__haul.haulSellAt(window.__haul.load().items[0].id, 1, 'test'); }); const k2 = await p.evaluate(() => window.__ufo.nwKeep());
  ok(!!k2 && (await p.evaluate(() => window.__haul.haulList('photo').length)) === 1, 'with room again, Keep works');
  await p.evaluate(() => { localStorage.removeItem('dd-haul'); window.__fish.FI.rec = null; });
  // ── the set bonus on the best night ──
  const bn = await p.evaluate(() => { const U = window.__ufo, n0 = U.nmNight(window.__vt); let best = n0, m = 0; for (let n = n0; n < n0 + 400; n++) { const v = U.nmPrices(n).ufo.m; if (v > m) { m = v; best = n; } } return { n: best, m }; });
  ok(bn.m >= 1.95, 'a night with an artifact price near x2 exists (' + bn.m + ')');
  await H.setT(p, bn.n * 540000 + 20000); await p.evaluate(() => window.__drive.setTod(0.02));
  const sp = await p.evaluate(() => { const U = window.__ufo; return U.nmSpotOf(U.nmNight(window.__vt)); }); await H.at(p, sp.x + Math.cos(sp.yaw) * 4, sp.z + Math.sin(sp.yaw) * 4, 0); await H.tick(p, 6);
  await p.evaluate(() => { const A = window.__haul.haulAdd, S = window.__ufo.UFSETS[3]; [0, 1, 2, 3, 4].forEach(i => A({ k: 'ufo', t: 'pilot-' + i, n: S.p[i], r: i, val: 10000 + i * 5000, src: 'ufo' })); window.__ufo.nmPanel(true); });
  await H.tick(p, 3); const quote = await p.evaluate(() => { const b = [...document.querySelectorAll('#nmPan button')].find(b => /Sell the .* set/.test(b.textContent)); return b ? Number(b.textContent.replace(/[^0-9]/g, '')) : -1; });
  const c0 = await H.cash(p); const paid = await p.evaluate(() => window.__ufo.nmSellSet(3)); const c1 = await H.cash(p);
  const want = [10000, 15000, 20000, 25000, 30000].reduce((a, v) => a + Math.round(v * Math.min(5, bn.m * 1.5)), 0);
  ok(paid === want && c1 - c0 === want && quote === want, 'set bonus at x' + (bn.m * 1.5).toFixed(2) + ': quoted = paid = ' + want + ' (no clamp below x3)', { quote, paid, want });
  await p.evaluate(() => window.__ufo.nmPanel(false));
  // ── abductions ──
  const e = await H.nextEv(p, H.VT0 + 61000); await H.setT(p, e.a + 30000); await p.evaluate(() => window.__drive.setTod(0.5));
  await H.at(p, e.x + 40, e.z + 40, 0); await H.tick(p, 4);
  const ab = await p.evaluate(() => { const D = window.__drive, U = window.__ufo, sp = U.ufSaucer(U.UF.ev, window.__vt); if (!sp || !sp.beam) return { nobeam: true };
    const pick = D.npcs.filter(n => n.live && !n.pup && n.mode === 0).slice(0, 4); if (pick.length < 4) return { few: pick.length };
    const place = (n, dx) => { n.x = sp.x + dx; n.wz = n.z = sp.z; n.y = D.groundAt(n.x, n.wz, sp.g + 5); n.mesh.position.set(n.x, n.y, n.wz); };
    pick.forEach((n, i) => place(n, -6 + i * 4)); pick[0].mode = 6; pick[0].wreck = true; pick[1].pup = { t: 1 }; pick[2].mode = 1;   /* a wreck, a pulled-up car, a chased car; only pick[3] is plain traffic */
    const S0 = { liftN: U.UF.liftN, k: U.UF.liftK }; U.UF.liftN = 0; U.UF.liftT = 0; U.ufAbduct(1 / 30, U.UF.ev, sp); const r = pick.map(n => !!n.ufL); pick[1].pup = null; pick[0].wreck = false; pick[0].mode = 0; pick[2].mode = 0; window.__abd = pick[3]; return { r }; });
  ok(ab.r && ab.r[0] === false && ab.r[1] === false && ab.r[2] === false && ab.r[3] === true, 'the beam takes only cruising traffic (not a wreck, a pulled-up or a chased car)', ab);
  for (let i = 0; i < 20; i++) await H.tick(p, 15);
  const rc = await p.evaluate(() => { const n = window.__abd; return { ufL: !!n.ufL, live: n.live, rc: !!n.rc }; });
  ok(!rc.ufL && !rc.live && !rc.rc, 'the lifted car is gone and released back to the traffic pool (unbound, reusable)', rc);
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
