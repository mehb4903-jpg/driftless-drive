// Shared helpers for the compat smoke tests. Configuration (env):
//   URL      page to test (default http://127.0.0.1:$PORT/index.html; run_all.sh serves $FILE there)
//   PORT     default 8131
//   THREE_JS local copy of three.js r128 (the sandbox cannot reach the CDN). Get one with:
//            cd /some/dir && npm pack three@0.128.0 && tar xzf three-0.128.0.tgz   -> package/build/three.min.js
//   SHOTS    optional directory for screenshots
const fs = require('fs'), path = require('path');
const { chromium, devices } = require('playwright');
const PORT = process.env.PORT || 8131;
const URL0 = process.env.URL || `http://127.0.0.1:${PORT}/index.html`;
const THREE_JS = process.env.THREE_JS || '/tmp/claude-0/-home-user/75e75ac5-9336-513b-8bd2-dfae2633196c/scratchpad/pkgs/three/package/build/three.min.js';
const THREE = fs.readFileSync(THREE_JS);
const SHOTS = process.env.SHOTS || '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let bad = 0;
const ck = (n, ok, i) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n, i === undefined ? '' : JSON.stringify(i).slice(0, 600)); };
async function waitFor(fn, ms, step = 250) { const end = Date.now() + ms; while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) { /* retry */ } await sleep(step); } return null; }
async function newCtx(b, opts = {}, { youtube = 'abort' } = {}) {
  const ctx = await b.newContext(opts);
  await ctx.route('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', r => r.fulfill({ body: THREE, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
  await ctx.route('https://cdn.jsdelivr.net/**', r => r.abort());
  await ctx.route('https://fonts.googleapis.com/**', r => r.fulfill({ body: '', contentType: 'text/css' }));
  await ctx.route('https://www.gstatic.com/**', r => r.abort());
  await ctx.route('https://www.youtube.com/**', r => youtube === 'fake'
    ? r.fulfill({ body: '<body style="margin:0;background:linear-gradient(135deg,#ff00cc,#ffee00)"><h1 style="font:900 120px sans-serif;color:#fff">VIDEO</h1>', contentType: 'text/html' })
    : r.abort());
  return ctx;
}
// open the page, press Go (click or touch), wait for the game
async function load(p, { touch = false, ctx = null, wait = 3500 } = {}) {
  await p.goto(URL0, { timeout: 180000 }); await p.waitForSelector('#go', { timeout: 180000 });
  if (touch) { const cdp = await ctx.newCDPSession(p); const bb = await p.locator('#go').boundingBox(); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bb.x + bb.width / 2, y: bb.y + bb.height / 2, id: 0 }] }); await sleep(40); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
  else await p.click('#go', { noWaitAfter: true, timeout: 120000 });
  await p.evaluate(() => { try { if (window.__wx && __wx.wxForce) __wx.wxForce('sun'); } catch (e) { /* older build */ } }).catch(() => {});   // V123 weather follows the clock: pin it so the tests are stable
  await sleep(wait);
}
// RGB of pixel (x, y) (or of each [x, y] in an array x) of a PNG screenshot, decoded in a blank page (no npm image library needed)
async function pixel(b, buf, x, y) {
  const pg = await b.newPage(); try {
    return await pg.evaluate(async ([src, x, y]) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const px = (x, y) => [...g.getImageData(Math.round(x), Math.round(y), 1, 1).data].slice(0, 3); return Array.isArray(x) ? x.map(q => px(q[0], q[1])) : px(x, y); }, ['data:image/png;base64,' + buf.toString('base64'), x, y]);
  } finally { await pg.close(); }
}
function shot(p, name) { return SHOTS ? p.screenshot({ path: path.join(SHOTS, name) }).catch(() => {}) : Promise.resolve(); }
function main(fn) { (async () => { const b = await chromium.launch(); try { await fn(b); } finally { await b.close(); } process.exit(bad ? 1 : 0); })().catch(e => { console.log('FAIL exception:', e && e.message); process.exit(1); }); }
module.exports = { chromium, devices, URL0, PORT, THREE_JS, sleep, ck, waitFor, newCtx, load, shot, main, pixel };
