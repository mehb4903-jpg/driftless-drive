// page loads, the game starts, window.__drive and the GitHub-only debug extras exist, no page errors
const { ck, newCtx, load, main, sleep } = require('./common');
main(async b => {
  const ctx = await newCtx(b, { viewport: { width: 1100, height: 650 } }); const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await load(p);
  const st = await p.evaluate(() => ({ drive: typeof window.__drive, title: document.title, prCap: typeof (window.__drive && __drive.prCap), isTouch: typeof (window.__drive && __drive.isTouch), lite: typeof (window.__drive && __drive.LOW),
    ids: ['bInstall', 'gpsSet', 'gpsClear', 'tExit', 'tvFrame', 'fps'].filter(id => !document.getElementById(id)), alpha: (() => { const c = document.getElementById('c'); const g = c && (c.getContext('webgl2') || c.getContext('webgl')); return g ? g.getContextAttributes().alpha : null; })() }));
  ck('window.__drive exists', st.drive === 'object', st);
  ck('title is Chaos Coast', st.title === 'Chaos Coast', st.title);
  ck('__drive has the GitHub extras (prCap, isTouch)', st.prCap === 'function' && st.isTouch === 'function', st);
  ck('GitHub-only DOM ids present', st.ids.length === 0, st.ids);
  ck('WebGL canvas has alpha (TV hole needs it)', st.alpha === true, st.alpha);
  await sleep(1500); ck('no page errors', errs.length === 0, errs);
});
