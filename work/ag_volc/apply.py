#!/usr/bin/env python3
# FUTURE phase 6 step 4 (ag_volc): the volcano gold rush. v132.html + src/volc.js -> index.html. The block goes right after the V132 crawler block (it
# wraps netSend, tColor, drawMap, skTicker, skEvTick, fiPanDraw, fiYield, msHorn, readInput and morphFrame after it did), i.e. right after
# `window.__mech = { ... };` and before `const _sjUpdateMissiles = updateMissiles;`. No shared line is edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v132.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/volc.js'), encoding='utf-8').read()
for k in ('window.__mech = {', 'window.__gal = {', 'window.__stock = {', 'function skEvTick(E, j)', 'function skTicker(dt)', 'function tColor(x, z, h, sl, cell)', 'function buildChunk(cx, cz, lod)',
          'const isCw = () =>', 'function skCash', "{ k: 'erup', L: 43200000"):
    assert k in s, 'base lacks ' + k
assert 'window.__volc' not in s, 'base already has this block'
END = "shadows: o => { let n = 0; o.traverse(c => { if (c.castShadow) n++; }); return n; } } };\n"
A = END + 'const _sjUpdateMissiles = updateMissiles;\n'
n = s.count(A); assert n == 1, ('anchor count', n)
assert s.count(END) == 1, 'mech export tail not unique'
assert s.count('window.__mech = {') == 1 and s.index('window.__mech = {') < s.index(A), 'the anchor must close the mech export'
assert s.index('window.__gal = {') < s.index('window.__mech = {') < s.index(A), 'order: gal, mech, then the anchor'
for bad in ('Chaos Coast', 'Rampage', 'evergreen' + 'wellness'): assert bad not in js, 'forbidden name in the block: ' + bad
assert not any(l.strip().startswith('//') for l in js.split('\n')), 'no line comments'
if not js.endswith('\n'): js += '\n'
s = s.replace(A, END + js + 'const _sjUpdateMissiles = updateMissiles;\n')
assert s.count('window.__volc = {') == 1
lines = s.split('\n'); i = next(j for j, l in enumerate(lines) if l.startswith('window.__drive = {'))
b = open(BASE, encoding='utf-8').read().split('\n'); ib = next(j for j, l in enumerate(b) if l.startswith('window.__drive = {'))
assert lines[i - 1:i + 2] == b[ib - 1:ib + 2], 'the window.__drive line and its neighbours must be untouched'
assert s.replace(js, '') == open(BASE, encoding='utf-8').read(), 'only the block was added'
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
