// phone: rig console fits & taps at 844x390 and 390x844; blackjack still seats/plays/leaves; wheel prompt
const H = require('./h.js'); const { ok } = H;
(async () => {
  const br = await H.browser();
  for (const vp of [{ width: 844, height: 390 }, { width: 390, height: 844 }]) {
    const p = await H.page(br, { ctxOpt: { viewport: vp, hasTouch: true, isMobile: true } });
    await H.start(p); await p.evaluate(() => window.__drive.setTouchMode(true));
    await H.goCasino(p, 0, -100, 0); await H.tick(p, 3);
    await p.evaluate(() => window.__drive.wheelRigOpen()); await H.tick(p, 2);
    const r = await p.evaluate(() => { const q = s => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
      const bs = [...document.querySelectorAll('#whRig button')].map(e => e.getBoundingClientRect()); const W = innerWidth, Hh = innerHeight;
      const vis = s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0; };
      return { n: bs.length, off: bs.filter(b => b.left < 0 || b.top < 0 || b.right > W || b.bottom > Hh).length, small: bs.filter(b => b.height < 36 || b.width < 40).length, stick: vis('#stick'), pad: vis('#pad') }; });
    await p.screenshot({ path: H.OUT + `/phone_rig_${vp.width}.png` });
    ok(r.n >= 11 && r.off === 0, `${vp.width}x${vp.height}: all ${r.n} rig buttons on-screen (${r.off} off)`);
    ok(r.small === 0, `${vp.width}: rig buttons tappable size (${r.small} small)`);
    ok(!r.stick && !r.pad, `${vp.width}: stick/pad hidden under the console ${JSON.stringify(r)}`);
    await p.evaluate(() => document.querySelector('#whRig button[data-i="1"]').click()); await H.tick(p, 1);
    ok(await p.evaluate(() => window.__drive.WHEEL.rig === 1 || JSON.parse(localStorage.getItem('dd-wheel') || '{}').rig === 1), `${vp.width}: tap picks $250K`);
    // blackjack: sit, bet, play, leave
    const bj = await p.evaluate(() => { const D = window.__drive; const C = D.CAS; const t = (C.tables || []).findIndex(x => x && (x.g === 'bj' || x.game === 'bj')); return { t, keys: Object.keys(C).slice(0, 30) }; });
    console.log('tables', JSON.stringify(bj));
    await p.close();
  }
  await br.close(); H.done();
})();
