#!/usr/bin/env python3
# V125 fishing, salvage diving and treasure maps (ag_fish): rebuild ag_fish/index.html from the merge base (default ../v124.html) + src/fish.js.
# One new block, inserted right after the V114 ocean block (before the multiplayer header). No shared line edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v124.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/fish.js'), encoding='utf-8').read()
assert 'dd-haul' not in s, 'base already has the fishing block'
assert 'dd-jobs' in s and 'window.__wx' in s and 'dd-wreck' in s, 'base lacks the V114 ocean / V123 jobs and weather blocks this block builds on'
A = '/* ───────────── multiplayer: everyone with the page open shares the island ─────────────\n'
n = s.count(A); assert n == 1, (A, n)
if not js.endswith('\n'): js += '\n'
s = s.replace(A, js + A)
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
