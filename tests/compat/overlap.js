// Phone HUD overlaps (minimap, vitals, fps, quick slots, stick, menu, plate, Get out #tExit) in the car, on foot and with the Bag open.
// env VPS=568x320,667x375,851x393 (default), CSS=extra css to inject, CAR=car id to start in (e.g. copycat: also measures its Morph button #tMorph),
//      WATER=1 adds stages 'swim' (on foot in the sea: #ocHud) and 'sub' (the V114 submarine: #tSR/#tSD/#tSN pad buttons)
const { ck, newCtx, main, sleep, shot, devices, URL0 } = require('./common');
const CSS = process.env.CSS || '', CAR = process.env.CAR || '';
const VPS = (process.env.VPS || '568x320,667x375,851x393').split(',').map(s => s.split('x').map(Number));
main(async b => {
  const errs = [];
  for (const [w, h] of VPS) {
    const ctx = await newCtx(b, { ...devices['Pixel 5'], viewport: { width: w, height: h } });
    await ctx.addInitScript(car => { try { localStorage.setItem('dd-gfx', 'light'); if (car) { localStorage.setItem('dd-car', car); localStorage.setItem('dd-unlock', JSON.stringify({ [car]: 1 })); } } catch (e) {} }, CAR);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto(URL0, { timeout: 180000 }); await p.waitForSelector('#go', { timeout: 150000 });
    if (CSS) await p.addStyleTag({ content: CSS });
    const cdp = await ctx.newCDPSession(p); const bb = await p.locator('#go').boundingBox();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bb.x + bb.width / 2, y: bb.y + bb.height / 2, id: 0 }] }); await sleep(40); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(3500);
    const meas = () => p.evaluate(() => { const R = {}; for (const id of ['mini', 'vit', 'fps', 'qbar', 'stick', 'bMenu', 'bFull', 'pad', 'mainPlate', 'tExit', 'tMorph', 'bInstall', 'ocHud', 'ocAct', 'gpsBar']) { const e = document.getElementById(id); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || e.hidden) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; R[id] = [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; } const PB = [...document.querySelectorAll('#pad button')].filter(e => getComputedStyle(e).display !== 'none' && !e.hidden).map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom), e.textContent.trim()]; }).filter(r => r[2] > r[0]); return { R, PB, touch: __drive.isTouch() }; });
    const ov = (a, c) => a[0] < c[2] - 0.5 && c[0] < a[2] - 0.5 && a[1] < c[3] - 0.5 && c[1] < a[3] - 0.5;
    for (const stage of ['car', 'foot', 'bag', ...(process.env.WATER ? ['swim', 'sub'] : [])]) {
      if (stage === 'swim') { await p.evaluate(() => { const D = __drive; if (D.OWN) { const wb = document.getElementById('wbar'); if (wb && !wb.hidden) document.getElementById('bagBtn').click(); } if (D.car() !== 'foot') D.toggleFoot(); const s = D.OC.slips[0]; D.teleport(s.x, s.z + s.s * 45, s.hd); D.P.y = -0.3; D.P.vy = 0; }); await sleep(3500); }
      if (stage === 'sub') { await p.evaluate(() => __drive.subEnter()); await sleep(3000); await p.waitForFunction(() => { const q = document.getElementById('qbar'); return !q || q.hidden || getComputedStyle(q).display === 'none'; }, null, { timeout: 20000 }).catch(() => {}); }
      if (stage === 'bag') { await p.evaluate(() => { for (let i = 0; i < 18; i++) __drive.OWN.add(i); }); await sleep(800); const q = await p.locator('#bagBtn').boundingBox(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: q.x + q.width / 2, y: q.y + q.height / 2, id: 0 }] }); await sleep(40); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(1500); const wb = await p.evaluate(() => { const r = document.getElementById('wbar').getBoundingClientRect(), m = document.getElementById('mini').getBoundingClientRect(); return { wb: [r.left, r.top, r.right, r.bottom].map(Math.round), mini: [m.left, m.top, m.right, m.bottom].map(Math.round), vh: innerHeight }; }); ck(`${w}x${h} open bag clear of the minimap and inside the screen`, !ov(wb.wb, wb.mini) && wb.wb[3] <= wb.vh, wb); await shot(p, `mini_${w}x${h}_bag.png`); continue; }
      if (stage === 'foot') { await p.evaluate(() => { const D = __drive; D.P.vx = D.P.vz = 0; D.toggleFoot(); }); await sleep(2500); }
      const { R, PB, touch } = await meas(); const keys = Object.keys(R), hits = [];
      for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) { const A = keys[i], B = keys[j]; if ((A === 'pad' && B === 'tExit' || A === 'tExit' && B === 'pad') && stage !== 'sub') continue;   // the sub adds Dive/Sonar to the top pad row: Get out must sit above them
        if (A === 'pad' || B === 'pad') { const o = A === 'pad' ? B : A, pb = PB.find(q => ov(q, R[o])); if (pb) hits.push('pad[' + pb[4] + ']/' + o); continue; }   // the pad grid has empty cells: test its visible buttons
        if (ov(R[A], R[B])) hits.push(A + '/' + B); }
      const tag = `${w}x${h} ${stage}`;
      ck(tag + ' touch mode', touch);
      ck(tag + ' no overlaps', hits.length === 0, { hits, morph: R.tMorph, exit: R.tExit, mini: R.mini, vit: R.vit, fps: R.fps, plate: R.mainPlate, qbar: R.qbar, menu: R.bMenu });
      if (w < h) {} else ck(tag + ' minimap beside the plate (top row)', R.mini && R.mainPlate && R.mini[1] < R.mainPlate[3] && R.mini[0] >= R.mainPlate[2] - 1, { mini: R.mini, plate: R.mainPlate });
      await shot(p, `mini_${w}x${h}_${stage}.png`);
    }
    await ctx.close();
  }
  ck('no page errors', errs.length === 0, errs);
});
