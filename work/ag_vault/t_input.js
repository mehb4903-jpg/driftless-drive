// keyboard (F starts, Space presses, Esc stops; K opens the feed) and controller (A presses, B stops) for the crack and the feed
const { World, place } = require('./tools/harness');
const res = []; const ok = (name, cond, info) => { res.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); console.log(res[res.length - 1]); };
(async () => { const w = await new World().start();
  try {
    await w.add('vic'); await w.add('rob'); await w.ev('vic', () => { const D = window.__drive; D.HOME.own.add('hC1'); D.addCash(1000); }); await w.step(10);
    const s = await w.ev('vic', () => { const s = window.__drive.vkMySpot(); return { x: s.x, z: s.z }; }); await place(w, 'rob', s.x, s.z + 1.2, 0); await w.step(5);
    const dbg = await w.ev('rob', () => { const D = window.__drive, a = D.VK.act; return { a: a && a.k, P: [D.P.x, D.P.y, D.P.z], rem: [...D.NET.rem.values()].map(r => r.vt && r.vt.h), started: !!document.getElementById('start').classList.contains('gone'), foot: D.foot() }; }); console.log('DBG', JSON.stringify(dbg), JSON.stringify(s)); const kb = w.page('rob').keyboard; await kb.press('KeyF'); const g0 = await w.ev('rob', () => !!window.__drive.VK.game);
    await kb.press('Space'); const n1 = await w.ev('rob', () => { const g = window.__drive.VK.game; return g ? g.hits + g.miss : 'none ' + document.activeElement.id; }); if (typeof n1 === 'string') console.log('DBG2', g0, n1, JSON.stringify(await w.toasts('rob')));
    await kb.press('Escape'); const g1 = await w.ev('rob', () => !!window.__drive.VK.game);
    ok('keyboard: F starts, Space presses, Esc stops', g0 && n1 === 1 && !g1, [g0, n1, g1]);
    await w.step(3);
    const pad = await w.ev('rob', () => { const D = window.__drive, gp = b => ({ buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: b.includes(i), value: b.includes(i) ? 1 : 0 })), axes: [0, 0, 0, 0] });
      D.vkKey(); const on = !!D.VK.game; D.vkPad(gp([])); D.vkPad(gp([0])); const g = D.VK.game, n = g.hits + g.miss; D.vkPad(gp([])); D.vkPad(gp([1])); return { on, n, off: !D.VK.game }; });
    ok('controller: A presses, B stops', pad.on && pad.n === 1 && pad.off, pad);
    await w.ev('vic', () => { window.__drive.VK.d = 1; }); await w.page('vic').keyboard.press('KeyK'); const f = await w.ev('vic', () => window.__drive.VK.cam);
    await w.page('vic').keyboard.press('ArrowRight'); const f2 = await w.ev('vic', () => window.__drive.VK.cam); await w.page('vic').keyboard.press('Escape'); const f3 = await w.ev('vic', () => window.__drive.VK.cam);
    ok('keyboard: K opens the feed, arrows switch, Esc closes', f === 0 && f2 === 1 && f3 === -1, [f, f2, f3]);
    ok('no page errors', w.errors.length === 0, w.errors);
  } catch (e) { ok('exception', false, String(e.stack || e)); }
  await w.end().catch(() => {}); const fails = res.filter(r => r.startsWith('FAIL')).length; console.log(fails ? fails + ' FAILED' : 'ALL PASS'); require('fs').writeFileSync(__dirname + '/t_input.out.txt', res.join('\n') + '\n'); process.exit(fails ? 1 : 0); })();
