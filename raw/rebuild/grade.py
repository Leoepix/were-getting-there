"""Set every road bridge to its surveyed height and carry its approaches.

    python grade.py SCRATCH          (after survey.py, or on its own later)

transport.py guesses a deck height from the ground at both ends, which left
long bridges up to 37 m low and let 150 decks stop in the air. This pass fits
one smooth profile through the surveyed points of each bridge and the roads
that continue from it. A lower deck shows the deck above it in the survey, so
points that disagree with the profile lose their weight. Where the 4 m terrain
falls away from an approach, the road becomes a "fill" record: the same ribbon
as a deck, with walls down to the ground (HighwayPhase). Safe to run again.
"""
import base64,json,math,sys,zlib
from collections import defaultdict
from functools import lru_cache
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix,diags
from scipy.sparse.linalg import splu
from graph import load,pack,unpack,root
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
 h=c[0];n=4 if len(h)>4 else 1;u,v=(x/128-i)*n,(z/128-j)*n;p,q=min(n-1,int(u)),min(n-1,int(v));a,b=u-p,v-q;k=p+(n+1)*q
 return (h[k]*(1-a-b)+h[k+1]*a+h[k+n+1]*b if a+b<=1 else h[k+n+2]*(a+b-1)+h[k+1]*(1-b)+h[k+n+1]*(1-a))/100
@lru_cache(maxsize=None)
def vine():return json.loads(zlib.decompress(base64.b64decode((root/'js/vine-data.js').read_text().split('"')[1]),-15))['mesh']
def held(x,z,mode):
 # Interchange and StationRoads own this ground and were fitted by hand.
 # So does the Vine Street cut, whose tiles carry their own mesh.
 if str(math.floor(x/128)*4096+math.floor(z/128)) in vine():return True
 return mode.startswith('motorway') and -1760<x<-1000 and -1290<z<200
def fit(g,rows):
 n=len(g.pos);deck=np.zeros(n,bool);old=np.full(n,np.nan);hold=np.zeros(n,bool)
 for a,b,w,m,s in g.edges[:g.decks]:
  deck[a]=deck[b]=True
  if s=='span':continue
  for k,p in ((a,s[0]),(b,s[1])):
   deck[k]=True;old[k]=p[1];hold[k]|=held(p[0],p[2],m)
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
  t=beyond(*g.pos[k],*(math.floor(c/128) for c in g.pos[k]))
  if t is not None:cand[k,1]=t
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
def cut(g,h,edges,hold):
 """Lower the 4 m terrain grid where it stands above a road surface."""
 low={}
 for e in edges:
  a,b,w,*_=g.edges[e]
  if hold[a] or hold[b]:continue
  (x,z),(X,Z)=g.pos[a],g.pos[b];pad=w/2+2.9;dx,dz=X-x,Z-z;LL=dx*dx+dz*dz or 1
  for i in range(math.ceil((min(x,X)-pad)/4),math.floor((max(x,X)+pad)/4)+1):
   for j in range(math.ceil((min(z,Z)-pad)/4),math.floor((max(z,Z)+pad)/4)+1):
    f=min(1,max(0,((i*4-x)*dx+(j*4-z)*dz)/LL))
    if math.hypot(i*4-x-dx*f,j*4-z-dz*f)>pad:continue
    v=round((h[a]+(h[b]-h[a])*f-.06)*100)
    if any(str(u*4096+q) in vine() for u in {(i-1)//32,i//32} for q in {(j-1)//32,j//32}):continue
    for u in {(i-1)//32,i//32}:
     for q in {(j-1)//32,j//32}:
      t=page(u//8,q//8).get(u*4096+q);k=i-u*32+33*(j-q*32)
      if t and 10<t[k]-v<=400:
       r=low.setdefault((u,q),{});r[k]=min(v,r.get(k,9e9))
 pages=defaultdict(list)
 for (u,q),r in low.items():
  for k,v in r.items():page(u//8,q//8)[u*4096+q][k]=v
  pages[u//8,q//8].append(u*4096+q)
 for (u,v),ids in pages.items():
  f=root/f'map/{u}_{v}.bin';d=unpack(f)
  for k in ids:d[str(k)]['h']=page(u,v)[k]
  pack(f,d)
 print('terrain points lowered',sum(map(len,low.values())),'in',len(pages),'pages')
def main(scratch):
 g=load();saved=scratch/'survey.npz'
 h,deck,old,hold,cand,seen,blind=fit(g,np.load(saved)['rows'])
 print('stations',len(h),'on a bridge',deck.sum(),'backed by the survey',(seen&deck).sum(),'roads without any',len(blind))
 ground=np.array([v if (v:=terrain(*p)) is not None else np.nan for p in g.pos])
 # Never bury a road: the drawn ground is the floor.
 fitted=h;h=np.where(~hold&(ground>h),ground,h).round(2)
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
  for t in tiles.values():t['way']=[s for s in t['way'] if len(s)<8]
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
 keep={e for e,d in out if d>.16}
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
 cut(g,h,list(keep)+list(range(g.decks)),hold)
 outside=defaultdict(list);keep|={i for i in range(g.decks) if g.edges[i][4]=='span'}
 for e in sorted(keep):
  a,b,w,m,s=g.edges[e];(x,z),(X,Z)=g.pos[a],g.pos[b];mx,mz=(x+X)/2,(z+Z)/2
  i,j=math.floor(mx/128),math.floor(mz/128);page_=g.pages.get(f'{i//8}_{j//8}')
  rec=[[x,float(h[a]),z],[X,float(h[b]),Z],round(w,2),True,round(along[a],2),m,'',s or 'fill']
  if i*4096+j not in page(i//8,j//8):
   if terrain(mx,mz) is not None:outside[str(i*4096+j)].append(rec)
   continue
  if page_ is None:continue
  t=page_.setdefault(str(i*4096+j),dict(bike=[],way=[],track=[],main=[],buried=[]))
  t['way'].append(rec)
 for k,page_ in g.pages.items():pack(root/f'map/transit/{k}.bin',page_)
 pack(root/'map/outer.bin',{**outer(),'way':outside})
 print('approach pieces',len(keep),'length',round(sum(g.length(e) for e in keep)),'m')
 np.savez(scratch/'fit.npz',h=h,old=old,deck=deck,pos=np.array(g.pos))
 return g,h
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
