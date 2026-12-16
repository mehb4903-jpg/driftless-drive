#!/usr/bin/env python3
# FUTURE phase 6 step 2 (ag_gal): the sunken galleon, plus the fiPan dock clamp. v130.html + src/gal.js -> index.html. The block goes right after the V130
# Grand Prix block (it wraps drawMap, fiPanDraw, ocWashUp, msHorn, readInput and morphFrame after it did, and uses skCash / the fish block's haul),
# i.e. right after the statement `window.__gp = { ... };` and before `const _sjUpdateMissiles = updateMissiles;`. No shared line is edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v130.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/gal.js'), encoding='utf-8').read()
for k in ('window.__biz = {', 'window.__truck = {', 'window.__race = {', 'window.__mall2 = {', 'window.__stock = {', 'window.__gp = {', 'window.__haul = HAUL;', 'const UIP = (() => {'): assert k in s, 'base lacks ' + k
assert 'window.__gal' not in s, 'base already has this block'
END = "  gxMyPts, gxStarts, busyNow: () => ({ bz: bzBusy(), fi: fiBusy(), uf: ufBusy(), ft: ftYield() }) };\n"
A = END + 'const _sjUpdateMissiles = updateMissiles;\n'
n = s.count(A); assert n == 1, ('anchor count', n)
assert s.count(END) == 1, 'gp export tail not unique'
assert s.count('window.__gp = {') == 1 and s.index('window.__gp = {') < s.index(A), 'the anchor must close the gp export'
assert s.index('window.__stock = {') < s.index('window.__gp = {') < s.index(A), 'order: stock, gp, then the anchor'
for bad in ('Chaos Coast', 'Rampage', 'evergreen' + 'wellness'): assert bad not in js, 'forbidden name in the block: ' + bad
assert '//' not in ''.join(l.split('://')[0] for l in js.split('\n') if l.strip().startswith('//')), 'no line comments'
if not js.endswith('\n'): js += '\n'
s = s.replace(A, END + js + 'const _sjUpdateMissiles = updateMissiles;\n')
assert s.count('window.__gal = {') == 1
lines = s.split('\n'); i = next(j for j, l in enumerate(lines) if l.startswith('window.__drive = {'))
b = open(BASE, encoding='utf-8').read().split('\n'); ib = next(j for j, l in enumerate(b) if l.startswith('window.__drive = {'))
assert lines[i - 1:i + 2] == b[ib - 1:ib + 2], 'the window.__drive line and its neighbours must be untouched'
assert s.replace(js, '') == open(BASE, encoding='utf-8').read(), 'only the block was added'
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
