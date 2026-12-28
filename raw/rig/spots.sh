#!/bin/bash
# spots.sh x,z[,half] ...: the clip scan around a few places only (page on $P). Lists what still touches what
cd "$(dirname "$0")"; B=$(python3 -c "
import sys;o=[]
for a in sys.argv[1:]:
    q=[float(v) for v in a.split(',')]; h=q[2] if len(q)>2 else 45; o.append([q[0]-h,q[1]-h,q[0]+h,q[1]+h])
print(o)" "$@")
./j "window.CLIP={i:0,n:1,boxes:$B};delete window.CL;return 1" >/dev/null; ./j -f clip.js | head -c 160; echo
./j 'const B=CLIP.boxes;return [...CL.hits].map(([k,n])=>{const [i,m,h]=k.split("|"),q=CL.S[+i];return [q.k,q.id,q.n,+q.s.toFixed(0),+q.L.toFixed(1),+q.x.toFixed(1),+q.z.toFixed(1),+q.y.toFixed(1),m,h,n,CL.deep&&CL.deep.has(+i)?1:0]}).filter(h=>B.some(b=>h[5]>b[0]&&h[5]<b[2]&&h[6]>b[1]&&h[6]<b[3]))' > /tmp/spots_${P:-9000}.json
python3 - "$@" <<'P'
import json,sys,os,collections
H=[h for h in json.loads(open('/tmp/spots_%s.json'%os.environ.get('P','9000')).read().split('\nPAGE')[0]) if h[11]]
for a in sys.argv[1:]:
    q=[float(v) for v in a.split(',')]; h=q[2] if len(q)>2 else 45; D=[k for k in H if abs(k[5]-q[0])<h and abs(k[6]-q[1])<h]
    print(a,len(D),dict(collections.Counter(str(k[1]) for k in D).most_common(5)),dict(collections.Counter(k[8]+k[9] for k in D).most_common(4)), [ (k[1],k[5],k[6],k[7]) for k in D[:2]])
P
