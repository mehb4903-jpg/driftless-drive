// harness for the mall/billboard tests: ag_play4/h4.js's 4-page world (Q: mock room, presence sync, drop, freeze) plus
//  - Date.now mocked to the virtual clock window.__vt (the business core accrues on Date.now), kept across a reload (sessionStorage);
//  - a per-page file (FILE for the build under test, OLD for the v127 peer in mixed-version rooms);
//  - reload(p) in the same browser context (localStorage kept): a reconnect.
// FILE (env) = the page under test. Run one test at a time.
const H4 = require('../../ag_play4/h4.js');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE; if (!FILE) { console.error('set FILE=/abs/path/index.html'); process.exit(2); }
if (!fs.readFileSync(FILE, 'utf8').includes('window.__mall2 = {')) { console.error('FILE has no mall2 block'); process.exit(2); }
const W = path.resolve(__dirname, '../..'), OLD = process.env.OLD || path.join(W, 'v127.html');
const THREE = fs.readFileSync('/tmp/claude-0/s/495735431475/scratchpad/pkgs/three/package/build/three.min.js');
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
let fails = 0, passes = 0;
const ok = (c, m, extra) => { if (c) { passes++; console.log('PASS', m); } else { fails++; console.log('FAIL', m, extra === undefined ? '' : JSON.stringify(extra).slice(0, 600)); } };
const done = () => { console.log(fails ? `${fails} FAIL, ${passes} PASS` : `ALL PASS (${passes})`); process.exitCode = fails ? 1 : 0; };
const VT0 = 1767225600000 + 13 * 3600000, HR = 3600000;
const ROOM_INIT = tag => {
  if (typeof window.__vt !== 'number') { let sv = 0; try { sv = +sessionStorage.getItem('__vt') || 0; } catch (e) {} window.__vt = sv > 0 ? sv : 1.7e12; }
  window.__peers = {}; window.__myPres = null; window.__casPres = null; window.__casPeers = {}; window.__casIn = false; window.__presMax = 0; window.__casMax = 0; window.__presKeys = 0; window.__m2Max = 0;
  const dn = Date.now.bind(Date); Date.now = () => (typeof window.__vt === 'number' ? Math.floor(window.__vt) : dn());
  if (!tag) return;
  const cas = { presence(o) { const j = JSON.stringify(o); window.__casMax = Math.max(window.__casMax, j.length); window.__casPres = JSON.parse(j); return Promise.resolve(); },
    peers() { return [{ peer: tag, sameTab: true, kind: 'viewer', presence: window.__casPres, updatedAt: window.__vt }].concat(Object.values(window.__casPeers)); },
    leave() { window.__casIn = false; window.__casPres = null; return Promise.resolve(); }, onPeers() {}, onConnection() {} };
  window.claude = { use: async k => { if (k !== 'room') throw new Error('no ' + k); return {
    presence(o) { const j = JSON.stringify(o); window.__presMax = Math.max(window.__presMax, j.length); window.__presKeys = Math.max(window.__presKeys, Object.keys(o).length);
      if (o.m2 !== undefined) window.__m2Max = Math.max(window.__m2Max, JSON.stringify({ m2: o.m2 }).length - 2); window.__myPres = JSON.parse(j); return Promise.resolve(); },
    peers() { return [{ peer: tag, sameTab: true, kind: 'viewer', presence: window.__myPres, updatedAt: window.__vt }].concat(Object.values(window.__peers)); },
    onPeers() {}, onConnection(f) { try { f(true); } catch (e) {} },
    join(name) { if (name !== 'driftless-casino') return Promise.reject(new Error('no room ' + name)); window.__casIn = true; return Promise.resolve(cas); } }; } };
};
function hook(p) { p.errs = []; p.on('pageerror', e => p.errs.push(String(e && e.stack || e).slice(0, 600))); p.on('console', m => { if (m.type() === 'error' && !/favicon|net::ERR|Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text().slice(0, 300)); }); }
async function ctxNew(br, opt) { opt = opt || {}; const ctx = await br.newContext(Object.assign({ viewport: opt.vp || { width: 1280, height: 720 } }, opt.ctx || {}));
  await ctx.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' })); await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort()); return ctx; }
async function pageIn(ctx, tag, opt) { opt = opt || {}; const p = await ctx.newPage(); p.tag = tag; p.ctx = ctx; p.file = opt.file || FILE; hook(p); await p.addInitScript(ROOM_INIT, tag || null);
  await p.goto('file://' + p.file); await p.waitForFunction(nb => window.__drive && window.__drive.SJ && (!nb || window.__biz), p.file === FILE, { timeout: 120000 });
  if (tag) await p.evaluate(n => { try { localStorage.setItem('dd-name', n); } catch (e) {} window.__drive.NET.name = n; }, 'P' + tag.toUpperCase()); return p; }
const tick = (p, n, dt) => p.evaluate(([n, dt]) => { const D = window.__drive; for (let i = 0; i < n; i++) { window.__vt += dt * 1000; D.tick(dt); } }, [n || 1, dt || 1 / 30]);
async function start(p, vt) { await p.evaluate(vt => { const D = window.__drive; D.DTMAX.paused = true; window.__vt = vt; D.NET.now = () => window.__vt; D.NET.sendT = 0; if (window.__mall2 && !window.__mlShop) window.__mall2.ML.slT = 1e9; document.getElementById('go').click(); }, vt || VT0);   /* shoplifters off before the first frame: a reloaded page boots with slT 0 */
  await tick(p, 5); await p.evaluate(() => { if (window.__wx) window.__wx.wxForce('sun'); window.__drive.setAuto(false); if (window.__mall2 && !window.__mlShop) window.__mall2.ML.slT = 1e9; }); await tick(p, 2); }   /* NPC shoplifters off unless a test sets ML.slT = 0 (unit.js) or __mlShop */
const clearKeys = p => p.evaluate(() => { for (const k of ['dd-biz', 'dd-bizc', 'dd-bizg', 'dd-mallu', 'dd-mallr', 'dd-truck', 'dd-ftill', 'dd-haul', 'dd-ufo', 'dd-news', 'dd-race', 'dd-jobs']) localStorage.removeItem(k);
  localStorage.setItem('dd-cash', '0'); if (window.__biz) window.__biz.BZ.mem = {}; if (window.__mall2) window.__mall2.ML.mem = {}; });
async function open(br, tag, opt) { opt = opt || {}; const p = await pageIn(await ctxNew(br, opt), tag, opt); if (opt.clear !== false) await clearKeys(p); await start(p, opt.vt); return p; }
async function reload(p) { const vt = await p.evaluate(() => { sessionStorage.setItem('__vt', String(window.__vt)); return window.__vt; }); await p.reload();
  await p.waitForFunction(nb => window.__drive && window.__drive.SJ && (!nb || window.__biz), p.file === FILE, { timeout: 120000 }); if (p.tag) await p.evaluate(n => { window.__drive.NET.name = n; }, 'P' + p.tag.toUpperCase());
  await start(p, vt); await p.evaluate(() => sessionStorage.removeItem('__vt')); }
class Q extends H4.Q {   /* h4's world, but our pages (clock, file) and our tick */
  async add(tag, opt) { const p = await open(this.br, tag, Object.assign({ vt: VT0 }, opt || {})); this.P.push(p); return p; }
  async step(n, dt) { for (let i = 0; i < (n || 1); i++) { await Promise.all(this.P.map(p => tick(p, 1, dt))); await this.sync(); } }
  async reload(tag) { const p = this.get(tag); await reload(p); const vts = await Promise.all(this.P.map(q => q.evaluate(() => window.__vt))); const v = Math.max(...vts);
    await Promise.all(this.P.map(q => q.evaluate(v => { window.__vt = v; }, v))); await this.sync(); return p; }
}
const cash = p => p.evaluate(() => window.__drive.MONEY.v);
const setCash = (p, v) => p.evaluate(v => window.__drive.addCash(v - window.__drive.MONEY.v), v);
async function foot(p) { await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; if (!D.foot()) D.getOut(true); }); await tick(p, 4); }
async function at(p, x, z, hd, y) { await p.evaluate(([x, z, hd, y]) => { const D = window.__drive; D.teleport(x, z, hd); if (y != null) D.P.y = y; D.P.vx = D.P.vz = D.P.vy = 0; D.AIM.yaw = hd; }, [x, z, hd, y]); await tick(p, 6);
  await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; }); await tick(p, 4); }
