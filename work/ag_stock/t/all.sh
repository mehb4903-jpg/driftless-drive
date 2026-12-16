#!/bin/bash
# run every ag_stock test, one at a time, twice; results in t/summary.txt (FILE = this folder's index.html)
D=$(cd "$(dirname "$0")/.." && pwd); export FILE=$D/index.html; cd $D; : > t/summary.txt
for rep in 1 2; do for f in smoke price trade div tabs busy pad draw phone mixed; do timeout 900 node t/$f.js > t/$f.out 2>&1; echo "run$rep $f: $(tail -1 t/$f.out)" >> t/summary.txt; done; done
echo DONE >> t/summary.txt
