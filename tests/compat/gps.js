// GPS: map crosshair + floating Set waypoint button (#gpsSet), Clear (#gpsClear); taps/drags never set a route.
// usage: node gps.js [desktop|phone]
const { ck, newCtx, load, main, sleep, shot, devices } = require('./common');
const MODE = process.argv[2] || 'desktop';
main(async b => {
  const phone = MODE !== 'desktop'; const errs = [];
  const ctx = await newCtx(b, MODE === 'phone' ? { ...devices['Pixel 7 landscape'] } : MODE === 'portrait' ? { ...devices['Pixel 7'] } : { viewport: { width: 1100, height: 700 } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await load(p, { touch: phone, ctx, wait: 4000 });
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, k) => ({ x: q[0], y: q[1], id: k })) });
  const tap = async (x, y) => { await touch('touchStart', [[x, y]]); await sleep(40); await touch('touchEnd', []); };
  const press = async sel => { const bb = await p.locator(sel).boundingBox(); if (phone) await tap(bb.x + bb.width / 2, bb.y + bb.height / 2); else await p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); };
  const st = () => p.evaluate(() => ({ on: __gps.GPS.on, x: Math.round(__gps.GPS.dx), z: Math.round(__gps.GPS.dz), cnt: __gps.GPS.inst && __gps.GPS.inst.count, clr: !document.getElementById('gpsClear').hidden, open: !document.getElementById('map').hidden, tr: document.getElementById('mapCanvas').style.transform }));
  const W = async (sx, sy) => { const r = await p.locator('#mapCanvas').boundingBox(); return [(sx - r.x) / r.width * 478 * 16 - 3820, (sy - r.y) / r.height * 478 * 16 - 3820]; };
  if (phone) { ck('touch mode', await p.evaluate(() => __drive.isTouch())); const mb = await p.locator('#mini').boundingBox(); await tap(mb.x + mb.width / 2, mb.y + mb.height / 2); }
  else await p.keyboard.press('KeyM');
  await sleep(800); let s = await st(); ck('map opens', s.open, s);
  const lab = await p.textContent('#gpsSet'); ck('Set waypoint label', phone ? lab === 'Set waypoint' : lab === 'Set waypoint (Enter)', lab);
  const clip = await p.locator('.mapclip').boundingBox(), C = [clip.x + clip.width / 2, clip.y + clip.height / 2], cr = await p.locator('#gpsCross').boundingBox();
  ck('crosshair at the centre of the visible map', cr && Math.abs(cr.x + cr.width / 2 - C[0]) < 2 && Math.abs(cr.y + cr.height / 2 - C[1]) < 2, { cr, C });
  const sb = await p.locator('#gpsSet').boundingBox(), vp = p.viewportSize();
  ck('Set waypoint button inside the viewport and map', sb && sb.y + sb.height <= Math.min(vp.height, clip.y + clip.height) && sb.x >= 0 && sb.x + sb.width <= vp.width, { sb, vp });
  if (phone) { const xb = await p.locator('#mapX').boundingBox(); const ov = !(xb.x > sb.x + sb.width || xb.x + xb.width < sb.x || xb.y > sb.y + sb.height || xb.y + xb.height < sb.y); ck('Close button does not overlap Set waypoint', !ov, { xb, sb }); }
  // tapping / clicking / dragging the map never sets a route
  const Q = [clip.x + clip.width * 0.62, clip.y + clip.height * 0.42];
  if (phone) await tap(...Q); else await p.mouse.click(...Q); await sleep(700); s = await st(); ck('a tap/click on the map does not set a route and keeps the map open', !s.on && s.open, s);
  const WQ = await W(...Q);
  // zoom around Q, then drag Q to the centre
  if (phone) { await touch('touchStart', [[Q[0] - 15, Q[1]], [Q[0] + 15, Q[1]]]); for (let k = 1; k <= 8; k++) { await touch('touchMove', [[Q[0] - 15 - k * 6, Q[1]], [Q[0] + 15 + k * 6, Q[1]]]); await sleep(30); } await touch('touchEnd', []); } else { for (let k = 0; k < 4; k++) { await p.mouse.move(...Q); await p.mouse.wheel(0, -120); await sleep(80); } }
  await sleep(600); s = await st(); ck('zoomed', /scale/.test(s.tr) && !s.on, s);
  if (phone) { await touch('touchStart', [Q]); for (let k = 1; k <= 10; k++) { await touch('touchMove', [[Q[0] + (C[0] - Q[0]) * k / 10, Q[1] + (C[1] - Q[1]) * k / 10]]); await sleep(25); } await touch('touchEnd', []); }
  else { await p.mouse.move(...Q); await p.mouse.down(); for (let k = 1; k <= 10; k++) { await p.mouse.move(Q[0] + (C[0] - Q[0]) * k / 10, Q[1] + (C[1] - Q[1]) * k / 10); await sleep(25); } await p.mouse.up(); }
  await sleep(600); s = await st(); ck('dragging the map does not set a route', !s.on && s.open, s);
  const WC = await W(...C);
  if (phone) await press('#gpsSet'); else await p.keyboard.press('Enter');
  await sleep(1500); s = await st();
  ck('Set waypoint puts the destination at the world point under the crosshair (after pan+zoom)', s.on && Math.hypot(s.x - WC[0], s.z - WC[1]) < 6, { s, WC: WC.map(Math.round) });
  if (!phone) ck('desktop: wheel zoom keeps the pointer point fixed, so the dragged-in point is the one set', Math.hypot(s.x - WQ[0], s.z - WQ[1]) < 10, { WQ: WQ.map(Math.round) });
  ck('arrows appear and Clear shows', s.cnt > 3 && s.clr, s);
  await shot(p, 'gps_' + MODE + '.png');
  if (!phone) { await press('#gpsSet'); await sleep(500); s = await st(); ck('button click also sets (desktop)', s.on, s); }
  await press('#gpsClear'); await sleep(500); s = await st(); ck('Clear removes the route, map stays open', !s.on && !s.clr && s.open, s);
  // V112: the mall's blocks [12,6..8] shut two street pieces (trShut): a route to the far side of the mall goes round it, and a waypoint on the mall snaps to an open road
  const gm = await p.evaluate(() => { const r = __gps.gpsPlan(130, -300, 470, -300), r2 = __gps.gpsPlan(130, -300, 300, -300), inM = (x, z) => x > 246 && x < 354 && z > -474 && z < -126;
    const bad = []; if (r) for (let i = 1; i < r.pts.length; i++) for (let k = 0; k <= 10; k++) { const a = r.pts[i - 1], b = r.pts[i], x = a[0] + (b[0] - a[0]) * k / 10, z = a[1] + (b[1] - a[1]) * k / 10; if (inM(x, z)) bad.push([Math.round(x), Math.round(z)]); }
    return { ok: !!r, len: r && Math.round(r.len), bad: bad.slice(0, 4), end2: r2 && r2.end.map(Math.round), in2: r2 ? inM(r2.end[0], r2.end[1]) : null, shut: __drive.trShut(0, 7, 12, 1) && __drive.trShut(0, 8, 12, 1) }; });
  ck('GPS: route across the mall exists and never enters the shut mall blocks', gm.ok && gm.shut && gm.bad.length === 0, gm);
  ck('GPS: a waypoint on the mall snaps to an open road outside it', gm.end2 && gm.in2 === false, gm);
  await p.evaluate(() => { __drive.toggleMap(false); __drive.travelTo && 0; }); await sleep(300);
  ck('no page errors', errs.length === 0, errs);
});
