"""Lays out the city's parking garages: ramp, stair, entrance, columns and stalls.
Reads map/*.bin pages and map/uses.bin, writes map/parking.json. Needs shapely, numpy.
Everything is in the garage's own frame: u along its longest wall, d across. Heights are worked out in the game."""
import json,zlib,math,pathlib,numpy as np,shapely as sh,shapely.geometry as G
from shapely.ops import nearest_points
from shapely import affinity
rt=pathlib.Path(__file__).resolve().parents[2]/'map'
rd=lambda n:json.loads(zlib.decompress((rt/n).read_bytes(),-15))
use=rd('uses.bin');i=0;want=set()
for a,c in zip(use['f'],use['c']):
  i+=a;k=use['k'][c]
  if len(k)>2 and k[2]=='parking' and not(len(k)>3 and k[3]):want.add(i)
B={};allb=[]
for p in json.loads((rt/'index.json').read_text()):
  for t in rd('_'.join(map(str,p))+'.bin').values():
    for h,r,s,f in t['b']:
      if f in want:B[f]=(h,r,s)
      allb.append((f,r[0]))
tree=sh.STRtree([G.Polygon(r).buffer(0) for _,r in allb])
r2=lambda v:round(float(v),2);out={};bad=[]
box=G.box
def layout(f,h,rings,sides):
  P0=G.Polygon(rings[0],rings[1:]);ring=rings[0];n=len(ring)
  # the direction most of the walls run in
  acc={}
  for k in range(n):
    a,b=ring[k],ring[(k+1)%n];L=math.dist(a,b);A=round(math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]))%90,0);acc[A]=acc.get(A,0)+L
  best=max(acc,key=lambda A:sum(acc.get((A+d)%90,0) for d in(-1,0,1)));A=math.radians(best)
  def local(g,A):return affinity.rotate(g,-math.degrees(A),origin=(0,0))
  q=local(P0,A);x0,z0,x1,z1=q.bounds
  if z1-z0>x1-x0:A+=math.pi/2;q=local(P0,A)
  P=q;x0,z0,x1,z1=P.bounds;c,s=math.cos(A),math.sin(A);loc=lambda p:(p[0]*c+p[1]*s,-p[0]*s+p[1]*c)
  # ways in: street walls first, wide, with room outside
  doors=[]
  for k in range(n):
    a,b=np.array(ring[k]),np.array(ring[(k+1)%n]);L=np.linalg.norm(b-a)
    if L<7.5 or not sides[k]:continue
    u=(b-a)/L;m=np.array([u[1],-u[0]])
    if P0.contains(G.Point(*((a+b)/2+m*.5))):m=-m
    for t in (np.arange(4,L-3.9,2) if L>10 else [L/2]):
      p=a+u*t;o=G.LineString([p+m*.4,p+m*7]).buffer(1.6,cap_style=2)
      block=sum(tree.geometries[j].intersection(o).area for j in tree.query(o) if allb[j][0]!=f)
      if block>.2:continue
      doors.append(((0 if abs(sides[k])==2 else 40)+abs(t-L/2)*.4-min(L,60)*.2,k,float(t),loc(p),loc(-m),loc(p-m*5)))
  doors.sort(key=lambda d:d[0])
  for L,W in((26,6.8),(23,6.4),(20,6),(17,5.4),(14.5,4.6),(12.5,4)):
    lane=3.6 if W>5 else 2.6;end=4.6 if W>5 else 3.4;fit=[]
    for side in(1,-1):
      for flip in(1,-1):
        for d in np.arange(z0,z1,.5):
          for u in np.arange(x0+end,x1-L-end+.01,2):
            R=(u,u+L,d,d+W)
            full=box(u-end,min(d,d if side>0 else d-lane),u+L+end,max(d+W,d+W+lane if side>0 else d+W))
            if not P.contains(full.buffer(.35,join_style=2)):continue
            # hard against a wall, or in the middle of a very deep garage
            wall=P.exterior.distance(G.LineString([(u,d if side>0 else d+W),(u+L,d if side>0 else d+W)]))
            fit.append((wall*(1 if z1-z0<55 else 0)+abs((z0+z1)/2-(d+W/2))*(.6 if z1-z0>=55 else 0)+abs((x0+x1)/2-(u+L/2))*.1,side,flip,R,lane,end))
    fit.sort(key=lambda a:a[0])
    for _,side,flip,R,lane,end in fit[:60:6]+fit[:1]:
      u0,u1,d0,d1=R;strip=box(u0,d0,u1,d1);ld=d1+lane/2 if side>0 else d0-lane/2
      corr=G.LineString([(u0-end/2,(d0+d1)/2),(u0-end/2,ld),(u1+end/2,ld),(u1+end/2,(d0+d1)/2)])
      keep=corr.buffer(1.7 if lane>3 else 1.25,join_style=2,cap_style=2)
      for D in doors[:14]:
        _,k,t,pt,nn,inn=D;spot=nearest_points(corr,G.Point(inn))[0];way=G.LineString([pt,inn,(spot.x,spot.y)])
        if not P.buffer(.05).contains(way) or P.exterior.intersection(G.LineString([inn,(spot.x,spot.y)]).buffer(1.1)).length>0 or way.buffer(.7).intersects(strip):continue
        return P,A,R,flip,side,lane,end,corr,keep,D,way,(spot.x,spot.y)
  return None
