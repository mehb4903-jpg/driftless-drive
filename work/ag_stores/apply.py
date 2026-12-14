#!/usr/bin/env python3
# V119 mall stores: rebuild ag_stores/index.html from the merge base (v118.html) + src/early.js + src/main.js. Idempotent.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v118.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE).read(); early = open(os.path.join(H, 'src/early.js')).read(); main = open(os.path.join(H, 'src/main.js')).read()
def once(a):
    n = s.count(a); assert n == 1, (a[:60], n)
A1 = '/* the police station: a hollow building with officers inside'; once(A1); s = s.replace(A1, early + A1)
A2 = 'const _sjUpdateMissiles = updateMissiles;'; once(A2); s = s.replace(A2, main + A2)
A3 = "mallSign('FOOD COURT  ·  COMING SOON'"; once(A3); s = s.replace(A3, "mallSign('FOOD COURT  ·  GRILL COURT IN HALL A'")
open(OUT, 'w').write(s); print('wrote', OUT, len(s))
