"""Look for roads that cut through something, over the whole city.

    python clips.py [OUT.json]

Works on the compiled pages, on what the game draws: every ribbon between its
own edges (lay.py), the terrain grid, street centerlines and footprints.
 buried   terrain stands above the road surface
 stacked  two ribbons overlap with too little room for a car between them
 low      a ribbon crosses a street with too little room under it
 step     the road surface jumps, or climbs more steeply than 13%
 loose    a ribbon stops above the ground with nothing to meet
 dip      a street drops into a cut that a ribbon runs through
 house    a building stands in the road"""
import json,math,sys
from collections import defaultdict
import numpy as np,shapely as sh
from graph import root,unpack
from grade import terrain,vine,held
GAP=.35;ROOM=4.0
def ribbons():
 for k in json.load(open(root/'map/transit/index.json')):
  for t in unpack(root/f'map/transit/{k}.bin').values():
   for s in t['way']:
    if s[3] and len(s)>8 and s[7]!='span':yield s
 for t in unpack(root/'map/outer.bin').get('way',{}).values():
  for s in t:
   if s[3] and len(s)>8 and s[7]!='span':yield s
def main(out=None):
 R=list(ribbons());E=np.array([[*s[8][0][:4],*s[8][1][:4]] for s in R]);ya=np.array([s[0][1] for s in R])+.075;yb=np.array([s[1][1] for s in R])+.075
 quad=sh.polygons(np.stack([E[:,[0,1]],E[:,[2,3]],E[:,[6,7]],E[:,[4,5]]],1));quad=np.where(sh.is_valid(quad),quad,sh.convex_hull(quad))
 A=(E[:,[0,1]]+E[:,[2,3]])/2;B=(E[:,[4,5]]+E[:,[6,7]])/2;hits=defaultdict(list)
 def level(i,p):
  d=B[i]-A[i];f=min(1,max(0,((p-A[i])@d)/((d@d) or 1)));return ya[i]+(yb[i]-ya[i])*f
 key=lambda p:(round(float(p[0]),1),round(float(p[1]),1))
 # Terrain, at points across every piece.
 for i in range(len(R)):
  worst=0
  for f in (.25,.75):
   L=E[i,:2]*(1-f)+E[i,4:6]*f;Q=E[i,2:4]*(1-f)+E[i,6:8]*f;y=ya[i]*(1-f)+yb[i]*f
   for u in (.06,.35,.65,.94):
    p=L*(1-u)+Q*u
    if str(math.floor(p[0]/128)*4096+math.floor(p[1]/128)) in vine():continue
    t=terrain(*p)
    if t is not None:worst=max(worst,t-y)
  if worst>.02:hits['buried'].append((worst,*A[i]))
  L=math.dist(A[i],B[i])
  if L>1 and abs(yb[i]-ya[i])/L>.13:hits['step'].append((abs(yb[i]-ya[i])/L,*A[i]))
 tree=sh.STRtree(quad);a,b=tree.query(quad,predicate='intersects');m=a<b;a,b=a[m],b[m]
 I=sh.intersection(quad[a],quad[b]);big=sh.area(I)>.5
 for i,j,g in zip(a[big],b[big],I[big]):
  p=np.array(g.centroid.coords[0]);d=abs(level(i,p)-level(j,p))
  if GAP<d<ROOM:hits['stacked'].append((d,*p))
 # Ends.
 ends=defaultdict(list)
 for i,s in enumerate(R):
  for e,p in ((0,s[0]),(1,s[1])):ends[round(p[0],1),round(p[2],1)].append((i,e,p))
 pages={};lines=[];walls=[]
 for f in (root/'map').glob('*_*.bin'):
  for k,t in unpack(f).items():
   for cls,p,fid,kind in t['s']:
    if kind not in('EXPY','RAMP','TRL') and cls!=1 and len(p)>1:lines.append(sh.LineString(p))
   for h,rings,_,_ in t['b']:
    if len(rings[0])>2:walls.append((h,sh.Polygon(rings[0]).buffer(0)))
 lines=np.array(lines)
 for (x,z),es in ends.items():
  if len(es)>1:
   v=[p[1] for *_,p in es]
   if max(v)-min(v)>.2:hits['step'].append((max(v)-min(v),x,z))
   continue
  i,_,p=es[0]
  if held(x,z,R[i][5]):continue
  t=terrain(x,z)
  if t is not None and p[1]+.075-t>.6:
   near=[j for j in tree.query(sh.Point(x,z).buffer(1)) if j!=i and abs(level(j,np.array([x,z]))-p[1])<.6]
   if not near:hits['loose'].append((p[1]-t,x,z))
 for l in lines[np.unique(tree.query(lines,predicate='dwithin',distance=6)[0])]:
  n=max(1,int(l.length/3));q=sh.get_coordinates(l.segmentize(l.length/n));t=[terrain(*p) for p in q];last=None
  for i in range(len(q)-1):
   L=math.dist(q[i],q[i+1])
   if L<.5 or t[i] is None or t[i+1] is None or abs(t[i+1]-t[i])/L<.35:continue
   if len(tree.query(sh.Point(q[i]),predicate='dwithin',distance=9)) and str(math.floor(q[i][0]/128)*4096+math.floor(q[i][1]/128)) not in vine():hits['dip'].append((abs(t[i+1]-t[i]),*q[i]))
 inner=sh.buffer(quad,-.3)
 a,b=tree.query(lines,predicate='intersects')
 for l,j in zip(a,b):
  g=sh.intersection(lines[l],inner[j])
  if g.length<2:continue
  c=lines[l];p=np.array(g.interpolate(.5,normalized=True).coords[0]);d=B[j]-A[j]
  u=c.project(sh.Point(p));q=np.array(c.interpolate(min(c.length,u+1)).coords[0])-np.array(c.interpolate(max(0,u-1)).coords[0])
  if abs(q@d)>.8*(np.hypot(*q)*np.hypot(*d)+1e-9):continue # its own centerline
  t=terrain(*p)
  if t is not None and .5<level(j,p)-t<ROOM:hits['low'].append((level(j,p)-t,*p))
 poly=np.array([w[1] for w in walls]);a,b=tree.query(poly,predicate='intersects');area=sh.area(sh.intersection(poly[a],quad[b]))
 for w,j,s in zip(a,b,area):
  if s<1:continue
  c=quad[j].centroid.coords[0];t=terrain(*c)
  if t is not None and level(j,np.array(c))<t+walls[w][0]+1:hits['house'].append((float(s),*c))
 # One line for each place.
 res={}
 for k,v in hits.items():
  done=[]
  for d,x,z in sorted(v,reverse=True):
   for g in done:
    if math.hypot(g[1]-x,g[2]-z)<30:g[3]+=1;break
   else:done.append([round(float(d),2),round(float(x)),round(float(z)),1])
  res[k]=done
 for k in ('buried','stacked','low','step','loose','dip','house'):print(k,len(hits[k]),'pieces in',len(res.get(k,[])),'places',res.get(k,[])[:14])
 if out:json.dump(res,open(out,'w'))
if __name__=='__main__':main(*sys.argv[1:])
