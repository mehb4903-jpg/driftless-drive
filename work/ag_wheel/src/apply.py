#!/usr/bin/env python3
"""Rebuild ../index.html from the merge base (../../v114.html) and the fragments here. Each anchor must match exactly once."""
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); W = os.path.dirname(D)
base = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(W), 'v114.html')
s = open(base, encoding='utf-8').read()
rd = lambda n: open(os.path.join(D, n), encoding='utf-8').read().rstrip('\n') + '\n'
def once(a):
    n = s.count(a)
    if n != 1: sys.exit('anchor x%d: %r' % (n, a[:90]))
def after_line(a, text):
    global s; once(a); i = s.index(a); j = s.index('\n', i) + 1; s = s[:j] + text + s[j:]
def before_line(a, text):
    global s; once(a); i = s.rfind('\n', 0, s.index(a)) + 1; s = s[:i] + text + s[i:]
def replace(a, b):
    global s; once(a); s = s.replace(a, b)
after_line('const CASL = (() => {', rd('a_state.js'))
before_line('function buildMallInside() {', rd('b_decor.js'))
replace("  for (let i = 0; i < 26; i++) for (let k = 0; k < 15; k++) flatQ(b, cz.x0 + i * 4, cz.x0 + i * 4 + 4, cz.z0 + k * 4, cz.z0 + k * 4 + 4, y + 0.06, (i + k) & 1 ? crp : crp2);\n",
        "  casDecor(b, gl, grp, W);                               // V115: patterned carpet, walls, slots, the wheel, the security room\n")
after_line('if (casLoad().open) casSettle(true);', rd('c_run.js'))
replace("const o = { v: 1, id: myId(), cs, ct: n ? ct : null, pk: np ? pk : null }, j = JSON.stringify(o);",
        "const o = { v: 1, id: myId(), cs, ct: n ? ct : null, pk: np ? pk : null, wh: WHEEL.wh || undefined }, j = JSON.stringify(o);")
after_line("  const o = MC.mo; if (!o) return; MC.mo = null; MC.log.push(['end', o.k]);",
           "  if (o.k === 3 && typeof wheelRigClose === 'function') wheelRigClose();   /* V115: the guard link ended: his console closes */\n")
after_line('window.__drive = { MALLP, MALLI,',
           "Object.assign(window.__drive, { wheelSpin, wheelRig, wheelRigOpen, WHEEL, CASSLOTS, wheelRigClose, WHEELP, whSegAt, WHSEG, whLoad, wheelPay });\n")
open(os.path.join(W, 'index.html'), 'w', encoding='utf-8').write(s)
print('ok', len(s))
