// shared helpers for the race tests (on top of ag_jet/h.js). FILE (env) = the page under test.
const H = require('../../ag_jet/h.js');
if (!H.fs.readFileSync(H.FILE, 'utf8').includes("'dd-race'")) { console.error('FILE has no race block'); process.exit(2); }
async function prep(p, cash) {   // sun, cash, a plain ground car, auto-drive off
  await p.evaluate(c => { window.__wx.wxForce('sun'); const D = window.__drive; D.addCash(c - D.MONEY.v); if (D.foot()) D.getIn && D.getIn(); D.setCar(D.CARS.findIndex(q => q.id === 'hatch')); D.setAuto(false); }, cash == null ? 100000 : cash);
  await H.tick(p, 3);
}
async function toStart(p, ro, k) {   // at route ro's start line (k: a few metres to the side for extra players)
  await p.evaluate(([ro, k]) => { const D = window.__drive, X = window.__race; X.rcRoutes(); const R = X.RCR[ro], q = X.rcAt(R, -2 - 3 * (k || 0), (k || 0) % 2 ? 3 : -3); D.teleport(q[0], q[1], q[2]); D.P.vx = D.P.vz = 0; }, [ro, k || 0]);
  await H.tick(p, 3); await p.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; }); await H.tick(p, 2);
}
const st = p => p.evaluate(() => { const X = window.__race, D = window.__drive, o = X.rcLoad(), M = X.RC.me;
  return { cash: D.MONEY.v, ent: o.ent && Object.assign({}, o.ent), bets: o.bets.map(b => Object.assign({}, b)), paid: o.paid.slice(), hist: JSON.parse(JSON.stringify(o.hist)), me: M && { p: M.p, ft: M.ft, dq: M.dq, go: M.go, sp: M.sp.slice() },
    T: X.RC.T.map(T => ({ host: T.host, rid: T.s.rid, ph: T.s.ph, tl: +T.s.tl.toFixed(1), el: +T.s.el.toFixed(1), lk: T.s.lk, npc: T.s.npc, ent: T.s.ent.slice(), e: T.s.e, res: T.s.res, fin: [...T.fin], rej: [...T.rej], ack: [...T.ack] })),
    done: [...X.RC.done].map(([k, v]) => [k, v.ab ? 'ab' : (v.v || []).map(q => q[0])]), id: D.NET.me || 'solo', rep: window.__jobs.jbLoad().rep.racing, res: X.RC.resOn }; });
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: H.path.join(__dirname, 'shots', name) }); }
module.exports = Object.assign({}, H, { prep, toStart, st, shot });
