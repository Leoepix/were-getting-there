"""Road bridges as compiled in map/transit, joined to the roads that carry on
from them. Positions are metres east and south of City Hall.

transport.py stops every line at the city limit. Bridges that cross the limit
continue here to their far bank from the same OpenStreetMap lines."""
import json,math,zlib
from functools import lru_cache
from collections import defaultdict
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
root=Path(__file__).resolve().parents[2]
EAST=111320*math.cos(math.radians(39.9524))
REACH=320
def unpack(f):return json.loads(zlib.decompress(f.read_bytes(),-15))
def pack(f,data):f.write_bytes(zlib.compress(json.dumps(data,separators=(',',':')).encode(),4)[2:-4])
def place(q):return round((q['lon']+75.1636)*EAST,2),round((39.9524-q['lat'])*110990,2)
def road_width(tags):
 n=tags.get('lanes','2').split(';')[0]
 return 3.45*min(6,int(n) if n.isdigit() else 2)+1.1
def osm():
 """(points, width, mode, bridge, highway) for every open-air major road and
 link. A highway is drawn as a ribbon over its whole length, also on the ground."""
 out=[];wide={};under=set()
 for f in json.load(open(root/'raw/roads-major.json'))['elements']:
  t=f['tags'];wide[f['id']]=road_width(t)
  if t.get('tunnel','no')!='no':under.add(f['id'])
  if any(t.get(k,'no')!='no' for k in ('tunnel','covered')):continue
  out.append(([place(q) for q in f['geometry'] if q],wide[f['id']],t['highway'],('skip' if 'Franklin' in t.get('name','') else 'big') if t.get('bridge','no')!='no' else False,t['highway']=='motorway' or t['highway']=='trunk' and t.get('oneway')=='yes'))
 out+=[(p,w,m,False,True) for p,w,m in tunnels()[1]]
 for cat,kind,_,name,c,mode,oid in json.load(open(root/'raw/tags.json')):
  if cat not in('link','road') or kind not in('','b') or 'Franklin Bridge' in name or oid in under:continue
  g=[(round(c[i]/.3,2),round(c[i+1]/.3,2)) for i in range(0,len(c),2)]
  out.append((g,wide.get(oid,4.9 if cat=='link' else 7.2),mode,kind=='b',cat=='link'))
 return out
