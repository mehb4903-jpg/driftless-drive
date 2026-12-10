/* ───────────── the Prize Wheel (V115): state and layout, early because the mall is built before CAS exists ─────────────
   WHEELP: the prizes (k = index). WHSEG: the 24 segments clockwise from the top, each one a prize index (equal odds per segment).
   WHEEL: the wheel's live state (meshes are filled in by casDecor, the spin and the rig by the runtime block after the casino).
   CASSLOTS: the slot machines along the casino's west and south walls ({x, z, yaw}: yaw faces the room). */
const WHEELP = [{ id: 'copycat', name: 'COPYCAT', v: 0, bg: '#141414', fg: '#ffd76a' }, { id: '250k', name: '$250K', v: 250000, bg: '#7a1fc9', fg: '#fff6e0' }, { id: '100k', name: '$100K', v: 100000, bg: '#d4a017', fg: '#1a0a0e' },
  { id: '75k', name: '$75K', v: 75000, bg: '#1f8fd1', fg: '#fff6e0' }, { id: '50k', name: '$50K', v: 50000, bg: '#d0342c', fg: '#fff6e0' }, { id: '40k', name: '$40K', v: 40000, bg: '#2a9d55', fg: '#fff6e0' },
  { id: '25k', name: '$25K', v: 25000, bg: '#e2721f', fg: '#fff6e0' }, { id: '10k', name: '$10K', v: 10000, bg: '#c43c8e', fg: '#fff6e0' }, { id: 'none', name: 'TRY AGAIN', v: 0, bg: '#2b3440', fg: '#cfd6de' }];
const WHSEG = [0, 7, 4, 6, 8, 5, 7, 3, 6, 8, 4, 7, 1, 6, 5, 8, 7, 4, 2, 6, 5, 8, 7, 3], WHCOST = 45000, WHK = 'dd-wheel', WHDUR = 8;
const WHEEL = { x: MALLI.x, z: MALLI.z - 106.8, y: MALLI.y + 5.1, R: 4.2, spot: [MALLI.x, MALLI.z - 101.6], padAt: [MALLI.x + 10.5, MALLI.z - 107], face: null, bulbs: null, pad: null, padGroup: null, carOn: 0, carM: null,
  guard: { x: MALLI.x + 48.7, z: MALLI.z - 134.5, yaw: -Math.PI / 2 }, ang: 0, anim: null, rig: null, rigOn: false, rigF: 0, wh: null, mine: null, seen: new Map(), flash: 0, log: [] };
const CASSLOTS = (() => { const X = MALLI.x, Z = MALLI.z, L = [];
  for (let z = Z - 135.5; z <= Z - 85.9; z += 1.5) L.push({ x: X - 51.5, z, yaw: -Math.PI / 2 });                       // the west wall, facing east
  for (const [a, c] of [[X - 48, X - 34.5], [X - 15, X + 15], [X + 35, X + 48.5]]) for (let x = a; x <= c + 0.01; x += 1.5) L.push({ x, z: Z - 81.65, yaw: 0 });   // the south wall, facing north, the hall arches left open
  return L; })();
