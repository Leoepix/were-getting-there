"""Puts the measured pieces together and writes map/industry.json"""
import where
import json,math,numpy as np
from boxes import *
F=json.load(open('part.json'));cg=json.load(open('cargo.json'));r1=lambda v:round(float(v),1)
import decks as _d
import shapely.geometry as _g
_P=[_g.Polygon([tuple(d[3][i:i+2]) for i in range(0,len(d[3]),2)]) for d in F['decks']]
F['masts']=[m for m in F['masts'] if not _d.iswet(m[0],m[1]) and (_d.H(m[0],m[1]) or 0)>1 or any(p.contains(_g.Point(m[0],m[1])) for p in _P)]
F['columns']=[c for c in F['columns'] if c[0]<8090 and (c[2]>=24 or c[3]<=1.8)]
# pipe racks at the chemical plant: long low rectangles in the scan
s=np.load('plant.npy');b=(7620,-6200);racks=[]
H=np.where((s>4.5)&(s<14),s,np.nan);used=np.zeros(s.shape,bool);n,m=s.shape
for A in(81,171):
  c,q=math.cos(math.radians(A)),math.sin(math.radians(A));o=[(u*c-v*q,u*q+v*c) for u in range(-7,8) for v in(-1.5,-.5,.5,1.5)];i=[int(round(a)) for a,_ in o];j=[int(round(a)) for _,a in o]
  st=np.stack([np.roll(H,(-b_,-a),(0,1)) for a,b_ in zip(i,j)]);ok=np.isfinite(st).mean(0);sd=np.nanstd(np.where(np.isfinite(st),st,np.nan),0)
  for y,x in zip(*np.where((ok>=.93)&(sd<1.6))):
    if not(8<x<m-8 and 8<y<n-8) or b[0]+x>8080:continue
    pts=[(y+dy,x+dx) for dx,dy in zip(i,j)]
    if any(used[p] for p in pts):continue
    for p in pts:used[max(0,p[0]-1):p[0]+2,max(0,p[1]-1):p[1]+2]=True
    racks.append([r1(b[0]+x+.5),r1(b[1]+y+.5),A,r1(np.nanmedian(H[tuple(zip(*pts))]))])
F['racks']=racks
F['stacks']=[[r1(x),r1(z),int(a),int(l),int(t)] for x,z,a,l,t in cg['c']]
F['cars']=[[r1(x),r1(z),int(a)] for x,z,a,l,t in cg['a']]
D=lambda a:round(math.radians(a),4)
# x, z, heading of the boom, kind, size, boom up?  Read off the scan.
F['cranes']=[[2592,5245,D(20.5),'sts',1,1],[2594,5279,D(20.5),'sts',1,0],[2479,5577,D(20.5),'sts',1,0],[2436,5722,D(20.5),'sts',1,1],[2418,5745,D(20.5),'sts',1,0],[2409,5769,D(20.5),'sts',1,0],[2360,5891,D(20.5),'sts',1,0],
 [6936,-2988,D(76),'sts',.62,0],[6950,-2991,D(76),'sts',.62,0],[6732,-2951,D(76),'sts',.55,0],
 [-2402,7337,D(80),'tower',1,0],[-2390,7478,D(-100),'tower',1,0],[-2341,7245,D(170),'tower',.8,0],[-2281,7238,D(10),'tower',.9,0],[-1766,7121,D(200),'tower',.7,0],[-1462,7082,D(95),'tower',.7,0],[-1510,7438,D(-10),'tower',.7,0]]
# bow, stern, beam, kind: ships as they lay on the day of the scan
F['ships']=[[6208.6,-2782,6407,-2829,27,'reefer'],[6876,-2932,6699,-2896,25,'reefer'],[6886,-2943,7064,-2979,25,'reefer'],[2065,6071,2272,6105,31,'tanker']]
def nest(b0,s0,n,gap):
  L=math.dist(b0,s0);ux,uz=(s0[0]-b0[0])/L,(s0[1]-b0[1])/L
  for k in range(n):
    d=(k-(n-1)/2)*gap;F['ships'].append([round(b0[0]+d*-uz*-1,1),round(b0[1]-d*ux*1,1),round(s0[0]+d*uz,1),round(s0[1]-d*ux,1),13.7,'frigate'])
nest((-1844,6655),(-1834,6794),4,13.8);nest((-1742,6641),(-1727,6786),4,15.8);nest((-1622,6630),(-1600,6772),4,15.8)
F['ships'].append([-1479,7354,-1470.5,7454,29,'barge'])
F['goliath']=[[-2302,7066,-.0934,128,63]] # middle, heading, span, height
# ---- round outlines beside known tanks are tanks the maps missed
D=_d;disc=[g.centroid for h,g in D.B.values() if g.geom_type=='Polygon' and 12<g.area<3000 and len(g.exterior.coords)>18 and g.area*4*math.pi/g.length**2>.98];RT=STRtree(disc);known=[_g.Point(t[0],t[1]) for t in F['tanks']];KT=STRtree(known);seen=set(F['omit'])
for f,(ht,g) in D.B.items():
  if f in seen or g.geom_type!='Polygon' or not 12<g.area<3000 or len(g.exterior.coords)<9 or ht>45:continue
  o=4*math.pi*g.area/g.length**2;many=len(g.exterior.coords)>10 and o>.975
  if o<.93 or not(len(KT.query(g,predicate='dwithin',distance=300 if many else 120)) or many and len(RT.query(g,predicate='dwithin',distance=130))>5):continue
  e=g.minimum_rotated_rectangle.exterior.coords;e=[math.dist(e[0],e[1]),math.dist(e[1],e[2])]
  if min(e)<.93*max(e):continue
  c=g.centroid;m=D.heights(g);F['omit'].append(f)
  if m and max(m)<1.8:gone=globals().setdefault('gone',[]);gone.append(f);continue # torn down before the 2022 survey
  mid,e=(m or (ht,ht));e=max(2.5,min(e,40)) if e>1.8 else max(2.5,mid);F['tanks'].append([r1(c.x),r1(c.y),r1(math.sqrt(g.area/math.pi)),r1(e),1 if mid>e+1.2 else 0,r1(max(mid,e))])
