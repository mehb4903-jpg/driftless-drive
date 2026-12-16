#!/usr/bin/env python3
# FUTURE phase 4b (ag_mall2): mall units you own (robbable, SafeHaus shop security, shoplifters), billboards on the coast road (NPC rent, player ads),
# and the touch-scroll fix for the long panels. v127.html + src/mall2.js -> index.html. The block goes right after the V127 glue block (it uses
# window.__biz, window.__truck and window.__int) and before `const _sjUpdateMissiles = updateMissiles;`. No shared line is edited.
import sys, os
H = os.path.dirname(os.path.abspath(__file__)); BASE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(H, '..', 'v127.html'); OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(H, 'index.html')
s = open(BASE, encoding='utf-8').read(); js = open(os.path.join(H, 'src/mall2.js'), encoding='utf-8').read()
assert 'window.__biz = {' in s and 'window.__truck = {' in s and 'window.__int = {' in s, 'base lacks the business block, the truck or the glue'
assert 'window.__mall2' not in s, 'base already has this block'
END = "{ const css = document.createElement('style'); css.id = 'glCss'; css.textContent = '#bzPan,#ftPan{overscroll-behavior:contain}'; document.head.appendChild(css); }\n"
A = END + 'const _sjUpdateMissiles = updateMissiles;\n'
n = s.count(A); assert n == 1, ('anchor count', n)
assert s.count(END) == 1, 'glue end line not unique'
assert s.index('window.__biz = {') < s.index('window.__truck = {') < s.index('window.__int = {') < s.index(A), 'order: biz, truck, glue, then the anchor'
if not js.endswith('\n'): js += '\n'
s = s.replace(A, END + js + 'const _sjUpdateMissiles = updateMissiles;\n')
assert s.count('window.__mall2 = {') == 1
open(OUT, 'w', encoding='utf-8').write(s); print('wrote', OUT, len(s))
