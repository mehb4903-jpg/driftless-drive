/* ───────────── V123 weather: sun / rain / fog / storm / heat wave, the same for everyone ─────────────
   No network: the weather is worked out from the shared clock (NET.now()) with a seeded schedule. Time is cut into 2 h blocks from
   epoch 0; each block is split into spells of 6 to 12 minutes, the kinds picked by a hash of the block (sun the most common, never the
   same kind twice in a row, also across a block edge). wxAt(ms) gives the kind at any shared time.
   WX = { k, t, left, next, i } for other systems (i: 0..1, fades in over the first minute of a spell and out over the last).
   Looks: rain streaks (one draw call, wrapped round the camera in the vertex shader), wet darker roads (material uniforms only), a
   denser fog, storms (rain, darker sky, lightning pops and a bolt, thunder), heat (a warm tint). All of it fades out indoors
   (mall, bank, bunker), on the Moon, in space and under water. Gameplay: rain and storms cut tyre grip a little (stepPlayer wrapper);
   fog shortens the minimap and nametag range a little. HUD: an icon after the clock and a toast on each change.
   Tests: window.__wx = { WX, wxAt, wxForce(k|null) }. */
const WXK = ['sun', 'rain', 'fog', 'storm', 'heat'], WXW = [0.40, 0.20, 0.14, 0.13, 0.13];   // the kinds and how often each comes up
const WXBLK = 2 * 3600 * 1000, WXMIN = 6 * 60 * 1000, WXMAX = 12 * 60 * 1000, WXF = 60;     // block length; spell length bounds (ms); fade (s)
const WX = { k: 'sun', t: 0, left: 0, next: 'sun', i: 0 };
const WXS = { cache: new Map(), force: null, forceT: 0, V: { sun: 1, rain: 0, fog: 0, storm: 0, heat: 0 }, wet: 0, out: 1, flash: 0, fid: -1, hudK: '', last: '', init: false,
  rain: null, bolt: null, rainT: 0, snd: null, fogA: 0, grip: 1 };