F['omit'].sort()
# ---- pipework belongs to the plant, not to the trees on the bank; nothing on a street or track
from clear import hit,rect
near=lambda p,d:any(D.B[D.K[k]][1].area>60 and D.K[k] not in seen for k in D.TR.query(p.buffer(d),predicate='intersects')) or any(math.hypot(t[0]-p.x,t[1]-p.y)<t[2]+d for t in F['tanks'])
dry=lambda x,z:not D.iswet(x,z) and (D.H(x,z) or 0)>1.6
F['columns']=[c for c in F['columns'] if dry(c[0],c[1]) and near(_g.Point(c[0],c[1]),18)]
def on_land(r):
  a=math.radians(r[2]);return all(dry(r[0]+u*math.cos(a),r[1]+u*math.sin(a)) for u in(-9,0,9))
F['racks']=[r for r in F['racks'] if on_land(r) and near(_g.Point(r[0],r[1]),18)]
P=_g.Point;log={}
def keep(k,shape,slack=.15):
  bad=[v for v in F[k] if hit(shape(v))>slack];F[k]=[v for v in F[k] if v not in bad] if bad else F[k];log[k]=len(bad);return bad
keep('tanks',lambda t:P(t[0],t[1]).buffer(t[2]),1.5);keep('chimneys',lambda t:P(t[0],t[1]).buffer(1.5));keep('masts',lambda t:P(t[0],t[1]).buffer(.5));keep('columns',lambda t:P(t[0],t[1]).buffer(t[3]));keep('racks',lambda t:rect(t[0],t[1],t[2],15,4))
bt=keep('towers',lambda t:P(t[0],t[1]).buffer(6))
keep('stacks',lambda t:rect(t[0],t[1],t[2],6.1 if t[4] else 12.2,2.44));keep('cars',lambda t:rect(t[0],t[1],t[2],4.6,1.9))
for q in F['subs']:q[2]=[t for t in q[2] if hit(P(t[0],t[1]).buffer(2.6))<.15]
F['subs']=[q for q in F['subs'] if q[2] and hit(_g.Polygon([tuple(q[1][i:i+2]) for i in range(0,len(q[1]),2)]).buffer(-.5))<1.5]
print('on a street or track, left out:',log,bt)
# Quay cranes straddle from just clear of the dock track to just short of the edge.
def slide(c,u):c[0]=round(c[0]+u*math.cos(c[2]),1);c[1]=round(c[1]+u*math.sin(c[2]),1)
from clear import LT,L as LINES
for c in F['cranes']:
  at=lambda u:(c[0]+u*math.cos(c[2]),c[1]+u*math.sin(c[2]))
  if c[3]=='sts' and c[4]==1:
    edge=next(u for u in range(60) if D.iswet(*at(u)));l=_g.LineString([at(-28),at(edge)]);t=[q for i in LT.query(l,predicate='intersects') for q in [LINES[i][0].intersection(l).centroid]]
    lo=max(((q.x-c[0])*math.cos(c[2])+(q.y-c[1])*math.sin(c[2]) for q in t),default=edge-30)+3.4;hi=edge-2;slide(c,(lo+hi)/2);c.append(round((hi-lo)/2,1))
  elif c[:2] in([-1766,7121],[-1510,7438]):slide(c,-12)
  elif c[:2]==[-1462,7082]:c[:2]=[-1454,7076.5]
for c in F['cranes']:
  h=hit(rect(c[0],c[1],math.degrees(c[2]),2*(c[6] if len(c)>6 else 15*c[4])+1.5,27*c[4]) if c[3]=='sts' else P(c[0],c[1]).buffer(5))
  if h>.2:print('crane',c,'in track/street by',round(h,1))
legs=[]
for c in F['cranes']:
  if c[3]!='sts':continue
  w=c[6] if len(c)>6 else 15*c[4]
  for u in(-w,w):
    for d in(-9*c[4],9*c[4]):legs.append(rect(c[0]+u*math.cos(c[2])-d*math.sin(c[2]),c[1]+u*math.sin(c[2])+d*math.cos(c[2]),math.degrees(c[2]),2.6,9.6*c[4]))
LG=__import__('shapely').union_all(legs);n=len(F['stacks']);F['stacks']=[t for t in F['stacks'] if not rect(t[0],t[1],t[2],6.1 if t[4] else 12.2,2.44).intersects(LG)];print('under crane legs:',n-len(F['stacks']))
g=F['goliath'][0]
for u in(-g[3]/2,g[3]/2):
  r=rect(g[0]+u*math.cos(g[2]),g[1]+u*math.sin(g[2]),math.degrees(g[2]),5.6,38);print('goliath leg on',[(D.K[k],D.B[D.K[k]][0]) for k in D.TR.query(r,predicate='intersects')],'track',hit(r))
print('round outlines gone since:',len(globals().get('gone',[])))
o=json.dumps(F,separators=(',',':'));open(where.ROOT+'/map/industry.json','w').write(o);print(len(o),{k:len(v) for k,v in F.items()})
