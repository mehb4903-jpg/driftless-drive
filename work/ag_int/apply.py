#!/usr/bin/env python3
# V127 integration glue (ag_int): m127.html (biz + truck) + src/glue.js -> index.html. Inserted right after the truck block's end
# (its window.__truck export line), before `const _sjUpdateMissiles = updateMissiles;`. No shared line edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'm127.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/glue.js'), encoding='utf-8').read()
assert 'window.__biz = {' in s and 'window.__truck = {' in s, 'base lacks the business or the truck block'
assert 'window.__int' not in s, 'base already has the glue'
END = 'setCar: i => setCar(i), netUpdate: dt => netUpdate(dt) };\n'
A = END + 'const _sjUpdateMissiles = updateMissiles;\n'
n = s.count(A); assert n == 1, (A, n)
assert s.count(END) == 1, 'truck block end not unique'
assert s.index('window.__biz = {') < s.index('window.__truck = {') < s.index(A), 'order: biz, truck, then the anchor'
if not js.endswith('\n'): js += '\n'
s = s.replace(A, END + js + 'const _sjUpdateMissiles = updateMissiles;\n')
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
