// visual look: the market at night (each spot), the UFO event, the newsstand
const H = require('./uh.js');
(async () => { const br = await H.chromium.launch(); const p = await H.open(br); await H.foot(p);
  const sp = await p.evaluate(() => window.__ufo.nmSpots()); console.log(JSON.stringify(sp));
  await p.evaluate(() => window.__drive.setTod(0.0)); 
  for (let i = 0; i < sp.length; i++) { const s = sp[i];
    // force this spot: find a night id that picks it
    const nid = await p.evaluate(i => { const U = window.__ufo; let n = U.nmNight(window.__vt); for (let k = 0; k < 400; k++) { const q = U.nmSpotOf(n + k); if (q === U.nmSpots()[i]) return n + k; } return -1; }, i);
    await H.setT(p, nid * 540000 + 1000); const a = s.yaw; await H.at(p, s.x + Math.cos(a) * 20, s.z + Math.sin(a) * 20, Math.atan2(Math.cos(a), Math.sin(a)) ); await H.tick(p, 10);
    const st = await p.evaluate(() => { const N = window.__ufo.NM; return { mesh: !!N.mesh && N.mesh.visible, n: N.stalls.length, open: window.__ufo.nmOpen() }; }); console.log(i, JSON.stringify(st));
    await H.shot(p, 'look-market-' + i + '.png'); }
  // UFO event
  const e = await H.nextEv(p, H.VT0); await H.setT(p, e.a + 50000); await p.evaluate(() => window.__drive.setTod(0.4));
  await H.at(p, e.x + 70, e.z + 10, Math.PI / 2); await p.evaluate(() => { window.__drive.AIM.pitch = 0.35; }); await H.tick(p, 30);
  console.log(JSON.stringify(await p.evaluate(() => { const U = window.__ufo; return { sauc: U.UF.saucer.visible, beam: U.UF.beam.visible, n: U.UF.box.count, ev: !!U.UF.ev }; })));
  await H.shot(p, 'look-ufo.png');
  await H.setT(p, e.a + 140000); await H.tick(p, 30); await H.at(p, e.x + 25, e.z + 25, Math.atan2(25, 25)); await p.evaluate(() => { window.__drive.AIM.pitch = 0.0; }); await H.tick(p, 10); await H.shot(p, 'look-ufo-drops.png');
  const k = await p.evaluate(() => window.__ufo.nwKiosk()); await H.at(p, k.rx + 0, k.rz + 6, 0); await H.tick(p, 10); await H.shot(p, 'look-kiosk.png');
  console.log(JSON.stringify(await p.evaluate(() => ({ act: window.__ufo.UF.act, txt: document.getElementById('ufP').textContent, hid: document.getElementById('ufP').hidden }))));
  console.log(p.errs.slice(0, 5)); await br.close(); })();
