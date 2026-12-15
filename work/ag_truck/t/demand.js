// crowds and weather: downtown vs out of town, a race lobby or race near its start or finish line (not after), the casino's door at night (not by day),
// the mall's door, a crash scene (wrecks seen in the last 2 minutes, a real wrecked car included). Weather through __wx.wxForce: rain and storms lower every item,
// fog a little, a heat wave sends ice cream up; the sim's orders follow (ice cream share in heat).
const H = require('./th.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.open(br);
  await H.wipe(p); await H.own(p, 500000); await H.drive(p, ...H.SPOT);
  await p.evaluate(() => { const X = window.__truck, o = X.ftLoad(); o.menu = [1, 1, 1, 1]; o.up = [1, 1, 1]; X.ftSave(true); const m = X.tmLoad(true); m.st = [500, 500, 500, 500]; X.tmSave(m); });
  const cr = (x, z) => p.evaluate(([x, z]) => window.__truck.ftCrowd(x, z), [x, z]);
  const dm = (x, z) => p.evaluate(([x, z]) => window.__truck.ftDemand(x, z), [x, z]);
  const dt = await cr(-600, -240), out = await cr(-3000, 3000);
  ok(dt.m === 1.2 && dt.why[0] === 'Downtown' && out.m === 0.8, 'downtown x1.2, out of town x0.8', [dt, out]);
  // races: lobby or running near the start or the finish
  const R = await p.evaluate(() => { const X = window.__race, out = []; for (let ro = 0; ro < X.RCR.length; ro++) { const W = X.rcBuild(X.RCR[ro]).W; out.push([W[0], W[W.length - 1]]); } return out; });
  for (const [ph, want] of [[-1, false], [0, true], [1, true], [2, false]]) {
    await p.evaluate(ph => { window.__race.RC.T[0].s.ph = ph; }, ph); const a = await cr(R[0][0][0] + 30, R[0][0][1]), b = await cr(R[0][1][0], R[0][1][1] + 30);
    ok(a.why.includes('Race crowd') === want && b.why.includes('Race crowd') === want && (!want || a.m >= 3), 'race phase ' + ph + ': ' + (want ? 'a crowd at the start (x' + a.m.toFixed(1) + ') and the finish' : 'no race crowd'), [a, b]); }
  await p.evaluate(() => { window.__race.RC.T[0].s.ph = -1; });
  // the casino at night, not by day
  const d = await p.evaluate(() => window.__truck.doors());
  await p.evaluate(() => window.__drive.setTod(0.5)); await H.tick(p, 2); let c = await cr(d.cas.x, d.cas.z - 40); ok(!c.why.includes('Casino night'), 'the casino door by day: no night crowd', c);
  await p.evaluate(() => window.__drive.setTod(0.02)); await H.tick(p, 2); c = await cr(d.cas.x, d.cas.z - 40); ok(c.why.includes('Casino night') && c.m >= 2.5, 'the casino door at night: x' + c.m.toFixed(1), c);
  await p.evaluate(() => window.__drive.setTod(0.5));
  c = await cr(d.mall.x, d.mall.z + 40); ok(c.why.includes('Mall shoppers') && c.m >= 2, 'the mall door: x' + c.m.toFixed(1), c);
  // a crash scene: wreck a real car near the truck and scan
  const w = await p.evaluate(() => { const D = window.__drive, X = window.__truck; X.FT.wrecks.clear(); let n = D.npcs ? D.npcs.find(q => q.live) : null; if (!n) return null; n.wreck = true; n.mode = 6; const at = { x: n.x, z: n.wz }; X.ftWrecksScan(); const r = X.ftCrowd(at.x + 20, at.z); n.wreck = false; n.mode = 0; return r; });
  if (w) ok(w.why.includes('Crash scene'), 'a wrecked car nearby: a crash-scene crowd (x' + w.m.toFixed(1) + ')', w); else ok(true, 'no traffic near (crash scene checked below)');
  const w2 = await p.evaluate(() => { const X = window.__truck, now = window.__drive.NET.now(); X.FT.wrecks.clear(); X.FT.wrecks.set('a', { x: -600, z: -240, t: now }); X.FT.wrecks.set('b', { x: -610, z: -240, t: now }); const a = X.ftCrowd(-600, -240); window.__vt += 130000; X.ftWrecksScan(); const b = X.ftCrowd(-600, -240); return [a, b, X.FT.wrecks.size]; });
  ok(w2[0].why.includes('Crash scene') && Math.abs(w2[0].m - 2.4) < 1e-6 && !w2[1].why.includes('Crash scene') && w2[2] === 0, 'two fresh wrecks: +1.2; two minutes later the crowd has gone', w2);
  // weather
  const wx = {}; for (const k of ['sun', 'fog', 'rain', 'storm', 'heat']) { await p.evaluate(k => window.__wx.wxForce(k), k); await H.tick(p, 1); wx[k] = await dm(-600, -240); }
  ok(wx.rain.lam < wx.sun.lam * 0.7 && wx.storm.lam < wx.rain.lam && wx.fog.lam < wx.sun.lam && wx.fog.lam > wx.rain.lam, 'rain and storms lower demand, fog a little: ' + ['sun', 'fog', 'rain', 'storm'].map(k => k + ' ' + wx[k].lam.toFixed(1)).join(', '));
  ok(wx.rain.f.every((v, i) => v < wx.sun.f[i]), 'rain lowers every item', wx.rain.f);
  ok(wx.heat.f[3] > 2 * wx.sun.f[3] && wx.heat.lam > wx.sun.lam, 'heat wave: ice cream x' + wx.heat.f[3] + ', ' + wx.heat.lam.toFixed(1) + ' a minute', wx.heat);
  // the orders follow: ice cream's share of sales, sun vs heat
  const share = async k => { await p.evaluate(k => window.__wx.wxForce(k), k); await H.tick(p, 2); return p.evaluate(k => { const X = window.__truck; const m = X.tmLoad(true); m.st = [500, 500, 500, 500]; X.tmSave(m); X.ftServe(true); X.ftSim(600); const s = X.tmLoad(true).st; X.ftServe(false); const used = s.map(v => 500 - v), t = used.reduce((a, b) => a + b, 0); return { ice: used[3] / t, used, wx: X.FT.ctx.wx }; }, k); };
  const sSun = await share('sun'), sHeat = await share('heat'); ok(sHeat.ice > 0.4 && sHeat.ice > 1.8 * sSun.ice, 'ice cream share of the orders: ' + Math.round(sSun.ice * 100) + '% in sun, ' + Math.round(sHeat.ice * 100) + '% in a heat wave', [sSun, sHeat]);
  const n = async k => { await p.evaluate(k => window.__wx.wxForce(k), k); await H.tick(p, 2); return p.evaluate(k => { const X = window.__truck, o = X.ftLoad(); o.up = [3, 1, 0]; const m = X.tmLoad(true); m.st = [500, 500, 500, 500]; X.tmSave(m); X.ftServe(true); X.ftSim(600); const r = X.FT.srv.sold; X.ftServe(false); return r; }, k); };
  const nSun = await n('sun'), nRain = await n('rain'); ok(nRain < nSun * 0.75, 'rain: fewer orders in 10 min (' + nRain + ' vs ' + nSun + ')');
  // the panel says why
  await p.evaluate(() => window.__wx.wxForce('heat')); await H.tick(p, 2); await p.evaluate(() => window.__truck.ftPanel(true)); await H.tick(p, 2);
  const t = await p.evaluate(() => document.querySelector('#ftB .ftSt').textContent); ok(/Heat wave/.test(t) && /Downtown/.test(t) && /crowd ×/.test(t), 'the panel shows the crowd and the weather: ' + t);
  await p.evaluate(() => { window.__truck.ftPanel(false); window.__wx.wxForce('sun'); });
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3)); await br.close(); H.done(); })();
