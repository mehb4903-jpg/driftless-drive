// two tabs (one browser profile, shared localStorage): both stand at the stand with the same income showing; one collects; the other pays nothing,
// even with its stale view; ownership bought in one tab shows in the other; a sale pays once across tabs
const H = require('./bh.js'), ok = H.ok, HR = H.HR;
(async () => { const br = await H.chromium.launch(); const A = await H.open(br); const ctx = A.context();
  await H.setCash(A, 100000); const tb = await H.now(A); await A.evaluate(() => window.__biz.bzBuy('dog_look'));
  const B = await H.pageIn(ctx); await H.boot(B, tb + 2 * HR); await H.setT(A, tb + 2 * HR); await H.tick(A, 2);
  ok(await B.evaluate(() => !!window.__biz.bzState().o.dog_look), 'tab B sees the stand bought in tab A');
  for (const p of [A, B]) { await H.foot(p); await H.atBiz(p, 'dog_look'); }
  await H.setT(A, tb + 2 * HR + 5000); await H.setT(B, tb + 2 * HR + 5000);
  const pa = await H.pend(A, 'dog_look'), pb = await H.pend(B, 'dog_look'); ok(pa > 0 && pa === pb, 'both tabs show the same pending income: ' + pa, [pa, pb]);
  const pr = await B.evaluate(() => document.getElementById('bzP').textContent); ok(/Collect/.test(pr), 'tab B shows the Collect prompt', pr);
  const ca = await H.cash(A); const got = await A.evaluate(() => window.__biz.bzCollect('dog_look')); ok(got === pa && (await H.cash(A)) === ca + pa, 'tab A collects ' + got);
  const cash1 = await A.evaluate(() => localStorage.getItem('dd-cash'));
  const gb = await B.evaluate(() => window.__biz.bzCollect('dog_look')); await H.key(B, 'KeyF'); await H.tick(B, 2); const gb2 = await B.evaluate(() => window.__biz.bzCollect('dog_look'));
  ok(gb === 0 && gb2 === 0 && (await B.evaluate(() => localStorage.getItem('dd-cash'))) === cash1, 'tab B pays nothing (API, F, again) and dd-cash is untouched', [gb, gb2, cash1]);
  ok((await H.pend(B, 'dog_look')) === 0, 'tab B now shows nothing pending');
  await H.reload(B, tb + 2 * HR + 6000); ok((await H.cash(B)) === +cash1, 'tab B reloaded: the cash from tab A, once', [await H.cash(B), cash1]);
  // a sale in tab B: tab A cannot sell it again
  await H.setCash(B, await H.cash(B)); const sb = await B.evaluate(() => window.__biz.bzSell('dog_look')); const sa = await A.evaluate(() => window.__biz.bzSell('dog_look'));
  ok(sb === 3000 && sa === 0, 'sold in tab B for $3,000; tab A cannot sell it again', [sb, sa]);
  // the same collect id written by an older copy of the save cannot pay: put back the old local record (a restored backup) with its id already paid
  await A.evaluate(() => window.__biz.bzBuy('dog_look')); await H.setT(A, tb + 5 * HR); await H.foot(A); await H.atBiz(A, 'dog_look');
  const old = await A.evaluate(() => localStorage.getItem('dd-bizc')); await H.setT(A, tb + 7 * HR); const g1 = await A.evaluate(() => window.__biz.bzCollect('dog_look'));
  await A.evaluate(o => { const L = JSON.parse(o), now = JSON.parse(localStorage.getItem('dd-bizc')); L.paid = now.paid; localStorage.setItem('dd-bizc', JSON.stringify(L)); }, old);
  const g2 = await A.evaluate(() => window.__biz.bzCollect('dog_look')); ok(g1 > 0 && g2 === 0, 'a collect id already paid never pays again (old clock put back): ' + g1 + ', then ' + g2, [g1, g2]);
  ok(A.errs.length === 0 && B.errs.length === 0, 'no page errors', A.errs.concat(B.errs).slice(0, 3)); await br.close(); H.done(); })();
