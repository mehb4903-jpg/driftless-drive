#!/bin/bash
# syntax check: extract the inline scripts of FILE (default index.html) and node --check them
F=${1:-$(dirname "$0")/index.html}; T=$(mktemp -d)
python3 - "$F" "$T" <<'PY'
import sys,re
s=open(sys.argv[1],encoding='utf-8').read(); i=0
for m in re.finditer(r'<script(?![^>]*src)[^>]*>(.*?)</script>', s, re.S):
    open(f'{sys.argv[2]}/s{i}.js','w').write(m.group(1)); i+=1
print('scripts', i)
PY
ok=1; for f in $T/*.js; do node --check $f || ok=0; done; rm -rf $T; [ $ok = 1 ] && echo SYNTAX OK || { echo SYNTAX FAIL; exit 1; }
