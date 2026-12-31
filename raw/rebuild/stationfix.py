"""Corrections to stations, laid over map/rails.bin, after the City's 2025 air
photos and building outlines.

    python stationfix.py

Reads map/ only and writes map/station-fix.json, which js/station-fix.js puts
over the railway data at load. Run it again after railpack.py. Stations are
found by name, so their order may change.
 - Airport: Terminals A and B share one long platform, and what stood at B is C
   & D. Each has a second platform across the track. The terminal gets back the
   roads inside its outline, and the walkways to it cross over the tracks.
 - Chestnut Hill East: the trains end between the two platforms at the house.
 - 30th Street: the third platform, and the roof over all six tracks.
 - Country Lane's bridge (10738, -15727), which the outlines have as a house.
 - Station houses at Olney, Cheltenham, Stenton and Chestnut Hill East.
"""
import json,math,zlib
from pathlib import Path
import shapely as sh
from shapely.geometry import LineString,Point,Polygon,box
ROOT=Path(__file__).resolve().parents[2];MAP=ROOT/'map'
rd=lambda f:json.loads(zlib.decompress(open(f,'rb').read(),-15))
R=rd(MAP/'rails.bin');S={(s['m'],s['n']):s for s in R['stations']};r2=lambda v:round(float(v),2)
files={}
def tile(x,z):
 i,j=math.floor(x/128),math.floor(z/128);f=MAP/f'{math.floor(i/8)}_{math.floor(j/8)}.bin'
 if f not in files:files[f]=rd(f) if f.exists() else {}
 return files[f].get(str(i*4096+j)),x/4-i*32,z/4-j*32
def terrain(x,z):
 t,u,v=tile(x,z);h=t['h'];i,j=min(31,int(u)),min(31,int(v));a,b=u-i,v-j
 return ((h[j*33+i]*(1-a)+h[j*33+i+1]*a)*(1-b)+(h[j*33+33+i]*(1-a)+h[j*33+34+i]*a)*b)/100
def footprint(fid,x,z):
 for dx in(-128,0,128):
  for dz in(-128,0,128):
   t=tile(x+dx,z+dz)[0]
   for b in (t or {}).get('b',[]):
    if b[3]==fid:return Polygon(b[1][0],b[1][1:]).buffer(0),b[0]
 raise KeyError(fid)
polys=lambda g:[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>0]
big=lambda g:max(polys(g),key=lambda q:q.area)
def path(d):
 x=y=z=0;L=[]
 for i in range(0,len(d),3):x+=d[i];y+=d[i+1];z+=d[i+2];L.append((x/100,y/100,z/100))
 return L
def pack(L):
 o=[];p=(0,0,0)
 for q in L:q=tuple(round(v*100) for v in q);o+=[a-b for a,b in zip(q,p)];p=q
 return o
class Line:
 """A track: a point s metres along it, o metres to its right (+n=(-dz,dx))."""
 def __init__(s,P):
  s.P=[(p[0],p[2]) for p in P];s.y=[p[1] for p in P];s.L=LineString(s.P);s.S=[0]
  for a,b in zip(s.P,s.P[1:]):s.S.append(s.S[-1]+math.dist(a,b))
 def at(s,v,o=0):
  a,b,c=(s.L.interpolate(min(max(q,0),s.L.length)) for q in(v-3,v+3,v));l=math.dist((a.x,a.y),(b.x,b.y));dx,dz=(b.x-a.x)/l,(b.y-a.y)/l
  if v<0 or v>s.L.length:e=v if v<0 else v-s.L.length;return c.x+dx*e-dz*o,c.y+dz*e+dx*o
  return c.x-dz*o,c.y+dx*o
 def h(s,v):
  v=min(max(v,0),s.S[-1]);i=max(0,next(i for i,q in enumerate(s.S) if q>=v)-1);return s.y[i]+(s.y[i+1]-s.y[i])*(v-s.S[i])/max(1e-6,s.S[i+1]-s.S[i])
 def s(s,x,z):return s.L.project(Point(x,z))
