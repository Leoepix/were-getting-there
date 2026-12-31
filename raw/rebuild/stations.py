"""Shape every train and trolley station that has platforms.

Platforms come from the mapped ones (halts.py) and lie against the tracks as
settled by railnet.py. Below ground each gets stairs, a mezzanine where there
is room, and street entrances on real sidewalk clear of buildings, roads and
other tunnels. In the open each gets steps or a ramp down to the real ground.
Everything leaves here as plain shapes in metres: floors, stairs, walls, rails,
columns, holes. js/stations.js draws them and walks on them.
"""
import math
from collections import defaultdict
from functools import lru_cache
import numpy as np,shapely as sh,shapely.ops
from scipy.spatial import cKDTree
from grade import terrain
from graph import root,unpack
from halts import PLAT,run_stops
from metro import Street
from stationfacts import HOUSE,facts,platform as scanned
from streetdoors import doors
EDGE=dict(S=1.55,R=1.66,T=1.42);CEIL=dict(S=4.35,T=4.35,R=4.9);HALF=.95;RISE=.62
WHY={};DOORWAY=110
HIGH=dict(S=1.17,R=1.2,T=.3);LOW=.24
r2=lambda v:round(float(v),2)
class World:
 """What stands and runs near a point."""
 def __init__(s,X,use,G,under):
  s.street=Street();s.P=np.vstack([X[m][use[m]][:,[0,2]] for m in X]);s.Y=np.concatenate([X[m][use[m]][:,1] for m in X]);s.M=np.concatenate([[m]*use[m].sum() for m in X])
  el=unpack(root/'map/metro.bin');L=np.array([p[:5] for p in el['line']]);s.el=el
  T=np.gradient(L[:,[0,2]],axis=0);T/=np.hypot(*T.T)[:,None];N=np.column_stack([-T[:,1],T[:,0]]);s.elN=N;s.elL=L
  e=np.vstack([L[:,[0,2]]+N*L[:,3:4]*g for g in(-1,1)]);s.P=np.vstack([s.P,e]);s.Y=np.r_[s.Y,L[:,1],L[:,1]];s.M=np.r_[s.M,['L']*len(e)]
  s.low={}
  # Nodes stand up to 10 m apart: fill in, or a wall slips between two of them.
  for m,g in G.items():
   if m!='S':s.dig(X[m],g,use[m]&~under[m],m)
   ok=use[m][g.a]&use[m][g.b];A,B=X[m][g.a[ok]],X[m][g.b[ok]];n=np.ceil(np.hypot(*(B-A)[:,[0,2]].T)/2.4).astype(int)
   q=np.vstack([A[n==k]+(B-A)[n==k]*(j/k) for k in np.unique(n) if k>1 for j in range(1,k)]);s.P=np.vstack([s.P,q[:,[0,2]]]);s.Y=np.r_[s.Y,q[:,1]];s.M=np.r_[s.M,[m]*len(q)]
  s.tree=cKDTree(s.P)
  s.taken=[];s.box=[];s.stairs=[]
  at=lambda q,v:L[min(len(L)-1,int(q/3)),[0,2]]+N[min(len(L)-1,int(q/3))]*v
  for name,q,isl,under,y,doors in el['stations']:
   if under:
    s.box.append((sh.LineString([at(q+o,0) for o in range(-57,58,3)]).buffer(9,cap_style='flat'),y-.3,y+9))
    for d,g,a,*r in doors:
     if a is not None and r:s.taken.append(sh.LineString([at(a+d*o,g*r[0]) for o in range(-3,13,3)]).buffer(1.3,cap_style='flat'))
 def dig(s,X,g,use,m):
  """Corners of the 4 m land grid that js/rails.js grade() takes down to an open track."""
  i=np.arange(g.n);i=i[use[g.a[i]]&use[g.b[i]]];A,B=X[g.a[i]],X[g.b[i]];t=(B-A)[:,[0,2]];l=np.maximum(np.hypot(*t.T),1e-6);nn=np.column_stack([-t[:,1],t[:,0]])/l[:,None]
  for f in np.linspace(0,1,6):
   for o in(-1.95,0,1.95):
    P=A+(B-A)*f;q=np.floor((P[:,[0,2]]+nn*o)/4).astype(int)
    for (u,v),y in zip(q.tolist(),P[:,1]-.07):
     for k in((u,v),(u+1,v),(u,v+1),(u+1,v+1)):
      if y<s.low.get(k,1e9):s.low[k]=y
 def ground(s,x,z):
  """The land as drawn, dug down beside open track."""
  h=terrain(x,z)
  if h is None:return None
  u,v=math.floor(x/4),math.floor(z/4);a,b=x/4-u,z/4-v
  def c(i,j):
   y=s.low.get((u+i,v+j))
   t=terrain((u+i)*4+1e-4,(v+j)*4+1e-4) or h
   return y if y is not None and y<t<y+9 else t
  return c(0,0)*(1-a-b)+c(1,0)*a+c(0,1)*b if a+b<=1 else c(1,1)*(a+b-1)+c(1,0)*(1-b)+c(0,1)*(1-a)
 @lru_cache(maxsize=None)
 def page(s,a,b):
  f=root/f'map/{a}_{b}.bin';out=[]
  if f.exists():
   for t in unpack(f).values():
    for h,rings,_,fid in t['b']:
     if len(rings[0])>2:out.append((sh.make_valid(sh.Polygon(rings[0])),h,fid,rings))
  return sh.STRtree([v[0] for v in out]),out
 def near(s,g,d=0):
  """Footprints within d metres of a shape."""
  x0,z0,x1,z1=g.bounds;k={(math.floor(x/1024),math.floor(z/1024)) for x in(x0-90,x1+90) for z in(z0-90,z1+90)};out=[]
  for a,b in k:
   t,v=s.page(a,b)
   if v:out+=[v[i] for i in t.query(g,'dwithin',d)]
  return out
 def on_street(s,p,t):
  s.along(p);g=sh.Point(p)
  for i in s.roads.query(g,'dwithin',8):
   u=s.road[i][1]-s.road[i][0]
   if abs(u@t)>.9*np.hypot(*u) and s.roads.geometries[i].distance(g)<8:return True
  return False
 def along(s,p):
  """The ways the nearest streets run: a stair on a sidewalk lies beside one of them."""
  if not hasattr(s,'road'):
   s.road=[(np.array(a),np.array(b)) for r in unpack(root/'map/network.bin')['street'] for a,b in zip(r[6][:-1],r[6][1:])];s.roads=sh.STRtree([sh.LineString(v) for v in s.road])
  g=sh.Point(p);out=[]
  for i in sorted(s.roads.query(g,'dwithin',32),key=lambda i:s.roads.geometries[i].distance(g)):
   t=s.road[i][1]-s.road[i][0];l=np.hypot(*t)
   if l>4 and all(abs(t@o)/l<.94 for o in out):out.append(t/l)
  return out[:2] or [np.array([1.,0])]
 def rail(s,x,z,r,y0,y1,skip=()):
  """A track within r metres whose train or tunnel fills heights y0 to y1."""
  return any(s.Y[i]-.3<y1 and s.Y[i]+4.5>y0 for i in s.tree.query_ball_point((x,z),r) if i not in skip)
