// shared helpers for the food truck tests (on top of ag_jet/h.js and ag_ufo/t/uh.js). FILE (env) = the page under test.
const U = require('../../ag_ufo/t/uh.js');
if (!U.fs.readFileSync(U.FILE, 'utf8').includes('dd-truck')) { console.error('FILE has no food truck block'); process.exit(2); }
const fs = U.fs, path = U.path; fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
async function boot(p, vt) { await p.waitForFunction(() => window.__drive && window.__drive.SJ && window.__ufo && window.__truck, null, { timeout: 120000 }); await U.start(p, vt || U.VT0); await p.evaluate(() => { window.__wx.wxForce('sun'); window.__drive.setAuto(false); }); await U.tick(p, 2); }
async function open(br, opt) { opt = opt || {}; const p = await U.page(br, opt); await boot(p, opt.vt); return p; }
async function reload(p, vt) { await p.reload(); await boot(p, vt); await p.waitForFunction(() => !window.__truck.ftLoad().own || window.__truck.FTL.held, null, { timeout: 5000 }).catch(() => {}); }
/* wipe every save this block touches (and the haul), then forget the in-memory copies */
const wipe = p => p.evaluate(() => { for (const k of ['dd-truck', 'dd-ftill', 'dd-haul', 'dd-jobs', 'dd-race']) localStorage.removeItem(k); const X = window.__truck; X.FT.rec = null; X.FT.tm = null; X.FT.tillId = null; window.__fish.FI.rec = null; try { window.__jobs.JB.rec = null; } catch (e) {} try { window.__race.RC.rec = null; } catch (e) {} });
/* own the truck (paying for it) and sit in it at x, z */
async function own(p, cash) { await U.setCash(p, cash || 200000); await p.evaluate(() => window.__truck.ftBuy()); await p.waitForFunction(() => window.__truck.FTL.held, null, { timeout: 5000 }); }
async function drive(p, x, z, hd) { await p.evaluate(() => { const D = window.__drive; if (D.foot()) D.getIn && D.getIn(); window.__truck.ftDriveIt(); }); await U.tick(p, 2); if (x != null) await U.at(p, x, z, hd || 0); }
const st = p => p.evaluate(() => { const X = window.__truck, F = X.FT; return { act: F.act && F.act.k, pan: F.pan, on: F.srv.on, q: F.srv.q.length, sold: F.srv.sold, earn: F.srv.earn, till: X.ftTill(), car: window.__drive.car(), own: X.ftLoad().own }; });
const key = (p, code) => p.evaluate(code => { const e = new KeyboardEvent('keydown', { code, key: code.slice(-1).toLowerCase(), bubbles: true, cancelable: true }); const t = document.activeElement || document.body; t.dispatchEvent(e); t.dispatchEvent(new KeyboardEvent('keyup', { code, key: code.slice(-1).toLowerCase(), bubbles: true })); return e.defaultPrevented; }, code);
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(__dirname, 'shots', name) }); }
/* a downtown street spot with nothing else around (no curb fare, no kiosk) */
const SPOT = [-600, -240, 0];
module.exports = Object.assign({}, U, { boot, open, reload, wipe, own, drive, st, key, shot, SPOT });
