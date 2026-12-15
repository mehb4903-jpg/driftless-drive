#!/usr/bin/env python3
# V127 businesses (ag_biz, FUTURE phase 4a): rebuild ag_biz/index.html from the merge base (default ../v126.html) + src/biz.js.
# One new block, inserted right before the V126 UFO block's header comment (after the V123 jobs block). No shared line edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v126.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/biz.js'), encoding='utf-8').read()
assert "'dd-biz'" not in s and 'window.__biz' not in s, 'base already has the business block'
assert 'dd-ufo' in s and 'dd-jobs' in s and 'window.__race' in s and 'window.__wx' in s and 'dd-haul' in s, 'base lacks the V123 jobs / weather, V124 races, V125 haul or V126 UFO blocks this block builds on'
A = '/* ── V126 UFO nights, photo jobs and the night market (agent ag_ufo, FUTURE phase 3b) ──\n'
n = s.count(A); assert n == 1, (A, n)
if not js.endswith('\n'): js += '\n'
s = s.replace(A, js + A)
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
