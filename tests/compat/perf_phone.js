// Phone perf probe (Pixel 7, Ultralight): draw calls / triangles per frame after a few seconds at the start area. Prints numbers; fails only on page errors.
const { ck, newCtx, load, main, sleep, devices } = require('./common');
main(async b => {
  const ctx = await newCtx(b, { ...devices['Pixel 7'], userAgent: devices['Pixel 7'].userAgent + ' DriftlessDriveApp' });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await load(p, { touch: true, ctx, wait: 4000 });
  await p.evaluate(() => { __drive.warp(-488); }); await sleep(3000);
  const r = [];
  for (let i = 0; i < 3; i++) { await p.evaluate(() => { __drive.tick(1 / 60); __drive.draw(); }); r.push(await p.evaluate(() => __drive.ri())); await sleep(500); }
  console.log('RI', JSON.stringify(r), 'pr', await p.evaluate(() => __drive.prCap()));
  ck('no page errors', errs.length === 0, errs);
});
