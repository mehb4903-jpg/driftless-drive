#!/usr/bin/env python3
# V127 food truck (ag_truck): rebuild ag_truck/index.html from the merge base (default ../v126.html) + src/truck.js.
# One new block, inserted right before `const _sjUpdateMissiles = updateMissiles;` (after the V124 race block, so after V123 jobs/weather,
# V125 HAUL and V126 UFO are all defined). No shared line edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v126.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/truck.js'), encoding='utf-8').read()
assert 'dd-truck' not in s and 'window.__truck' not in s, 'base already has the food truck block'
assert 'dd-haul' in s and 'dd-jobs' in s and 'window.__race' in s and 'window.__wx' in s and 'window.__ufo' in s, 'base lacks the V123-V126 blocks this block builds on'
A = 'const _sjUpdateMissiles = updateMissiles;\n'
n = s.count(A); assert n == 1, (A, n)
assert s.index(A) > s.index('window.__race = {') > s.index('window.__ufo = {'), 'anchor must come after the V124 and V126 blocks'
if not js.endswith('\n'): js += '\n'
s = s.replace(A, js + A)
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
