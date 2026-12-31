"""Tanks, chimneys, towers, substations, masts and plant columns"""
import where
import json,math,re,numpy as np,shapely as sh,shapely.geometry as G,pyarrow.parquet as pq
from scipy.ndimage import label,find_objects,uniform_filter
from decks import *
import boxes
r1=lambda v:round(float(v),1)
dk=json.load(open('decks.json'));omit=set(dk['omit']);cg=json.load(open('cargo.json'));osm=json.load(open('osm.json'))
airport=lambda x,z:-9300<x<-3900 and 7450<z<10400 and not(x>-5250 and z>8950)
inn=lambda x,z:page(int(x//128),int(z//128)) is not None and not airport(x,z)
# ---- pier decks
decks=[];seen=[]
for Y,k,n,ring,holes,shore,a in dk['decks']:
  g=G.Polygon(ring);c=g.centroid
  if not inn(c.x,c.y) or any(g.symmetric_difference(s).area<.1*g.area for s in seen):continue
  seen.append(g)
  if 1:
    w=g.buffer({'port':3,'float':.5}.get(k,2),join_style=2).simplify(.3);ring=[[r1(x),r1(z)] for x,z in list(w.exterior.coords)[:-1]]
  if k!='float' and Y<1.4:Y=2.2 if k!='wild' else 1.4
  if "PENN TREATY" in n:continue                       # a park on land now; js/city-parks.js has it
  if re.search("RACE STREET|53S|PROMENADE|68|FESTIVAL|SUGAR HOUSE",n):k='park' if a<20000 else 'port'
  decks.append([Y,k,re.sub(r'\s*\(.*|\s-\s.*','',n).title().replace("'S","'s") if n.startswith('PIER') else n,[v for p in ring for v in p],[[v for p in h for v in p] for h in holes],[v for p in shore for v in p]])
# ---- tanks
raw=[]
for q in pq.read_table('infrastructure.pq').to_pylist():
  if q['class'] in('storage_tank','silo'):
    g=P(q['geometry'])
    if 'Polygon' in g.geom_type:raw.append((g,dict(q['source_tags'] or {})))
for i,t,p in osm:
  if t.get('man_made') in('storage_tank','silo','gasometer','tank') and len(p)>4:raw.append((G.Polygon(p),t))
tanks=[];st=[]
for g,t in raw:
  c=g.centroid
  if not inn(c.x,c.y) or any(c.distance(s)<2 for s in st):continue
  st.append(c);r=math.sqrt(g.area/math.pi);h=heights(g)
  if h and h[1]<1.5 and h[0]<1.5:continue          # taken down since it was mapped
  if h:
    m,e=h;kind=1 if m>e+max(1.2,r*.1) else 2 if m<e-1.2 and r>8 else 0;H1=max(2.5,e if kind!=1 else (e if e>3 else m*.6));top=m
  else:H1=min(14,max(4,r*1.1)) if r<12 else 13;kind=0;top=H1
  tanks.append([r1(c.x),r1(c.y),r1(r),r1(min(H1,40)),kind,r1(top)])
  for k in TR.query(g,predicate='intersects'):
    f=K[k];b=B[f][1]
    if b.intersection(g).area>.6*b.area and b.area<1.7*g.area+20:omit.add(f)
# ---- chimneys, water towers, masts
def peak(x,z,r=3):
  m=None
  for bx,t,_ in D.values():
    a,b=int(x-bx[0]),int(z-bx[1])
    if 20<a<t.shape[1]-20 and 20<b<t.shape[0]-20:
      s=t[b-r:b+r+1,a-r:a+r+1];s=s[(s>-90)&(s<900)];o=t[b-20:b+20,a-20:a+20];o=o[(o>-90)&(o<900)]
      if len(s):m=float(s.max()-np.percentile(o,8))
  return m
chim=[];tow=[]
for i,t,p in osm:
  x,z=[sum(q[k] for q in p)/len(p) for k in(0,1)];m=t.get('man_made')
  if not inn(x,z):continue
  if m=='chimney':
    h=peak(x,z)
    if h and h<8:continue
    chim.append([r1(x),r1(z),r1(h or 38)])
for q in pq.read_table('infrastructure.pq').to_pylist():
  if q['class']=='water_tower':
    c=P(q['geometry']).centroid
    if inn(c.x,c.y) and all(math.hypot(c.x-a[0],c.y-a[1])>15 for a in tow):tow.append([r1(c.x),r1(c.y),r1(peak(c.x,c.y,6) or 34)])
subs=[]
for q in pq.read_table('infrastructure.pq').to_pylist():
  if q['class']=='substation':
    g=P(q['geometry']);c=g.centroid
    if 'Polygon' not in g.geom_type or g.area<350 or not inn(c.x,c.y):continue
    g=max(getattr(g,'geoms',[g]),key=lambda a:a.area).simplify(.5);bl=[B[K[k]][1] for k in TR.query(g,predicate='intersects') if K[k] not in omit];free=g.buffer(-3)
    if bl:free=free.difference(sh.unary_union(bl).buffer(3))
    if free.area<150 or free.area<.35*g.area:continue
    R=g.minimum_rotated_rectangle.exterior.coords;e=max([(R[i],R[i+1]) for i in range(4)],key=lambda s:math.dist(*s));A=math.atan2(e[1][1]-e[0][1],e[1][0]-e[0][0]);C_,S_=math.cos(A),math.sin(A);it=[]
    n=0
    for v in np.arange(-60,61,13):
      for u in np.arange(-90,91,11):
        x,z=c.x+u*C_-v*S_,c.y+u*S_+v*C_
        if free.contains(G.Point(x,z).buffer(3)):it.append([r1(x),r1(z),n%3]);n+=1
    if it:subs.append([round(A,3),[v for p in list(g.exterior.coords)[:-1] for v in(r1(p[0]),r1(p[1]))],it])
masts=[]
for n,b in(('packer',(1900,3500,2790,5290)),('yard',(2090,5060,2660,6100)),('south',(1100,5400,2090,6100)),('autos',(310,6650,1970,7190)),('tioga',(5820,-3480,7400,-2620))):
  h,g,bx=boxes.load(n);s=np.nan_to_num(h[b[1]-bx[1]:b[3]-bx[1],b[0]-bx[0]:b[2]-bx[0]]);L,k=label(s>17,np.ones((3,3)))
  for j,o in enumerate(find_objects(L)):
    a=(L[o]==j+1).sum()
    if a>9 or max(L[o].shape)>5:continue
    z,x=[(q.start+q.stop)/2 for q in o];x+=b[0];z+=b[1];w=s[max(0,int(z-b[1])-9):int(z-b[1])+10,max(0,int(x-b[0])-9):int(x-b[0])+10]
    if (w>14).sum()>a+4 or s[o].max()>48:continue
    p=G.Point(x,z)
    if any(B[K[q]][1].contains(p) and K[q] not in omit for q in TR.query(p)):continue
    if all(math.hypot(x-m[0],z-m[1])>18 for m in masts):masts.append([r1(x),r1(z),r1(s[o].max())])
# ---- AdvanSix, the one chemical plant left on the river: columns and pipe racks as measured
h,g0,bx=boxes.load('bridesburg');b=(7620,-6200,8120,-5780);s=np.nan_to_num(h[b[1]-bx[1]:b[3]-bx[1],b[0]-bx[0]:b[2]-bx[0]]).copy();yy,xx=np.mgrid[b[1]:b[3],b[0]:b[2]]
box=sh.box(*b);bl=sh.unary_union([B[K[k]][1].buffer(1.5) for k in TR.query(box) if K[k] not in omit]+[G.Point(t[0],t[1]).buffer(t[2]+1.5) for t in tanks if box.contains(G.Point(t[0],t[1]))]);s[sh.contains_xy(bl,xx+.5,yy+.5)]=0
cols=[];L,k=label(s>15)
for j,o in enumerate(find_objects(L)):
  m=L[o]==j+1;a=m.sum()
  if a<4:continue
  # a big blob is a cluster: take its highest points 6 m apart
  q=np.where(m,s[o],0)
  for _ in range(6):
    i=np.unravel_index(q.argmax(),q.shape);t=q[i]
    if t<15:break
    cols.append([r1(i[1]+o[1].start+b[0]+.5),r1(i[0]+o[0].start+b[1]+.5),r1(min(t,55)),r1(np.clip(math.sqrt(min(a,40)/math.pi)*.7,.8,2.6))]);y,x=np.ogrid[:q.shape[0],:q.shape[1]];q[np.hypot(x-i[1],y-i[0])<6]=0
np.save('plant.npy',s)
F=dict(omit=sorted(omit),decks=decks,tanks=tanks,chimneys=chim,towers=tow,subs=subs,masts=masts,columns=cols)
json.dump(F,open('part.json','w'))
print({k:len(v) for k,v in F.items()})
