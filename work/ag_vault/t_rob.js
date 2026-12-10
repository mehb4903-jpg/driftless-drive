// robbery money: 30/28/2, paid once with duplicate messages, no-wait reloads on victim and robber, cooldown, offline victim, fake claims
const { World, place, crack } = require('./tools/harness');
const res = []; const ok = (name, cond, info) => { res.push((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  ' + JSON.stringify(info) : '')); console.log(res[res.length - 1]); };
const cash = (w, n) => w.ev(n, () => window.__drive.MONEY.v);
const stored = (w, n) => w.ev(n, () => ({ cash: +localStorage.getItem('dd-cash'), vault: JSON.parse(localStorage.getItem('dd-vault')) }));
async function setup(w, home) {
  await w.add('vic'); await w.add('rob');
  await w.ev('vic', h => { const D = window.__drive; if (h) { D.HOME.own.add(h); localStorage.setItem('dd-homes', JSON.stringify([...D.HOME.own])); } D.addCash(100000 - D.MONEY.v); D.NET.name = 'Vicky'; }, home);
  await w.ev('rob', () => { const D = window.__drive; D.addCash(5000 - D.MONEY.v); D.NET.name = 'Robin'; D.ARM.v = 0; });
  await w.step(10);
}
const spotOf = (w, n) => w.ev(n, () => { const D = window.__drive, s = D.vkMySpot(); return { x: s.x, y: s.y, z: s.z, f: s.f, key: s.key }; });
async function toSafe(w, s) { await place(w, 'rob', s.x, s.z + s.f * 1.2, s.f > 0 ? 0 : Math.PI); }
async function robOnce(w) {                                  // from standing at the safe to the claim being posted
  const a = await w.ev('rob', () => { const A = window.__drive.VK.act; return A && A.k; }); if (a !== 'crack') throw new Error('no crack prompt: ' + a);
  await w.ev('rob', () => window.__drive.vkKey()); await crack(w, 'rob');
  for (let i = 0; i < 600; i++) { const c = await w.ev('rob', () => { const c = window.__drive.VK.claim; return c ? (c.t ? 'posted' : 'hold') : 'none'; }); if (c === 'posted') return true; if (c === 'none') return false; await w.step(1); }
  return false;
}
(async () => {
  let w = await new World().start();
  try {
    /* 1. the money: 30% out, 28% in, 2% gone, and only once */
    await setup(w, 'hC1'); const s = await spotOf(w, 'vic'); ok('victim safe in Brick Townhouse', s.key === 'hC1', s);
    await toSafe(w, s); await w.step(5);
    ok('posted claim', await robOnce(w));
    let vic = 0, rob = 0; for (let i = 0; i < 120 && rob !== 33000; i++) { await w.step(1); rob = await cash(w, 'rob'); } vic = await cash(w, 'vic');
    ok('victim -30% (100000 -> 70000)', vic === 70000, vic); ok('robber +28% (5000 -> 33000)', rob === 33000, rob); ok('2% destroyed', (100000 - vic) - (rob - 5000) === 2000);
    for (let k = 0; k < 5; k++) { await w.redeliver('rob'); await w.redeliver('vic'); await w.step(3); }
    ok('duplicates: still paid once', (await cash(w, 'vic')) === 70000 && (await cash(w, 'rob')) === 33000, [await cash(w, 'vic'), await cash(w, 'rob')]);
    const sv = await stored(w, 'vic'), sr = await stored(w, 'rob'); ok('saved at once (victim dd-cash, robber dd-cash)', sv.cash === 70000 && sr.cash === 33000, [sv.cash, sr.cash]);
    ok('victim ledger and cover saved', sv.vault.ans.length === 1 && sv.vault.cd > 0, sv.vault.ans);
    /* 2. no-wait reloads on both, then the duplicates again */
    await w.load('rob', true); await w.load('vic', true); await w.step(20);
    ok('after reloads: still 70000 / 33000', (await cash(w, 'vic')) === 70000 && (await cash(w, 'rob')) === 33000, [await cash(w, 'vic'), await cash(w, 'rob')]);
    /* 3. cover: the robber's game refuses to start; a claim forced through still gets an answer */
    await toSafe(w, s); await w.step(10);
    const act = await w.ev('rob', () => { const D = window.__drive; const a = D.VK.act; D.vkKey(); return { k: a && a.k, game: !!D.VK.game }; });
    ok('cooldown: prompt says covered and no crack starts', act.k === 'cool' && !act.game, act);
    await w.step(40 * 30 / 6, 0.2);                           // stand there 40 s
    await w.ev('rob', () => { const D = window.__drive, VK = D.VK, v = [...D.NET.rem.values()].find(r => r.vt).vt.i; VK.n++; VK.claim = { v, rid: VK.id + '.f' + VK.n, spot: null, d: 0, name: 'Vicky', t: D.NET.now() }; });
    await w.step(10); let t = await w.toasts('rob');
    ok('cooldown claim answered (code 1), nothing moves', t.some(m => /covered/.test(m)) && (await cash(w, 'vic')) === 70000 && (await cash(w, 'rob')) === 33000 && !(await w.ev('rob', () => window.__drive.VK.claim)), t);
    await w.end();

    /* 4. fake claims: 40 s at the safe, 6 s away -> refused; never at the safe -> refused; 3 s away -> still backed (the rule) */
    w = await new World().start(); await setup(w, 'hC1'); const s2 = await spotOf(w, 'vic');
    const fake = async () => { await w.ev('rob', () => { const D = window.__drive, VK = D.VK, v = [...D.NET.rem.values()].find(r => r.vt).vt.i; VK.n++; VK.claim = { v, rid: VK.id + '.x' + VK.n, spot: null, d: 0, name: 'Vicky', t: D.NET.now() }; }); await w.step(10); return w.toasts('rob'); };
    t = await fake(); ok('fake claim, never at the safe: refused', t.some(m => /not at it long enough/.test(m)) && (await cash(w, 'vic')) === 100000, t);
    await toSafe(w, s2); await w.step(40 * 5, 0.2); await place(w, 'rob', s2.x, s2.z + 30); await w.step(30, 0.2);
    t = await fake(); ok('fake claim after 40 s at the safe and 6 s away: refused', t.some(m => /not at it long enough/.test(m)) && (await cash(w, 'vic')) === 100000 && (await cash(w, 'rob')) === 5000, t);
    await toSafe(w, s2); await w.step(40 * 5, 0.2); await place(w, 'rob', s2.x, s2.z + 30); await w.step(15, 0.2);
    t = await fake(); ok('stay then 3 s away: the stay backs one claim (paid)', (await cash(w, 'vic')) === 70000 && (await cash(w, 'rob')) === 33000, [t, await cash(w, 'vic'), await cash(w, 'rob')]);
    await w.end();

    /* 5. the victim answers and reloads in the same moment, before the robber sees the answer; robber reloads right after being paid */
    w = await new World().start(); await setup(w, null); const s3 = await spotOf(w, 'vic'); ok('no home: safe at the Starter Apartments', /^apt/.test(s3.key), s3);
    await toSafe(w, s3); await w.step(5); ok('claim posted (apartment)', await robOnce(w));
    w.mute = 'vic'; await w.step(2); for (let i = 0; i < 100; i++) { await w.ev('vic', d => { window.__vt += d * 1000; window.__drive.tick(d); }, 1 / 30); if ((await cash(w, 'vic')) !== 100000) break; }   // only the victim runs: it answers
    w.mute = null;                                            // its answer never got out
    await w.load('vic', true); const v2 = await cash(w, 'vic'); ok('victim reloaded with no wait: 70000 kept', v2 === 70000, v2);
    let r2 = 5000; for (let i = 0; i < 60 && r2 === 5000; i++) { await w.step(1); r2 = await cash(w, 'rob'); }
    ok('robber paid from the reloaded victim', r2 === 33000, r2);
    await w.load('rob', true); ok('robber reloaded with no wait: 33000 kept', (await cash(w, 'rob')) === 33000, await cash(w, 'rob'));
    await w.step(30); ok('after both reloads: 70000 / 33000', (await cash(w, 'vic')) === 70000 && (await cash(w, 'rob')) === 33000, [await cash(w, 'vic'), await cash(w, 'rob')]);
    /* 6. offline victim: nothing to crack, and a claim gets nothing */
    await w.close('vic'); await toSafe(w, s3); await w.step(10);
    const a6 = await w.ev('rob', () => { const D = window.__drive; return { act: D.VK.act && D.VK.act.k, n: D.NET.rem.size }; });
    ok('offline victim: no crack prompt', a6.act !== 'crack' && a6.n === 0, a6);
    ok('no page errors', w.errors.length === 0, w.errors);
  } catch (e) { ok('exception', false, String(e.stack || e)); }
  await w.end().catch(() => {});
  const fails = res.filter(r => r.startsWith('FAIL')).length; console.log(fails ? fails + ' FAILED' : 'ALL PASS'); require('fs').writeFileSync(__dirname + '/t_rob.out.txt', res.join('\n') + '\n'); process.exit(fails ? 1 : 0);
})();
