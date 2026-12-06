// Phone: one-tap Get out / Get in (#tExit), 3 quick slots + Bag, picking from the bag, dd-qs saved and restored.
const { ck, newCtx, main, sleep, shot, devices, URL0 } = require('./common');
main(async b => {
  const errs = []; const ctx = await newCtx(b, { ...devices['Pixel 7 landscape'] });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map((q, k) => ({ x: q[0], y: q[1], id: k })) });
  const tap = async sel => { const bb = await p.locator(sel).first().boundingBox(); if (!bb) throw new Error('no box ' + sel); await touch('touchStart', [[bb.x + bb.width / 2, bb.y + bb.height / 2]]); await sleep(40); await touch('touchEnd', []); };
  const vis = sel => p.isVisible(sel);
  const load = async () => { await p.goto(URL0, { timeout: 180000 }); await p.waitForSelector('#go', { timeout: 150000 }); await tap('#go'); await sleep(3500); };
  const stop = () => p.evaluate(() => { const D = __drive; D.P.vx = D.P.vz = 0; if ('vf' in D.P) D.P.vf = 0; if ('speed' in D.P) D.P.speed = 0; });
  await load();
  // Get out / in with a single tap each, car at rest
  for (let k = 0; k < 6; k++) { await stop(); await sleep(150); }
  ck('tExit visible in car', await vis('#tExit'), await p.textContent('#tExit'));
  await stop(); await tap('#tExit'); await sleep(1500); const c1 = await p.evaluate(() => __drive.car());
  ck('one tap on Get out = on foot', c1 === 'foot', c1);
  await shot(p, 'phone_foot_hud.png');
  ck('tExit visible on foot', await vis('#tExit'), await p.textContent('#tExit'));
  await tap('#tExit'); await sleep(1500); const c2 = await p.evaluate(() => __drive.car());
  ck('one tap on Get in = back in the car', c2 !== 'foot', c2);
  await stop(); await tap('#tExit'); await sleep(1500); ck('out again', await p.evaluate(() => __drive.car()) === 'foot');
  await p.evaluate(() => { const D = __drive; for (let i = 0; i < 18; i++) D.OWN.add(i); }); await sleep(1200);
  ck('3 quick slots + bag', await vis('#qbar') && (await p.locator('#qbar .qslot').count()) === 3 && await vis('#bagBtn'));
  await tap('#bagBtn'); await sleep(800); ck('bag opens dropdown', await vis('#wbar'));
  await shot(p, 'phone_bag_open.png');
  await tap('#wbar .wslot[data-gi="17"]'); await sleep(800);
  const g = await p.evaluate(() => ({ gun: __drive.GUN.i, qs: __drive.QS.s.slice(), open: !document.getElementById('wbar').hidden && getComputedStyle(document.getElementById('wbar')).display !== 'none' }));
  ck('picking Yeet from the bag equips it and puts it in a quick slot', g.gun === 17 && g.qs.includes(17), g);
  const other = g.qs.find(i => i !== 17 && i !== null), k = g.qs.indexOf(other);
  await tap(`#qbar .qslot:nth-of-type(${k + 1})`); await sleep(800);
  ck('tapping another quick slot switches to it', await p.evaluate(() => __drive.GUN.i) === other, { other });
  await tap(`#qbar .qslot:nth-of-type(${g.qs.indexOf(17) + 1})`); await sleep(800);
  ck('tapping the Yeet slot switches back', await p.evaluate(() => __drive.GUN.i) === 17);
  const saved = await p.evaluate(() => localStorage.getItem('dd-qs')); ck('dd-qs saved', saved && JSON.parse(saved).includes(17), saved);
  await shot(p, 'phone_qbar.png');
  await load(); const qs2 = await p.evaluate(() => JSON.stringify(__drive.QS.s)); ck('dd-qs restored after reload', qs2 === saved, { saved, qs2 });
  ck('no page errors', errs.length === 0, errs);
});