/* stand on foot at a mall unit's till (enter the mall first) */
async function atTill(p, ui, back) { await foot(p); const t = await p.evaluate(i => { const M = window.__mall2, t = M.mlTill(M.MLU[i]); return { x: t.x, z: t.z, y: t.y, sd: t.sd }; }, ui);
  await at(p, t.x - (back || 0) * t.sd, t.z, t.sd > 0 ? -Math.PI / 2 : Math.PI / 2, t.y + 0.1); return t; }
async function atBoard(p, bi, off) { await foot(p); const q = await p.evaluate(i => window.__mall2.mlBPos(window.__mall2.MLB[i]), bi); const o = off == null ? 2.6 : off; await at(p, q.x + Math.sin(q.yaw) * o, q.z + Math.cos(q.yaw) * o, q.yaw + Math.PI); return q; }
const key = (p, code) => p.evaluate(code => { const e = new KeyboardEvent('keydown', { code, key: code.slice(-1).toLowerCase(), bubbles: true, cancelable: true }); const t = document.activeElement || document.body; t.dispatchEvent(e); t.dispatchEvent(new KeyboardEvent('keyup', { code, key: code.slice(-1).toLowerCase(), bubbles: true })); return e.defaultPrevented; }, code);
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(SHOTS, name) }); }
const M2 = (p, f, a) => p.evaluate(f, a);
module.exports = { chromium: H4.chromium, fs, path, FILE, OLD, W, SHOTS, ok, done, VT0, HR, ROOM_INIT, ctxNew, pageIn, tick, start, open, reload, clearKeys, Q, cash, setCash, foot, at, atTill, atBoard, key, shot, M2 };
