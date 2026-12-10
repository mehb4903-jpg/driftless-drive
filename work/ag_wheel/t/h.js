// shared helpers for the wheel tests. FILE (env) = the page under test.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE; if (!FILE) { console.error('set FILE=/abs/path/index.html'); process.exit(2); }
const SRC = fs.readFileSync(FILE, 'utf8');
if (!SRC.includes('function casDecor(')) { console.error('FILE has no casDecor: wrong file?'); process.exit(2); }
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) { passes++; console.log('PASS', m); } else { fails++; console.log('FAIL', m); } };
const done = () => { console.log(fails ? `${fails} FAIL, ${passes} PASS` : `ALL PASS (${passes})`); process.exitCode = fails ? 1 : 0; };
async function browser() { return chromium.launch(); }
async function page(br, opt) {
  opt = opt || {}; const ctx = opt.ctx || await br.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, opt.ctxOpt || {}));
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e && e.stack || e))); p.on('console', m => { if (m.type() === 'error') p.errs.push('console: ' + m.text()); });
  if (opt.init) await p.addInitScript(opt.init, opt.initArg);
  await p.goto('file://' + FILE); await p.waitForFunction(() => window.__drive && window.__drive.WHEEL, null, { timeout: 60000 }); p.ctx = ctx; return p;
}
async function start(p, opt) {    // start the game, freeze the clock, on foot
  await p.evaluate(() => { window.__drive.DTMAX.paused = true; document.getElementById('go').click(); });
  await p.waitForFunction(() => { try { return window.__drive && document.getElementById('go') && (window.__drive.P && true); } catch (e) { return false; } });
  await p.evaluate(() => { const D = window.__drive; for (let i = 0; i < 5; i++) D.tick(1 / 30); if (!D.foot()) D.getOut(true); for (let i = 0; i < 5; i++) D.tick(1 / 30); });
}
async function goCasino(p, x, z, h) {  // x, z relative to MALLI
  await p.evaluate(([x, z, h]) => { const D = window.__drive; D.teleport(D.MALLI.x + x, D.MALLI.z + z, h || 0); D.AIM.yaw = h || 0; D.AIM.pitch = 0; for (let i = 0; i < 10; i++) D.tick(1 / 30); }, [x, z, h]);
}
const tick = (p, n, dt) => p.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) window.__drive.tick(dt); }, [n || 1, dt || 1 / 30]);
module.exports = { chromium, FILE, SRC, ok, done, browser, page, start, goCasino, tick, path, fs, OUT: path.dirname(__dirname) };
