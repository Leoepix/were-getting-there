"""Suburban highways as one network, written over map/suburb in map/highway.

    python highways.py [SCRATCH]      about two minutes, no downloads

Reads the finished pages back (land.py), joins every highway, ramp and bridge
past the city line into one graph, fits one smooth height to it, lays the edges
with the city's own lay.py and grades the land to the result. Pages it writes
say `own`: they replace all ribbons and highway paint of map/suburb there.
hand/ holds the places put right by hand; they are laid over the result as they
are. Never edit map/highway itself. docs/suburbs.md has the rules."""
import heapq,sys,time
from collections import defaultdict,Counter
import multiprocessing as mp
import shapely as sh
from scipy.sparse import coo_matrix,diags
from scipy.sparse.csgraph import connected_components
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from land import *
sys.path.insert(0,str(root/'raw/rebuild'))
from lay import lay
t0=time.time();say=lambda *a:print(f'{time.time()-t0:5.0f}',*a,flush=True)
HAND=Path(__file__).parent/'hand';dest=root/'map/highway'
DECK,FILL,PAINT,CITY=0,1,2,3
STEP=9;ROOM=5.6;OVER=dict(R=7.2,T=6.2,S=6.2)
CARS=[14,14,12,9,6.8,4.5]                                            # street widths, as in js/suburbs.js
W4,H4=12289,12033                                                     # the 4 m height grid
unit=lambda d:d/np.maximum(np.hypot(d[...,0],d[...,1]),1e-9)[...,None]
class Land:
 """Ground in cm on the game's 4 m grid, and the triangles it draws."""
 def __init__(s,pages):
  s.h=np.full((H4,W4),np.nan,np.float32);s.fixed=np.zeros((H4,W4),bool)
  for (u,v),p in pages.items():
   for (i,j),t in tiles(u,v,p).items():s.put(i,j,t)
  s.raw=s.h.copy()
  for f in sorted(HAND.glob('*_*.bin')):
   for id,t in unpack(f).get('tiles',{}).items():
    if t.get('h'):s.over(int(id),t['h'],True)
  for u,v in json.load(open(root/'map/index.json')):
   d=unpack(root/f'map/{u}_{v}.bin');b=root/f'map/under/{u}_{v}.bin';b=unpack(b) if b.exists() else {}
   for id,t in d.items():
    h=np.array(t['h'],np.float32)
    for key in('h','lift'):q=b.get(id,{}).get(key) or [];h[q[::2]]=q[1::2]
    i=(int(id)+2048)//4096;s.put(i,int(id)-i*4096,h.reshape(33,33))
 at=lambda s,i,j:np.s_[j*32-Z0//4:j*32-Z0//4+33,i*32-X0//4:i*32-X0//4+33]
 def put(s,i,j,t):
  k=s.at(i,j)
  if s.h[k].shape==(33,33):s.h[k]=t
 def over(s,id,q,fix=False):
  i=(id+2048)//4096;k=s.at(i,id-i*4096);v=s.h[k].ravel().copy();v[q[::2]]=q[1::2];s.h[k]=v.reshape(33,33)
  if fix:f=s.fixed[k].ravel().copy();f[q[::2]]=True;s.fixed[k]=f.reshape(33,33)
 def __call__(s,p,h=None):
  """Metres at x, z: Rebuild.dem with its diagonal."""
  h=s.h if h is None else h;p=np.asarray(p,float);a,b=(p[...,0]-X0)/4,(p[...,1]-Z0)/4;i,j=np.clip(a.astype(int),0,W4-2),np.clip(b.astype(int),0,H4-2);a=a-i;b=b-j;A,B,C,D=h[j,i],h[j,i+1],h[j+1,i],h[j+1,i+1]
  return np.where(a+b<=1,A*(1-a-b)+B*a+C*b,D*(a+b-1)+B*(1-b)+C*(1-a))/100
def one(k):return tuple(k),page(*k)
def network(R):
 """One graph: nodes, and pieces [mode, width, kind, a, b, old heights]."""
 S=[];hand={}
 for f in HAND.glob('*_*.bin'):
  for id,t in unpack(f).get('tiles',{}).items():
   if t.get('gone'):hand[int(id)]=[w for w in t['way'] if not isinstance(w[0],(int,float)) and len(w)<11]
 key=lambda x,z:int(x//128)*4096+int(z//128)
 for (u,v),p in R.items():
  ox,oz=u*1024,v*1024
  for m,w,q in p['main']:
   c=(q[:-1]+q[1:])/2;ok=(c[:,0]>=ox)&(c[:,0]<ox+1024)&(c[:,1]>=oz)&(c[:,1]<oz+1024)
   S+=[(m,w,PAINT,*q[i],np.nan,*q[i+1],np.nan) for i in np.flatnonzero(ok)]
  for m,w,k,q in p['way']:S+=[(m,w,k,*a,*b) for a,b in zip(q,q[1:]) if key((a[0]+b[0])/2,(a[1]+b[1])/2) not in hand]
 first=len(S);S+=[(w[5],w[2],DECK if not w[7] else FILL,w[0][0],w[0][2],w[0][1],w[1][0],w[1][2],w[1][1]) for v in hand.values() for w in v]
 P=np.array([s[3:] for s in S]);n=len(S);pts=np.vstack([P[:,:2],P[:,3:5]])
 pr=cKDTree(pts).query_pairs(.16,output_type='ndarray');N,lab=connected_components(coo_matrix((np.ones(len(pr)),pr.T),shape=(2*n,2*n)),directed=False)
 kept={int(k) for k in np.r_[lab[first:n],lab[n+first:]]}
 # a deck's end is stored finer than paint: keep it exactly
 w=np.where(np.r_[P[:,2],P[:,5]]==np.r_[P[:,2],P[:,5]],1.,1e-6);t=np.bincount(lab,w);pos=np.array([np.bincount(lab,pts[:,i]*w)/t for i in(0,1)]).T
 y=np.r_[P[:,2],P[:,5]];ok=~np.isnan(y);old=np.full(N,np.nan);s_=np.bincount(lab[ok],minlength=N);yy=np.bincount(lab[ok],y[ok],minlength=N);old[s_>0]=(yy/np.maximum(s_,1))[s_>0]
 E=[[s[0],s[1],s[2],a,b] for s,a,b in zip(S,lab[:n],lab[n:]) if a!=b];deg=np.bincount(lab)
 # a line that a ramp ends on goes through the ramp's end
 end=np.flatnonzero(deg==1);A=np.array([[e[3],e[4]] for e in E]);T=sh.STRtree(sh.linestrings(pos[A]));q,k=T.query(sh.points(pos[end]),'dwithin',.45);cut=defaultdict(list)
 for a,b in zip(end[q],k):
  if a not in A[b]:cut[b].append(a)
 out=[];pos=[tuple(p) for p in pos];old=list(old)
 for i,(m,w,k,a,b) in enumerate(E):
  p,d=np.array(pos[a]),np.array(pos[b])-pos[a];l=d@d;way=[a]+sorted(set(cut.get(i,[])),key=lambda c:(np.array(pos[c])-p)@d/l)+[b]
  for a,b in zip(way,way[1:]):
   L=math.dist(pos[a],pos[b]);n=max(1,math.ceil(L/STEP));last=a
   for f in range(1,n):
    f/=n;pos.append(tuple(pos[a][c]+(pos[b][c]-pos[a][c])*f for c in(0,1)));old.append(old[a]+(old[b]-old[a])*f);out.append([m,w,k,last,len(pos)-1]);last=len(pos)-1
   if last!=b:out.append([m,w,k,last,b])
 say(len(out),'pieces',len(pos),'nodes,',sum(map(len,cut.values())),'ramps joined to a line');return np.array(pos),out,np.array(old),kept
def city(pos,near=60):
 """The city's own ribbons beside ours: they stay as they are."""
 C=[s for t in unpack(root/'map/outer.bin')['way'].values() for s in t if s[3]]
 for k in json.load(open(root/'map/transit/index.json')):C+=[s for t in unpack(root/f'map/transit/{k}.bin').values() for s in t['way'] if s[3]]
 m=np.array([((s[0][0]+s[1][0])/2,(s[0][2]+s[1][2])/2) for s in C]);d,_=cKDTree(pos).query(m,distance_upper_bound=near);C=[s for s,v in zip(C,d) if np.isfinite(v)];say(len(C),'pieces of the city beside them');return C
def pairs(E,quad,A,B,mid):
 """Pieces that lie over each other without sharing an end."""
 a,b=sh.STRtree(quad).query(quad,predicate='intersects');m=a<b;a,b=a[m],b[m];e=np.array([[x[3],x[4]] for x in E]);m=~((e[a][:,:,None]==e[b][:,None,:]).any((1,2)));a,b=a[m],b[m]
 I=sh.intersection(quad[a],quad[b]);m=sh.area(I)>.15;a,b,I=a[m],b[m],I[m];c=np.column_stack([sh.get_x(sh.centroid(I)),sh.get_y(sh.centroid(I))])
 return a,b,c,sh.area(I)
def along(i,c,A,B):
 d=B[i]-A[i];return np.clip(((c-A[i])*d).sum(1)/np.maximum((d*d).sum(1),1e-6),0,1)
def solve(pos,E,old,land,sides,held,rail,digs,streets,joint):
 """One smooth height for every node."""
 n=len(pos);m=len(E);e=np.array([[x[3],x[4]] for x in E]);kind=np.array([x[2] for x in E]);mode=[x[0] for x in E]
 A=np.array([(np.add(s[0][0],s[0][1]))/2 for s in sides]);B=np.array([(np.add(s[1][0],s[1][1]))/2 for s in sides]);mid=(A+B)/2
 quad=sh.polygons(np.array([[s[0][0],s[0][1],s[1][1],s[1][0]] for s in sides]));quad=np.where(sh.is_valid(quad),quad,sh.convex_hull(quad))
 L=np.maximum(np.hypot(*(pos[e[:,1]]-pos[e[:,0]]).T),.3);ground=land(pos);deg=np.bincount(e.ravel(),minlength=n)
 for _ in range(400):
  miss=np.isnan(ground[e]);q=np.flatnonzero(miss.any(1)&~miss.all(1))
  if not len(q):break
  for i in q:g=ground[e[i]];ground[e[i]]=np.nanmean(g) if np.isnan(g).any() else g
 ground=np.where(np.isnan(ground),0,ground);y0=np.where(np.isnan(old),ground,old)
 deck=np.zeros(n,bool);deck[e[kind==DECK].ravel()]=True;fill=np.zeros(n,bool);fill[e[kind==FILL].ravel()]=True;fill&=~deck
 # ends stay: on a street, at the city's ribbons, or where a hand-made place takes over
 hold=np.zeros(n,bool);to=np.zeros(n);end=(deg==1);hold[end]=True;to[end]=np.where(np.isnan(old),ground+.02,np.maximum(old,ground+.02))[end];hold[joint]=True;to[joint]=np.where(deck[joint],old[joint],ground[joint]+.02)
 for k,y in held.items():hold[k]=True;to[k]=y
 # curvature through the straightest pair at every node
 I=[];J=[];V=[];r=0;at=defaultdict(list)
 for i,(a,b) in enumerate(e):at[a].append((i,b));at[b].append((i,a))
 stiff=lambda s:80 if s in('motorway','trunk') else 45 if s.endswith('_link') else 30
 for k,es in at.items():
  if len(es)<2:continue
  D=[((pos[o][0]-pos[k][0])/L[i],(pos[o][1]-pos[k][1])/L[i]) for i,o in es];done=set()
  for x in range(len(es)):
   z=min((z for z in range(len(es)) if z!=x),key=lambda z:D[z][0]*D[x][0]+D[z][1]*D[x][1]);c=D[z][0]*D[x][0]+D[z][1]*D[x][1]
   if c>-.5 or (min(x,z),max(x,z)) in done:continue
   done.add((min(x,z),max(x,z)));(i,o),(j,p)=es[x],es[z];q=stiff(mode[i])/math.sqrt((L[i]+L[j])/2);I+=[r]*3;J+=[o,k,p];V+=[q/L[i],-q/L[i]-q/L[j],q/L[j]];r+=1
 S=coo_matrix((V,(I,J)),shape=(r,n)).tocsr();S=(S.T@S).tocsc()
 # ---- who passes over whom
 a,b,c,area=pairs(E,quad,A,B,mid);u=unit(pos[e[:,1]]-pos[e[:,0]]);cos=np.abs((u[a]*u[b]).sum(1));fa,fb=along(a,c,A,B),along(b,c,A,B)
 lev=lambda h,i,f:h[e[i,0]]*(1-f)+h[e[i,1]]*f
 dy=lev(y0,a,fa)-lev(y0,b,fb);own_=sh.area(quad);skew=(cos<.9)|(area>.4*np.minimum(own_[a],own_[b]));ln=sh.linestrings(np.stack([pos[e[:,0]],pos[e[:,1]]],1));X=sh.intersects(ln[a],ln[b])
 # the overlaps of one crossing are judged together
 idx=np.flatnonzero(skew);first=defaultdict(list)
 for q in idx:
  for s in e[a[q]]:
   for t in e[b[q]]:first[min(s,t),max(s,t)].append(q)
 G=[(v[0],w) for v in first.values() for w in v[1:]];G=np.array(G) if G else np.zeros((0,2),int);_,group=connected_components(coo_matrix((np.ones(len(G)),G.T),shape=(len(a),)*2),directed=False)
 # by the lines that cross; signs follow the pair as stored, so orient by the deck
 size=np.where(X,area*50,area)*skew;mean=np.bincount(group,np.abs(dy)*size)/np.maximum(np.bincount(group,size),1e-9)
 apart=skew&(mean[group]>2.5)&(np.abs(dy)>.6);tie=~apart&(np.abs(dy)<2.2)
 # Two roads that meet a few steps on cannot be a storey apart.
 for q in np.flatnonzero(apart):
  far={int(e[a[q],0]):0.,int(e[a[q],1]):0.};heap=[(0.,k) for k in far];goal_={int(e[b[q],0]),int(e[b[q],1])};hit_=None
  while heap:
   v,k=heapq.heappop(heap)
   if k in goal_:hit_=v;break
   if v>far[k]:continue
   for i,o in at[k]:
    w=v+L[i];o=int(o)
    if w<75 and w<far.get(o,99):far[o]=w;heapq.heappush(heap,(w,o))
  if hit_ is not None:apart[q]=False;tie[q]=hit_<30
 up=np.where(dy>0,a,b);lo=np.where(dy>0,b,a);fu=np.where(dy>0,fa,fb);fl=np.where(dy>0,fb,fa)
 say(len(np.unique(group[apart])),'crossings,',tie.sum(),'pairs side by side at one height')
 rows=[(up[q],fu[q],lo[q],fl[q],ROOM) for q in np.flatnonzero(apart)];ties=np.flatnonzero(tie)
 # ---- railways: room above the wires, and under the bridges
 T=[];TY=[]
 for m_,k_,p in rail:
  if k_==3:continue
  for s,t in zip(p,p[1:]):T.append([s[[0,2]],t[[0,2]]]);TY.append((s[1],t[1],OVER.get(m_,7.2),k_))
 T=np.array(T);TL=sh.linestrings(T);q,k=sh.STRtree(TL).query(sh.buffer(quad,1.2),predicate='intersects');cap=np.full(n,np.inf);floor=np.full(n,-np.inf);over=set()
 for i,t in zip(q,k):
  x=np.array(sh.intersection(TL[t],sh.buffer(quad[i],1.2)).centroid.coords[0]);d=T[t][1]-T[t][0];f=min(1,max(0,(x-T[t][0])@d/((d@d) or 1)));ty=TY[t][0]*(1-f)+TY[t][1]*f;g=float(along(np.array([i]),x[None],A,B)[0]);mine=lev(y0,i,g)
  if mine>ty+2.8:floor[e[i]]=np.maximum(floor[e[i]],ty+TY[t][2]);over.add(i)
  elif mine<ty-2 and TY[t][3]==1:cap[e[i]]=np.minimum(cap[e[i]],ty-5.4)
 D=np.array(digs);dt=cKDTree(D[:,:2]);
 for k_,w in enumerate(dt.query_ball_point(pos,14)):
  for g in w:
   v=pos[k_]-D[g,:2];s=abs(v@D[g,2:4]);o=abs(v[0]*D[g,3]-v[1]*D[g,2])
   if s<7 and o<D[g,4]+1 and y0[k_]<D[g,5]+5:cap[k_]=min(cap[k_],D[g,5]+.06)
 floor=np.where(floor>cap,-np.inf,floor);say(len(over),'pieces over tracks',np.isfinite(cap).sum(),'nodes under a railway')
 # streets below keep their room, and one that crosses at its own height keeps its road down
 inner=sh.buffer(quad,-1);q,k=sh.STRtree(streets).query(inner,predicate='intersects');x=sh.intersection(streets[k],inner[q]);m_=sh.length(x)>1.5;q=q[m_];c_=sh.centroid(x[m_]);c_=np.column_stack([sh.get_x(c_),sh.get_y(c_)]);g_=land(c_);d_=lev(y0,q,along(q,c_,A,B))-g_;cross=np.zeros(n,bool);soft=np.full(n,np.inf)
 for i,g,v in zip(q,g_,d_):
  if v>2.5:floor[e[i]]=np.maximum(floor[e[i]],np.minimum(g+5.3,cap[e[i]]-.1))
  elif kind[i]==PAINT:soft[e[i]]=np.minimum(soft[e[i]],g+.1);cross[e[i]]=True
 floor=np.where(floor>cap,-np.inf,floor);say((d_>2.5).sum(),'pieces over streets',cross.sum(),'nodes at a street crossing');street=q[d_>2.5]
 low=np.where(deck,old-1,-np.inf);low=np.maximum(low,floor)
 # ---- solve, pushing where room is short
 w0=np.where(deck,.05,np.where(fill,.03,.45));goal=np.where(np.isnan(old),ground+.02,old);h=goal.copy();steep={'motorway':.05,'trunk':.06}
 lim=np.array([steep.get(s,.075 if s.endswith('_link') else .1) for s in mode]);on=np.zeros(len(rows),bool);U=np.array([r[0] for r in rows]);O=np.array([r[2] for r in rows]);FU=np.array([r[1] for r in rows]);FO=np.array([r[3] for r in rows]);push=np.ones(len(rows));tight=np.zeros(m,bool);was=np.zeros((3,n),bool)
 for turn in range(30):
  r=np.abs(goal-h);w=w0/(1+(np.where(deck|fill,0,r)/1.2)**2);d=w*goal;W=w.copy()
  # a limit once reached holds until the road is well clear of it
  now=np.array([h<low+np.where(was[0],.05,-.02),h>cap-np.where(was[1],.05,-.02),h>soft-np.where(was[2],.05,-.02)]);was=was|now if turn>16 else now
  for bad,t,k in((was[0].copy(),low,8.),(was[1].copy(),cap,30.),(was[2].copy(),soft,1.),(~deck&(h<ground-.02),ground,.15 if turn>2 else 0)):
   bad&=~hold;W+=bad*k;d+=np.where(bad,np.where(np.isfinite(t),t,0)*k,0)
  I=[];J=[];V=[];Q=[];Z=[];cnt=0
  def add(js,vs,target,weight):
   nonlocal cnt
   c=len(target);rw=np.arange(cnt,cnt+c);cnt+=c
   for j,v in zip(js,vs):I.append(rw);J.append(j);V.append(v*weight)
   Q.append(target*weight)
  gap=lev(h,U,FU)-lev(h,O,FO);on=(gap<ROOM+np.where(on,.12,0))|on&(turn>16);push=np.where(gap<ROOM-.05,np.minimum(push*1.5,40),push);k=on
  add([e[U[k],0],e[U[k],1],e[O[k],0],e[O[k],1]],[1-FU[k],FU[k],FO[k]-1,-FO[k]],np.full(k.sum(),ROOM+.04),2*push[k])
  q=ties;add([e[a[q],0],e[a[q],1],e[b[q],0],e[b[q],1]],[1-fa[q],fa[q],fb[q]-1,-fb[q]],np.zeros(len(q)),np.full(len(q),3.))
  s=(h[e[:,1]]-h[e[:,0]])/L;k=np.abs(s)>lim*np.where(tight,.97,1);tight=k|tight&(turn>16);k=tight;add([e[k,1],e[k,0]],[1/L[k],-1/L[k]],np.sign(s[k])*lim[k]*.98,np.full(k.sum(),60.))
  M=coo_matrix((np.concatenate(V),(np.concatenate(I),np.concatenate(J))),shape=(cnt,n)).tocsr();W=np.where(hold,1e4,W);d=np.where(hold,to*1e4,d)
  h1=splu((S+(M.T@M)+diags(W)).tocsc()).solve(d+M.T@np.concatenate(Q));move=np.abs(h1-h).max();h=h1
  if turn>18 and move<.02:break
 gap=lev(h,U,FU)-lev(h,O,FO);s=np.abs(h[e[:,1]]-h[e[:,0]])/L
 say('largest last move',round(move,2),'| too little room',(gap<ROOM-.3).sum(),'of',len(gap),'| over rail short',(h<floor-.3).sum(),'under rail high',(h>cap+.3).sum(),'| off the ground',np.percentile(np.abs(h-ground)[~deck&~fill],[50,90,99,99.9]).round(2),'| steeper than 8%',(s>.08).sum(),'10%',(s>.1).sum(),'14%',(s>.14).sum())
 return h,dict(quad=quad,A=A,B=B,e=e,kind=kind,L=L,ground=ground,deck=deck,fill=fill,hold=hold,slope=s,rows=rows,gap=gap,cap=cap,floor=floor,over=sorted(over|set(street.tolist())))
def part(E,h,sides,C):
 """Neighbours that run side by side meet halfway across what they share."""
 n=len(E);S=[(s[0][0],s[0][1],s[1][0],s[1][1]) for s in sides]+[(c[8][0][:2],c[8][0][2:4],c[8][1][:2],c[8][1][2:4]) for c in C];S=np.array(S);quad=sh.convex_hull(sh.multipoints(S))
 y=np.array([(h[x[3]]+h[x[4]])/2 for x in E]+[(c[0][1]+c[1][1])/2 for c in C]);d=unit((S[:,2]+S[:,3]-S[:,0]-S[:,1])/2);ends=[(x[3],x[4]) for x in E]
 i,j=sh.STRtree(quad).query(quad[:n],predicate='intersects');m=(i!=j)&(np.abs((d[i]*d[j]).sum(1))>.95)&(np.abs(y[i]-y[j])<4.6);take=defaultdict(float);deg=Counter(v for x in ends for v in x)
 for a,b in zip(i[m],j[m]):
  if b<n and set(ends[a])&set(ends[b]):continue
  same=abs(y[a]-y[b])<.3;against=d[a]@d[b]<0 and abs(y[a]-y[b])<1
  for end in(0,1):
   l,r=S[a][end*2],S[a][end*2+1];w=math.dist(l,r);q=sh.intersection(sh.LineString([l,r]),quad[b])
   if q.is_empty or q.length<.05:continue
   t=[math.dist(l,p) for p in sh.get_coordinates(q)];k=ends[a][end],round(l[0],2),round(l[1],2)
   for side,o in((0,max(t) if min(t)<.05 else 0),(1,w-min(t) if max(t)>w-.05 else 0)):
    if against and side==0 and .5*w<=max(t):o=min(max(t),w)
    if 0<o<.5*w or against and side==0 and o:take[(*k,side)]=max(take[(*k,side)],(o if b>=n else o/2)+(0 if same else .08))
 # a trim starts and ends gently: 1 in 12 along the road
 at=defaultdict(list);corner=lambda i,end:(round(sides[i][end][0][0],2),round(sides[i][end][0][1],2))
 for i,x in enumerate(ends):
  for end in(0,1):at[(x[end],*corner(i,end))].append((i,end))
 heap=[(-v,*k) for k,v in take.items()];heapq.heapify(heap)
 while heap:
  v,n_,x_,z_,side=heapq.heappop(heap);v=-v
  if take[n_,x_,z_,side]>v+1e-6:continue
  for i,end in at[n_,x_,z_]:
   if deg[n_]>2:continue
   k=(ends[i][1-end],*corner(i,1-end),side);w=v-math.dist(sides[i][0][2],sides[i][1][2])/12
   if w>.02 and w>take[k]:take[k]=w;heapq.heappush(heap,(-w,*k))
 for s,x in zip(sides,ends):
  for end in(0,1):
   l,r,c=s[end];p,q=(take.get((x[end],round(l[0],2),round(l[1],2),k),0) for k in(0,1))
   if p or q:
    w=math.dist(l,r)
    if p+q>w-3.2:f=max(0,w-3.2)/(p+q);p*=f;q*=f
    u=(r[0]-l[0])/w,(r[1]-l[1])/w;s[end]=((l[0]+u[0]*p,l[1]+u[1]*p),(r[0]-u[0]*q,r[1]-u[1]*q),c)
 say('neighbours kept apart at',len(take),'points')
def medians(E,h,sides,C):
 """Highways whose other direction runs right beside them, in runs of 60 m and more."""
 n=len(E);S=np.array([(s[0][0],s[0][1],s[1][0],s[1][1]) for s in sides]);y=np.array([(h[x[3]]+h[x[4]])/2 for x in E]);d=unit((S[:,2]+S[:,3]-S[:,0]-S[:,1])/2);quad=sh.convex_hull(sh.multipoints(S));m=(S[:,0]+S[:,2])/2;L=np.hypot(*(S[:,2]-S[:,0]).T)
 i,j=sh.STRtree(quad).query(sh.points(m),'dwithin',2.6);ok=((d[i]*d[j]).sum(1)<-.8)&(np.abs(y[i]-y[j])<1);on=np.zeros(n,bool);on[i[ok]]=True;on&=np.array([x[0] in('motorway','trunk') for x in E])
 out=defaultdict(list);inn=defaultdict(list)
 for k,x in enumerate(E):out[x[3]].append(k);inn[x[4]].append(k)
 # walk each road end to end; at a fork go straight on
 follow=lambda i:max((o for o in out[E[i][4]] if E[o][0]==E[i][0]),key=lambda o:d[o]@d[i],default=None);before={}
 nxt=[follow(i) if E[i][0] in('motorway','trunk') else None for i in range(n)]
 for i,o in enumerate(nxt):
  if o is not None:before.setdefault(o,i)
 seen=np.zeros(n,bool)
 for s in [i for i in range(n) if i not in before]+list(range(n)):
  run=[]
  while s is not None and not seen[s]:seen[s]=True;run.append(s);s=nxt[s]
  for value in(False,True):           # close short gaps, then drop short stubs
   k=0
   while k<len(run):
    q=k
    while q<len(run) and on[run[q]]==on[run[k]]:q+=1
    if on[run[k]]==value and L[run[k:q]].sum()<60 and (value or k and q<len(run)):on[run[k:q]]=not value
    k=q
 say('median barrier on',on.sum(),'pieces');return on
def near(tree,x,z,far):
 q,_=tree.query(sh.points(x,z),'dwithin',far);m=np.zeros(len(x),bool);m[q]=True;return m
def approaches(pos,E,h,R,land):
 """Where a raised end stands on a street, the street comes down from it at
 8%: strips for grade(). And which street bridges carry one direction."""
 n=len(pos);deg=np.bincount([k for x in E for k in x[3:5]],minlength=n);end=np.flatnonzero(deg==1);tree=cKDTree(pos[end]);out=[];one=defaultdict(list)
 for p in R.values():
  for c,flag,_,q in p['streets']:
   for q in(q,q[::-1]):
    d,k=tree.query(q[0])
    if d>.3:continue
    k=end[k];one[k].append(bool(flag&2));y=h[k];w=CARS[c-10 if c>9 else c]
    for a,b in zip(q,q[1:]):
     L=math.dist(a,b);m=max(1,math.ceil(L/8))
     for i in range(m):
      u,v=a+(b-a)*i/m,a+(b-a)*(i+1)/m;g=float(land(v));Y=y-.08*L/m
      if y-float(land(u))<.25:break
      z=unit(v-u)*w/2;z=np.array([-z[1],z[0]]);out.append([[*u[:1],y,*u[1:]],[*v[:1],max(Y,g if g==g else Y),*v[1:]],w,True,0,'street','','fill',[[*(u-z),*(u+z)],[*(v-z),*(v+z)]],1]);y=max(Y,g if g==g else Y)
     else:continue
     break
 e=np.array([[x[3],x[4]] for x in E]);street=np.array([x[0] in MODES[5:] for x in E]);_,lab=connected_components(coo_matrix((np.ones(street.sum()),e[street].T),shape=(n,n)),directed=False);vote=defaultdict(list)
 for k,v in one.items():vote[lab[k]]+=v
 say(len(out),'strips of street brought up to a bridge');return out,np.array([bool(t) and np.mean(vote.get(lab[a],[0]))>.5 for t,(a,_) in zip(street,e)])
def grade(land,E,h,sides,kind,C,R,line,rail,street):
 """Bring the ground to the roads: level under and one square beside them,
 then 1 in 2 up or down to the land. Streets, houses and tracks stay."""
 n=len(E);own=np.r_[np.ones(n,bool),np.zeros(len(C),bool),np.ones(len(street),bool)];C=C+street;S=np.array([(s[0][0],s[0][1],s[1][0],s[1][1]) for s in sides]+[(c[8][0][:2],c[8][0][2:4],c[8][1][:2],c[8][1][2:4]) for c in C]);way=np.arange(len(S))>=len(S)-len(street);A=(S[:,0]+S[:,1])/2;B=(S[:,2]+S[:,3])/2
 wa,wb=np.hypot(*(S[:,1]-S[:,0]).T)/2,np.hypot(*(S[:,3]-S[:,2]).T)/2;e=np.array([[x[3],x[4]] for x in E]);ya=np.r_[h[e[:,0]],[c[0][1] for c in C]];yb=np.r_[h[e[:,1]],[c[1][1] for c in C]]
 loose=np.zeros((len(S),2),bool);loose[:n]=(np.bincount(e.ravel(),minlength=len(h))==1)[e]
 deck=np.r_[kind==DECK,[c[7]=='' or c[7]=='span' for c in C]]
 nd=np.zeros(len(h),bool);nd[e[kind!=DECK].ravel()]=True;deg=np.bincount(e.ravel(),minlength=len(h));nd|=deg==1;ab=np.zeros((len(S),2),bool);ab[:n]=nd[e]
 gap=np.zeros(len(S))
 for f,s in((0,0),(0,1),(1,2),(1,3)):v=np.abs(np.where(f,yb,ya)-land(S[:,s]));gap=np.maximum(gap,np.where(np.isnan(v),0,v))
 PAD=5.7;reach=np.where(own&~deck&(gap>.25),PAD+np.minimum(2*gap+4,26),PAD);cap=np.full(H4*W4,np.inf,np.float32);flat=cap.copy();floor=np.full(H4*W4,-np.inf,np.float32);inner=np.full(H4*W4,-np.inf,np.float32)
 mid=(A+B)/2;LL=np.hypot(*(B-A).T);m=np.ceil((LL/2+np.maximum(wa,wb)+reach)/4).astype(int)
 for k in np.unique(m):
  P=np.flatnonzero(m==k);o=np.arange(-k,k+1);ox,oz=(q.ravel() for q in np.meshgrid(o,o))
  for P in np.array_split(P,max(1,len(P)*len(ox)//2000000)):
   x=np.rint(mid[P,0]/4).astype(int)[:,None]+ox;z=np.rint(mid[P,1]/4).astype(int)[:,None]+oz;l=LL[P][:,None]+1e-9;u=((B-A)[P]/l);px=x*4-A[P,0][:,None];pz=z*4-A[P,1][:,None];s=px*u[:,:1]+pz*u[:,1:];lat=np.abs(pz*u[:,:1]-px*u[:,1:]);f=np.clip(s/l,0,1)
   d=np.hypot(s-f*l,np.maximum(0,lat-(wa[P][:,None]*(1-f)+wb[P][:,None]*f)));y=ya[P][:,None]*(1-f)+yb[P][:,None]*f;dk=deck[P][:,None]
   away=np.minimum(np.where(ab[P][:,:1],np.maximum(s,0),99),np.where(ab[P][:,1:],np.maximum(l-s,0),99));under=np.where(dk,.06+np.minimum(.6,away*.15),.06)
   g=(z-Z0//4)*W4+x-X0//4;ok=(d<=reach[P][:,None])&(x>=X0//4)&(x<X0//4+W4)&(z>=Z0//4)&(z<Z0//4+H4);t=y-under+np.maximum(0,d-PAD)*.5+np.maximum(0,d-PAD-6)*.5;ow=own[P][:,None]
   st=way[P][:,None];c_=ok&~st;np.minimum.at(cap,g[c_],(t*100)[c_].astype(np.float32));c_&=d<=PAD;np.minimum.at(flat,g[c_],(t*100)[c_].astype(np.float32));q=ok&~dk&ow;t=y-.06-np.maximum(0,d-4.3)*.5;np.maximum.at(floor,g[q],(t*100)[q].astype(np.float32));q=q&((d<=.6)|st&(d<=4.3)|(d<=4.3)&(loose[P][:,:1]&(s<4)|loose[P][:,1:]&(s>l-4)));np.maximum.at(inner,g[q],(t*100)[q].astype(np.float32))
 g=np.flatnonzero(np.isfinite(cap)|np.isfinite(floor));H=land.h.ravel();g=g[~np.isnan(H[g])];say(len(g),'ground points near a road')
 x=(g%W4)*4.+X0;z=(g//W4)*4.+Z0;stay=near(sh.STRtree([line]),x,z,4)|land.fixed.ravel()[g];g,x,z=g[~stay],x[~stay],z[~stay];v=H[g]
 lo=floor[g];hi=cap[g];moves=(lo>v)|(hi<v);g,x,z,v,lo,hi=(q[moves] for q in(g,x,z,v,lo,hi))
 # what must not move
 T=[];W=[]
 for p in R.values():
  for c,_,_,q in p['streets']:T.append(sh.LineString(q));W.append(CARS[c-10 if c>9 else c]/2+2)
 T=np.array(T);W=np.array(W);frozen=np.zeros(len(g),bool)
 for w in np.unique(W):frozen|=near(sh.STRtree(T[W==w]),x,z,w)
 houses=sh.STRtree([sh.Polygon(b[1][0]) for p in R.values() for b in p['build'] if len(b[1][0])>2]);house=near(houses,x,z,3)
 frozen|=house|near(sh.STRtree([sh.LineString(p[:,[0,2]]) for _,k,p in rail if k!=3]),x,z,5)
 wet=near(sh.STRtree([sh.make_valid(sh.Polygon(a[2][0],[r for r in a[2][1:] if len(r)>2])) for p in R.values() for a in p['areas'] if a[1] and len(a[2][0])>2]),x,z,0)
 lo=np.where(frozen|wet,inner[g],lo);by=near(houses,x,z,9);hi=np.where(frozen|by,flat[g],hi);new=np.minimum(np.maximum(v,lo),hi);new=np.rint(new);ch=np.abs(new-v)>=2
 land.h.ravel()[g[ch]]=new[ch];say(ch.sum(),'points changed: down',(new<v-2).sum(),'up',(new>v+2).sum(),'by over 3 m',(np.abs(new-v)>300).sum(),'under a house',(house&(np.abs(new-v)>50)).sum());return g[ch]
def write(land,pos,E,h,sides,kind,R,touched,med,single):
 """Thin straight runs, name each piece by what holds it up, write the pages."""
 e=np.array([[x[3],x[4]] for x in E]);n=len(E);S=np.array([(s[0][0],s[0][1],s[1][0],s[1][1]) for s in sides]);d=unit(S[:,1]-S[:,0]);d2=unit(S[:,3]-S[:,2]);gap=np.full(n,-9.)
 for q,k in((S[:,0]-d*.5,0),(S[:,1]+d*.5,0),(S[:,2]-d2*.5,1),(S[:,3]+d2*.5,1)):gap=np.maximum(gap,h[e[:,k]]-np.nan_to_num(land(q),nan=-99))
 tag=np.where(kind==DECK,0,np.where(gap<.35,2,1));deg=np.bincount(e.ravel(),minlength=len(pos))
 # distance along each road, for its dashes
 out=defaultdict(list);inn=defaultdict(list)
 for i,(a,b) in enumerate(e):out[a].append(i);inn[b].append(i)
 L=np.hypot(*(pos[e[:,1]]-pos[e[:,0]]).T);s=np.full(n,np.nan);start=[i for i in range(n) if len(inn[e[i,0]])!=1 or len(out[e[i,0]])!=1]
 for i in start+list(range(n)):
  q=0.
  while np.isnan(s[i]):
   s[i]=q;q+=L[i];o=out[e[i,1]]
   if len(o)!=1:break
   i=o[0]
 lines=np.array([0 if x[0].endswith('_link') and (deg[x[3]]==1 or deg[x[4]]==1) else 2 if x[0]=='trunk' and x[1]!=15.6 or o else 1 for x,o in zip(E,single)]);used=np.zeros(n,bool);rows=defaultdict(list);total=0
 def fits(run):
  a,b=S[run[0]],S[run[-1]];T=sum(L[k] for k in run);at=0;ya,yb=h[e[run[0],0]],h[e[run[-1],1]]
  for k in run[:-1]:
   at+=L[k];f=at/T
   if abs(ya+(yb-ya)*f-h[e[k,1]])>.035:return False
   for c in(0,1):
    p=a[c]+(b[c+2]-a[c])*f;q=S[k][c+2]-p;u=(b[c+2]-a[c])/T
    if abs(q[0]*u[1]-q[1]*u[0])>.05:return False
  return True
 order=start+list(range(n))
 for i in order:
  while not used[i]:
   run=[i]
   while True:
    k=run[-1];o=out[e[k,1]]
    if len(o)!=1 or deg[e[k,1]]!=2 or used[o[0]] or o[0] in run:break
    o=o[0]
    if E[o][0]!=E[i][0] or E[o][1]!=E[i][1] or tag[o]!=tag[i] or lines[o]!=lines[i] or med[o]!=med[i] or sum(L[r] for r in run)+L[o]>42 or not fits(run+[o]):break
    run.append(o)
   used[run]=True;a,b=e[i,0],e[run[-1],1];A,B=sides[i][0],sides[run[-1]][1];c=lambda v:round(float(v)*100);x,z=(pos[a]+pos[b])/2;t=int(x//128)*4096+int(z//128)
   rows[int(x//1024),int(z//1024)].append((t,[E[i][0],E[i][1],round(s[i]),int(tag[i]),int(lines[i])+4*int(med[i]),c(pos[a][0]),c(h[a]),c(pos[a][1]),c(pos[b][0]),c(h[b]),c(pos[b][1]),*[c(v) for q in(A,B) for p in q for v in p]]));total+=1
   o=out[b]
   if len(o)==1:i=o[0]
 # heights go to every tile that shares the point
 H=land.h.ravel();raw=land.raw.ravel();pages=defaultdict(lambda:dict(tiles=defaultdict(dict)));X=touched%W4+X0//4;Z=touched//W4+Z0//4;have=set(R)
 for g,a,b in zip(touched,X,Z):
  v=int(H[g])
  for i in {a//32,(a-1)//32}:
   for j in {b//32,(b-1)//32}:
    if (i//8,j//8) in have:pages[i//8,j//8]['tiles'][int(i)*4096+int(j)].setdefault('h',{})[int(a-i*32+33*(b-j*32))]=v
 for k,r in rows.items():
  if k not in have:continue
  for t,q in r:pages[k]['tiles'][t].setdefault('way',[]).append(q)
 for k,p in R.items():
  if p['main'] or p['way']:pages[k]['own']=1
 old={f.stem:unpack(f) for f in HAND.glob('*_*.bin')};size=0
 for f in dest.glob('*_*.bin'):f.unlink()
 for (u,v) in {*pages,*(tuple(map(int,k.split('_'))) for k in old)}:
  p=pages[u,v];T={str(t):{**q,**({'h':[int(w) for c in sorted(q['h'].items()) for w in c]} if 'h' in q else {})} for t,q in p['tiles'].items()}
  # the hand-made places win, point by point
  o=old.get(f'{u}_{v}',{})
  for t,q in o.get('tiles',{}).items():
   m=T.setdefault(t,{})
   for key,w in q.items():
    if key=='h':a=dict(zip(m.get('h',[])[::2],m.get('h',[])[1::2]));a.update(zip(w[::2],w[1::2]));m['h']=[c for b in sorted(a.items()) for c in b]
    elif key=='way':m['way']=m.get('way',[])+[x for x in w if not p.get('own') or len(x)>10]
    elif key!='gone' or not p.get('own'):m[key]=w
  d={**{k:w for k,w in o.items() if k!='tiles'},'tiles':T}
  if p.get('own'):d['own']=1
  c=zlib.compressobj(9,zlib.DEFLATED,-15);b=c.compress(json.dumps(d,separators=(',',':')).encode())+c.flush();(dest/f'{u}_{v}.bin').write_bytes(b);size+=len(b)
 (dest/'index.json').write_text(json.dumps(sorted(p.stem for p in dest.glob('*.bin')),separators=(',',':')))
 say(total,'ribbons:',dict(Counter(tag.tolist())),'in',len(pages),'pages,',round(size/1e6,2),'MB')
def main():
 P=json.load(open(root/'map/suburb/index.json'));pool=mp.Pool(4);R=dict(pool.map(one,P['pages'],chunksize=16));say(len(R),'pages')
 land=Land(R);say('land');line=sh.union_all([sh.Polygon(np.reshape(r,(-1,2))/10).buffer(0) for r in P['line']])
 pos,E,old,hand=network(R);C=city(pos)
 # Ends that meet a ribbon of the city, or of a place put right by hand
 other=C;q=np.array([(s[i][0],s[i][2]) for s in other for i in(0,1)]);deg=np.bincount([k for x in E for k in x[3:5]],minlength=len(pos));held={k:old[k] for k in hand};fixed={}
 d,k=cKDTree(q).query(pos)
 for n in np.flatnonzero((deg==1)&(d<.2)):s=other[k[n]//2];v=s[8][k[n]%2];held[n]=s[k[n]%2][1];fixed[n]=(tuple(v[:2]),tuple(v[2:4]))
 say(len(held),'ends on other ribbons')
 # Where a divided road becomes a street its two halves end in one point. A
 # piece of that street, for lay() only, makes it a fork.
 arms=defaultdict(list);joint=[];more=[];place=[tuple(p) for p in pos]
 for x in E:arms[x[3]].append((x,x[4]));arms[x[4]].append((x,x[3]))
 for k,q in arms.items():
  if len(q)!=2 or k in fixed:continue
  u,v=(unit(pos[o]-pos[k]) for _,o in q)
  if u@v<.2 or (q[0][0][3]==k)==(q[1][0][3]==k):continue
  w=-unit(u+v);place.append(tuple(pos[k]+w*30));more.append((k,len(place)-1,14,14));joint.append(k)
  for x,o in q:
   i,go,b=x,0.,k
   while go<90:
    if go:c=-(pos[i[4]]-pos[i[3]]);c=unit(c);t=min(1,go/12)*min(1,(90-go)/30);place[b]=(place[b][0]+c[1]*.6*t,place[b][1]-c[0]*.6*t)
    go+=math.dist(pos[i[3]],pos[i[4]]);b=i[4] if i[3]==b else i[3];n=[z for z,_ in arms[b] if z is not i]
    if len(n)!=1 or b in fixed:break
    i=n[0]
 sides=lay(place,[(x[3],x[4],x[1],x[1]) for x in E]+more,fixed)[:len(E)];say('edges laid,',len(joint),'divided roads end in a street')
 D=unpack(root/'map/suburb/rails.bin');rail=tracks(D)
 h,g=solve(pos,E,old,land,sides,held,rail,D['dig'],np.array([sh.LineString(q) for p in R.values() for *_,q in p['streets']]),np.array(joint,int));med=medians(E,h,sides,other);part(E,h,sides,other)
 # an edge keeps 2.35 m from the middle of a track at its height (PATCO on the Franklin Bridge)
 T=np.vstack([np.hstack([p[:-1],p[1:]]) for _,k_,p in rail if k_!=3]);TL=sh.linestrings(T[:,[0,2,3,5]].reshape(-1,2,2));Q=np.array([[s[t][k] for k in(0,1)] for s in sides for t in(0,1)]).reshape(-1,2);i_,t_=sh.STRtree(TL).query(sh.points(Q),'dwithin',2.3);cut_=0
 for i,t in zip(i_,t_):
  s=sides[i//4];x=E[i//4];end,k=i//2%2,i%2
  if abs(h[x[3+end]]-(T[t][1]+T[t][4])/2)>4:continue
  c=np.array(s[end][2]);v=np.array(s[end][k]);w=math.dist(v,c);u=(v-c)/max(w,.1)
  while w>1.6 and TL[t].distance(sh.Point(c+u*w))<2.3:w-=.1
  v=tuple(c+u*w);s[end]=(v,s[end][1],s[end][2]) if k==0 else (s[end][0],v,s[end][2]);cut_+=1
 say(cut_,'edges moved in from a track')
 # What passes over a road, a street or a track is a bridge, whatever it was
 kind=g['kind'].copy();up=[r[0] for r in g['rows']];kind[up]=DECK;kind[g['over']]=DECK;say((kind==DECK).sum()-(g['kind']==DECK).sum(),'more pieces are bridges')
 before=land.h.copy();street,single=approaches(pos,E,h,R,land);touched=grade(land,E,h,sides,kind,other,R,line,rail,street);write(land,pos,E,h,sides,kind,R,touched,med,single)
 if len(sys.argv)>1:
  import pickle;pickle.dump((line,pos,E,old,hand,C,sides,h,g,rail,kind),open(Path(sys.argv[1])/'fit.pkl','wb'),4);np.save(Path(sys.argv[1])/'before.npy',before);np.save(Path(sys.argv[1])/'after.npy',land.h)
if __name__=='__main__':main()
