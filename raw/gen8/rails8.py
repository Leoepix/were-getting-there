"""rails8.py: the SEPTA rail and trolley lines the game did not have, and the missing ends and stations of the ones it did.
   in : raw/gtfs8.json (official schedule feed), raw/tags.json (OpenStreetMap tracks), raw/lines8old.json (lines up to 7.1)
   out: js/rails8.js (PHL.lines), raw/linetags.json (what each new piece of track stands on, for the baker)
   Every line is the shortest way along real OpenStreetMap track that stays with the feed's own route shape."""
import json,math,heapq,os
R=os.path.dirname(os.path.abspath(__file__))+'/..';J=lambda f:json.load(open(R+'/'+f))
G=J('gtfs8.json');OLD=J('lines8old.json');LT=J('linetags7.json');T=[t for t in J('tags.json') if t[0]=='rail']
RAILS=[k for k in LT]
inn=lambda x,z:-6850<x<6850 and -6230<z<7230
C=40
class Poly:
    def __init__(s,p):
        s.p=p;s.c=[0]
        for a,b in zip(p,p[1:]):s.c.append(s.c[-1]+math.dist(a,b))
        s.g={}
        for i,(a,b) in enumerate(zip(p,p[1:])):
            for x in range(int(min(a[0],b[0])//C),int(max(a[0],b[0])//C)+1):
                for z in range(int(min(a[1],b[1])//C),int(max(a[1],b[1])//C)+1):s.g.setdefault((x,z),[]).append(i)
    def near(s,x,z,lo=-1e9,R=1):
        b=(1e9,0);X,Z=int(x//C),int(z//C)
        for i in {i for a in range(-R,R+1) for d in range(-R,R+1) for i in s.g.get((X+a,Z+d),())}:
            (x0,z0),(x1,z1)=s.p[i],s.p[i+1];dx,dz=x1-x0,z1-z0;t=max(0,min(1,((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz or 1)));S=s.c[i]+t*math.hypot(dx,dz)
            if S<lo:continue
            d=math.hypot(x-x0-dx*t,z-z0-dz*t)
            if d<b[0]:b=(d,S)
        return b
def pairs(p):return [(p[i],p[i+1]) for i in range(0,len(p),2)]
def graph(types):
    N={}
    for t in T:
        if t[5] not in types:continue
        q=pairs(t[4])
        for a,b in zip(q,q[1:]):
            if a!=b:N.setdefault(a,[]).append((b,t));N.setdefault(b,[]).append((a,t))
    # tracks whose ends almost meet (map edits, rounding) are joined
    g={};
    for n in N:g.setdefault((int(n[0]//4),int(n[1]//4)),[]).append(n)
    for n in [n for n in N if len({m[0] for m in N[n]})==1]:
        X,Z=int(n[0]//4),int(n[1]//4)
        for a in(-1,0,1):
            for b in(-1,0,1):
                for m in g.get((X+a,Z+b),()):
                    if m!=n and math.dist(m,n)<4:N[n].append((m,None));N[m].append((n,None))
    return N
def route(N,shape,free=False):
    """follow the feed's shape along the tracks; returns points and the track piece under each step"""
    P=Poly(shape);ds={}
    def d(n):
        if n not in ds:ds[n]=P.near(*n)[0]
        return ds[n]
    k=[n for n in N if d(n)<45];A=min(k,key=lambda n:math.dist(n,shape[0]));B=min(k,key=lambda n:math.dist(n,shape[-1]))
    D={A:0};Q=[(0,A)];pr={}
    while Q:
        c,n=heapq.heappop(Q)
        if n==B:break
        if c>D[n]:continue
        for m,t in N[n]:
            if d(m)>45:continue
            e=c+math.dist(n,m)*(1+(d(m)/5)**2*.5+(0 if t else 6))
            if e<D.get(m,1e18):D[m]=e;pr[m]=(n,t);heapq.heappush(Q,(e,m))
    if B not in D:return None
    o=[(B,None)];n=B
    while n!=A:m,t=pr[n];o[-1]=(o[-1][0],o[-1][1]);o.append((m,t));n=m
    o.reverse() # o[i]=(node, piece from node i to i+1)
    return [q[0] for q in o],[q[1] for q in o[:-1]]
def tags(pts,ts):
    o=[]
    for i,t in enumerate(ts):
        k=(t[1],t[2]) if t else (o[-1][0],o[-1][1]) if o else ('',0)
        if o and (o[-1][0],o[-1][1])==k:o[-1][2]+=pts[i+1]
        else:o.append([*k,[*pts[i],*pts[i+1]]])
    return o
def clean(p): # no doubled points and no out-and-back kinks
    o=[]
    for q in p:
        if o and math.dist(o[-1],q)<.6:continue
        o.append(q)
        while len(o)>2:
            a,b,c=o[-3:];u=(b[0]-a[0],b[1]-a[1]);v=(c[0]-b[0],c[1]-b[1]);l=math.hypot(*u)*math.hypot(*v)
            if l and (u[0]*v[0]+u[1]*v[1])/l<-.5:o.pop(-2)
            else:break
    return o
def clip(shape,a=None,b=None):
    """part of a shape between two named places that is on the map"""
    o=[];run=[]
    for q in shape:
        if inn(*q):run.append(q)
        else:
            if len(run)>len(o):o=run
            run=[]
    return run if len(run)>len(o) else o
def cut(shape,A,B):
    P=Poly(shape);a=P.near(*A,R=2)[1];b=P.near(*B,R=2)[1];r=a>b
    if r:a,b=b,a
    q=[p for p,c in zip(shape,P.c) if a<=c<=b];return q[::-1] if r else q
def st(G_,d,n):return next((s[1],s[2]) for s in G_['d'][d]['st'] if n in s[0])
HV=graph({'rail','light_rail','disused','construction'});TR=graph({'tram','light_rail','subway'});SB=graph({'subway','light_rail','rail'})
out={};rep=[]
def stations(id,pts,src,mind,keep=(),lo=-1,maxd=26):
    """the feed's own stops in order along the line, at least mind apart"""
    P=Poly(pts);S=[]
    for n,x,z in src:
        if not inn(x,z):continue
        d,s=P.near(x,z)
        if d>maxd:rep.append(f'{id}: {n} is {d:.0f} from the track');continue
        S.append((n,round(s,1)))
    S.sort(key=lambda a:a[1]);o=[]
    for n,s in S:
        if o and s-o[-1][1]<mind:
            if n in keep and o[-1][0] not in keep:o[-1]=[n,s]
            else:rep.append(f'{id}: {n} folded into {o[-1][0]}')
            continue
        o.append([n,s])
    return o
flat=lambda p:[round(v,1) for q in p for v in q]
NM={'Broad-Girard':'Broad–Girard','8th-Market':'8th–Market','North Philadelphia Septa':'North Philadelphia','North Philadelphia Amtrak':'North Philadelphia','Broad-Spring Garden':'Spring Garden','NRG Station':'NRG Station','Queen Ln':'Queen Lane','Richard Allen Ln':'Richard Allen Lane','Wynnefield Av':'Wynnefield Avenue','Highland Av':'Highland Avenue','36th St & Market St':'36th St & Market','Gray 30th St Station':'30th Street Station','Penn Medicine Station':'Penn Medicine'}
def add(id,net,feed,d,A=None,B=None,mind=72,keep=(),src=None,maxd=30):
    g=G[feed]['d'][d];sh=[tuple(q) for q in pairs(g['p'])]
    if A:a=st(G[feed],d,A);sh=cut(sh,a,st(G[feed],d,B) if B else max(sh[0],sh[-1],key=lambda q:math.dist(q,a)))
    sh=clip(sh);r=route(net,sh)
    if not r:rep.append(id+' NO ROUTE');return
    p,t=r;P=Poly(sh);e=P.near(*p[-1])[1];tail=[q for q,c in zip(sh,P.c) if c>e+4]
    if P.c[-1]-e>15:p=p+tail;t=t+[(0,'',0)]*len(tail);print('  ',id,'last',round(P.c[-1]-e),'units drawn from the feed, no mapped track') # a piece the track data lacks
    off=max(P.near(*q)[0] for q in p);LT[id]=tags(p,t);q=clean(p)
    S=stations(id,q,src or g['st'],mind,keep,maxd=maxd)
    out[id]={'pts':flat(q),'st':[[NM.get(a,a),b] for a,b in S]};L=sum(math.dist(a,b) for a,b in zip(q,q[1:]))
    print(id,'len',round(L),'feed',round(P.c[-1]),'max off feed',round(off,1),'joins',sum(1 for x in t if not x),'st',len(S),'/',len(g['st']),[a[0] for a in out[id]['st']])
# ---- Regional Rail
add('CHW',HV,'CHW','0','Suburban' if any('Suburban' in s[0] for s in G['CHW']['d']['0']['st']) else None,'Chestnut Hill West')
add('CYN',HV,'CYN','0','Suburban','Cynwyd')
add('FOX',HV,'FOX','0','Suburban','Fox Chase')
add('LAN',HV,'LAN','0','Suburban')
GX=lambda la,lo:((lo+75.1636)*111320*math.cos(39.9524*math.pi/180)*.3,-(la-39.9524)*110990*.3)
add('WAR',HV,'WAR','0','Suburban',src=G['WAR']['d']['0']['st']+[['Ardsley',*GX(40.11417,-75.15305)],['Roslyn',*GX(40.12083,-75.13416)],['Crestmont',*GX(40.13334,-75.11861)]])
add('TRE',HV,'TRE','0','Suburban')
add('WTR',HV,'WTR','0','Suburban')
add('WIL',HV,'WIL','0','Suburban')
# ---- subway–surface trolleys, the Broad Street express and the Ridge spur
for t in('T3','T4','T5'):add(t,TR,t,'0',mind=58)
o=OLD['B'];P=Poly(pairs(o['pts']));out['B2']={'pts':o['pts'],'st':sorted(([NM.get(n.split(' - ')[0],n.split(' - ')[0]),round(P.near(x,z,R=2)[1],1)] for n,x,z in G['B2']['d']['0']['st']),key=lambda q:q[1])};LT['B2']=LT['B'];print('B2',out['B2']['st']) # the express runs the same tunnel as the local
add('B3',SB,'B3','0')
# ---- G1 east of Fishtown: the cars leave the Frankford & Delaware loop for Richmond Street
g=G['G1']['d']['0'];a=[i for i,s in enumerate(g['st']) if 'Frankford Av & Delaware Av Loop' in s[0]][0]
sv=G['G1']['d']['0'];sh=[tuple(q) for q in pairs(sv['p'])];e=min(range(len(sh)),key=lambda i:math.dist(sh[i],g['st'][a][1:]))
G['GR']={'d':{'0':{'p':flat(sh[:e+1][::-1]),'st':g['st'][:a+1][::-1]}}};add('GR',TR,'GR','0',mind=58)
# ---- every station of the lines that left some out
def fill(id,feed,mind,sep):
    p=pairs(out.get(id,OLD[id])['pts']);P=Poly(p);S=[list(s) for s in out.get(id,OLD[id])['st']];n0=len(S);no=[]
    for d in '01':
        for n,x,z in G[feed]['d'][d]['st']:
            if not inn(x,z):continue
            dd,s=P.near(x,z)
            if dd>24 or 'not a stop' in n or 'Employee' in n:continue
            if min(abs(s-q[1]) for q in S)<(mind if mind else 0):
                if min(abs(s-q[1]) for q in S)>sep:no.append(n)
                continue
            S.append([n,round(s,1)])
    out[id]={'pts':out.get(id,OLD[id])['pts'],'st':sorted(S,key=lambda q:q[1])};print(id,'stations',n0,'>',len(S),'left out',sorted(set(no)))
fill('M','M1',72,40);fill('D1','D1',60,20);fill('D2','D2',60,20);fill('T1','T1',58,20);fill('T2','T2',58,20);fill('NOR','NOR',72,30);fill('MED','MED',72,30);fill('PAO','PAO',72,30)
KG={'Girard Avenue & '+a for a in('63rd Street','57th Street','52nd Street','Lancaster Avenue','40th Street','34th Street','29th Street','Corinthian Avenue','Broad Street','7th Street','Front Street')}|{'Frankford Avenue & Delaware Avenue'}
S=[q for q in OLD['G']['st'] if q[0] in KG]
for q in OLD['G']['st']:
    if min(abs(q[1]-a[1]) for a in S)>=56:S.append(q)
out['G']={'pts':OLD['G']['pts'],'st':sorted(S,key=lambda q:q[1])};print('G',len(OLD['G']['st']),'>',len(S))
for id in out:
    for q in out[id]['st']:q[0]=NM.get(q[0],q[0]).split(' - ')[0].strip()
print('\n'.join(r for r in rep if 'folded' not in r));print(sum('folded' in r for r in rep),'street stops folded into the next corner')
json.dump(LT,open(R+'/linetags.json','w'),separators=(',',':'))
open(R+'/../js/rails8.js','w').write("/* rails8.js: SEPTA lines and line ends new in version 8. Real tracks from OpenStreetMap contributors, stations and routes from SEPTA's schedule feed. Built by raw/gen8/rails8.py */\nObject.assign(PHL.lines,"+json.dumps(out,separators=(',',':'),ensure_ascii=False)+");\n")
