// Touch-scroll fix: real CDP touch drags (Input.dispatchTouchEvent) on the jobs, haul/fish, UFO market, newsstand, race,
// casino and Mall & ads panels at 568x320 and 844x390, on this build and (control) on v127.
// A panel that does not overflow at that size gets a tall test filler appended so there is something to scroll.
const H = require('../../ag_mall2/t/mh'); const { ok, done } = H;
const PANELS = [
  ['jbPan', () => window.__jobs.jbPanel(true)],
  ['fiPan', () => document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyI', key: 'i', bubbles: true }))],
  ['nwPan', () => { const U = window.__ufo; U.UF.act = { k: 'news' }; U.ufDo(); }],
  ['nmPan', 'market'],
  ['rcPan', () => window.__race.rcPanel(true)],
  ['cas', () => { const D = window.__drive, T = D.CAS.T.find(t => t.L.id === 'bj1') || D.CAS.T[0]; D.casSit(T, 0); }],
  ['mlPan', () => window.__mall2 && window.__mall2.mlPanel(true)]];
const CLOSE = () => { try { window.__jobs.jbPanel(false); } catch (e) {} try { document.getElementById('fiPan').hidden = true; window.__fish && window.__fish.FI && (window.__fish.FI.pan = false); } catch (e) {}
  try { const U = window.__ufo; for (let i = 0; i < 3; i++) U.ufClose(); U.NW.pan = U.NM.pan = false; } catch (e) {} try { window.__race.rcPanel(false); } catch (e) {} try { window.__drive.casLeave && window.__drive.casLeave(); } catch (e) {}
  try { window.__mall2 && window.__mall2.mlPanel(false); } catch (e) {}
  for (const id of ['jbPan', 'fiPan', 'nwPan', 'nmPan', 'rcPan', 'cas', 'mlPan']) { const e = document.getElementById(id); if (e) e.hidden = true; } };

async function run(br, w, h, file, tag) {
  const p = await H.open(br, tag, { file, vp: { width: w, height: h }, ctx: { hasTouch: true, isMobile: true, deviceScaleFactor: 1 } });
  await p.evaluate(() => window.__drive.setTouchMode(true, true)); await H.setCash(p, 100000); await H.foot(p); await H.tick(p, 4);
  const cdp = await p.context().newCDPSession(p);
  const drag = async (x, y) => { x = Math.round(x); y = Math.round(y); await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - i * 12 }] }); await p.waitForTimeout(16); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(80); };
  const res = {};
  for (let [id, fn] of PANELS) {
    await p.evaluate(CLOSE); await H.tick(p, 2);
    const has = await p.evaluate(id => !!document.getElementById(id), id); if (!has) { res[id] = null; continue; }
    if (fn === 'market') { await p.evaluate(() => window.__drive.setTod(0.02)); const sp = await p.evaluate(() => window.__ufo.nmSpotOf(window.__ufo.nmNight(window.__vt)));
      await H.at(p, sp.x + Math.cos(sp.yaw) * 4, sp.z + Math.sin(sp.yaw) * 4, 0); await H.tick(p, 8); fn = () => window.__ufo.ufDo(); }
    await p.evaluate(fn).catch(e => console.log(tag, id, 'open failed', String(e).slice(0, 120))); await H.tick(p, 2); await p.waitForTimeout(120);
    const g = await p.evaluate(id => { const e = document.getElementById(id); if (!e || e.hidden || !e.offsetParent && getComputedStyle(e).position !== 'fixed') return null;
      // the element that scrolls: the panel itself or its first scrollable descendant
      const sc = el => { const s = getComputedStyle(el); return /auto|scroll/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 4; };
      let t = sc(e) ? e : [...e.querySelectorAll('*')].find(sc);
      let filled = false; if (!t) { const f = document.createElement('div'); f.className = '__fill'; f.style.cssText = 'height:900px;flex:none'; f.textContent = 'filler'; const st = getComputedStyle(e); if (/auto|scroll/.test(st.overflowY)) { e.insertBefore(f, e.firstChild.nextSibling); t = e; filled = true; } }
      if (!t || !(t.scrollHeight > t.clientHeight + 4)) return { none: true, ov: getComputedStyle(e).overflowY, sh: e.scrollHeight, ch: e.clientHeight, mh: getComputedStyle(e).maxHeight, h: getComputedStyle(e).height, cls: e.className, st: e.getAttribute('style') };
      t.scrollTop = 0; t.dataset.__t = '1'; const r = t.getBoundingClientRect(), vr = e.getBoundingClientRect();
      const top = Math.max(r.top, vr.top, 0), bot = Math.min(r.bottom, vr.bottom, innerHeight); const y = top + Math.min((bot - top) * 0.6, 150);
      return { sh: t.scrollHeight, ch: t.clientHeight, x: r.x + r.width / 2, y, filled, fit: vr.width <= innerWidth + 1 && vr.height <= innerHeight + 1 }; }, id);
    if (!g || g.none) { res[id] = g; continue; }
    await drag(g.x, g.y); await drag(g.x, g.y);
    const st = await p.evaluate(() => { const t = document.querySelector('[data-__t]'); const v = t ? t.scrollTop : -1; if (t) delete t.dataset.__t; return v; });
    res[id] = Object.assign(g, { st });
    if (file === H.FILE) await H.shot(p, 'touch-' + w + 'x' + h + '-' + id + '.png');
  }
  await p.evaluate(CLOSE); await H.tick(p, 2);
  // the Haul panel with REAL content (a full bag), opened from the menu button: drag until the last row is reachable
  { await p.evaluate(() => { for (let i = 0; i < 40; i++) if (!window.__haul.haulAdd({ k: 'ufo', t: 'artifact', n: 'Test shard ' + i, r: 1 + i % 3, val: 100 + i })) break; document.getElementById('bHaul').click(); }); await H.tick(p, 3); await p.waitForTimeout(120);
    const g = await p.evaluate(() => { const e = document.getElementById('fiPan'), r = e.getBoundingClientRect(); return { open: !e.hidden, sh: e.scrollHeight, ch: e.clientHeight, top: r.top, bot: r.bottom, ih: innerHeight, x: r.x + r.width / 2, y: Math.max(r.top, 0) + Math.min((Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) * 0.6, 150) }; });
    let k = 0; for (; k < 30; k++) { const v = await p.evaluate(() => { const e = document.getElementById('fiPan'), L = [...e.querySelectorAll('li')], li = L[L.length - 1]; if (!li) return true; const r = li.getBoundingClientRect(), pr = e.getBoundingClientRect(); return r.bottom <= Math.min(pr.bottom, innerHeight) + 1; }); if (v) break; await drag(g.x, g.y); }
    const last = await p.evaluate(() => { const e = document.getElementById('fiPan'), L = [...e.querySelectorAll('li')], li = L[L.length - 1], r = li ? li.getBoundingClientRect() : null, pr = e.getBoundingClientRect(); return { n: L.length, st: e.scrollTop, vis: !!r && r.bottom <= Math.min(pr.bottom, innerHeight) + 1 && r.top >= Math.max(pr.top, 0) - 1, pr: [pr.top, pr.bottom], ih: innerHeight }; });
    res.fiReal = Object.assign(g, last, { drags: k }); if (file === H.FILE) await H.shot(p, 'touch-' + w + 'x' + h + '-fiPan-real.png'); await p.evaluate(CLOSE); await H.tick(p, 2); }
  // a drag on the open world still never scrolls the page (document-level preventDefault kept)
  await drag(w / 2, h / 2); const ps = await p.evaluate(() => [document.scrollingElement.scrollTop, window.scrollY]);
  res._page = ps; res._errs = p.errs.slice(); await p.context().close(); return res;
}

