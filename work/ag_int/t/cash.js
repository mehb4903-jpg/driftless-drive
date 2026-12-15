// Check 4: the business block's cross-tab dd-cash listener (storage event -> MONEY.v and the HUD).
// (i) it only adopts: no localStorage write while handling the event; (ii) a tab with an open casino bet (escrow in dd-casino, a memory copy in
// CASREC) while a second tab boots and settles that same bet from storage (the boot line `if (casLoad().open) casSettle(true);`), then the
// first tab settles its memory copy; (iii) the vault: two tabs of one victim answering the same robbery claim (vkAnswer, exported by the glue).
// Run against the merged page (FILE) and, for comparison, the same steps on v126.html (no listener): V126=1 node cash.js uses v126 for (ii)/(iii).
const H = require('./ih.js'), ok = H.ok;
const FILE = process.env.OLD ? H.V126 : H.FILE, OLD = !!process.env.OLD;
(async () => { const br = await H.chromium.launch();
  /* (i) adopt only */
  if (!OLD) { const ctx = await H.ctxNew(br); const A = await H.pageIn(ctx, { file: FILE }); await H.start(A); await H.setCash(A, 1000);
    const B = await H.pageIn(ctx, { file: FILE });
    await A.evaluate(() => { window.__w = []; const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { window.__w.push(k); return si.call(this, k, v); }; });
    await B.evaluate(() => localStorage.setItem('dd-cash', '4321')); await A.waitForFunction(() => window.__drive.MONEY.v === 4321, null, { timeout: 5000 }).catch(() => {});
    const r = await A.evaluate(() => ({ v: window.__drive.MONEY.v, hud: document.getElementById('cash').textContent, w: window.__w.slice() }));
    ok(r.v === 4321 && r.hud === '$4,321' && r.w.length === 0, 'another tab sets dd-cash: this tab adopts it (MONEY ' + r.v + ', HUD ' + r.hud + ') and writes nothing back', r);
    await B.evaluate(() => localStorage.setItem('dd-cash', 'junk')); await B.evaluate(() => localStorage.removeItem('dd-cash')); await H.tick(A, 2);
    ok(await A.evaluate(() => window.__drive.MONEY.v) === 4321 && (await A.evaluate(() => window.__w.length)) === 0, 'junk or a removed key is ignored, still no write');
    await ctx.close(); }
  /* (ii) casino: an open roulette bet in tab A; tab B boots */
  { const ctx = await H.ctxNew(br); const A = await H.pageIn(ctx, { file: FILE }); await H.start(A); await A.evaluate(() => { localStorage.removeItem('dd-casino'); }); await H.setCash(A, 10000);
    const bet = await A.evaluate(() => { const D = window.__drive, L = D.CASL.find(q => q.g === 'rl'); let seed = 1; while (D.casBack('rl', seed, 'R:500') <= 0) seed++;
      const o = D.casLoad(); o.open = { t: L.id, r: 7, seed, s: 0, b: 500, a: 'R:500' }; localStorage.setItem('dd-casino', JSON.stringify(o)); D.addCash(-500); return { seed, back: D.casBack('rl', seed, 'R:500'), t: L.id }; });
    const B = await H.pageIn(ctx, { file: FILE }); await H.tick(B, 2);
    const afterB = await B.evaluate(() => ({ cash: window.__drive.MONEY.v, open: window.__drive.casLoad().open }));
    await A.waitForTimeout(300); await H.tick(A, 2); await B.close();
    await A.evaluate(L => { const D = window.__drive; D.CAS.want = D.CASL.find(q => q.id === L); D.casLeave(); }, bet.t); await H.tick(A, 2);
    const end = await A.evaluate(() => ({ cash: window.__drive.MONEY.v, ls: +localStorage.getItem('dd-casino') === 0 ? +localStorage.getItem('dd-cash') : +localStorage.getItem('dd-cash') }));
    const right = 10000 - 500 + bet.back;
    console.log('casino', OLD ? 'v126' : 'merged', { bet, afterB, end, right });
    ok(afterB.cash === right && !afterB.open, 'tab B boots, settles the open bet from storage: $' + afterB.cash);
    ok(end.cash === right && end.ls === right, 'then tab A settles its memory copy: cash $' + end.cash + ' (stored ' + end.ls + '), the bet pays once (right: $' + right + ')', end);
    ok(A.errs.length === 0, 'casino: no page errors', A.errs.slice(0, 3)); await ctx.close(); }
  /* (ii b) the prize wheel: a spin open in tab A; tab B boots and pays it; then A's spin ends */
  { const ctx = await H.ctxNew(br); const A = await H.pageIn(ctx, { file: FILE }); await H.start(A); await A.evaluate(() => localStorage.removeItem('dd-wheel')); await H.setCash(A, 100000);
    const sp = await A.evaluate(() => { const D = window.__drive, rec = D.whLoad(); let seg = 0; while (!(D.WHEELP ? D.WHEELP[D.WHSEG[seg]].v > 0 : seg === 2)) seg++;
      rec.open = { sid: 'gltest1', seed: 77, seg, prize: (D.WHSEG || [])[seg], st: window.__vt, paid: 45000 }; localStorage.setItem('dd-wheel', JSON.stringify(rec)); D.addCash(-45000); return { seg, v: D.WHEELP ? D.WHEELP[D.WHSEG[seg]].v : null }; });
    const B = await H.pageIn(ctx, { file: FILE }); await H.start(B); await H.tick(B, 3); const bCash = await B.evaluate(() => window.__drive.MONEY.v); await B.close();
    await A.waitForTimeout(300); await A.evaluate(() => window.__drive.wheelPay()); await H.tick(A, 2);
    const fin = await A.evaluate(() => ({ cash: window.__drive.MONEY.v, ls: +localStorage.getItem('dd-cash') })), right = 100000 - 45000 + sp.v;
    console.log('wheel', OLD ? 'v126' : 'merged', { sp, bCash, fin, right });
    ok(bCash === right && fin.cash === right && fin.ls === right, 'wheel: a spin open in tab A, paid by tab B at boot, then A\'s spin ends: paid once ($' + fin.cash + ', right $' + right + ')', fin);
    ok(A.errs.length === 0, 'wheel: no page errors', A.errs.slice(0, 3)); await ctx.close(); }
  /* (iii) vault: two tabs of the victim answer one claim (a direct vkAnswer call with a made-up dwell; needs window.__int.vkAnswer, i.e. the glue build or a test-only export build) */
  if (!OLD && /vkAnswer: \(r, rid, st, now\) => vkAnswer/.test(H.fs.readFileSync(FILE, 'utf8'))) { const ctx = await H.ctxNew(br); const A = await H.pageIn(ctx, { file: FILE }); await H.start(A); await H.setCash(A, 100000);
    const B = await H.pageIn(ctx, { file: FILE }); await H.start(B);
    const ans = (p, now) => p.evaluate(now => { const I = window.__int, D = window.__drive; const vid = 'rob123', rid = vid + '.1ab'; const r = { name: 'Robber', vt: { i: vid } };
      const st = { in: now - 60000, out: null, inside: true }; D.VK.cd = 0; I.vkAnswer(r, rid, st, now); return D.MONEY.v; }, now);
    const now = await A.evaluate(() => Date.now()); const a = await ans(A, now); await B.waitForFunction(v => window.__drive.MONEY.v === v, a, { timeout: 5000 }).catch(() => {});
    const b = await ans(B, now + 50); await A.waitForTimeout(300); await H.tick(A, 1);
    const fin = await A.evaluate(() => +localStorage.getItem('dd-cash'));
    console.log('vault', { a, b, fin });
    ok(a === 70000 && fin === 70000, 'one robbery answered in two tabs takes 30% once: $100,000 -> $' + fin, { a, b, fin });
    ok(A.errs.length === 0 && B.errs.length === 0, 'vault: no page errors', A.errs.concat(B.errs).slice(0, 3)); await ctx.close(); }
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
