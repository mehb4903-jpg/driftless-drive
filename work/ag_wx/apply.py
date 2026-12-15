#!/usr/bin/env python3
# V123 weather: rebuild ag_wx/index.html from the merge base (../v122.html, or argv[1]) + src/wx.js. Idempotent. One pure insertion:
# the block goes right before the '/* ───────────── audio ───────────── */' header (just after updateSky). No shared line is edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__))
BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v122.html')
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); blk = open(os.path.join(H, 'src', 'wx.js'), encoding='utf-8').read().rstrip('\n') + '\n'
A = '/* ───────────── audio ───────────── */\n'
assert s.count(A) == 1, ('anchor', s.count(A))
if 'V123 weather: sun / rain / fog' not in s: s = s.replace(A, blk + A)
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
