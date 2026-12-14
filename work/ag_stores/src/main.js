/* ───────────── V119 mall stores: stock, effects, saves and the network for the fourteen new counters (the units and their decor: SHOPDEF/msDecor) ─────────────
   Saves (device-local, written in the same call that changes them): 'dd-mall2' = what you own and wear (MLS), 'dd-pawn' = purchase receipts
   (the only things the pawn shop buys back, each once), 'dd-bank' = the loan, 'dd-photos' = the last four photo cards.
   Network: one presence key ms = [emote, emote seq, pet, hair, hair colour, tattoo, paint finish, horn, horn seq] (small integers, sent only when
   something is set). Hooks are wrappers only: shopStock, drawShop, pay, damage, stepFoot, drawMap, netSend (proxy, like vt) and morphFrame
   (msFrame runs after netUpdate, so the poses land on top of walkPose for you and for everyone else). */
const EMOTES = [null, { n: 'Wave', p: 200, d: 2.6 }, { n: 'Cheer', p: 300, d: 2.8 }, { n: 'Dance', p: 600, d: 5 }, { n: 'Salute', p: 250, d: 2.2 }, { n: 'Flex', p: 400, d: 2.6 }, { n: 'Facepalm', p: 350, d: 2.4 }, { n: 'Champion spin', p: 0, d: 3, prize: 250 }];
const HAIRS = [{ n: 'Short (as you are)', p: 0 }, { n: 'Mohawk', p: 150 }, { n: 'Afro', p: 180 }, { n: 'Spikes', p: 160 }, { n: 'Long', p: 200 }, { n: 'Top bun', p: 170 }, { n: 'Bald', p: 80 }];
const HCOLS = [{ n: 'Black', c: '#141210', p: 0 }, { n: 'Blonde', c: '#d9b65a', p: 60 }, { n: 'Red', c: '#a8382f', p: 60 }, { n: 'Blue', c: '#2f5fc8', p: 60 }, { n: 'Pink', c: '#ff6fd0', p: 60 }, { n: 'Green', c: '#3fae5a', p: 60 }, { n: 'Silver', c: '#c9ced6', p: 60 }, { n: 'Arcade neon', c: '#7ee04b', p: 0, prize: 120 }];
const TATS = [{ n: 'No ink', p: 0 }, { n: 'Tribal band', p: 300, c: ['#16171a'] }, { n: 'Full sleeve', p: 600, c: ['#2f5f8a', '#3a7a5a'] }, { n: 'Flames', p: 450, c: ['#e2483a', '#ff9a2a'] }, { n: 'Ocean waves', p: 450, c: ['#1f8fd1', '#9fe0ff'] }];
const HORNS = [{ n: 'Classic', p: 0 }, { n: 'Air horn', p: 400 }, { n: 'Big rig', p: 600 }, { n: 'Clown', p: 350 }, { n: 'Carnival', p: 750 }, { n: 'Dove', p: 300 }, { n: '8-bit', p: 0, prize: 200 }];
const PAINTS = [{ n: 'Gloss (factory)', p: 0 }, { n: 'Matte', p: 500 }, { n: 'Metallic', p: 900 }, { n: 'Pearl', p: 1200 }, { n: 'Chrome', p: 2500 }, { n: 'Gold', p: 5000 }, { n: 'Neon glow', p: 3000 }, { n: 'Pixel', p: 0, prize: 300 }];
const TRACKS = [{ n: 'Neon Drive', p: 250, bpm: 112, root: 110, sc: [0, 3, 5, 7, 10], w: 'sawtooth', seed: 11 }, { n: 'Coast Funk', p: 250, bpm: 104, root: 98, sc: [0, 2, 3, 7, 9], w: 'square', seed: 23 },
  { n: 'Casino Swing', p: 300, bpm: 132, root: 131, sc: [0, 4, 7, 9, 11], w: 'triangle', seed: 37 }, { n: 'Desert Dub', p: 300, bpm: 84, root: 82, sc: [0, 3, 5, 7, 10], w: 'square', seed: 41 },
  { n: 'Arcade Rush', p: 350, bpm: 148, root: 147, sc: [0, 2, 4, 7, 9], w: 'square', seed: 59 }, { n: 'Lo-fi Lot', p: 200, bpm: 76, root: 117, sc: [0, 2, 5, 7, 9], w: 'triangle', seed: 67 }];
const PETS = [null, { n: 'Dog', p: 1500, c: '#a8743a' }, { n: 'Cat', p: 1200, c: '#5a5d66' }, { n: 'Pig', p: 900, c: '#f0a8a8' }, { n: 'Penguin', p: 2000, c: '#1c1e24' }, { n: 'Robo pup', p: 0, c: '#c0c6cc', prize: 400 }];
const SECRETP = { hound: 180000, speedboat: 150000, plane: 250000, heli: 320000, jet: 400000, ufo: 600000 };
const MLS = (() => { const v = store('dd-mall2', {}), A = (a, max) => Array.isArray(a) ? a.filter(i => Number.isInteger(i) && i > 0 && i < max) : [], I = (i, max, own) => Number.isInteger(i) && i >= 0 && i < max && (i === 0 || own.includes(i)) ? i : 0;
  const o = { emo: A(v.emo, EMOTES.length), hairOwn: A(v.hairOwn, HAIRS.length), hcOwn: A(v.hcOwn, HCOLS.length), tatOwn: A(v.tatOwn, TATS.length), hornOwn: A(v.hornOwn, HORNS.length), paintOwn: A(v.paintOwn, PAINTS.length), tracks: A(v.tracks, TRACKS.length + 1), pets: A(v.pets, PETS.length),
    boots: !!v.boots, radar: !!v.radar, bootsOn: v.bootsOn !== false, radarOn: v.radarOn !== false, kits: Number.isInteger(v.kits) ? clamp(v.kits, 0, 3) : 0, tix: Number.isInteger(v.tix) && v.tix >= 0 ? v.tix : 0, arcN: Number.isInteger(v.arcN) ? v.arcN : 0,
    buff: v.buff && typeof v.buff === 'object' ? v.buff : {}, show: typeof v.show === 'string' ? v.show : 'coupe', paint: v.paint && typeof v.paint === 'object' ? v.paint : {} };
  o.hair = I(v.hair, HAIRS.length, o.hairOwn); o.hc = I(v.hc, HCOLS.length, o.hcOwn); o.tat = I(v.tat, TATS.length, o.tatOwn); o.horn = I(v.horn, HORNS.length, o.hornOwn); o.pet = I(v.pet, PETS.length, o.pets);
  if (v.arcOpen) o.arcN = Math.max(o.arcN, v.arcOpen);   // a round that was running when the page went away is over (its fee was paid, it won nothing)
  return o; })();
