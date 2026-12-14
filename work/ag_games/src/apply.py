#!/usr/bin/env python3
"""Rebuild ../index.html from the merge base (../../v118.html, or argv[1]) plus cg_block.js. The block is inserted as new lines
just before the 'what the shops sell' header (after the wheel's keydown listener). No shared line is changed."""
import os, sys
D = os.path.dirname(os.path.abspath(__file__)); W = os.path.dirname(D)
base = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(W), 'v118.html')
s = open(base, encoding='utf-8').read()
blk = open(os.path.join(D, 'cg_block.js'), encoding='utf-8').read().rstrip('\n') + '\n'
a = '/* ───────────── what the shops sell ─────────────'
if s.count(a) != 1: sys.exit('anchor x%d' % s.count(a))
i = s.rfind('\n', 0, s.index(a)) + 1
s = s[:i] + blk + '\n' + s[i:]
open(os.path.join(W, 'index.html'), 'w', encoding='utf-8').write(s)
print('ok', len(s))