class Line:
 """A track window measured in metres along and metres to the right."""
 def __init__(s,P,Y,L,a,b):
  k=np.arange(a,b+.01,3.);s.s=k;s.p=np.column_stack([np.interp(k,L,P[:,i]) for i in(0,1)]);s.y=np.interp(k,L,Y)
  t=np.gradient(s.p,axis=0);t=np.column_stack([np.convolve(np.pad(t[:,i],2,'edge'),np.ones(5)/5,'valid') for i in(0,1)]);s.t=t/np.hypot(*t.T)[:,None];s.n=np.column_stack([-s.t[:,1],s.t[:,0]])
 def at(s,q,v):
  i=lambda a:np.interp(q,s.s,a);e=min(0,q-s.s[0]) or max(0,q-s.s[-1]);return np.array([i(s.p[:,0])+i(s.n[:,0])*v+i(s.t[:,0])*e,i(s.p[:,1])+i(s.n[:,1])*v+i(s.t[:,1])*e])
 def loc(s,x,z):
  d=np.array([x,z])-s.p;k=int((d**2).sum(1).argmin());return s.s[k]+d[k]@s.t[k],d[k]@s.n[k]
 def h(s,q):return float(np.interp(q,s.s,s.y))
def poly_mid(L,g,e,far):i=len(L.s)//2;return L.at(L.s[i],g*(e+float(far[i]))/2)
def big(g):return max((v for v in getattr(g,"geoms",[g]) if v.geom_type=="Polygon"),key=lambda v:v.area,default=sh.Polygon())
def band(A,B):return big(sh.make_valid(sh.Polygon(np.vstack([A,B[::-1]]))))
def polys(g):return [v for v in getattr(g,'geoms',[g]) if v.geom_type=='Polygon' and v.area>.02]
def simple(g):
 """Pieces the game's own triangulator can't get wrong: anything with holes or many corners comes as triangles."""
 for c in polys(g):
  c=c.simplify(.004)
  if len(c.interiors)==0 and len(c.exterior.coords)<8:yield c
  else:yield from polys(sh.constrained_delaunay_triangles(sh.set_precision(c,.01)))
def lines(g):
 if g.geom_type=='LinearRing':g=sh.LineString(g.coords)
 g=sh.line_merge(g) if g.geom_type=='MultiLineString' else g
 return [v for v in getattr(g,'geoms',[g]) if v.geom_type=='LineString' and v.length>.05]
