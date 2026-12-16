// harness for the volcano tests: ag_mall2/t/mh.js (mock room world, Date.now on the virtual clock __vt kept across reloads, per-page file, reload in the
// same context) plus our helpers. FILE (env) = the page under test; OLD defaults to v132.html (the mixed-version peer). One test at a time.
const path = require('path'); if (!process.env.OLD) process.env.OLD = path.resolve(__dirname, '../../v132.html');
const H = require('../../ag_mall2/t/mh.js');
const fs = require('fs');
if (!fs.readFileSync(H.FILE, 'utf8').includes('window.__volc = {')) { console.error('FILE has no volcano block'); process.exit(2); }
const setT = (p, ms) => p.evaluate(ms => { window.__vt = ms; }, ms);
const rd = p => p.evaluate(() => window.__volc.vcRd());
const clearVolc = p => p.evaluate(() => { localStorage.removeItem('dd-volc'); const V = window.__volc.VC; V.mem = null; V.rdS = undefined; V.rdO = null; V.outS = undefined; V.outV = null; V.secSig = ''; V.veinSig = ''; V.mt = 0; V.busy = false; });
/* the next eruption after t: { a, id, k } */
const nextE = (p, t) => p.evaluate(t => { const e = window.__volc.vcNext(t); return { a: e.a, id: e.id, k: e.k, j: e.j }; }, t);
/* time t into the field of an eruption: 8 min after its start (veins open), with a permit unless perm === false */
async function inField(p, e, after, perm) { await setT(p, e.a + (after == null ? 8 * 60000 : after)); await H.tick(p, 2);
  if (perm !== false) await p.evaluate(id => { const V = window.__volc, R = V.vcRd(); R.pm[id] = Date.now(); V.vcWr(R); }, e.id); await H.tick(p, 1); }
/* stand on foot on vein i of the current field (keep standing there for a few frames) */
async function atVein(p, i, off) { const v = await p.evaluate(i => { const V = window.__volc, e = V.vcPhase(Date.now()).e, q = V.vcFlows(e).veins[i]; return { x: q.x, z: q.z, y: q.y }; }, i);
  const o = off == null ? 1.2 : off;
  await p.evaluate(([v, o]) => { const D = window.__drive; D.teleport(v.x + o, v.z, 0); D.P.vx = D.P.vy = D.P.vz = 0; }, [v, o]);
  for (let k = 0; k < 5; k++) { await H.tick(p, 1); await p.evaluate(([v, o]) => { const D = window.__drive; D.P.x = v.x + o; D.P.z = v.z; D.P.y = Math.max(D.P.y, v.y - 0.5); D.P.vx = D.P.vy = D.P.vz = 0; }, [v, o]); }
  await H.tick(p, 2); return v; }
/* hold to mine vein i (how: 'key' | 'call' sets the hold flag | 'pad' | 'touch'), pinned in place; wait for the lock round trip */
async function mine(p, i, secs, how) { const v = await atVein(p, i); const act = await p.evaluate(() => window.__volc.VC.act && Object.assign({}, window.__volc.VC.act)); if (!act || act.off) return { act, r: null };
  if (how === 'key') await p.evaluate(() => { const e = new KeyboardEvent('keydown', { code: 'KeyF', key: 'f', bubbles: true, cancelable: true }); document.body.dispatchEvent(e); });
  else await p.evaluate(() => { window.__volc.VC.kHold = true; });
  const n = Math.ceil((secs || 6) * 15); const r0 = await p.evaluate(() => window.__volc.VC.last);
  for (let k = 0; k < n; k++) { await H.tick(p, 1, 1 / 15); await p.evaluate(v => { const D = window.__drive; D.P.x = v.x + 1.2; D.P.z = v.z; D.P.vx = D.P.vz = 0; }, v); if (k % 15 === 14) { const b = await p.evaluate(() => window.__volc.VC.busy || window.__volc.VC.mt === 0); if (b) await p.waitForTimeout(30); } }
  await p.waitForTimeout(150); await H.tick(p, 2);
  if (how === 'key') await p.evaluate(() => { document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF', key: 'f', bubbles: true })); }); else await p.evaluate(() => { window.__volc.VC.kHold = false; });
  return { act, r: await p.evaluate(() => window.__volc.VC.last) }; }
const settle = async p => { await p.waitForTimeout(150); await H.tick(p, 2); };
const SHOTS = path.join(__dirname, '..', 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(SHOTS, name) }); }
module.exports = Object.assign({}, H, { SHOTS, shot, setT, rd, clearVolc, nextE, inField, atVein, mine, settle });
