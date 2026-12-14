// phone: 844x390 and 390x844 touch; each game's panel opens, fits on screen without scrolling, buttons >= 40 px, controls step aside, Leave closes it
const H = require('./h.js'), ok = H.ok;
(async () => { const br = await H.browser();
  for (const [w, h] of [[844, 390], [390, 844]]) {
    const p = await H.page(br, { ctxOpt: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 } }); await H.start(p); await H.cash(p, 5000);
    await p.evaluate(() => window.__drive.setTouchMode(true));
    for (const id of ['sl1', 'vp1', 'cr2']) {
      await H.goM(p, id); await H.tick(p, 3); await p.tap('#casP'); await H.tick(p, 2);
      if (id === 'vp1') { await p.tap('#cgGo'); await H.tick(p, 20); } if (id === 'cr2') { await p.tap('#cgS button[data-k="P"]'); }
      await p.waitForTimeout(400); await H.tick(p, 2); await p.waitForTimeout(250);
      const r = await p.evaluate(() => { const el = document.getElementById('cas'), b = el.getBoundingClientRect(), vis = e => { const s = getComputedStyle(e); return s.display !== 'none' && s.visibility !== 'hidden' && e.getClientRects().length; };
        const btns = [...el.querySelectorAll('button')].filter(vis).map(e => { const q = e.getBoundingClientRect(); return { id: e.id || e.dataset.k || ('c' + e.dataset.h), h: Math.round(q.height), w: Math.round(q.width), in: q.top >= b.top - 1 && q.bottom <= b.bottom + 1 && q.left >= 0 && q.right <= innerWidth }; });
        const ctl = ['stick', 'pad', 'qbar'].filter(i => { const e = document.getElementById(i); return e && vis(e); });
        return { box: [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)], W: innerWidth, H: innerHeight, scroll: el.scrollHeight - el.clientHeight, btns, ctl, cls: el.className }; });
      const fit = r.box[0] >= 0 && r.box[1] >= 0 && r.box[2] <= r.W && r.box[3] <= r.H;
      ok(r.cls === 'g-' + id.slice(0, 2) && fit && r.scroll <= 1, `${w}x${h} ${id}: panel ${r.box} fits (scroll ${r.scroll})`);
      const small = r.btns.filter(b => b.h < 40 || b.w < 40), out = r.btns.filter(b => !b.in); ok(!small.length && !out.length && r.btns.length >= (id === 'vp1' ? 9 : 4), `${w}x${h} ${id}: ${r.btns.length} buttons all >= 40 px and inside ` + JSON.stringify(small.concat(out)));
      ok(!r.ctl.length, `${w}x${h} ${id}: stick/pad/quick bar hidden ` + r.ctl);
      await H.shot(p, `phone_${id.slice(0, 2)}_${w}.png`);
      await p.tap('#cmX'); await H.tick(p, 2); await p.waitForTimeout(250); const s = await H.st(p); ok(!s.on && !s.panel && !s.cg, `${w}x${h} ${id}: Leave closes the panel, escrow settled`);
    }
    ok(p.errs.length === 0, 'no page errors ' + p.errs.join(' ').slice(0, 300)); await p.ctx.close();
  }
  await br.close(); H.done(); })();
