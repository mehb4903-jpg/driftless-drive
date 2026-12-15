// shared helpers for the business tests (on top of ag_jet/h.js). FILE (env) = the page under test.
// Date.now is mocked to the virtual clock window.__vt (set before the game's scripts run), so accrual, weather and the shared clock all move together.
const H = require('../../ag_jet/h.js');
if (!H.fs.readFileSync(H.FILE, 'utf8').includes("'dd-bizc'")) { console.error('FILE has no business block'); process.exit(2); }
const fs = H.fs, path = H.path; fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
const VT0 = 1767225600000 + 13 * 3600000;   // 1 Jan 2026 13:00 UTC
const HR = 3600000;
const DN_INIT = () => { const dn = Date.now.bind(Date); Date.now = () => (typeof window.__vt === 'number' ? Math.floor(window.__vt) : dn()); };
async function pageIn(ctx) {
  const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e && e.stack || e))); p.on('console', m => { if (m.type() === 'error') p.errs.push('console: ' + m.text()); });
  await p.addInitScript(() => { window.__vt = 1.7e12; window.__peers = {}; window.__myPres = null; }); await p.addInitScript(DN_INIT);
  await p.goto('file://' + H.FILE); await p.waitForFunction(() => window.__drive && window.__drive.SJ && window.__biz, null, { timeout: 120000 }); return p;
}
async function page(br, opt) { opt = opt || {}; const ctx = await br.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, opt.ctx || {})); return pageIn(ctx); }
async function boot(p, vt) { await H.start(p, vt || VT0); await p.evaluate(() => { window.__wx.wxForce('sun'); window.__drive.setAuto(false); }); await H.tick(p, 2); }
async function open(br, opt) { opt = opt || {}; const p = await page(br, opt); if (opt.clear !== false) await clear(p); await boot(p, opt.vt); return p; }
async function reload(p, vt) { await p.reload(); await p.waitForFunction(() => window.__drive && window.__drive.SJ && window.__biz, null, { timeout: 120000 }); await boot(p, vt); }
const clear = p => p.evaluate(() => { for (const k of ['dd-biz', 'dd-bizc', 'dd-haul', 'dd-ufo', 'dd-news', 'dd-race']) localStorage.removeItem(k); localStorage.setItem('dd-cash', '0'); window.__biz.BZ.mem = {}; });
async function foot(p) { await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; if (!D.foot()) D.getOut(true); }); await H.tick(p, 4); }
async function at(p, x, z, hd, y) {
  await p.evaluate(([x, z, hd, y]) => { const D = window.__drive; D.teleport(x, z, hd); if (y != null) D.P.y = y; D.P.vx = D.P.vz = D.P.vy = 0; D.AIM.yaw = hd; }, [x, z, hd, y]); await H.tick(p, 6);
  await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; }); await H.tick(p, 4);
}
/* stand at a business (on foot), facing it */
async function atBiz(p, id, off) { const q = await p.evaluate(id => window.__biz.bzPos(window.__biz.BZ.defs.get(id)), id); const yaw = q.yaw || 0, o = off == null ? 2.6 : off;
  await at(p, q.x + Math.sin(yaw) * o, q.z + Math.cos(yaw) * o, yaw + Math.PI); return q; }
const setT = (p, ms) => p.evaluate(ms => { window.__vt = ms; }, ms);
const now = p => p.evaluate(() => Date.now());
const cash = p => p.evaluate(() => window.__drive.MONEY.v);
const setCash = (p, v) => p.evaluate(v => window.__drive.addCash(v - window.__drive.MONEY.v), v);
const pend = (p, id) => p.evaluate(id => window.__biz.bzPending(id), id);
const st = p => p.evaluate(() => ({ S: window.__biz.bzState(), L: window.__biz.bzLocal() }));
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(__dirname, 'shots', name) }); }
const key = (p, code) => p.evaluate(code => { const e = new KeyboardEvent('keydown', { code, key: code.slice(-1).toLowerCase(), bubbles: true, cancelable: true }); window.dispatchEvent(e); window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code.slice(-1).toLowerCase(), bubbles: true })); return e.defaultPrevented; }, code);
module.exports = Object.assign({}, H, { VT0, HR, page, pageIn, boot, open, reload, clear, foot, at, atBiz, setT, now, cash, setCash, pend, st, shot, key });
