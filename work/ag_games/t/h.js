// shared helpers for the casino games tests. FILE (env) = the page under test (required).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE; if (!FILE) { console.error('set FILE=/abs/path/index.html'); process.exit(2); }
if (!fs.readFileSync(FILE, 'utf8').includes('function casDecor(')) { console.error('FILE has no casDecor: wrong file?'); process.exit(2); }
const THREE = path.resolve(__dirname, '../../../pkgs/three/package/build/three.min.js');
let fails = 0, passes = 0;
const ok = (c, m) => { if (c) { passes++; console.log('PASS', m); } else { fails++; console.log('FAIL', m); } };
const done = () => { console.log(fails ? `${fails} FAIL, ${passes} PASS` : `ALL PASS (${passes})`); process.exitCode = fails ? 1 : 0; };
const PAD = () => { window.__pad = null; const mk = () => ({ id: 'test pad', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), timestamp: 0 });
  window.__padMk = () => (window.__pad = mk()); window.__padSet = (i, v) => { const b = window.__pad.buttons[i]; b.pressed = !!v; b.value = v ? 1 : 0; };
  Object.defineProperty(navigator, 'getGamepads', { value: () => (window.__pad ? [window.__pad] : []), configurable: true }); };
async function browser() { return chromium.launch(); }
async function page(br, opt) {
  opt = opt || {}; const ctx = opt.ctx || await br.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, opt.ctxOpt || {}));
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e && e.stack || e))); p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|net::/.test(m.text())) p.errs.push('console: ' + m.text()); });
  await p.route('**/three.min.js', r => r.fulfill({ path: THREE, contentType: 'application/javascript' })); await p.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  await p.addInitScript(PAD); if (opt.init) await p.addInitScript(opt.init, opt.initArg);
  await p.goto('file://' + FILE); await p.waitForFunction(() => window.__drive && window.__games, null, { timeout: 90000 }); p.ctx = ctx; return p;
}
async function start(p) {
  await p.evaluate(() => { window.__drive.DTMAX.paused = true; document.getElementById('go').click(); });
  await p.evaluate(() => { const D = window.__drive; for (let i = 0; i < 5; i++) D.tick(1 / 30); if (!D.foot()) D.getOut(true); for (let i = 0; i < 5; i++) D.tick(1 / 30); });
}
async function goTo(p, x, z, h) { await p.evaluate(([x, z, h]) => { const D = window.__drive; D.teleport(x, z, h || 0); D.AIM.yaw = h || 0; D.AIM.pitch = 0; for (let i = 0; i < 6; i++) D.tick(1 / 30); }, [x, z, h]); }
async function goM(p, id) { const s = await p.evaluate(id => window.__games.CGM.find(m => m.id === id).seat, id); await goTo(p, s[0] + Math.sin(s[2]) * 0.3, s[1] + Math.cos(s[2]) * 0.3, s[2]); }
const tick = (p, n, dt) => p.evaluate(([n, dt]) => { for (let i = 0; i < n; i++) window.__drive.tick(dt); }, [n || 1, dt || 1 / 30]);
const cash = (p, v) => p.evaluate(v => { const D = window.__drive; D.MONEY.v = v; D.addCash(0); }, v);
const st = p => p.evaluate(() => { const D = window.__drive, G = window.__games, r = JSON.parse(localStorage.getItem('dd-casino') || '{}'); return { cash: D.MONEY.v, on: D.CAS.on, want: D.CAS.want && D.CAS.want.name, cg: r.cg || null, paid: r.cgPaid || [], won: r.won, day: r.day, an: G.CG.an && G.CG.an.k, last: G.CG.last, err: G.CG.err, btn: document.getElementById('casP').hidden ? null : document.getElementById('casP').textContent, ph: document.getElementById('cmPh').textContent, msg: document.getElementById('cgM').textContent, panel: !document.getElementById('cas').hidden, cls: document.getElementById('cas').className, P: [D.P.x, D.P.z] }; });
const shot = async (p, name) => { await p.evaluate(() => { window.__drive.tick(1 / 30); window.__drive.draw(); }); await p.screenshot({ path: path.join(path.dirname(__dirname), name) }); };
module.exports = { shot, chromium, FILE, ok, done, browser, page, start, goTo, goM, tick, cash, st, path, fs, OUT: path.dirname(__dirname) };
