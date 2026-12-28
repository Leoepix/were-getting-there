"""streets8.py: streets that SEPTA buses really use and our thinned map lacked. In: gtfs8.json (official route shapes), roads.json (streets in the game),
   the OpenStreetMap downloads (names and classes). Out: js/streets8.js, appended to STR before anything else reads it."""
import json,math,re,os
from collections import defaultdict,Counter
D=os.path.dirname(os.path.abspath(__file__));RAW=D+'/..';hy=math.hypot
KX=111320*math.cos(math.radians(39.9524))*.3;KZ=110990*.3
B=(-6880,6880,-6280,7280);inb=lambda x,z:B[0]<x<B[1] and B[2]<z<B[3]
C=32
class Grid:
    def __init__(s):s.H=defaultdict(list)
    def add(s,p,v,pad=1):
        for a,b in zip(p,p[1:]):
            for x in range(int(math.floor(min(a[0],b[0])/C))-pad,int(math.floor(max(a[0],b[0])/C))+pad+1):
                for z in range(int(math.floor(min(a[1],b[1])/C))-pad,int(math.floor(max(a[1],b[1])/C))+pad+1):s.H[x,z].append((a[0],a[1],b[0],b[1],v))
    def near(s,x,z,ux=0,uz=0,al=0,f=None):
        bd=99;bb=None
        for a in s.H.get((math.floor(x/C),math.floor(z/C)),()):
            ex,ez=a[2]-a[0],a[3]-a[1];l=ex*ex+ez*ez or 1e-9
            if al and abs(ex*ux+ez*uz)/math.sqrt(l)<al:continue
            if f and not f(a[4]):continue
            t=max(0,min(1,((x-a[0])*ex+(z-a[1])*ez)/l));px,pz=a[0]+ex*t,a[1]+ez*t;d=hy(x-px,z-pz)
            if d<bd:bd=d;bb=(px,pz,a[4])
        return bd,bb
def rdp(p,e):
    if len(p)<3:return p
    a,b=p[0],p[-1];L=hy(b[0]-a[0],b[1]-a[1]);m=k=0
    for i in range(1,len(p)-1):
        d=hy(p[i][0]-a[0],p[i][1]-a[1]) if L<1e-6 else abs((p[i][0]-a[0])*(b[1]-a[1])-(p[i][1]-a[1])*(b[0]-a[0]))/L
        if d>m:m,k=d,i
    return rdp(p[:k+1],e)[:-1]+rdp(p[k:],e) if m>e else [a,b]
def res(p,st=3.0):
    o=[tuple(p[0])];acc=0
    for a,b in zip(p,p[1:]):
        L=hy(b[0]-a[0],b[1]-a[1])
        if L<1e-6:continue
        d=st-acc
        while d<=L:o.append((a[0]+(b[0]-a[0])*d/L,a[1]+(b[1]-a[1])*d/L));d+=st
        acc=L-(d-st)
    return o
R=[r for r in json.load(open(D+'/roads.json')) if not r['g'] and not r['xt'] and r['i']<4000000]
G=Grid();pt=lambda p:list(zip(p[::2],p[1::2]))
for r in R:G.add(pt(r['p']),(r['n'],r['c'],r['ramp']))
O=Grid();CL={'motorway':0,'trunk':1,'primary':2,'secondary':3,'tertiary':4};seen=set()
for f in('roads-major','res1','res2'):
    for e in json.load(open(f'{RAW}/{f}.json'))['elements']:
        if e['id'] in seen or not e.get('geometry'):continue
        seen.add(e['id']);t=e['tags'];O.add([((q['lon']+75.1636)*KX,-(q['lat']-39.9524)*KZ) for q in e['geometry']],(t.get('name') or t.get('ref') or '',CL.get(t.get('highway'),5)),0)