EDGE=1.66
def deck(L,a,b,side,w,up,**k):
 """A platform beside track L from a to b, on the side `side` (+1: right of the way it runs)."""
 n=max(2,round((b-a)/6));q=[a+(b-a)*i/n for i in range(n+1)];m=EDGE+w/2;o=lambda s,v:(lambda p:[r2(p[0]),r2(L.h(s)+up),r2(p[1])])(L.at(s,v*side))
 F=[['p',[[o(s,EDGE),o(s,EDGE+w),o(t,EDGE+w),o(t,EDGE)][::side]]] for s,t in zip(q,q[1:])]
 E=[[o(s,EDGE) for s in q]];back=[o(s,EDGE+w-.1) for s in q]
 W=[['f',1.1,back],['f',1.1,[o(a+.08,EDGE+.15),o(a+.08,EDGE+w-.1)]],['f',1.1,[o(b-.08,EDGE+.15),o(b-.08,EDGE+w-.1)]]]
 P=dict(roof=[[0,r2(b-a)]],shed=[],pad=[],isl=0,up=up,g=side,c=[[r2(v) for v in(*L.at(s,m*side),L.h(s))] for s in q],w=[w]*len(q));P.update(k)
 return P,F,E,W
def ramp(L,s,d,side,w,up,hw=.95):
 """A ramp off the end of a platform at s, going on in direction d, and the fence end it opens."""
 o=(EDGE+w-hw-.35)*side;x,z=L.at(s,o);y=L.h(s)+up;l=4
 while l<40 and y-terrain(*L.at(s+d*l,o))>l/11:l+=.5
 u,v=L.at(s+d*l,o);return ['r',r2(x),r2(y),r2(z),r2(u),r2(terrain(u,v)),r2(v),hw]
def house(poly,h,steep=.62,over=1.1,wall=None):
 """The house on its real outline under a hipped roof, as stations.py makes them."""
 body=big(poly).simplify(.35);y0=min(terrain(*p) for p in body.exterior.coords);eaves=body.buffer(over,join_style='mitre');deep=1.
 while deep<12 and not eaves.buffer(-deep).is_empty:deep+=.5
 rise=min(steep*(deep-.5),h*.6);wall=wall or max(3.,min(h-rise*.55,h*.8));lv=[eaves];d=0
 while d<deep:
  d+=.6 if d<1.2 else 1.2;q=eaves.buffer(-d,join_style='mitre')
  if q.is_empty:break
  lv.append(q)
 z=lambda x,y:min(rise,steep*eaves.exterior.distance(Point(x,y)));roof=[]
 for a,b in zip(lv,lv[1:]+[None]):
  for t in polys(sh.constrained_delaunay_triangles(sh.set_precision(a if b is None else a.difference(b),.01))):roof.append([[r2(x),r2(y0+wall+z(x,y)),r2(y)] for x,y in t.exterior.coords[:3]])
 return dict(id=0,look='stone',y=r2(y0),h=r2(wall),top=r2(y0+wall+rise),ring=[[r2(x),r2(y)] for x,y in sh.geometry.polygon.orient(body).exterior.coords[:-1]],roof=roof)
rings=lambda g:[[[[r2(x),r2(z)] for x,z in r.coords[:-1]] for r in(q.exterior,*q.interiors)] for q in polys(g)]
out=dict(set=[],omit=[],trim={},runs={},poles=[],blocks=[])
def whole(st):return sh.union_all([Polygon([(p[0],p[2]) for p in f[1][0]]).buffer(.02) for f in st['F'] if f[0]=='p'])
def add(st,D):
 P,F,E,W=D;st['P'].append(P);st['F']+=F;st['E']+=E;st['W']+=W
# ---- the airport ----
air=next(s for s in R['services'] if s['id']=='AIR-WAR');L=Line(path(air['runs'][0]['p']))
A,B,CD,EF=(json.loads(json.dumps(S['R','Airport '+n])) for n in('Terminal A','Terminal B','Terminals C & D','Terminals E & F'))
def half(st,east):
 """One terminal's half of the long platform."""
 c=st['P'][0]['c'];mid=len(c)//2;x0=c[mid][0];z0=c[mid][1];ok=lambda x:x>=x0 if east else x<=x0;q=json.loads(json.dumps(st));p=q['P'][0]
 p['c']=c[:mid+1] if east else c[mid:];p['w']=p['w'][:mid+1] if east else p['w'][mid:];p['roof']=[[0,(len(p['c'])-1)*6]]
 mean=lambda f:sum(v[0] for v in f[1][0])/len(f[1][0]);q['F']=[f for f in q['F'] if ok(mean(f))]
 q['E']=[e for e in([v for v in e if ok(v[0]) or abs(v[0]-x0)<3.2] for e in q['E']) if len(e)>1];q['W']=[w for w in q['W'] if ok(w[2][0][0])];q['S']=[s for s in q['S'] if ok(s[1])]
 c=p['c'];q['c']=[r2((c[0][0]+c[-1][0])/2),r2((c[0][1]+c[-1][1])/2)];return q
