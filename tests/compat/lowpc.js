// Ultralight / LOWPC: dd-gfx=light puts html.lite on, caps the pixel ratio (prCap 1), the Graphics button names it; the app UA defaults to light.
const { ck, newCtx, load, main, sleep, devices } = require('./common');
main(async b => {
  for (const [mode, opts, init] of [['desk-light', { viewport: { width: 1280, height: 720 } }, 'light'], ['app-default', { ...devices['Pixel 7'], userAgent: devices['Pixel 7'].userAgent + ' DriftlessDriveApp' }, 'none']]) {
    const ctx = await newCtx(b, opts); await ctx.addInitScript(q => { try { if (q !== 'none') localStorage.setItem('dd-gfx', q); } catch (e) {} }, init);
    const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await load(p, { touch: mode === 'app-default', ctx, wait: 4000 });
    const st = await p.evaluate(() => ({ gfx: __drive.GFXQ ? __drive.GFXQ() : null, lite: document.documentElement.classList.contains('lite'), pr: __drive.prCap(), btn: (document.getElementById('bGfx') || {}).textContent }));
    ck(mode + ': Ultralight on (html.lite, gfx light)', st.lite && st.gfx === 'light', st);
    ck(mode + ': pixel ratio capped (1x on a PC, up to 1.5x on a phone)', st.pr <= (mode === 'app-default' ? 1.5 : 1), st);
    ck(mode + ': Graphics button says Ultralight', /ultralight/i.test(st.btn || ''), st);
    ck(mode + ': no page errors', errs.length === 0, errs); await ctx.close();
  }
});
