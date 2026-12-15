// shared helpers for the UFO / photo / night market tests (on top of ag_jet/h.js). FILE (env) = the page under test.
const H = require('../../ag_jet/h.js');
if (!H.fs.readFileSync(H.FILE, 'utf8').includes('dd-ufo')) { console.error('FILE has no UFO block'); process.exit(2); }
const fs = H.fs, path = H.path; fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
const VT0 = 1767225600000 + 13 * 3600000;   // 1 Jan 2026 13:00 UTC
async function boot(p, vt) { await p.waitForFunction(() => window.__drive && window.__drive.SJ && window.__ufo, null, { timeout: 120000 }); await H.start(p, vt || VT0); await p.evaluate(() => { window.__wx.wxForce('sun'); window.__drive.setAuto(false); }); await H.tick(p, 2); }
async function open(br, opt) { opt = opt || {}; const p = await H.page(br, opt); await boot(p, opt.vt); return p; }
async function reload(p, vt) { await p.reload(); await boot(p, vt); }
async function foot(p) { await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; if (!D.foot()) D.getOut(true); }); await H.tick(p, 4); }
async function at(p, x, z, hd, y) {
  await p.evaluate(([x, z, hd, y]) => { const D = window.__drive; D.teleport(x, z, hd); if (y != null) D.P.y = y; D.P.vx = D.P.vz = D.P.vy = 0; D.AIM.yaw = hd; }, [x, z, hd, y]); await H.tick(p, 6);
  await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; }); await H.tick(p, 4);
}
/* jump the virtual clock to ms (absolute shared time) */
const setT = (p, ms) => p.evaluate(ms => { window.__vt = ms; }, ms);
const haul = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__haul.load())));
const cash = p => p.evaluate(() => window.__drive.MONEY.v);
const setCash = (p, v) => p.evaluate(v => window.__drive.addCash(v - window.__drive.MONEY.v), v);
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(__dirname, 'shots', name) }); }
/* the first event whose hover phase covers some time after ms: { k, a, b, x, z } */
const nextEv = (p, ms) => p.evaluate(ms => { const U = window.__ufo, e = U.ufNext(ms); return JSON.parse(JSON.stringify(e)); }, ms);
module.exports = Object.assign({}, H, { VT0, boot, open, reload, foot, at, setT, haul, cash, setCash, shot, nextEv });
/* aim the on-foot camera at (x, y, z): a coarse search over heading and pitch for the best framing score of that point */
async function aim(p, x, y, z) {
  await p.evaluate(([x, z]) => { const D = window.__drive; const h = Math.atan2(-(x - D.P.x), -(z - D.P.z)); D.AIM.yaw = h; D.P.heading = h; }, [x, z]); await H.tick(p, 3);
  let best = [-1, 0];
  for (const pi of [-0.4, -0.2, 0, 0.15, 0.3, 0.45, 0.6, 0.8, 1.0]) { const s = await p.evaluate(([pi, x, y, z]) => { const D = window.__drive, U = window.__ufo; D.AIM.pitch = pi; D.tick(1 / 30); D.tick(1 / 30); const g = U.nwGrade({ k: 'crash', x, y, z }); return g ? 1 - Math.hypot(...(() => { const v = new (D.cam().position.constructor)(x, y, z).project(D.cam()); return [v.x, v.y]; })()) : -1; }, [pi, x, y, z]); if (s > best[0]) best = [s, pi]; }
  for (const d of [-0.08, -0.04, 0, 0.04, 0.08]) { const pi = best[1] + d; const s = await p.evaluate(([pi, x, y, z]) => { const D = window.__drive, U = window.__ufo; D.AIM.pitch = pi; D.tick(1 / 30); D.tick(1 / 30); const v = new (D.cam().position.constructor)(x, y, z).project(D.cam()); return U.nwGrade({ k: 'crash', x, y, z }) ? 1 - Math.hypot(v.x, v.y) : -1; }, [pi, x, y, z]); if (s > best[0]) best = [s, pi]; }
  await p.evaluate(pi => { window.__drive.AIM.pitch = pi; }, best[1]); await H.tick(p, 3); return best;
}
module.exports.aim = aim;
