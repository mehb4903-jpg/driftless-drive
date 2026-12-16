#!/usr/bin/env python3
# FUTURE phase 6 step 1 (ag_gp): the Coast Grand Prix. v129.html + src/gp.js -> index.html. The block goes right after the V129 stock block
# (it wraps bzBusy, skPanel and readInput after the market did, and reads window.__biz / __truck / __mall2 / __race / __stock), i.e. right after the
# statement `window.__stock = { ... };` and before `const _sjUpdateMissiles = updateMissiles;`. No shared line is edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v129.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/gp.js'), encoding='utf-8').read()
for k in ('window.__biz = {', 'window.__truck = {', 'window.__race = {', 'window.__mall2 = {', 'window.__stock = {'): assert k in s, 'base lacks ' + k
assert 'window.__gp' not in s, 'base already has this block'
END = "  skRd, skWr, skNRd, skView, skNudge, skCash, skRoll, skDivPay, skTrade, skOrder, skWorth, skBlocked, skPanel, skPanDraw, skFocus, skClick, skQty, skTicker, skFrame, skMallPoll };\n"
A = END + 'const _sjUpdateMissiles = updateMissiles;\n'
n = s.count(A); assert n == 1, ('anchor count', n)
assert s.count(END) == 1, 'stock export tail not unique'
assert s.count('window.__stock = {') == 1 and s.index('window.__stock = {') < s.index(A), 'the anchor must close the stock export'
assert s.index('window.__mall2 = {') < s.index('window.__stock = {') < s.index(A), 'order: mall2, stock, then the anchor'
for bad in ('Chaos Coast', 'Rampage', 'evergreen' + 'wellness'): assert bad not in js, 'forbidden name in the block: ' + bad
if not js.endswith('\n'): js += '\n'
s = s.replace(A, END + js + 'const _sjUpdateMissiles = updateMissiles;\n')
assert s.count('window.__gp = {') == 1
lines = s.split('\n'); i = next(j for j, l in enumerate(lines) if l.startswith('window.__drive = {'))
b = open(BASE, encoding='utf-8').read().split('\n'); ib = next(j for j, l in enumerate(b) if l.startswith('window.__drive = {'))
assert lines[i - 1:i + 2] == b[ib - 1:ib + 2], 'the window.__drive line and its neighbours must be untouched'
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
