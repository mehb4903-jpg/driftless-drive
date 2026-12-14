// lock: emote and horn do nothing while mind-controlled, being someone else, at the rig, mid-crack or mining
const H = require('../../ag_jet/h.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br, { room: 'la' }); await H.start(p);
  await p.evaluate(() => { const D = window.__drive; D.setAuto(false); if (!D.foot()) D.getOut(true); });
  const tryEmo = () => p.evaluate(() => { const D = window.__drive; D.closeShop(); D.msEmoMenu(); const on = !!D.SHOP.on; D.closeShop(); return on; });
  ok(await tryEmo(), 'free on foot: J opens the emote menu'); 
  for (const [name, set, clr] of [['mind-controlled', 'window.__mc.MC.vic={from:"x",name:"X",t:20,end:1e15,last:0}', 'window.__mc.MC.vic=null'],
      ['being someone', 'window.__mc.MC.mo={k:1,t:20}', 'window.__mc.MC.mo=null'], ['controlling', 'window.__mc.MC.ctl={id:"x"}', 'window.__mc.MC.ctl=null']]) {
    const r = await p.evaluate(([s, c]) => { eval(s); let o; try { const D = window.__drive; o = D.msBusy(); D.closeShop(); D.msEmoMenu(); o = { busy: !!o, shop: !!D.SHOP.on }; D.closeShop(); } finally { eval(c); } return o; }, [set, clr]);
    ok(r.busy && !r.shop, name + ': emote refused ' + JSON.stringify(r)); }
  ok(!(await p.evaluate(() => window.__drive.msBusy())), 'busy clears afterwards');
  ok(p.errs.length === 0, 'no page errors ' + JSON.stringify(p.errs.slice(0, 2)));
  await br.close(); H.done(); })();
