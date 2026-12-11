// phone viewports (844x390 and 390x844, touch): the Gun/Msl/Flare/Hover buttons show only in the jet and cover nothing else
const H = require('./h');
(async () => {
  for (const [w, h, name] of [[844, 390, 'land'], [390, 844, 'port']]) {
    const br = await H.chromium.launch(); const p = await H.page(br, { ctx: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true } });
    await H.start(p); await p.evaluate(() => window.__drive.setTouchMode(true)); await H.copycat(p);
    await p.evaluate(() => { window.__drive.teleport(1300, 344, 0); }); await H.tick(p, 10);
    let r = await p.evaluate(() => !document.getElementById('sjPad').hidden); H.ok(!r, name + ': no jet buttons in the true form');
    await p.evaluate(() => window.__drive.morphTo('sjet')); await H.tick(p, 15);
    const geo = () => p.evaluate(() => { const vis = el => el && el.getClientRects().length && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden';
      const btn = [...document.querySelectorAll('#sjPad button')].map(b => b.getBoundingClientRect()), obs = [];
      for (const s of ['#stick', '#thr', '#tExit', '#tMorph', '#mini', '#qbar', '.speed', '#vit']) { const el = document.querySelector(s); if (vis(el)) obs.push([s, el.getBoundingClientRect()]); }
      for (const b of document.querySelectorAll('#pad button')) if (vis(b)) obs.push(['#' + b.id, b.getBoundingClientRect()]);
      const hit = []; for (const a of btn) for (const [s, o] of obs) if (a.left < o.right && a.right > o.left && a.top < o.bottom && a.bottom > o.top) hit.push(s);
      const inside = btn.every(a => a.left >= 0 && a.top >= 0 && a.right <= innerWidth && a.bottom <= innerHeight);
      return { shown: vis(document.getElementById('sjPad')), n: btn.filter(a => a.width > 30).length, hit, inside, labels: [...document.querySelectorAll('#sjPad button')].map(b => b.textContent), pu: document.getElementById('tPU').textContent }; });
    r = await geo();
    H.ok(r.shown && r.n === 4 && r.inside, name + ': jet shows 4 buttons on screen', r);
    H.ok(r.hit.length === 0, name + ': they overlap nothing (stick, pad, speed, throttle, exit, morph, map)', r.hit);
    H.ok(r.labels.join() === 'Gun,Msl,Flare,Jet' && r.pu === 'Climb', name + ': hover labels (Jet button, pad says Climb)', r);
    await H.shot(p, 'sj-phone-' + name + '-hover.png');
    const tap = async id => { const b = await p.evaluate(id => { const r = document.getElementById(id).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, id); await p.touchscreen.tap(b[0], b[1]); await H.tick(p, 2); };
    // climb with the pad, then tap Jet
    await p.evaluate(() => { window.__drive.touch.g = 1; }); await H.tick(p, 60); await p.evaluate(() => { window.__drive.touch.g = 0; });
    r = await p.evaluate(() => window.__drive.P.y - window.__drive.P.gy); H.ok(r > 10, name + ': the Climb pad button lifts it', r);
    await tap('tSjH'); r = await p.evaluate(() => ({ hover: window.__drive.SJ.hover, air: window.__drive.P.air }));
    H.ok(!r.hover && r.air, name + ': tapping Jet switches to jet flight', r);
    r = await geo(); H.ok(r.shown && r.hit.length === 0 && r.inside && r.labels[3] === 'Hover' && r.pu !== 'Climb', name + ': jet flight: buttons still clear, Hover label back, pad relabelled', r);
    await H.tick(p, 10); await H.shot(p, 'sj-phone-' + name + '-jet.png');
    const f0 = await p.evaluate(() => window.__drive.SJ.fired); await tap('tSjM'); r = await p.evaluate(() => window.__drive.SJ.fired); H.ok(r === f0 + 1, name + ': Msl fires a missile', r);
    await tap('tSjF'); r = await p.evaluate(() => window.__drive.SJ.flCool > 0); H.ok(r, name + ': Flare drops flares');
    const g0 = await p.evaluate(() => window.__drive.SJ.rounds);
    const c = await p.evaluate(() => { const r = document.getElementById('tSjG').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
    await p.evaluate(([x, y]) => { const el = document.getElementById('tSjG'); el.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, bubbles: true, isPrimary: true })); }, c);
    await H.tick(p, 10); await p.evaluate(() => { const el = document.getElementById('tSjG'); el.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true })); });
    r = await p.evaluate(() => ({ n: window.__drive.SJ.rounds, g: window.__drive.touch.sjg })); H.ok(r.n > g0 + 2 && !r.g, name + ': holding Gun fires the cannon; letting go stops it', { g0, r });
    await p.evaluate(() => { const D = window.__drive; D.MORPH.cool = 0; D.morphTo('copycat'); }); await H.tick(p, 3);
    r = await p.evaluate(() => ({ pad: document.getElementById('sjPad').hidden, pu: document.getElementById('tPU').textContent })); H.ok(r.pad && r.pu === 'Thr +', name + ': back in the true form the buttons go away and pad labels are restored', r);
    H.ok(p.errs.length === 0, name + ': no page errors', p.errs.slice(0, 5));
    await br.close();
  }
  H.done();
})();
