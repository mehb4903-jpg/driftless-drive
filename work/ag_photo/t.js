// photo save: no viewer -> download link path ('Saved'); viewer without downloads -> long-press hint; viewer with downloads -> save() called
const H = require('../ag_jet/h.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch(); const p = await H.page(br, { room: 'ph' }); await H.start(p);
  const px = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==';
  const press = (mode) => p.evaluate(async ([mode, px]) => { const D = window.__drive; localStorage.setItem('dd-photos', JSON.stringify([{ u: px, w: 'Solo' }]));
    let saved = null; if (mode === 'none') delete window.claude; else window.claude = { use: n => Promise.resolve(mode === 'dl' && n === 'downloads' ? { save: o => { saved = o; return Promise.resolve(); } } : null) };
    const def = Object.values(D.SHOPDEF).find(d => d.id === 'photo'); const row = D.shopStock(def, 'Album')[0]; row.buy(); await new Promise(r => setTimeout(r, 400));
    return { t: document.getElementById('toast') ? document.getElementById('toast').textContent : '', saved: saved && { f: saved.filename, b: saved.data && saved.data.size } }; }, [mode, px]);
  let r = await press('none'); ok(/Saved/.test(r.t), 'outside the viewer: plain download link ' + JSON.stringify(r));
  r = await press('off'); ok(/long-press/.test(r.t), 'viewer without downloads: hint ' + JSON.stringify(r));
  r = await press('dl'); ok(r.saved && r.saved.f === 'photo-1.jpg' && r.saved.b > 0 && /Saved/.test(r.t), 'viewer with downloads: save() gets the jpg ' + JSON.stringify(r));
  ok(p.errs.length === 0, 'no page errors ' + JSON.stringify(p.errs.slice(0, 2))); await br.close(); H.done(); })();