a,b=half(A,False),half(A,True);cd=B;b_B=b
for st,old in((a,A),(b,B),(cd,CD),(EF,EF)):st['n']=old['n'];st['fact']=dict(st['fact'],label=old['fact']['label'])
T,Th=footprint(9030,-6900,8300);cut=[]
# Which side of the line the island lies on, and so the platform across from it.
isl=Line([(x,0,z) for x,z in [c[:2] for c in cd['P'][0]['c']]]);p0=cd['P'][0]['c'][7];s0=L.s(*p0[:2]);side=min((-1,1),key=lambda k:-math.dist(L.at(s0,3*k),p0[:2]))
# Canopies across the track, from the outlines and the photos: first and last metre along the line.
SPAN={'Terminals E & F':((-6526,8110),(-6530,8170)),'Terminals C & D':((-6636,8310),(-6695,8349)),'Terminal B':((-6884,8424),(-6952,8442)),'Terminal A':((-7043,8465),(-7111,8482))}
W=5.8
for st in(a,b,cd,EF):
 s0,s1=sorted(L.s(*p) for p in SPAN[st['fact']['label']]);D=deck(L,s0,s1,side,W,1.2,glass=1)
 # The way out: at the end away from the walkway.
 q=ramp(L,*{'Terminals E & F':(s0,-1),'Terminals C & D':(s0,-1),'Terminal B':(s1,1),'Terminal A':(s0,-1)}[st['fact']['label']],side,W,1.2)
 end=1 if abs(L.s(q[1],q[3])-s0)<1 else 2;e=D[3][end][2];x,z=q[1],q[3];l=math.dist((e[0][0],e[0][2]),(e[1][0],e[1][2]));t=math.dist((e[0][0],e[0][2]),(x,z))/l;m=1.05/l;lerp=lambda t:[r2(e[0][i]+(e[1][i]-e[0][i])*t) for i in range(3)]
 D[3][end]=['f',1.1,[e[0],lerp(t-m)]]
 if t+m<.99:D[3].append(['f',1.1,[lerp(t+m),e[1]]])
 st['S'].append(q);add(st,D);cut.append(whole(st).buffer(2.6))
 out['set'].append(st)
# Everything of the terminal within reach of the line, its walkways apart.
WALKS=[[(-6598,8149),(-6486,8184),(-6487.5,8199),(-6600,8164)],[(-6636,8260),(-6570,8321),(-6580,8334),(-6645,8271)],[(-6729,8334),(-6717,8330),(-6688,8408),(-6700,8413)],[(-6886,8398),(-6875,8395),(-6858,8463),(-6870,8467)],[(-7127,8470),(-7118,8466),(-7104,8520),(-7115,8527)]]
walk=[T.intersection(Polygon(w)) for w in WALKS];near=sh.union_all([L.L.buffer(22).intersection(box(*b)) for b in((-7125,8400,-6880,8540),(-6722,8290,-6580,8400),(-6560,8080,-6490,8200))]);low=T.intersection(sh.union_all([*cut,near])).difference(sh.union_all(walk))
rest=T.difference(sh.union_all([*walk,low.buffer(.05)])).buffer(-.3).buffer(.3,join_style='mitre');out['trim']['9030']=rings(sh.union_all([q for q in polys(rest) if q.area>60]).simplify(.05))
for w in walk:
 q=big(w.simplify(.3));out['blocks'].append(dict(ring=rings(q)[0][0],y0=9.4,y1=13.6,look='walk'))
# The buildings with the stairs and lifts beside the platforms.
allp=sh.union_all([whole(s).buffer(.5) for s in(a,b,cd,EF)]+[L.L.buffer(2.4)]+[sh.union_all([LineString([(q[1],q[3]),(q[4],q[6])]).buffer(1.6) for q in s['S']]) for s in(a,b,cd,EF)]+[LineString([(p[0],p[2]) for p in path(t[2])]).buffer(2.4) for t in R['tracks'] if t[0]=='R' and abs(t[2][0]/100+6800)<700 and abs(t[2][2]/100-8300)<500])
for q in polys(low.difference(allp).buffer(-1).buffer(1,join_style='mitre')):
 if q.area>100:g=min(terrain(*p) for p in q.exterior.coords);out['blocks'].append(dict(ring=rings(q.simplify(.3))[0][0],y0=r2(g-.5),y1=9.4,look='stairs'))
