// a big TV in an owned house: the YouTube iframe is shown behind the canvas and the pixels in the TV hole are not black
const { ck, newCtx, load, main, sleep, shot, pixel } = require('./common');
main(async b => {
  const ctx = await newCtx(b, { viewport: { width: 1100, height: 700 } }, { youtube: 'fake' }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await load(p);
  const info = await p.evaluate(() => { const h = __drive.HOUSES.find(q => q.id === 'hC1'); return { x: h.x, z: h.z, in: h.in }; });
  const cx = (info.in.x0 + info.in.x1) / 2 - info.x, cz = info.in.z0 + 1.5 - info.z;
  await p.evaluate(([cx, cz]) => { localStorage.setItem('dd-homes', '["hC1"]'); localStorage.setItem('dd-furn', JSON.stringify({ hC1: [['bigtv', cx, 0, cz, Math.PI]] })); }, [cx, cz]);
  await load(p);
  await p.evaluate(() => { __drive.P.vx = 0; __drive.P.vz = 0; __drive.toggleFoot(); }); await sleep(4000);
  await p.evaluate(([x, z]) => { const D = __drive, h = D.HOUSES.find(q => q.id === 'hC1'); D.P.x = x; D.P.z = z; D.P.y = h.in.y + 0.05; }, [(info.in.x0 + info.in.x1) / 2, info.in.z0 + 6]);
  let st = null; const end = Date.now() + 60000;
  while (Date.now() < end) { st = await p.evaluate(() => ({ vis: __drive.TVP.vis, hidden: document.getElementById('tvFrame').hidden, z: getComputedStyle(document.getElementById('tvFrame')).zIndex })); if (st.vis && !st.hidden) break; await sleep(1000); }
  ck('TV iframe shown when looking at the TV', st && st.vis && !st.hidden, st);
  ck('#tvFrame sits behind the canvas (z-index -1)', st && st.z === '-1', st);
  await sleep(3000); await shot(p, 'tv.png');
  const buf = await p.screenshot();
  // sample a 5x5 grid over the TV picture (the player may stand in front of its centre): video pixels are bright magenta/yellow
  const pts = await p.evaluate(() => { const f = document.getElementById('tvFrame'), m = new DOMMatrix(getComputedStyle(f).transform), out = [];
    for (let i = 1; i <= 5; i++) for (let j = 1; j <= 5; j++) { const q = m.transformPoint(new DOMPoint(960 * i / 6, 540 * j / 6)); if (q.x > 0 && q.y > 0 && q.x < innerWidth && q.y < innerHeight) out.push([q.x, q.y]); } return out; });
  const rgbs = pts.length ? await pixel(b, buf, pts) : [], vivid = rgbs.filter(c => Math.max(...c) - Math.min(...c) > 80 && c[0] + c[1] + c[2] > 300).length;
  const colourful = { samples: pts.length, vivid, ok: vivid >= 3 };
  ck('the TV hole shows the video, not black', colourful.ok, colourful);
  ck('no page errors', errs.length === 0, errs);
});
