// reload: a reload mid-job, then a second one, resumes and pays at most once; a reload after the payout pays nothing more;
// a stale run (over 15 min) ends with no pay; a run whose id is already paid never pays; prompts are blocked in locked states.
const H = require('./jh.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage(); p.errs = []; p.on('pageerror', e => p.errs.push(String(e)));
  const load = async () => { await p.goto('file://' + H.FILE); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 }); };
  const reload = async () => { await p.reload(); await p.waitForFunction(() => window.__drive && window.__drive.SJ, null, { timeout: 90000 }); await H.start(p); };
  await load(); await H.start(p); await p.evaluate(() => { const D = window.__drive; D.addCash(-D.MONEY.v); D.addCash(1000); });
  await H.ground(p); let c = await H.fareHere(p, 'std'); await H.at(p, c.rx, c.rz); await H.pressF(p); await H.tick(p, 20); const r0 = await H.run(p); ok(!!r0, 'a fare is in the car');
  await p.evaluate(() => window.__jobs.hit(10)); await H.tick(p, 40);   // ~2 s later the timer is saved too
  await reload(); let r = await H.run(p); ok(r && r.id === r0.id && r.hits === 1 && r.t > 0.5, 'reload 1: the job resumes with its hits and time', r && [r.id === r0.id, r.hits, r.t]);
  ok(await H.cash(p) === 1000, 'reload 1: no pay');
  await H.ground(p); await H.tick(p, 3); ok(await p.evaluate(() => { const v = window.__jobs.JB.vis; return !!(v && v.g.visible); }), 'the passenger is back in the car');
  await reload(); r = await H.run(p); ok(r && r.id === r0.id, 'reload 2: still the same job'); ok(await H.cash(p) === 1000, 'reload 2: no pay');
  await H.ground(p); await H.at(p, r.to[0], r.to[1]); const snap = await H.run(p); await H.pressF(p); const got = await H.cash(p) - 1000;
  ok(got > 0 && got === H.expectPay(snap), 'delivered after two reloads: paid once, by the formula (' + got + ')');
  await reload(); ok(await H.cash(p) === 1000 + got && !(await H.run(p)), 'reload after the payout: nothing more');
  await p.evaluate(() => window.__drive.addCash(0)); await reload(); ok(await H.cash(p) === 1000 + got, 'reload 4: still paid once');
  // a run whose id is already in paid (as if the page died after the paid write) never pays
  await p.evaluate(id => { const o = JSON.parse(localStorage.getItem('dd-jobs')); o.run = Object.assign({}, o.paid.length ? {} : {}, { id, j: 'taxi', vr: 'std', from: [0, 0], to: [0, 0], d: 900, rank: 1, wx: 'sun', par: 100, t: 3, hits: 0, fv: 1, seed: 5, t0: Date.now() }); localStorage.setItem('dd-jobs', JSON.stringify(o)); }, r0.id);
  await reload(); ok(!(await H.run(p)), 'a saved run with a paid id is dropped at load'); const before = await H.cash(p); await p.evaluate(() => window.__jobs.jbFinish()); ok(await H.cash(p) === before, 'and finishing pays nothing');
  // a stale run (16 min old) ends with no pay
  await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('dd-jobs')); o.run = { id: 'stale-1', j: 'delivery', vr: 'pkg', from: [0, 0], to: [10, 10], d: 900, rank: 1, wx: 'sun', par: 100, t: 3, hits: 0, fv: 1, seed: 5, t0: Date.now() - 16 * 60000 }; localStorage.setItem('dd-jobs', JSON.stringify(o)); });
  await reload(); ok(!(await H.run(p)) && await H.cash(p) === before, 'a stale run is ended with no pay');
  ok(await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('dd-jobs')); return !o.run && o.paid.filter(x => x === o.paid[0]).length === 1; }), 'dd-jobs is clean (no run, ids unique)');
  // dd-cash and dd-jobs agree with a fresh read
  ok(await p.evaluate(() => +localStorage.getItem('dd-cash')) === before, 'dd-cash holds the paid total');
  // locked states: no prompt, F and the prompt do nothing
  await H.ground(p); c = await H.fareHere(p, 'std'); await H.at(p, c.rx, c.rz); ok((await H.act(p)) !== null, 'free: the fare prompt shows');
  const pin = (f, v) => `Object.defineProperty(window.__mc.MC,'${f}',{configurable:true,get(){return ${v};},set(){}})`, unpin = f => `delete window.__mc.MC.${f}; window.__mc.MC.${f}=null`;
  for (const [name, set, clr] of [['mind-controlled (MC.vic)', pin('vic', '{from:"x",name:"X",t:20,end:1e15,last:0}'), unpin('vic')], ['being someone (MC.mo)', pin('mo', '{k:1,t:20}'), unpin('mo')],
      ['controlling (MC.ctl)', pin('ctl', '{id:"x"}'), unpin('ctl')], ['in a shop (SHOP.on)', "window.__drive.SHOP.s=window.__drive.SHOPS[0]; Object.defineProperty(window.__drive.SHOP,'on',{configurable:true,get(){return true;},set(){}})", "delete window.__drive.SHOP.on; window.__drive.SHOP.on=false; window.__drive.SHOP.s=null"], ['dead', 'window.__drive.HP.dead=5', 'window.__drive.HP.dead=0']]) {
    const res = await p.evaluate(([s, c]) => { const J = window.__jobs; J.JB.act = { k: 'fare', f: J.JB.fares[0], t: 'x' }; eval(s); let o; try { const D = window.__drive; o = { did0: J.jbDo() }; D.tick(1 / 30); Object.assign(o, { busy: J.jbBusy(), act: !!J.JB.act, btn: !document.getElementById('jbP').hidden, did: J.jbDo() }); document.getElementById('jbP').click(); o.run = !!J.jbLoad().run; } finally { eval(c); } return o; }, [set, clr]);
    ok(res.busy && !res.act && !res.btn && !res.did && !res.did0 && !res.run, name + ': no job prompt', res); if (res.run) await p.evaluate(() => window.__jobs.jbFail('x')); await H.tick(p, 2); }
  const cas = await p.evaluate(() => { const D = window.__drive, J = window.__jobs; D.CAS.on = true; let o; try { o = { busy: J.jbBusy(), did: J.jbDo() }; } finally { D.CAS.on = false; } return o; });
  ok(cas.busy && !cas.did, 'seated in the casino (CAS.on): no job', cas);
  await p.evaluate(() => { Object.defineProperty(window.__mc.MC, 'vic', { configurable: true, get() { return { from: 'x' }; }, set() {} }); window.__jobs.JB.act = { k: 'fare', f: window.__jobs.JB.fares[0], t: 'x' }; }); await p.keyboard.press('KeyF'); await p.evaluate(() => { delete window.__mc.MC.vic; window.__mc.MC.vic = null; });
  ok(!(await H.run(p)), 'F while mind-controlled starts nothing');
  await H.tick(p, 2); ok((await H.act(p)) !== null, 'unlocked again: the prompt is back');
  ok(p.errs.length === 0, 'no page errors', p.errs.slice(0, 3));
  await br.close(); H.done(); })();