out['omit']+=[422278,next(i for i in(b_[3] for t in(tile(-7080,8470)[0],tile(-7040,8470)[0]) for b_ in t['b']) if i in(422032,422692,4220392) or Polygon(footprint(i,-7080,8470)[0]).distance(Point(-7075,8472))<4 and i!=9030)]
mid=lambda st:L.s(*st['c'])
runs=[]
for r in air['runs']:
 M=Line(path(r['p']));runs.append(dict(st={st['n']:r2(M.s(*(EF['P'][0]['c'][6][:2] if st is EF else st['c']))) for st in(a,b,cd,EF)}))
out['runs']['AIR-WAR']=runs
# ---- Chestnut Hill East ----
tr=lambda i:path(R['tracks'][i][2])
def chain(ends):
 """Track pieces joined end to end, each found by its two ends."""
 P=[]
 for u,v in ends:
  for t in R['tracks']:
   if t[0]!='R':continue
   if math.dist((t[2][0]/100,t[2][2]/100),u)>400:continue
   q=path(t[2]);f=lambda p,w:math.dist((p[0],p[2]),w)<.6
   if f(q[0],u) and f(q[-1],v):break
   if f(q[0],v) and f(q[-1],u):q=q[::-1];break
  else:raise SystemExit(f'no track {u} {v}')
  P+=q[1:] if P else q
 return P
N=[(-3570.2,-14227.62),(-3591.34,-14243.55),(-3669.12,-14277.84),(-3705.51,-14279.28),(-3775.46,-14281.15)];tail=chain(zip(N,N[1:]))
M=[(-3598.12,-14243.24),(-3693.28,-14274.7),(-3730.69,-14275.58),(-3775.59,-14276.63)];south=Line(chain(zip(M,M[1:])));north=Line(tail)
che=json.loads(json.dumps(S['R','Chestnut Hill East']));che.update(P=[],F=[],E=[],W=[],S=[])
up=.24;g=lambda l,x,z:min((-1,1),key=lambda k:math.dist(l.at(l.s(x,z),3*k),(x,z)))
D=[deck(l,l.s(x0,z),l.s(x1,z),g(l,x0,z),w,up,roof=[]) for l,x0,x1,z,w in((north,-3677,-3775.4,-14285,5.6),(south,-3697,-3775.4,-14272,5.9))]
for d,(x0,x1) in zip(D,((-3727,-3775),(-3729,-3775))):
 d[0]['roof']=[[r2(abs(d[0]['c'][0][0]-x0)),r2(6*(len(d[0]['c'])-1))]];d[3].clear();add(che,d)
y=r2(north.y[-1]+up);link=[[-3775.4,-14288.3],[-3775.4,-14269.2],[-3785.2,-14269.4],[-3785.5,-14288.5]];che['F'].append(['p',[[[x,y,z] for x,z in link]]]);che['c']=[-3735,-14278];che['link']=dict(ring=link,y=y)
T,h=footprint(14271,-3770,-14270);che['house']=dict(house(T.intersection(box(-3800,-14269.0,-3750,-14240)).difference(whole(che).buffer(.4)),h,.7),id=14271);out['set'].append(che)
# The stop itself is as far in as the train goes: js/rail-plan.js holds it a train's half length from the end.
runs=[]
for r in next(s for s in R['services'] if s['id']=='TRE-CHE')['runs']:
 P=path(r['p']);flip=math.dist((P[0][0],P[0][2]),(-3780,-14290))<60;P=P[::-1] if flip else P;i=min(range(len(P)),key=lambda i:math.dist((P[i][0],P[i][2]),N[0]));Q=P[:i]+tail;old=sum(math.dist(p[::2],q[::2]) for p,q in zip(P[i:],P[i+1:]));new=north.L.length
 runs.append(dict(keep=[len(P)-i,0] if flip else [0,len(P)-i],add=pack(tail[::-1] if flip else tail),shift=r2(new-old) if flip else 0,side={'Chestnut Hill East':-1 if flip else 1},st={'Chestnut Hill East':0 if flip else r2(Line(Q).L.length)}))