function wxPick(u) { let a = 0; for (let i = 0; i < WXK.length; i++) { a += WXW[i]; if (u < a) return WXK[i]; } return 'sun'; }
function wxFirst(b) { return wxPick(rnd2(b, 9001)); }                                          // a block's first kind depends on nothing else
function wxBlock(b) {                                                                          // the spells of block b: [{ k, a, b }] in ms
  let L = WXS.cache.get(b); if (L) return L; L = [];
  const t0 = b * WXBLK, nextFirst = wxFirst(b + 1); let at = 0, n = 0;
  while (at < WXBLK) {
    const R = WXBLK - at, len = R <= WXMAX ? R : Math.round(WXMIN + rnd2(b, 100 + n) * (Math.min(WXMAX, R - WXMIN) - WXMIN));
    const last = at + len >= WXBLK, prev = n ? L[n - 1].k : null; let k = n ? null : wxFirst(b);
    for (let r = 0; k === null && r < 8; r++) { const c = wxPick(rnd2(b * 31 + r, 200 + n)); if (c !== prev && !(last && c === nextFirst)) k = c; }
    if (k === null) k = WXK.find(c => c !== prev && c !== nextFirst);
    L.push({ k, a: t0 + at, b: t0 + at + len }); at += len; n++;
  }
  if (WXS.cache.size > 8) WXS.cache.clear(); WXS.cache.set(b, L); return L;
}
function wxSpell(ms) {                                                                         // { k, a, b, prev, next } at shared time ms
  const b = Math.floor(ms / WXBLK), L = wxBlock(b); let j = L.length - 1; for (let i = 0; i < L.length; i++) if (ms < L[i].b) { j = i; break; }
  const s = L[j], pv = j ? L[j - 1] : wxBlock(b - 1)[wxBlock(b - 1).length - 1], nx = j < L.length - 1 ? L[j + 1] : wxBlock(b + 1)[0];
  return { k: s.k, a: s.a, b: s.b, prev: pv.k, next: nx.k };
}
function wxAt(ms) { return wxSpell(+ms || 0).k; }
function wxForce(k) { WXS.force = WXK.includes(k) ? k : null; WXS.forceT = 0; return WXS.force; }
const WXICON = {
  sun: '<svg viewBox="0 0 16 14" aria-hidden="true"><circle cx="8" cy="7" r="3.1" fill="#ffc44d"/><path d="M8 .6v2M8 11.4v2M1.6 7h2M12.4 7h2M3.5 2.5l1.4 1.4M11.1 10.1l1.4 1.4M3.5 11.5l1.4-1.4M11.1 3.9l1.4-1.4" stroke="#ffc44d" stroke-width="1.3" stroke-linecap="round"/></svg>',
  rain: '<svg viewBox="0 0 16 14" aria-hidden="true"><path d="M4 8.2h8.2a2.6 2.6 0 0 0 .2-5.2A3.6 3.6 0 0 0 5.6 3.4 2.4 2.4 0 0 0 4 8.2z" fill="#cfd8e2"/><path d="M5 10l-.8 2.6M8.2 10l-.8 2.6M11.4 10l-.8 2.6" stroke="#6fb8ff" stroke-width="1.4" stroke-linecap="round"/></svg>',
  fog: '<svg viewBox="0 0 16 14" aria-hidden="true"><path d="M2 4h12M1 7h11M4 10h11" stroke="#c9d0d8" stroke-width="1.6" stroke-linecap="round"/></svg>',
  storm: '<svg viewBox="0 0 16 14" aria-hidden="true"><path d="M4 7.6h8.2a2.6 2.6 0 0 0 .2-5.2A3.6 3.6 0 0 0 5.6 2.8 2.4 2.4 0 0 0 4 7.6z" fill="#8a94a3"/><path d="M8.6 6.6 6.4 10.2h2l-1.2 3.4 3.4-4.6H8.4l1.2-2.4z" fill="#ffe14d"/></svg>',
  heat: '<svg viewBox="0 0 16 14" aria-hidden="true"><circle cx="8" cy="5.4" r="3.4" fill="#ff8a3d"/><path d="M2 11.2q1.5-1.4 3 0t3 0 3 0 3 0" fill="none" stroke="#ff5a3d" stroke-width="1.4" stroke-linecap="round"/></svg>' };
const WXNAME = { sun: 'Sunny', rain: 'Rain', fog: 'Fog', storm: 'Storm', heat: 'Heat wave' };
const WXTOAST = { sun: 'The skies are clearing', rain: 'Rain rolling in: the roads are slippery', fog: 'Fog rolling in', storm: 'Storm warning: thunder and lightning', heat: 'Heat wave: scorching sun' };
{ const css = document.createElement('style'); css.id = 'wxCss';   /* the HUD icon sits in the top plate right after the clock; a fixed box so the plate never jumps */
  css.textContent = '#wxIc{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:16px;height:14px;margin-left:-4px}#wxIc svg{width:16px;height:14px;display:block}'
    + '.is-touch #wxIc{width:14px;height:12px;margin-left:-3px}.is-touch #wxIc svg{width:14px;height:12px}@media (max-width:640px) and (orientation:landscape){#wxIc{display:none}}';   /* the smallest phones: the toast still says it */
  document.head.appendChild(css);
  const ic = document.createElement('span'); ic.id = 'wxIc'; ic.setAttribute('role', 'img'); const ck = $('clock'); if (ck) ck.after(ic); }