const MLR = { em: null, emSeq: 0, hornSeq: 0, hornT: 0, marks: [], beacons: [], radar: [], pets: new Map(), arc: null, jb: null, showM: null, showKey: '', arm: null, gpPrev: [], mlT: 0, bankT: 0, petsKey: '' };
const PAWN = (() => { const v = store('dd-pawn', {}); const rc = {}; if (v.rc && typeof v.rc === 'object') for (const k in v.rc) if (Array.isArray(v.rc[k])) rc[k] = v.rc[k].filter(n => Number.isInteger(n) && n > 0).slice(-20); return { rc, n: Number.isInteger(v.n) ? v.n : 0 }; })();
const BANKL = (() => { const v = store('dd-bank', {}); return { debt: Number.isInteger(v.debt) && v.debt > 0 ? v.debt : 0, due: num(v.due) ? v.due : 0, n: Number.isInteger(v.n) ? v.n : 0 }; })();
function msSave() { const o = Object.assign({}, MLS); o.arcOpen = MLR.arc && MLR.arc.on ? MLR.arc.id : 0; keep('dd-mall2', o); }
const msPawnSave = () => keep('dd-pawn', PAWN), msBankSave = () => keep('dd-bank', BANKL);
msSave();
const msBuff = k => (MLS.buff[k] || 0) > Date.now();
function msGiveBuff(k, secs) { MLS.buff[k] = Math.max(Date.now(), MLS.buff[k] || 0) + secs * 1000; msSave(); }
function msRc(key, price) { (PAWN.rc[key] = PAWN.rc[key] || []).push(Math.round(price)); if (PAWN.rc[key].length > 20) PAWN.rc[key].shift(); msPawnSave(); }
{ const _pay = pay; pay = function (n, what) { const ok = _pay(n, what); if (ok) { const gi = GUNS.findIndex(g => g.name === what && g.price === n); if (gi >= 0) msRc('g:' + gi, n); else { const f = FURN.find(q => q.name === what && q.price === n); if (f) msRc('f:' + f.id, n); } } return ok; }; }   // receipts for the pawn shop
function msHeal(n, what, price) {
  if (PH.v >= PH.max - 0.5 && n > 0) { toast('You are already at full health'); return false; }
  if (!pay(price, what)) return false; PH.v = Math.min(PH.max, PH.v + n); PH.hurtT = 9; toast(what + ' · +' + Math.round(n) + ' health'); return true;
}
const msLeft = k => { const s = Math.ceil(((MLS.buff[k] || 0) - Date.now()) / 1000); return s > 0 ? ' (active: ' + (s >= 60 ? Math.ceil(s / 60) + ' min' : s + ' s') + ' left)' : ''; };
function msBuffRow(name, price, k, secs, blurb) { return { name, right: $$(price), blurb: blurb + msLeft(k), buy: () => { if (pay(price, name)) { msGiveBuff(k, secs); toast(name + ': ' + blurb.split('.')[0].toLowerCase()); } } }; }
function msHealRow(name, price, n, blurb) { return { name, right: $$(price), blurb: blurb + ' You are at ' + Math.round(PH.v) + '/' + PH.max + '.', buy: () => msHeal(n, name, price) }; }
function msOwnRow(list, i, own, cur, set, what) {          // a cosmetic: buy it once, then pick it
  const q = list[i], have = i === 0 || own.includes(i), isCur = cur === i;
  if (q.prize && !have) return { name: q.n, right: 'Prize', dim: true, blurb: 'Win it with ' + q.prize + ' tickets at the Pixel Palace arcade (hall A).', buy: () => toast('A prize from the Pixel Palace arcade') };
  return { name: q.n, right: isCur ? 'Wearing' : have ? 'Owned' : $$(q.p), blurb: (what || '') + (have ? (isCur ? ' You have it on.' : ' Yours. Pick it to use it.') : ''),
    buy: () => { if (!have) { if (!pay(q.p, q.n)) return; own.push(i); } set(i); msSave(); toast(q.n + (have ? ' on' : ' · bought and on')); } };
}
function msStock(d, cat) {
  const id = d.id;
  if (id === 'rx') {
    if (cat === 'First aid') return [msHealRow('Bandage', 60, 25, '+25 health on foot.'), msHealRow('First-aid kit', 180, 100, 'Back to full health.')];
    if (cat === 'Armour') return [{ name: 'Armour plate', right: ARM.v >= 99.5 ? 'Full' : $$(250), blurb: '+35 armour (it soaks up 70% of each hit). Yours: ' + Math.round(ARM.v) + '/100.', buy: () => { if (ARM.v >= 99.5) { toast('Your armour is already full'); return; } if (pay(250, 'Armour plate')) { ARM.v = Math.min(100, ARM.v + 35); saveKit(); toast('Armour plate on'); } } }];
    return [msBuffRow('Energy drink', 90, 'run', 120, 'Run 30% faster for 2 minutes.'), msBuffRow('Painkillers', 150, 'def', 120, 'Take 25% less damage on foot for 2 minutes.'), msBuffRow('Vitamins', 120, 'regen', 120, 'Heal 2 health a second on foot for 2 minutes.')];
  }
  if (id === 'food') {
    if (cat === 'Snacks') return [msHealRow('Hot dog', 25, 15, '+15 health.'), msHealRow('Fries', 20, 10, '+10 health.'), msHealRow('Pretzel', 15, 8, '+8 health.')];
    if (cat === 'Meals') return [msHealRow('Burger', 45, 35, '+35 health.'), { name: 'Pizza slice', right: $$(40), blurb: '+25 health and a sugar rush: run 30% faster for a minute.' + msLeft('run'), buy: () => { if (pay(40, 'Pizza slice')) { PH.v = Math.min(PH.max, PH.v + 25); msGiveBuff('run', 60); toast('Pizza slice · +25 health, faster for a minute'); } } },
      msBuffRow('Ghost pepper wings', 70, 'def', 120, 'Too hot to feel a thing: 25% less damage on foot for 2 minutes.'), msHealRow('Big breakfast', 90, 100, 'Back to full health.')];
    if (cat === 'Drinks') return [msBuffRow('Coffee', 30, 'run', 90, 'Run 30% faster for 90 seconds.'), msBuffRow('Smoothie', 40, 'regen', 60, 'Heal 2 health a second on foot for a minute.'), msHealRow('Cola', 12, 5, '+5 health.')];
    const rows = MLS.tracks.map(t => ({ name: '▶ ' + TRACKS[t - 1].n, right: MLR.jb && MLR.jb.t === t && !MLR.jb.prev ? 'Playing' : 'Play', blurb: 'Plays in the mall until you leave or stop it.', buy: () => msJuke(t, false) }));
    if (MLR.jb) rows.push({ name: '■ Stop the music', right: '', blurb: 'Quiet again.', buy: () => msJukeStop() });
    return rows.length ? rows : [{ name: 'No tracks yet', right: '', dim: true, blurb: 'Buy tracks at Wax Records (hall A, east side) and play them here.' }];
  }
  if (id === 'music') return TRACKS.map((t, k) => { const own = MLS.tracks.includes(k + 1);
    return cat === 'Listen' ? { name: '▶ ' + t.n, right: '10 s', blurb: 'A short preview (' + t.bpm + ' bpm).', buy: () => msJuke(k + 1, true) }
      : { name: t.n, right: own ? 'Owned' : $$(t.p), blurb: own ? 'Yours. Play it on the Grill Court jukebox.' : 'Buy it and play it on the Grill Court jukebox (' + t.bpm + ' bpm).', buy: () => { if (own) { toast('Play it at the Grill Court jukebox'); return; } if (pay(t.p, t.n)) { MLS.tracks.push(k + 1); msSave(); toast(t.n + ' · now on the jukebox'); } } }; });
  if (id === 'show') {
    if (cat === 'Secret rides') return CARS.filter(c => SECRETP[c.id]).map(c => ({ name: c.name, right: UNL[c.id] ? 'Owned' : $$(SECRETP[c.id]), blurb: UNL[c.id] ? 'Yours. Pick it in the Garage.' : 'Skip the hunt: unlocks it in the Garage for good. (Or find it out on the island for free.)',
      buy: () => { if (UNL[c.id]) { toast('Pick it in the Garage'); return; } if (pay(SECRETP[c.id], c.name)) { unlock(c.id); MLS.show = c.id; msSave(); } } }));
    return CARS.filter(c => !c.hidden && c.id !== 'copycat').map(c => ({ name: c.name, right: MLS.show === c.id ? 'On the floor' : 'Show', blurb: 'Puts it on the turntable to look at. Free.', buy: () => { MLS.show = c.id; msSave(); } }));
  }
  if (id === 'intel') return [
    { name: 'Safe scan', right: $$(2500), blurb: 'Marks the home safe of every other player online, for 60 seconds (map and a beam in the sky).', buy: () => msScan('safe', 2500) },
    { name: 'Ore scan', right: $$(400), blurb: 'Marks ore you can mine within 900 m of the mall, for 60 seconds.', buy: () => msScan('ore', 400) },
    { name: 'ATM scan', right: $$(300), blurb: 'Marks the five nearest ATMs that still hold cash, for 60 seconds.', buy: () => msScan('atm', 300) }];
  if (id === 'emo') {
    if (cat === 'Play') return msEmoRows();
    return EMOTES.slice(1).map((q, k) => { const i = k + 1, own = MLS.emo.includes(i);
      if (q.prize && !own) return { name: q.n, right: 'Prize', dim: true, blurb: 'Win it with ' + q.prize + ' tickets at the Pixel Palace arcade.', buy: () => toast('A prize from the Pixel Palace arcade') };
      return { name: q.n, right: own ? 'Owned' : $$(q.p), blurb: own ? 'Yours: press it to play it. J (or LB+RB) plays emotes anywhere; everyone sees them.' : 'Everyone near you sees it. J (LB+RB on a pad) opens your emotes.', buy: () => { if (!own) { if (!pay(q.p, q.n)) return; MLS.emo.push(i); msSave(); toast(q.n + ' learned. J plays it'); } msEmote(i); } }; });
  }
  if (id === 'emoP') return msEmoRows();
  if (id === 'bank') {
    const rows = [];
    if (BANKL.debt > 0) { const late = Date.now() > BANKL.due, m = Math.max(0, Math.ceil((BANKL.due - Date.now()) / 60000));
      rows.push({ name: 'Pay back ' + $$(BANKL.debt), right: $$(BANKL.debt), blurb: late ? 'Overdue: the branch takes it from your cash as it comes in.' : 'Due in ' + m + ' min. After that the branch takes it from your cash as it comes in.', buy: () => { if (MONEY.v < BANKL.debt) { toast('Not enough cash to pay it all back'); return; } const d = BANKL.debt; BANKL.debt = 0; BANKL.due = 0; msBankSave(); addCash(-d); toast('Loan paid off'); } }); }
    for (const [amt, back] of [[5000, 5750], [25000, 28750]]) rows.push({ name: 'Borrow ' + $$(amt), right: BANKL.debt ? 'Pay first' : $$(amt), dim: !!BANKL.debt, blurb: 'You get ' + $$(amt) + ' now and owe ' + $$(back) + ' in 30 minutes. One loan at a time. The cash goes in your safe like any other.',
      buy: () => { if (BANKL.debt) { toast('Pay back your loan first'); return; } BANKL.debt = back; BANKL.due = Date.now() + 1800000; BANKL.n++; msBankSave(); addCash(amt); personSound(P.x, P.z, 0.3, 2600); toast('Loan of ' + $$(amt) + ' · pay back ' + $$(back)); } });
    return rows;
  }
  if (id === 'pawn') return msPawnRows(cat);
  if (id === 'barber') {
    if (cat === 'Haircuts') return HAIRS.map((q, i) => msOwnRow(HAIRS, i, MLS.hairOwn, MLS.hair, v => { MLS.hair = v; }, 'Everyone sees it. Hats hide it.'));
    if (cat === 'Hair colour') return HCOLS.map((q, i) => msOwnRow(HCOLS, i, MLS.hcOwn, MLS.hc, v => { MLS.hc = v; }, 'Dye for any cut.'));
    return TATS.map((q, i) => msOwnRow(TATS, i, MLS.tatOwn, MLS.tat, v => { MLS.tat = v; }, i ? 'On your forearms (a jacket covers it). Everyone sees it.' : 'Bare arms.'));
  }
  if (id === 'honk') {
    if (cat === 'Horns') return HORNS.map((q, i) => { const r = msOwnRow(HORNS, i, MLS.hornOwn, MLS.horn, v => { MLS.horn = v; }, 'H (D-pad up, or the Horn button) in any car. Players near you hear it.'); const b = r.buy; r.buy = () => { if (b) b(); msHornSound(MLS.horn, 0.8); }; if (r.right === 'Wearing') r.right = 'Fitted'; return r; });
    const c = tgtCar(), cur = c ? MLS.paint[c.id] || 0 : 0;
    return PAINTS.map((q, i) => { const have = i === 0 || MLS.paintOwn.includes(i);
      if (q.prize && !have) return { name: q.n, right: 'Prize', dim: true, blurb: 'Win it with ' + q.prize + ' tickets at the Pixel Palace arcade.', buy: () => toast('A prize from the Pixel Palace arcade') };
      return { name: q.n, right: c && cur === i ? 'On this car' : have ? 'Owned' : $$(q.p), blurb: (c ? 'For your ' + c.name + '. ' : 'Park a car outside first (planes, helicopters and the saucer keep their paint). ') + 'Buy a finish once, use it on any car. Everyone sees it.',
        buy: () => { if (!c) { toast('No car to paint'); return; } if (!have) { if (!pay(q.p, q.n + ' paint')) return; MLS.paintOwn.push(i); } MLS.paint[c.id] = i; msSave(); toast(q.n + ' on your ' + c.name); } }; });
  }
  if (id === 'photo') {
    if (cat === 'Album') { const L = msPhotos(); return L.length ? L.map((p, i) => ({ name: 'Photo ' + (i + 1) + ' · ' + p.w, right: 'Save', img: p.u, blurb: 'Press to save it to your device.', buy: () => msSaveImg(p.u, i) })) : [{ name: 'No photos yet', right: '', dim: true, blurb: 'Take one in Photos.' }]; }
    return [['Studio', 50], ['Neon', 80], ['Sunset', 80], ['Wanted poster', 120]].map(([n, p]) => ({ name: n, right: $$(p), blurb: 'A print of you' + (MLS.pet ? ' and your ' + PETS[MLS.pet].n.toLowerCase() : '') + '. It goes in your album (the last four are kept).', img: MLR.lastShot && MLR.lastShot.k === n ? MLR.lastShot.u : null,
      buy: () => { if (!CAR.foot) return; if (!pay(p, n + ' photo')) return; const u = msPhoto(n); if (!u) { addCash(p); toast('The camera jammed. Refunded'); return; } MLR.lastShot = { k: n, u }; toast('Snap! It is in your album'); } }));
  }
  if (id === 'gadget') {
    const tog = (k, n, price, blurb) => { const own = MLS[k], on = MLS[k + 'On'];
      return { name: n, right: own ? (on ? 'On' : 'Off') : $$(price), blurb: blurb + (own ? ' Press to switch it ' + (on ? 'off.' : 'on.') : ''), buy: () => { if (!own) { if (!pay(price, n)) return; MLS[k] = true; MLS[k + 'On'] = true; msRc('x:' + k, price); toast(n + ' · on'); } else { MLS[k + 'On'] = !on; toast(n + (on ? ' off' : ' on')); } msSave(); } }; };
    return [tog('boots', 'Spring boots', 3000, 'Jump half as high again on foot.'), tog('radar', 'Cop radar', 2500, 'Red markers over police within 250 m.'),
      { name: 'Auto-fix kit', right: MLS.kits >= 3 ? 'Full (3)' : $$(1200), blurb: 'When your car drops below a quarter health it patches itself to three quarters, once per kit. You carry ' + MLS.kits + ' (up to 3).', buy: () => { if (MLS.kits >= 3) { toast('You carry three already'); return; } if (pay(1200, 'Auto-fix kit')) { MLS.kits++; msSave(); toast('Auto-fix kit · you carry ' + MLS.kits); } } }];
  }
  if (id === 'pets') {
    const rows = PETS.slice(1).map((q, k) => { const i = k + 1, own = MLS.pets.includes(i), cur = MLS.pet === i;
      if (q.prize && !own) return { name: q.n, right: 'Prize', dim: true, blurb: 'Win it with ' + q.prize + ' tickets at the Pixel Palace arcade.', buy: () => toast('A prize from the Pixel Palace arcade') };
      return { name: q.n, right: cur ? 'With you' : own ? 'Owned' : $$(q.p), blurb: 'Follows you on foot, and other players see it.' + (own ? ' Press to take it along.' : ''), buy: () => { if (!own) { if (!pay(q.p, q.n)) return; MLS.pets.push(i); if (!q.prize) msRc('p:' + i, q.p); } MLS.pet = i; msSave(); toast(q.n + ' is with you'); } }; });
    if (MLS.pet) rows.push({ name: 'Leave your pet at home', right: '', blurb: 'It waits for you. Pick it again any time.', buy: () => { MLS.pet = 0; msSave(); toast('Your pet went home'); } });
    return rows;
  }
  if (id === 'arcade') {
    if (cat === 'Play') { const a = MLR.arc;
      if (a && a.on) return [{ name: 'STOP!', right: '★ = 40 tickets', blurb: msRing(), buy: () => msArcStop() }];
      return [{ name: 'Cyclone · ' + $$(25) + ' a go', right: MLS.tix + ' tickets', blurb: 'Stop the light on the ★: 40 tickets. One off: 8. Anywhere else: 2. Press again to stop it.' + (a && a.res ? ' Last go: ' + a.res : ''), buy: () => msArcStart() }]; }
    const pz = (list, i, own, what) => { const q = list[i], have = own.includes(i); return { name: q.n + ' (' + what + ')', right: have ? 'Won' : q.prize + ' tickets', dim: have, blurb: 'You have ' + MLS.tix + ' tickets.' + (have ? ' Already yours.' : ''), buy: () => { if (have) { toast('Already yours'); return; } if (MLS.tix < q.prize) { toast('You need ' + (q.prize - MLS.tix) + ' more tickets'); return; } MLS.tix -= q.prize; own.push(i); msSave(); toast(q.n + ' won!'); } }; };
    return [pz(PETS, 5, MLS.pets, 'pet'), pz(EMOTES, 7, MLS.emo, 'emote'), pz(PAINTS, 7, MLS.paintOwn, 'paint'), pz(HORNS, 6, MLS.hornOwn, 'horn'), pz(HCOLS, 7, MLS.hcOwn, 'hair colour')];
  }
  return null;
}
function msEmoRows() { const L = MLS.emo.slice().sort((a, b) => a - b); return L.length ? L.map(i => ({ name: '▶ ' + EMOTES[i].n, right: '', blurb: 'Everyone near you sees it. Moving stops it.', buy: () => { closeShop(); msEmote(i); } })) : [{ name: 'No emotes yet', right: '', dim: true, blurb: 'Learn some at Move Studio (hall B, east side).' }]; }
{ const _ss = shopStock; shopStock = function (d, cat) { const r = d && msStock(d, cat); return r || _ss(d, cat); }; }
{ const _ds = drawShop; drawShop = function () { _ds(); try { if (!SHOP.on) return; const row = SHOP.page === 'items' && SHOP.rows[SHOP.i]; const pic = $('msPic'), side = matchMedia('(max-height:520px)').matches; pic.hidden = !(row && row.img && side); if (row && row.img) { if (side) pic.src = row.img; else { const im = document.createElement('img'); im.src = row.img; im.alt = 'Your photo'; im.className = 'msImg'; $('smD').appendChild(im); } } } catch (e) { /* optional */ } }; }
/* ── pawn: only what has a receipt (bought after V119), each receipt pays once, 40% of what was paid; the receipt is spent before the cash moves ── */
function msPawnRows(cat) {
  const rows = [], sell = (key, name, price, take) => { const v = Math.floor(price * 0.4);
    rows.push({ name, right: $$(v), blurb: 'Paid ' + $$(price) + '. Lucky Pawn gives 40%. ' + (MLR.arm === key ? 'Press again to sell.' : 'Press twice to sell.'),
      buy: () => { if (MLR.arm !== key) { MLR.arm = key; setTimeout(() => { if (MLR.arm === key) MLR.arm = null; }, 4000); toast('Press again to sell ' + name + ' for ' + $$(v)); return; } MLR.arm = null;
        const L = PAWN.rc[key]; if (!L || !L.length) return; const i = L.indexOf(price); if (i < 0) return; L.splice(i, 1); if (!L.length) delete PAWN.rc[key]; PAWN.n++; msPawnSave();   // the receipt goes first
        if (!take()) { toast('Could not sell that'); return; } addCash(v); toast('Sold ' + name + ' for ' + $$(v)); } }); };
  if (cat === 'Guns') { for (const i of [...OWN].sort((a, b) => a - b)) { const L = PAWN.rc['g:' + i]; if (L && L.length && GUNS[i]) sell('g:' + i, GUNS[i].name, Math.max(...L), () => { if (!OWN.has(i)) return false; OWN.delete(i); if (GUN.i === i) setGun(4); saveKit(); return true; }); } }
  else if (cat === 'Furniture') { for (const f of FURN) { const L = PAWN.rc['f:' + f.id]; if (L && L.length && (HOME.inv[f.id] || 0) > 0) sell('f:' + f.id, f.name + ' (in storage)', Math.max(...L), () => { if (!(HOME.inv[f.id] > 0)) return false; HOME.inv[f.id]--; if (!HOME.inv[f.id]) delete HOME.inv[f.id]; saveHome(); return true; }); } }
  else { for (const i of MLS.pets) { const L = PAWN.rc['p:' + i]; if (L && L.length) sell('p:' + i, PETS[i].n, Math.max(...L), () => { const k = MLS.pets.indexOf(i); if (k < 0) return false; MLS.pets.splice(k, 1); if (MLS.pet === i) MLS.pet = 0; msSave(); return true; }); }
    for (const k of ['boots', 'radar']) { const L = PAWN.rc['x:' + k]; if (L && L.length && MLS[k]) sell('x:' + k, k === 'boots' ? 'Spring boots' : 'Cop radar', Math.max(...L), () => { if (!MLS[k]) return false; MLS[k] = false; msSave(); return true; }); } }
  return rows.length ? rows : [{ name: 'Nothing to pawn here', right: '', dim: true, blurb: 'Lucky Pawn only buys what you bought in the mall from now on, with the receipt: guns, furniture still in storage, pets and gadgets.' }];
}
/* ── emotes: poses laid over walkPose (yours and everyone's) ── */
function msPose(m, id, t) {
  const R = m.userData.rig; if (!R) return; const s = Math.sin(t * 9), ch = m.userData.chassis;
  if (id === 1) { R.shR.rotation.set(2.75, 0, 0.35 + s * 0.35); R.elR.rotation.x = 0.35; }
  else if (id === 2) { R.shL.rotation.set(2.9, 0, -0.3 - s * 0.15); R.shR.rotation.set(2.9, 0, 0.3 + s * 0.15); R.elL.rotation.x = R.elR.rotation.x = 0.2; ch.position.y = Math.abs(Math.sin(t * 7)) * 0.16; }
  else if (id === 3) { const a = Math.sin(t * 6); R.torso.rotation.y = a * 0.45; R.hipL.rotation.x = Math.max(0, a) * 0.7; R.hipR.rotation.x = Math.max(0, -a) * 0.7; R.knL.rotation.x = -Math.max(0, a) * 0.9; R.knR.rotation.x = -Math.max(0, -a) * 0.9; R.shL.rotation.set(1.2 + a * 0.8, 0, -0.5); R.shR.rotation.set(1.2 - a * 0.8, 0, 0.5); R.elL.rotation.x = R.elR.rotation.x = 1.2; ch.position.y = Math.abs(Math.sin(t * 12)) * 0.08; }
  else if (id === 4) { R.shR.rotation.set(2.1, -0.75, 0.2); R.elR.rotation.x = 2.2; R.torso.rotation.x = 0.04; }
  else if (id === 5) { R.shL.rotation.set(0.15, 0, -1.45); R.shR.rotation.set(0.15, 0, 1.45); R.elL.rotation.x = R.elR.rotation.x = 1.9 + s * 0.15; R.torso.rotation.x = -0.08; }
  else if (id === 6) { R.shR.rotation.set(2.25, -0.55, 0); R.elR.rotation.x = 2.3; R.head.rotation.x = 0.4; R.torso.rotation.x = 0.15; }
  else if (id === 7) { ch.rotation.y = t * 9; R.shL.rotation.set(2.9, 0, -0.3); R.shR.rotation.set(2.9, 0, 0.3); ch.position.y = 0.05; }
}
function msEmote(i) {
  if (!EMOTES[i] || !MLS.emo.includes(i)) return; if (!CAR.foot || RIDE || HP.dead > 0) { toast('Emotes are for on foot'); return; }
  MLR.em = { id: i, t: 0 }; MLR.emSeq = (MLR.emSeq + 1) % 1000;
}
const EMOP = { id: 'emoP', name: 'Emotes', kind: 'Your emotes', col: '#c43c8e', hi: 'Pick a move. Everyone near you sees it.', cats: ['Play'] };
const msBusy = () => !started || SHOP.on || CAS.on || HACK.on || SIT.on || mapOpen || WHEEL.rigOn || MC.vic || MC.mo || MC.ctl || MINE.game || ATK.game || VK.game || respawning || (typeof MM !== 'undefined' && MM.on);   /* V121: no emote or horn while locked into something else */
function msEmoMenu() { if (msBusy() || !CAR.foot || RIDE || SHOP.on || HP.dead > 0) return; openShop({ bin: true, n: -1, def: EMOP }); if (SHOP.on) { SHOP.page = 'items'; SHOP.cat = 0; SHOP.i = 0; drawShop(); } }
/* ── hair and ink: extra pieces on the head and forearms, rebuilt whenever the model is ── */
const MSGEO = new Map();
function msGeo(key, build) { let g = MSGEO.get(key); if (!g) { const gb = new GB(); build(gb); g = gb.geo(); MSGEO.set(key, g); } return g; }
function msHairGeo(h, c) { const col = C(HCOLS[c] ? HCOLS[c].c : '#141210');
  return msGeo('h' + h + ':' + c, gb => { const pr = (y0, y1, r0, r1, x, z, n) => prism(gb, x || 0, z || 0, y0, y1, r0, r1, n || 12, col, 0.26);
    if (h === 1) { gb.box(-0.03, 0.03, 0.24, 0.4, -0.1, 0.13, col); pr(0.232, 0.27, 0.115, 0.1); }
    else if (h === 2) { pr(0.15, 0.24, 0.15, 0.17, 0, 0.02); pr(0.24, 0.36, 0.17, 0.15, 0, 0.02); pr(0.36, 0.42, 0.15, 0.06, 0, 0.02); }
    else if (h === 3) { pr(0.232, 0.28, 0.122, 0.1); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283; prism(gb, Math.sin(a) * 0.06, Math.cos(a) * 0.06 + 0.01, 0.27, 0.39, 0.035, 0.004, 6, col, 0); } prism(gb, 0, 0.01, 0.28, 0.42, 0.035, 0.004, 6, col, 0); }
    else if (h === 4) { pr(0.21, 0.29, 0.125, 0.09); gb.box(-0.12, 0.12, -0.05, 0.25, 0.06, 0.135, col); for (const s of [-1, 1]) gb.box(s * 0.11, s * 0.13, 0.02, 0.24, -0.03, 0.1, col); }
    else if (h === 5) { pr(0.21, 0.29, 0.125, 0.085); pr(0.29, 0.34, 0.06, 0.07, 0, 0.05, 10); pr(0.34, 0.39, 0.07, 0.03, 0, 0.05, 10); }
    else if (h === 6) { prism(gb, 0, 0, 0.228, 0.296, 0.124, 0.09, 12, C('#7a5238'), 0.26); } }); }
