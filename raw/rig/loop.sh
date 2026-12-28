#!/bin/bash
# reload the three pages, then slope.js and the tunnel-and-track scan: about 90 seconds
cd "$(dirname "$0")"; for p in 9000 9001 9002; do P=$p bash ./j -r '' >/dev/null & done; wait
bash ./j 'return Sub.log.map(l=>l.join(" ")).join("\n")'; bash ./j -f slope.js; bash railscan.sh | cut -c1-90; python3 clus.py ${1:-30}; python3 tuncl.py
