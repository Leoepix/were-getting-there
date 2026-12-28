#!/bin/bash
# full bake in order. usage: bake.sh [a|b] (a = from heights, b = from ramps); default everything
cd "$(dirname "$0")"; E(){ grep -v '^PAGE-ERRS\|net::ERR\|^\]$\|^reloaded'; }
if [ -z "$1" ]; then ./j -r '?nojoin=1' | E; ./j 'const t=await (await fetch("/raw/gen/joins.js")).text();(0,eval)(t);return JSON.stringify(await BAKEJOINS())' | E; fi
if [ "$1" != b ]; then ./j -r '?bake=1' | E; ./j 'const t=await (await fetch("/raw/gen/gradeA.js")).text();(0,eval)(t);const r=await BAKEA();return JSON.stringify(r)' > A.txt; python3 -c "
import json;t=open('A.txt').read().split('\nPAGE')[0]
try:
  d=json.loads(t);print({k:d.get(k) for k in('highways','hwBad','hwSteep')})
except Exception as e: print(t[:1500])"; fi
./j -r '?noramp=1' | E; ./j -f r.js | E | cut -c1-900; ./bakeB.sh | E | cut -c1-700