function msTatGeo(t) { const q = TATS[t]; return msGeo('t' + t, gb => { const c0 = C(q.c[0]), c1 = C(q.c[1] || q.c[0]), ring = (y0, y1, r, c) => prism(gb, 0, 0, y0, y1, r, r * 0.97, 12, c, 0.26);
  if (t === 1) { ring(-0.05, -0.08, 0.06, c0); ring(-0.11, -0.13, 0.058, c0); ring(-0.16, -0.17, 0.056, c0); }
  else if (t === 2) { ring(0.0, -0.21, 0.059, c0); ring(-0.07, -0.12, 0.061, c1); }
  else { ring(-0.02, -0.06, 0.06, c0); ring(-0.08, -0.12, 0.058, c1); ring(-0.14, -0.17, 0.056, c0); } }); }
function msDress(m, hair, hc, tat, fit) {                  // put hair and ink on one walker model (it keeps a key, so it is only rebuilt on a change)
  const R = m && m.userData.rig; if (!R || m.userData.classic) return; const hat = fit && (fit.hat === 'cap' || fit.hat === 'beanie'), jk = fit && fit.jacket;
  const key = (hat ? 0 : hair) + ':' + hc + ':' + (jk ? 0 : tat); if (m.userData.msK === key) return; m.userData.msK = key;
  for (const p of m.userData.msP || []) p.parent && p.parent.remove(p); const P2 = m.userData.msP = [];
  if (hair && !hat) { const mh = new T.Mesh(msHairGeo(hair, hc), carMat); mh.castShadow = true; R.head.add(mh); P2.push(mh); }
  if (tat && !jk) for (const el of [R.elL, R.elR]) { const mt = new T.Mesh(msTatGeo(tat), carMat); el.add(mt); P2.push(mt); }
}
/* ── paint finishes: the car's own material swapped for a shared one per finish ── */
const MSPM = new Map();
function msPaintMat(f, colHex) {
  const key = f + (f === 6 ? colHex : ''); let m = MSPM.get(key); if (m) return m;
  const base = { vertexColors: true, side: T.DoubleSide };
  if (ULTRA) { const o = [null, { roughness: 0.9, metalness: 0, clearcoat: 0 }, { roughness: 0.3, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.1 }, { roughness: 0.25, metalness: 0.2, clearcoat: 1, emissive: new T.Color(0x1e1a2a) }, { roughness: 0.06, metalness: 1, clearcoat: 1, envMapIntensity: 1.4 }, { roughness: 0.2, metalness: 1, color: new T.Color(0xffd76a), clearcoat: 1 }, { roughness: 0.4, metalness: 0, emissive: new T.Color(colHex).multiplyScalar(0.55) }, { roughness: 0.5, metalness: 0, emissive: new T.Color(0x2a7a1a) }][f];
    m = new T.MeshPhysicalMaterial(Object.assign(base, { envMapIntensity: 0.75 }, o)); }
  else { const o = [null, { specular: 0x0a0a0a, shininess: 3 }, { specular: 0x9a9a9a, shininess: 80 }, { specular: 0xb0a8ff, shininess: 90, emissive: 0x1a1824 }, { specular: 0xffffff, shininess: 220, color: 0xd8e0e8 }, { specular: 0xffe08a, shininess: 140, color: 0xffd76a }, { specular: 0x555555, shininess: 40, emissive: new T.Color(colHex).multiplyScalar(0.55) }, { specular: 0x222222, shininess: 10, emissive: 0x2a7a1a }][f];
    m = new T.MeshPhongMaterial(Object.assign(base, o)); }
  MSPM.set(key, m); return m;
}
function msPaint(model, f, colHex) {
  if (!model || model.userData.msF === f + colHex) return; model.userData.msF = f + colHex; const mat = f ? msPaintMat(f, colHex) : carMat;
  model.traverse(o => { if (!o.isMesh) return; if (o.material === carMat || o.userData.msPaint) { o.material = mat; o.userData.msPaint = f > 0; } });
}
/* ── horns (yours, and other players' near you) ── */
function msTone(f, f2, t, d, type, v, filt) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.linearRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.015); g.gain.setValueAtTime(v, t + Math.max(0.02, d - 0.05)); g.gain.linearRampToValueAtTime(0, t + d);
  let n = o; if (filt) { const fl = AC.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filt; o.connect(fl); n = fl; } n.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.03); }