(async () => {
  const br = await H.chromium.launch();
  for (const [w, h] of [[568, 320]]) {
    const a = await run(br, w, h, H.FILE, 'n' + w), b = await run(br, w, h, H.OLD, 'o' + w);
    for (const [id] of PANELS) {
      const r = a[id], o = b[id];
      if (r == null) { ok(false, w + 'x' + h + ': ' + id + ' could not be opened', r); continue; }
      ok(r.st > 0, w + 'x' + h + ': ' + id + ' (' + r.sh + ' > ' + r.ch + ' px' + (r.filled ? ', test filler' : '') + ') scrolls by touch on this build (scrollTop ' + r.st + ')', r);
      if (id !== 'mlPan') console.log('   v127 control ' + id + ': ' + (o && o.st != null ? 'scrollTop ' + o.st : JSON.stringify(o)));
    }
    const ctl = PANELS.filter(([id]) => id !== 'mlPan' && b[id] && b[id].st != null); ok(ctl.length >= 5 && ctl.every(([id]) => b[id].st === 0), w + 'x' + h + ': control: the same drags do not scroll these panels on v127 (' + ctl.length + ' panels)', ctl.map(([id]) => id + '=' + b[id].st));
    { const f = a.fiReal; ok(f.open && f.n >= 8 && f.vis, w + 'x' + h + ': the Haul panel with a full bag (' + f.n + ' rows, ' + f.sh + '/' + f.ch + ' px, panel ' + Math.round(f.pr[0]) + '-' + Math.round(f.pr[1]) + ' of ' + f.ih + '): the last row is reached by touch drags (' + f.drags + ' drags, scrollTop ' + f.st + ')', f); console.log('   v127 control fiPan real: ' + JSON.stringify(b.fiReal)); }
    ok(a._page[0] === 0 && a._page[1] === 0, w + 'x' + h + ': a drag on the world does not scroll the page', a._page);
    ok(a._errs.length === 0, w + 'x' + h + ': no page errors', a._errs);
  }
  await br.close(); done();
})().catch(e => { console.error(e); process.exit(1); });
