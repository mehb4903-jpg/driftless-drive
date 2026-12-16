// harness for the stock tests: ag_mall2/t/mh.js (h4's mock room world, Date.now on the virtual clock __vt kept across reloads, per-page file,
// reload in the same context) plus our helpers. FILE (env) = the page under test. Run one test at a time.
const H = require('../../ag_mall2/t/mh.js');
const fs = require('fs'), path = require('path');
if (!fs.readFileSync(H.FILE, 'utf8').includes('window.__stock = {')) { console.error('FILE has no stock block'); process.exit(2); }
const SHOTS = path.join(__dirname, 'shots'); fs.mkdirSync(SHOTS, { recursive: true });
async function shot(p, name) { await p.evaluate(() => window.__drive.draw()); await p.screenshot({ path: path.join(SHOTS, name) }); }
const clearSk = p => p.evaluate(() => { localStorage.removeItem('dd-stocks'); localStorage.removeItem('dd-stockn'); const S = window.__stock.SK; S.mem = null; S.nmem = null; });
const S = (p, f, a) => p.evaluate(f, a);
const rd = p => p.evaluate(() => window.__stock.skRd());
const trade = (p, side, i, q, id) => p.evaluate(([s, i, q, id]) => window.__stock.skTrade(s, i, q, id), [side, i, q, id || null]);
const price = (p, i) => p.evaluate(i => window.__stock.skPrice(i), i);
const setT = (p, ms) => p.evaluate(ms => { window.__vt = ms; }, ms);
module.exports = Object.assign({}, H, { SHOTS, shot, clearSk, S, rd, trade, price, setT });