function msHornSound(id, vol) {
  if (!AC || !soundOn || !(vol > 0.01)) return; const t = AC.currentTime, v = 0.08 * vol;
  if (id === 0) { if (vol > 0.7) { horn(); return; } for (const f of [392, 494]) { msTone(f, 0, t, 0.2, 'square', v * 0.8); msTone(f, 0, t + 0.27, 0.39, 'square', v * 0.8); } }
  else if (id === 1) for (const f of [233, 294, 349]) msTone(f, 0, t, 0.95, 'sawtooth', v * 0.7, 1800);
  else if (id === 2) for (const f of [110, 139, 165]) msTone(f, 0, t, 1.3, 'sawtooth', v * 0.9, 900);
  else if (id === 3) { msTone(520, 900, t, 0.16, 'triangle', v * 1.5); msTone(480, 840, t + 0.22, 0.2, 'triangle', v * 1.5); }
  else if (id === 4) [523, 659, 784, 659, 880, 784].forEach((f, k) => msTone(f, 0, t + k * 0.13, 0.12, 'square', v * 0.7));
  else if (id === 5) { msTone(880, 0, t, 0.3, 'sine', v * 1.6); msTone(660, 0, t + 0.32, 0.45, 'sine', v * 1.6); }
  else if (id === 6) [988, 1319, 988, 1319].forEach((f, k) => msTone(f, 0, t + k * 0.08, 0.07, 'square', v * 0.6));
}
function msHorn() { if (msBusy() || !started || CAR.foot || CAR.sjet || HP.dead > 0 || performance.now() - MLR.hornT < 700) return; MLR.hornT = performance.now(); msHornSound(MLS.horn, 1); MLR.hornSeq = (MLR.hornSeq + 1) % 1000; }
/* ── the jukebox (synthesised; plays in the mall) ── */
function msJuke(t, preview) { if (!AC) { initAudio && initAudio(); } if (!AC) { toast('Sound is off'); return; } MLR.jb = { t, prev: preview, t0: AC.currentTime + 0.05, step: 0, end: preview ? AC.currentTime + 10 : 0 }; toast((preview ? 'Preview: ' : 'Now playing: ') + TRACKS[t - 1].n); }
function msJukeStop() { MLR.jb = null; }
function msJukeFrame() {
  const J = MLR.jb; if (!J) return; if (!AC || !soundOn || !inMall(P.x) || (J.end && AC.currentTime > J.end)) { MLR.jb = null; return; }
  const tr = TRACKS[J.t - 1], sp = 60 / tr.bpm / 4, rnd = (a, b) => rnd2(tr.seed * 131 + a, b), f = d => tr.root * Math.pow(2, (tr.sc[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5)) / 12);
  while (J.t0 + J.step * sp < AC.currentTime + 0.25) { const s = J.step % 32, at = Math.max(AC.currentTime, J.t0 + J.step * sp), bar = Math.floor(s / 8) % 4, ch = [0, 3, 4, 2][bar];
    if (s % 4 === 0) msTone(f(ch) / 2, 0, at, sp * 3, 'triangle', 0.05);
    if (s % 8 === 0) msTone(150, 45, at, 0.16, 'sine', 0.09);
    if (s % 2 === 1) msTone(4000 + rnd(s, 1) * 2000, 0, at, 0.03, 'square', 0.006);
    if (rnd(s, 2) < 0.55) msTone(f(5 + ch + Math.floor(rnd(s, 3) * 5)), 0, at, sp * (rnd(s, 4) < 0.3 ? 2 : 1) * 0.9, tr.w, 0.022, 2400);
    J.step++; }
}
/* ── intel: markers (a beam in the world and a dot on the maps) for 60 s, never saved ── */
function msScan(kind, price) {
  const L = [], now = NET.now(), door = MALLDOOR || { x: 300, z: -229 };
  if (kind === 'safe') { for (const r of (typeof vkPeers === 'function' ? vkPeers() : [])) { const s = vkSpot(r.vt.h, r.vt.i); if (s) L.push({ x: s.x, y: s.y, z: s.z, col: 0xff4d4d, label: r.name + "'s safe" }); } if (!L.length) { toast('No other player is online to scan'); return; } }
  else if (kind === 'ore') { for (const o of ORES) if (now - o.minedT > ORE_BACK && Math.hypot(o.x - door.x, o.z - door.z) < 900) L.push({ x: o.x, y: o.y, z: o.z, col: 0xffc44d, label: 'Ore' }); if (!L.length) { toast('No ore within 900 m right now'); return; } }
  else { const ok = ATMS.filter(a => !(a.until > now / 1000)).sort((a, b) => Math.hypot(a.x - door.x, a.z - door.z) - Math.hypot(b.x - door.x, b.z - door.z)).slice(0, 5); for (const a of ok) L.push({ x: a.x, y: a.y, z: a.z, col: 0x7ee04b, label: 'ATM' }); if (!L.length) { toast('No ATM has cash right now'); return; } }
  if (!pay(price, 'the scan')) return; const until = performance.now() + 60000; MLR.marks = MLR.marks.filter(m => m.kind !== kind).concat(L.map(m => Object.assign(m, { kind, until })));
  toast(L.length + ' marked for 60 s (map and beams)');
}
let MSBEAMG = null;
function msBeacons() {
  const now = performance.now(); MLR.marks = MLR.marks.filter(m => m.until > now); const B = MLR.beacons, out = inMall(P.x) ? [] : MLR.marks;
  if (!MSBEAMG && out.length) MSBEAMG = new T.CylinderGeometry(1.2, 1.2, 90, 10, 1, true).translate(0, 45, 0);
  for (let i = 0; i < Math.max(B.length, out.length); i++) { const m = out[i];
    if (!m) { if (B[i]) B[i].visible = false; continue; }
    if (!B[i]) { B[i] = new T.Mesh(MSBEAMG, new T.MeshBasicMaterial({ transparent: true, opacity: 0.35, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false })); scene.add(B[i]); }
    B[i].visible = true; B[i].material.color.setHex(m.col); B[i].position.set(m.x, m.y, m.z); B[i].material.opacity = 0.22 + 0.12 * Math.sin(now / 250); }
}
{ const _dm = drawMap; drawMap = function (g, k, labels) { const r = _dm(g, k, labels); try { if (MLR.marks.length && (MAPW || !(inMall(P.x) || inBank(P.x, P.z) || inSpace(P.x) || onMoon(P.x)) || inBunk(P.x, P.z))) for (const m of MLR.marks) { g.beginPath(); g.arc(mpx(m.x), mpy(m.z), 6 / k, 0, TAU); g.fillStyle = '#' + m.col.toString(16).padStart(6, '0'); g.fill(); g.lineWidth = 2 / k; g.strokeStyle = '#fff'; g.stroke(); } } catch (e) { /* optional */ } return r; }; }
/* ── the cop radar: a red diamond over each officer within 250 m ── */
let MSRADM = null;
function msRadar() {
  const on = MLS.radar && MLS.radarOn && started, L = on ? ACT.filter(a => (a.cop || a.police) && a.st !== 2 && Math.hypot(a.x - P.x, a.z - P.z) < 250) : [], B = MLR.radar;
  if (on && !MSRADM) MSRADM = new T.MeshBasicMaterial({ color: 0xff2a2a, depthTest: false, transparent: true, fog: false });
  for (let i = 0; i < Math.max(B.length, L.length); i++) { const a = L[i]; if (!a) { if (B[i]) B[i].visible = false; continue; }
    if (!B[i]) { B[i] = new T.Mesh(new T.OctahedronGeometry(0.35), MSRADM); B[i].renderOrder = 6; scene.add(B[i]); }
    B[i].visible = true; B[i].position.set(a.x, (a.y || P.y) + 2.7, a.z); B[i].rotation.y += 0.05; }
}
/* ── pets ── */
function msPetGeo(i) { return msGeo('pet' + i, gb => { const c = C(PETS[i].c), dk = C('#16171a'), wh = C('#f2f2ee'), pk = C('#e07a8a'), leg = (x, z, h, col) => gb.box(x - 0.04, x + 0.04, 0, h, z - 0.04, z + 0.04, col);
  if (i === 1 || i === 5) { const hc = i === 5 ? C('#8a9098') : C('#7a5228'); gb.box(-0.13, 0.13, 0.2, 0.42, -0.28, 0.28, c); gb.box(-0.11, 0.11, 0.36, 0.58, -0.5, -0.26, c); gb.box(-0.06, 0.06, 0.36, 0.46, -0.62, -0.48, hc); gb.box(-0.025, 0.025, 0.44, 0.47, -0.63, -0.6, dk);
    for (const s of [-1, 1]) { gb.box(s * 0.07 - 0.03, s * 0.07 + 0.03, 0.56, 0.66, -0.36, -0.32, hc); gb.box(s * 0.05 - 0.015, s * 0.05 + 0.015, 0.5, 0.53, -0.51, -0.5, i === 5 ? C('#6fd3ff') : dk); }
    for (const [x, z] of [[-0.08, -0.2], [0.08, -0.2], [-0.08, 0.2], [0.08, 0.2]]) leg(x, z, 0.22, c); gb.box(-0.025, 0.025, 0.38, 0.5, 0.28, 0.42, c); }
  else if (i === 2) { gb.box(-0.09, 0.09, 0.14, 0.3, -0.2, 0.2, c); gb.box(-0.09, 0.09, 0.24, 0.42, -0.36, -0.18, c); for (const s of [-1, 1]) { prism(gb, s * 0.055, -0.27, 0.42, 0.5, 0.035, 0.004, 4, c, 0.78); gb.box(s * 0.045 - 0.015, s * 0.045 + 0.015, 0.34, 0.37, -0.365, -0.355, C('#9fe04b')); }
    for (const [x, z] of [[-0.05, -0.15], [0.05, -0.15], [-0.05, 0.15], [0.05, 0.15]]) leg(x, z, 0.15, c); gb.box(-0.02, 0.02, 0.28, 0.52, 0.2, 0.24, c); }
  else if (i === 3) { gb.box(-0.17, 0.17, 0.14, 0.44, -0.3, 0.3, c); gb.box(-0.12, 0.12, 0.2, 0.4, -0.42, -0.3, c); gb.box(-0.07, 0.07, 0.24, 0.32, -0.46, -0.42, pk); for (const s of [-1, 1]) gb.box(s * 0.09 - 0.04, s * 0.09 + 0.04, 0.4, 0.46, -0.38, -0.32, pk);
    for (const [x, z] of [[-0.1, -0.2], [0.1, -0.2], [-0.1, 0.2], [0.1, 0.2]]) leg(x, z, 0.15, c); }
  else if (i === 4) { prism(gb, 0, 0, 0.05, 0.5, 0.17, 0.12, 10, c, 0.3); gb.box(-0.1, 0.1, 0.1, 0.44, -0.17, -0.1, wh); prism(gb, 0, -0.02, 0.5, 0.62, 0.12, 0.08, 10, c, 0.3); gb.box(-0.03, 0.03, 0.53, 0.57, -0.2, -0.1, C('#ffb02a'));
    for (const s of [-1, 1]) gb.box(s * 0.07 - 0.04, s * 0.07 + 0.04, 0, 0.05, -0.12, 0.04, C('#ffb02a')); } }); }
