// room: seated at a new game with a casino room attached, casPub sends cs null (no new presence) and nothing throws; going down settles the game
const H = require('./h.js'), ok = H.ok;
(async () => { const br = await H.browser(), p = await H.page(br); await H.start(p); await H.cash(p, 5000);
  await p.evaluate(() => { const D = window.__drive; window.__pub = []; const rm = { presence: async o => { window.__pub.push(JSON.parse(JSON.stringify(o))); }, peers: () => [], leave: async () => {} }; D.NET.room = { presence: async () => {}, peers: () => [], join: async () => rm, leave: async () => {}, on: () => () => {} }; D.CAS.rm = rm; D.CAS.rmT = D.NET.now(); });
  await H.goM(p, 'vp4'); await H.tick(p, 3); await p.keyboard.press('KeyF'); await H.tick(p, 4); await p.keyboard.press('Enter'); await H.tick(p, 20);
  for (let i = 0; i < 6; i++) { await H.tick(p, 3); await p.waitForTimeout(40); }
  const pub = await p.evaluate(() => window.__pub.slice(-1)[0]); let s = await H.st(p);
  ok(pub && pub.cs === null && !('cg' in pub) && JSON.stringify(pub).length < 200, 'casino presence while at video poker: cs null, nothing new ' + JSON.stringify(pub));
  ok(s.on && s.cg && !s.err && p.errs.length === 0, 'no errors with the room attached ' + s.err + p.errs.join(' ').slice(0, 300));
  const c = s.cash, exp = await p.evaluate(sd => { const G = window.__games; return 25 * G.VPPAY[G.vpRank(G.vpHand(sd, 31).fin)]; }, s.cg.seed);
  await p.evaluate(() => { window.__drive.HP.dead = 1; }); await H.tick(p, 2); s = await H.st(p);
  ok(!s.on && !s.cg && s.cash === c + exp, 'going down at the machine: you leave, the hand stands and pays ' + exp + ' once');
  await br.close(); H.done(); })();
