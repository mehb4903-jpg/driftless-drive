#!/bin/bash
# syntax check every inline <script> of $1
f=${1:-index.html}; d=$(mktemp -d); python3 - "$f" "$d" <<'P'
import re,sys
s=open(sys.argv[1]).read()
for i,m in enumerate(re.finditer(r'<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)</script>',s)):
    t=m.group(0)[:60]; open(f'{sys.argv[2]}/s{i}.'+('mjs' if 'module' in t else 'js'),'w').write(m.group(1))
P
ok=0; for x in $d/*; do node --check $x || ok=1; done; echo "syntax $( [ $ok = 0 ] && echo OK || echo FAIL ) ($(ls $d | wc -l) scripts)"; rm -rf $d; exit $ok
