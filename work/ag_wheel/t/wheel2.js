// wheel2.js: two players over a mock room. B sees A's spin land on A's segment, only A's cash changes, bad wh is ignored, presence stays tiny.
const H = require('./h.js'), ok = H.ok;
const ROOM = id => {   // a stand-in for claude.use('room'): presence is copied between the pages by the test (sync)
  window.__me = id; window.__mine = {}; window.__others = {};
  const mk = name => ({ peers: () => [{ peer: id, sameTab: true, kind: 'viewer', presence: window.__mine[name] || null, updatedAt: Date.now() }].concat(Object.entries(window.__others[name] || {}).map(([p, s]) => ({ peer: p, sameTab: false, kind: 'viewer', presence: s, updatedAt: Date.now() }))),
    presence: o => { window.__mine[name] = JSON.parse(JSON.stringify(o)); return Promise.resolve(); }, leave: () => Promise.resolve(), onPeers: () => {}, onConnection: () => {}, join: n => Promise.resolve(mk(n)) });
  window.claude = { use: k => Promise.resolve(k === 'room' ? mk('main') : null) };
};
(async () => {
  const br = await H.browser(), A = await H.page(br, { init: ROOM, initArg: 'pA' }), B = await H.page(br, { init: ROOM, initArg: 'pB' });
  const sync = async () => { const a = await A.evaluate(() => window.__mine), b = await B.evaluate(() => window.__mine);
    await B.evaluate(a => { for (const k in a) { window.__others[k] = window.__others[k] || {}; window.__others[k].pA = a[k]; } }, a);
    await A.evaluate(b => { for (const k in b) { window.__others[k] = window.__others[k] || {}; window.__others[k].pB = b[k]; } }, b); };
  const both = async (n) => { for (let i = 0; i < n; i++) { await H.tick(A, 1); await H.tick(B, 1); if (i % 3 === 0) await sync(); } };
  for (const p of [A, B]) await H.start(p);
  await H.goCasino(A, 0, -101.6, 0); await H.goCasino(B, -3, -98, 0); await both(20);
  const st = p => p.evaluate(() => { const D = window.__drive, W = D.WHEEL; return { rm: !!D.CAS.rm, me: D.NET.me, cash: D.MONEY.v, anim: !!W.anim, remote: !!(W.anim && W.anim.remote), seg: D.whSegAt(W.ang), log: W.log.slice(), wh: W.wh, pres: window.__mine['driftless-casino'] || null, err: W.err || '' }; });
  let a = await st(A), b = await st(B); ok(a.rm && b.rm && a.me === 'pA' && b.me === 'pB', 'both joined the casino room: ' + [a.rm, b.rm, a.me, b.me]);
  const round = async (rig) => {
    await A.evaluate(r => { const D = window.__drive; D.MONEY.v = 100000; D.addCash(0); if (r) D.wheelRig(r); }, rig);
    await B.evaluate(() => { const D = window.__drive; D.MONEY.v = 7777; D.addCash(0); });
    await both(2); await A.keyboard.press('KeyF'); await both(1);
    a = await st(A); const open = await A.evaluate(() => window.__drive.whLoad().open), seg = open.seg, pz = await A.evaluate(k => window.__drive.WHEELP[k], open.prize);
    ok(a.anim && a.wh && a.wh[0] === open.sid && a.wh[1] === seg && a.wh[2] === 0, 'A spins (' + (rig || 'random') + '): presence wh ' + JSON.stringify(a.wh));
    let sawAnim = false; for (let i = 0; i < 330; i++) { await H.tick(A, 1); await H.tick(B, 1); if (i % 3 === 0) await sync(); if (i === 30) sawAnim = (await st(B)).remote; }
    a = await st(A); b = await st(B); const saw = b.log.filter(q => q[0] === 'saw' && q[1] === open.sid);
    ok(sawAnim, 'B\'s wheel turns while A\'s spins');
    ok(saw.length === 1 && saw[0][2] === seg && saw[0][3] === seg && b.seg === seg && a.seg === seg, 'B\'s wheel lands on A\'s segment ' + seg + ' (B ' + b.seg + ', A ' + a.seg + ')');
    const won = pz.id === 'copycat' ? 0 : pz.v; ok(a.cash === 100000 - 45000 + won || (pz.id === 'copycat' && (a.cash === 155000 || a.cash === 55000)), 'A paid: ' + a.cash + ' (' + pz.id + ')');
    ok(b.cash === 7777, 'B\'s cash unchanged: ' + b.cash);
    return seg; };
  const s1 = await round('40k'); ok(await A.evaluate(k => window.__drive.WHEELP[window.__drive.WHSEG[k]].id === '40k', s1), 'the rigged round landed on a $40K segment');
  await round(null);
  // late: a wh already 9 s old just turns the wheel to the segment, no animation
  await H.tick(B, 400); await B.evaluate(() => { window.__others['driftless-casino'] = window.__others['driftless-casino'] || {}; window.__others['driftless-casino'].pL = { v: 1, id: 'pL', cs: null, ct: null, pk: null, wh: ['late0001', 12, 9] }; });
  await H.tick(B, 2); b = await st(B); ok(!b.anim && b.seg === 12, 'a late (9 s old) spin snaps B\'s wheel to segment 12: ' + b.seg);
  // bad wh: ignored
  const bad = [['BAD!', 3, 0], ['okid0001', 24, 0], ['okid0002', -1, 0], ['okid0003', 3, -1], ['okid0004', 3, 61], ['okid0005', 3.5, 0], 'x', ['okid0006', 3, 0, 1], { 0: 'a' }, ['okid0007', '3', 0], [123456, 3, 0], ['x'.repeat(40), 3, 0]];
  const n0 = b.log.length;
  for (const [i, w] of bad.entries()) await B.evaluate(([i, w]) => { window.__others['driftless-casino']['pX' + i] = { v: 1, id: 'pX' + i, cs: null, ct: null, pk: null, wh: w }; }, [i, w]);
  await H.tick(B, 20); b = await st(B); ok(!b.anim && b.log.length === n0 && b.seg === 12 && !b.err, 'B ignores ' + bad.length + ' malformed wh fields');
  await B.evaluate(() => { window.__others['driftless-casino'].pOk = { v: 1, id: 'pOk', cs: null, ct: null, pk: null, wh: ['good0001', 5, 0] }; }); await H.tick(B, 2);
  b = await st(B); ok(b.remote, 'control: a well-formed wh from that bad crowd still spins B\'s wheel');
  await B.evaluate(() => { window.__others['driftless-casino'].pSelf = { v: 1, id: 'pB', wh: ['self0001', 1, 0] }; });
  // presence size
  await A.evaluate(() => { const D = window.__drive; D.MONEY.v = 45000; D.addCash(0); D.wheelSpin(); }); await both(4);
  a = await st(A); const js = JSON.stringify(a.pres), whs = JSON.stringify({ wh: a.wh }).length;
  ok(a.pres && a.pres.wh && js.length < 4096 && Object.keys(a.pres).length <= 64 && whs <= 40, 'casino presence ' + js.length + ' bytes, wh adds ' + whs + ' bytes: ' + js);
  await both(330); await A.evaluate(() => { const N = window.__drive.NET, n0 = N.now; N.now = () => n0() + 25000; }); await both(6); a = await st(A); ok(!a.wh && !(a.pres && a.pres.wh), 'wh leaves the presence after the spin is over');
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors ' + JSON.stringify(A.errs.concat(B.errs).slice(0, 3)));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