/* rain: N streaks in a 56 x 34 x 56 m box that wraps round the camera, falling in the vertex shader (no per-frame buffer writes) */
{ const N = LOWPC ? 0 : LIGHT ? 500 : ULTRA ? 2600 : 2000;
  if (N) {
    const seed = new Float32Array(N * 12), cor = new Float32Array(N * 8), idx = new Uint16Array(N * 6);
    for (let i = 0; i < N; i++) { const s = [rnd2(i, 501), rnd2(i, 502), rnd2(i, 503)];
      for (let v = 0; v < 4; v++) { seed.set(s, i * 12 + v * 3); cor[i * 8 + v * 2] = v & 1 ? 1 : -1; cor[i * 8 + v * 2 + 1] = v < 2 ? 0 : 1; }
      idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(seed, 3)); g.setAttribute('aCorner', new T.BufferAttribute(cor, 2)); g.setIndex(new T.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false,
      uniforms: { uT: { value: 0 }, uA: { value: 0 }, uCol: { value: new T.Color(0.7, 0.74, 0.8) }, uWind: { value: new T.Vector2(1.2, 0.5) }, uLen: { value: 0.9 } },
      vertexShader: `uniform float uT, uA, uLen; uniform vec2 uWind; attribute vec2 aCorner; varying float vA;
        void main(){ const vec3 S=vec3(56.0,34.0,56.0); float sp=14.0+6.0*fract(position.x*91.7+position.z*13.1);
          vec3 p=position*S; p.y-=uT*sp; p.xz+=uWind*uT;
          vec3 w=mod(p-cameraPosition+S*0.5,S)-S*0.5+cameraPosition; vec3 d=normalize(vec3(uWind.x,-sp,uWind.y)); float dist=length(w-cameraPosition);
          vec3 sd=normalize(cross(d,normalize(cameraPosition-w)+vec3(0.0001)));
          w+=d*(aCorner.y-0.5)*uLen*(0.7+0.6*fract(position.y*37.3))+sd*aCorner.x*(0.012+dist*0.0016);
          vA=uA*(1.0-smoothstep(16.0,27.0,dist))*smoothstep(0.8,2.2,dist)*mix(1.0,0.25,aCorner.y);
          gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0); }`,
      fragmentShader: 'uniform vec3 uCol; varying float vA; void main(){ gl_FragColor=vec4(uCol,vA); }' });
    const r = new T.Mesh(g, m); r.frustumCulled = false; r.visible = false; r.renderOrder = 5; r.userData.n = N; r.userData.wx = 'rain'; scene.add(r); WXS.rain = r;
  }
  /* the lightning bolt: one jagged line far off, shown only for the moment of a flash */
  const bp = []; let x = 0, z = 0; for (let i = 0; i < 14; i++) { const y0 = 420 - i * 30, nx = x + (rnd2(i, 611) - 0.5) * 34, nz = z + (rnd2(i, 612) - 0.5) * 34; bp.push(x, y0, z, nx, y0 - 30, nz); x = nx; z = nz;
    if (i === 5 || i === 9) { bp.push(x, y0 - 30, z, x + (rnd2(i, 613) - 0.5) * 80, y0 - 90, z + (rnd2(i, 614) - 0.5) * 80); } }
  const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bp, 3));
  const b = new T.LineSegments(bg, new T.LineBasicMaterial({ color: 0xe8f0ff, fog: false, transparent: true, opacity: 1, depthWrite: false })); b.frustumCulled = false; b.visible = false; b.userData.wx = 'bolt'; scene.add(b); WXS.bolt = b;
}
const WXB = { near: scene.fog.near, far: scene.fog.far, rough: roadMat.roughness, env: roadMat.envMapIntensity, shin: roadMat.shininess, spec: roadMat.specular ? roadMat.specular.clone() : null,
  c: new T.Color(), g: new T.Color(), warm: new T.Color(1.0, 0.8, 0.58), flashC: new T.Color(0.82, 0.86, 1.0), sky: new T.Color() };
