// smoke: loads, starts, runs 60 frames in the world and 60 in the mall with no page errors; the new counters exist
const { World } = require('../tools/harness');
(async () => { const w = await new World().start();
  await w.add('a'); await w.step(60);
  await w.ev('a', () => { const D = window.__drive; if (!D.foot()) D.toggleFoot(); D.mallGo(true); }); await w.step(60);
  const r = await w.ev('a', () => { const D = window.__drive; return { shops: D.SHOPS.map(s => s.def.id).join(','), n: Object.keys(D.SHOPDEF).length, ms: typeof D.msStock, pres: window.__lastPres ? window.__lastPres.length : -1 }; });
  console.log(JSON.stringify(r)); console.log('errors', JSON.stringify(w.errors));
  await w.end(); process.exit(w.errors.length ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
