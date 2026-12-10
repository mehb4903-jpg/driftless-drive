/* V115: the casino made over. Called from buildMallInside in place of the old carpet loop; b and gl are that function's lit and glowing
   builders, grp its group, W its wall helper (W(builder, x0, x1, y0, y1, z0, z1, colour, solid)). Adds 5 draw calls: the carpet, the signs
   (one shared texture), the wheel's face, its bulbs and the Copycat's turntable. Everything else is merged into b and gl.
   Only uses what exists before CAS: the mall is built while the page is still loading. */
function casDecor(b, gl, grp, W) {
  const X = MALLI.x, Z = MALLI.z, y = MALLI.y, cz = MALLP.cas, top = y + 9, CY = top + 1;
  const gold = C('#c9a23a'), gold2 = C('#e8c45a'), dred = C('#3a0d14'), red = C('#8a1020'), ink = C('#120a0e'), glass = C('#0d1820'), wood = C('#3b1d12'), chrome = C('#b8bcc4'), steel = C('#6d727a'), dsteel = C('#2a2d33');
  const neonP = C('#ff3fb4'), neonC = C('#3fe0ff'), warm = C('#ffd99a'), bulb = C('#fff1b8');
  /* ── the carpet: one repeating red, gold and black pattern ── */
  { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d');
    g.fillStyle = '#5c0f1c'; g.fillRect(0, 0, 256, 256);
    g.strokeStyle = '#1a0508'; g.lineWidth = 10; for (const o of [0, 256]) { g.beginPath(); g.moveTo(o - 128, 0); g.lineTo(o + 128, 256); g.stroke(); g.beginPath(); g.moveTo(o + 128, 0); g.lineTo(o - 128, 256); g.stroke(); }
    g.strokeStyle = '#c9a23a'; g.lineWidth = 3; for (const o of [0, 256]) { g.beginPath(); g.moveTo(o - 128, 0); g.lineTo(o + 128, 256); g.stroke(); g.beginPath(); g.moveTo(o + 128, 0); g.lineTo(o - 128, 256); g.stroke(); }
    const med = (cx, cy, r) => { g.fillStyle = '#120406'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); g.strokeStyle = '#e0b84a'; g.lineWidth = 3; g.stroke();
      for (let k = 0; k < 8; k++) { const a = k * TAU / 8; g.fillStyle = k & 1 ? '#a3192c' : '#e0b84a'; g.beginPath(); g.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.32, r * 0.13, a, 0, TAU); g.fill(); }
      g.fillStyle = '#e0b84a'; g.beginPath(); g.arc(cx, cy, r * 0.18, 0, TAU); g.fill(); };
    med(128, 128, 42); for (const [cx, cy] of [[0, 0], [256, 0], [0, 256], [256, 256]]) med(cx, cy, 30);
    g.fillStyle = '#e0b84a'; for (const [cx, cy] of [[128, 20], [128, 236], [20, 128], [236, 128]]) { g.beginPath(); g.moveTo(cx, cy - 9); g.lineTo(cx + 9, cy); g.lineTo(cx, cy + 9); g.lineTo(cx - 9, cy); g.closePath(); g.fill(); }
    const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set((cz.x1 - cz.x0) / 5, (cz.z1 - cz.z0) / 5); tx.anisotropy = 4;
    const cm = new T.Mesh(new T.PlaneGeometry(cz.x1 - cz.x0, cz.z1 - cz.z0).rotateX(-Math.PI / 2), PBR({ map: tx, specular: 0x000000, shininess: 2 }, { map: tx, roughness: 0.92, metalness: 0, envMapIntensity: 0.2 }));
    cm.position.set((cz.x0 + cz.x1) / 2, y + 0.06, (cz.z0 + cz.z1) / 2); cm.receiveShadow = false; cm.castShadow = false; grp.add(cm); }
  /* ── the signs: one canvas of glowing tiles (2 across, 8 down), every sign a quad in one mesh ── */
  const SG = { p: [], uv: [] }, TILES = [['BLACKJACK', '#ffd76a'], ['ROULETTE', '#ff5a7a'], ['BACCARAT', '#5ad8ff'], ['POKER', '#6af08a'], ['PRIZE WHEEL', '#ffd76a'], ['$45,000 A SPIN', '#ff7ad0'], ['JACKPOT · COPYCAT', '#ffd76a'], ['SECURITY · STAFF ONLY', '#ff5a5a'],
    ['WHEEL CONTROL', '#6af08a'], ['SLOTS', '#ff7ad0'], ['VAULT', '#ffd76a'], ['HIGH ROLLERS', '#5ad8ff'], null, null, ['CASHIER', '#ffd76a'], ['SPIN TO WIN', '#5ad8ff']];
  const atlas = document.createElement('canvas'); atlas.width = 1024; atlas.height = 1024; { const g = atlas.getContext('2d'); g.fillStyle = '#07040a'; g.fillRect(0, 0, 1024, 1024);
    TILES.forEach((t, i) => { const x0 = (i & 1) * 512, y0 = (i >> 1) * 128; if (!t) return; g.save(); g.fillStyle = '#0b0610'; g.fillRect(x0 + 4, y0 + 4, 504, 120);
      g.strokeStyle = t[1]; g.lineWidth = 4; g.shadowColor = t[1]; g.shadowBlur = 14; g.strokeRect(x0 + 12, y0 + 12, 488, 104);
      g.fillStyle = '#fff8ec'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 70px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; g.shadowBlur = 22; g.fillText(t[0], x0 + 256, y0 + 68, 440); g.fillStyle = t[1]; g.shadowBlur = 6; g.globalAlpha = 0.55; g.fillText(t[0], x0 + 256, y0 + 68, 440); g.restore(); });
    /* tile 12: the wheel on a CCTV monitor; tile 13: the casino floor on another */
    g.save(); g.fillStyle = '#0a1a14'; g.fillRect(4, 6 * 128 + 4, 504, 120); const cx = 106, cy = 6 * 128 + 64; for (let k = 0; k < 24; k++) { g.fillStyle = WHEELP[WHSEG[k]].bg; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 54, (k - 0.5) * TAU / 24 - Math.PI / 2, (k + 0.5) * TAU / 24 - Math.PI / 2); g.closePath(); g.fill(); }
    g.strokeStyle = '#ffd76a'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, 54, 0, TAU); g.stroke(); g.fillStyle = '#ffd76a'; g.beginPath(); g.moveTo(cx - 8, cy - 64); g.lineTo(cx + 8, cy - 64); g.lineTo(cx, cy - 48); g.fill();
    g.fillStyle = 'rgba(160,255,200,.08)'; for (let r = 0; r < 120; r += 4) g.fillRect(4, 6 * 128 + 4 + r, 504, 1); g.fillStyle = '#ff4040'; g.fillRect(190, 6 * 128 + 18, 10, 10); g.fillStyle = '#c8ffd8'; g.font = '600 20px Arial'; g.fillText('CAM 04 · WHEEL', 208, 6 * 128 + 28); g.restore();
    g.save(); g.fillStyle = '#0a1418'; g.fillRect(516, 6 * 128 + 4, 504, 120); g.fillStyle = '#1f4a36'; for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(560 + k * 46, 6 * 128 + 70, 18, 10, 0, 0, TAU); g.fill(); }
    g.fillStyle = '#7d2030'; g.fillRect(520, 6 * 128 + 96, 200, 26); g.fillStyle = 'rgba(160,255,200,.1)'; for (let r = 0; r < 120; r += 4) g.fillRect(516, 6 * 128 + 4 + r, 504, 1); g.fillStyle = '#c8ffd8'; g.font = '600 18px Arial'; g.fillText('CAM 07 · FLOOR', 530, 6 * 128 + 24); g.restore(); }
  const sign = (cx, cy, cz2, w, h, ry, tile, uw) => { const c = Math.cos(ry), s = Math.sin(ry), u0 = (tile & 1) * 0.5, v1 = 1 - (tile >> 1) / 8, u1 = u0 + 0.5 * (uw || 1), v0 = v1 - 1 / 8;
    const P = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([lx, ly]) => [cx + lx * c, cy + ly, cz2 - lx * s]), U = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    for (const i of [0, 1, 2, 0, 2, 3]) { SG.p.push(...P[i]); SG.uv.push(...U[i]); } };
  /* ── helpers: a box in a local frame (yaw faces forward), rings and discs standing in a north–south plane ── */
  const lbox = (B, cx, cz2, yaw, lx0, lx1, y0, y1, lf0, lf1, col) => { const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw), mx = (lx0 + lx1) / 2, mf = (lf0 + lf1) / 2;
    B.obox(cx + rx * mx + fx * mf, y0, y1, cz2 + rz * mx + fz * mf, rx, rz, (lx1 - lx0) / 2, (lf1 - lf0) / 2, col); };
  const vring = (B, cx, cy, z0, z1, r0, r1, n, col) => { for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, p = (r, a, z) => [cx + Math.sin(a) * r, cy + Math.cos(a) * r, z];
    B.quad(p(r0, a0, z1), p(r1, a0, z1), p(r1, a1, z1), p(r0, a1, z1), col); B.quad(p(r1, a0, z0), p(r1, a1, z0), p(r1, a1, z1), p(r1, a0, z1), col, 0.8); if (r0 > 0) B.quad(p(r0, a0, z0), p(r0, a1, z0), p(r0, a1, z1), p(r0, a0, z1), col, 0.7); } };
  const hring = (B, cx, cz2, yy, r, n, w, h, col) => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU; B.obox(cx + Math.cos(a) * r, yy, yy + h, cz2 + Math.sin(a) * r, -Math.sin(a), Math.cos(a), r * Math.PI / n + 0.02, w / 2, col); } };
  /* ── the walls: wainscot, pilasters, dark glass, neon, a gilded cornice ── */
  const runs = [{ ax: 'x', c: cz.z0, n: 1, a: cz.x0, b: X + 35.6, skip: [[X + 20.4, X + 27.6], [X - 2.6, X + 2.6]] }, { ax: 'z', c: cz.x0, n: 1, a: cz.z0, b: cz.z1 - 0.5, skip: [] }, { ax: 'z', c: cz.x1, n: -1, a: Z - 127.6, b: cz.z1 - 0.5, skip: [] }, { ax: 'x', c: cz.z1 - 0.5, n: -1, a: cz.x0, b: cz.x1, skip: [], hi: true }];
  for (const R of runs) { const box = (B, a0, a1, y0, y1, d0, d1, col) => { const c0 = R.c + R.n * d0, c1 = R.c + R.n * d1; if (R.ax === 'x') B.box(a0, a1, y0, y1, Math.min(c0, c1), Math.max(c0, c1), col); else B.box(Math.min(c0, c1), Math.max(c0, c1), y0, y1, a0, a1, col); };
    const segs = [[R.a, R.b]]; for (const [s0, s1] of R.skip) for (let i = segs.length - 1; i >= 0; i--) { const [p0, p1] = segs[i]; if (s1 <= p0 || s0 >= p1) continue; segs.splice(i, 1, ...[[p0, s0], [s1, p1]].filter(q => q[1] - q[0] > 0.3)); }
    for (const [a0, a1] of segs) { if (!R.hi) { box(b, a0, a1, y, y + 1.1, 0, 0.08, wood); box(b, a0, a1, y + 1.1, y + 1.18, 0, 0.12, gold); }
      box(b, a0, a1, CY - 0.45, CY - 0.3, 0, 0.22, gold); box(b, a0, a1, CY - 0.3, CY, 0, 0.12, dred);
      box(gl, a0, a1, y + 7.55, y + 7.63, 0.02, 0.1, neonP); box(gl, a0, a1, y + 7.85, y + 7.9, 0.02, 0.08, neonC); }
    if (R.hi) continue;
    for (let p = R.a + 8; p < R.b - 1; p += 8) { if (R.skip.some(([s0, s1]) => p > s0 - 0.6 && p < s1 + 0.6)) continue; box(b, p - 0.35, p + 0.35, y, CY - 0.45, 0, 0.28, dred); box(b, p - 0.42, p + 0.42, y, y + 0.35, 0, 0.34, gold); box(b, p - 0.42, p + 0.42, y + 8.7, y + 8.95, 0, 0.34, gold); box(gl, p - 0.08, p + 0.08, y + 1.6, y + 7.3, 0.28, 0.31, warm);
      if (p + 8 < R.b - 1 && !R.skip.some(([s0, s1]) => p + 4 > s0 - 4 && p + 4 < s1 + 4)) { box(b, p + 0.6, p + 7.4, y + 1.6, y + 7.2, 0, 0.05, glass); box(b, p + 0.5, p + 7.5, y + 7.2, y + 7.3, 0, 0.09, gold); box(b, p + 0.5, p + 7.5, y + 1.5, y + 1.6, 0, 0.09, gold); } } }
  /* ── the ceiling: gilded coffers, and two-tier chandeliers under the old lamps ── */
  const rib = C('#4a3618'); for (let i = 1; i < 13; i++) b.box(cz.x0 + i * 8 - 0.07, cz.x0 + i * 8 + 0.07, CY - 0.16, CY, cz.z0, cz.z1 - 0.5, rib); for (let k = 1; k < 8; k++) b.box(cz.x0, cz.x1, CY - 0.16, CY, cz.z0 + k * 7.5 - 0.07, cz.z0 + k * 7.5 + 0.07, rib);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) { const lx = cz.x0 + 16 + i * 24, lz = cz.z0 + 18 + k * 24; b.box(lx - 0.05, lx + 0.05, y + 7.4, top + 0.2, lz - 0.05, lz + 0.05, gold);
    hring(b, lx, lz, y + 8.1, 1.7, 12, 0.12, 0.12, gold2); hring(b, lx, lz, y + 7.45, 1.0, 10, 0.1, 0.1, gold2); gl.box(lx - 0.35, lx + 0.35, y + 7.0, y + 7.5, lz - 0.35, lz + 0.35, warm);
    for (let q = 0; q < 16; q++) { const a = q / 16 * TAU, r = q & 1 ? 1.0 : 1.7, hy = q & 1 ? y + 7.0 : y + 7.6; gl.box(lx + Math.cos(a) * r - 0.07, lx + Math.cos(a) * r + 0.07, hy, hy + 0.45, lz + Math.sin(a) * r - 0.07, lz + Math.sin(a) * r + 0.07, q % 4 ? bulb : warm); } }
  /* ── the arches from the halls: bulb marquees ── */
  for (const hx of MALLP.halls) { for (let x = hx - 3.8; x <= hx + 3.81; x += 0.38) gl.box(x - 0.06, x + 0.06, y + 5.72, y + 5.84, cz.z1 - 0.62, cz.z1 - 0.5, bulb); for (const e of [-1, 1]) for (let yy = y + 0.6; yy < y + 5.7; yy += 0.4) gl.box(hx + e * 4.1 - 0.06, hx + e * 4.1 + 0.06, yy, yy + 0.12, cz.z1 - 0.62, cz.z1 - 0.5, bulb); }
  /* ── over every table: a glowing sign and a pendant lamp ── */
  for (const L of CASL) { const t = { bj: 0, rl: 1, bc: 2, pk: 3 }[L.g]; sign(L.x, y + 4.5, L.z - 2.2, 3.6, 0.9, 0, t); b.box(L.x - 1.85, L.x + 1.85, y + 4.0, y + 5.0, L.z - 2.27, L.z - 2.23, ink); for (const e of [-1.4, 1.4]) b.box(L.x + e - 0.02, L.x + e + 0.02, y + 5.0, CY, L.z - 2.26, L.z - 2.24, gold);
    gl.box(L.x - 1.7, L.x + 1.7, y + 3.05, y + 3.12, L.z - 0.75, L.z - 0.15, warm); b.box(L.x - 1.8, L.x + 1.8, y + 3.12, y + 3.3, L.z - 0.85, L.z - 0.05, gold); b.box(L.x - 0.02, L.x + 0.02, y + 3.3, CY, L.z - 0.47, L.z - 0.43, gold); }
  /* ── the slot machines (CASSLOTS): merged, cabinets in five colours, lit screens and toppers; one collider per row ── */
  const cabs = ['#8a1020', '#1a3a8a', '#4a1a7a', '#9a7a20', '#0f6a4a'].map(C), tops = ['#ff3fb4', '#3fe0ff', '#ffd76a', '#7aff8a', '#ff8a3f'].map(C), sym = ['#e2483a', '#f2c230', '#3d8cff', '#7ee04b', '#c04dff'].map(C), reel = C('#fff3d8'), scr = C('#14203a');
  CASSLOTS.forEach((s, i) => { const { x, z: sz, yaw } = s, cc = cabs[i % 5], tc = tops[(i * 3) % 5];
    lbox(b, x, sz, yaw, -0.36, 0.36, y, y + 0.86, -0.4, 0.4, ink); lbox(b, x, sz, yaw, -0.37, 0.37, y + 0.86, y + 1.86, -0.4, 0.16, cc); lbox(b, x, sz, yaw, -0.38, 0.38, y + 1.86, y + 1.9, -0.42, 0.2, chrome);
    lbox(b, x, sz, yaw, -0.36, 0.36, y + 0.86, y + 0.93, 0.16, 0.44, dsteel); lbox(b, x, sz, yaw, 0.38, 0.42, y + 1.0, y + 1.55, -0.05, 0.02, chrome);
    lbox(gl, x, sz, yaw, -0.29, 0.29, y + 1.02, y + 1.6, 0.16, 0.17, scr); for (let r = 0; r < 3; r++) { const o = -0.19 + r * 0.19; lbox(gl, x, sz, yaw, o - 0.08, o + 0.08, y + 1.1, y + 1.5, 0.17, 0.18, reel); lbox(gl, x, sz, yaw, o - 0.045, o + 0.045, y + 1.25, y + 1.35, 0.18, 0.19, sym[(i + r * 2) % 5]); }
    lbox(gl, x, sz, yaw, -0.34, 0.34, y + 1.9, y + 2.2, -0.32, 0.12, tc); lbox(gl, x, sz, yaw, 0.37, 0.43, y + 1.55, y + 1.62, -0.06, 0.03, sym[0]);
    for (let r = 0; r < 3; r++) lbox(gl, x, sz, yaw, -0.25 + r * 0.17, -0.15 + r * 0.17, y + 0.93, y + 0.95, 0.25, 0.33, sym[(r + 1) % 5]);
    lbox(b, x, sz, yaw, -0.16, 0.16, y + 0.55, y + 0.62, 0.78, 1.1, red); lbox(b, x, sz, yaw, -0.04, 0.04, y, y + 0.55, 0.9, 0.98, chrome); });
  { let run = null; const flush = () => { if (run) BOXES.push([run[0], run[1], run[2], run[3], y + 2.2]); run = null; };
    for (const s of CASSLOTS) { const h = s.yaw ? [s.x - 0.42, s.x + 0.42, s.z - 0.4, s.z + 0.4] : [s.x - 0.4, s.x + 0.4, s.z - 0.42, s.z + 0.42];
      if (run && h[0] <= run[1] + 1.2 && h[2] <= run[3] + 1.2 && h[0] >= run[0] - 0.01 && h[2] >= run[2] - 0.01) { run[1] = Math.max(run[1], h[1]); run[3] = Math.max(run[3], h[3]); } else { flush(); run = h; } } flush(); }
  sign(X - 50.6, y + 3.4, Z - 111, 4, 1, Math.PI / 2, 9); sign(X - 50.6, y + 3.4, Z - 128, 4, 1, Math.PI / 2, 11); sign(X - 41, y + 3.2, Z - 82.3, 4, 1, Math.PI, 9); sign(X, y + 3.6, Z - 82.3, 4, 1, Math.PI, 15); sign(X + 41.75, y + 3.2, Z - 82.3, 4, 1, Math.PI, 9);
  /* ── the cashier's cage, grander: dark glass over the old gold sheet, gilded bars, lit teller windows, columns, a vault door behind ── */
  { const z0 = cz.z0 + 5.58; b.box(X - 8.95, X + 8.95, y + 1.12, y + 3.18, z0, z0 + 0.03, glass); for (let x = X - 8.8; x <= X + 8.81; x += 0.45) b.box(x - 0.025, x + 0.025, y + 1.1, y + 3.2, z0 + 0.04, z0 + 0.08, gold2);
    for (const tx of [X - 6, X, X + 6]) { gl.box(tx - 1.1, tx + 1.1, y + 1.62, y + 1.68, z0 + 0.09, z0 + 0.11, warm); gl.box(tx - 1.1, tx + 1.1, y + 2.88, y + 2.94, z0 + 0.09, z0 + 0.11, warm); gl.box(tx - 1.14, tx - 1.08, y + 1.62, y + 2.94, z0 + 0.09, z0 + 0.11, warm); gl.box(tx + 1.08, tx + 1.14, y + 1.62, y + 2.94, z0 + 0.09, z0 + 0.11, warm); }
    b.box(X - 9.3, X + 9.3, y + 1.1, y + 1.2, cz.z0 + 5.6, cz.z0 + 6.35, C('#e9e2d2')); b.box(X - 9.3, X + 9.3, y + 3.4, y + 3.75, cz.z0 + 4.7, cz.z0 + 6.3, gold); b.box(X - 9.3, X + 9.3, y + 3.75, y + 5.45, cz.z0 + 5.9, cz.z0 + 6.0, dred);
    sign(X, y + 4.95, cz.z0 + 6.05, 3.2, 0.8, 0, 14);
    for (const e of [-1, 1]) { const cx = X + e * 9.75; b.box(cx - 0.32, cx + 0.32, y, y + 4.4, cz.z0 + 5.2, cz.z0 + 5.84, dred); b.box(cx - 0.4, cx + 0.4, y, y + 0.3, cz.z0 + 5.12, cz.z0 + 5.92, gold); b.box(cx - 0.4, cx + 0.4, y + 4.4, y + 4.6, cz.z0 + 5.12, cz.z0 + 5.92, gold); gl.box(cx - 0.06, cx + 0.06, y + 0.5, y + 4.2, cz.z0 + 5.84, cz.z0 + 5.87, warm); SOLIDS.push([cx, cz.z0 + 5.52, 0.4, y + 4.6]); }
    const vx = X, vy = y + 2.2, vz = cz.z0; b.box(vx - 2.3, vx + 2.3, y, y + 4.5, vz, vz + 0.12, dsteel); vring(b, vx, vy, vz + 0.12, vz + 0.42, 1.55, 2.0, 32, steel); vring(b, vx, vy, vz + 0.12, vz + 0.36, 0, 1.55, 32, C('#4a4f57'));
    vring(b, vx, vy, vz + 0.36, vz + 0.44, 1.15, 1.3, 32, gold); vring(b, vx, vy, vz + 0.36, vz + 0.6, 0, 0.32, 16, gold2); for (let k = 0; k < 3; k++) { const a = k * TAU / 6; b.obox(vx, vy - 0.04, vy + 0.04, vz + 0.62, Math.cos(a), 0, 1.0, 0.04, gold); }
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; const B2 = (x0, x1, y0, y1) => b.box(x0, x1, y0, y1, vz + 0.6, vz + 0.66, gold2); const ca = Math.cos(a), sa = Math.sin(a); for (let s2 = -0.95; s2 <= 0.95; s2 += 0.1) B2(vx + ca * s2 - 0.04, vx + ca * s2 + 0.04, vy + sa * s2 - 0.04, vy + sa * s2 + 0.04); }
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; b.box(vx + Math.sin(a) * 1.78 - 0.07, vx + Math.sin(a) * 1.78 + 0.07, vy + Math.cos(a) * 1.78 - 0.07, vy + Math.cos(a) * 1.78 + 0.07, vz + 0.42, vz + 0.5, gold2); }
    b.box(vx + 2.0, vx + 2.3, vy - 1.2, vy + 1.2, vz + 0.12, vz + 0.55, steel); sign(vx, y + 4.95, vz + 0.14, 2.4, 0.6, 0, 10); }
  /* ── the Prize Wheel: a stage, gilded towers lined with bulbs, the back plate and rim, the pointer, a podium, velvet ropes ── */
  { const wx = WHEEL.x, wy = WHEEL.y, wz = WHEEL.z, R = WHEEL.R, BL = new GB();
    b.box(wx - 5.7, wx + 5.7, y, y + 0.45, wz - 2.4, wz + 2.2, dred); b.box(wx - 5.8, wx + 5.8, y + 0.38, y + 0.48, wz + 2.15, wz + 2.3, gold); gl.box(wx - 5.6, wx + 5.6, y + 0.2, y + 0.28, wz + 2.21, wz + 2.24, neonP);
    for (const e of [-1, 1]) { const tx = wx + e * 5.2; b.box(tx - 0.45, tx + 0.45, y + 0.45, y + 8.3, wz - 0.45, wz + 0.45, dred); b.box(tx - 0.55, tx + 0.55, y + 8.3, y + 8.6, wz - 0.55, wz + 0.55, gold); b.box(tx - 0.55, tx + 0.55, y + 0.45, y + 0.9, wz - 0.55, wz + 0.55, gold);
      b.box(tx - 0.22, tx + 0.22, y + 8.6, y + 9.2, wz - 0.22, wz + 0.22, gold2); for (let yy = y + 1.1; yy < y + 8.2; yy += 0.42) BL.box(tx - 0.09, tx + 0.09, yy, yy + 0.18, wz + 0.45, wz + 0.55, bulb);
      b.obox(wx + e * 2.6, wy - 0.15, wy + 0.15, wz - 0.35, 1, 0, 2.6, 0.15, gold); SOLIDS.push([tx, wz, 0.65, y + 8.6]); }
    vring(b, wx, wy, wz - 0.25, wz - 0.05, 0, R + 0.15, 48, ink); vring(b, wx, wy, wz - 0.05, wz + 0.3, R, R + 0.38, 64, gold); vring(gl, wx, wy, wz + 0.3, wz + 0.31, R + 0.05, R + 0.12, 64, neonP);
    for (let k = 0; k < 24; k++) { const a = (k + 0.5) / 24 * TAU; b.obox(wx + Math.sin(a) * (R + 0.19), wy + Math.cos(a) * (R + 0.19) - 0.05, wy + Math.cos(a) * (R + 0.19) + 0.05, wz + 0.37, 1, 0, 0.05, 0.08, gold2); }
    for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, bx = wx + Math.sin(a) * (R + 0.2), by = wy + Math.cos(a) * (R + 0.2); BL.box(bx - 0.08, bx + 0.08, by - 0.08, by + 0.08, wz + 0.3, wz + 0.42, bulb); }
    vring(b, wx, wy, wz + 0.3, wz + 0.5, 0, 0.3, 24, gold2); vring(gl, wx, wy, wz + 0.5, wz + 0.52, 0, 0.16, 16, C('#fff6d0'));
    const py = wy + R + 0.05; b.quad([wx - 0.45, py + 0.75, wz + 0.48], [wx + 0.45, py + 0.75, wz + 0.48], [wx, py - 0.35, wz + 0.48], [wx, py - 0.35, wz + 0.48], gold2); b.box(wx - 0.5, wx + 0.5, py + 0.7, py + 0.9, wz + 0.25, wz + 0.5, gold); gl.box(wx - 0.12, wx + 0.12, py + 0.25, py + 0.5, wz + 0.49, wz + 0.51, C('#ff2a3a'));
    BOXES.push([wx - R - 0.3, wx + R + 0.3, wz - 0.4, wz + 0.45, y + 9.6]);
    const pz = WHEEL.spot[1] - 1.35; b.box(wx - 0.6, wx + 0.6, y, y + 1.0, pz - 0.4, pz + 0.4, dred); b.box(wx - 0.7, wx + 0.7, y + 1.0, y + 1.1, pz - 0.5, pz + 0.5, gold); gl.box(wx - 0.22, wx + 0.22, y + 1.1, y + 1.2, pz - 0.22, pz + 0.22, C('#ff2a3a')); gl.box(wx - 0.55, wx + 0.55, y + 0.5, y + 0.56, pz + 0.4, pz + 0.42, neonC); SOLIDS.push([wx, pz, 0.6, y + 1.1]);
    for (const e of [-1, 1]) { const sx = wx + e * 4.3, sz = wz + 4.6; b.box(sx - 0.06, sx + 0.06, y, y + 3.7, sz - 0.06, sz + 0.06, gold); b.obox(sx, y + 2.55, y + 3.65, sz, Math.cos(e * 0.3), -Math.sin(e * 0.3), 2.1, 0.04, ink); sign(sx + Math.sin(e * 0.3) * 0.05, y + 3.1, sz + Math.cos(e * 0.3) * 0.05, 4, 1, e * 0.3, e < 0 ? 4 : 5); }
    for (const [x0, x1] of [[wx - 5.6, wx - 1.6], [wx + 1.6, wx + 5.6]]) { for (const px of [x0, (x0 + x1) / 2, x1]) { b.box(px - 0.06, px + 0.06, y, y + 0.95, wz + 2.9 - 0.06, wz + 2.9 + 0.06, gold2); b.box(px - 0.1, px + 0.1, y + 0.95, y + 1.05, wz + 2.8, wz + 3.0, gold2); } b.box(x0, x1, y + 0.78, y + 0.86, wz + 2.86, wz + 2.94, C('#b3122a')); }
    /* the face: 24 segments on one texture, turned as one mesh (WHEEL.face.rotation.z = WHEEL.ang) */
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'), c0 = 512, r0 = 508, st = TAU / 24;
    for (let k = 0; k < 24; k++) { const P2 = WHEELP[WHSEG[k]], a0 = (k - 0.5) * st - Math.PI / 2, a1 = (k + 0.5) * st - Math.PI / 2; g.fillStyle = P2.bg; g.beginPath(); g.moveTo(c0, c0); g.arc(c0, c0, r0, a0, a1); g.closePath(); g.fill();
      const gr = g.createRadialGradient(c0, c0, 60, c0, c0, r0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(0.6, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,.18)'); g.fillStyle = gr; g.fill();
      g.save(); g.translate(c0, c0); g.rotate(k * st); g.translate(0, -r0 * 0.62); g.rotate(-Math.PI / 2); g.fillStyle = P2.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '800 ' + (P2.id === 'none' ? 44 : P2.id === 'copycat' ? 50 : 64) + 'px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6; g.fillText(P2.name, 0, 0, r0 * 0.6);
      if (P2.id === 'copycat') { g.font = '700 26px Arial'; g.fillStyle = '#fff6e0'; g.fillText('★ SECRET CAR ★', 0, 34, r0 * 0.55); } g.restore(); }
    g.strokeStyle = '#e8c45a'; g.lineWidth = 6; for (let k = 0; k < 24; k++) { const a = (k - 0.5) * st - Math.PI / 2; g.beginPath(); g.moveTo(c0 + Math.cos(a) * 120, c0 + Math.sin(a) * 120); g.lineTo(c0 + Math.cos(a) * r0, c0 + Math.sin(a) * r0); g.stroke(); }
    g.lineWidth = 10; g.beginPath(); g.arc(c0, c0, r0 - 5, 0, TAU); g.stroke(); g.fillStyle = '#1a0a0e'; g.beginPath(); g.arc(c0, c0, 120, 0, TAU); g.fill(); g.lineWidth = 8; g.stroke();
    g.fillStyle = '#ffd76a'; g.font = '800 30px "Barlow Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RAMPAGE', c0, c0 - 62); g.fillText('CASINO', c0, c0 + 64);
    const ft = new T.CanvasTexture(cv); ft.anisotropy = 4; WHEEL.face = new T.Mesh(new T.CircleGeometry(R, 96), new T.MeshBasicMaterial({ map: ft, color: 0xe8e8e8 })); WHEEL.face.position.set(wx, wy, wz + 0.2); grp.add(WHEEL.face);
    const bg = BL.geo(); WHEEL.bulbs = new T.Mesh(bg, new T.MeshBasicMaterial({ vertexColors: true })); WHEEL.bulbs.userData.c0 = Float32Array.from(bg.attributes.color.array); grp.add(WHEEL.bulbs); }
  /* ── the Copycat's turntable (WHEEL.pad / WHEEL.padGroup: the group turns; the car is put on it the first time you come in) ── */
  { const [px, pz] = WHEEL.padAt; hring(b, px, pz, y, 4.62, 40, 0.24, 0.5, gold); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; gl.box(px + Math.cos(a) * 4.88 - 0.08, px + Math.cos(a) * 4.88 + 0.08, y + 0.05, y + 0.2, pz + Math.sin(a) * 4.88 - 0.08, pz + Math.sin(a) * 4.88 + 0.08, k & 1 ? neonC : bulb); }
    WHEEL.padGroup = new T.Group(); WHEEL.padGroup.position.set(px, y + 0.48, pz); WHEEL.pad = new T.Mesh(new T.CylinderGeometry(4.45, 4.5, 0.36, 48), new T.MeshPhongMaterial({ color: 0x15151c, specular: 0x9a8a60, shininess: 90 }));
    WHEEL.pad.position.y = -0.18; WHEEL.padGroup.add(WHEEL.pad); grp.add(WHEEL.padGroup); SOLIDS.push([px, pz, 4.75, y + 1.2]);
    sign(px, y + 5.2, pz + 0.03, 4.4, 1.1, 0, 6); sign(px, y + 5.2, pz - 0.03, 4.4, 1.1, Math.PI, 6); b.box(px - 2.3, px + 2.3, y + 4.6, y + 5.8, pz - 0.015, pz + 0.015, ink); for (const e of [-1.9, 1.9]) b.box(px + e - 0.02, px + e + 0.02, y + 5.75, CY, pz - 0.02, pz + 0.02, gold); }
  /* ── the security room in the north-east corner: CCTV wall, the wheel's control console, the guard in his chair (CAS.guard) ── */
  { const x0 = X + 36, x1 = cz.x1, z0 = cz.z0, z1 = Z - 128, rh = y + 3.6, wl = C('#2a2f38'), dk = C('#16181d'), wc = C('#3a404a'), gx = WHEEL.guard.x, gz = WHEEL.guard.z;
    W(b, x0 - 0.25, x0 + 0.25, y, rh + 0.2, z0, z1 + 0.25, wl, true); W(b, X + 40.6, x1, y, rh + 0.2, z1 - 0.25, z1 + 0.25, wl, true); b.box(x0, X + 40.6, y + 2.9, rh + 0.2, z1 - 0.25, z1 + 0.25, wl);
    b.box(x0 - 0.3, x1, rh, rh + 0.2, z0, z1 + 0.3, wl); b.box(X + 42, X + 50.5, y + 1.2, y + 2.6, z1 + 0.26, z1 + 0.29, glass); for (const gxx of [X + 36.25, X + 40.6]) b.box(gxx - 0.08, gxx + 0.08, y, y + 2.95, z1 - 0.3, z1 + 0.3, gold); b.box(x0, X + 40.68, y + 2.9, y + 3.0, z1 - 0.3, z1 + 0.3, gold);
    sign(X + 38.4, y + 3.32, z1 + 0.3, 3.6, 0.9, 0, 7); gl.box(X + 36.6, X + 37.0, y + 3.05, y + 3.15, z1 + 0.27, z1 + 0.33, C('#ff2a3a'));
    flatQ(b, x0 + 0.25, x1, z0, z1 - 0.25, y + 0.09, C('#3b4048')); gl.box(X + 42, X + 48, rh - 0.04, rh, Z - 136, Z - 133, C('#e8f2ff'));
    b.box(x1 - 0.3, x1, y + 1.15, y + 3.45, Z - 140.2, Z - 129, dk); for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) { const zz = Z - 139.9 + k * 1.8, yy = y + 1.25 + r * 1.1, sc = r === 1 && k === 2 ? 12 : r === 0 && k === 4 ? 13 : -1;
      if (sc >= 0) sign(x1 - 0.31, yy + 0.45, zz + 0.8, 1.6, 0.9, -Math.PI / 2, sc, sc === 12 ? 0.6 : 0.6); else gl.box(x1 - 0.32, x1 - 0.31, yy + 0.04, yy + 0.86, zz + 0.04, zz + 1.56, C(['#2d5a7a', '#3a6a5a', '#4a5a80', '#28485a'][(r + k) % 4])); }
    sign(x1 - 0.32, y + 3.52, Z - 134.6, 2.4, 0.6, -Math.PI / 2, 8);
    W(b, X + 49.7, x1 - 0.3, y, y + 0.85, Z - 139, Z - 130, wc, true); b.box(X + 49.6, x1 - 0.3, y + 0.85, y + 0.9, Z - 139.1, Z - 129.9, dk);
    for (let k = 0; k < 14; k++) gl.box(X + 50.0 + (k % 2) * 0.5, X + 50.2 + (k % 2) * 0.5, y + 0.9, y + 0.93, Z - 138.4 + k * 0.55, Z - 138.25 + k * 0.55, C(['#7ee04b', '#ff4040', '#ffd76a', '#3fe0ff'][k % 4]));
    b.box(X + 50.3, X + 50.36, y + 0.9, y + 1.35, Z - 134.6, Z - 134.54, chrome); gl.box(X + 50.25, X + 50.41, y + 1.33, y + 1.47, Z - 134.65, Z - 134.49, C('#ff2a3a'));
    W(b, X + 36.3, X + 37.1, y, y + 1.9, Z - 140.9, Z - 138.4, steel, true); W(b, X + 37.3, X + 44.5, y, y + 2.2, Z - 140.95, Z - 140.45, C('#4a5260'), true); for (let x = X + 37.3; x < X + 44.4; x += 0.6) b.box(x, x + 0.04, y + 0.1, y + 2.1, Z - 140.46, Z - 140.43, dk);
    /* the chair: the back stays low (y + 0.98) so the Mind Remote sees the guard over it from the door */
    const ch = new GB(); ch.box(-0.28, 0.28, 0.4, 0.5, -0.3, 0.26, C('#202228')); ch.box(-0.26, 0.26, 0.5, 0.98, 0.2, 0.28, C('#202228')); ch.box(-0.04, 0.04, 0.08, 0.4, -0.04, 0.04, chrome);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; ch.obox(Math.cos(a) * 0.17, 0.04, 0.09, Math.sin(a) * 0.17, Math.cos(a), Math.sin(a), 0.17, 0.03, chrome); } gbPut(b, ch, gx, y, gz, WHEEL.guard.yaw);
    /* the guard, seated, facing the screens (his collider stops at y + 1.3: the remote's own check looks past it) */
    const fg = new GB(), sh = C('#24324d'), pa = C('#1c1d22'), sk = C('#c48a62'), cap = C('#16181d'), badge = C('#e8c45a');
    for (const e of [-1, 1]) { fg.box(e * 0.03, e * 0.17, 0, 0.47, -0.52, -0.36, pa); fg.box(e * 0.03, e * 0.17, 0.45, 0.62, -0.52, 0.04, pa); fg.box(e * 0.2, e * 0.3, 0.92, 1.04, -0.5, -0.02, sh); fg.box(e * 0.2, e * 0.29, 0.92, 1.02, -0.62, -0.5, sk); }
    fg.box(-0.2, 0.2, 0.6, 1.12, -0.12, 0.12, sh); fg.box(0.05, 0.13, 0.95, 1.02, -0.125, -0.12, badge); fg.box(-0.05, 0.05, 1.11, 1.18, -0.05, 0.05, sk); fg.box(-0.11, 0.11, 1.17, 1.42, -0.11, 0.11, sk); fg.box(-0.125, 0.125, 1.38, 1.47, -0.125, 0.13, cap); fg.box(-0.12, 0.12, 1.38, 1.41, -0.25, -0.12, cap);
    gbPut(b, fg, gx, y + 0.02, gz, WHEEL.guard.yaw); SOLIDS.push([gx, gz, 0.45, y + 1.3]); }
  const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(SG.p, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(SG.uv, 2));
  const st = new T.CanvasTexture(atlas); st.anisotropy = 4; const sm = new T.Mesh(sg, new T.MeshBasicMaterial({ map: st })); grp.add(sm);
}
