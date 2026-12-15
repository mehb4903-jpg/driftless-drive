// integration harness: pages on any file (FILE env = the merged page under test; V126 = the old client), virtual clock via Date.now mock.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE; if (!FILE) { console.error('set FILE=/abs/path/index.html'); process.exit(2); }
const W = path.resolve(__dirname, '../..'), V126 = process.env.V126 || path.join(W, 'v126.html');
let fails = 0, passes = 0;
const ok = (c, m, extra) => { if (c) { passes++; console.log('PASS', m); } else { fails++; console.log('FAIL', m, extra === undefined ? '' : JSON.stringify(extra)); } };
const done = () => { console.log(fails ? `${fails} FAIL, ${passes} PASS` : `ALL PASS (${passes})`); process.exitCode = fails ? 1 : 0; };
const VT0 = 1767225600000 + 13 * 3600000, HR = 3600000;
const ROOM_INIT = tag => {
  if (typeof window.__vt !== 'number') { let sv = 0; try { sv = +sessionStorage.getItem('__vt') || 0; } catch (e) {} window.__vt = sv > 0 ? sv : 1.7e12; }   /* a reload keeps the virtual clock (see reload) */ window.__peers = {}; window.__myPres = null;
  const dn = Date.now.bind(Date); Date.now = () => (typeof window.__vt === 'number' ? Math.floor(window.__vt) : dn());
  if (tag) window.claude = { use: async k => { if (k !== 'room') throw new Error('no ' + k); return {
    presence(o) { window.__myPres = JSON.parse(JSON.stringify(o)); return Promise.resolve(); },
    peers() { return [{ peer: tag, sameTab: true, kind: 'viewer', presence: window.__myPres, updatedAt: window.__vt }].concat(Object.values(window.__peers)); },
    onPeers() {}, onConnection(f) { try { f(true); } catch (e) {} }, join() { return Promise.reject(new Error('no join in mock')); } }; } };
};
function hook(p) { p.errs = []; p.on('pageerror', e => p.errs.push(String(e && e.stack || e).slice(0, 500))); p.on('console', m => { if (m.type() === 'error' && !/favicon|net::ERR|Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text().slice(0, 300)); }); }
async function ctxNew(br, opt) { return br.newContext(Object.assign({ viewport: { width: 1280, height: 720 } }, (opt && opt.ctx) || {})); }
async function pageIn(ctx, opt) { opt = opt || {}; const p = await ctx.newPage(); hook(p); await p.addInitScript(ROOM_INIT, opt.room || null);
  await p.goto('file://' + (opt.file || FILE)); await p.waitForFunction(() => window.__drive && window.__drive.SJ && window.__ufo, null, { timeout: 120000 }); return p; }
async function page(br, opt) { return pageIn(await ctxNew(br, opt), opt); }
const tick = (p, n, dt) => p.evaluate(([n, dt]) => { const D = window.__drive; for (let i = 0; i < n; i++) { window.__vt += dt * 1000; D.tick(dt); } }, [n || 1, dt || 1 / 30]);
async function start(p, vt) { await p.evaluate(vt => { const D = window.__drive; D.DTMAX.paused = true; window.__vt = vt; D.NET.now = () => window.__vt; D.NET.sendT = 0; document.getElementById('go').click(); }, vt || VT0);
  await tick(p, 5); await p.evaluate(() => { window.__wx.wxForce('sun'); window.__drive.setAuto(false); }); await tick(p, 2); }
async function at(p, x, z, hd) { await p.evaluate(([x, z, hd]) => { const D = window.__drive; D.teleport(x, z, hd); D.P.vx = D.P.vz = D.P.vy = 0; D.AIM.yaw = hd; }, [x, z, hd]); await tick(p, 6); await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; }); await tick(p, 4); }
async function foot(p) { await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; if (!D.foot()) D.getOut(true); }); await tick(p, 4); }
const cash = p => p.evaluate(() => window.__drive.MONEY.v);
const setCash = (p, v) => p.evaluate(v => window.__drive.addCash(v - window.__drive.MONEY.v), v);
const key = (p, code) => p.evaluate(code => { const e = new KeyboardEvent('keydown', { code, key: code.slice(-1).toLowerCase(), bubbles: true, cancelable: true }); const t = document.activeElement || document.body; t.dispatchEvent(e); t.dispatchEvent(new KeyboardEvent('keyup', { code, key: code.slice(-1).toLowerCase(), bubbles: true })); return e.defaultPrevented; }, code);
async function reload(p) { const vt = await p.evaluate(() => { sessionStorage.setItem('__vt', String(window.__vt)); return window.__vt; }); await p.reload();
  await p.waitForFunction(() => window.__drive && window.__drive.SJ && window.__ufo, null, { timeout: 120000 }); await start(p, vt); await p.evaluate(() => sessionStorage.removeItem('__vt')); }
const wipe = p => p.evaluate(() => { for (const k of ['dd-biz', 'dd-bizc', 'dd-truck', 'dd-ftill', 'dd-haul', 'dd-jobs', 'dd-race', 'dd-ufo', 'dd-news']) localStorage.removeItem(k);
  if (window.__biz) window.__biz.BZ.mem = {}; const X = window.__truck; if (X) { X.FT.rec = null; X.FT.tm = null; X.FT.tillId = null; } try { window.__fish.FI.rec = null; } catch (e) {} try { window.__jobs.JB.rec = null; } catch (e) {} try { window.__race.RC.rec = null; } catch (e) {} });
/* every visible prompt-like button at the prompt slot */
const prompts = p => p.evaluate(() => ['bzP', 'ftP', 'fiP', 'jbP', 'rcP', 'ufP', 'ocAct', 'shopP', 'casP', 'atmP', 'gateP', 'safeP', 'homeP', 'moonP', 'atkP', 'venP', 'camP'].filter(id => { const e = document.getElementById(id); if (!e || e.hidden) return false; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; }));
const SHOTPRE = path.basename(FILE) === 'index.html' ? '' : path.basename(FILE).replace(/\.html$/, '') + '-';   /* a baseline run (m127.html) does not overwrite the glue build's shots */
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(__dirname, 'shots', SHOTPRE + name) }); }
fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
module.exports = { SHOTPRE, chromium, fs, path, FILE, V126, W, ok, done, VT0, HR, ROOM_INIT, ctxNew, pageIn, page, tick, start, reload, at, foot, cash, setCash, key, wipe, prompts, shot };
