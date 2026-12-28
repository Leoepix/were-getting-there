#!/bin/bash
# trains and trolleys only, tunnels included, against every tunnel, track and platform: about 20 seconds on three pages (ports 9000-9002). then clus.py
cd "$(dirname "$0")"; for i in 0 1 2; do (export P=900$i; bash ./j "window.CLIP={i:$i,n:3,rail:1};delete window.CL;return 1" >/dev/null; for k in 1 2 3 4; do bash ./j -f clip.js > /tmp/cl$i.txt; python3 - $i <<'P' && break
import json,sys;d=json.loads(open(f'/tmp/cl{sys.argv[1]}.txt').read().split('\nPAGE')[0]);sys.exit(0 if d['at']>=d['of'] else 1)
P
done; bash ./j 'return [...CL.hits].map(([k,n])=>{const [i,m,h]=k.split("|"),q=CL.S[+i];return [q.k,q.id,q.n,+q.s.toFixed(0),+q.L.toFixed(1),+q.x.toFixed(1),+q.z.toFixed(1),+q.y.toFixed(1),m,h,n,CL.deep&&CL.deep.has(+i)?1:0,q.kd]})' > /tmp/hits$i.json; cat /tmp/cl$i.txt)& done; wait