for f,(h,rings,sides) in sorted(B.items()):
  P0=G.Polygon(rings[0],rings[1:]);cx,cz=P0.centroid.coords[0]
  if h<=7 or h>=40 or P0.area<900 or(-9300<cx<-3900 and 7450<cz<10400):continue
  o=layout(f,h,rings,sides)
  if not o:bad.append((f,round(P0.area),h));continue
  P,A,R,flip,side,lane,end,corr,keep,D,way,spot=o;u0,u1,d0,d1=R;x0,z0,x1,z1=P.bounds
  strip=box(u0-end-1,d0-.3,u1+end+1,d1+.3);path=way.buffer(3.1);no=sh.unary_union([strip,keep.buffer(.3)])
  # stairs and lift, in a corner near the way in
  In=P.buffer(-.1);st=None;cor=[p for p in P.exterior.coords]
  for w,l in((3.4,6),(6,3.4),(2.8,4.4)):
    for x in np.arange(x0,x1-w,1):
      for z in np.arange(z0,z1-l,1):
        b=box(x,z,x+w,z+l)
        if not In.contains(b) or b.intersects(no) or b.intersects(path):continue
        v=min(math.dist(p,(x+w/2,z+l/2)) for p in cor)*3+math.dist((x,z),way.coords[0])*.25
        if not st or v<st[0]:st=(v,[x,x+w,z,z+l])
    if st:break
  sb=box(st[1][0],st[1][2],st[1][1],st[1][3]).buffer(.5,join_style=2) if st else G.Point(1e6,1e6)
  # rows of stalls along u: wall, aisle, back to back, aisle ...
  stalls=[];cols=[];rows=[];d=z0+.45;m=16.8 if z1-z0>=16.5 else z1-z0-.9
  while d+5<=z1-.3:
    rows.append((d+2.5,1));
    if d+m<=z1-.3:rows.append((d+m-2.5,-1))
    if d+m<=z1-5:cols.append(d+m)
    d+=m
    if m<16:break
  for v,face in rows:
    for u in np.arange(x0+.6+1.35,x1-1.4,2.7):
      b=box(u-1.3,v-2.5,u+1.3,v+2.5)
      if not In.contains(b) or b.intersects(no) or b.intersects(sb):continue
      stalls.append([r2(u),r2(v),face,int(b.intersects(path))])
  col=[]
  for v in cols:
    for u in np.arange(x0+.6+8.1,x1-3,8.1):
      p=G.Point(u,v)
      if In.contains(p.buffer(1)) and not p.buffer(.5).intersects(no) and not p.buffer(.6).intersects(path) and not p.buffer(.4).intersects(sb):col.append([r2(u),r2(v)])
  out[f]=dict(a=round(A,6),ramp=[r2(v) for v in(u0,u1,d0,d1)],flip=flip,side=side,lane=r2(corr.coords[1][1]),end=end,edge=D[1],at=round(D[2],2),stair=[r2(v) for v in st[1]] if st else None,stalls=stalls,cols=col,way=[[r2(a),r2(b)] for a,b in way.coords],b=[round(v,1) for v in P0.bounds])
(rt/'parking.json').write_text(json.dumps(out,separators=(',',':')))
print(len(out),'laid out; kept as they are:',bad,sum(len(o['stalls']) for o in out.values()),'stalls',(rt/'parking.json').stat().st_size)
print([f for f,o in out.items() if not o['stair']],{f:(o['ramp'][1]-o['ramp'][0],len(o['stalls']),len(o['cols'])) for f,o in out.items()})
