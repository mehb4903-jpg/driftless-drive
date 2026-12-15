// uiprobe.js - phone/tablet/desktop overlap probe for Rampage Road panels.
// Usage: FILE=/abs/path/index.html TAG=before|after [VIEWS=portrait,land] [SHOTS=1] node uiprobe.js
// Prints one line per failure and a total; writes <TAG>.txt and <TAG>-<view>-<state>.png next to this script.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const FILE = process.env.FILE; if (!FILE) { console.error('set FILE'); process.exit(2); }
const SRC = fs.readFileSync(FILE, 'utf8');
const TAG = process.env.TAG || 'run', OUT = __dirname, SHOTS = process.env.SHOTS !== '0';
const ALLV = [
  { n: 'portrait', w: 390, h: 844, touch: true },
  { n: 'land', w: 844, h: 390, touch: true },
  { n: 'small', w: 360, h: 640, touch: true },
  { n: 'tablet', w: 820, h: 1180, touch: true },
  { n: 'desk', w: 1366, h: 768, touch: false },
];
const VIEWS = process.env.VIEWS ? ALLV.filter(v => process.env.VIEWS.split(',').includes(v.n)) : ALLV;
// the mind-control HUD's CSS is injected lazily by a function the test hooks do not expose: copy it from the page source verbatim
const mcCss = (() => { const m = SRC.match(/function mcHudEl\(\) \{[\s\S]*?st\.textContent = ([\s\S]*?);\n\s*document\.head\.appendChild\(st\)/); return m ? eval(m[1]) : ''; })();

// state: open (page fn source), close, panel selector (the thing that must be visible), kind: dock|modal|hud|none|place, touchOnly/deskOnly
const STATES = [
  { n: 'none', kind: 'none', open: `()=>{}`, close: `()=>{}` },
  { n: 'cas_bj', kind: 'dock', sel: '#cas', open: `()=>{const D=__drive;const T=D.CAS.T.find(t=>t.L.g==='bj');D.casSit(T,0);}`, close: `()=>__drive.casLeave()` },
  { n: 'cas_rl', kind: 'dock', sel: '#cas', open: `()=>{const D=__drive;const T=D.CAS.T.find(t=>t.L.g==='rl');D.casSit(T,0);}`, close: `()=>__drive.casLeave()` },
  { n: 'cas_pk', kind: 'dock', sel: '#cas', open: `()=>{const D=__drive;const T=D.CAS.T.find(t=>t.L.g==='pk');if(T)D.casSit(T,0);}`, close: `()=>__drive.casLeave()` },
  { n: 'cas_bc', kind: 'dock', sel: '#cas', open: `()=>{const D=__drive;const T=D.CAS.T.find(t=>t.L.g==='bc');if(T)D.casSit(T,0);}`, close: `()=>__drive.casLeave()` },
  { n: 'shop', kind: 'dock', sel: '#shop .sm', open: `()=>{const D=__drive;D.openShop(D.SHOPS[0]);}`, close: `()=>__drive.closeShop()` },
  { n: 'shop_item', kind: 'dock', sel: '#shop .sm', open: `()=>{const D=__drive;D.openShop(D.SHOPS[D.SHOPS.length-1]);D.shopPick();D.shopPick();}`, close: `()=>__drive.closeShop()` },
  { n: 'hack', kind: 'modal', sel: '#hack .hk', cancel: '#uiHkX', open: `()=>{const D=__drive;Object.assign(D.HACK,{on:true,kind:'atm',atm:D.ATMS[0],code:'123',guess:'',pend:0,tries:0,t:35});document.getElementById('hack').hidden=false;}`, close: `()=>{__drive.HACK.on=false;document.getElementById('hack').hidden=true;}` },
  { n: 'mine', kind: 'dock', sel: '#mineUI', cancel: '#uiMnX', open: `()=>{const D=__drive;D.MINE.carry=0;D.mineStart(D.ORES[0]||{});}`, close: `()=>{__drive.MINE.game=null;document.getElementById('mineUI').hidden=true;}` },
  { n: 'atk', kind: 'dock', sel: '#atkUI', cancel: '#uiAkX', open: `()=>{const D=__drive;D.ATK.act='crack';D.atkKey();}`, close: `()=>__drive.atkCancel()` },
  { n: 'orb', kind: 'modal', sel: '#orb', open: `()=>{const D=__drive;D.SAT.own=true;D.orbOpen();}`, close: `()=>{__drive.ORB.on=false;document.getElementById('orb').hidden=true;}` },
  { n: 'map', kind: 'modal', sel: '#map', open: `()=>__drive.toggleMap(true)`, close: `()=>__drive.toggleMap(false)` },
  { n: 'travel', kind: 'modal', sel: '#travel .tvin', open: `()=>document.getElementById('bTravel').click()`, close: `()=>{const t=document.getElementById('travel');if(!t.hidden)document.getElementById('bTravel').click();}` },
  { n: 'menu', kind: 'menu', sel: '#tMenu', touchOnly: true, open: `()=>document.getElementById('bMenu').click()`, close: `()=>{if(document.getElementById('tools').classList.contains('open'))document.getElementById('bMenu').click();}` },
  { n: 'tv', kind: 'dock', sel: '#tvRemote', open: `()=>{document.getElementById('tvRemote').hidden=false;}`, close: `()=>{document.getElementById('tvRemote').hidden=true;}` },
  { n: 'morph', kind: 'modal', sel: '#morph .mmIn', open: `()=>{const D=__drive;const i=D.CARS.findIndex(c=>c.id==='copycat');D.setCar(i);D.getOut&&0;D.morphOpen(true);}`, close: `()=>{__drive.morphOpen(false);__drive.getOut(true);}` },
  { n: 'place', kind: 'place', sel: '#plBar', open: `()=>{document.getElementById('plBar').hidden=false;document.getElementById('plT').textContent='Sofa';}`, close: `()=>{document.getElementById('plBar').hidden=true;}` },
  { n: 'bag', kind: 'hud', sel: '#wbar', touchOnly: true, open: `()=>{const b=document.getElementById('bagBtn');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));b.click();}`, close: `()=>{const b=document.getElementById('bagBtn');if(b.getAttribute('aria-expanded')==='true'){b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true}));b.click();}if(b.getAttribute('aria-expanded')==='true')throw new Error('bag did not close');}` },
  { n: 'ven', kind: 'game', sel: '#venGame', open: `()=>{const D=__drive;D.WANTED.lv=3;D.venStart({id:'club'});}`, close: `()=>{try{__drive.venEnd(false);}catch(e){}const g=document.getElementById('venGame');if(g)g.hidden=true;}` },
  { n: 'ocean', kind: 'hud', sel: '#ocHud', open: `()=>{document.getElementById('ocHud').hidden=false;const a=document.getElementById('ocAct');a.hidden=false;a.textContent='Take the speedboat';}`, close: `()=>{document.getElementById('ocHud').hidden=true;document.getElementById('ocAct').hidden=true;}` },
  { n: 'mc', kind: 'hud', sel: '#mcHud', open: `()=>{let h=document.getElementById('mcHud');h.hidden=false;h.textContent='MIND LINK · SECURITY GUARD · 12 s · fire again to let go';}`, close: `()=>{document.getElementById('mcHud').hidden=true;}` },
  { n: 'mclock', kind: 'overlay', sel: '#mcLock', open: `()=>{const l=document.getElementById('mcLock');l.hidden=false;l.firstChild.children[0].textContent='MIND CONTROLLED · 9 s';l.firstChild.children[1].textContent='Somebody is driving you. Hang on';}`, close: `()=>{document.getElementById('mcLock').hidden=true;}` },
  { n: 'sub', kind: 'sub', touchOnly: true, open: `()=>{const D=__drive;D.subEnter();for(let i=0;i<4;i++)D.tick(1/60);}`, close: `()=>{}` },
  { n: 'sub_map', kind: 'modal', sel: '#map', touchOnly: true, open: `()=>__drive.toggleMap(true)`, close: `()=>__drive.toggleMap(false)` },
];
const ONLY = process.env.STATES ? process.env.STATES.split(',') : null;

const measure = `(st) => {
  const vw = innerWidth, vh = innerHeight, touch = document.documentElement.classList.contains('is-touch');
  const vis = el => { if (!el) return null; if (el.checkVisibility && !el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true })) return null; const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return null; return r; };
  const q = s => document.querySelector(s);
  const ov = (a, b, pad) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > (pad||1) && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > (pad||1);
  const fails = [];
  const F = m => fails.push(m);
  // key HUD
  const key = touch ? { minimap: '#mini', health: '#vit', fps: '#fps', plate: '#mainPlate', menu: '#bMenu' } : { minimap: '#mini', health: '#hp', fps: '#fps', plate: '#mainPlate', tools: '#tools' };
  const K = {}; for (const k in key) K[k] = vis(q(key[k]));
  // touch controls (visible = in the way)
  const ctl = [...document.querySelectorAll('#stick,#pad button,#qbar,#tExit,#tMorph,#drillB,#shopP,#casP,#atmP,#gateP,#safeP,#homeP,#moonP,#atkP,#venP,#camP')].filter(e => vis(e) && getComputedStyle(e).opacity > 0.05);
  if (st.n === 'none' && !__drive.foot()) F('not on foot');
  if (st.kind === 'sub' || st.kind === 'game') { const cs = ctl.concat([...document.querySelectorAll('.speed,#venGame button')].filter(e => vis(e)));
    if (st.kind === 'sub') for (const id of ['tSR', 'tSD', 'tSN']) { const r = vis(q('#' + id)); if (!r) F('sub button #' + id + ' not visible'); else { if (Math.min(r.width, r.height) < 39.5) F('sub button #' + id + ' small ' + Math.round(r.width)); if (r.left < 0 || r.right > vw || r.top < 0 || r.bottom > vh) F('sub button #' + id + ' offscreen'); } }
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) { if (cs[i].contains(cs[j]) || cs[j].contains(cs[i])) continue; if (ov(vis(cs[i]), vis(cs[j]), 2)) F('controls overlap #' + (cs[i].id || cs[i].className) + '/#' + (cs[j].id || cs[j].className || cs[j].textContent)); } }
  if (st.n === 'none') { for (const k in K) if (!K[k]) F('keyHUD ' + k + ' not visible in plain state'); }
  const pel = st.sel ? q(st.sel) : null, P = vis(pel);
  if (st.sel && !P) { F('panel ' + st.sel + ' did not open'); return fails; }
  if (P) {
    if (P.left < -1 || P.top < -1 || P.right > vw + 1 || P.bottom > vh + 1) F('offscreen ' + st.sel + ' ' + [P.left, P.top, P.right, P.bottom].map(Math.round).join(','));
    if (st.kind === 'dock' || st.kind === 'place' || st.kind === 'hud') for (const k in K) if (ov(P, K[k], 2)) F('overlap ' + st.sel + ' vs ' + k);
    if (touch && st.kind !== 'none' && st.kind !== 'place' && st.kind !== 'hud' && st.kind !== 'overlay' && st.kind !== 'menu' && st.kind !== 'game') for (const c of ctl) F('touchctl visible: #' + (c.id || c.parentNode.id + ' ' + c.textContent));
    if (touch && (st.kind === 'dock' || st.kind === 'place' || st.kind === 'menu')) for (const c of ctl) { if (ov(P, vis(c), 2)) F('panel over control #' + (c.id || c.textContent)); }
    if (touch && st.kind === 'place') { const wb = vis(q('#wbar')), qb = vis(q('#qbar')); if (wb) F('wbar visible while placing'); if (qb && ov(P, qb)) F('qbar over plBar'); }
    if (!touch && st.kind !== 'none' && st.kind !== 'hud' && st.kind !== 'overlay') { const wb = vis(q('#wbar')); if (wb && ov(P, wb)) F('wbar overlaps panel'); if (wb && st.n.startsWith('cas')) F('wbar visible while seated'); }
    // tap targets (touch): every visible button inside the panel
    if (touch) { const scrollable = pel.scrollHeight > pel.clientHeight + 2;
      for (const b of pel.querySelectorAll('button,input[type=range]')) { const r = vis(b); if (!r) continue; if (b.closest('.mmGrid')) continue;
        const min = b.type === 'range' ? 28 : 34; if (Math.min(r.width, r.height) < min - 0.5) F('small target ' + (b.id || b.textContent.trim().slice(0, 12)) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
        if (!scrollable && (r.left < -1 || r.right > vw + 1 || r.bottom > vh + 1 || r.top < -1)) F('button offscreen ' + (b.id || b.textContent.trim().slice(0, 12))); }
      // a way out: modal/dock panels need a visible close / cancel button of >= 40 px
      const closeSel = { cas: '#cmX', shop: '#smX', hack: '#uiHkX', mine: '#uiMnX', atk: '#uiAkX', orb: '#orbX', map: '#mapX', travel: '#tvClose', tv: '#tvUp', morph: '#mmX', place: '#plX' };
      const cs = closeSel[st.n.split('_')[0]]; if (cs) { const c = vis(q(cs)); if (!c) F('no close button ' + cs); else { if (Math.min(c.width, c.height) < 39.5) F('close ' + cs + ' too small ' + Math.round(c.width) + 'x' + Math.round(c.height)); if (c.right > vw + 1 || c.bottom > vh + 1 || c.left < -1 || c.top < -1) F('close ' + cs + ' offscreen'); } }
    }
  }
  // key HUD vs each other HUD element that this state shows
  if (st.kind === 'none' || st.kind === 'hud') { const ks = Object.keys(K); for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) if (ov(K[ks[i]], K[ks[j]], 2)) F('keyHUD overlap ' + ks[i] + '/' + ks[j]); }
  if (st.n === 'ocean') { const a = vis(q('#ocAct')); for (const k in K) if (ov(a, K[k], 2)) F('overlap #ocAct vs ' + k); for (const s of ['#ocHud', '#atkHud', '#heist', '#venHud', '#wanted']) if (ov(a, vis(q(s)), 2)) F('overlap #ocAct vs ' + s); }
  if (st.n === 'mc') { const a = vis(q('#mcHud')); for (const s of ['#atkHud', '#heist', '#venHud', '#wanted']) if (ov(a, vis(q(s)), 2)) F('overlap #mcHud vs ' + s); }
  // toast on top of everything: show one, sample its centre and a few points
  const t = q('#toast'); t.textContent = 'Toast test'; t.style.opacity = 1; const pe = t.style.pointerEvents; t.style.pointerEvents = 'auto';
  const tr = t.getBoundingClientRect(); let top = true;
  for (const fx of [0.2, 0.5, 0.8]) { const e = document.elementFromPoint(tr.left + tr.width * fx, tr.top + tr.height / 2); if (!(e && (e === t || t.contains(e)))) { top = false; F('toast under ' + (e ? (e.id ? '#' + e.id : e.tagName + '.' + e.className) : 'nothing')); break; } }
  t.style.pointerEvents = pe; t.style.opacity = 0;
  if (tr.right > vw + 1 || tr.left < -1) F('toast offscreen');
  return fails;
}`;

(async () => {
  const browser = await chromium.launch();
  const lines = []; let total = 0; const pageErrs = [];
  for (const V of VIEWS) {
    const ctx = await browser.newContext({ viewport: { width: V.w, height: V.h }, hasTouch: V.touch, isMobile: V.touch, deviceScaleFactor: 1 });
    const p = await ctx.newPage(); p.setDefaultTimeout(90000);
    p.on('pageerror', e => pageErrs.push(V.n + ': ' + e.message));
    await p.goto('file://' + FILE);
    await p.waitForFunction(() => window.__drive && document.getElementById('go'), null, { timeout: 120000 });
    await p.evaluate(t => { __drive.setTouchMode(t, true); }, V.touch);
    await p.evaluate(() => document.getElementById('go').click());
    await p.waitForFunction(() => !document.getElementById('hud').hidden, null, { timeout: 120000 });
    await p.waitForTimeout(1500);
    await p.evaluate(css => { const D = __drive; D.DTMAX.paused = true; try { if (!D.foot()) D.getOut(true); } catch (e) {}
      for (let i = 0; i < 3; i++) D.tick(1 / 60);
      document.getElementById('fps').textContent = '60 FPS · Ultra';
      // mind-control HUD elements exactly as the game builds them
      if (!document.getElementById('mcHud')) { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
        const h = document.createElement('div'); h.id = 'mcHud'; h.hidden = true; document.body.appendChild(h);
        const l = document.createElement('div'); l.id = 'mcLock'; l.hidden = true; const b = document.createElement('b'); b.append(document.createElement('span'), document.createElement('small')); l.appendChild(b); document.body.appendChild(l); }
    }, mcCss);
    const isT = await p.evaluate(() => __drive.isTouch()); if (isT !== V.touch) { lines.push(V.n + ' touch mode mismatch'); total++; }
    for (const S of STATES) {
      if (ONLY && !ONLY.includes(S.n)) continue;
      if (S.touchOnly && !V.touch) continue;
      let f;
      try {
        await p.evaluate('(' + S.open + ')()');
        await p.waitForTimeout(400);
        f = await p.evaluate('(' + measure + ')(' + JSON.stringify(S) + ')');
        if (SHOTS) await p.screenshot({ path: path.join(OUT, 'shots', TAG + '-' + V.n + '-' + S.n + '.png') });
      } catch (e) { f = ['probe error ' + e.message.split('\n')[0]]; }
      try { await p.evaluate('(' + S.close + ')()'); } catch (e) { f.push('close error ' + e.message.split('\n')[0]); }
      await p.waitForTimeout(250);
      for (const m of f) lines.push(V.n + ' ' + S.n + ': ' + m); total += f.length;
      process.stdout.write(V.n + ' ' + S.n + ' ' + f.length + '\n');
    }
    await ctx.close();
  }
  await browser.close();
  for (const e of pageErrs) lines.push('PAGEERROR ' + e);
  lines.push('TOTAL FAILURES ' + total + (pageErrs.length ? ' (+' + pageErrs.length + ' page errors)' : ''));
  const txt = lines.join('\n') + '\n'; fs.writeFileSync(path.join(OUT, TAG + '.txt'), txt); console.log(txt);
})();