class Station:
 def __init__(s,w,mode,name,y,under):
  s.w,s.mode,s.name,s.y,s.under=w,mode,name,y,under;s.lines=set();s.plats=[];s.F=[];s.S=[];s.W=[];s.H=[];s.C=[];s.E=[];s.note=[];s.fact=facts(mode,name);s.used=[]
 def platform(s,L,g,a,b,k,near,mv=0):
  """One platform on side g of a track, a to b along it."""
  e=EDGE[s.mode];n=len(L.s);poly=PLAT[k][1] if k is not None else None;wide=poly.area/(b-a) if poly is not None and poly.geom_type=='Polygon' else None
  def beside(g):
   """The nearest track that runs along most of the platform: distance and height at each step."""
   hit=[[] for _ in range(n)]
   for i in range(n):
    for x,z,y in near(L.p[i],22):
     d=np.array([x,z])-L.p[i];q=(d@L.n[i])*g
     if abs(d@L.t[i])<4.2 and q>2.6 and abs(y-L.y[i])<1.3:hit[i].append((q,y))
   for D in np.arange(3,20,.5):
    v=np.full(n,np.nan);yy=np.full(n,np.nan)
    for i,h in enumerate(hit):
     h=[c for c in h if abs(c[0]-D)<(3 if s.fact.get('island') else 1.1)]
     if h:v[i],yy[i]=min(h,key=lambda c:abs(c[0]-D))
    ok=np.isfinite(v)
    if ok.mean()>.6:
     D=float(np.median(v[ok]));v=np.where(np.abs(v-D)<(4 if s.fact.get('island') else 1.6),v,np.nan);ok=np.isfinite(v);q=L.s
     return D,np.interp(q,q[ok],v[ok]),np.interp(q,q[ok],yy[ok])
   return 99.,np.full(n,99.),L.y
  D,v,yy=beside(g)
  if k is None and not s.fact.get('side') and s.mode!='T':
   D2,v2,y2=beside(-g)
   if 2.1<=D2-2*e<=10 and not 2.1<=D-2*e<=10:g,D,v,yy=-g,D2,v2,y2
  if D-2*e<2.1:
   # Only one of a pair of platforms is mapped. The other stands outside its own track.
   D2,v2,y2=beside(-g)
   if D2-2*e>=2.1:g,D,v,yy=-g,D2,v2,y2;s.note.append('mirrored')
   else:s.note.append(f'no room {D-2*e:.1f}')
  W=s.fact.get('width') or min(6.,max(2.6,wide or dict(S=3.8,R=3.4,T=3.2)[s.mode]));gap=D-2*e
  isl=2.1<=gap<=max(14 if s.fact.get('island') else 9.5,(wide or 0)+2.5,2*mv-2*e+1.5) and s.mode!='T'
  if isl:v=np.convolve(np.pad(v,2,'edge'),np.ones(5)/5,'valid');far=v-e
  else:far=np.full(n,max(e+1.6,min(e+W,float(np.percentile(v,8))-e-.5)));yy=L.y
  A=L.p+L.n*(e*g);B=L.p+L.n*(far*g)[:,None];P=band(A,B)
  p=dict(L=L,g=g,isl=isl,A=A,B=B,poly=P,far=far,yb=yy,a=a,b=b,up=0,wells=[],k=k,roof=None,shed=[],pad=[]);c=poly_mid(L,g,e,far)
  p.update(scanned(s.mode,s.name,*c) if not s.under else {});p['up']=(HIGH[s.mode] if p.get('high',1) else LOW) if p.get('up') in(None,0) else p['up'];s.plats.append(p);return p
 def mine(s,e):
  """Whether this station is the nearest one below ground to a mapped entrance."""
  d=lambda v:min(sh.Point(e).distance(p['poly']) for p in v.plats) if v.plats else 1e9
  me=d(s);return all(v is s or not v.under or d(v)>=me for v in s.others)
 def height(s,p,x,z):
  q,v=p['L'].loc(x,z);v=abs(v);i=lambda a:float(np.interp(q,p['L'].s,a));y0=i(p['L'].y);f=i(p['far'])
  return y0+(i(p['yb'])-y0)*min(1,max(0,v/(f+EDGE[s.mode]))) if p['isl'] else y0
 def slab(s,p,poly,style='p',up=None):
  L=p['L'];step=9
  for a in np.arange(L.s[0]-30,L.s[-1]+30,step):
   q=sh.make_valid(sh.Polygon([L.at(a,-22),L.at(a+step,-22),L.at(a+step,22),L.at(a,22)]))
   for c in simple(sh.make_valid(poly).intersection(q)):
    s.F.append([style,[[[r2(x),r2(s.height(p,x,z)+(p['up'] if up is None else up)),r2(z)] for x,z in r.coords[:-1]] for r in(c.exterior,*c.interiors)]])
 def flat(s,poly,y,style):
  for c in simple(poly):s.F.append([style,[[[r2(x),r2(y),r2(z)] for x,z in r.coords[:-1]] for r in(c.exterior,*c.interiors)]])
 def clear(s,line,y,h):
  """The parts of a wall that leave room for every train beside it."""
  out=lines(line)
  if not out:return out
  w=s.w;u=[]
  for l in out:
   c=l.centroid;r=l.length/2+max(3,math.hypot(l.bounds[2]-l.bounds[0],l.bounds[3]-l.bounds[1]))
   for j in w.tree.query_ball_point((c.x,c.y),r):
    if w.M[j]=='L':continue
    o=sh.Point(w.P[j]);d=l.distance(o)
    if d>1.62:continue
    b=y(*w.P[j]) if callable(y) else y
    if b<w.Y[j]+3.8 and b+h>w.Y[j]+.3:u.append(o.buffer(1.9))
  return lines(sh.union_all(out).difference(sh.union_all(u))) if u else out
 def wall(s,style,line,y,h):
  """A wall along a line; y is a number or a function of position."""
  for l in s.clear(line,y,h):s.W.append([style,r2(h),[[r2(x),r2(y(x,z) if callable(y) else y),r2(z)] for x,z in l.segmentize(6 if callable(y) else 40).coords]])
 def stair(s,a,b,ya,yb,kind,hw=HALF):
  a,b=np.array(a),np.array(b);s.S.append([kind,r2(a[0]),r2(ya),r2(a[1]),r2(b[0]),r2(yb),r2(b[1]),hw]);return foot(a,b,hw)
def foot(a,b,hw=HALF,ext=0):
 a,b=np.array(a,float),np.array(b,float);t=(b-a)/np.hypot(*(b-a));n=np.array([-t[1],t[0]])*hw;a=a-t*ext;b=b+t*ext;return sh.Polygon([a-n,a+n,b+n,b-n])
class Frame:
 def __init__(s,o,t):s.o=np.array(o);s.t=np.array(t)/np.hypot(*t);s.n=np.array([-s.t[1],s.t[0]])
 def __call__(s,q,v):return s.o+s.t*q+s.n*v
 def inv(s,p):d=np.array(p)-s.o;return d@s.t.T,d@s.n.T
 def box(s,a,b,u,v):return sh.Polygon([s(a,u),s(b,u),s(b,v),s(a,v)])
