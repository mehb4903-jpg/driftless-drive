// reload: a lobby left by a reload is refunded once; a solo race left mid-race is refunded once (it is abandoned, nobody else counts the fee);
// a finished, paid race pays nothing more after a reload; a multiplayer race left mid-race after the lock is a DNF: no refund, and the winner's pot
// counts that fee (so nothing is minted). Reloading twice never pays twice.
const H = require('./mh.js'), ok = H.ok;
async function reboot(p, vt) { await p.reload(); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 120000 }); await H.start(p, vt); await p.evaluate(() => window.__wx.wxForce('sun')); await H.tick(p, 40, 0.1); }
(async () => { const br = await H.chromium.launch();
  { const p = await H.page(br, { room: 'rl' }); await H.start(p); await H.prep(p, 50000); await H.toStart(p, 0);
    const vt = () => p.evaluate(() => window.__vt);
    // 1. a lobby, then a reload
    ok(!(await p.evaluate(() => window.__race.rcStartLobby(0, 2))) && (await H.st(p)).cash === 50000, 'the $5,000 stake needs racing rank 2: refused, nothing taken');
    await p.evaluate(() => window.__race.rcStartLobby(0, 1)); await H.tick(p, 50, 0.1); let s = await H.st(p);
    const fee = 50000 - s.cash; ok(fee > 0 && s.ent, 'entered with a $' + fee + ' fee');
    await reboot(p, await vt()); s = await H.st(p); ok(!s.ent && s.cash === 50000 && s.paid.length === 1, 'reload in the lobby: refunded once', { cash: s.cash, paid: s.paid });
    await reboot(p, await vt()); s = await H.st(p); ok(s.cash === 50000, 'a second reload pays nothing');
    // 2. a solo race, mid-race, then a reload
    await H.prep(p, 50000); await H.toStart(p, 0); await p.evaluate(() => window.__race.rcStartLobby(0, 1)); await H.tick(p, 205, 0.1);
    await p.evaluate(() => { window.__race.RC.auto = 25; }); await H.tick(p, 200, 0.1); s = await H.st(p); ok(s.me && s.me.go && s.me.p >= 2 && !s.me.ft && s.ent.lk === 1 && s.ent.solo === 1, 'mid-race (solo), ' + (s.me && s.me.p) + ' checkpoints in');
    await reboot(p, await vt()); s = await H.st(p); ok(!s.ent && s.cash === 50000, 'reload mid solo race: the fee is refunded once', s.cash - 50000);
    await reboot(p, await vt()); s = await H.st(p); ok(s.cash === 50000, 'and only once');
    // 3. a finished, paid solo race, then a reload
    await H.prep(p, 50000); await H.toStart(p, 0); await p.evaluate(() => window.__race.rcStartLobby(0, 0)); await H.tick(p, 205, 0.1);
    await p.evaluate(() => { window.__race.RC.auto = 40; }); for (let i = 0; i < 60; i++) { await H.tick(p, 20, 0.1); s = await H.st(p); if (s.res) break; }
    const paid = s.cash; ok(s.res && !s.ent && paid > 50000 - 500, 'a solo race finished and paid: ' + (paid - 50000));
    await reboot(p, await vt()); s = await H.st(p); ok(s.cash === paid, 'reload after the payout: no second payment');
    ok(p.errs.length === 0, 'no page errors (solo)', p.errs.slice(0, 3)); await p.context().close(); }
  // 4. multiplayer: B reloads mid-race after the lock
  { const W = await H.world(br, ['a', 'b']); const [A, B] = ['a', 'b'].map(t => W.get(t));
    await H.toStart(A, 0, 0); await H.toStart(B, 0, 1); await W.step(3); const c0 = { a: (await H.st(A)).cash, b: (await H.st(B)).cash };
    await A.evaluate(() => window.__race.rcStartLobby(0, 1)); await W.step(10); await B.evaluate(() => window.__race.rcJoin(0)); await W.step(10);
    let s; for (let i = 0; i < 40; i++) { await W.step(5, 0.1); s = await Promise.all(W.P.map(H.st)); if (s.every(x => x.me && x.me.go)) break; }
    for (const p of [A, B]) await p.evaluate(() => { window.__race.RC.auto = 25; }); await W.step(80, 0.1);
    s = await Promise.all(W.P.map(H.st)); ok(s.every(x => x.ent && x.ent.lk === 1 && x.ent.solo === 0 && x.me.p >= 1), 'both mid-race, locked, multiplayer', s.map(x => [x.ent, x.me]));
    const vt = await A.evaluate(() => window.__vt); await B.reload(); await B.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 120000 }); await H.start(B, vt); await B.evaluate(() => window.__wx.wxForce('sun'));
    await W.step(5, 0.1); let sb = await H.st(B); ok(!sb.ent && sb.cash === c0.b - 2000 && sb.paid.length === 1, 'B after the reload: DNF, no refund', { cash: sb.cash - c0.b, paid: sb.paid });
    for (let i = 0; i < 200; i++) { await W.step(5, 0.1); s = await H.st(A); if (s.done.length) break; } await W.step(5, 0.1);
    const sa = await H.st(A); sb = await H.st(B); console.log(JSON.stringify([sa.done, sa.cash - c0.a, sb.cash - c0.b]));
    ok(sa.cash - c0.a === -2000 + 3600, 'A wins the pot with B\'s fee in it: 2 × $2,000 less 10%');
    ok((sa.cash - c0.a) + (sb.cash - c0.b) === -400, 'the two lose exactly the 10% cut: no money minted');
    const vt2 = await A.evaluate(() => window.__vt); await B.reload(); await B.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 120000 }); await H.start(B, vt2); await W.step(10, 0.1);
    ok((await H.st(B)).cash === sb.cash, 'B reloading again: nothing');
    const errs = W.errs(); ok(errs.length === 0, 'no page errors (mp)', errs.slice(0, 5)); }
  await br.close(); H.done(); })().catch(e => { console.error(e); process.exit(1); });
