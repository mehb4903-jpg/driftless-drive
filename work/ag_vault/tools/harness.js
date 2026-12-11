// Two-player harness for the home vaults: separate browser contexts (own localStorage), a mock 'room' relayed through node,
// a shared virtual clock (NET.now = __vt) and manual frames (__drive.tick). FILE = the page under test.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const FILE = process.env.FILE; if (!FILE) { console.error('set FILE=/abs/path'); process.exit(2); } console.error('FILE', FILE);
const THREE = fs.readFileSync(path.join(__dirname, 'three.min.js'));

function serve() {
  return new Promise(res => { const srv = http.createServer((q, r) => { if (q.url.startsWith('/index.html')) { r.writeHead(200, { 'content-type': 'text/html' }); r.end(fs.readFileSync(FILE)); } else { r.writeHead(404); r.end(); } });
    srv.listen(0, '127.0.0.1', () => res(srv)); });
}
const MOCK = () => {
  const me = 'p' + Math.random().toString(36).slice(2, 9); let self = null; const others = new Map();
  window.__mockIn = (peer, json) => { if (json === null) others.delete(peer); else others.set(peer, { presence: JSON.parse(json), t: Date.now() }); };
  window.__mockPeer = me; window.__mockPeers = () => [...others.keys()];
  const room = { presence: o => { self = o; const j = JSON.stringify(o); window.__lastPres = j; if (window.__relayOut) window.__relayOut(me, j); return Promise.resolve(); },
    peers: () => [{ peer: me, sameTab: true, kind: 'viewer', presence: self }].concat([...others].map(([p, v]) => ({ peer: p, kind: 'viewer', presence: v.presence, updatedAt: v.t }))),
    onPeers() {}, onConnection() {} };
  window.claude = { use: async k => k === 'room' ? room : null };
  window.__vt = 1.7e12;
};
class World {
  constructor() { this.pages = new Map(); this.pres = new Map(); this.peer = new Map(); this.pending = []; this.errors = []; }
  async start(opts) { this.srv = await serve(); this.url = 'http://127.0.0.1:' + this.srv.address().port + '/index.html'; this.browser = await chromium.launch(opts || {}); this.vt = Date.now() + 3600000; return this; }
  async add(name, ctxOpts) {
    const ctx = await this.browser.newContext(Object.assign({ viewport: { width: 960, height: 600 } }, ctxOpts || {}));
    await ctx.route('**/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript' }));
    await ctx.addInitScript(MOCK);
    await ctx.exposeBinding('__relayOut', (src, peer, json) => { this.onPres(name, peer, json); });
    const page = await ctx.newPage(); page.on('pageerror', e => this.errors.push(name + ': ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|net::ERR/.test(m.text())) this.errors.push(name + ' console: ' + m.text()); });
    this.pages.set(name, { ctx, page }); await this.load(name); return page;
  }
  page(n) { return this.pages.get(n).page; }
  onPres(name, peer, json) {
    if (this.mute === name) return;
    const old = this.peer.get(name); this.peer.set(name, peer); this.pres.set(name, json);
    for (const [n, o] of this.pages) if (n !== name && !o.loading) { if (old && old !== peer) this.pending.push(o.page.evaluate(([p]) => window.__mockIn && window.__mockIn(p, null), [old]).catch(() => {}));
      this.pending.push(o.page.evaluate(([p, j]) => window.__mockIn && window.__mockIn(p, j), [peer, json]).catch(() => {})); }
  }
  async redeliver(to) {                                      // the same payloads again, as new objects (duplicate messages)
    for (const [n, j] of this.pres) if (n !== to && this.pages.has(n) && this.peer.get(n)) await this.page(to).evaluate(([p, jj]) => window.__mockIn(p, jj), [this.peer.get(n), j]);
  }
  async load(name, reload) {
    const o = this.pages.get(name); o.loading = true;
    if (reload) await o.page.reload({ waitUntil: 'load' }); else await o.page.goto(this.url, { waitUntil: 'load' });
    await o.page.waitForFunction(() => window.__drive && window.__drive.tick, null, { timeout: 120000 });
    await o.page.evaluate(vt => { const D = window.__drive; window.__vt = vt; D.NET.now = () => window.__vt; D.DTMAX.paused = true;
      window.__toasts = []; const te = document.getElementById('toast'); new MutationObserver(() => window.__toasts.push(te.textContent)).observe(te, { childList: true, characterData: true, subtree: true });
      document.getElementById('go').click(); }, this.vt);
    o.loading = false;
    for (const [n, j] of this.pres) if (n !== name && this.pages.has(n)) await o.page.evaluate(([p, jj]) => window.__mockIn(p, jj), [this.peer.get(n), j]);   // the others are still there
  }
  async close(name) { const o = this.pages.get(name); const peer = this.peer.get(name); this.pages.delete(name); this.pres.delete(name); this.peer.delete(name); await o.ctx.close();
    for (const [, q] of this.pages) await q.page.evaluate(p => window.__mockIn(p, null), peer); }
  async step(n, dt) {                                        // n frames of dt seconds on every page, the clock moving with them
    dt = dt || 1 / 30;
    for (let i = 0; i < n; i++) { this.vt += dt * 1000;
      await Promise.all([...this.pages.values()].map(o => o.page.evaluate(([vt, d]) => { window.__vt = vt; window.__drive.tick(d); }, [this.vt, dt])));
      if (this.pending.length) { const p = this.pending; this.pending = []; await Promise.all(p); } }
  }
  async ev(name, fn, arg) { return this.page(name).evaluate(fn, arg); }
  async toasts(name) { return this.ev(name, () => window.__toasts.splice(0)); }
  async end() { await this.browser.close(); this.srv.close(); }
}
// put a player somewhere and settle them on the floor
async function place(w, name, x, z, yaw) { await w.ev(name, ([x, z, yaw]) => { const D = window.__drive; if (!D.foot()) { D.teleport(x, z, yaw || 0); D.toggleFoot(); } D.teleport(x, z, yaw || 0); if (!D.foot()) throw new Error('could not get on foot'); }, [x, z, yaw]); await w.step(8); }
// crack whatever the prompt offers, pressing when the needle is on the green (perfect play), until the game ends
async function crack(w, name, maxFrames) {
  for (let i = 0; i < (maxFrames || 2400); i++) {
    const st = await w.ev(name, () => { const g = window.__drive.VK.game; if (!g) return 'done'; const d = Math.abs(Math.atan2(Math.sin(g.ang - g.tgt), Math.cos(g.ang - g.tgt))); if (g.pause <= 0 && d < 0.2) { window.__drive.vkPress(); return 'hit'; } return 'run'; });
    if (st === 'done') return i; await w.step(1);
  }
  throw new Error('crack did not finish');
}
module.exports = { World, place, crack, FILE };