def entrances(st,fr,base,yb,mouths,want=4,reach=26,inside=True,ban=None):
 """Street stairs out of a level: [(foot, head, ground)], and the passages to them."""
 w=st.w;S,V=fr.inv(np.array(base.exterior.coords));s0,s1,v0,v1=S.min(),S.max(),V.min(),V.max();out=[]
 def no(k):WHY[k]=WHY.get(k,0)+1
 def test(a,t,loose,hw=HALF):
  n=np.array([-t[1],t[0]]);g=terrain(*a)
  if g is None:return no('noground')
  for _ in range(3):
   run=(g-yb)/RISE
   if run<1.5:return no('short')
   h=terrain(*(a+t*run))
   if h is None:return no('offmap')
   g=h
  run=(g-yb)/RISE;b=a+t*run
  for f in np.linspace(-.05,1.06,13):
   # The opening in the sidewalk is as long as the stair, kerb and rail included.
   if any(w.street.paved(*(a+t*run*f+n*o)) for o in(-hw-.2,0,hw+.2)):return no('paved')
  for f in np.linspace(-.12,1,8):
   p=a+t*run*f;y=yb+(g-yb)*max(0,f);top=terrain(*p)
   if top is None:return no('offmap2')
   if w.rail(*p,hw+2.15,y-.35,y+2.5):return no('rail')
   if top-y<3.2 and y<top+.1:
    for o in(-hw-.2,0,hw+.2) if not loose else(-hw-.05,0,hw+.05):
     q=p+n*o
     if w.near(sh.Point(q),.25 if not loose else .1):return no('built')
   for bx,lo,hi in w.box:
    if lo<y+2.4 and hi>y-.2 and bx.distance(sh.Point(p))<1.2:return no('box')
  for d in(.6,1.4):
   if w.near(sh.Point(b+t*d),.4):return no('front')
  r=foot(a,b,hw+.4,.6)
  if any(r.intersects(q) for q in w.taken):return no('taken')
  return b,g
 def beside(a,t):
  """A street stair runs parallel to its street, whatever way the platform below lies."""
  best=max((o*g for o in w.along(a) for g in(1,-1)),key=lambda o:o@t);return best if best@t>.7 else t
 def passage(a,t,hw=HALF):
  n=np.array([-t[1],t[0]]);room=sh.Polygon([a+n*hw,a-n*hw,a-n*hw-t*2.6,a+n*hw-t*2.6]);c=sh.Point(a-t*1.3)
  if base.contains(room):return room
  q=np.array(sh.ops.nearest_points(base,c)[0].coords[0]);d=np.array(c.coords[0])-q;l=np.hypot(*d)
  if l>.1:q=q-d/l*.4
  if l<=1.2:return big(room.difference(sh.Polygon([a+n*9,a-n*9,a-n*9+t*9,a+n*9+t*9])))
  # Straight to the foot, or round the side of a stair that climbs back over its own passage.
  foe=foot(a,a+t*9,hw+.12);e=np.array(c.coords[0]);way=None
  for v in(0,hw+1.6,-hw-1.6):
   path=[q,e] if not v else [q,e+n*v,e]
   if v and np.hypot(*(e+n*v-q))<.5:path=[q,e]
   way=big(sh.LineString(path).buffer(1.3,cap_style='flat',join_style='mitre').union(room).difference(foe))
   if not way.buffer(.05).contains(room.buffer(-.1)) or way.intersection(base).area<.35:continue
   # Wide enough all along, past the stair's own shaft.
   free=big(base.union(way.buffer(.02,join_style='mitre')).difference(foe).buffer(-.42));spot=room.difference(foe).buffer(-.42)
   if spot.is_empty or free.intersects(spot):return way
  return sh.Polygon()
 def whole(a,b,hw):
  """A shaft through the floor must leave it in one piece."""
  f=foot(a,b,hw);return big(base.difference(f)).area>=base.area-f.intersection(base).area-1
 def clear(way):
  # It must really join the level it serves, wide enough to walk through.
  if way.is_empty or way.intersection(base).area<.35:return False
  core=base.union(way.buffer(.02)).buffer(-.5);mine=[q for q in polys(core) if q.intersects(way.buffer(-.5))]
  if len(mine)!=1 or mine[0].area<min(12.,max(v.area for v in polys(base.buffer(-.5)))*.4):return False
  if ban is not None and way.intersects(ban):return False
  x,z=way.centroid.coords[0]
  pts=[p for p in way.segmentize(2.5).exterior.coords]
  return not any(w.rail(*p,2.3,yb-.3,yb+2.9) for p in pts) and not any(lo<yb+2.6 and hi>yb-.2 and bx.intersects(way) for bx,lo,hi in w.box)
 # Where the real entrances are: the head of the stair within a few metres of the mapped spot.
 hub=np.array(base.centroid.coords[0]);REAL=[]
 for x,z,way,name,lift in doors():
  e=np.array([x,z]);far=base.distance(sh.Point(e))
  if far<(DOORWAY if ban is None else 45) and st.mine(e) and not any(np.hypot(*(e-o))<4 for o in st.used):REAL.append((far,e,way))
 for far,e,known in sorted(REAL,key=lambda v:v[0]):
  if len(out)>=8:break
  dirs=[]
  if known:dirs=[(0,-np.array(known))]
  else:
   for t0 in w.along(e):
    for sg in(1,-1):t=t0*sg;dirs.append((0 if (hub-e)@t<0 else 1.6,t))
  C=[]
  for pen,t in dirs:
   n=np.array([-t[1],t[0]])
   for u in np.arange(-6,6.1,1):
    for v in np.arange(-3.5,3.6,.5):C.append((pen+math.hypot(u,v*1.3),*(e+t*u+n*v),*t))
  hit=None;WHY.clear()
  for loose,hw in((0,st.fact.get('hw',HALF)),(0,HALF),(1,.8),(1,.62)):
   for c,x,z,tx,tz in sorted(C):
    t=np.array([tx,tz]);h=np.array([x,z]);g=terrain(x,z)
    if g is None or w.street.paved(x,z):continue
    a=h-t*max(1,(g-yb)/RISE);r=test(a,t,loose,hw)
    if not r:continue
    way=passage(a,t,hw)
    if not clear(way) or not whole(a,r[0],hw) or any(way.intersects(foot(o[0],o[1],1.3)) or foot(a,r[0],1.3).intersects(o[3]) for o in out):no('way');continue
    if any(foot(a,r[0],1.3,.4).intersects(m) or way.intersects(m) for m in mouths):continue
    hit=(a,*r,way,('real',len(out)),hw);break
   if hit:break
  if hit:out.append(hit);st.used.append(e);w.taken.append(foot(a,r[0],1.35,.6))
  else:st.note.append(f'no way to the entrance at {e[0]:.0f},{e[1]:.0f} {WHY}')
 if len(out)>=(2 if inside or st.mode!='T' else 1):return out
 for loose in(0,1):
  for side in(1,-1):
   for d in(1,-1):
    if len(out)>=want or any(o[4]==(side,d) for o in out):continue
    C=[]
    for q in np.arange(s0-14,s1+14.1,2):
     for v in np.arange(0 if inside else max(abs(v0),abs(v1))+1,max(abs(v0),abs(v1))+reach,1.):
      vv=side*v;ins=s0+3<q<s1-3 and v0+1.2<vv<v1-1.2
      if v0-1.2<=vv<=v1+1.2 and not ins and not(vv>v1-.2 or vv<v0+.2) and s0<q<s1:continue
      cost=abs(q-(s1-4 if d>0 else s0+4))*.5+max(0,vv-v1,v0-vv)*1.0+(2 if ins else 0);C.append((cost,q,vv))
    C.sort()
    for cost,q,vv in C[:420 if loose<2 else 160]:
     a=fr(q,vv);t=beside(a,fr.t*d);r=test(a,t,loose)
     if not r:continue
     way=passage(a,t)
     if not clear(way) or not whole(a,r[0],HALF) or any(way.intersects(foot(o[0],o[1],1.3)) or foot(a,r[0],1.3).intersects(o[3]) for o in out):continue
     if any(foot(a,r[0],1.3,.4).intersects(m) or way.intersects(m) for m in mouths):continue
     out.append((a,*r,way,(side,d),HALF));w.taken.append(foot(a,r[0],1.35,.6));break
  if len(out)>=2:break
 if len(out)<2:
  # Too little along the platform: any direction, any spot nearby.
  C=[]
  for q in np.arange(s0-24,s1+24.1,4):
   for v in np.arange(v0-34,v1+34.1,4):
    C.append((sh.Point(fr(q,v)).distance(base),q,v))
  C.sort()
  for c,q,v in C[:900]:
   for k in range(4):
    an=math.atan2(fr.t[1],fr.t[0])+k*math.pi/2;a=fr(q,v);t=beside(a,np.array([math.cos(an),math.sin(an)]));r=test(a,t,1)
    if r and clear(way:=passage(a,t)) and not any(way.intersects(foot(o[0],o[1],1.3)) or foot(a,r[0],1.3).intersects(o[3]) or np.hypot(*(o[0]-a))<14 for o in out) and not any(foot(a,r[0],1.3,.4).intersects(m) or way.intersects(m) for m in mouths):out.append((a,*r,way,(0,k),HALF));w.taken.append(foot(a,r[0],1.35,.6));break
   if len(out)>2:break
 return out
