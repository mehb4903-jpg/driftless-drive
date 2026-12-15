// shared helpers for the jobs tests (on top of ag_jet/h.js). FILE (env) = the page under test.
const H = require('../../ag_jet/h.js');
if (!H.fs.readFileSync(H.FILE, 'utf8').includes('dd-jobs')) { console.error('FILE has no jobs block'); process.exit(2); }
/* an independent copy of the pay formula from NOTES.txt */
function expectPay(r) {
  const V = { taxi: { std: [1], rush: [1.3], limo: [5], vip: [5, 'vip'] }, delivery: { pizza: [1], pkg: [1.2], ice: [1.1, 'heat'], frag: [1.8, 'frag'], crate: [3] } }[r.j][r.vr];
  const base = r.j === 'taxi' ? 150 + 0.6 * r.d : 220 + 0.8 * r.d, rank = 1 + 1.5 * (r.rank - 1) / 9;
  const wx = r.j === 'taxi' ? (r.wx === 'rain' || r.wx === 'storm' ? 1.5 : 1) : (V[1] === 'heat' && r.wx === 'heat' ? 1.5 : 1);
  const sp = 0.3 * Math.min(1, Math.max(0, (r.par - r.t) / r.par)), tip = 0.2 * Math.max(0, 1 - (V[1] === 'vip' ? 0.5 : 0.25) * r.hits), fv = V[1] === 'frag' ? Math.min(1, Math.max(0.2, r.fv)) : 1;
  const [lo, hi] = r.j === 'taxi' ? [200, 5000] : [300, 8000];
  return Math.min(hi, Math.max(lo, Math.round(base * rank * V[0] * wx * (1 + sp + tip) * fv)));
}
/* into a plain ground car (the Hatchback), auto-drive off, at a spot (heading along +x) */
async function ground(p, id) {
  await p.evaluate(id => { const D = window.__drive; if (D.foot()) D.getIn && D.getIn(); D.setCar(D.CARS.findIndex(c => c.id === id)); D.setAuto(false); }, id || 'hatch'); await H.tick(p, 3);
}
async function at(p, x, z, hd) { await p.evaluate(([x, z, hd]) => { const D = window.__drive; D.teleport(x, z, hd == null ? -Math.PI / 2 : hd); D.P.vx = D.P.vz = 0; }, [x, z, hd]); await H.tick(p, 3); await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; }); await H.tick(p, 2); }
/* a fare at a known curb next to you */
async function fareHere(p, vr, bi, bj, side) {
  return p.evaluate(([vr, bi, bj, side]) => { const J = window.__jobs; for (const f of J.JB.fares.splice(0)) { if (f.m) f.m.parent.remove(f.m); } const c = J.jbCurb(bi, bj, side, 0.5); J.jbAddFare(c, vr); J.JB.spT = 1e9; return c; }, [vr, bi || 9, bj || 3, side == null ? 0 : side]);
}
const run = p => p.evaluate(() => { const r = window.__jobs.jbLoad().run; return r ? JSON.parse(JSON.stringify(r)) : null; });
const cash = p => p.evaluate(() => window.__drive.MONEY.v);
const act = p => p.evaluate(() => { const a = window.__jobs.JB.act; return a ? { k: a.k, t: a.t, off: !!a.off } : null; });
async function pressF(p) { await p.keyboard.press('KeyF'); }
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: H.path.join(__dirname, 'shots', name) }); }
module.exports = Object.assign({}, H, { shot, expectPay, ground, at, fareHere, run, cash, act, pressF });
