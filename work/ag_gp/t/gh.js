// harness for the Grand Prix tests: ag_mall2/t/mh.js (h4's mock room world, Date.now on the virtual clock __vt kept across reloads, per-page file,
// reload in the same context) plus our helpers. FILE (env) = the page under test; OLD defaults to v129.html (the mixed-version peer). One test at a time.
const path = require('path'); if (!process.env.OLD) process.env.OLD = path.resolve(__dirname, '../../v129.html');
const H = require('../../ag_mall2/t/mh.js');
const fs = require('fs');
if (!fs.readFileSync(H.FILE, 'utf8').includes('window.__gp = {')) { console.error('FILE has no Grand Prix block'); process.exit(2); }
const SLOT = 2 * 3600000;
const K0 = Math.floor(H.VT0 / SLOT) + 4;                     /* a round that opens 7 h after VT0 (2026-01-01 20:00 UTC, a Thursday) */
const openAt = (k, m) => (k == null ? K0 : k) * SLOT + (m == null ? 60000 : m);   /* m ms after round k opens */
const G = (p, f, a) => p.evaluate(f, a);
const rd = p => p.evaluate(() => window.__gp.gxRd());
const clearGp = p => p.evaluate(() => { localStorage.removeItem('dd-gp'); window.__gp.GXS.mem = null; window.__gp.GXS.run = null; window.__gp.GXS.sig = ''; });
const setT = (p, ms) => p.evaluate(ms => { window.__vt = ms; }, ms);
const settle = p => p.evaluate(() => window.__gp.gxSettleNow());
const enter = p => p.evaluate(() => window.__gp.gxEnter());
/* enter round k (opening a minute in), drive it on the autopilot at v m/s; returns the finish time (0 = DNF) */
async function race(p, v, k, opt) { opt = opt || {}; await setT(p, openAt(k, opt.m)); await H.tick(p, 2);
  const r = await enter(p); if (!r || !r.ok) return { r };
  await H.tick(p, 14, 0.25); await p.evaluate(v => { window.__gp.GXS.auto = v; }, v);
  for (let i = 0; i < 900; i++) { await H.tick(p, 20, 0.25); const d = await p.evaluate(() => { const M = window.__gp.GXS.run; return M && M.done; }); if (d) break; }
  await p.evaluate(() => { window.__gp.GXS.auto = 0; }); await H.tick(p, 4); await p.waitForTimeout(150);
  return { r, run: await p.evaluate(() => Object.assign({}, window.__gp.GXS.run)) };
}
/* a ledger with results already in it (as if raced): res rows [k, pos, pts, purse, ft] */
const seedRes = (p, rows, extra) => p.evaluate(([rows, extra]) => { const G = window.__gp, R = G.gxRd(); for (const r of rows) { R.res.push(r); R.paid.push('e:' + r[0], 'r:' + r[0]); } Object.assign(R, extra || {}); G.gxWr(R); }, [rows, extra || null]);
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(SHOTS, name) }); }
module.exports = Object.assign({}, H, { SHOTS, shot, SLOT, K0, openAt, G, rd, clearGp, setT, settle, enter, race, seedRes });
/* an entry with a valid finish at v m/s (splits from the course's gates), as if driven in round k */
const seedEnt = (p, k, v, extra) => p.evaluate(([k, v, extra]) => { const G = window.__gp, R = G.gxRd(), C = G.gxRoute().cps, sp = C.map(c => Math.round(c.s / v * 1000));
  R.ent.push(Object.assign({ k, at: k * G.GXSLOT + 60000, car: 'coupe', vm: 580, sp, ft: sp[sp.length - 1], dq: 0 }, extra || {})); R.paid.push('e:' + k); G.gxWr(R); return sp[sp.length - 1]; }, [k, v, extra || null]);
module.exports.seedEnt = seedEnt;
