// Accounts sync keeps the refund flags (keepPaid). Unit test of the accounts module's merge (Firebase cannot load in the sandbox): the code is cut out of index.html and run as is
const fs = require('fs'); const FILE = process.env.FILE; if (!FILE) { console.log('SKIP account_refund.js needs FILE=<index.html>'); process.exit(0); }
const s = fs.readFileSync(FILE, 'utf8');
const a = s.indexOf("const cfg = window.DD_FIREBASE"); const b0 = s.indexOf("const SETS", a), b1 = s.indexOf("  let fb = null", a);
const code = s.slice(b0, b1); const f = new Function(code + '; return { merge, keepPaid };'); const { merge, keepPaid } = f();
let bad = 0; const ck = (n, ok, i) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n, JSON.stringify(i)); };
const run = (L, C, first, newer) => keepPaid(merge(L, C, first, newer), L, C);   // exactly what sync() does
const L = { 'dd-xam': JSON.stringify({ duck: 3, coil: 0, globe: 1, pr: 1, cr: 1 }), 'dd-cash': '9000' };
const OLD = { 'dd-xam': JSON.stringify({ duck: 6, coil: 4, globe: 0 }), 'dd-cash': '2000' };   // a pre-V92 cloud save: coil packs, no flags
let m = run(L, OLD, true, false), x = JSON.parse(m['dd-xam']); ck('first sign-in union with an older save: flags stay 1 (coil comes back but cr blocks a second refund)', x.pr === 1 && x.cr === 1 && x.coil === 4 && m['dd-cash'] === '9000', m);
m = run(L, OLD, false, true); x = JSON.parse(m['dd-xam']); ck('later sign-in, older-format cloud save is newer (wins): flags still OR-ed to 1', x.pr === 1 && x.cr === 1, m);
m = run(OLD, { 'dd-xam': L['dd-xam'] }, false, false); x = JSON.parse(m['dd-xam']); ck('local old-format save wins, cloud has the flags: flags kept', x.pr === 1 && x.cr === 1, m);
m = run({ 'dd-xam': JSON.stringify({ coil: 2, pr: 0, cr: 0 }) }, { 'dd-xam': JSON.stringify({ coil: 0, pr: 1, cr: 1 }) }, false, false); x = JSON.parse(m['dd-xam']); ck('explicit 0 cannot reset a 1', x.pr === 1 && x.cr === 1, m);
m = run({ 'dd-xam': JSON.stringify({ coil: 2 }) }, { 'dd-xam': JSON.stringify({ coil: 1 }) }, true, false); x = JSON.parse(m['dd-xam']); ck('two never-refunded saves: no flag invented (the refund still pays once)', !('pr' in x) && !('cr' in x) && x.coil === 2, m);
m = run({ 'dd-cash': '5' }, {}, false, false); ck('no dd-xam anywhere: nothing added', !('dd-xam' in m), m);
process.exit(bad ? 1 : 0);
