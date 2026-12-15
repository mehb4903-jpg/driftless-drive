// Check 2: mixed versions in one room. A = the merged page (FILE), B = v126.html (no food truck: CARS has no 'ftruck').
// A buys the truck, drives it (presence c = 'ftruck', ftk = paint/serving/prop) and serves. B must not error and must draw A (v126's netBuild
// falls back to CARS[1] for an unknown car id). A third page C on the merged build checks that new clients still see the dressed truck.
const H = require('./ih.js'), ok = H.ok;
(async () => { const br = await H.chromium.launch();
  const A = await H.page(br, { room: 'pa' }), B = await H.page(br, { room: 'pb', file: H.V126 }), C = await H.page(br, { room: 'pc' });
  const P = [['pa', A], ['pb', B], ['pc', C]];
  for (const [, p] of P) await H.start(p);
  ok(await B.evaluate(() => !window.__truck && !window.__biz && !window.__drive.CARS.some(c => c.id === 'ftruck')), 'B is the old client: no truck block, no ftruck car');
  const sync = async () => { const pr = await Promise.all(P.map(([, p]) => p.evaluate(() => window.__myPres)));
    await Promise.all(P.map(([t, p]) => p.evaluate(([me, all, vt]) => { for (const [tag, pres] of all) if (tag !== me && pres) window.__peers[tag] = { peer: tag, sameTab: false, kind: 'viewer', presence: pres, updatedAt: window.__vt }; }, [t, P.map(([tg], i) => [tg, pr[i]])]))); };
  const step = async n => { for (let i = 0; i < n; i++) { await Promise.all(P.map(([, p]) => H.tick(p, 1))); await sync(); } };
  await H.wipe(A); await H.setCash(A, 200000); await A.evaluate(() => window.__truck.ftBuy()); await A.waitForFunction(() => window.__truck.FTL.held, null, { timeout: 5000 });
  await A.evaluate(() => { window.__truck.ftPaint('#2f6fd1'); window.__truck.ftProp(1); window.__truck.ftRestock(0); });
  await A.evaluate(() => { const D = window.__drive; if (D.foot()) D.getIn && D.getIn(); window.__truck.ftDriveIt(); }); await H.tick(A, 3);
  const X = -600, Z = -240; await H.at(A, X, Z, 0); await H.at(B, X + 10, Z + 25, 0); await H.at(C, X - 10, Z + 25, 0); await step(12);
  const remA = p => p.evaluate(() => { const D = window.__drive, r = [...D.NET.rem.values()].find(q => q.pres && q.pres.c === 'ftruck'); if (!r) return null; const u = r.mesh && r.mesh.userData || {};
    let vis = false; if (r.mesh) { vis = r.mesh.visible; } return { carId: r.carId, car: r.car && r.car.id, mesh: !!r.mesh, vis, x: Math.round(r.pos.x), z: Math.round(r.pos.z), ftk: r.pres.ftk, col: u.ftCol || null, deco: !!u.ftDeco, srv: !!(u.ftSrv && u.ftSrv.visible) }; });
  let pr = await A.evaluate(() => window.__myPres); ok(pr.c === 'ftruck' && /^[0-9a-f]{6}[01][0-4]$/.test(pr.ftk), 'A in the truck: presence c=ftruck, ftk=' + pr.ftk, { c: pr.c, ftk: pr.ftk });
  let rb = await remA(B); ok(rb && rb.mesh && rb.vis && rb.car === 'coupe' && Math.abs(rb.x - X) < 3 && Math.abs(rb.z - Z) < 3, 'v126 draws A in its fallback car (CARS[1] = ' + (rb && rb.car) + ') at A\'s spot', rb);
  let rc = await remA(C); ok(rc && rc.car === 'ftruck' && rc.col === '#2f6fd1' && rc.deco, 'a merged client sees the dressed truck', rc);
  ok(await A.evaluate(() => window.__truck.ftServe(true)), 'A opens the serving window'); await H.tick(A, 30 * 60); await step(6);
  const till = await A.evaluate(() => window.__truck.ftTill()); rb = await remA(B); rc = await remA(C);
  ok(till > 0 && rb && rb.vis && rc && rc.srv, 'A serves (till ' + till + '): v126 still draws A, the merged client sees the open hatch', [rb, rc]);
  await H.shot(B, 'mp-v126-sees-truck.png'); await H.shot(C, 'mp-m127-sees-truck.png');
  // A drives off, gets out, gets back in: v126 rebuilds the model each time without errors
  await A.evaluate(() => window.__truck.ftServe(false)); await A.evaluate(() => { const D = window.__drive; D.P.vx = D.P.vz = 0; D.getOut(true); }); await step(10);
  await A.evaluate(() => { const D = window.__drive; if (D.foot()) D.getIn && D.getIn(); }); await step(10);
  rb = await remA(B); ok(rb && rb.vis, 'v126: A back in the truck is drawn again', rb);
  // a remote truck racer: v126's race check looks the car up and rejects an unknown id (no throw)
  const rcRes = await B.evaluate(() => { const R = window.__race; try { const RR = R.rcRoutes ? R.rcRoutes()[0] : null; return typeof R.rcCheck === 'function' ? R.rcCheck(RR, [1], 1, 'ftruck', 380) : 'no rcCheck export'; } catch (e) { return 'threw ' + e; } });
  console.log('v126 rcCheck(... "ftruck" ...) ->', rcRes);
  ok(B.errs.length === 0, 'v126 side: no page errors', B.errs.slice(0, 4));
  ok(A.errs.length === 0 && C.errs.length === 0, 'merged sides: no page errors', A.errs.concat(C.errs).slice(0, 4));
  await br.close(); H.done();
})().catch(e => { console.error(e); process.exit(1); });
