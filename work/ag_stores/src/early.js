/* ───────────── V119 mall stores: fourteen new counters in the empty units (the stock, effects and network live in the V119 block after the jet) ─────────────
   Units left to let: 1 and 13. msDecor dresses each new unit at build time, merged into its hall's mesh (no extra draw calls); the tall pieces sit
   at the sides, clear of the nav node just inside the shopfront and of the path to the counter. */
Object.assign(SHOPDEF, {
  11: { id: 'rx', name: 'Rampage Rx', kind: 'Pharmacy', col: '#2f9a6a', seed: 9901, hi: 'Patch up, power up. The pharmacist is in.', cats: ['First aid', 'Armour', 'Boosters'] },
  5: { id: 'show', name: 'Velocity Motors', kind: 'Showroom', col: '#1f2a44', seed: 9911, hi: 'Every ride on the island, to order. Have a look at the floor car.', cats: ['Secret rides', 'Preview'] },
  17: { id: 'intel', name: 'Atlas Intel', kind: 'Maps & intel', col: '#4a6a3a', seed: 9921, hi: 'Knowing where to look is half the job.', cats: ['Scans'] },
  23: { id: 'emo', name: 'Move Studio', kind: 'Emotes', col: '#c43c8e', seed: 9931, hi: 'Say it without words. J plays your moves anywhere.', cats: ['Emotes', 'Play'] },
  18: { id: 'bank', name: 'Savings Branch', kind: 'Bank', col: '#2b3038', seed: 9941, hi: 'Short of cash? We lend, you pay us back.', cats: ['Loans'] },
  8: { id: 'food', name: 'Grill Court', kind: 'Food court', col: '#e2721f', seed: 9951, hi: 'Hot food, cold drinks, and the jukebox is yours.', cats: ['Snacks', 'Meals', 'Drinks', 'Jukebox'] },
  2: { id: 'pawn', name: 'Lucky Pawn', kind: 'Pawn shop', col: '#8a6d2f', seed: 9961, hi: 'Bring the receipt, take the cash. Forty cents on the dollar.', cats: ['Guns', 'Furniture', 'Mall goods'] },
  14: { id: 'barber', name: 'Fade & Ink', kind: 'Barber & tattoo', col: '#3a3d44', seed: 9971, hi: 'Sit down. Cut, colour or ink?', cats: ['Haircuts', 'Hair colour', 'Tattoos'] },
  20: { id: 'honk', name: 'Honk & Gloss', kind: 'Horns & paint', col: '#d0342c', seed: 9981, hi: 'Be heard and be seen. H sounds your horn.', cats: ['Horns', 'Paint finish'] },
  7: { id: 'music', name: 'Wax Records', kind: 'Music', col: '#5b4a8a', seed: 9991, hi: 'Every track plays on the Grill Court jukebox.', cats: ['Tracks', 'Listen'] },
  13: { id: 'photo', name: 'Snap Shack', kind: 'Photo booth', col: '#1f8fd1', seed: 10001, hi: 'Smile! Prints in seconds.', cats: ['Photos', 'Album'] },
  1: { id: 'gadget', name: 'Gizmo Depot', kind: 'Gadgets', col: '#2a9d55', seed: 10011, hi: 'Toys for people who run, jump and drive into trouble.', cats: ['Gadgets'] },
  19: { id: 'pets', name: 'Paws & Claws', kind: 'Pet shop', col: '#c9a23a', seed: 10021, hi: 'Every one of them needs a walk.', cats: ['Pets'] },
  6: { id: 'arcade', name: 'Pixel Palace', kind: 'Arcade', col: '#7a1fc9', seed: 10031, hi: 'Stop the light on the star. Tickets buy prizes.', cats: ['Play', 'Prize counter'] }
});
{ const _sp = shopProps; shopProps = function (b, gl, n, def) { _sp(b, gl, n, def); try { msDecor(b, gl, n, def); } catch (e) { console.error('mall decor', e); } }; }
function msDecor(b, gl, n, def) {                          // V119: each new store's look (low pieces in the middle, tall ones against the side walls)
  const U = MALLP.units[n], y = MALLI.y, sd = U.sd, xa = U.hx + sd * 8, zm = U.zm, id = def.id, tc = C(def.col);
  const D = d => xa + sd * d, X0 = (d0, d1) => Math.min(D(d0), D(d1)), X1 = (d0, d1) => Math.max(D(d0), D(d1));
  const bx = (d0, d1, y0, y1, za, zb, c) => b.box(X0(d0, d1), X1(d0, d1), y + y0, y + y1, za, zb, c), gx = (d0, d1, y0, y1, za, zb, c) => gl.box(X0(d0, d1), X1(d0, d1), y + y0, y + y1, za, zb, c);
  const solid = (d0, d1, za, zb, top) => BOXES.push([X0(d0, d1), X1(d0, d1), za, zb, y + top]);
  const disc = (d, yc, z, r, c) => b.cylX(D(d), y + yc, z, r, 0.03, 14, c);
  const wh = C('#f2f2ee'), dk = C('#22262b'), st = C('#8a9098'), wood = C('#8a5f35'), glass = C('#bfe3f0'), gold = C('#e2b33c'), red = C('#d0342c');
  const sideShelf = (zc, h, col) => { bx(2.5, 9, 0, h, zc - 0.35, zc + 0.35, col); solid(2.5, 9, zc - 0.35, zc + 0.35, h); };   // a tall unit against a side wall
  if (id === 'rx') {
    for (const zc of [zm - 10.4, zm + 10.4]) { sideShelf(zc, 2.2, wh); for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) bx(2.8 + i * 0.68, 3.3 + i * 0.68, 0.35 + r * 0.5, 0.65 + r * 0.5, zc - 0.33, zc + 0.33, C(['#2f9a6a', '#e9e6dc', '#e2483a', '#3d6fb8'][(i + r) & 3])); }
    for (const zc of [zm - 6.5, zm + 6.5]) { bx(3, 7.5, 0, 1.1, zc - 0.5, zc + 0.5, wh); bx(3, 7.5, 1.1, 1.15, zc - 0.55, zc + 0.55, C('#2f9a6a')); solid(3, 7.5, zc - 0.5, zc + 0.5, 1.15); }   // low gondolas
    gx(17.45, 17.5, 2.2, 3.4, zm - 0.2, zm + 0.2, C('#5ee08a')); gx(17.45, 17.5, 2.6, 3.0, zm - 0.6, zm + 0.6, C('#5ee08a'));                                   // the green cross
  } else if (id === 'show') {
    bx(3, 7, 0, 0.25, zm - 2.4, zm + 2.4, C('#e2e6ea')); bx(3.1, 6.9, 0.25, 0.28, zm - 2.3, zm + 2.3, C('#1f2a44')); solid(3, 7, zm - 2.3, zm + 2.3, 1.6);   // the turntable (the floor car stands on it)
    for (const zc of [zm - 9, zm + 9]) { bx(2.6, 7.4, 0, 0.12, zc - 1.2, zc + 1.2, dk); gx(2.7, 7.3, 0.12, 0.14, zc - 1.1, zc + 1.1, C('#6fc3e6')); }           // lit bays
    for (const zc of [zm - 10.7, zm + 10.7]) for (let i = 0; i < 3; i++) gx(3 + i * 4.5, 6 + i * 4.5, 2.2, 3.8, zc - 0.05, zc + 0.05, C(['#e2483a', '#ffc44d', '#3d6fb8'][i]));   // posters
  } else if (id === 'intel') {
    bx(3.5, 7.5, 0, 0.9, zm + 4.5, zm + 8.5, wood); gx(3.6, 7.4, 0.9, 0.93, zm + 4.6, zm + 8.4, C('#3f7a4a')); solid(3.5, 7.5, zm + 4.5, zm + 8.5, 0.93);   // the map table
    for (let i = 0; i < 6; i++) gx(3.8 + (i * 1.7) % 3.4, 4.1 + (i * 1.7) % 3.4, 0.93, 0.98, zm + 5 + i * 0.55, zm + 5.3 + i * 0.55, C(i & 1 ? '#ffd76a' : '#e2483a'));   // pins
    for (const zc of [zm - 10.7, zm + 10.7]) { bx(2.6, 9.4, 1.2, 3.8, zc - 0.05, zc + 0.05, C('#d9cfae')); for (let i = 0; i < 5; i++) bx(3 + i * 1.3, 3.9 + i * 1.3, 1.6 + (i & 1) * 0.9, 2.4 + (i & 1) * 0.9, zc - 0.08, zc + 0.08, C(['#4f9a6a', '#5aa7c4', '#c9a23a'][i % 3])); }   // wall maps
  } else if (id === 'emo') {
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) gx(2.6 + i * 1.6, 4.1 + i * 1.6, 0.06, 0.07, zm - 9.6 + k * 1.6, zm - 8.1 + k * 1.6, C(['#ff3ea5', '#6fd3ff', '#ffd76a', '#7ee04b'][(i + k) & 3]));   // the light-up floor
    bx(2.5, 9.5, 0, 3.6, zm + 10.6, zm + 10.75, st); gx(2.7, 9.3, 0.2, 3.4, zm + 10.55, zm + 10.58, glass); solid(2.5, 9.5, zm + 10.55, zm + 10.75, 3.6);   // the mirror wall
  } else if (id === 'bank') {
    b.cylX(Math.min(D(17.3), D(17.5)) + 0.1, y + 2.1, zm, 1.5, 0.12, 24, C('#9aa1a8')); b.cylX(Math.min(D(17.2), D(17.3)) + (sd < 0 ? 0.0 : 0.1), y + 2.1, zm, 0.45, 0.08, 12, gold);   // the vault door
    for (const zc of [zm - 3, zm + 3]) for (const d of [3, 7]) { bx(d - 0.06, d + 0.06, 0, 0.95, zc - 0.06, zc + 0.06, gold); }
    for (const zc of [zm - 3, zm + 3]) bx(3, 7, 0.82, 0.88, zc - 0.03, zc + 0.03, C('#7a1020'));                                                                 // rope lines
    for (const zc of [zm - 9.5, zm + 9.5]) { bx(4, 7, 0, 1.0, zc - 0.5, zc + 0.5, wood); bx(4, 7, 1.0, 1.05, zc - 0.55, zc + 0.55, C('#2b3038')); solid(4, 7, zc - 0.5, zc + 0.5, 1.05); }   // writing desks
  } else if (id === 'food') {
    bx(13, 17.5, 2.6, 3.4, zm - 6, zm + 6, st); bx(15.5, 17.5, 0.9, 1.0, zm - 6, zm + 6, dk); gx(15.6, 17.4, 1.0, 1.02, zm - 5.5, zm + 5.5, C('#ff7a2a'));   // the grill and its hood
    for (let i = 0; i < 3; i++) gx(17.45, 17.5, 1.8, 2.5, zm - 5.4 + i * 3.8, zm - 2.4 + i * 3.8, C(['#ffd76a', '#fff6e0', '#ffd76a'][i]));                  // menu boards
    for (const [d, zc] of [[3.5, zm - 7.5], [7, zm - 7.5], [3.5, zm + 7.5]]) { bx(d - 0.7, d + 0.7, 0.72, 0.78, zc - 0.7, zc + 0.7, C('#e8dcc4')); bx(d - 0.08, d + 0.08, 0, 0.72, zc - 0.08, zc + 0.08, st); SOLIDS.push([D(d), zc, 0.9, y + 0.8]);
      for (const [a, c] of [[-1.1, 0], [1.1, 0], [0, -1.1], [0, 1.1]]) bx(d + a - 0.22, d + a + 0.22, 0, 0.45, zc + c - 0.22, zc + c + 0.22, C('#e2721f')); }   // tables and stools
    bx(6.3, 7.7, 0, 1.6, zm + 9.2, zm + 10.6, C('#7a1020')); gx(6.4, 7.6, 1.0, 1.5, zm + 9.15, zm + 9.2, C('#ffd76a')); gx(6.5, 7.5, 0.3, 0.8, zm + 9.15, zm + 9.2, C('#ff3ea5')); bx(6.3, 7.7, 1.6, 1.8, zm + 9.4, zm + 10.6, gold); solid(6.3, 7.7, zm + 9.2, zm + 10.6, 1.8);   // the jukebox
  } else if (id === 'pawn') {
    for (const zc of [zm - 6.5, zm + 6.5]) { bx(3, 7.5, 0, 0.9, zc - 0.5, zc + 0.5, dk); bx(3, 7.5, 0.9, 1.25, zc - 0.5, zc + 0.5, glass); for (let i = 0; i < 5; i++) bx(3.4 + i * 0.85, 3.8 + i * 0.85, 0.92, 1.0, zc - 0.2, zc + 0.2, C(['#e2b33c', '#c9ced6', '#16171a'][i % 3])); solid(3, 7.5, zc - 0.5, zc + 0.5, 1.25); }
    for (let i = 0; i < 4; i++) { const zc = zm - 5 + i * 3.3; bx(17.42, 17.5, 1.4, 2.6, zc - 0.25, zc + 0.25, C('#8a5f35')); bx(17.42, 17.5, 2.6, 3.3, zc - 0.06, zc + 0.06, dk); }   // guitars on the wall
    for (const k of [-1, 0, 1]) b.cylX(D(0.6), y + 4.3 - Math.abs(k) * 0.35, zm + 6.5 + k * 0.45, 0.2, 0.2, 10, gold);                                     // the three balls
  } else if (id === 'barber') {
    for (const zc of [zm - 7, zm + 7]) { bx(4.5, 5.5, 0, 0.5, zc - 0.4, zc + 0.4, st); bx(4.3, 5.7, 0.5, 0.75, zc - 0.5, zc + 0.5, C('#7a1020')); bx(5.4, 5.7, 0.75, 1.5, zc - 0.5, zc + 0.5, C('#7a1020')); solid(4.3, 5.7, zc - 0.5, zc + 0.5, 1.0);   // chairs
      bx(2.6, 9, 1.0, 2.8, zc + (zc < zm ? -3.6 : 3.6) - 0.04, zc + (zc < zm ? -3.6 : 3.6) + 0.04, glass); }                                               // mirrors on the side walls
    for (let k = 0; k < 6; k++) bx(0.4, 0.6, 1.0 + k * 0.4, 1.2 + k * 0.4, zm - 6.9, zm - 6.7, C(['#d0342c', '#f2f2ee', '#2f5fc8'][k % 3]));                   // the pole
    for (let i = 0; i < 6; i++) bx(17.42, 17.5, 1.2 + (i & 1) * 1.0, 2.0 + (i & 1) * 1.0, zm - 6 + i * 2.2, zm - 4.6 + i * 2.2, C(['#16171a', '#3a3d44', '#7a1020'][i % 3]));   // flash sheets
  } else if (id === 'honk') {
    bx(3, 8, 0, 0.12, zm - 3, zm + 3, C('#3a3d44')); for (const zc of [zm - 3, zm + 3]) bx(3, 8, 0, 3.2, zc - 0.08, zc + 0.08, st); bx(3, 8, 3.1, 3.2, zm - 3, zm + 3, st); gx(3.1, 7.9, 3.0, 3.1, zm - 2.8, zm + 2.8, wh);   // the spray booth frame
    for (let i = 0; i < 8; i++) b.cylX(Math.min(D(1.6), D(1.9)), y + 0.2, zm + 7.5 + (i % 4) * 0.5, 0.18, 0.15, 10, C(['#d0342c', '#2f5fc8', '#e2b33c', '#16171a', '#c0c6cc', '#ff6fd0', '#7ee04b', '#f2f2ee'][i]));   // paint tins
    for (let i = 0; i < 5; i++) { const zc = zm - 6 + i * 3; b.cylX(D(17.4), y + 2.4, zc, 0.25 + i * 0.03, 0.05, 12, C('#c0c6cc')); bx(17.2, 17.45, 2.3, 2.5, zc - 0.6, zc, gold); }   // horns on the wall
  } else if (id === 'music') {
    for (const zc of [zm - 6.5, zm + 6.5]) { bx(3, 7.5, 0, 0.85, zc - 0.55, zc + 0.55, wood); for (let i = 0; i < 12; i++) bx(3.15 + i * 0.35, 3.25 + i * 0.35, 0.85, 1.15, zc - 0.45, zc + 0.45, C(['#16171a', '#5b4a8a', '#e2483a', '#ffc44d'][i & 3])); solid(3, 7.5, zc - 0.55, zc + 0.55, 1.15); }   // record bins
    for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { disc(17.42, 1.6 + r * 1.2, zm - 6 + i * 3, 0.42, C('#111214')); disc(17.38, 1.6 + r * 1.2, zm - 6 + i * 3, 0.14, C(['#e2483a', '#ffc44d', '#6fd3ff', '#7ee04b', '#ff6fd0'][(i + r) % 5])); }   // records on the wall
    for (const zc of [zm - 10, zm + 10]) { bx(15.5, 16.8, 0, 2.2, zc - 0.6, zc + 0.6, dk); disc(15.45, 1.5, zc, 0.38, st); disc(15.45, 0.6, zc, 0.3, st); solid(15.5, 16.8, zc - 0.6, zc + 0.6, 2.2); }   // speakers
  } else if (id === 'photo') {
    bx(3, 6, 0, 2.4, zm + 6.5, zm + 6.6, C('#1f8fd1')); bx(3, 6, 0, 2.4, zm + 9.4, zm + 9.5, C('#1f8fd1')); bx(5.9, 6, 0, 2.4, zm + 6.5, zm + 9.5, C('#1f8fd1')); bx(3, 6, 2.4, 2.5, zm + 6.5, zm + 9.5, wh); solid(3, 6, zm + 6.5, zm + 9.5, 2.5);   // the booth
    bx(2.95, 3.0, 0.4, 2.35, zm + 6.6, zm + 9.4, C('#d0342c')); gx(3, 6, 2.5, 2.9, zm + 7.5, zm + 8.5, C('#ffd76a'));                                          // its curtain and its sign
    for (let i = 0; i < 8; i++) { const zc = zm - 9 + i * 1.1; bx(2.8 + (i & 1) * 0.3, 3.6 + (i & 1) * 0.3, 1.5 + (i % 3) * 0.6, 2.4 + (i % 3) * 0.6, zm - 10.72, zm - 10.66, wh); bx(2.9 + (i & 1) * 0.3, 3.5 + (i & 1) * 0.3, 1.65 + (i % 3) * 0.6, 2.3 + (i % 3) * 0.6, zm - 10.66, zm - 10.64, C(['#5aa7c4', '#ff8a3a', '#7a3bd0'][i % 3])); void zc; }   // prints on the wall
  } else if (id === 'gadget') {
    for (const [d, zc] of [[4, zm - 6.5], [7, zm - 6.5], [4, zm + 6.5], [7, zm + 6.5]]) { bx(d - 0.5, d + 0.5, 0, 1.0, zc - 0.5, zc + 0.5, wh); gx(d - 0.52, d + 0.52, 1.0, 1.03, zc - 0.52, zc + 0.52, C('#7ee04b')); bx(d - 0.2, d + 0.2, 1.03, 1.35, zc - 0.2, zc + 0.2, C(['#2b3038', '#c0c6cc'][(d + zc) & 1])); solid(d - 0.5, d + 0.5, zc - 0.5, zc + 0.5, 1.35); }   // plinths
    for (let r = 0; r < 3; r++) gx(17.45, 17.5, 1.1 + r * 0.9, 1.14 + r * 0.9, zm - 7, zm + 7, C('#7ee04b'));
  } else if (id === 'pets') {
    bx(2.6, 9.4, 0, 1.0, zm + 10.0, zm + 10.7, dk); gx(2.7, 9.3, 1.0, 2.3, zm + 10.05, zm + 10.6, C('#4fb6e8')); bx(2.6, 9.4, 2.3, 2.45, zm + 10.0, zm + 10.7, dk); solid(2.6, 9.4, zm + 10.0, zm + 10.7, 2.45);   // the fish tank
    for (const [d, c] of [[3.5, '#c84a3a'], [6.0, '#3d6fb8']]) { bx(d - 0.9, d + 0.9, 0, 1.1, zm - 10.4, zm - 8.6, C(c)); bx(d - 0.5, d + 0.5, 0.05, 0.75, zm - 8.62, zm - 8.58, dk); solid(d - 0.9, d + 0.9, zm - 10.4, zm - 8.6, 1.1); }   // kennels
    for (const zc of [zm - 5.5, zm + 6]) b.cylX(Math.min(D(3.2), D(4.6)) + 0.7, y + 0.1, zc, 0.55, 0.7, 14, C('#c9a23a'));                                       // pet beds
  } else if (id === 'arcade') {
    for (const zc of [zm - 10.2, zm + 10.2]) for (let i = 0; i < 5; i++) { const d = 2.8 + i * 1.3; bx(d, d + 0.9, 0, 1.9, zc - 0.4, zc + 0.4, C(['#7a1fc9', '#1f8fd1', '#d0342c', '#2a9d55', '#e2721f'][i])); gx(d + 0.1, d + 0.8, 1.15, 1.65, zc - (zc < zm ? -0.41 : 0.41) - 0.005, zc - (zc < zm ? -0.41 : 0.41) + 0.005, C(['#7ee04b', '#ff3ea5', '#6fd3ff', '#ffd76a', '#fff6e0'][i])); solid(d, d + 0.9, zc - 0.4, zc + 0.4, 1.9); }   // cabinet rows
    for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; gx(17.45, 17.5, 2.4 + Math.cos(a) * 1.1 - 0.08, 2.4 + Math.cos(a) * 1.1 + 0.08, zm + Math.sin(a) * 1.1 - 0.08, zm + Math.sin(a) * 1.1 + 0.08, C(i === 0 ? '#ffd76a' : i & 1 ? '#ff3ea5' : '#6fd3ff')); }   // the Cyclone ring
    for (let k = 0; k < 3; k++) gx(1, 9.5, 0.06, 0.07, zm - 5.2 + k * 5.2 - 0.06, zm - 5.2 + k * 5.2 + 0.06, C('#ff3ea5'));                                          // neon floor strips
  }
  void tc; void red;
}
