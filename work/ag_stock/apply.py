#!/usr/bin/env python3
# FUTURE phase 5 (ag_stock): the coast stock market. v128.html + src/stock.js -> index.html. The block goes right after the V128 mall2 block
# (it wraps bzBusy after mall2 did, and reads window.__biz / __truck / __mall2), i.e. right after the statement `window.__mall2 = { ... };` and before
# `const _sjUpdateMissiles = updateMissiles;`. No shared line is edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v128.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/stock.js'), encoding='utf-8').read()
assert 'window.__biz = {' in s and 'window.__truck = {' in s and 'window.__int = {' in s and 'window.__mall2 = {' in s, 'base lacks biz, truck, glue or mall2'
assert 'window.__stock' not in s, 'base already has this block'
END = "  probe: { roadX, hwAt, halfOf, bridgeAt, terrainH, groundAt, inCity, riverDist, fiOut3, OC_EARTH } };\n"
A = END + 'const _sjUpdateMissiles = updateMissiles;\n'
n = s.count(A); assert n == 1, ('anchor count', n)
assert s.count(END) == 1, 'mall2 export tail not unique'
assert s.count('window.__mall2 = {') == 1 and s.index('window.__mall2 = {') < s.index(A), 'the anchor must close the mall2 export'
assert s.index('window.__biz = {') < s.index('window.__truck = {') < s.index('window.__int = {') < s.index('window.__mall2 = {') < s.index(A), 'order: biz, truck, glue, mall2, then the anchor'
if not js.endswith('\n'): js += '\n'
s = s.replace(A, END + js + 'const _sjUpdateMissiles = updateMissiles;\n')
assert s.count('window.__stock = {') == 1
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
