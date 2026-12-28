# what do the scan's hits near a place look like? near.py x z [r]
import json,sys
x,z=float(sys.argv[1]),float(sys.argv[2]);r=float(sys.argv[3]) if len(sys.argv)>3 else 24
S={}
for i in range(3):
    for h in json.loads(open(f'/tmp/hits{i}.json').read().split('\nPAGE')[0]):
        if h[11] and abs(h[5]-x)<r and abs(h[6]-z)<r: S.setdefault((h[1],h[2],h[3],h[4]),[h[5],h[6],h[7],set()])[3].add(h[8]+h[9])
for k,v in sorted(S.items(),key=lambda a:(str(a[0][0]),a[0][2])): print(*k,'@',*v[:3],' '.join(sorted(v[3])))
