#!/bin/bash
# after the road list changes: roads out of the page, routes matched again, stops placed again, page reloaded
cd "$(dirname "$0")"; ../rig/j -f roads8.js | sed '/^PAGE-ERRS/,$d' > ../roads8.json
../rig/j 'return STOPS.filter(s=>!s.curb).map(s=>[Math.round(s.x),Math.round(s.z)])' | sed '/^PAGE-ERRS/,$d' > /tmp/railst.new
cp /tmp/railst.new /tmp/railst.json; python3 routes8.py | tail -3; python3 stops8.py | tail -2; ../rig/j -r '' | head -2
