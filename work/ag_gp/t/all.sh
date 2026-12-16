#!/bin/bash
# run every ag_gp test, one at a time; results in t/summary.txt (FILE = this folder's index.html)
D=$(cd "$(dirname "$0")/.." && pwd); export FILE=$D/index.html; cd $D; : > t/summary.txt
for f in smoke sched flow pay tabs compat pad phone draw mixed; do timeout 900 node t/$f.js > t/$f.out 2>&1; echo "$f: $(tail -1 t/$f.out)" >> t/summary.txt; done
echo DONE >> t/summary.txt
