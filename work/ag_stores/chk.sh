#!/bin/bash
# syntax check: every inline <script> block of $1 (default ag_vault/index.html) through node --check
F=${1:-/tmp/claude-0/s/495735431475/scratchpad/w/ag_vault/index.html}; D=$(mktemp -d)
python3 - "$F" "$D" <<'P'
import re,sys
s=open(sys.argv[1]).read(); n=0
for m in re.finditer(r'<script(?![^>]*src=)[^>]*>(.*?)</script>', s, re.S):
    n+=1; open(f'{sys.argv[2]}/s{n}.js','w').write(m.group(1))
print('blocks', n)
P
ok=1; for f in $D/*.js; do node --check "$f" || ok=0; done; [ $ok = 1 ] && echo SYNTAX OK || echo SYNTAX FAIL
