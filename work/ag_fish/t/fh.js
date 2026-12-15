// shared helpers for the fishing tests (on top of ag_jet/h.js). FILE (env) = the page under test.
const H = require('../../ag_jet/h.js');
if (!H.fs.readFileSync(H.FILE, 'utf8').includes('dd-haul')) { console.error('FILE has no fishing block'); process.exit(2); }
const fs = H.fs, path = H.path; fs.mkdirSync(path.join(__dirname, 'shots'), { recursive: true });
async function open(br, opt) { const p = await H.page(br, opt); await H.start(p, opt && opt.vt); await p.evaluate(() => { window.__wx.wxForce('sun'); window.__drive.setAuto(false); }); await H.tick(p, 2); return p; }
/* on foot at x, z facing heading (camera snapped behind) */
async function foot(p) { await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; if (!D.foot()) D.getOut(true); }); await H.tick(p, 4); }
async function at(p, x, z, hd, y) {
  await p.evaluate(([x, z, hd, y]) => { const D = window.__drive; D.teleport(x, z, hd); if (y != null) D.P.y = y; D.P.vx = D.P.vz = D.P.vy = 0; D.AIM.yaw = hd; }, [x, z, hd, y]); await H.tick(p, 6);
  await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; }); await H.tick(p, 4);
}
/* the end of North Harbour's pier, standing at its east rail facing east (open water) */
async function pier(p) { const q = await p.evaluate(() => { const h = window.__drive.POI.find(q => q.id === 'harbourN'); return { x: h.x + 3, z: h.z - 200 }; }); await foot(p); await at(p, q.x, q.z, -Math.PI / 2); return q; }
const haul = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__haul.load())));
const cash = p => p.evaluate(() => window.__drive.MONEY.v);
const F = p => p.evaluate(() => { const X = window.__fish.FI; return { st: X.st, act: X.act ? X.act.k : null, pan: X.pan }; });
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(__dirname, 'shots', name) }); }
module.exports = Object.assign({}, H, { open, foot, at, pier, haul, cash, F, shot });