function wxOut() {                                                                             // 1 outdoors on Earth, 0 indoors / Moon / space / deep under water
  if (!(P.x > -12000 && P.x < 12000)) return 0; return 1 - sstep(250, MOON.ALT - 15, P.y);
}
function wxGrip() { return WXS.grip; }
function wxThunder(dist) {                                                                     // a low rumble arriving dist/340 s after the flash
  if (!AC || !soundOn || !noiseBuf) return; try {
    const t0 = AC.currentTime + Math.min(3.5, dist / 340), v = 0.5 * clamp(1 - dist / 1400, 0.15, 1) * WXS.out, src = AC.createBufferSource(); src.buffer = noiseBuf;
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = dist < 450 ? 420 : 170; const g = AC.createGain();
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(v, t0 + 0.06); g.gain.exponentialRampToValueAtTime(0.0008, t0 + 2.8);
    src.connect(f); f.connect(g); g.connect(master); src.start(t0, Math.random()); src.stop(t0 + 3);
  } catch (e) { /* audio is optional */ }
}
function wxFrame(dt) {
  const now = NET.now(), sp = wxSpell(now), V = WXS.V, S = WXS;
  /* the shared state for other systems */
  if (S.force) { S.forceT += dt; WX.k = S.force; WX.t = S.forceT; WX.left = Infinity; WX.next = S.force; WX.i = 1; }
  else { WX.k = sp.k; WX.t = (now - sp.a) / 1000; WX.left = (sp.b - now) / 1000; WX.next = sp.next; WX.i = sstep(0, WXF, WX.t) * sstep(0, WXF, WX.left); }
  /* the look: a weight per kind, cross-faded over a minute either side of each change */
  const tgt = { sun: 0, rain: 0, fog: 0, storm: 0, heat: 0 };
  if (S.force) tgt[S.force] = 1;
  else { const x = (now - sp.a) / 1000, y = (sp.b - now) / 1000, sx = sstep(-WXF / 2, WXF / 2, x), sy = sstep(-WXF / 2, WXF / 2, y); tgt[sp.k] += sx * sy; tgt[sp.prev] += 1 - sx; tgt[sp.next] += 1 - sy; }
  const kk = S.init ? 1 - Math.exp(-dt * (S.force ? 2.5 : 1.5)) : 1; for (const k of WXK) { V[k] += (tgt[k] - V[k]) * kk; if (Math.abs(tgt[k] - V[k]) < 0.004) V[k] = tgt[k]; } S.init = true;
  const O = wxOut(), uw = OC.uw || 0; S.out = O;
  const rainA = (0.6 * V.rain + V.storm) * O * (1 - uw), dark = (0.45 * V.rain + 0.75 * V.storm + 0.3 * V.fog) * O, fogA = V.fog * O, heat = V.heat * O;
  S.fogA = fogA; S.grip = P.x > -12000 && P.x < 12000 ? 1 - 0.10 * V.rain - 0.16 * V.storm : 1;
  S.wet += ((V.rain + V.storm > 0.4 ? 1 : 0) - S.wet) * (1 - Math.exp(-dt / (V.rain + V.storm > 0.4 ? 8 : 90)));   // roads soak in seconds and dry over a few minutes
  /* lightning: flashes on the shared clock, so a room sees the same ones */
  let fl = 0; if (V.storm * O > 0.2) { const s0 = Math.floor(now / 1000);
    for (let s = s0 - 1; s <= s0; s++) { if (rnd2(s, 777) > 0.13) continue; const at = s * 1000 + rnd2(s, 778) * 700, d = now - at; if (d < 0 || d > 900) continue;
      fl = Math.max(fl, Math.exp(-d / 70) + (d > 170 ? 0.7 * Math.exp(-(d - 170) / 110) : 0));
      if (s > S.fid || s < S.fid - 5) { S.fid = s; const a = rnd2(s, 779) * TAU, dist = 280 + rnd2(s, 780) * 900; S.bolt.position.set(camera.position.x + Math.cos(a) * dist, 0, camera.position.z + Math.sin(a) * dist); S.bolt.rotation.y = a; S.boltD = dist; wxThunder(dist); } } }
  fl = Math.min(1, fl) * V.storm * O; S.flash = fl; S.bolt.visible = fl > 0.25; if (S.bolt.visible) S.bolt.material.opacity = Math.min(1, fl * 1.4);
  /* fog distance and colour (absolute values from the base every frame; the ocean code overrides them under water, later in the frame) */
  const nearK = 1 - 0.6 * V.rain - 0.8 * V.storm - 0.97 * V.fog - 0.3 * V.heat, farK = 1 - 0.42 * V.rain - 0.55 * V.storm - 0.8 * V.fog - 0.12 * V.heat;
  scene.fog.near = mix(WXB.near, WXB.near * Math.max(0.02, nearK), O); scene.fog.far = mix(WXB.far, WXB.far * Math.max(0.15, farK), O);
  const fc = scene.fog.color, L = fc.r * 0.3 + fc.g * 0.59 + fc.b * 0.11, grey = (0.7 * V.rain + 0.85 * V.storm + 0.9 * V.fog) * O, gk = 1 + 0.18 * V.fog - 0.28 * V.rain - 0.58 * V.storm;
  WXB.g.setRGB(L * gk * 0.97, L * gk, L * gk * 1.04); fc.lerp(WXB.g, Math.min(1, grey)); WXB.c.copy(WXB.warm).multiplyScalar(L * 1.08); fc.lerp(WXB.c, 0.55 * heat);
  /* the sky: more cloud, greyer, the horizon into the fog */
  skyU.uCover.value -= (0.5 * V.rain + 0.62 * V.storm + 0.3 * V.fog) * O; skyU.uCover.value += 0.25 * heat;
  skyU.uZen.value.lerp(fc, Math.min(1, (0.55 * V.rain + 0.75 * V.storm + 0.92 * V.fog) * O)); skyU.uHor.value.lerp(fc, Math.min(1, grey));
  skyU.uLit.value.multiplyScalar(1 - 0.35 * dark); skyU.uShade.value.multiplyScalar(1 - 0.45 * dark); skyU.uSunCol.value.multiplyScalar(1 - 0.6 * dark);
  WXB.sky.copy(WXB.warm).multiplyScalar(0.55 + 0.45 * (1 - night)); skyU.uHor.value.lerp(WXB.sky, 0.6 * heat); skyU.uZen.value.lerp(WXB.sky, 0.32 * heat);
  if (fl > 0) { skyU.uZen.value.lerp(WXB.flashC, fl * 0.6); skyU.uHor.value.lerp(WXB.flashC, fl * 0.5); skyU.uLit.value.lerp(WXB.flashC, fl * 0.7); fc.lerp(WXB.flashC, fl * 0.35); }
  renderer.setClearColor(fc);
  /* light: overcast dims the sun, heat warms it, a flash pops the ambient light */
  sun.intensity *= 1 - (0.6 * V.rain + 0.85 * V.storm + 0.6 * V.fog) * O; sun.intensity *= 1 + 0.12 * heat; sun.color.lerp(WXB.warm, 0.6 * heat);
  hemi.intensity *= 1 - (0.18 * V.rain + 0.35 * V.storm) * O; hemi.color.lerp(WXB.warm, 0.55 * heat);
  if (fl > 0) { hemi.intensity += fl * 1.4; hemi.color.lerp(WXB.flashC, fl); }
  /* wet roads: uniforms only (colour, roughness or shininess), never a rebuild */
  const wet = S.wet * O;
  roadMat.color.setScalar(1 - 0.38 * wet); lineMat.color.setScalar(1 - 0.18 * wet); terrainMat.color.setScalar(1 - 0.1 * wet);
  if (ULTRA) { roadMat.roughness = WXB.rough - 0.22 * wet; roadMat.envMapIntensity = WXB.env + 0.12 * wet; }
  else if (WXB.spec) { roadMat.shininess = WXB.shin + 46 * wet; roadMat.specular.copy(WXB.spec).addScalar(0.22 * wet); }
  /* the rain streaks */
  const R = S.rain; if (R) { const on = rainA > 0.02 && camera.position.y > -0.3; R.visible = on;
    if (on) { const u = R.material.uniforms; S.rainT = (S.rainT + dt) % 600; u.uT.value = S.rainT; u.uA.value = 0.15 + 0.2 * Math.min(1, rainA);
      u.uWind.value.set(1.2 + 3.5 * V.storm, 0.5 + 1.5 * V.storm); const lit = 0.22 + 0.78 * (1 - night); u.uCol.value.setRGB(0.66 * lit, 0.7 * lit, 0.76 * lit).lerp(WXB.flashC, fl);
      R.geometry.setDrawRange(0, Math.ceil(R.userData.n * Math.min(1, rainA)) * 6); } }
  /* the patter of rain: a quiet high hiss from the game's noise buffer */
  if (AC && noiseBuf) { if (!S.snd) { try { const src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true; const f = AC.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2600; const g = AC.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(master); src.start(); S.snd = g; } catch (e) { S.snd = { gain: null }; } }
    if (S.snd.gain) S.snd.gain.setTargetAtTime(started ? 0.05 * Math.min(1, rainA) : 0, AC.currentTime, 0.4); }
  /* HUD: the icon, and a toast when the weather changes */
  if (S.hudK !== WX.k) { S.hudK = WX.k; const ic = $('wxIc'); if (ic) { ic.innerHTML = WXICON[WX.k]; ic.title = 'Weather: ' + WXNAME[WX.k]; ic.setAttribute('aria-label', 'Weather: ' + WXNAME[WX.k]); } }
  if (S.last !== WX.k) { if (S.last && started) toast(WXTOAST[WX.k]); S.last = WX.k; }
}
{ const _us = updateSky; updateSky = function (dt, brake) { _us(dt, brake); try { wxFrame(dt); } catch (e) { WXS.errs = (WXS.errs || 0) + 1; if (WXS.errs < 4) console.error('weather', e); } }; }
{ const _sp = stepPlayer; stepPlayer = function (dt) {                                      /* rain and storms: a little less tyre grip on wheels */
  const c = CAR, f = WXS.grip; if (f >= 1 || !c || c.foot || c.boat || c.sub || c.ufo || c.heli || c.plane) return _sp(dt);
  const g = c.grip, w = g * f; c.grip = w; try { return _sp(dt); } finally { if (c.grip === w) c.grip = g; } }; }
{ const _up = updatePlaces; updatePlaces = function (dt) {                                  /* fog: the minimap's outer ring greys out */
  const p0 = placeT; _up(dt); const a = WXS.fogA; if (!(a > 0.05) || placeT !== 0.15 || (p0 === 0.15 && dt < 0.15) || !started) return;
  const c = mini.width / 2, gr = miniG.createRadialGradient(c, c, c * 0.42, c, c, c); gr.addColorStop(0, 'rgba(196,202,208,0)'); gr.addColorStop(1, 'rgba(196,202,208,' + (0.92 * a).toFixed(2) + ')');
  miniG.save(); miniG.setTransform(1, 0, 0, 1, 0, 0); miniG.beginPath(); miniG.arc(c, c, c - 1, 0, TAU); miniG.clip(); miniG.fillStyle = gr; miniG.fillRect(0, 0, mini.width, mini.height); miniG.restore(); }; }
{ const _nu = netUpdate; netUpdate = function (dt) {                                        /* fog: nametags show over a shorter range */
  _nu(dt); const a = WXS.fogA; if (!(a > 0.05)) return; const R2 = Math.pow(mix(1400, 520, a), 2);
  for (const r of NET.rem.values()) if (r.tag && r.tag.visible && r.pos && r.pos.distanceToSquared(playerMesh.position) > R2) r.tag.visible = false; }; }
window.__wx = { WX, wxAt, wxForce, wxSpell, S: WXS, K: WXK, R: rnd2 };
