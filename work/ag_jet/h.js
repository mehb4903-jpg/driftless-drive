// shared helpers for the jet tests. FILE (env) = the page under test (absolute path).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE; if (!FILE) { console.error('set FILE=/abs/path/index.html'); process.exit(2); }
if (!fs.readFileSync(FILE, 'utf8').includes("type: 'sjet'")) { console.error('FILE has no sjet entry: wrong file?'); process.exit(2); }
const OUT = __dirname;
let fails = 0, passes = 0;
const ok = (c, m, extra) => { if (c) { passes++; console.log('PASS', m); } else { fails++; console.log('FAIL', m, extra === undefined ? '' : JSON.stringify(extra)); } };
const done = () => { console.log(fails ? `${fails} FAIL, ${passes} PASS` : `ALL PASS (${passes})`); process.exitCode = fails ? 1 : 0; };
/* a mock room: presence goes to window.__myPres; peers come from window.__peers (filled by the test) */
const ROOM_INIT = tag => {
  window.__vt = 1.7e12; window.__peers = {}; window.__myPres = null;
  if (tag) window.claude = { use: async k => { if (k !== 'room') throw new Error('no ' + k); return {
    presence(o) { window.__myPres = JSON.parse(JSON.stringify(o)); return Promise.resolve(); },
    peers() { return [{ peer: tag, sameTab: true, kind: 'viewer', presence: window.__myPres, updatedAt: window.__vt }].concat(Object.values(window.__peers)); },
    onPeers() {}, onConnection(f) { try { f(true); } catch (e) {} }, join() { return Promise.reject(new Error('no join in mock')); } }; } };
};
async function page(br, opt) {
  opt = opt || {}; const ctx = await br.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, opt.ctx || {}));
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e && e.stack || e))); p.on('console', m => { if (m.type() === 'error') p.errs.push('console: ' + m.text()); });
  await p.addInitScript(ROOM_INIT, opt.room || null);
  await p.goto('file://' + FILE); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 }); return p;
}
async function start(p, vt) {   /* vt: a fixed virtual clock, so the island's traffic is the same every run */
  await p.evaluate((vt) => { const D = window.__drive; D.DTMAX.paused = true; window.__vt = vt || Math.round((Date.now() + 60000) / 1000) * 1000; D.NET.now = () => window.__vt; D.NET.sendT = 0; document.getElementById('go').click(); }, vt || 0);
  await tick(p, 5);
}
const tick = (p, n, dt) => p.evaluate(([n, dt]) => { const D = window.__drive; for (let i = 0; i < n; i++) { window.__vt += dt * 1000; D.tick(dt); } }, [n || 1, dt || 1 / 30]);
async function copycat(p) {  // drive the Copycat (unlocked for the test)
  await p.evaluate(() => { const D = window.__drive; D.UNL.copycat = 1; const i = D.CARS.findIndex(c => c.id === 'copycat'); if (D.foot()) D.getIn && D.getIn(); D.setCar(i); D.setAuto(false); D.MORPH.cool = 0; });
  await tick(p, 3);
}
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(OUT, name) }); }
module.exports = { chromium, FILE, OUT, ok, done, page, start, tick, copycat, shot, fs, path };
