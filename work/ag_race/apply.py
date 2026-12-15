#!/usr/bin/env python3
# V124 street races and race betting (ag_race): rebuild ag_race/index.html from the merge base (default ../v123.html) + src/race.js.
# One new block, inserted after the jobs and mall-store wrappers (before the Supersonic Jet's updateMissiles hook). No shared line edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v123.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/race.js'), encoding='utf-8').read()
assert 'dd-race' not in s, 'base already has the race block'
assert 'dd-jobs' in s and 'window.__wx' in s, 'base lacks the V123 jobs/weather blocks this block builds on'
A = 'const _sjUpdateMissiles = updateMissiles;\n'
n = s.count(A); assert n == 1, (A, n)
if not js.endswith('\n'): js += '\n'
s = s.replace(A, js + A)
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
