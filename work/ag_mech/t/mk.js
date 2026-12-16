// harness for the crawler tests: ag_mall2/t/mh.js (mock room world, Date.now on the virtual clock __vt kept across reloads, per-page file, reload in the
// same context) plus our helpers. FILE (env) = the page under test; OLD defaults to v131.html (the mixed-version peer). One test at a time.
const path = require('path'); if (!process.env.OLD) process.env.OLD = path.resolve(__dirname, '../../v131.html');
const H = require('../../ag_mall2/t/mh.js');
const fs = require('fs');
if (!fs.readFileSync(H.FILE, 'utf8').includes('window.__mech = {')) { console.error('FILE has no crawler block'); process.exit(2); }
const setT = (p, ms) => p.evaluate(ms => { window.__vt = ms; }, ms);
const rd = p => p.evaluate(() => window.__mech.cwRd());
const clearMech = p => p.evaluate(() => { localStorage.removeItem('dd-mech'); const C = window.__mech.CW; C.mem = null; C.usedS = undefined; C.used = null; C.secSig = ''; C.dispId = ''; });
/* five pieces of set s (0 relay .. 3 pilot) into the haul -> their ids */
const giveSet = (p, s, skip) => p.evaluate(([s, skip]) => { const sets = [['relay', 2000], ['garden', 3500], ['hull', 6000], ['pilot', 12000]], M = [1, 1.3, 1.7, 2.4, 3.6], ids = [];
  for (let i = 0; i < 5; i++) { if (skip === i) continue; ids.push(window.__haul.haulAdd({ k: 'ufo', t: sets[s][0] + '-' + i, n: 'Piece ' + i, r: i, val: Math.round(sets[s][1] * M[i]), sd: 100 + i, src: 'ufo' })); }
  window.__fish.FI.rec = null; return ids; }, [s, skip == null ? -1 : skip]);
/* stand (or stop the car) on the hangar apron */
async function atSite(p) { const s = await p.evaluate(() => { const q = window.__mech.cwSite(); return { ax: q.ax, az: q.az, yaw: q.yaw }; }); await H.at(p, s.ax, s.az, s.yaw); await H.tick(p, 2); return s; }
/* the crawler, unlocked and driven */
async function ride(p) { await p.evaluate(() => { const D = window.__drive, M = window.__mech; D.unlock(M.CWCAR.id); if (D.foot()) { D.P.vx = D.P.vz = 0; } D.setCar(M.CWI); }); await H.tick(p, 4); }
const settle = async p => { await p.waitForTimeout(150); await H.tick(p, 2); };
/* night at the hangar: set the time of day */
const night = (p, on) => p.evaluate(on => { const P = 540000, w = on ? 470000 : 200000; let t = Math.floor(window.__vt / P) * P + w; if (t <= window.__vt) t += P; window.__vt = t; }, on).then(() => H.tick(p, 2));   /* 400 s of day, 140 s of night on the shared clock: forward to the middle of the next night (or day) */
const keyDown = (p, code, on) => p.evaluate(([c, on]) => { window.__drive.keys[c] = on; }, [code, on]);
const SHOTS = path.join(__dirname, '..', 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(SHOTS, name) }); }
module.exports = Object.assign({}, H, { SHOTS, shot, setT, rd, clearMech, giveSet, atSite, ride, settle, night, keyDown });