out['runs']['TRE-CHE']=runs
# ---- station houses ----
def dress(n,fid,look,at,part=lambda q:q,**k):
 st=json.loads(json.dumps(S['R',n]));poly,h=footprint(fid,*at);st['house']=dict(house(part(poly).difference(whole(st).buffer(.3,join_style='mitre')),h,**k),id=fid,look=look);out['omit'].append(fid);out['set'].append(st);return st
dress('Olney',6391,'frame',(3500,-8995),steep=.6)
dress('Cheltenham',5273,'brick',(6030,-11711),steep=.6)
st=dress('Stenton',262426,'stone',(-1300,-11990),lambda q:big(q.difference(LineString([(-1262,-11980),(-1330,-12014)]).buffer(.1)).buffer(-1.9,join_style='mitre').buffer(1.9,join_style='mitre')),steep=.75)
# Ryers' outline is its canopy, drawn over the platform, and the small glass porch at the foot of the stairs.
P,h=footprint(423821,6555,-12350);ry=json.loads(json.dumps(S['R','Ryers']));porch=big(P.buffer(-1.5,join_style='mitre').difference(LineString([(6539,-12342),(6562,-12373)]).buffer(9.2)));out['omit'].append(423821);print('Ryers porch',porch.wkt[:90])
# ---- 30th Street ----
th=json.loads(json.dumps(S['R','Gray 30th St Station']));ring,y=R['extra'][0];c0,c1=[[(ring[i][k]+ring[j][k])/2 for k in(0,1)] for i,j in((0,3),(1,2))];n=31
w=r2(math.dist(ring[0],ring[3])*.985);th['P'].append(dict(roof=[],shed=[],pad=[],isl=1,up=1.2,g=-1,c=[[r2(c0[0]+(c1[0]-c0[0])*i/n),r2(c0[1]+(c1[1]-c0[1])*i/n),y] for i in range(n+1)],w=[w]*(n+1)))
Y=r2(y+1.2);R3=[[p[0],Y,p[1]] for p in ring];th['F'].append(['p',[R3]]);th['E']+=[[R3[0],R3[1]],[R3[3],R3[2]]]
# The stairs at its east end are a guess: they copy those of the other two.
u=[(c1[k]-c0[k])/math.dist(c0,c1) for k in(0,1)];foot=[c1[0]+u[0]*22.5,c1[1]+u[1]*22.5];mid=lambda e:[r2(c1[0]+(e[0]-c1[0])/abs(math.dist(e[::2],c1))*1.05),Y,r2(c1[1]+(e[2]-c1[1])/math.dist(e[::2],c1)*1.05)]
th['S'].append(['o',r2(c1[0]),Y,r2(c1[1]),r2(foot[0]),r2(terrain(*foot)),r2(foot[1]),.95])
th['W']+=[['f',1.1,[R3[0],R3[3]]],['f',1.1,[R3[1],mid(R3[1])]],['f',1.1,[mid(R3[2]),R3[2]]]]
for p in th['P']:p.update(roof=[[9000,9001]],cover=1)
th['shed']=dict(ring=[[-1682.6,-503.2],[-1494.4,-477.6],[-1501.8,-434.2],[-1689.3,-460.6]],y=r2(max(c[2] for p in th['P'] for c in p['c'])+7.2))
out['set'].append(th);out['extra']=[]
# The City's outlines count the bridge of Country Lane over the creek as a house, 10.4 m tall.
out['omit'].append(17785)
out['poles']=[[-1690,-1494,-506,-433]]
# Outlines that railpack.py trimmed lost their inner yards.
for x,z,fid in((2356,-1894,6703),):
 P,_=footprint(fid,x,z);old=sh.union_all([Polygon(q[0],q[1:]) for q in R['trim'][str(fid)]]);out['trim'][str(fid)]=rings(old.intersection(P))
for b in out.pop('blocks'):
 c=Polygon(b['ring']).centroid;min((a_ for a_ in(a,b_B,cd,EF)),key=lambda s:min(math.dist((c.x,c.y),q[:2]) for p in s['P'] for q in p['c'])).setdefault('blocks',[]).append(b)
json.dump(out,open(MAP/'station-fix.json','w'),separators=(',',':'))
print([ (s['n'],s['c'],len(s['P'])) for s in out['set']],'omit',out['omit'],'blocks',[(s['n'],len(s['blocks'])) for s in out['set'] if 'blocks' in s],'runs',[(k,[r['st'] for r in v]) for k,v in out['runs'].items()],(MAP/'station-fix.json').stat().st_size)
