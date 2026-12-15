#!/usr/bin/env python3
# V123 jobs (ag_jobs): rebuild ag_jobs/index.html from the merge base (default ../v122.html) + src/jobs.js. One new block, no shared line edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v122.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/jobs.js'), encoding='utf-8').read()
assert 'dd-jobs' not in s, 'base already has the jobs block'
A = '/* ── the photo booth: you (and your pet) drawn into a print ── */'
n = s.count(A); assert n == 1, (A, n)
if not js.endswith('\n'): js += '\n'
s = s.replace(A, js + A)
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