rt=json.load(open(RAW+'/gtfs8.json'));new=[];noname=0
LONG=[(r'\bAv\b','Avenue'),(r'\bSt\b','Street'),(r'\bRd\b','Road'),(r'\bBlvd\b','Boulevard'),(r'\bPk\b','Pike'),(r'\bDr\b','Drive'),(r'\bLn\b','Lane'),(r'\bHwy\b','Highway'),(r'\bPkwy\b','Parkway')]
order=sorted((k for k,o in rt.items() if o['type'] in('3','11') and o['d']),key=lambda k:-max(d['trips'] for d in rt[k]['d'].values()))
for k in order:
  for d,q in rt[k]['d'].items():
    P=res(pt(q['p']));n=len(P);dst=[]
    T=[]
    for i in range(n):
        a,b=P[max(0,i-2)],P[min(n-1,i+2)];l=hy(b[0]-a[0],b[1]-a[1]) or 1;T.append(((b[0]-a[0])/l,(b[1]-a[1])/l))
        dst.append(G.near(*P[i],*T[i],.8,None)[0] if inb(*P[i]) else -1)
    # stops give a street its name where the map download has none
    SN=Grid()
    for s in q['st']:SN.H[math.floor(s[1]/C),math.floor(s[2]/C)].append(s)
    i=0
    while i<n:
        if dst[i]<=14:i+=1;continue
        a=i
        while a>0 and dst[a-1]>5:a-=1
        e=i
        while e<n-1 and dst[e+1]>5:e+=1
        run=P[a:e+1];i=e+1
        # a run that comes back along itself is cut there, and so is one that turns back within a car park
        cut=[];cur=[];
        for j,p in enumerate(run):
            t=T[a+j];rep=any(hy(p[0]-run[m][0],p[1]-run[m][1])<13 and abs(t[0]*T[a+m][0]+t[1]*T[a+m][1])>.8 for m in range(0,j-14))
            if rep:
                if cur:cut.append(cur);cur=[]
            else:cur.append(j)
        if cur:cut.append(cur)
        for J in cut:
            p=[run[j] for j in J]
            if (len(p)-1)*3<24:continue
            nm=Counter();cls=Counter()
            for j in J:
                x,z=run[j];b,h=O.near(x,z,*T[a+j],.85)
                if h and b<6:nm[h[2][0]]+=1;cls[h[2][1]]+=1
            # one street per name: split where the name changes for good
            lab=[]
            for j in J:
                b,h=O.near(*run[j],*T[a+j],.85);lab.append(h[2] if h and b<6 else None)
            segs=[];s0=0
            for j in range(1,len(p)):
                x,y=T[a+J[j]],T[a+J[max(0,j-3)]]
                corner=x[0]*y[0]+x[1]*y[1]<.55
                if corner and j-s0>=6:segs.append((s0,j-1));s0=j-1
            segs.append((s0,len(p)-1))
            for u,v in segs:
                w=p[u:v+1]
                if (len(w)-1)*3<20:continue
                L=Counter(l for l in lab[u:v+1] if l)
                if L and L.most_common(1)[0][1]>.25*len(w):name,c=L.most_common(1)[0][0]
                else:
                    c=4;name='';cn=Counter()
                    for s in q['st']:
                        if any(hy(s[1]-x,s[2]-z)<8 for x,z in w[::2]):
                            f=re.split(r' & |\bat\b| - ',s[0])[0].strip()
                            if re.search(r'\b(St|Av|Rd|Blvd|Pk|Dr|Ln|Hwy|Pkwy)$',f):cn[f]+=1
                    if cn:
                        name=cn.most_common(1)[0][0]
                        for x,y in LONG:name=re.sub(x,y,name)
                    else:noname+=1
                if c==0:continue   # expressways are in the map already
                # ends reach the middle of the street they meet
                w=list(w)
                for s in(0,-1):
                    b,h=G.near(*w[s],0,0,0,lambda t:t[1]>0)
                    if h and .6<b<13:w.insert(0,h[:2]) if s==0 else w.append(h[:2])
                w=rdp(w,.7);G.add(w,(name,c,0));new.append((name,c,w))
tot=sum(sum(hy(b[0]-a[0],b[1]-a[1]) for a,b in zip(w,w[1:])) for _,_,w in new)
print(len(new),'streets',int(tot),'units, no name:',noname);print(Counter(n for n,_,_ in new).most_common(25))
names=sorted({n for n,_,_ in new});ni={n:i for i,n in enumerate(names)};enc=[]
for n,c,w in new:
    q=[(round(x*2),round(z*2)) for x,z in w];enc.append([ni[n],c,*q[0]]+[v for a,b in zip(q,q[1:]) for v in(b[0]-a[0],b[1]-a[1])])
open(D+'/../../js/streets8.js','w').write("/* streets8.js: real streets that SEPTA buses run on and the first map left out. Shapes: SEPTA's public schedule feed; names: © OpenStreetMap contributors. Baked by raw/gen8/streets8.py */\n(()=>{const N="+json.dumps(names,ensure_ascii=False,separators=(',',':'))+",R="+json.dumps(enc,separators=(',',':'))+",k=STR.n.length;STR.n.push(...N);for(const r of R){r[0]+=k;STR.r.push(r)}STR.n8=R.length})();\n")
