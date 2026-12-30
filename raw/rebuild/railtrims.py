"""Clear what still stands in the way of trains in map/rails.bin.

    python railtrims.py            say what stands in the way
    python railtrims.py write      cut it out

Run it after railpack.py. That script decides from the land beside each point
of the track whether the line is open there, and so skips stretches the game
draws as an open cut. This one asks the finished tracks themselves: whatever
they leave open, no footprint may cover.

Then the steps and ramps that run down beside a track. On a curve the middle
and the ends of a car swing out past the platform edge. A flight that would
touch one gets narrower about its own middle line; none is moved.

Only `omit`, `trim` and the half width of `o` and `r` stairs change.
Needs shapely and the map pages, no survey data.
"""
import json,math,sys
from bisect import bisect_right
from collections import defaultdict
from pathlib import Path
import shapely as sh
from graph import root,pack,unpack
SHELL,ROOM,GAP=3,1.75,.35
def polys(g):return [g] if g.geom_type=='Polygon' else [q for q in getattr(g,'geoms',[]) for q in polys(q)]
def line(d):
 x=y=z=0;P=[]
 for i in range(0,len(d),3):x+=d[i];y+=d[i+1];z+=d[i+2];P.append((x/100,y/100,z/100))
 return P
def step(P,most=3.):
 """Points along a path no more than `most` metres apart."""
 out=[P[0]]
 for a,b in zip(P,P[1:]):
  n=max(1,math.ceil(math.hypot(b[0]-a[0],b[2]-a[2])/most));out+=[tuple(a[k]+(b[k]-a[k])*i/n for k in range(3)) for i in range(1,n+1)]
 return out
def open_runs(D):
 """Every stretch the trains use that is not drawn as a tunnel."""
 near=defaultdict(list)
 for m,kind,d,*_ in D['tracks']:
  P=line(d)
  for a,b in zip(P,P[1:]):
   for k in {(math.floor(p[0]/16),math.floor(p[2]/16)) for p in step([a,b],8)}:near[k].append((m,kind,a,b))
 def kind(m,p):
  best,at=9,None;u,v=math.floor(p[0]/16),math.floor(p[2]/16)
  for i in(-1,0,1):
   for j in(-1,0,1):
    for n,k,a,b in near.get((u+i,v+j),()):
     if n!=m:continue
     x,z=b[0]-a[0],b[2]-a[2];f=min(1,max(0,((p[0]-a[0])*x+(p[2]-a[2])*z)/(x*x+z*z or 1)))
     e=math.hypot(a[0]+x*f-p[0],a[2]+z*f-p[2])+abs(a[1]+(b[1]-a[1])*f-p[1])
     if e<best:best,at=e,k
  return at
 for s in D['services']:
  for r in s['runs']:
   P=step(line(r['p']));K=[kind(s['mode'],tuple((a+b)/2 for a,b in zip(p,q))) for p,q in zip(P,P[1:])]
   for i,(p,q) in enumerate(zip(P,P[1:])):
    if K[i] is not None and K[i]!=SHELL and math.hypot(q[0]-p[0],q[2]-p[2])>.02:yield s['id'],p,q
# Length, width, floor over the ballast and half the truck spacing of each car (js/railcars.js, Trains.pose).
CAR=dict(B=(20.6,3.05,1.19,6.7),P=(20.68,3.09,1.19,6.6),R=(25.9,3.2,1.27,8.46),T=(15.24,2.59,.98,3.72),G=(14.17,2.54,.95,3.26))
def slim(D,tight=.03,spare=.06,least=.7):
 E=[];grid=defaultdict(list);gap={}
 for st in D['stations']:
  for q in st['S']:
   if q[0] not in 'or':continue
   _,x0,y0,z0,x1,y1,z1,hw=q;l=math.hypot(x1-x0,z1-z0);n=max(1,int(l*2))
   for i in range(n+1):
    for e in(-hw,hw):
     f=i/n;p=(x0+(x1-x0)*f-(z1-z0)/l*e,y0+(y1-y0)*f,z0+(z1-z0)*f+(x1-x0)/l*e);grid[math.floor(p[0]/32),math.floor(p[2]/32)].append(len(E));E.append((p,st['n'],q))
 for s in D['services']:
  long,wide,floor,k=CAR[s['art']]
  for r in s['runs']:
   P=line(r['p']);S=[0]
   for a,b in zip(P,P[1:]):S.append(S[-1]+math.hypot(b[0]-a[0],b[2]-a[2]))
   def at(c):
    i=max(0,min(len(S)-2,bisect_right(S,c)-1));f=(c-S[i])/max(1e-6,S[i+1]-S[i]);return [P[i][n]+(P[i+1][n]-P[i][n])*f for n in range(3)]
   c=k
   while c<S[-1]-k:
    a,b=at(c+k),at(c-k);m=[(u+v)/2 for u,v in zip(a,b)];u,v=a[0]-b[0],a[2]-b[2];l=math.hypot(u,v);u/=l;v/=l
    near=[i for x in(-1,0,1) for z in(-1,0,1) for i in grid.get((math.floor(m[0]/32)+x,math.floor(m[2]/32)+z),())]
    for i in near:
     p=E[i][0]
     # From below the car's skirt to its roof, against a flight with a 1.1 m railing.
     if p[1]+1.1<m[1]+floor-.55 or p[1]>m[1]+floor+2.7:continue
     x,z=p[0]-m[0],p[2]-m[2]
     if abs(x*u+z*v)<long/2:g=abs(z*u-x*v)-wide/2;j=id(E[i][2]);gap[j]=min(gap.get(j,9),g)
    c+=.5 if near else 8
 seen=set()
 for _,name,q in E:
  g=gap.get(id(q),9)
  if g>=tight or id(q) in seen:continue
  seen.add(id(q));hw=max(least,round(q[7]-spare+g-.005,2));print('stair',name,q[:4],f'{g:.3f} m clear, half width {q[7]} to {hw}');q[7]=hw
