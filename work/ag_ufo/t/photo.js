// photo jobs: take an assignment, the viewfinder (P), grading (framing, distance, rarity), turn in pays once (a reload cannot pay again), a kept photo goes into
// the haul (k photo) with its image only in dd-photos, one photo per subject, the Jobs panel's photo row is live
const H = require('./uh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await p.evaluate(() => { for (const k of ['dd-haul', 'dd-news', 'dd-photos', 'dd-jobs']) localStorage.removeItem(k); }); await H.reload(p); await H.setCash(p, 1000);
  const e = await H.nextEv(p, H.VT0); await H.setT(p, e.a + 40000); await H.foot(p);
  // the board during a UFO event has a UFO assignment; take it
  const bd = await p.evaluate(() => window.__ufo.nwBoard(window.__vt)); const ua = bd.find(a => a.k === 'ufo'); ok(bd.length === 3 && !!ua, 'the board has three assignments, one for the UFO', bd.map(a => a.k));
  ok(await p.evaluate(a => window.__ufo.nwTake(a), ua), 'take the UFO assignment');
  // stand 70 m off, aim at the sighting
  await H.at(p, e.x + 70, e.z + 6, 0); await H.tick(p, 4);
  const sub = await p.evaluate(() => { const U = window.__ufo; return U.nwSubjects().find(q => q.k === 'ufo'); }); ok(!!sub, 'the UFO is a subject');
  const am = await H.aim(p, sub.x, sub.y, sub.z); console.log('aim', am);
  await p.keyboard.press('KeyP'); await H.tick(p, 8);
  let vf = await p.evaluate(() => ({ cam: window.__ufo.NW.cam, vis: !document.getElementById('nwVf').hidden, t: document.getElementById('nwVfT').textContent, a: document.getElementById('nwVfA').textContent }));
  ok(vf.cam && vf.vis && /UFO sighting/.test(vf.t) && /Assignment: UFO/.test(vf.a), 'P brings up the viewfinder; it names the subject and the assignment', vf);
  await H.shot(p, 'photo-viewfinder.png');
  const c0 = await H.cash(p); await p.keyboard.press('Space'); await H.tick(p, 3);
  let st = await p.evaluate(() => { const U = window.__ufo; return { res: U.NW.res, cam: U.NW.cam, pend: U.nwLoad().pend, img: U.NW.img.length, raw: localStorage.getItem('dd-news'), btn: [...document.querySelectorAll('#nwRes button')].map(b => b.textContent + (b.disabled ? '(off)' : '')) }; });
  ok(st.res && !st.cam && st.pend && st.pend.k === 'ufo' && st.pend.aid === ua.id && st.pend.pay >= 200 && st.pend.pay <= 15000, 'Space shoots: graded, a card offers to turn it in', st.pend);
  ok(st.img > 2000 && !/data:image/.test(st.raw) && st.raw.length < 1500, 'the image stays out of dd-news (metadata only, ' + st.raw.length + ' bytes)');
  ok(st.btn.some(t => /^Turn in · \$/.test(t) && !/off/.test(t)) && st.btn.some(t => /^Keep/.test(t)), 'Turn in and Keep are offered', st.btn);
  await H.shot(p, 'photo-card.png');
  console.log('grade', st.pend.gr, st.pend.sc, st.pend.d);
  ok(st.pend.gr >= 2, 'a centred UFO at ~70 m grades B or better', [st.pend.gr, st.pend.sc]);
  // reload before choosing: the card comes back (no image), and turning in pays once
  await H.reload(p, e.a + 50000); st = await p.evaluate(() => ({ res: window.__ufo.NW.res, pend: window.__ufo.nwLoad().pend })); ok(st.res && st.pend && st.pend.aid === ua.id, 'after a reload the photo waits on its card');
  const c1 = await H.cash(p), rep0 = await p.evaluate(() => window.__jobs.jbLoad().rep.photo || 0);
  await p.evaluate(() => [...document.querySelectorAll('#nwRes button')].find(b => /^Turn in/.test(b.textContent)).click()); await H.tick(p, 2);
  const c2 = await H.cash(p), rep1 = await p.evaluate(() => window.__jobs.jbLoad().rep.photo || 0), sv = await p.evaluate(() => JSON.parse(localStorage.getItem('dd-news')));
  ok(c2 - c1 === st.pend.pay && rep1 > rep0 && sv.paid.includes('p:' + ua.id) && !sv.acc && !sv.pend, 'turned in: paid ' + (c2 - c1) + ', rep +' + (rep1 - rep0) + ', the key saved', [c1, c2, st.pend.pay]);
  ok(await p.evaluate(() => (JSON.parse(localStorage.getItem('dd-photos') || '[]')).length === 0), 'the print was only in memory, so after that reload nothing went to the album (the pay still counts)');
  await H.reload(p, e.a + 52000); const c3 = await H.cash(p);
  ok((await p.evaluate(() => window.__ufo.nwTurnIn())) === 0 && (await H.cash(p)) === c3 && c3 === c2, 'after a reload nothing pays again');
  ok(!(await p.evaluate(a => window.__ufo.nwTake(a), ua)), 'the filed assignment cannot be taken again');
  // the same UFO again: the desk has it (no keep, no pay)
  await H.foot(p); await H.at(p, e.x + 70, e.z + 6, 0); await H.aim(p, sub.x, sub.y, sub.z); await p.evaluate(() => window.__ufo.nwCam(true)); await H.tick(p, 2); await p.evaluate(() => window.__ufo.nwShoot()); await H.tick(p, 2);
  st = await p.evaluate(() => ({ btn: [...document.querySelectorAll('#nwRes button')].map(b => b.textContent + (b.disabled ? '(off)' : '')), t: document.getElementById('nwRB').textContent }));
  ok(st.btn.some(t => /^Keep.*\(off\)/.test(t)) && /already has this story/.test(st.t), 'a second photo of the same sighting cannot be kept or filed', st);
  await p.keyboard.press('Escape'); await H.tick(p, 2); ok(await p.evaluate(() => !window.__ufo.NW.res && !window.__ufo.nwLoad().pend), 'Esc discards it');
  // a crash scene, kept in the haul
  await H.setT(p, e.a + 16 * 60000); await H.tick(p, 3);
  const wk = await p.evaluate(() => { const D = window.__drive, n = D.npcs.find(q => q.live && !q.pup && q.mode === 0) || D.npcs.find(q => q.live); if (!n) return null; const x = D.P.x - Math.sin(D.P.heading) * 14, z = D.P.z - Math.cos(D.P.heading) * 14; n.x = x; n.wz = n.z = z; n.y = D.groundAt(x, z, D.P.y + 5); n.mode = 6; n.t = 60; n.wreck = true; n.speed = 0; n.mesh.position.set(x, n.y, z); window.__wk = n; return { x, y: n.y, z }; });
  ok(!!wk, 'a wreck to shoot'); await H.aim(p, wk.x, wk.y + 0.8, wk.z);
  const sj = await p.evaluate(() => window.__ufo.nwSubjects().filter(q => q.k === 'crash').length); ok(sj >= 1, 'the wreck is a crash subject', sj);
  await p.evaluate(() => window.__ufo.nwCam(true)); await H.tick(p, 3); await p.keyboard.press('KeyF'); await H.tick(p, 2);
  st = await p.evaluate(() => ({ pend: window.__ufo.nwLoad().pend })); ok(st.pend && st.pend.k === 'crash' && !st.pend.aid, 'F shoots too; a crash with no assignment', st.pend);
  await H.shot(p, 'photo-crash-card.png');
  const pv = st.pend.val; await p.evaluate(() => [...document.querySelectorAll('#nwRes button')].find(b => /^Keep/.test(b.textContent)).click()); await H.tick(p, 2);
  let hl = await H.haul(p); const ph = hl.items.find(q => q.k === 'photo'); ok(ph && ph.t === 'crash' && ph.val === pv && /Photo · Crash scene/.test(ph.n) && ph.src === 'press', 'Keep puts it in the haul as k photo', ph);
  ok(await p.evaluate(() => !/data:image/.test(localStorage.getItem('dd-haul'))), 'no image in the haul save');
  ok(await p.evaluate(() => { const L = JSON.parse(localStorage.getItem('dd-photos') || '[]'); return L.length === 1 && /^data:image\/jpeg/.test(L[0].u) && /Press · Crash/.test(L[0].w); }), 'the kept print goes into the album (dd-photos)');
  await p.evaluate(() => window.__ufo.nwCam(true)); await H.tick(p, 2); await p.evaluate(() => window.__ufo.nwShoot()); await H.tick(p, 2);
  ok(await p.evaluate(() => window.__ufo.nwKeep() === null && window.__haul.haulList('photo').length === 1), 'the same wreck cannot be kept twice'); await p.evaluate(() => window.__ufo.nwDiscard());
  // grading: centred beats off-centre; distance bands; rarity; pay range
  const gr = await p.evaluate(() => { const U = window.__ufo, D = window.__drive, c = D.cam(), f = new (c.position.constructor)(); c.getWorldDirection(f); const at = (d, side) => { const r = new (c.position.constructor)(-f.z, 0, f.x).normalize(); return { k: 'wanted', x: c.position.x + f.x * d + r.x * side, y: c.position.y + f.y * d, z: c.position.z + f.z * d + r.z * side }; };
    const g = q => (U.nwGrade(q) || { sc: 0 }).sc; return { mid: g(at(25, 0)), off: g(at(25, 9)), far: g(at(220, 0)), near: g(at(2, 0)), out: U.nwGrade(at(25, 60)), pmin: U.nwPay('crash', 0.85, 0, 1), pmax: (() => { const j = window.__jobs.jbLoad(), r = j.rep.photo; j.rep.photo = 5000; const v = U.nwPay('ufo', 1.15, 1, 1); j.rep.photo = r; return v; })() }; });
  ok(gr.mid > 0.95 && gr.off < gr.mid - 0.1 && gr.far < gr.mid && gr.near < gr.mid && gr.out === null, 'grading: centred and in range scores best; off-centre, too far, too close score less; out of frame does not count', gr);
  ok(gr.pmin >= 200 && gr.pmin < 300 && gr.pmax === 15000, 'pay stays within $200-$15k', [gr.pmin, gr.pmax]);
  // the Jobs panel: photo is live, with a way to the assignments
  await p.evaluate(() => window.__ufo.jbPanel(true)); await H.tick(p, 2);
  const row = await p.evaluate(() => { const li = document.getElementById('jbL').children[2]; return { cls: li.className, t: li.textContent, b: !!li.querySelector('#nwJb'), soon: [...document.querySelectorAll('#jbL li')].filter(l => /Coming soon/.test(l.textContent)).length }; });
  ok(row.cls !== 'soon' && /Photo jobs · rank \d/.test(row.t) && row.b && row.soon === 0, 'Jobs panel: the photo row has a rank and an Assignments button (no Coming soon left)', row);
  await H.shot(p, 'photo-jobs-panel.png');
  await p.evaluate(() => document.getElementById('nwJb').click()); await H.tick(p, 2);
  ok(await p.evaluate(() => window.__ufo.NW.pan && !window.__jobs.JB.pan), 'it opens the assignments board'); await H.shot(p, 'photo-board.png');
  await p.keyboard.press('Escape'); await H.tick(p, 2);
  // the newsstand prompt (F)
  const k = await p.evaluate(() => window.__ufo.nwKiosk()); await H.at(p, k.x - Math.sin(k.yaw) * 2.2, k.z - Math.cos(k.yaw) * 2.2, k.yaw + Math.PI); await H.tick(p, 4);
  let act = await p.evaluate(() => window.__ufo.UF.act && window.__ufo.UF.act.k); ok(act === 'news', 'the newsstand prompt', act); await H.shot(p, 'photo-kiosk.png');
  await p.keyboard.press('KeyF'); await H.tick(p, 2); ok(await p.evaluate(() => window.__ufo.NW.pan), 'F opens the board'); await p.keyboard.press('KeyF'); await H.tick(p, 2); ok(await p.evaluate(() => !window.__ufo.NW.pan), 'F closes it');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3));
  await br.close(); H.done(); })();
