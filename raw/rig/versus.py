# where is this build worse (or better) than another? versus.py old.json : compares /tmp/hits0-2.json with a saved scan, in 40-unit squares, deep hits only
import json,sys,collections
def rd(f): return [h for h in json.loads(open(f).read().split('\nPAGE')[0]) if h[11]]
N=sum((rd(f'/tmp/hits{i}.json') for i in range(3)),[]); O=rd(sys.argv[1])
key=lambda h:tuple(h[:2]+h[3:5]+h[5:7])
def U(R):  # one count per spot tested, however many things it touches
    c=collections.defaultdict(dict)
    for h in R: c[(round(h[5]/40),round(h[6]/40))].setdefault((h[0],h[1],h[3],h[4]),[]).append(h)
    return c
n,o=U(N),U(O); T=lambda c:sum(len(v) for v in c.values())
kinds=lambda c:dict(collections.Counter(k[0] for v in c.values() for k in v)); print('spots now',T(n),kinds(n),'| before',T(o),kinds(o))
d=sorted(((len(n.get(k,{}))-len(o.get(k,{})),k) for k in set(n)|set(o)),reverse=True)
for x,k in d[:int(sys.argv[2]) if len(sys.argv)>2 else 40]:
    if x<2: break
    v=[h for q in n[k].values() for h in q]; print('+%d'%x,(round(sum(h[5] for h in v)/len(v)),round(sum(h[6] for h in v)/len(v))),dict(collections.Counter(str(h[1])+('' if h[0]!='car' else ' '+h[2]) for h in v).most_common(4)),dict(collections.Counter(h[8]+h[9] for h in v).most_common(3)))