def main(write):
 D=unpack(root/'map/rails.bin');omit=set(D['omit']);trim=D['trim'];ground={};B=[];starts={}
 for f in (root/'map').glob('*_*.bin'):
  if f.stem.lstrip('-')[0].isdigit():
   for k,t in unpack(f).items():
    i=math.floor((int(k)+2048)/4096);ground[i,int(k)-i*4096]=t.get('h')
    for h,rings,_,fid in t['b']:
     if fid in omit or len(rings[0])<3:continue
     starts[fid]=tuple(rings[0][0])
     # A trimmed outline is one the game draws now; the full one only says how much is gone.
     B.append((sh.make_valid(sh.union_all([sh.Polygon(q[0],q[1:]) for q in trim[str(fid)]]) if str(fid) in trim else sh.Polygon(rings[0],rings[1:])),h,fid,sh.Polygon(rings[0]).area))
 def land(x,z):
  h=ground.get((math.floor(x/128),math.floor(z/128)));return h and h[math.floor(x/4)%32+33*(math.floor(z/4)%32)]/100
 tree=sh.STRtree([b[0] for b in B]);cut=defaultdict(list);who=defaultdict(set)
 for id,p,q in open_runs(D):
  zone=sh.LineString([(p[0],p[2]),(q[0],q[2])]).buffer(ROOM,cap_style='flat')
  for i in tree.query(zone,'intersects'):
   g,h,fid,_=B[i];lap=g.intersection(zone)
   if lap.area<.02:continue
   c=g.representative_point();y=land(c.x,c.y)
   if y is not None and y+h<p[1]-1:continue   # a line on a viaduct over it
   cut[i].append(zone);who[i].add((id,round(p[0]),round(p[2])))
 for i,zones in sorted(cut.items(),key=lambda t:B[t[0]][2]):
  g,h,fid,area=B[i];lap=sh.union_all(zones).intersection(g).area
  if lap<.25:continue
  over=area>4000 and h>12 and str(fid) not in trim      # built over the railway: 30th Street, the Convention Center
  print(fid,f'{area:.0f} m2, {h} m high, {lap:.1f} m2 on the track','left: built over the railway' if over else '',sorted(who[i])[0],sorted(who[i])[-1],len(who[i]))
  if over:continue
  left=[q for q in polys(sh.make_valid(g.difference(sh.union_all(zones).buffer(GAP,join_style='mitre')))) if q.area>(6 if area<4000 else 60)]
  if left:
   # The game picks a building's looks by its first corner: start the ring where it started.
   old=[tuple(p) for q in trim.get(str(fid),[]) for p in q[0][:1]] or [starts[fid]];out=[]
   for q in left:
    R=[[[round(x,2),round(z,2)] for x,z in r.coords[:-1]] for r in(q.exterior,*q.interiors)]
    at=next((i for i,p in enumerate(R[0]) if tuple(p) in old),0);R[0]=R[0][at:]+R[0][:at];out.append(R)
   trim[str(fid)]=out
  else:omit.add(fid);trim.pop(str(fid),None)
 D['omit']=sorted(omit);slim(D)
 if write:pack(root/'map/rails.bin',D);print('written')
if __name__=='__main__':main(sys.argv[1:]==['write'])
