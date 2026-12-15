#!/usr/bin/env python3
# V126 UFO nights, photo jobs and the night market (ag_ufo): rebuild ag_ufo/index.html from the merge base (default ../v125.html) + src/ufo.js.
# One new block, inserted right before the V124 race block's header comment (after the V121 stores block). No shared line edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v125.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/ufo.js'), encoding='utf-8').read()
assert 'dd-ufo' not in s, 'base already has the UFO block'
assert 'dd-haul' in s and 'dd-jobs' in s and 'window.__race' in s and 'window.__wx' in s, 'base lacks the V125 haul / V123 jobs / V124 races / weather blocks this block builds on'
A = '/* ── V124 street races and race betting (agent ag_race, FUTURE phase 2) ──\n'
n = s.count(A); assert n == 1, (A, n)
if not js.endswith('\n'): js += '\n'
s = s.replace(A, js + A)
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
