#!/usr/bin/env python3
# FUTURE phase 6 step 3 (ag_mech): the alien tech deal and the Starhull Crawler. v131.html + src/mech.js -> index.html. The block goes right after the V131
# galleon block (it wraps drawMap, fiPanDraw, msHorn, readInput, morphFrame, stepPlayer, updateCamera, netSend, netUpdate, getOut, setCar, damage, makeCar,
# haulSellAt and ufHeld after it did), i.e. right after `window.__gal = { ... };` and before `const _sjUpdateMissiles = updateMissiles;`. No shared line is edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v131.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/mech.js'), encoding='utf-8').read()
for k in ('window.__gp = {', 'window.__gal = {', 'window.__haul = HAUL;', 'const UFSETS = [', 'function skCash', 'const nmOpen = '): assert k in s, 'base lacks ' + k
assert 'window.__mech' not in s, 'base already has this block'
END = "relicId: () => { const r = gnRd().rel; return r ? r.id : null; } };\n"
A = END + 'const _sjUpdateMissiles = updateMissiles;\n'
n = s.count(A); assert n == 1, ('anchor count', n)
assert s.count(END) == 1, 'gal export tail not unique'
assert s.count('window.__gal = {') == 1 and s.index('window.__gal = {') < s.index(A), 'the anchor must close the gal export'
assert s.index('window.__gp = {') < s.index('window.__gal = {') < s.index(A), 'order: gp, gal, then the anchor'
for bad in ('Chaos Coast', 'Rampage', 'evergreen' + 'wellness'): assert bad not in js, 'forbidden name in the block: ' + bad
assert not any(l.strip().startswith('//') for l in js.split('\n')), 'no line comments'
if not js.endswith('\n'): js += '\n'
s = s.replace(A, END + js + 'const _sjUpdateMissiles = updateMissiles;\n')
assert s.count('window.__mech = {') == 1
lines = s.split('\n'); i = next(j for j, l in enumerate(lines) if l.startswith('window.__drive = {'))
b = open(BASE, encoding='utf-8').read().split('\n'); ib = next(j for j, l in enumerate(b) if l.startswith('window.__drive = {'))
assert lines[i - 1:i + 2] == b[ib - 1:ib + 2], 'the window.__drive line and its neighbours must be untouched'
assert s.replace(js, '') == open(BASE, encoding='utf-8').read(), 'only the block was added'
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
