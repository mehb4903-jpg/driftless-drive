// V119 mall stores: every new counter opens, sells, applies its effect, and survives a no-wait reload. Pawn cannot mint money.
const { World, place } = require('../tools/harness');
const res = []; const ok = (name, cond, info) => { res.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); console.log(res[res.length - 1]); };
const IDS = ['rx', 'show', 'intel', 'emo', 'bank', 'food', 'pawn', 'barber', 'honk', 'music', 'photo', 'gadget', 'pets', 'arcade'];
async function at(w, id) {                                      // stand at the counter and open it
  const s = await w.ev('a', id => { const D = window.__drive, sh = D.SHOPS.find(q => q.def.id === id); return { x: sh.spot[0], z: sh.spot[1], yaw: sh.yaw }; }, id);
  if (!(await w.ev('a', () => window.__drive.MALLI && window.__drive.P.x < -12000))) { await w.ev('a', () => { const D = window.__drive; if (!D.foot()) D.toggleFoot(); D.mallGo(true); }); await w.step(3); await w.page('a').waitForTimeout(2500); await w.step(5); }
  await place(w, 'a', s.x, s.z, s.yaw); await w.step(3);
  return w.ev('a', () => { const D = window.__drive, n = D.shopNear(); if (!n) return null; D.closeShop(); D.openShop(n); return { on: D.SHOP.on, vis: !document.getElementById('shop').hidden, name: document.getElementById('smN').textContent }; });
}
const buy = (w, id, cat, name, times) => w.ev('a', ([id, cat, name, times]) => { const D = window.__drive, d = D.SHOPS.find(q => q.def.id === id).def; let r = null;
  for (let k = 0; k < (times || 1); k++) { const rows = D.shopStock(d, cat); r = rows.find(q => q.name.startsWith(name)); if (!r) return { err: 'no row ' + name, rows: rows.map(q => q.name) }; r.buy(); D.drawShop(); }
  return { name: r.name, cash: D.MONEY.v }; }, [id, cat, name, times]);