def straight(st,p,want):
 """Stairs climb straight from the platform to the street."""
 m=st.mode
 q=np.array(p['poly'].exterior.coords);f2=Frame(p['poly'].centroid.coords[0],p['L'].t[len(p['L'].s)//2]);track=sh.LineString(p['L'].p).buffer(EDGE[m]-.02,cap_style='flat')
 got=entrances(st,f2,p['poly'],st.y+p['up'],[],want=want,ban=track,inside=p['isl']);whole=p['poly'];used=[]
 for a,b,g,way,_,hw in got:
  f=foot(a,b,hw);new=big(whole.union(way.buffer(.02,join_style='mitre')).difference(f))
  if not new.buffer(-.3).intersects(way.buffer(-.4)) or new.area<whole.area-f.area-1 or new.intersection(whole).area<whole.area-f.intersection(whole).area-1:continue
  whole=new;st.stair(a,b,st.y+p['up'],g,'s',hw);p['wells'].append(f);used.append(f)
 if not used:st.note.append('no way out')
 finish(st,p,whole,used,st.y+p['up'],None)
def mezzanine(st,fr,hall,use,mezz,top,want):
 """One fare hall: floor, walls, flights down and street stairs up."""
 wells=[foot(a,b) for _,a,b,_ in use];got=entrances(st,fr,hall,mezz,[q.buffer(.9) for q in wells],want=want)
 whole=hall
 for a,b,g,way,*_ in got:whole=whole.union(way.buffer(.02,join_style='mitre'))
 ups=[foot(a,b,o[-1]) for a,b,*o in got];whole=big(whole.buffer(0));ceil=mezz+2.6
 for a,b,g,way,_,hw in got:st.stair(a,b,mezz,g,'s',hw)
 if not got:st.note.append('no way out')
 shell=whole;floor=whole
 for q in wells+ups:floor=floor.difference(q)
 st.flat(floor,mezz,'m');st.flat(shell.difference(sh.union_all(ups)) if ups else shell,ceil,'c')
 mouth=[sh.LineString([a+n,a-n]).buffer(.06) for a,b,*o in got for t in[(b-a)/np.hypot(*(b-a))] for n in[np.array([-t[1],t[0]])*o[-1]]]
 # Outer walls, open where a street stair leaves; the sides of stairs rising inside.
 edge=big(shell.difference(sh.union_all(ups)) if ups else shell).exterior
 st.wall('t',edge.difference(sh.union_all(mouth)) if mouth else edge,mezz,2.6)
 for (p,a,b,h0),q in zip(use,wells):
  st.stair(a,b,h0,mezz,'i');p['wells'].append(q);t=(b-a)/np.hypot(*(b-a));n=np.array([-t[1],t[0]])*HALF
  head=sh.LineString([b+n,b-n]).buffer(.06);st.wall('r',q.exterior.difference(head),mezz,1.05)
  if mezz-top>.05:st.wall('w',q.exterior,top,mezz-top)
def subway(st):
 """Mezzanine, stairs and entrances of an underground station."""
 w=st.w;m=st.mode;P=st.plats;c=np.mean([p['poly'].centroid.coords[0] for p in P],axis=0);L=P[0]['L'];i=int(((L.p-c)**2).sum(1).argmin());fr=Frame(c,L.t[i]);st.frame=fr
 allp=sh.union_all([p['poly'].buffer(.02) for p in P]);S,V=fr.inv(np.vstack([np.array(q.exterior.coords) for q in polys(allp)]));v0,v1=V.min(),V.max()
 top=st.y+CEIL[m];street=np.array([v for q in range(-45,46,15) for o in(v0,0,v1) if (v:=terrain(*fr(q,o))) is not None]);street=float(np.percentile(street,20)) if len(street) else st.y+12
 mezz=street-3.75;direct=mezz<top+.4;st.street=street
 if direct and st.fact.get('mezz') is not None:mezz=top+.4;direct=False
 if direct:
  # Shallow: stairs climb straight from the platform to the street.
  for p in P:straight(st,p,2)
  return
 st.mezz=mezz;rise=mezz-st.y;flights=[]
 long=min(p['b']-p['a'] for p in P);pos=[-1,1] if long<150 else [-3,-1,1,3]
 for p in P:
  L=p['L'];mid=(p['a']+p['b'])/2;run=(rise-p['up'])/RISE;wid=float(np.median(p['far']))-EDGE[m];cen=p['g']*(EDGE[m]+wid/2 if p['isl'] else EDGE[m]+wid-HALF)
  if p['isl'] and wid<3.2:st.note.append(f'narrow island {wid:.1f}')
  p['cen']=cen
  for k in pos:
   d=1 if k>0 else -1
   for more in(0,9,18,27,36,45):
    q=mid+(d*(4+more) if long<150 else k*long/9+d*more)
    if not p['a']+1<q<p['b']-1:break
    a=L.at(q,cen);h0=st.height(p,*a)+p['up'];b=L.at(q+d*(mezz-h0)/RISE,cen);ok=True
    for f in np.linspace(0,1.15,14):
     y=h0+(mezz-h0)*min(1,f);x=a+(b-a)*f
     over=mezz+1.1 if y+2.6>top else y+2.3   # past the platform's ceiling the shaft is open up to the hall
     if any(st.w.Y[j]-.3<over and st.w.Y[j]+4.5>y and abs(st.w.Y[j]-h0+1.1)>2 for j in w.tree.query_ball_point(x,2.9)) or any(lo<y+2.3 and hi>y and bx.distance(sh.Point(x))<1 for bx,lo,hi in w.box):ok=False
    if ok:flights.append((p,a,b,h0));break
 if not flights:st.note.append('no flight');[finish(st,p,p['poly'],[],None,top) for p in P];return
 heads=np.array([b for _,_,b,_ in flights]);hs,hv=fr.inv(heads);a0,a1=hs.min()-3.4,hs.max()+3.4;mids=(a0+a1)/2
 if a1-a0<34:a0,a1=mids-17,mids+17
 hall=fr.box(a0,a1,min(v0,hv.min()-2.4),max(v1,hv.max()+2.4))
 for r,lo,hi in w.box:
  if lo<mezz+2.8 and hi>mezz-.3:hall=hall.difference(r.buffer(.8))
 cut=[sh.Point(w.P[j]).buffer(2.5,4) for j in w.tree.query_ball_point(c,110) if w.Y[j]-.3<mezz+2.8 and w.Y[j]+4.4>mezz-.05]
 if cut:hall=hall.difference(sh.union_all(cut).buffer(1.6).buffer(-1.6))
 # A tunnel through the mezzanine's level splits it: each side is its own hall with its own ways out.
 parts=[(q,[f for f in flights if q.buffer(.1).contains(sh.Point(f[2]))]) for q in polys(hall)];parts=[v for v in parts if v[1] and v[0].area>30]
 for hall,use in parts:mezzanine(st,fr,hall,use,mezz,top,4 if len(parts)<2 else 2)
 done={id(f[0]) for _,u in parts for f in u}
 if sum(len(u) for _,u in parts)<len(flights):st.note.append(f'{len(flights)-sum(len(u) for _,u in parts)} flights cut')
 for p in P:
  if id(p) in done:finish(st,p,p['poly'],[],None,top)
  else:straight(st,p,2)
def finish(st,p,poly,ups,y,top):
 """Floor, ceiling and walls of one platform below ground."""
 L=p['L'];e=EDGE[st.mode];up=p['up'];lid=CEIL[st.mode]
 track=sh.LineString(L.p+L.n*(p['g']*e)).buffer(.12);sides=[track]
 if p['isl']:sides.append(sh.LineString(p['B']).buffer(.12))
 st.slab(p,poly);b=poly.exterior;sides=sh.union_all(sides);mouth=[]
 h=lambda x,z:st.height(p,x,z)
 for q in ups:
  c=np.array(q.exterior.coords);mouth.append(sh.LineString(c[:2]).buffer(.06))
 st.E+=[[[r2(x),r2(h(x,z)+up),r2(z)] for x,z in l.coords] for l in lines(b.intersection(sides))]
 rest=b.difference(sides)
 if mouth:rest=rest.difference(sh.union_all(mouth))
 st.wall('t',rest,lambda x,z:h(x,z)+(up if not p['isl'] else 0),lid-up if not p['isl'] else lid)
 over=poly
 for q in p['wells']:over=over.difference(q)
 # Ceiling, with the wells left open.
 for a in np.arange(L.s[0]-30,L.s[-1]+30,9):
  q=sh.make_valid(sh.Polygon([L.at(a,-22),L.at(a+9,-22),L.at(a+9,22),L.at(a,22)]))
  for c in simple(sh.make_valid(over).intersection(q)):st.F.append(['c',[[[r2(x),r2(h(x,z)+lid),r2(z)] for x,z in r.coords[:-1]] for r in(c.exterior,*c.interiors)]])
 wid=float(np.median(p['far']))-e;cen=p['g']*(e+wid/2)
 for q in np.arange(p['a']+6,p['b']-3,9):
  c=L.at(q,cen if p['isl'] else p['g']*(e+.85))
  if all(w.distance(sh.Point(c))>.9 for w in p['wells']) and poly.contains(sh.Point(c)):st.C.append([r2(c[0]),r2(h(*c)+up),r2(c[1]),r2(lid-up),1 if p['isl'] else 0])
def open_air(st):
 """Platforms under the sky, each with a way down to the real ground."""
 w=st.w;m=st.mode;e=EDGE[m]
 for p in st.plats:
  L,g,up=p['L'],p['g'],p['up'];h=lambda x,z:st.height(p,x,z)+up;sides=[sh.LineString(p['A']).buffer(.12)]
  if p['isl']:sides.append(sh.LineString(p['B']).buffer(.12))
  sides=sh.union_all(sides);poly=p['poly'];b=poly.exterior;rest=b.difference(sides);free=[];shut=[]
  for l in lines(rest):
   for a,c in zip(*(lambda k:(k[:-1],k[1:]))(np.array(l.segmentize(2).coords))):
    q=(a+c)/2;d=c-a;d=np.array([-d[1],d[0]])/np.hypot(*d);q=q+d*.5 if not poly.contains(sh.Point(q+d*.5)) else q-d*.5
    t=terrain(*q);(free if t is not None and abs(t-h(*q))<.36 else shut).append(sh.LineString([a,c]))
  way=[];n=len(L.s);fall=[]
  level=sum(q.length for q in free)
  if level<18:
   C=[]
   if not p['isl']:
    f=float(np.median(p['far']))
    for q in np.arange(p['a']+1.5,p['b']-1,4):
     for d in(-1,1):
      o=g*(f+1.05);a=L.at(q,o);C.append((min(q-p['a'],p['b']-q)*.15,a,L.at(q+d*4,o)-a,('side',q,d)))
     a=L.at(q,g*(f+.02));C.append((3+min(q-p['a'],p['b']-q)*.15,a,L.at(q,g*(f+4))-a,('out',q,0)))
   for d,q in((-1,L.s[0]),(1,L.s[-1])):
    o=g*float((p['far'][0 if d<0 else -1]+e)/2);a=L.at(q,o);C.append((0 if p['isl'] else 1,a,L.at(q+d*4,o)-a,('end',q,d)))
   got=[]
   for give in(0,.5,1.1):   # a tight site: closer to the rails, as at a crossing on foot
    if got:break
    for bias,a,t,k in C:
     t=t/np.hypot(*t);y=h(*a);nn=np.array([-t[1],t[0]])
     for slope in((.12,.3,RISE) if up>.6 else(.3,RISE)):
      g0=w.ground(*(a+t*3))
      if g0 is None:break
      ok=True
      for _ in range(4):
       run=max(1.2,abs(y-g0)/slope);gg=w.ground(*(a+t*run))
       if gg is None:ok=False;break
       g0=gg
      if not ok or run>70:continue
      end=a+t*run;sign=1 if g0<y else -1
      if abs(abs(y-g0)/slope-run)>.6+.1*run:continue
      bad=False
      for fr in np.linspace(.06,1.0,max(4,int(run/2.5))):
       x=a+t*run*fr;yy=y+(g0-y)*fr;gr=terrain(*x)
       if gr is None or gr>yy+.5 and sign>0:bad=True;break
       if k[0]=='end' and p['isl']:
        if w.tree.query(x)[0]<e+.75-give and w.rail(*x,e+.75-give,yy-1.5,yy+2.4):bad=True;break
       elif w.rail(*x,e+1.05-give,yy-1.2,yy+2.4):bad=True;break
       if not p['isl'] and yy-gr<2.6 and (w.near(sh.Point(x),.9) or w.street.paved(*x)):bad=True;break
      if bad:continue
      got.append((bias+run*.35+(0 if slope<.2 else 2 if slope<.5 else 4)+(3 if slope<.2 and run>24 else 0),a,end,y,g0,k,slope));break
   got.sort(key=lambda v:v[0])
   for v in got:
    if len(way)<2 and all(abs(v[5][1]-o[5][1])>25 for o in way) and not any(foot(v[1],v[2],1.2,.3).intersects(foot(o[1],o[2],1.2,.3)) for o in way):way.append(v)
   if not way and p['isl']:
    # On a viaduct the way down is through the platform.
    mid=(p['a']+p['b'])/2;o=g*float((np.median(p['far'])+e)/2)
    for q0 in(mid-20,mid+20,mid-40,mid+40,mid):
     for d in(-1,1):
      a=L.at(q0,o);y=h(*a);g0=w.ground(*a)
      if g0 is None or y-g0<3.4:continue
      for _ in range(3):
       end=L.at(q0+d*(y-g0)/RISE,o);gg=w.ground(*end);g0=gg if gg is not None else g0
      if any(w.near(sh.Point(a+(end-a)*f),.5) for f in(.6,.8,1)):continue
      if not way:way.append((0,a,end,y,g0,('down',q0,d),RISE))
  whole=poly;op=[]
  for _,a,b2,y,g0,k,sl in way:
   t=(b2-a)/np.hypot(*(b2-a));nn=np.array([-t[1],t[0]])*HALF
   if k[0]=='side':
    land=sh.Polygon([L.at(k[1]-k[2]*2.2,g*(float(np.median(p['far']))-.05)),L.at(k[1]-k[2]*2.2,g*(float(np.median(p['far']))+2)),L.at(k[1],g*(float(np.median(p['far']))+2)),L.at(k[1],g*(float(np.median(p['far']))-.05))]);whole=big(whole.union(land))
   st.stair(a,b2,y,g0,'o' if sl>.2 else 'r')
   if k[0]=='down':whole=whole.difference(foot(a,b2));op.append(None);p['wells'].append(foot(a,b2))
   else:op.append(sh.LineString([a+nn,a-nn]).buffer(.07))
  if level<3 and not way:st.note.append('no way down')
  whole,cutout=raised(st,p,whole)
  st.slab(p,whole);b=whole.exterior;st.E+=[[[r2(x),r2(h(x,z)),r2(z)] for x,z in l.coords] for l in lines(b.intersection(sides))]
  # The land beside the track is dug down to it. Where people walk on from the side, a paved strip bridges the dip.
  for l in lines(sh.line_merge(sh.union_all(free))) if free else []:
   for q0,q1 in zip(*(lambda k:(k[:-1],k[1:]))(np.array(l.segmentize(8).coords))):
    d=q1-q0;d=np.array([-d[1],d[0]])/np.hypot(*d);d=-d if poly.contains(sh.Point((q0+q1)/2+d*.5)) else d
    if any(w.tree.query(q+d*3.4)[0]<2.7 for q in(q0,q1,(q0+q1)/2)):continue
    out=[(q+d*3.4,max(h(*q)-.35,min(h(*q)+.35,(w.ground(*(q+d*3.4)) or h(*q))+.02))) for q in(q0,q1)]
    st.F.append(['p',[[[r2(q[0]),r2(y),r2(q[1])] for q,y in(lambda k:k if sh.Polygon([v[0] for v in k]).exterior.is_ccw==sh.Polygon(b).exterior.is_ccw else k[::-1])([(q0,h(*q0)),(q1,h(*q1)),out[1],out[0]])]]])
  rest=b.difference(sides)
  if cutout is not None:rest=rest.difference(cutout.buffer(.06))
  if free:rest=rest.difference(sh.union_all(free).buffer(.08))
  o2=[v for v in op if v is not None]
  if o2:rest=rest.difference(sh.union_all(o2))
  st.wall('f',rest,h,1.1)
  for q in p['wells']:
   c=np.array(q.exterior.coords);st.wall('f',q.exterior.difference(sh.LineString(c[:2]).buffer(.06)),h,1.05)
  p['whole']=whole;p['way']=way
def raised(st,p,whole):
 """The short high-level end that most low platforms have, with its ramp."""
 L=p['L'];g=p['g'];e=EDGE[st.mode];W=2*HALF
 for u,v in p['pad']:
  far=float(np.min(p['far']))-e
  if p['isl'] or far<W+.55:continue
  n=p['b']-p['a'];m=(u+v)/2;ln=min(9.,max(6.,v-u));a=min(max(m-ln/2,.3),n-ln-.3);b=a+ln;d=1 if m<n/2 else -1;run=(1.2-LOW)/.12
  a+=p['a'];b+=p['a'];foot0=(b if d>0 else a);end=foot0+d*run;at=lambda q,o:L.at(q,g*o);mid=e+.01+HALF
  strip=sh.Polygon([at(q,e) for q in np.linspace(a,b,5)]+[at(q,e+.02+W) for q in np.linspace(b,a,5)]);ramp=foot(at(end,mid),at(foot0,mid));new=big(whole.difference(strip.buffer(.01)).difference(ramp.buffer(.01)))
  if new.area<whole.area-strip.area-ramp.area-1.5 or any(q.intersects(strip.union(ramp)) for q in p['wells']):continue
  h=lambda x,z:st.height(p,x,z);st.slab(p,strip,up=1.2);x,z=at(end,mid);x2,z2=at(foot0,mid);st.stair((x,z),(x2,z2),h(x,z)+LOW,h(x2,z2)+1.2,'r')
  st.E.append([[r2(x),r2(h(x,z)+1.2),r2(z)] for x,z in(at(q,e) for q in np.linspace(a,b,4))])
  back=[sh.LineString([at(q,e+.02+W) for q in np.linspace(a,b,4)]),sh.LineString([at(a if d>0 else b,o) for o in(e,e+.02+W)])]
  for l in back:st.wall('w',l,lambda x,z:h(x,z)+LOW-.02,1.2-LOW);st.wall('f',l,lambda x,z:h(x,z)+1.2,1.1)
  p['raised']=[a-p['a'],b-p['a'],end-p['a']];return new,strip.union(ramp)
 p['pad']=[];return whole,None
def house(st):
 """The station house on its real footprint, under a hipped roof that follows any outline."""
 fid,look=HOUSE[st.name];c=st.plats[0]['poly'].centroid
 poly,h=next((v[0],v[1]) for v in st.w.near(c,140) if v[2]==fid);body=big(poly.difference(sh.union_all([p['whole'] for p in st.plats]).buffer(.4,join_style='mitre'))).simplify(.35)
 # A narrow arm of a footprint is a platform canopy, not the house.
 core=big(body.buffer(-3.6,join_style='mitre').buffer(3.6,join_style='mitre'))
 if body.area>700 and .1*body.area<core.area<.75*body.area:body=core.simplify(.35)
 if body.area<25:print('no room for the house at',st.name,round(poly.area),round(body.area));return
 y0=min(terrain(*p) for p in body.exterior.coords);steep=dict(brick=.62,stone=.7,frame=.55,furness=1.0,chateau=1.15)[look];over=1.1 if look!='chateau' else .5
 eaves=body.buffer(over,join_style='mitre');deep=1.;
 while deep<12 and not eaves.buffer(-deep).is_empty:deep+=.5
 rise=min(steep*(deep-.5),h*.6);wall=max(3.,min(h-rise*.55,h*.8));lv=[eaves];d=0
 while d<deep:
  d+=.6 if d<1.2 else 1.2;q=eaves.buffer(-d,join_style='mitre')
  if q.is_empty:break
  lv.append(q)
 z=lambda x,y:min(rise,steep*eaves.exterior.distance(sh.Point(x,y)));roof=[]
 for a,b in zip(lv,lv[1:]+[None]):
  for t in polys(sh.constrained_delaunay_triangles(sh.set_precision(a if b is None else a.difference(b),.01))):roof.append([[r2(x),r2(y0+wall+z(x,y)),r2(y)] for x,y in t.exterior.coords[:3]])
 st.house=dict(id=fid,look=look,y=r2(y0),h=r2(wall),top=r2(y0+wall+rise),ring=[[r2(x),r2(y)] for x,y in sh.geometry.polygon.orient(body).exterior.coords[:-1]],roof=roof)
def build(G,N,services,log=print):
 X={m:N[m]['xyz'] for m in N};w=World(X,{m:N[m]['use'] for m in N},G,{m:N[m]['under'] for m in N});ST=[];halts={}
 trees={m:cKDTree(X[m][:,[0,2]]) for m in X}
 def near(m):
  def f(p,r):
   return [(X[m][i,0],X[m][i,2],X[m][i,1]) for i in trees[m].query_ball_point(p,r) if N[m]['use'][i]]
  return f
 for s in services:
  m=s['mode'];g=G[m]
  for ri,r in enumerate(s['runs']):
   nodes,P,L,at=run_stops(g,r,X[m][:,[0,2]]);Y=X[m][nodes,1];rows=halts[s['id'],ri]=[]
   for name,q,p in at:
    i=int(np.abs(L-q).argmin());under=bool(N[m]['under'][nodes[i]]);rows.append([name,q,None,0]);nm=name.split(' - ')[0]
    if m=='T' and not under:continue
    if p is None:
     fc=facts(m,nm)
     if m=='T' and not under:continue
     half=fc.get('len',128 if m=='S' else 85 if m=='R' else 30)/2;a,b,gs,k=q-half,q+half,fc.get('side',1),None
    else:
     a,b,gs,k=p[1],p[2],1 if p[3]>0 else -1,p[0]
     if b-a<60 and m!='T':c=(a+b)/2;a,b=c-(64 if m=='S' else 42),c+(64 if m=='S' else 42)
    a,b=max(a,2),min(b,L[-1]-2);rows[-1][1]=(a+b)/2;rows[-1][3]=gs
    W=Line(P,Y,L,a,b);y=float(np.median(W.y));st=next((v for v in ST if v.mode==m and v.name==nm and abs(v.y-y)<3 and sh.LineString(W.p).distance(v.zone)<45),None)
    if st is None:st=Station(w,m,nm,y,under);st.zone=sh.LineString(W.p).buffer(5);ST.append(st)
    st.zone=st.zone.union(sh.LineString(W.p).buffer(5));st.lines.add(s['id']);rows[-1][2]=st
    c=W.p[len(W.p)//2]
    dup=next((q for q in st.plats if sh.Point(W.p[len(W.p)//2]+W.n[len(W.p)//2]*gs*(EDGE[m]+.6)).within(q['poly'].buffer(.3))),None)
    if dup:continue
    new=st.platform(W,gs,a,b,k,near(m),abs(p[3]) if p else 0);st.plats.pop();rows[-1][3]=new['g']
    if any(q['poly'].intersection(new['poly']).area>.4*min(q['poly'].area,new['poly'].area) for q in st.plats):continue
    st.plats.append(new)
 for st in ST:st.others=ST
 for st in ST:
  st.fact=facts(st.mode,st.name,st.lines)
  try:(subway if st.under else open_air)(st)
  except Exception as e:st.note.append('ERR '+repr(e));raise
  log(st.mode,st.name,'under' if st.under else 'open',len(st.plats),['isl' if p['isl'] else 'side' for p in st.plats],'way',sum(q[0] in 'sor' for q in st.S),*st.note)
 for st in ST:
  if st.mode=='R' and st.name in HOUSE:house(st)
 w.stairs=[(foot(q[1:4:2],(q[4],q[6]),q[7]),q) for st in ST for q in st.S]
 return ST,halts,w
