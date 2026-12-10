// smoke: the start screen loads and runs with no page errors; presence carries vt and stays small
const { World } = require('./tools/harness');
(async () => { const w = await new World().start(); const t0 = Date.now();
  const p = await w.add('a'); await w.step(60);
  const r = await w.ev('a', () => { const D = window.__drive; return { vk: !!D.VK, id: D.VK.id, out: D.VK.out, pres: window.__lastPres ? window.__lastPres.length : -1, vt: window.__lastPres ? JSON.stringify(JSON.parse(window.__lastPres).vt) : null, keys: window.__lastPres ? Object.keys(JSON.parse(window.__lastPres)).length : 0, sec: D.SHOPS.some(s => s.def.id === 'sec') }; });
  console.log(JSON.stringify(r)); console.log('errors', w.errors); console.log('took', (Date.now() - t0) / 1000, 's');
  await w.end(); process.exit(w.errors.length ? 1 : 0); })().catch(e => { console.error(e); process.exit(1); });
