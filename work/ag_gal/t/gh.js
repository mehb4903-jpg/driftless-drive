// harness for the galleon tests: ag_mall2/t/mh.js (h4's mock room world, Date.now on the virtual clock __vt kept across reloads, per-page file,
// reload in the same context) plus our helpers. FILE (env) = the page under test; OLD defaults to v130.html (the mixed-version peer). One test at a time.
const path = require('path'); if (!process.env.OLD) process.env.OLD = path.resolve(__dirname, '../../v130.html');
const H = require('../../ag_mall2/t/mh.js');
const fs = require('fs');
if (!fs.readFileSync(H.FILE, 'utf8').includes('window.__gal = {')) { console.error('FILE has no galleon block'); process.exit(2); }
const G = (p, f, a) => p.evaluate(f, a);
const setT = (p, ms) => p.evaluate(ms => { window.__vt = ms; }, ms);
/* the next galleon storm after t (from the page's own schedule) */
const nextWin = (p, t) => p.evaluate(t => window.__gal.gnNext(t), t);
const rd = p => p.evaluate(() => window.__gal.gnRd());
const clearGal = p => p.evaluate(() => { localStorage.removeItem('dd-gal'); const G = window.__gal.GN; G.mem = null; G.carry = null; G.pry = null; G.secSig = ''; G.boxSig = ''; G.muS = undefined; G.mu = null; });
/* rank 10 diver with a rebreather, n undug maps in the haul */
async function prep(p, o) { o = o || {}; await p.evaluate(o => { const J = window.__jobs, r = J.jbLoad(); r.rep.diving = o.rep == null ? 1000 : o.rep; J.jbSave();
  const F = window.__fish, h = F.haulLoad(); h.tank = o.tank == null ? 3 : o.tank; F.haulSave(); for (let i = 0; i < (o.maps == null ? 1 : o.maps); i++) window.__haul.haulAdd({ k: 'map', t: 'chart', n: 'Treasure map #' + (i + 1), r: 4, val: 0, x: 900 + i, z: -1800, w: 20000, sd: 7 + i }); }, o);
  if (o.cash != null) await H.setCash(p, o.cash); }
/* go to the storm (a minute in) and swim at chest i, at its depth */
async function inStorm(p, w, m) { await setT(p, w.a + (m == null ? 60000 : m)); await H.tick(p, 3); }
async function atChest(p, i, dy) { const c = await p.evaluate(i => { const G = window.__gal, w = G.gnCur(Date.now()); return w ? G.gnPose(w).ch[i] : null; }, i); if (!c) return null;
  await H.foot(p); await p.evaluate(([c, dy]) => { const D = window.__drive; D.teleport(c.x + 0.8, c.z, 0); D.P.y = c.y + 0.6 + (dy || 0); D.P.vx = D.P.vy = D.P.vz = 0; }, [c, dy || 0]);
  for (let k = 0; k < 6; k++) { await H.tick(p, 1); await p.evaluate(([c, dy]) => { const D = window.__drive; D.P.x = c.x + 0.8; D.P.z = c.z; D.P.y = c.y + 0.6 + (dy || 0); D.P.vx = D.P.vy = D.P.vz = 0; window.__gal.GN.lx = null; }, [c, dy || 0]); }
  return c; }
/* pry chest i (prompt + press), wait for the lock round trip */
async function pry(p, i, how) { await atChest(p, i); await H.tick(p, 2); const a = await p.evaluate(() => window.__gal.GN.act); if (!a) return { act: null };
  if (how === 'key') await H.key(p, 'KeyF'); else await p.evaluate(() => window.__gal.gnDo());
  for (let k = 0; k < 14; k++) { await H.tick(p, 3, 1 / 15); await p.evaluate(([i]) => { const G = window.__gal, D = window.__drive, w = G.gnCur(Date.now()); if (!w) return; const c = G.gnPose(w).ch[i]; D.P.x = c.x + 0.8; D.P.z = c.z; D.P.y = c.y + 0.6; D.P.vx = D.P.vy = D.P.vz = 0; G.GN.lx = null; }, [i]); }
  await p.waitForTimeout(120); await H.tick(p, 2);
  return { act: a, carry: await p.evaluate(() => window.__gal.GN.carry && Object.assign({}, window.__gal.GN.carry)), pry: await p.evaluate(() => !!window.__gal.GN.pry) }; }
/* swim straight up in small steps (no jump), to the surface: the gold banks there */
async function surface(p) { for (let k = 0; k < 400; k++) { const y = await p.evaluate(() => { const D = window.__drive; D.P.y = Math.min(-0.36, D.P.y + 0.9); D.P.vy = 0; return D.P.y; }); await H.tick(p, 1, 1 / 30); if (y >= -0.36) break; }
  await H.tick(p, 4); await p.waitForTimeout(150); await H.tick(p, 3); }
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(SHOTS, name) }); }
module.exports = Object.assign({}, H, { SHOTS, shot, G, setT, nextWin, rd, clearGal, prep, inStorm, atChest, pry, surface });
