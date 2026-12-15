// Freeze: a frozen traffic car stops dead and drives again when the ice melts (scripted clock, no real-time waits).
const { ck, newCtx, main, sleep, URL0 } = require('./common');
main(async b => {
  const ctx = await newCtx(b, { viewport: { width: 900, height: 500 } });
  await ctx.addInitScript(() => { window.__T = Date.now(); Date.now = () => window.__T; });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.goto(URL0, { timeout: 180000 });
  await p.evaluate(() => { window.__drive.DTMAX.paused = true; }); await p.waitForSelector('#go', { timeout: 150000 }); await p.click('#go'); await sleep(2000);
  const tick = n => p.evaluate(n => { for (let i = 0; i < n; i++) { window.__T += 50; window.__drive.tick(0.05); } }, n);
  await tick(60);
  const pick = () => p.evaluate(() => { const P = window.__drive.P; let best = null, bd = 1e9; for (const n of window.__drive.npcs) { if (!n.live || n.mode || n.pup || n.stun > 0) continue; const d = Math.hypot(n.x - P.x, n.wz - P.z); if (d < bd && d > 12 && d < 90 && n.speed > 4) { bd = d; best = n; } } if (!best) return null; window.__car = best; return { idx: window.__drive.npcs.indexOf(best), speed: best.speed }; });
  let c = null; for (let i = 0; i < 8 && !c; i++) { c = await pick(); if (!c) await tick(20); }
  console.log('chosen car', JSON.stringify(c)); if (!c) { ck('found a moving traffic car to freeze', false); return; }
  const pos = () => p.evaluate(() => ({ x: window.__car.x, z: window.__car.wz, sp: window.__car.speed }));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let a = await pos(); await tick(20); let b2 = await pos(); ck('before the freeze the car is driving', dist(a, b2) > 4, { moved: dist(a, b2).toFixed(1), speed: b2.sp.toFixed(1) });
  await p.evaluate(() => { window.__car.frozen = 7; });                // same state freezeNpc sets
  await tick(20); const f0 = await pos(); await tick(40); const f1 = await pos();
  ck('frozen: the car stops dead (2 s later it has not moved)', dist(f0, f1) < 0.5 && f1.sp < 0.3, { moved: dist(f0, f1).toFixed(2), speed: f1.sp.toFixed(2) });
  await p.evaluate(() => { window.__car.frozen = 0; }); await tick(60); const u1 = await pos(); await tick(120); const u2 = await pos();   // longer window: a car that thaws at a red light still sets off within 6 s
  ck('after the ice melts it drives again', dist(u1, u2) > 2, { moved: dist(u1, u2).toFixed(1) });
  const nq = await p.evaluate(() => { window.__car.frozen = 7; const r = window.__drive.NET; return typeof window.__drive.netNq === 'function' ? window.__drive.netNq() : 'n/a'; }); console.log('netNq hook:', JSON.stringify(nq));
  ck('no page errors', errs.length === 0, errs);
});
