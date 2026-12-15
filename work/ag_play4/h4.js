// 4-player harness built on the ag_jet/h.js pattern: mock room (window.__peers / __myPres), virtual clock (__vt),
// plus a mock named room for the casino (window.__casPres / __casPeers). FILE (env) = the page under test.
const H = require('../ag_jet/h.js');
const fs = require('fs'), path = require('path');
const THREE = fs.readFileSync('/tmp/claude-0/s/495735431475/scratchpad/pkgs/three/package/build/three.min.js');
const ROOM_INIT = tag => {
  window.__vt = 1.7e12; window.__peers = {}; window.__myPres = null; window.__casPres = null; window.__casPeers = {}; window.__casIn = false; window.__presMax = 0; window.__casMax = 0;
  const cas = { presence(o) { const j = JSON.stringify(o); window.__casMax = Math.max(window.__casMax, j.length); window.__casPres = JSON.parse(j); return Promise.resolve(); },
    peers() { return [{ peer: tag, sameTab: true, kind: 'viewer', presence: window.__casPres, updatedAt: window.__vt }].concat(Object.values(window.__casPeers)); },
    leave() { window.__casIn = false; window.__casPres = null; return Promise.resolve(); }, onPeers() {}, onConnection() {} };
  window.claude = { use: async k => { if (k !== 'room') throw new Error('no ' + k); return {
    presence(o) { const j = JSON.stringify(o); window.__presMax = Math.max(window.__presMax, j.length); window.__myPres = JSON.parse(j); return Promise.resolve(); },
    peers() { return [{ peer: tag, sameTab: true, kind: 'viewer', presence: window.__myPres, updatedAt: window.__vt }].concat(Object.values(window.__peers)); },
    onPeers() {}, onConnection(f) { try { f(true); } catch (e) {} },
    join(name) { if (name !== 'driftless-casino') return Promise.reject(new Error('no room ' + name)); window.__casIn = true; return Promise.resolve(cas); } }; } };
};
async function page(br, tag, vp) {
  const ctx = await br.newContext({ viewport: vp || { width: 1280, height: 720 } });
  await ctx.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
  await ctx.route(/fonts\.(googleapis|gstatic)/, r => r.abort());
  const p = await ctx.newPage(); p.tag = tag; p.ctx = ctx; p.errs = [];
  p.on('pageerror', e => p.errs.push(String(e && e.stack || e).slice(0, 600)));
  p.on('console', m => { if (m.type() === 'error' && !/favicon|net::ERR|Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text().slice(0, 300)); });
  await p.addInitScript(ROOM_INIT, tag);
  await p.goto('file://' + H.FILE); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 120000 });
  await p.evaluate(n => { try { localStorage.setItem('dd-name', n); } catch (e) {} window.__drive.NET.name = n; }, 'P' + tag.toUpperCase());
  return p;
}
const VT0 = 1767225600000 + 13 * 3600000;   // a fixed shared clock (1 Jan 2026 13:00 UTC)
class Q {   // a 4-page world
  constructor(br) { this.br = br; this.P = []; this.last = new Map(); }
  async add(tag) { const p = await page(this.br, tag); await H.start(p, VT0); this.P.push(p); return p; }
  get(tag) { return this.P.find(p => p.tag === tag); }
  async sync() {
    const st = await Promise.all(this.P.map(p => p.evaluate(() => [window.__myPres ? JSON.stringify(window.__myPres) : null, window.__vt, window.__casIn && window.__casPres ? JSON.stringify(window.__casPres) : null])));
    await Promise.all(this.P.map((p, i) => p.evaluate(([me, all]) => {
      for (const [tag, pr, vt, cp] of all) { if (tag === me) continue;
        const o = window.__peers[tag]; if (pr && (!o || o.j !== pr)) window.__peers[tag] = { peer: tag, sameTab: false, kind: 'viewer', presence: JSON.parse(pr), updatedAt: window.__vt, j: pr };
        const c = window.__casPeers[tag]; if (cp && window.__casIn) { if (!c || c.j !== cp) window.__casPeers[tag] = { peer: tag, sameTab: false, kind: 'viewer', presence: JSON.parse(cp), updatedAt: window.__vt, j: cp }; } else delete window.__casPeers[tag]; }
    }, [p.tag, this.P.map((q, j) => [q.tag, st[j][0], st[j][1], st[j][2]])])));
  }
  async step(n, dt) { for (let i = 0; i < (n || 1); i++) { await Promise.all(this.P.map(p => H.tick(p, 1, dt))); await this.sync(); } }
  async drop(tag) { const p = this.get(tag); this.P = this.P.filter(q => q !== p); await p.ctx.close(); await Promise.all(this.P.map(q => q.evaluate(t => { delete window.__peers[t]; delete window.__casPeers[t]; }, tag))); }
  async freeze(tag) { const p = this.get(tag); this.P = this.P.filter(q => q !== p); this.frozen = p; }   // stops ticking; its last presence stays with the others
  errs() { return this.P.flatMap(p => p.errs.map(e => p.tag + ': ' + e)); }
}
// teleport onto foot at x,z
const onFoot = (p, x, z, yaw) => p.evaluate(([x, z, yaw]) => { const D = window.__drive; D.setAuto(false); if (!D.foot()) D.getOut(true); if (!D.foot()) D.toggleFoot(); D.teleport(x, z, yaw || 0); }, [x, z, yaw || 0]);
const seen = p => p.evaluate(() => { const D = window.__drive; return [...D.NET.rem.values()].map(r => ({ id: r.id, n: r.name, c: r.carId, x: +r.pos.x.toFixed(1), y: +r.pos.y.toFixed(1), z: +r.pos.z.toFixed(1), vis: r.mesh.visible, hp: r.hpv })); });
const me = p => p.evaluate(() => { const D = window.__drive; return { x: +D.P.x.toFixed(1), y: +D.P.y.toFixed(1), z: +D.P.z.toFixed(1), foot: D.foot(), car: D.CARS && undefined, hp: D.HP.v, ph: D.PH.v, dead: D.HP.dead }; });
module.exports = Object.assign({}, H, { page, Q, VT0, onFoot, seen, me });
