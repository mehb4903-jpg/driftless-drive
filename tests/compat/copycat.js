// Copycat (artifact V111) on GitHub: dd-car='copycat' restores, every morph form drives without errors, V opens the morph menu only
// in a vehicle (on foot V still aims), the menu keeps ads off (DDADS busy list), the garage hides cop/tsedan/tsuv/ttruck, a saved
// unknown car falls back, and the armored-truck crack panel closes when ATK_END passes mid-crack (atkCancel).
const { ck, newCtx, load, main, sleep } = require('./common');
main(async b => {
  const ctx = await newCtx(b, { viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('cc-init')) { sessionStorage.setItem('cc-init', '1'); localStorage.setItem('dd-unlock', JSON.stringify({ copycat: 1 })); localStorage.setItem('dd-car', 'copycat'); } } catch (e) {} });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await load(p, { wait: 4000 });
  let st = await p.evaluate(() => ({ car: __drive.car ? __drive.car() : null, cc: __drive.isCopycat(), saved: localStorage.getItem('dd-car') }));
  ck('dd-car=copycat restores the Copycat', st.cc && st.saved === 'copycat', st);
  const garage = await p.evaluate(() => [...document.querySelectorAll('.car b')].map(e => e.textContent.trim().toLowerCase()));
  ck('garage hides the morph-only cars', !garage.some(t => /police cruiser|^sedan$|^suv$|^truck$/.test(t)), garage);
  // V in the car opens the menu; DDADS busy() sees it (web stub has no busy(): check the id is in the list instead)
  await p.keyboard.press('KeyV'); await sleep(800);
  st = await p.evaluate(() => ({ on: __drive.MM.on, hidden: document.getElementById('morph').hidden, ads: /\['tvFrame'[^\]]*'morph'[^\]]*\]\.some\(vis\)/.test(document.documentElement.innerHTML) }));
  ck('V in the Copycat opens the morph menu', st.on && !st.hidden, st);
  ck('DDADS busy list includes the morph menu', st.ads, st);
  await p.keyboard.press('KeyV'); await sleep(800);
  st = await p.evaluate(() => ({ on: __drive.MM.on, hidden: document.getElementById('morph').hidden, ads: __drive.GUN ? __drive.GUN.ads : null }));
  ck('V again closes the menu (and does not reopen it)', !st.on && st.hidden, st);
  for (const id of ['cop', 'tsedan', 'tsuv', 'ttruck', 'jet', 'copycat']) {
    const r = await p.evaluate(id => { __drive.MORPH.cool = 0; if (!__drive.CARS.some(c => c.id === id)) return { ok: false, missing: true }; const ok = __drive.morphTo(id); return { ok, as: __drive.MORPH.as, id: __drive.car ? __drive.car() : null, saved: localStorage.getItem('dd-car'), cc: __drive.isCopycat() }; }, id);
    if (r.missing) { ck('morph to jet (skipped: not a CARS id here)', true, r); continue; }
    await sleep(2500);
    ck('morph to ' + id + ': shape set, dd-car stays copycat', r.ok && r.saved === 'copycat' && r.cc && (id === 'copycat' ? r.as === null : r.as === id), r);
  }
  // on foot V aims and does not open the menu
  await p.evaluate(() => { __drive.P.vx = 0; __drive.P.vz = 0; __drive.getOut(true); }); await sleep(2500);
  await p.keyboard.down('KeyV'); await sleep(600);
  st = await p.evaluate(() => ({ foot: __drive.foot(), on: __drive.MM.on }));
  await p.keyboard.up('KeyV');
  ck('on foot V does not open the morph menu', st.foot && !st.on, st);
  // armored truck: crack panel open, then ATK_END passes
  const atk = await p.evaluate(async () => { const A = __drive.ATK; A.game = { d: 0, hits: 0, ang: 0, sp: 1.5, tgt: 1, miss: 0, t: 0, pause: 0 }; document.getElementById('atkUI').hidden = false;
    const now = Date.now(), R = A.R; A.base = now - (R * 480000 + 470000 + 2000); await new Promise(r => setTimeout(r, 3000)); return { game: !!A.game, hidden: document.getElementById('atkUI').hidden, R: A.R }; });
  ck('armored truck: panel closes when time runs out mid-crack', !atk.game && atk.hidden, atk);
  ck('no page errors', errs.length === 0, errs);
  // a save from a newer build naming an unknown car falls back safely
  await p.evaluate(() => { localStorage.setItem('dd-car', 'nosuchcar'); }); await p.reload(); await p.waitForSelector('#go', { timeout: 180000 }); await sleep(1500);
  st = await p.evaluate(() => ({ car: __drive.car ? __drive.car() : null }));
  ck('unknown dd-car falls back to a real car', !!st.car && st.car !== 'nosuchcar', st);
  await ctx.close();
});