function msPetStep(o, ox, oy, oz, yaw, moving, dt, vis) {   // o = { m, x, z, y, yaw, ph }: keeps to the owner's side, trots to catch up
  if (!vis) { o.m.visible = false; o.x = null; return; } o.m.visible = true;
  const tx = ox + Math.cos(yaw) * 0.9 + Math.sin(yaw) * 1.1, tz = oz - Math.sin(yaw) * 0.9 + Math.cos(yaw) * 1.1;
  if (o.x == null || Math.hypot(o.x - tx, o.z - tz) > 25) { o.x = tx; o.z = tz; o.y = oy; o.yaw = yaw; }
  const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz), sp = d > 0.25 ? Math.min(d * 3.2, 11) : 0;
  if (sp > 0) { o.x += dx / d * sp * dt; o.z += dz / d * sp * dt; o.yaw += wrapPi(Math.atan2(-dx, -dz) - o.yaw) * (1 - Math.exp(-8 * dt)); } else o.yaw += wrapPi(yaw - o.yaw) * (1 - Math.exp(-2 * dt));
  let g = groundAt(o.x, o.z, oy + 1.2); if (!(Math.abs(g - oy) < 2.5)) g = oy; o.y += (g - o.y) * (1 - Math.exp(-12 * dt));
  o.ph = (o.ph || 0) + dt * (sp > 0.3 ? 14 : 2); o.m.position.set(o.x, o.y + (sp > 0.3 ? Math.abs(Math.sin(o.ph)) * 0.07 : 0), o.z); o.m.rotation.set(sp > 0.3 ? Math.sin(o.ph) * 0.06 : 0, o.yaw, 0); void moving;
}
function msPetFor(key, pet) { let o = MLR.pets.get(key); if (o && o.pet !== pet) { scene.remove(o.m); MLR.pets.delete(key); o = null; } if (!o && pet) { const m = new T.Mesh(msPetGeo(pet), carMat); m.castShadow = true; scene.add(m); o = { m, pet, x: null, z: 0, y: 0, yaw: 0 }; MLR.pets.set(key, o); } return o; }
/* ── the arcade (Cyclone, run in the shop card) ── */
function msRing() { const a = MLR.arc; let s = ''; for (let i = 0; i < 21; i++) s += (a && a.on && i === a.pos ? '●' : i === 10 ? '★' : '·') + (i < 20 ? ' ' : ''); return s; }
function msArcStart() { if (MLR.arc && MLR.arc.on) return; if (!pay(25, 'a go on Cyclone')) return; MLS.arcN++; MLR.arc = { on: true, id: MLS.arcN, pos: Math.floor(Math.random() * 21), f: 0, sp: 13 + Math.random() * 4 }; msSave(); }   // the round is saved before it runs
function msArcStop() { const a = MLR.arc; if (!a || !a.on) return; a.on = false; const d = Math.abs(a.pos - 10), won = d === 0 ? 40 : d === 1 ? 8 : 2; MLS.tix += won; a.res = won + ' tickets'; msSave(); toast(d === 0 ? 'JACKPOT! +40 tickets' : '+' + won + ' tickets'); personSound(P.x, P.z, 0.3, d === 0 ? 3200 : 1800); }
function msArcFrame(dt) { const a = MLR.arc; if (!a || !a.on) return; if (!SHOP.on || !SHOP.s || SHOP.s.def.id !== 'arcade') { a.on = false; a.res = 'walked away'; msSave(); return; }
  a.f += dt * a.sp; while (a.f >= 1) { a.f -= 1; a.pos = (a.pos + 1) % 21; } const d = $('smD'); if (d && SHOP.page === 'items') d.textContent = msRing(); }
