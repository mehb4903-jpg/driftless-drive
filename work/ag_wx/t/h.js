// weather test helpers. FILE (env) = the page under test (absolute path). GFX (env or opt) = ultra|classic|light (default ultra).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE; if (!FILE) { console.error('set FILE=/abs/path/index.html'); process.exit(2); }
if (!fs.readFileSync(FILE, 'utf8').includes('V123 weather: sun / rain / fog')) { console.error('FILE has no weather block: wrong file?'); process.exit(2); }
const THREE_LOCAL = '/tmp/claude-0/s/495735431475/scratchpad/pkgs/three/package/build/three.min.js';
const THREE = fs.existsSync(THREE_LOCAL) ? fs.readFileSync(THREE_LOCAL) : null;
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
let fails = 0, passes = 0;
const ok = (c, m, extra) => { if (c) { passes++; console.log('PASS', m); } else { fails++; console.log('FAIL', m, extra === undefined ? '' : JSON.stringify(extra)); } };
const done = () => { console.log(fails ? `${fails} FAIL, ${passes} PASS` : `ALL PASS (${passes})`); process.exitCode = fails ? 1 : 0; };
const INIT = ([tag, gfx]) => {
  try { localStorage.setItem('dd-gfx', gfx); } catch (e) {}
  window.__vt = 1.7e12; window.__peers = {}; window.__myPres = null;
  if (tag) window.claude = { use: async k => { if (k !== 'room') throw new Error('no ' + k); return {
    presence(o) { window.__myPres = JSON.parse(JSON.stringify(o)); return Promise.resolve(); },
    peers() { return [{ peer: tag, sameTab: true, kind: 'viewer', presence: window.__myPres, updatedAt: window.__vt }].concat(Object.values(window.__peers)); },
    onPeers() {}, onConnection(f) { try { f(true); } catch (e) {} }, join() { return Promise.reject(new Error('no join in mock')); } }; } };
};
async function page(br, opt) {
  opt = opt || {}; const ctx = await br.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, opt.ctx || {}));
  if (THREE) await ctx.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
  await ctx.route(/^https?:\/\/(?!cdnjs\.cloudflare\.com\/ajax\/libs\/three)/, r => /fonts\.googleapis/.test(r.request().url()) ? r.fulfill({ body: '', contentType: 'text/css' }) : r.abort());   // no outside network in tests
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e && e.stack || e))); p.on('console', m => { if (m.type() === 'error') p.errs.push('console: ' + m.text()); });
  await p.addInitScript(INIT, [opt.room || null, opt.gfx || process.env.GFX || 'ultra']);
  await p.goto('file://' + FILE, { timeout: 90000 }); await p.waitForFunction(() => window.__drive && window.__wx, null, { timeout: 90000 }); return p;
}
async function start(p, vt) {
  await p.evaluate((vt) => { const D = window.__drive; D.DTMAX.paused = true; window.__vt = vt || 1.7e12; D.NET.now = () => window.__vt; D.NET.sendT = 0; document.getElementById('go').click(); }, vt || 0);
  await tick(p, 5);
}
const tick = (p, n, dt) => p.evaluate(([n, dt]) => { const D = window.__drive; for (let i = 0; i < n; i++) { window.__vt += dt * 1000; D.tick(dt); } }, [n || 1, dt || 1 / 30]);
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(OUT, name) }); }
const calls = p => p.evaluate(() => { const D = window.__drive, r = D.rend(); r.info.autoReset = false; r.info.reset(); D.draw(); const c = r.info.render.calls; r.info.autoReset = !D.POST(); return c; });
module.exports = { chromium, FILE, OUT, ok, done, page, start, tick, shot, calls, fs, path };
