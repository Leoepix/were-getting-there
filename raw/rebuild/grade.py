"""Set every road bridge to its surveyed height and carry its approaches.

    python grade.py SCRATCH          (after survey.py, or on its own later)

transport.py guesses a deck height from the ground at both ends, which left
long bridges up to 37 m low and let 150 decks stop in the air. This pass fits
one smooth profile through the surveyed points of each bridge and the roads
that continue from it. A lower deck shows the deck above it in the survey, so
points that disagree with the profile lose their weight. Where the 4 m terrain
falls away from an approach, the road becomes a "fill" record: the same ribbon
as a deck, with walls down to the ground (HighwayPhase). Highways are "road"
records over their whole length, so that none is a picture on bumpy terrain,
and the terrain is graded to meet them. lay.py sets the edges of every ribbon
from the whole network, never tile by tile. Safe to run again.
"""
import base64,json,math,sys,zlib
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
import numpy as np,shapely as sh
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import splu
from graph import load,pack,unpack,root,tunnels
from lay import lay
@lru_cache(maxsize=None)
def page(u,v):
 f=root/f'map/{u}_{v}.bin'
 return {int(k):t['h'] for k,t in unpack(f).items()} if f.exists() else {}
def terrain(x,z):
 """The height the game draws: Rebuild.dem, same diagonal."""
 i,j=math.floor(x/128),math.floor(z/128);h=page(i//8,j//8).get(i*4096+j)
 if not h:return beyond(x,z,i,j)
 u=x/4-i*32;v=z/4-j*32;a=u%1;b=v%1;k=int(u)+33*int(v)
 return (h[k]*(1-a-b)+h[k+1]*a+h[k+33]*b if a+b<=1 else h[k+34]*(a+b-1)+h[k+1]*(1-b)+h[k+33]*(1-a))/100
@lru_cache(maxsize=None)
def outer():return unpack(root/'map/outer.bin')
def beyond(x,z,i,j):
 """Outer.height: the coarser land past the city limit (outer.py)."""
 c=outer()['cell'].get(str(i*4096+j))
 if not c:return None
 h=c[0];n=round(len(h)**.5)-1;u,v=(x/128-i)*n,(z/128-j)*n;p,q=min(n-1,int(u)),min(n-1,int(v));a,b=u-p,v-q;k=p+(n+1)*q
 return (h[k]*(1-a-b)+h[k+1]*a+h[k+n+1]*b if a+b<=1 else h[k+n+2]*(a+b-1)+h[k+1]*(1-b)+h[k+n+1]*(1-a))/100
@lru_cache(maxsize=None)
def vine():return json.loads(zlib.decompress(base64.b64decode((root/'js/vine-data.js').read_text().split('"')[1]),-15))['mesh']
def held(x,z,mode):
 # Interchange and StationRoads own this ground and were fitted by hand.
 # So does the Vine Street cut, whose tiles carry their own mesh.
 if str(math.floor(x/128)*4096+math.floor(z/128)) in vine():return True
 return (mode.startswith('motorway') or mode=='trunk') and -1790<x<-1000 and NORTH<z<200
NORTH=-1240
def meet(g):
 """I-76 changes hands at NORTH: the interchange follows the City's lines and
 the rest OpenStreetMap's, a metre or two apart. Ease one onto the other."""
 import decks
 roads={i:v for i,v,_ in decks.roads()};E={int(k):v for k,v in unpack(root/'map/decks.bin').items()};pins={}
 ends=[(roads[i][k],E[i][k]) for i,k in((12234,0),(12360,-1))];cross=[]
 for e in g.through:
  a,b=g.edges[e][:2];p,q=g.pos[a],g.pos[b]
  if g.edges[e][3]=='motorway' and (p[1]<=NORTH)!=(q[1]<=NORTH) and -1790<p[0]<-1700:
   f=(NORTH-p[1])/(q[1]-p[1]);cross.append((p[0]+(q[0]-p[0])*f,a if p[1]<=NORTH else b,e))
 for (x0,n,e),(v,edge) in zip(sorted(cross),sorted(ends,key=lambda t:t[0][0])):
  k=n;d=v[0]-x0;seen={e};pins[n]=v[1],((edge[0],edge[1]),(edge[2],edge[3]));go=0
  while go<80:
   nxt=[f for f in g.at[k] if f not in seen]
   if len(nxt)!=1:break
   f=nxt[0];seen.add(f);a,b=g.edges[f][:2];go+=g.length(f);k=b if a==k else a;t=max(0,1-go/80);x,z=g.pos[k];g.pos[k]=(round(x+d*t*t*(3-2*t),2),z)
  g.pos[n]=(round(v[0],2),float(NORTH))
 print('joined at the river interchange',len(pins));return pins
def portals(g):
 """Nodes at or just before a tunnel mouth. The land over the tunnel shows
 in the survey there, so it says nothing about the road."""
 m=np.array([p for q,*_ in tunnels()[0] for p in(q[0],q[-1])]);p=np.array(g.pos);out=np.zeros(len(p),bool)
 on=sorted({k for e in g.through for k in g.edges[e][:2]});d=np.hypot(*(p[on][:,None]-m[None]).transpose(2,0,1)).min(1)
 out[[k for k,v in zip(on,d) if v<14]]=True
 return out
def fit(g,rows,pins={}):
 n=len(g.pos);deck=np.zeros(n,bool);old=np.full(n,np.nan);hold=np.zeros(n,bool)
 for a,b,w,m,s in g.edges[:g.decks]:
  deck[a]=deck[b]=True
  if s=='span':continue
  for k,p in ((a,s[0]),(b,s[1])):
   deck[k]=True;old[k]=p[1];hold[k]|=held(p[0],p[2],m)
 # Highways beyond the reach of survey.py use the terrain, which comes from
 # the same survey. Where another file draws the road, meet its surface.
 for e in g.through:
  for k in g.edges[e][:2]:
   if deck[k]:continue
   if held(*g.pos[k],g.edges[e][3]) and (t:=terrain(*g.pos[k])) is not None:hold[k]=True;old[k]=t-.05
 for k,(y,_) in pins.items():hold[k]=True;old[k]=y
 y17,n17,y2,n2=rows[:,2],rows[:,3],rows[:,4],rows[:,5]
 cand=np.full((n,3),np.nan)
 cand[:,0]=np.where(n17>=4,y17,np.nan)
 cand[:,1]=np.where(n2>=4,y2,np.nan)
 # Ground returns count on a bridge only where no deck was seen.
 cand[deck&(n17>=4),1]=np.nan
 # The long river spans were never classified. Their unclassified returns are
 # the roadway; on a short bridge the same class is mostly trees.
 run=np.zeros(n);left=set(range(g.decks))
 while left:
  todo=[left.pop()];mine=[];total=0
  while todo:
   e=todo.pop();mine+=g.edges[e][:2];total+=g.length(e)
   for k in g.edges[e][:2]:
    for f in g.at[k]:
     if f in left:left.remove(f);todo.append(f)
  run[mine]=total
 y1,n1=rows[:,6],rows[:,7];bare=deck&(n17<4)&(n1>=8)&(run>250)
 cand[bare,2]=y1[bare];cand[bare,1]=np.nan
 # A road on the ground can pass under some other deck. Believe a deck
 # reading there only within a few steps of the road's own bridge.
 near=np.where(deck,0,99);todo=list(np.flatnonzero(deck))
 for step in range(1,6):
  nxt=[]
  for k in todo:
   for e in g.at[k]:
    for q in g.edges[e][:2]:
     if near[q]>step:near[q]=step;nxt.append(q)
  todo=nxt
 cand[near>5,0]=np.nan
 for k in np.flatnonzero(~deck&np.isnan(cand).all(1)):
  t=terrain(*g.pos[k])
  if t is not None:cand[k,1]=t
 cand[portals(g)]=np.nan
 # Curvature along each road, through the straightest pair at a fork.
 I=[];J=[];V=[];m=0
 def row(*t):
  nonlocal m
  for j,v in t:I.append(m);J.append(j);V.append(v)
  m+=1
 for k,es in g.at.items():
  arms=[]
  for e in es:
   a,b=g.edges[e][:2];o=b if a==k else a;L=max(.5,g.length(e))
   arms.append((o,L,(g.pos[o][0]-g.pos[k][0])/L,(g.pos[o][1]-g.pos[k][1])/L))
  for i,(o,L,x,z) in enumerate(arms):
   if len(arms)<2:break
   j=min((j for j in range(len(arms)) if j!=i),key=lambda j:arms[j][2]*x+arms[j][3]*z)
   p,M,x2,z2=arms[j]
   if x*x2+z*z2>-.5 or len(arms)==2 and j<i:continue
   mode=g.edges[es[i]][3];q=(80 if mode in('motorway','trunk') else 45 if mode.endswith('_link') else 30)/math.sqrt((L+M)/2)
   row((o,q/L),(k,-q/L-q/M),(p,q/M))
 for e,(a,b,*_) in enumerate(g.edges):
  q=.12/math.sqrt(max(.5,g.length(e)));row((a,q),(b,-q))
 S=coo_matrix((V,(I,J)),shape=(m,n)).tocsr();S=(S.T@S).tocsc()
 # Start from the lower of what each neighbourhood shows, then reweight.
 start=np.nanmin(np.where(np.isnan(cand),np.inf,cand),axis=1);has=np.isfinite(start)
 data=np.where(has,start,np.where(np.isnan(old),0,old));w=np.where(has,.1,1e-7);h=None
 for step in range(40):
  if h is not None:
   gap=np.abs(cand-h[:,None]);gap[np.isnan(gap)]=np.inf;c=gap.argmin(1)
   data=np.where(has,cand[np.arange(n),c],data);r=np.abs(data-h)
   scale=max(.25,3*.85**step);w=np.where(has,1/(1+(r/scale)**2)**2 if step>8 else 1/(scale+r),1e-7)
  data=np.where(hold,old,data);w[hold]=1e4
  h=splu((S+diags(w)).tocsc()).solve(w*data)
 seen=has&(np.abs(data-h)<.5)
 # A road with no usable point near it keeps the older estimate.
 comp=-np.ones(n,int);k=0;blind=[]
 for s in range(n):
  if comp[s]>=0:continue
  comp[s]=k;todo=[s];mine=[s]
  while todo:
   p=todo.pop()
   for e in g.at[p]:
    for q in g.edges[e][:2]:
     if comp[q]<0:comp[q]=k;todo.append(q);mine.append(q)
  if not seen[mine].any() and not hold[mine].any():
   blind.append(len(mine))
   for q in mine:
    if deck[q]:h[q]=old[q]
    else:h[q]=terrain(*g.pos[q]) or 0
  k+=1
 h=np.where(hold,old,h)
 return np.round(h,2),deck,old,hold,cand,seen,blind
def refine(g,edges):
 """Give the coarse land outside the city the 4 m grid along a highway."""
 cells=outer()['cell'];want=set()
 for e in edges:
  for k in g.edges[e][:2]:
   x,z=g.pos[k]
   want|={math.floor((x+a)/128)*4096+math.floor((z+b)/128) for a in(-18,18) for b in(-18,18)}
 want={c for c in want if str(c) in cells and len(cells[str(c)][0])<1089}
 fine={}
 for c in want:
  i=(c+2048)//4096;j=c-i*4096;cover=cells[str(c)][1];n=round(len(cells[str(c)][0])**.5)-1
  o=lambda a,b:beyond(min(i*128+a*4,i*128+127.999),min(j*128+b*4,j*128+127.999),i,j)
  fine[c]=[round(o(a,b)*100) for b in range(33) for a in range(33)],[cover[a*n//32+n*(b*n//32)] for b in range(32) for a in range(32)]
 for c,(H,cover) in fine.items():
  i=(c+2048)//4096;v=cells[str(c)];v[0]=H;v[1]=''.join(cover) if isinstance(v[1],str) else cover;page(i//8,(c-i*4096)//8)[c]=H
 print('outer cells refined',len(fine))
def part(g,h,sides):
 """Carriageways side by side at two heights must not run through each other:
 both stop halfway across the overlap."""
 E=list(sides);S=[sides[e] for e in E]
 quad=sh.convex_hull(sh.multipoints(np.array([[a[0],a[1],b[1],b[0]] for a,b in S])));ends=[set(g.edges[e][:2]) for e in E]
 d=np.array([np.subtract(g.pos[g.edges[e][1]],g.pos[g.edges[e][0]]) for e in E]);d=d/np.maximum(np.hypot(*d.T),1e-6)[:,None]
 y=np.array([(h[g.edges[e][0]]+h[g.edges[e][1]])/2 for e in E])
 i,j=sh.STRtree(quad).query(quad,predicate='intersects');dy=np.abs(y[i]-y[j]);m=(np.abs((d[i]*d[j]).sum(1))>.95)&(dy>.3)&(dy<4.6)&(i!=j);take={}
 for a,b in zip(i[m],j[m]):
  if ends[a]&ends[b]:continue
  for end in(0,1):
   n=g.edges[E[a]][end];l,r,_=S[a][end];w=math.dist(l,r);x,z=g.pos[n]
   if held(x,z,g.edges[E[a]][3]):continue
   q=sh.intersection(sh.LineString([l,r]),quad[b])
   if q.is_empty or q.length<.05:continue
   t=[math.dist(l,p) for p in q.coords]
   for side,o in((0,max(t) if min(t)<.05 else 0),(1,w-min(t) if max(t)>w-.05 else 0)):
    if 0<o<.5*w:take[n,side,l,r]=max(take.get((n,side,l,r),0),o/2+.08)
 print('carriageways kept apart at',len(take),'points')
 for e in E:
  for end in(0,1):
   l,r,c=sides[e][end];n=g.edges[e][end];p,q=take.get((n,0,l,r),0),take.get((n,1,l,r),0)
   if p or q:
    w=math.dist(l,r);u=(r[0]-l[0])/w,(r[1]-l[1])/w;sides[e][end]=((l[0]+u[0]*p,l[1]+u[1]*p),(r[0]-u[0]*q,r[1]-u[1]*q),c)
def mouths(g,h,sides):
 """A highway that goes under a covered stretch ends at a portal:
 [x, y, z, direction x, z, width, height of the land above the road]."""
 at={};out=defaultdict(list)
 for e,s in sides.items():
  for end in(0,1):at.setdefault(g.edges[e][end],s[end])
 for p,q,w in [v for l,w,_ in tunnels()[0] for v in((l[0],l[1],w),(l[-1],l[-2],w))]:
  k=min(at,key=lambda k:math.dist(g.pos[k],p))
  if math.dist(g.pos[k],p)>1.5 or held(*p,'motorway'):continue
  L=math.dist(p,q);u=(q[0]-p[0])/L,(q[1]-p[1])/L;l,r,_=at[k];c=(l[0]+r[0])/2,(l[1]+r[1])/2
  t=[v for a in range(8,21,3) for b in(-w/3,0,w/3) if (v:=terrain(c[0]+u[0]*a-u[1]*b,c[1]+u[1]*a+u[0]*b)) is not None]
  if not t or np.median(t)-h[k]<3:print(' no land over the tunnel at',p,t and round(float(np.median(t)-h[k]),1));continue
  out[math.floor(p[0]/128)*4096+math.floor(p[1]/128)].append([round(v,2) for v in(c[0],float(h[k]),c[1],*u,math.dist(l,r),float(np.median(t)-h[k]))])
 print('tunnel mouths',sum(map(len,out.values())));return out
def cut(g,h,edges,hold,sides,ground=()):
 """Lower the 4 m terrain grid where it stands above a road surface, and
 raise it a little to meet a road that lies on the ground."""
 low={};up={};ground=set(ground)
 for e in edges:
  a,b,w,*_=g.edges[e]
  if hold[a] and hold[b]:continue
  # The strip between its laid edges, which can be off the source line.
  (l,r,_),(L,R,_)=sides[e];x,z,X,Z=(l[0]+r[0])/2,(l[1]+r[1])/2,(L[0]+R[0])/2,(L[1]+R[1])/2
  pad=max(math.dist(l,r),math.dist(L,R))/2+4.1;dx,dz=X-x,Z-z;LL=dx*dx+dz*dz or 1
  for i in range(math.ceil((min(x,X)-pad)/4),math.floor((max(x,X)+pad)/4)+1):
   for j in range(math.ceil((min(z,Z)-pad)/4),math.floor((max(z,Z)+pad)/4)+1):
    f=min(1,max(0,((i*4-x)*dx+(j*4-z)*dz)/LL))
    if math.hypot(i*4-x-dx*f,j*4-z-dz*f)>pad:continue
    v=round((h[a]+(h[b]-h[a])*f-.06)*100)
    if any(str(u*4096+q) in vine() for u in {(i-1)//32,i//32} for q in {(j-1)//32,j//32}):continue
    for u in {(i-1)//32,i//32}:
     for q in {(j-1)//32,j//32}:
      t=page(u//8,q//8).get(u*4096+q);k=i-u*32+33*(j-q*32)
      if not t:continue
      if 4<t[k]-v<=(1400 if e in ground else 400):r=low.setdefault((u,q),{});r[k]=min(v,r.get(k,9e9))
      elif e in ground and 4<v-t[k]<=150:r=up.setdefault((u,q),{});r[k]=min(v,r.get(k,9e9))
      else:
       # Another road runs here at the height of the ground. Leave it.
       r=up.setdefault((u,q),{});r[k]=min(max(v,t[k]),r.get(k,9e9))
 for c,r in up.items():
  r={k:v for k,v in r.items() if k not in low.get(c,{}) and v>page(c[0]//8,c[1]//8)[c[0]*4096+c[1]][k]}
  if r:low.setdefault(c,{}).update(r)
 pages=defaultdict(list)
 for (u,q),r in low.items():
  for k,v in r.items():page(u//8,q//8)[u*4096+q][k]=v
  pages[u//8,q//8].append(u*4096+q)
 for (u,v),ids in pages.items():
  f=root/f'map/{u}_{v}.bin'
  if not f.exists():continue
  d=unpack(f)
  for k in ids:
   if str(k) in d:d[str(k)]['h']=page(u,v)[k]
  pack(f,d)
 print('terrain points graded',sum(map(len,low.values())),'in',len(pages),'pages')
def land(g,h,sides,along,every,mouth):
 """A bridge with no mapped road at its end runs straight on to the bank."""
 use=defaultdict(list);n=0
 for e in every:
  for k,end in zip(g.edges[e][:2],(0,1)):use[k].append((e,end))
 for k,es in use.items():
  if len(es)>1:continue
  e,end=es[0];a,b,w,m,s=g.edges[e];x,z=g.pos[k]
  t=terrain(x,z)
  if mouth[k] or s=='span' or held(x,z,m) or t is None or abs(h[k]-t)<.25:continue
  l,r,c=sides[e][end];o=g.pos[b if end==0 else a];L=math.dist(o,(x,z)) or 1;u=(x-o[0])/L,(z-o[1])/L;hit=None
  for d in range(1,45):
   v=[terrain(p[0]+u[0]*d,p[1]+u[1]*d) for p in (l,c,r)]
   if None in v:break
   if max(abs(q-h[k]) for q in v)<.25+.07*d and max(v)-min(v)<.8:hit=d,sum(v)/3;break
  if not hit:continue
  d,y=hit;q=[[l,r,c],[(p[0]+u[0]*d,p[1]+u[1]*d) for p in (l,r,c)]];y0,y1=float(h[k]),round(y-.03,2);N=max(1,round(d/6))
  for i in range(N):
   f0,f1=i/N,(i+1)/N;mix=lambda f:[tuple(A+(B-A)*f for A,B in zip(p,P)) for p,P in zip(*q)];E,F=mix(f0),mix(f1);A=[round(E[2][0],2),round(y0+(y1-y0)*f0,2),round(E[2][1],2)];B=[round(F[2][0],2),round(y0+(y1-y0)*f1,2),round(F[2][1],2)]
   if end==0:A,B,E,F=B,A,F,E
   i_,j_=math.floor((A[0]+B[0])/256),math.floor((A[2]+B[2])/256);page_=g.pages.get(f'{i_//8}_{j_//8}')
   if page_ is None:continue
   st=along.get(k,0);st=st-d*f1 if end==0 else st+d*f0
   page_.setdefault(str(i_*4096+j_),dict(bike=[],way=[],track=[],main=[],buried=[]))['way'].append([A,B,round(w,2),True,round(st,2),m,'','fill',[[round(c_,2) for p in G for c_ in p] for G in (E,F)],1])
  n+=1
 return n
def rows(g,saved):
 """survey.npz in the order of this graph."""
 found={(round(r[0],2),round(r[1],2)):r for r in saved};out=np.full((len(g.pos),8),np.nan);out[:,3::2]=0
 for i,p in enumerate(g.pos):
  r=found.get((round(p[0],2),round(p[1],2)))
  if r is not None:out[i]=r
 return out
def main(scratch):
 g=load();saved=scratch/'survey.npz'
 r=rows(g,np.load(saved)['rows']);pins=meet(g)
 h,deck,old,hold,cand,seen,blind=fit(g,r,pins)
 print('stations',len(h),'on a bridge',deck.sum(),'backed by the survey',(seen&deck).sum(),'roads without any',len(blind))
 ground=np.array([v if (v:=terrain(*p)) is not None else np.nan for p in g.pos])
 # Never bury a road: the drawn ground is the floor.
 fitted=h;# (Outside the city the land is coarse there, and gets refined and cut.)
 mouth=portals(g);far=np.array([any(str(math.floor((x+a)/128)*4096+math.floor((z+b)/128)) in outer()['cell'] for a in(-16,16) for b in(-16,16)) for x,z in g.pos])&(np.abs(ground-h)<14)
 far&=np.isin(np.arange(len(h)),[k for e in g.through for k in g.edges[e][:2]])
 h=np.where(~hold&~mouth&~far&(ground>h),ground,h).round(2)
 # Walk outward from the bridge ends and lift the road until it lies on
 # the terrain across its whole width.
 def lift(e):
  a,b,w,*_=g.edges[e];(x,z),(X,Z)=g.pos[a],g.pos[b];L=g.length(e);top=0
  for f in (0,.5,1):
   for o in (-w/2,0,w/2):
    t=terrain(x+(X-x)*f-(Z-z)/L*o,z+(Z-z)*f+(X-x)/L*o)
    if t is not None:top=max(top,h[a]+(h[b]-h[a])*f-t)
  return top
 for tiles in g.pages.values():
  for t in tiles.values():t.pop('mouth',0);t.pop('under',0);t['way']=[s for s in t['way'] if len(s)<8 or not s[7]];[s.__delitem__(slice(7,None)) for s in t['way']]
 along={};todo=[]
 for i,(a,b,w,m,s) in enumerate(g.edges[:g.decks]):
  if s!='span':along.setdefault(a,s[4]);along.setdefault(b,s[4]+g.length(i))
  else:
   if a not in along and b not in along:along[a]=0
   if a in along:along.setdefault(b,along[a]+g.length(i))
   else:along[a]=along[b]-g.length(i)
 low=defaultdict(int);todo=[k for k in g.at if deck[k]];done=set();out=[]
 while todo:
  nxt=[]
  for k in todo:
   for e in g.at[k]:
    a,b,w,m,s=g.edges[e]
    if s or e in done:continue
    x,z=g.pos[k]
    if held(x,z,m):continue
    done.add(e);o=b if a==k else a;L=g.length(e);d=lift(e)
    low[o]=0 if d>.16 else low[k]+L
    if low[o]>14:continue
    along.setdefault(o,along[k]+(L if o==b else -L))
    out.append((e,d));nxt.append(o)
  todo=nxt
 # Trailing pieces that only lie on the ground stay painted.
 roads={e for e in g.through if not any(held(*g.pos[k],g.edges[e][3]) for k in g.edges[e][:2]) and terrain(*g.pos[g.edges[e][0]]) is not None}
 keep={e for e,d in out if d>.16}|roads
 for e,d in reversed(out):
  if e in keep:continue
  a,b=g.edges[e][:2]
  if all(any(f in keep or g.edges[f][4] for f in g.at[n] if f!=e) for n in(a,b)):keep.add(e)
 # Where all of a node's road is a deck or a fill and the coarse ground pokes
 # through by a little, keep the smooth road and cut the ground instead.
 free=np.array([k in g.at and all(e in keep or e<g.decks for e in g.at[k]) for k in range(len(h))])
 free&=~hold&(ground-fitted<4)&(ground>fitted);h=np.where(free,fitted,h).round(2)
 # Equal widths must compare equal, or the renderer won't miter the joint.
 for a,b,w,m,s in g.edges[:g.decks]:
  if s!='span':s[0][1]=float(h[a]);s[1][1]=float(h[b]);s[2]=round(w,2)
 outside=defaultdict(list);keep|={i for i in range(g.decks) if g.edges[i][4]=='span'}
 # Distance along each highway, for its dashed lines.
 for e in sorted(roads):
  a,b=g.edges[e][:2];L=g.length(e)
  if a not in along:along[a]=along[b]-L if b in along else 0
  along.setdefault(b,along[a]+L)
 every=sorted(set(range(g.decks))|keep);sides=dict(zip(every,lay(g.pos,[(*g.edges[e][:2],round(g.edges[e][2],2),round(g.edges[e][2],2)) for e in every],{k:e for k,(_,e) in pins.items()})))
 part(g,h,sides);refine(g,list(keep)+list(range(g.decks)))
 cut(g,h,list(keep)+list(range(g.decks)),hold,sides,[e for e in roads if lift(e)<1.5 or far[g.edges[e][0]]])
 edges=lambda e:[[round(c,2) for p in q for c in p] for q in sides[e]]
 for e,(a,b,w,m,s) in enumerate(g.edges[:g.decks]):
  if s!='span':s.append('');s.append(edges(e));s.append(1)
 # No lane lines across the street at the end of a ramp.
 plain={n for i,x in enumerate(g.edges) if x[4] is None and i not in g.through for n in x[:2]}
 for t in (t for v in g.pages.values() for t in v.values()):
  t['main']=[r for r in t.get('main',[]) if held(r[0][0],r[0][2],r[5]) or held(r[1][0],r[1][2],r[5])]
 for e in sorted(keep):
  a,b,w,m,s=g.edges[e];(x,z),(X,Z)=g.pos[a],g.pos[b];mx,mz=(x+X)/2,(z+Z)/2
  i,j=math.floor(mx/128),math.floor(mz/128);page_=g.pages.get(f'{i//8}_{j//8}')
  rec=[[x,float(h[a]),z],[X,float(h[b]),Z],round(w,2),True,round(along[a],2),m,'',s or ('road' if e in roads else 'fill'),edges(e),0 if e in roads and (a in plain or b in plain) and m.endswith('_link') else 1]
  if str(i*4096+j) in outer()['cell'] or i*4096+j not in page(i//8,j//8):
   if terrain(mx,mz) is not None:outside[str(i*4096+j)].append(rec)
   continue
  if page_ is None:continue
  t=page_.setdefault(str(i*4096+j),dict(bike=[],way=[],track=[],main=[],buried=[]))
  t['way'].append(rec)
 print('ends carried to the ground',land(g,h,sides,along,every,mouth))
 for l,*_ in tunnels()[0]:
  for a,b in zip(l,l[1:]):
   for c in {math.floor((a[0]+u)/128)*4096+math.floor((a[1]+v)/128) for u in(-16,16) for v in(-16,16)}:
    i=(c+2048)//4096;j=c-i*4096;p_=g.pages.get(f'{i//8}_{j//8}')
    if p_ is not None:p_.setdefault(str(c),dict(bike=[],way=[],track=[],main=[],buried=[])).setdefault('under',[]).append([*a,*b])
 for c,v in mouths(g,h,sides).items():
  i=(c+2048)//4096;j=c-i*4096;p_=g.pages.get(f'{i//8}_{j//8}')
  if p_ is not None:p_.setdefault(str(c),dict(bike=[],way=[],track=[],main=[],buried=[]))['mouth']=v
 for k,page_ in g.pages.items():pack(root/f'map/transit/{k}.bin',page_)
 pack(root/'map/outer.bin',{**outer(),'way':outside})
 print('approach pieces',len(keep),'length',round(sum(g.length(e) for e in keep)),'m')
 np.savez(scratch/'fit.npz',h=h,old=old,deck=deck,pos=np.array(g.pos))
 return g,h
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