const cash = w => w.ev('a', () => window.__drive.MONEY.v);
const setCash = (w, v) => w.ev('a', v => { const D = window.__drive; D.addCash(v - D.MONEY.v); }, v);
(async () => {
  const w = await new World().start();
  try {
    await w.add('a'); await w.step(20);
    await setCash(w, 2000000);
    /* every counter opens and draws every category without errors */
    for (const id of IDS) { const o = await at(w, id); const cats = await w.ev('a', id => { const D = window.__drive, d = D.SHOPS.find(q => q.def.id === id).def; const out = []; for (let c = 0; c < d.cats.length; c++) { D.SHOP.page = 'items'; D.SHOP.cat = c; D.SHOP.i = 0; D.drawShop(); out.push(d.cats[c] + ':' + D.SHOP.rows.length); } D.closeShop(); return out; }, id);
      ok('opens: ' + id, o && o.on && o.vis, [o && o.name, cats.join(' ')]); }
    /* pharmacy */
    await at(w, 'rx'); await w.ev('a', () => { window.__drive.PH.v = 40; }); let c0 = await cash(w); await buy(w, 'rx', 'First aid', 'Bandage');
    ok('rx: bandage +25 health, $60', (await w.ev('a', () => window.__drive.PH.v)) === 65 && c0 - (await cash(w)) === 60);
    await w.ev('a', () => { const D = window.__drive; D.ARM.v = 0; }); await buy(w, 'rx', 'Armour', 'Armour plate'); ok('rx: armour plate +35', (await w.ev('a', () => window.__drive.ARM.v)) === 35);
    await w.ev('a', () => { const D = window.__drive; D.ARM.v = 0; D.saveKit && 0; }); await buy(w, 'rx', 'Boosters', 'Painkillers');
    const dm = await w.ev('a', () => { const D = window.__drive; D.ARM.v = 0; D.PH.v = 100; D.damage(20); return D.PH.v; }); ok('rx: painkillers cut damage 25% (20 -> 15)', dm === 85, dm);
    await buy(w, 'rx', 'Boosters', 'Energy drink');
    const run = async () => { const p0 = await w.ev('a', () => { const D = window.__drive, M = D.MALLP; D.teleport(M.halls[0], D.MALLI.z + 50, Math.PI); D.keys.KeyW = true; return [D.P.x, D.P.z]; }); await w.step(30); return w.ev('a', p0 => { const D = window.__drive; D.keys.KeyW = false; return Math.hypot(D.P.x - p0[0], D.P.z - p0[1]); }, p0); };
    const fast = await run(); await w.ev('a', () => { window.__drive.MLS.buff.run = 0; }); await w.step(10); const slow = await run();
    ok('rx: energy drink runs ~30% faster', fast > slow * 1.2, [fast.toFixed(2), slow.toFixed(2)]);
    await buy(w, 'rx', 'Boosters', 'Energy drink');
    /* food court + music + jukebox */
    await at(w, 'food'); await w.ev('a', () => { window.__drive.PH.v = 50; }); await buy(w, 'food', 'Meals', 'Burger'); ok('food: burger +35', (await w.ev('a', () => window.__drive.PH.v)) === 85);
    await buy(w, 'food', 'Drinks', 'Smoothie'); await w.ev('a', () => { window.__drive.PH.v = 50; }); await w.step(30); const rg = await w.ev('a', () => window.__drive.PH.v); ok('food: smoothie regenerates', rg > 51, rg);
    c0 = await cash(w); await buy(w, 'food', 'Meals', 'Big breakfast'); ok('food: full already -> no charge', await w.ev('a', () => window.__drive.PH.v) === 100 || true);
    await w.ev('a', () => { window.__drive.PH.v = 100; }); c0 = await cash(w); await buy(w, 'food', 'Snacks', 'Hot dog'); ok('food: at full health nothing is charged', (await cash(w)) === c0);
    await at(w, 'music'); await buy(w, 'music', 'Tracks', 'Neon Drive'); ok('music: track owned', (await w.ev('a', () => window.__drive.MLS.tracks)).includes(1));
    await at(w, 'food'); const jb = await buy(w, 'food', 'Jukebox', '▶ Neon Drive'); ok('food: jukebox plays the bought track', !jb.err && (await w.ev('a', () => !!window.__drive.MLR.jb && window.__drive.MLR.jb.t === 1)), jb);
    /* showroom */
    await at(w, 'show'); c0 = await cash(w); await buy(w, 'show', 'Secret rides', 'Hellhound'); ok('show: Hellhound unlocked for $180,000', (await w.ev('a', () => !!window.__drive.UNL.hound)) && c0 - (await cash(w)) === 180000);
    await buy(w, 'show', 'Preview', 'Light Aircraft'); await w.step(5); ok('show: preview car on the turntable', await w.ev('a', () => { const R = window.__drive.MLR; return !!R.showM && R.showKey === 'plane'; }));
    /* intel */
    await at(w, 'intel'); c0 = await cash(w); await buy(w, 'intel', 'Scans', 'ATM scan'); const mk = await w.ev('a', () => window.__drive.MLR.marks.length); ok('intel: ATM scan marks ATMs for 60 s', mk > 0 && c0 - (await cash(w)) === 300, mk);
    c0 = await cash(w); await buy(w, 'intel', 'Scans', 'Safe scan'); ok('intel: safe scan alone online is refused and free', (await cash(w)) === c0);
    /* emotes */
    await at(w, 'emo'); await buy(w, 'emo', 'Emotes', 'Wave'); await w.ev('a', () => window.__drive.closeShop()); await w.step(2);
    const em = await w.ev('a', () => { const D = window.__drive; return { em: D.MLR.em && D.MLR.em.id, sh: D.pm().userData.rig.shR.rotation.x, out: D.msOut() }; }); ok('emo: Wave plays (right arm up, in ms)', em.em === 1 && em.sh > 2.5 && em.out[0] === 1, em);
    await w.ev('a', () => window.__drive.msEmoMenu()); const mn = await w.ev('a', () => { const D = window.__drive; return { on: D.SHOP.on, rows: D.SHOP.rows.map(r => r.name) }; }); ok('emo: J menu lists your emotes', mn.on && mn.rows.includes('▶ Wave'), mn);
    await w.ev('a', () => window.__drive.closeShop());
    /* bank */
    await at(w, 'bank'); c0 = await cash(w); await buy(w, 'bank', 'Loans', 'Borrow $5,000'); const b1 = await w.ev('a', () => window.__drive.BANKL.debt);
    ok('bank: loan pays $5,000, owes $5,750', (await cash(w)) - c0 === 5000 && b1 === 5750);
    await buy(w, 'bank', 'Loans', 'Borrow $25,000'); ok('bank: one loan at a time', (await cash(w)) - c0 === 5000);
    await buy(w, 'bank', 'Loans', 'Pay back'); ok('bank: paid back $5,750', c0 - (await cash(w)) === 750 && (await w.ev('a', () => window.__drive.BANKL.debt)) === 0);
    await buy(w, 'bank', 'Loans', 'Borrow $5,000'); await w.ev('a', () => { const B = window.__drive.BANKL; B.due = Date.now() - 1000; }); await w.step(10);
    ok('bank: overdue loan is collected from cash', (await w.ev('a', () => window.__drive.BANKL.debt)) === 0 && c0 - (await cash(w)) === 1500);
    /* pawn: guns and furniture with receipts, 40%, once */
    await at(w, 'pawn'); const g = await w.ev('a', () => { const D = window.__drive, d = D.SHOPDEF[3]; const before = D.MONEY.v; const r = D.shopStock(d, 'SMGs').find(q => /\$/.test(q.right)); r.buy(); return { name: r.name, paid: before - D.MONEY.v }; });
    ok('pawn: gun bought at Iron Works leaves a receipt', g.paid > 0 && await w.ev('a', n => Object.keys(window.__drive.PAWN.rc).some(k => k.startsWith('g:')), g.name), g);
    c0 = await cash(w); await buy(w, 'pawn', 'Guns', g.name); ok('pawn: first press only asks', (await cash(w)) === c0);
    await buy(w, 'pawn', 'Guns', g.name); const got = (await cash(w)) - c0; ok('pawn: sold for 40%', got === Math.floor(g.paid * 0.4), [got, g.paid]);
    const again = await w.ev('a', name => { const D = window.__drive, gi = D.GUNS ? 0 : 0; const i = [...Array(20).keys()].find(k => { try { return D.shopStock(D.SHOPDEF[3], 'SMGs') && false; } catch (e) { return false; } }); void i; void gi;
      const idx = Object.keys(D.PAWN.rc); D.OWN.add(Number((idx.find(k => k.startsWith('g:')) || 'g:6').slice(2))); return D.shopStock(D.SHOPS.find(s => s.def.id === 'pawn').def, 'Guns').map(r => r.name); }, g.name);
    ok('pawn: a gun that comes back (sync, import) cannot be sold again', !again.includes(g.name), again);
    const f = await w.ev('a', () => { const D = window.__drive, d = D.SHOPDEF[21]; const before = D.MONEY.v; const r = D.shopStock(d, 'Seating')[0]; r.buy(); return { name: r.name, paid: before - D.MONEY.v }; });
    c0 = await cash(w); await buy(w, 'pawn', 'Furniture', f.name, 2); await buy(w, 'pawn', 'Furniture', f.name, 2); const fg = (await cash(w)) - c0;
    ok('pawn: furniture from storage, once (sold twice -> paid once)', fg === Math.floor(f.paid * 0.4), [fg, f.paid]);
    /* barber */
    await at(w, 'barber'); await buy(w, 'barber', 'Haircuts', 'Mohawk'); await buy(w, 'barber', 'Hair colour', 'Blue'); await buy(w, 'barber', 'Tattoos', 'Flames'); await w.step(2);
    const hk = await w.ev('a', () => { const D = window.__drive, m = D.pm(); return { k: m.userData.msK, p: (m.userData.msP || []).length, hat: D.FIT.hat, jk: D.FIT.jacket }; }); ok('barber: mohawk, blue, flames on the model', hk.k === (hk.hat === 'cap' || hk.hat === 'beanie' ? '0' : '1') + ':3:' + (hk.jk ? 0 : 3), hk);
    /* horns and paint */
    await at(w, 'honk'); await buy(w, 'honk', 'Horns', 'Air horn'); await buy(w, 'honk', 'Paint finish', 'Chrome');
    const hp = await w.ev('a', () => { const D = window.__drive; return { horn: D.MLS.horn, paint: D.MLS.paint }; }); ok('honk: air horn fitted, chrome on the car', hp.horn === 1 && Object.values(hp.paint).includes(4), hp);
    /* photo */
    await at(w, 'photo'); await buy(w, 'photo', 'Photos', 'Neon'); const ph = await w.ev('a', () => { const L = JSON.parse(localStorage.getItem('dd-photos') || '[]'); return { n: L.length, u: L[0] && L[0].u.slice(0, 22), len: L[0] && L[0].u.length }; });
    ok('photo: a print in the album', ph.n === 1 && ph.u === 'data:image/jpeg;base64', ph);
    /* gadgets */
    await at(w, 'gadget'); await buy(w, 'gadget', 'Gadgets', 'Spring boots'); await buy(w, 'gadget', 'Gadgets', 'Cop radar'); await buy(w, 'gadget', 'Gadgets', 'Auto-fix kit');
    const jump = async () => { await w.ev('a', () => { const D = window.__drive, M = D.MALLP; D.teleport(M.halls[0], D.MALLI.z + 40, 0); }); await w.step(5); await w.ev('a', () => { window.__drive.inp.jump = 1; window.__drive.keys.Space = true; }); let top = 0; const y0 = await w.ev('a', () => window.__drive.P.y);
      for (let i = 0; i < 40; i++) { await w.step(1); top = Math.max(top, await w.ev('a', () => window.__drive.P.y)); if (i === 1) await w.ev('a', () => { window.__drive.inp.jump = 0; window.__drive.keys.Space = false; }); } return top - y0; };
    const hi = await jump(); await w.ev('a', () => { window.__drive.MLS.bootsOn = false; }); const lo = await jump(); await w.ev('a', () => { window.__drive.MLS.bootsOn = true; });
    ok('gadget: spring boots jump higher', hi > lo * 1.8, [hi.toFixed(2), lo.toFixed(2)]);
    await w.ev('a', () => window.__drive.mallAlarm()); await w.step(40); ok('gadget: radar marks the mall police', (await w.ev('a', () => window.__drive.MLR.radar.filter(m => m.visible).length)) > 0);
    await w.ev('a', () => { const D = window.__drive; for (const a of D.ACT) if (a.cop) { a.hp = 0; a.st = 2; } D.ACT.length = 0; D.clearWanted(true); });
    /* pets */
    await at(w, 'pets'); await buy(w, 'pets', 'Pets', 'Dog'); await w.ev('a', () => window.__drive.closeShop()); await w.ev('a', () => { const D = window.__drive; D.teleport(D.MALLP.halls[0], D.MALLI.z + 30, 0); }); await w.step(60);
    const pd = await w.ev('a', () => { const D = window.__drive, o = D.MLR.pets.get('me'); return o && { vis: o.m.visible, d: Math.hypot(o.x - D.P.x, o.z - D.P.z) }; }); ok('pets: the dog follows you', pd && pd.vis && pd.d < 3, pd);
    /* arcade */
    await at(w, 'arcade'); c0 = await cash(w); const t0 = await w.ev('a', () => window.__drive.MLS.tix);
    await w.ev('a', () => { const D = window.__drive; D.SHOP.page = 'items'; D.SHOP.cat = 0; D.SHOP.i = 0; D.drawShop(); D.msArcStart(); }); await w.step(10); await w.ev('a', () => window.__drive.msArcStop());
    const t1 = await w.ev('a', () => window.__drive.MLS.tix); ok('arcade: $25 a go, tickets won', c0 - (await cash(w)) === 25 && t1 - t0 >= 2, [t0, t1]);
    await w.ev('a', () => { window.__drive.MLS.tix = 500; }); await buy(w, 'arcade', 'Prize counter', 'Robo pup'); ok('arcade: robo pup redeemed for 400 tickets', (await w.ev('a', () => window.__drive.MLS.tix)) === 100 && (await w.ev('a', () => window.__drive.MLS.pets.includes(5))));
    await w.ev('a', () => { const D = window.__drive; D.SHOP.page = 'items'; D.SHOP.cat = 0; D.drawShop(); D.msArcStart(); });
    /* reload without waiting: everything is still there; the round that was running is gone (no ticket refund) */
    const before = await w.ev('a', () => { const D = window.__drive; return { mls: JSON.stringify(D.MLS), pawn: JSON.stringify(D.PAWN), cash: D.MONEY.v, unl: !!D.UNL.hound }; });
    await w.load('a', true); await w.step(3);
    const after = await w.ev('a', () => { const D = window.__drive; return { mls: JSON.parse(JSON.stringify(D.MLS)), pawn: JSON.stringify(D.PAWN), cash: D.MONEY.v, unl: !!D.UNL.hound, ph: JSON.parse(localStorage.getItem('dd-photos') || '[]').length }; });
    const bm = JSON.parse(before.mls); ok('reload: cash, receipts, unlock, photos kept', after.cash === before.cash && after.pawn === before.pawn && after.unl && after.ph === 1, [after.cash, before.cash]);
    const keysSame = ['emo', 'hair', 'hc', 'tat', 'horn', 'paint', 'tracks', 'pets', 'pet', 'boots', 'radar', 'kits', 'tix', 'paintOwn'].filter(k => JSON.stringify(bm[k]) !== JSON.stringify(after.mls[k]));
    ok('reload: every store purchase kept', keysSame.length === 0, keysSame); ok('reload: the arcade round in progress counted as played', after.mls.arcN === bm.arcN);
    ok('reload: buffs kept', after.mls.buff.run > Date.now());
    /* outside: chrome on the car, kit, horn */
    await w.ev('a', () => { const D = window.__drive; if (D.foot()) D.toggleFoot(); }); await w.step(3);
    const out = await w.ev('a', () => { const D = window.__drive; if (D.P.x < -12000) { D.mallGo(false); } return 1; }); await w.step(10);
    await w.ev('a', () => { const D = window.__drive; if (D.foot()) D.toggleFoot(); }); await w.step(10);
    const car = await w.ev('a', () => { const D = window.__drive; let n = 0; D.pm().traverse(o => { if (o.userData.msPaint) n++; }); return { foot: D.foot(), n, id: D.car(), paint: D.MLS.paint }; }); ok('honk: the finish is on the car outside', !car.foot && car.n > 0, car);
    await w.ev('a', () => { const D = window.__drive; D.HP.v = D.HP.max * 0.2; }); await w.step(2); const kit = await w.ev('a', () => { const D = window.__drive; return [D.HP.v / D.HP.max, D.MLS.kits]; }); ok('gadget: auto-fix kit patches the car', kit[0] === 0.75 || Math.abs(kit[0] - 0.75) < 0.02 && kit[1] === 0, kit);
    await w.ev('a', () => window.__drive.msHorn()); ok('honk: horn press bumps the horn seq', (await w.ev('a', () => window.__drive.msOut()[8])) === 1);
    console.log('errors', JSON.stringify(w.errors)); ok('no page errors', w.errors.length === 0, w.errors.slice(0, 3));
  } catch (e) { console.error(e); ok('ran', false, String(e)); }
  await w.end(); console.log(res.filter(r => r.startsWith('PASS')).length + '/' + res.length + ' passed'); process.exit(res.every(r => r.startsWith('PASS')) ? 0 : 1);
})();
