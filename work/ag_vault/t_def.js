// each defense, the door break-in, the shop purchase persisting, presence size
const { World, place, crack } = require('./tools/harness');
const res = []; const ok = (name, cond, info) => { res.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); console.log(res[res.length - 1]); };
(async () => {
  const w = await new World().start();
  try {
    await w.add('vic'); await w.add('rob');
    await w.ev('vic', () => { const D = window.__drive; D.HOME.own.add('hC1'); localStorage.setItem('dd-homes', JSON.stringify([...D.HOME.own])); D.addCash(100000 - D.MONEY.v); D.NET.name = 'Vicky'; });
    await w.ev('rob', () => { const D = window.__drive; D.addCash(500000 - D.MONEY.v); D.NET.name = 'Robin'; D.ARM.v = 0; });
    await w.step(10);
    const s = await w.ev('vic', () => { const s = window.__drive.vkMySpot(); return { x: s.x, y: s.y, z: s.z }; });
    const setDef = async d => { await w.ev('vic', d => { const D = window.__drive; D.VK.d = d; }, d); await w.step(4); };
    const begin = async () => { await w.ev('rob', () => { const D = window.__drive; D.vkCancel(); D.PH.v = D.PH.max; D.WANTED.lv = 0; }); await place(w, 'rob', s.x, s.z + 1.2, 0); await w.step(5); await w.toasts('rob'); await w.toasts('vic');
      return w.ev('rob', () => { const D = window.__drive; const a = D.VK.act && D.VK.act.k; D.vkKey(); const g = D.VK.game; return { a, dials: g && g.dials, sp: g && Math.abs(g.sp) }; }); };
    const hold = async sec => { await w.step(Math.round(sec * 10), 0.1); return w.ev('rob', () => ({ hp: Math.round(window.__drive.PH.v), max: window.__drive.PH.max, game: !!window.__drive.VK.game })); };
    // no defenses: two dials, nothing happens to you
    let tv0; await setDef(0); let g = await begin(); let h = await hold(12); ok('no defenses: 2 dials, no damage, no alert', g.dials === 2 && h.hp === h.max && !(tv0 = await w.toasts('vic')).some(m => /breaking into|robbed/.test(m)), [g, h, tv0]);
    // turret
    await setDef(16); g = await begin(); h = await hold(12); ok('turret: hurts the robber to ~74-81 in 12 s, not lethal', h.hp >= 74 && h.hp <= 81 && h.game, h);
    // dog
    await setDef(32); g = await begin(); h = await hold(12); ok('dog: hurts the robber to ~74-81 in 12 s and spins the dial 1.3x', h.hp >= 74 && h.hp <= 81 && Math.abs(g.sp - 2.08) < 0.01, [g, h]);
    // a guest (not cracking) at the safe is left alone
    await w.ev('rob', () => { const D = window.__drive; D.vkCancel(); D.PH.v = D.PH.max; }); await setDef(48); h = await hold(10); ok('turret and dog leave a guest alone', h.hp === h.max, h);
    // alarm
    await setDef(2); g = await begin(); await w.step(5); let tv = await w.toasts('vic');
    let wl = await w.ev('rob', () => window.__drive.WANTED.lv); ok('alarm: victim alerted, robber wanted 2 stars', wl >= 2 && tv.some(m => /breaking into your safe/.test(m)), [wl, tv]);
    // cameras
    await setDef(1); g = await begin(); await w.step(5); tv = await w.toasts('vic'); let tr = await w.toasts('rob');
    ok('cameras: victim told the robber\'s name, robber told they are on camera', tv.some(m => /Robin is breaking into/.test(m)) && tr.some(m => /on camera/.test(m)), [tv, tr]);
    const cam = await w.ev('vic', () => { const D = window.__drive; D.vkFeed(0); D.tick(1 / 30); const c = D.cam().position; const r = { cam: D.VK.cam, p: [c.x, c.y, c.z], shown: !document.getElementById('vkCam').hidden }; D.vkFeed(1); D.tick(1 / 30); r.p2 = [D.cam().position.x, D.cam().position.z]; D.vkFeed(-1); D.tick(1 / 30); r.closed = document.getElementById('vkCam').hidden && D.VK.cam === -1; return r; });
    ok('cameras: feed looks from inside the home, switches and closes', cam.shown && cam.closed && Math.abs(cam.p[0] - s.x) < 15 && Math.abs(cam.p[2] - s.z) < 15 && cam.p2[0] !== cam.p[0], cam);
    // lasers
    await setDef(4); g = await begin(); await w.step(5); tv = await w.toasts('vic'); wl = await w.ev('rob', () => window.__drive.WANTED.lv);
    ok('lasers: one more dial (3), victim alerted, robber wanted', g.dials === 3 && tv.some(m => /breaking into/.test(m)) && wl >= 1, [g, tv, wl]);
    // reinforced door: safe 3 dials, longer stay needed; at the door 2 dials, then it opens
    await setDef(8); g = await begin(); const need = await w.ev('vic', () => window.__drive.vkNeed(8)); ok('reinforced door: 3 dials on the safe, 10.5 s minimum stay', g.dials === 3 && need === 10500, [g, need]);
    await w.ev('rob', () => window.__drive.vkCancel());
    const door = await w.ev('vic', () => { const h = window.__drive.HOUSES.find(q => q.id === 'hC1'); return [h.door[0], h.door[1]]; });
    await place(w, 'rob', door[0], door[1] + 1.0, 0); await w.step(5);
    const d1 = await w.ev('rob', () => { const D = window.__drive, h = D.HOUSES.find(q => q.id === 'hC1'); const a = D.VK.act && D.VK.act.k; const shut = D.BOXES ? D.BOXES.includes(h.doorBox) : null; D.vkKey(); return { a, dials: D.VK.game && D.VK.game.dials, shut }; });
    await crack(w, 'rob');
    const d2 = await w.ev('rob', () => { const D = window.__drive, h = D.HOUSES.find(q => q.id === 'hC1'); return { open: D.VK.open.has('hC1'), vis: h.doorM.visible }; });
    ok('door break-in: 2 dials with a reinforced door, then the door opens', d1.a === 'door' && d1.dials === 2 && d2.open && !d2.vis, [d1, d2]);
    // the whole robbery through the door with all defenses on: not lethal, paid
    await setDef(63); await place(w, 'rob', s.x, s.z + 1.2, 0); await w.ev('rob', () => { const D = window.__drive; D.PH.v = D.PH.max; }); await w.step(4);
    await w.ev('rob', () => window.__drive.vkKey()); await crack(w, 'rob');
    let rc = 0; for (let i = 0; i < 900 && rc !== 528000; i++) { await w.step(1); rc = await w.ev('rob', () => window.__drive.MONEY.v); }
    const hp = await w.ev('rob', () => Math.round(window.__drive.PH.v));
    ok('all six defenses: robbery still possible and paid 28%, robber alive', rc === 528000 && hp > 0, [rc, hp]);
    // shop: buy at SafeHaus, it persists over a reload
    const shop = await w.ev('rob', () => { const D = window.__drive, sh = D.SHOPS.find(q => q.def.id === 'sec'); return { n: sh.n, spot: sh.spot }; });
    await place(w, 'rob', shop.spot[0], shop.spot[1], 0); await w.step(5);
    const b = await w.ev('rob', () => { const D = window.__drive, before = D.MONEY.v; document.getElementById('shopP').click(); const open = D.SHOP.on; const rows = D.secStock('Turrets'); rows[0].buy(); return { open, near: !!D.shopNear(), before, after: D.MONEY.v, d: D.VK.d, saved: JSON.parse(localStorage.getItem('dd-vault')).d }; });
    ok('shop: SafeHaus opens, turret bought and saved at once', b.open && b.before - b.after === 120000 && (b.d & 16) && (b.saved & 16), b);
    await w.load('rob', true); const b2 = await w.ev('rob', () => ({ d: window.__drive.VK.d, cash: window.__drive.MONEY.v }));
    ok('shop: purchase persists over a no-wait reload', (b2.d & 16) && b2.cash === b.after, b2);
    // presence size, worst case
    const sz = await w.ev('vic', () => { const D = window.__drive, VK = D.VK; const id = 'zzzzzzzzzzzzzzzz'; for (let i = 0; i < 40; i++) VK.ans.push([id, id + '.' + 'z'.repeat(22), 999999999999, 0, D.NET.now()]); VK.claim = { v: id, rid: id + '.' + 'z'.repeat(22), t: 1 }; VK.cd = D.NET.now() + 1e6; VK.d = 63;
      const o = D.vkOut(D.NET.now()); VK.claim = null; const full = JSON.parse(window.__lastPres); full.vt = o; return { vt: JSON.stringify(o).length, all: JSON.stringify(full).length, keys: Object.keys(full).length }; });
    ok('presence: vt worst case small, whole presence < 4 KiB, <= 64 keys', sz.vt < 600 && sz.all < 4096 && sz.keys <= 64, sz);
    ok('no page errors', w.errors.length === 0, w.errors);
  } catch (e) { ok('exception', false, String(e.stack || e)); }
  await w.end().catch(() => {});
  const fails = res.filter(r => r.startsWith('FAIL')).length; console.log(fails ? fails + ' FAILED' : 'ALL PASS'); require('fs').writeFileSync(__dirname + '/t_def.out.txt', res.join('\n') + '\n'); process.exit(fails ? 1 : 0);
})();
