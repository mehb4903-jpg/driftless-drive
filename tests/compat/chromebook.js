// The offline Chromebook file (tools/build_chromebook.py + tools/inline_libs.py) opens from file:// with the network blocked.
// env CBFILE = path of the built file (run_all.sh builds it)
const { ck, main, sleep } = require('./common');
const CBFILE = process.env.CBFILE; if (!CBFILE) { console.log('SKIP chromebook.js needs CBFILE'); process.exit(0); }
main(async b => {
  const errs = []; const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.route(u => !/^file:|^data:|^blob:/.test(u.toString()), r => r.abort());
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.goto('file://' + CBFILE, { timeout: 180000 }); await p.waitForSelector('#go', { timeout: 180000 });
  const st = await p.evaluate(() => ({ three: typeof THREE, peer: typeof window.Peer, title: document.title, manifest: !!document.querySelector('link[rel=manifest]') }));
  ck('three.js and PeerJS are inside the file', st.three === 'object' && st.peer === 'function', st);
  ck('title Chaos Coast, no manifest link', st.title === 'Chaos Coast' && !st.manifest, st);
  await p.click('#go', { noWaitAfter: true, timeout: 120000 }); await sleep(5000);
  ck('the game starts from disk', await p.evaluate(() => !!window.__drive && typeof __drive.P.x === 'number'));
  const real = errs.filter(e => !/Failed to fetch|NetworkError|ERR_FAILED|signalling|Lost connection/i.test(e)); ck('no page errors apart from the blocked network', real.length === 0, real);
});