/* ── the photo booth: you (and your pet) drawn into a print ── */
const MSPH = { rt: null, W: 300, H: 360 };
function msPhotos() { try { const v = JSON.parse(localStorage.getItem('dd-photos') || '[]'); return Array.isArray(v) ? v.filter(p => p && typeof p.u === 'string' && p.u.startsWith('data:image/')).slice(0, 4) : []; } catch (e) { return []; } }
function msSaveImg(u, i) { try { const a = document.createElement('a'); a.href = u; a.download = 'rampage-photo-' + (i + 1) + '.jpg'; document.body.appendChild(a); a.click(); a.remove(); toast('Saved'); } catch (e) { toast('Could not save it here'); } }
function msPhoto(kind) {
  if (!playerModel || !CAR.foot) return null;
  try { const W = MSPH.W, H = MSPH.H;
    if (!MSPH.rt) { MSPH.rt = new T.WebGLRenderTarget(W, H); MSPH.rt.texture.encoding = renderer.outputEncoding; MSPH.sc = new T.Scene(); MSPH.sc.add(new T.HemisphereLight(0xffffff, 0x5a5470, 0.95)); const d = new T.DirectionalLight(0xffffff, 0.8); d.position.set(-3, 5, -6); MSPH.sc.add(d);
      MSPH.cam = new T.PerspectiveCamera(30, W / H, 0.1, 40); MSPH.cam.position.set(0.45, 1.3, -3.3); MSPH.cam.lookAt(0.15, 1.02, 0); MSPH.buf = new Uint8Array(W * H * 4); MSPH.cv = document.createElement('canvas'); MSPH.cv.width = W; MSPH.cv.height = H; }
    const grp = new T.Group(), me = playerModel.clone(true); me.position.set(0, 0, 0); me.rotation.set(0, 0.25, 0); grp.add(me);
    if (MLS.pet) { const pm = new T.Mesh(msPetGeo(MLS.pet), carMat); pm.position.set(0.75, 0, -0.35); pm.rotation.y = -0.6; grp.add(pm); } MSPH.sc.add(grp);
    const prevT = renderer.getRenderTarget(), pc = renderer.getClearColor(new T.Color()), pa = renderer.getClearAlpha();
    renderer.setRenderTarget(MSPH.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(MSPH.sc, MSPH.cam); renderer.readRenderTargetPixels(MSPH.rt, 0, 0, W, H, MSPH.buf); renderer.setRenderTarget(prevT); renderer.setClearColor(pc, pa); MSPH.sc.remove(grp);
    const pg = MSPH.cv.getContext('2d'), img = pg.createImageData(W, H); for (let y = 0; y < H; y++) img.data.set(MSPH.buf.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); pg.putImageData(img, 0, 0);
    const cv = document.createElement('canvas'); cv.width = 340; cv.height = 440; const g = cv.getContext('2d'), F = '"Barlow Condensed", Arial Narrow, sans-serif';
    g.fillStyle = kind === 'Wanted poster' ? '#e9dcb8' : '#fbf8f0'; g.fillRect(0, 0, 340, 440);
    const bgs = { Studio: ['#cfd8e3', '#8a9aae'], Neon: ['#2a0a3a', '#ff3ea5'], Sunset: ['#ff8a3a', '#7a3bd0'], 'Wanted poster': ['#d9c79a', '#b89a62'] }[kind] || ['#cfd8e3', '#8a9aae'], gr = g.createLinearGradient(0, 20, 0, 380); gr.addColorStop(0, bgs[0]); gr.addColorStop(1, bgs[1]);
    const top = kind === 'Wanted poster' ? 64 : 20; g.fillStyle = gr; g.fillRect(20, top, 300, 360 - (top - 20)); g.drawImage(MSPH.cv, 0, 0, W, H - (top - 20), 20, top, 300, 360 - (top - 20));
    g.fillStyle = '#1a1a1a'; g.textAlign = 'center';
    if (kind === 'Wanted poster') { g.font = '700 46px ' + F; g.fillText('WANTED', 170, 54); g.font = '700 26px ' + F; g.fillText(NET.name.toUpperCase(), 170, 408); g.font = '600 15px ' + F; g.fillText('REWARD ' + $$(Math.max(1000, Math.round(MONEY.v / 10 / 1000) * 1000)) + ' · DEAD OR ALIVE', 170, 428); }
    else { g.font = '700 24px ' + F; g.fillText(NET.name, 170, 408); g.font = '600 13px ' + F; g.fillStyle = '#6a6f78'; g.fillText('SNAP SHACK · RAMPAGE MALL · ' + new Date().toLocaleDateString('en-GB'), 170, 428); }
    const u = cv.toDataURL('image/jpeg', 0.8), L = msPhotos(); L.unshift({ u, w: kind }); try { localStorage.setItem('dd-photos', JSON.stringify(L.slice(0, 4))); } catch (e) { try { localStorage.setItem('dd-photos', JSON.stringify(L.slice(0, 1))); } catch (e2) { /* full */ } }
    return u;
  } catch (e) { console.error('photo', e); return null; }
}
/* ── the network: ms (validated strictly), events by sequence number ── */
function msOut() {
  const em = MLR.em ? MLR.em.id : 0, pet = CAR.foot && !RIDE ? MLS.pet : 0, fin = !CAR.foot ? (MLS.paint[CAR.id] || 0) : 0, a = [em, MLR.emSeq, pet, MLS.hair, MLS.hc, MLS.tat, fin, MLS.horn, MLR.hornSeq];
  return a.some(v => v) ? a : null;
}
const MSMAX = [EMOTES.length, 1000, PETS.length, HAIRS.length, HCOLS.length, TATS.length, PAINTS.length, HORNS.length, 1000];
function msOk(v) { return Array.isArray(v) && v.length === 9 && v.every((x, i) => Number.isInteger(x) && x >= 0 && x < MSMAX[i]) ? v : null; }
{ const _ns = netSend; let rr = null, px = null; netSend = function () { const r = NET.room; if (!r) return _ns(); try { if (rr !== r) { rr = r; px = Object.create(r, { presence: { value: o => { const v = msOut(); if (v) o.ms = v; return r.presence(o); } } }); } NET.room = px; } catch (e) { return _ns(); } try { return _ns(); } finally { if (NET.room === px) NET.room = r; } }; }   /* V119: presence carries ms (the proxy is built once per room, like vt) */
function msRemote(dt) {
  const seen = new Set();
  for (const r of NET.rem.values()) {
    if (!r.init || !r.pres || !r.mesh) continue; const v = msOk(r.pres.ms) || [0, 0, 0, 0, 0, 0, 0, 0, 0]; seen.add(r.id);
    if (r.msHS === undefined) r.msHS = v[8]; else if (v[8] !== r.msHS) { r.msHS = v[8]; if (r.car && !r.car.foot) { const d = Math.hypot(r.pos.x - P.x, r.pos.z - P.z); if (d < 250) msHornSound(v[7], 1 / (1 + d / 25)); } }
    const foot = r.car && r.car.foot && r.mesh.visible;
    if (foot) { msDress(r.mesh, v[3], v[4], v[5], r.fit);
      if (v[0] && v[1] !== r.msES) { r.msES = v[1]; r.msEm = { id: v[0], t: 0 }; } if (!v[0]) r.msEm = null;
      if (r.msEm) { r.msEm.t += dt; msPose(r.mesh, r.msEm.id, r.msEm.t); } else if (r.mesh.userData.chassis.rotation.y) r.mesh.userData.chassis.rotation.y = 0; }
    else if (r.car && !r.car.foot) msPaint(r.mesh, v[6], (r.cv && r.cv.wrap) || r.car.color);
    const o = msPetFor(r.id, v[2]); if (o) { tmpV.set(0, 0, -1).applyQuaternion(r.quat); msPetStep(o, r.pos.x, r.pos.y, r.pos.z, Math.atan2(-tmpV.x, -tmpV.z), true, dt, foot && v[2] > 0); }
  }
  for (const [k, o] of MLR.pets) if (k !== 'me' && !seen.has(k)) { scene.remove(o.m); MLR.pets.delete(k); }
}
/* ── effects: speed, jumps, damage, regeneration, the auto-fix kit, the loan ── */
{ const _sf = stepFoot; stepFoot = function (dt) { const g0 = P.grounded; _sf(dt); if (RIDE || !CAR.foot) return;
  if (msBuff('run') && P.grounded && !CHUTE && POSE.v === 0) { P.x += P.vx * dt * 0.3; P.z += P.vz * dt * 0.3; staticHits(); }
  if (MLS.boots && MLS.bootsOn && g0 && !P.grounded && P.vy > 7 && P.x < 12000) P.vy *= 1.5; }; }
{ const _dmg = damage; damage = function (d) { if (CAR.foot && msBuff('def') && d > 0) d *= 0.75; return _dmg(d); }; }
function msFrame(dt) {
  try {
    if (MLR.em) { MLR.em.t += dt; const q = EMOTES[MLR.em.id]; if (!CAR.foot || RIDE || HP.dead > 0 || MLR.em.t > q.d || (MLR.em.t > 0.3 && Math.hypot(P.vx, P.vz) > 1.2)) { MLR.em = null; if (playerModel && playerModel.userData.chassis) playerModel.userData.chassis.rotation.y = 0; } else if (playerModel) msPose(playerModel, MLR.em.id, MLR.em.t); }
    if (CAR.foot && playerModel) msDress(playerModel, MLS.hair, MLS.hc, MLS.tat, FIT);
    else if (playerModel && !CAR.foot) msPaint(playerModel, MLS.paint[CAR.id] || 0, carLook(CAR.id).wrap || CAR.color);
    if (PARK && PARK.model) msPaint(PARK.model, MLS.paint[PARK.car.id] || 0, carLook(PARK.car.id).wrap || PARK.car.color);
    const me = msPetFor('me', MLS.pet); if (me) msPetStep(me, P.x, playerMesh.position.y, P.z, CAR.foot ? (FV.yaw == null ? P.heading : FV.yaw) : P.heading, true, dt, CAR.foot && !RIDE && started && MLS.pet > 0);
    if (NET.room) msRemote(dt); else for (const [k, o] of MLR.pets) if (k !== 'me') { scene.remove(o.m); MLR.pets.delete(k); }
    if (CAR.foot && HP.dead <= 0 && msBuff('regen') && PH.v < PH.max) PH.v = Math.min(PH.max, PH.v + 2 * dt);
    if (!CAR.foot && MLS.kits > 0 && HP.dead <= 0 && HP.v > 0 && HP.v < HP.max * 0.25) { HP.v = Math.round(HP.max * 0.75); MLS.kits--; msSave(); toast('Auto-fix kit: patched up (' + MLS.kits + ' left)'); }
    if (BANKL.debt > 0 && Date.now() > BANKL.due && (MLR.bankT -= dt) <= 0) { MLR.bankT = 5; const take = Math.min(MONEY.v, BANKL.debt); if (take > 0) { BANKL.debt -= take; if (!BANKL.debt) BANKL.due = 0; msBankSave(); addCash(-take); toast(BANKL.debt ? 'The bank took ' + $$(take) + ' towards your loan' : 'Your loan is paid off'); } }
    msJukeFrame(); msArcFrame(dt); msBeacons(); msRadar(); msShowFrame(dt); msPadFrame(); msTouchFrame();
  } catch (e) { MLR.errs = (MLR.errs || 0) + 1; if (MLR.errs < 4) console.error('mall stores', e); }
}
{ const _mf = morphFrame; morphFrame = function (dt) { _mf(dt); msFrame(dt); }; }   /* V119: after netUpdate, so poses sit on top of walkPose */
function msShowFrame(dt) {                                 // the showroom's floor car
  if (!shopBuilt || !inMall(P.x)) return; const sh = SHOPS.find(s => s.def.id === 'show'); if (!sh) return;
  if (MLR.showKey !== MLS.show) { MLR.showKey = MLS.show; if (MLR.showM) { scene.remove(MLR.showM); MLR.showM = null; } const c = CARS.find(q => q.id === MLS.show && !q.hidden) || CARS[1];
    try { const m = makeCar(c.type, c.color, false); m.children.filter(q => q.material === beamPoolMat).forEach(q => m.remove(q)); const bb = new T.Box3().setFromObject(m), sz = bb.getSize(new T.Vector3()), k = Math.min(1, 5.6 / Math.max(sz.x, sz.z, 0.1)); m.scale.setScalar(k); m.position.set(sh.x - sh.sd * 7.4, sh.y + 0.28, sh.z); scene.add(m); MLR.showM = m; } catch (e) { console.error('showroom', e); } }
  if (MLR.showM) MLR.showM.rotation.y += dt * 0.35;
}
function msPadFrame() {                                    // controller: LB+RB on foot opens your emotes, D-pad up in a car sounds the horn
  const gp = gpPick(); if (!gp) { MLR.gpPrev = []; return; } const B = i => !!(gp.buttons[i] && gp.buttons[i].pressed), was = MLR.gpPrev;
  if (started && !SHOP.on && !CAS.on && !HACK.on && !mapOpen) { if (CAR.foot && B(4) && B(5) && !(was[4] && was[5])) msEmoMenu(); if (!CAR.foot && !CAR.plane && !CAR.sjet && B(12) && !was[12]) msHorn(); }
  MLR.gpPrev = gp.buttons.map((q, i) => B(i));
}
addEventListener('keydown', e => { if (e.repeat || !started || (e.target && e.target.tagName === 'INPUT') || SHOP.on || CAS.on || HACK.on || mapOpen || (typeof MM !== 'undefined' && MM.on)) return;
  if (e.code === 'KeyJ' && CAR.foot) msEmoMenu(); else if (e.code === 'KeyH' && !CAR.foot && !CAR.sjet) msHorn(); });
{ const css = document.createElement('style'); css.id = 'msCss';
  css.textContent = '.msImg{display:block;margin:8px auto 0;max-width:100%;max-height:min(22vh,240px);border-radius:4px}#msPic{position:fixed;z-index:41;pointer-events:none;left:calc(max(16px,env(safe-area-inset-left,0px)) + min(400px,100vw - 32px) + 12px);top:calc(70px + env(safe-area-inset-top,0px));max-height:calc(100vh - 90px);max-width:calc(100vw - 460px);border-radius:4px;box-shadow:0 6px 18px rgba(0,0,0,.45)}#msPic[hidden]{display:none}'
    + '.msT{position:fixed;right:max(16px,env(safe-area-inset-right,0px));top:calc(50% - 22px);z-index:5;min-width:56px;height:44px;padding:0 12px;border-radius:22px;border:1px solid rgba(255,255,255,.35);background:rgba(14,22,30,.72);color:#fff;font:700 15px var(--display,sans-serif);letter-spacing:.06em;text-transform:uppercase;touch-action:manipulation}'
    + '.msT[hidden]{display:none}.msT:active{background:#c43c8e}@media (orientation:landscape) and (max-height:520px){.msT{right:auto;left:max(16px,env(safe-area-inset-left,0px));top:calc(50% - 40px)}}.is-touch #smL li{min-height:44px;box-sizing:border-box}';
  document.head.appendChild(css); { const pic = document.createElement('img'); pic.id = 'msPic'; pic.alt = 'Your photo'; pic.hidden = true; document.body.appendChild(pic); }
  for (const [id, txt, f] of [['msEmo', 'Emote', () => msEmoMenu()], ['msHorn', 'Horn', () => msHorn()]]) { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.className = 'msT'; b.hidden = true; b.textContent = txt; b.setAttribute('data-touch-ctl', ''); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); }); b.addEventListener('click', e => e.stopPropagation()); document.body.appendChild(b); }
}
function msTouchFrame() { if (!SHOP.on && !$('msPic').hidden) $('msPic').hidden = true; const busy = !started || !touchMode || SHOP.on || CAS.on || HACK.on || mapOpen || HP.dead > 0;
  const e = $('msEmo'), h = $('msHorn'); e.hidden = busy || !CAR.foot || !!RIDE || !MLS.emo.length; h.hidden = busy || CAR.foot || CAR.plane || CAR.sjet || CAR.heli || CAR.ufo; }
Promise.resolve().then(() => Object.assign(window.__drive, { MLS, MLR, PAWN, BANKL, EMOTES, HAIRS, HCOLS, TATS, HORNS, PAINTS, TRACKS, PETS, SECRETP, msStock, shopStock, drawShop, msEmote, msEmoMenu, msHorn, msBusy, msOut, msOk, msScan, msPhoto, msPhotos, msArcStart, msArcStop, msJuke, msPaint, msDress, damage, stepFoot, pay, SHOPS, shopFrame }));   /* V119: the mall stores (after the main export object exists) */
