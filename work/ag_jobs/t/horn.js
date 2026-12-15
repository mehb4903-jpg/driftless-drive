// horn: D-pad up at a job prompt takes the job and does not honk; with no prompt the horn still sounds
const H = require('../../ag_jet/h.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br, { room: 'hn' }); await H.start(p);
  await p.evaluate(() => { const D = window.__drive; D.setAuto(false); if (D.foot()) D.getOut(true); });
  await H.tick(p, 10);
  const r = await p.evaluate(() => { const D = window.__drive, J = window.__jobs; const s0 = D.MLR.hornSeq;
    J.JB.act = { k: 'fake', t: 'Pick up' }; D.MLR.hornT = 0; D.msHorn(); const s1 = D.MLR.hornSeq;
    J.JB.act = null; J.JB.doT = performance.now(); D.MLR.hornT = 0; D.msHorn(); const s2 = D.MLR.hornSeq;
    J.JB.doT = -1e9; D.MLR.hornT = 0; D.msHorn(); const s3 = D.MLR.hornSeq; return { s0, s1, s2, s3, foot: D.foot() }; });
  ok(!r.foot, 'in a ground car ' + JSON.stringify(r));
  ok(r.s1 === r.s0, 'a job prompt showing: no honk');
  ok(r.s2 === r.s0, 'right after a job press: no honk');
  ok(r.s3 === r.s0 + 1, 'no prompt: the horn sounds');
  ok(p.errs.length === 0, 'no page errors ' + JSON.stringify(p.errs.slice(0, 2))); await br.close(); H.done(); })();