@lru_cache(maxsize=None)
def tunnels():
 """Highway tunnels as [(the part under land, width, mode)] and the parts of
 the same lines that lie open in front of it. The map marks a whole block as
 a tunnel where the cover is shorter."""
 from grade import terrain
 shut=[];open_=[]
 for f in json.load(open(root/'raw/roads-major.json'))['elements']:
  t=f['tags']
  if t.get('tunnel')!='yes' or t['highway'] not in('motorway','trunk'):continue
  g=[place(q) for q in f['geometry'] if q];q=[g[0]]
  for a,b in zip(g,g[1:]):
   n=max(1,math.ceil(math.dist(a,b)/4));q+=[(round(a[0]+(b[0]-a[0])*k/n,2),round(a[1]+(b[1]-a[1])*k/n,2)) for k in range(1,n+1)]
  y=[terrain(*p) for p in q];w=road_width(t);c=[0,len(q)-1];top=sorted(y)[len(y)//2] if None not in y else 0
  if None in y:shut.append((q,w,t['highway']));continue
  for e,step in((0,1),(1,-1)):
   k=c[e]
   while 0<=k+3*step<len(q) and top-y[k+2*step]>3:k+=step
   if abs(k-c[e])>3 and 0<k<len(q)-1:
    open_.append((q[:k+1] if e==0 else q[k:],w,t['highway']));c[e]=k
  if c[1]-c[0]>1:shut.append((q[c[0]:c[1]+1],w,t['highway']))
 return shut,open_
def city_streets():
 return [r[-1] for r in unpack(root/'map/network.bin')['street'] if len(r[-1])>1]
class Graph:
 """edges: (a, b, width, mode, record). record is the compiled bridge piece,
 'span' for a bridge continued past the city limit, None for a road."""
 def __init__(self):
  self.pages={k:unpack(root/f'map/transit/{k}.bin') for k in json.load(open(root/'map/transit/index.json'))}
  self.pos=[];self.edges=[];self.at=defaultdict(list);self.ids={}
  node=self.node
  for page in self.pages.values():
   for t in page.values():
    for s in t['way']:
     if s[3] and (len(s)<8 or not s[7]):self.edge(node(s[0][0],s[0][2]),node(s[1][0],s[1][2]),s[2],s[5],s)
  lines=osm();self.carry([l for l in lines if l[3] is True]);self.decks=len(self.edges)
  ends=self.ends()
  # OSM keeps one node where a bridge meets its road. The two exports round
  # it differently, by less than a metre.
  tree=cKDTree([self.pos[n] for n in ends]);roads=defaultdict(list)
  # A highway bridge past the limit that no compiled deck covers is a road.
  dtree=cKDTree(self.pos);city={int(k) for f in (root/'map').glob('*_*.bin') for k in unpack(f)}
  bare=lambda g:not all(math.floor(p[0]/128)*4096+math.floor(p[1]/128) in city for p in g) and all(dtree.query(((a[0]+b[0])/2,(a[1]+b[1])/2))[0]>7 for a,b in zip(g,g[1:]))
  loose=[(a,b,w,m,big) for g,w,m,bridge,big in lines if not bridge or bridge=='big' and big and 'motorway' in m and bare(g) for a,b in zip(g,g[1:]) if math.dist(a,b)>.05]
  points=sorted({p for a,b,*_ in loose for p in (a,b)})
  ptree=cKDTree(points);same={}
  for p in points:
   if p in same:continue
   for j in ptree.query_ball_point(p,.6):same.setdefault(points[j],p)
  d,i=tree.query(points,distance_upper_bound=1)
  end={p:self.pos[ends[k]] for p,e,k in zip(points,d,i) if e<1};group={}
  for p in end:group.setdefault(same[p],end[p])
  name=lambda p:end.get(p) or group.get(same[p],same[p])
  for a,b,w,m,big in loose:
   a,b=name(a),name(b)
   if math.dist(a,b)>.05:roads[a].append((b,w,m,1,big));roads[b].append((a,w,m,0,big))
  self.local([n for n in ends if self.pos[n] not in roads],roads)
  # Keep highways inside the surveyed city, and any other road within reach
  # of a bridge end, cut into 4 m steps. self.through: edges of a highway.
  tiles={int(k) for f in (root/'map').glob('*_*.bin') for k in unpack(f)}
  # Two tiles past the limit too: I-76 leaves the city and comes back.
  tiles={t+a*4096+b for t in tiles for a in range(-2,3) for b in range(-2,3)}
  inside=lambda p:math.floor(p[0]/128)*4096+math.floor(p[1]/128) in tiles
  dist={self.pos[n]:0 for n in ends};todo=sorted(dist);made=set();self.through=set()
  todo+=sorted({p for p in roads if p not in dist and any(r[4] for r in roads[p]) and inside(p)})
  while todo:
   nxt=[]
   for p in todo:
    for q,w,m,along,big in roads.get(p,()):
     k=(min(p,q),max(p,q),w);L=math.dist(p,q);start=dist.get(p,1e9);far=start+L
     big=big and (inside(p) or inside(q))
     if k not in made and (big or start<REACH):
      made.add(k);n=max(1,math.ceil(L/4));prev=node(*p)
      for i in range(1,n+1):
       if not big and start+L*(i-1)/n>REACH:break
       cur=node(*(q if i==n else (round(p[0]+(q[0]-p[0])*i/n,2),round(p[1]+(q[1]-p[1])*i/n,2))))
       if cur!=prev:
        if big:self.through.add(len(self.edges))
        self.edge(*((prev,cur) if along else (cur,prev)),w,m,None)
       prev=cur
     if far<REACH and far<dist.get(q,1e9):dist[q]=far;nxt.append(q)
   todo=nxt
 def node(self,x,z):
  k=x,z
  if k not in self.ids:self.ids[k]=len(self.pos);self.pos.append(k)
  return self.ids[k]
 def ends(self):return [n for n,e in self.at.items() if len(e)==1]
 def outward(self,n):
  e=self.edges[self.at[n][0]];o=self.pos[e[1] if e[0]==n else e[0]];p=self.pos[n];L=math.dist(o,p) or 1
  return (p[0]-o[0])/L,(p[1]-o[1])/L
 def carry(self,spans):
  """Continue bridges that were cut at the city limit."""
  segs=[(a,b,l,i) for l,(g,*_) in enumerate(spans) for i,(a,b) in enumerate(zip(g,g[1:]))]
  A=np.array([s[0] for s in segs]);D=np.array([s[1] for s in segs])-A;LL=(D**2).sum(1)
  starts=defaultdict(list)
  for l,(g,*_) in enumerate(spans):
   for e in (0,-1):starts[tuple(np.round(g[e]))].append((l,e))
  for n in self.ends():
   p=np.array(self.pos[n]);f=np.clip(((p-A)*D).sum(1)/np.maximum(LL,1e-9),0,1)
   d=np.hypot(*(A+D*f[:,None]-p).T);k=int(d.argmin());a,b,l,i=segs[k];g,w,m,*_=spans[l]
   if d[k]>1 or min(math.dist(p,g[0]),math.dist(p,g[-1]))<1.5:continue
   u=self.outward(n);fwd=(D[k]@u)>0;path=g[i+1:] if fwd else g[i::-1];prev=n;used={l};total=0
   while path:
    for q in path:
     s=self.pos[prev];L=math.dist(s,q);c=max(1,math.ceil(L/6))
     for j in range(1,c+1):
      cur=self.node(round(s[0]+(q[0]-s[0])*j/c,2),round(s[1]+(q[1]-s[1])*j/c,2))
      if cur!=prev:self.edge(*((prev,cur) if fwd else (cur,prev)),w,m,'span')
      prev=cur
     total+=L
    more=[(l2,e) for l2,e in starts[tuple(np.round(path[-1]))] if l2 not in used and spans[l2][2]==m]
    if not more or total>3000:break
    l2,e=more[0];used.add(l2);g,w,m,*_=spans[l2];fwd=e==0;path=g[1:] if fwd else g[-2::-1]
 def local(self,ends,roads):
  """Small streets are in the City centerlines only. Leave the bridge along
  its own line, then ease onto the centerline that runs on from it."""
  S=city_streets();segs=[(l,i) for l,g in enumerate(S) for i in range(len(g)-1)]
  A=np.array([S[l][i] for l,i in segs]);D=np.array([S[l][i+1] for l,i in segs])-A;LL=np.maximum((D**2).sum(1),1e-9)
  starts=defaultdict(list)
  for l,g in enumerate(S):starts[tuple(g[0])].append((l,1));starts[tuple(g[-1])].append((l,-1))
  self.unmatched=[]
  for n in ends:
   e=self.edges[self.at[n][0]];u=np.array(self.outward(n));p=np.array(self.pos[n]);best=None
   c=p+u*3;f=np.clip(((c-A)*D).sum(1)/LL,0,1);d=np.hypot(*(A+D*f[:,None]-c).T)
   for k in np.argsort(d)[:8]:
    cos=D[k]@u/math.sqrt(LL[k])
    if d[k]<9 and abs(cos)>.8:best=k,cos>0,f[k];break
   if not best:self.unmatched.append(n);continue
   k,fwd,f=best;l,i=segs[k];q=A[k]+D[k]*f;off=p-q;off-=u*(off@u)
   path=[tuple(q)]+[tuple(v) for v in (S[l][i+1:] if fwd else S[l][i::-1])];used={l};go=0;line=[tuple(p)]
   for step in range(400):
    j=1
    if len(path)<2:break
    a,b=np.array(path[0]),np.array(path[1]);L=math.dist(a,b)
    if L<4:
     path.pop(0);go+=L
     if len(path)<2:
      turn=[]
      for l2,s in starts.get(tuple(path[0]),()):
       g=S[l2][::s];v=np.array(g[1])-np.array(g[0]);c=v@(b-a)/((np.hypot(*v)*L) or 1)
       if l2 not in used and c>.7:turn.append((c,l2,s))
      if not turn:break
      _,l2,s=max(turn);used.add(l2);path=[tuple(v) for v in S[l2][::s]]
    else:a=a+(b-a)*4/L;path[0]=tuple(a);go+=4
    if go>REACH:break
    r=max(0,1-go/28);r=r*r*(3-2*r);c=np.array(path[0])+off*r
    c=tuple(np.round(c,2).tolist())
    if math.dist(c,line[-1])>1.5 and (go>4 or (c-p)@u>0):line.append(c)
   for a,b in zip(line,line[1:]):roads[a].append((b,e[2],e[3],1,False));roads[b].append((a,e[2],e[3],0,False))
 def edge(self,a,b,w,m,seg):
  i=len(self.edges);self.edges.append((a,b,w,m,seg));self.at[a].append(i);self.at[b].append(i)
 def length(self,i):return math.dist(self.pos[self.edges[i][0]],self.pos[self.edges[i][1]])
 def stations(self):return self.pos
def load():return Graph()
if __name__=='__main__':
 g=load();print(len(g.pos),'nodes',g.decks,'deck edges',len(g.edges)-g.decks,'road edges')
 print('past the limit',round(sum(g.length(i) for i,e in enumerate(g.edges) if e[4]=='span')),'m')
 print('ends without a road:');print(*[(g.pos[n],g.edges[g.at[n][0]][3]) for n in g.unmatched],sep='\n')
