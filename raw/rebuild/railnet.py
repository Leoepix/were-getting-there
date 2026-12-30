"""Give every track in the city its place in space.

    python railnet.py SCRATCH

Joins the scan heights (rail_survey.py), the 30th Street yard as drawn
(yard.cjs) and tunnel depths into one smooth surface per rail graph. Tunnel
depths are estimates: room for a street above, 4.5 % at most, and a clear
5.6 m wherever one track passes under another, in the order OpenStreetMap and
SEPTA's descriptions give. Writes SCRATCH/net_<mode>.npz: x, y, z per node.
"""
import heapq,json,sys
from collections import defaultdict
from pathlib import Path
import numpy as np,shapely as sh,scipy.sparse as sp
from scipy.sparse.linalg import spsolve
from scipy.spatial import cKDTree
from grade import terrain
from graph import root,unpack
from railgraph import Rails
from halts import run_stops
from services import KINDS,city
BOX=(-2176,-1408,-1152,512);GRADE=.045;PASS=5.6
def path(g,e):return [int(g.a[e[0]])]+[int(v) for v in g.b[e]]
def inbox(p,m=0):return (p[:,0]>=BOX[0]-m)&(p[:,0]<BOX[2]+m)&(p[:,1]>=BOX[1]-m)&(p[:,1]<BOX[3]+m)
def pairs(g,least=.9):
 """Edge pairs a-v-b a train can roll through."""
 near=defaultdict(list)
 for i in range(g.n):
  if g.len[i]>1e-6:near[g.a[i]].append((g.b[i],g.t[i],g.len[i]));near[g.b[i]].append((g.a[i],-g.t[i],g.len[i]))
 return [(a[0],v,b[0],a[2],b[2]) for v,r in near.items() for k,a in enumerate(r) for b in r[:k] if a[1]@b[1]<-least]
def smooth(n,P,obs,w,ell,use):
 """Least squares: stay near what was observed, bend as little as possible."""
 A,V,B,l,m=[np.array(c) for c in zip(*P)];ok=use[A]&use[V]&use[B];A,V,B=A[ok],V[ok],B[ok];l=np.maximum(l[ok],.4);m=np.maximum(m[ok],.4);k=ell**2/np.sqrt((l+m)/2)
 r=np.arange(len(A));M=sp.csr_matrix((np.r_[k/l,-k/l-k/m,k/m],(np.r_[r,r,r],np.r_[A,V,B])),(len(A),n))
 D=sp.diags(np.where(use,w,1.));return [spsolve((M.T@M+D).tocsc(),np.where(use,w,1.)*np.nan_to_num(o)) for o in obs]
def apart(g,p,out,use,least=3.72):
 """How far to move each node sideways so that trains on tracks side by side clear each other.

 The map draws some pairs closer than any railroad lays them: 12 feet between
 centers is the least. Tracks that draw together at a switch are left alone."""
 e=np.array([i for i in range(g.n) if use[g.a[i]] and use[g.b[i]] and g.len[i]>.3]);A,B=p[g.a[e]],p[g.b[e]];M=(A+B)/2;T=(B-A)/np.maximum(np.hypot(*(B-A).T),1e-6)[:,None];tree=cKDTree(M);n=len(p)
 tan=np.zeros((n,2))
 for k,i in enumerate(e):
  for v in(g.a[i],g.b[i]):tan[v]+=T[k]*(1 if tan[v]@T[k]>=0 else -1)
 tan/=np.maximum(np.hypot(*tan.T),1e-9)[:,None];gap=np.full((n,2),99.)
 for v in np.unique(np.r_[g.a[e],g.b[e]]):
  for k in tree.query_ball_point(p[v],8):
   if abs(T[k]@tan[v])<.97 or v in(g.a[e[k]],g.b[e[k]]):continue
   o=M[k]-p[v];al=o@tan[v];sd=o@np.array([-tan[v][1],tan[v][0]])
   if abs(al)<4.6 and abs(sd)>.3:s=int(sd>0);gap[v,s]=min(gap[v,s],abs(sd))
 # The tightest gap within 45 m along the track: small where a switch is near.
 tight=gap.min(1);L=np.full(n,least)
 L[np.hypot(*(p-[-2390,-10936]).T)<90]=3.46 # Carpenter: the station house stands at the platform's edge, so there is no more room.
 for v in np.flatnonzero(tight<L):
  seen={v:0.};h=[(0.,v)];w=tight[v]
  while h:
   c,u=heapq.heappop(h);w=min(w,tight[u])
   for j,d in out[u]:
    if c+d<45 and c+d<seen.get(j,1e9):seen[j]=c+d;heapq.heappush(h,(c+d,j))
  f=np.clip((w-2.3)/.35,0,1)
  if f:push=[max(0,L[v]-x)/2 for x in gap[v]];yield v,np.array([-tan[v][1],tan[v][0]])*(push[0]-push[1])*f
def falls(out,U,rate=GRADE):
 """Lowest cone: no node higher than any neighbour allows at this grade."""
 y=U.copy();h=[(v,i) for i,v in enumerate(y) if np.isfinite(v)];heapq.heapify(h)
 while h:
  v,i=heapq.heappop(h)
  if v>y[i]:continue
  for j,d in out[i]:
   if v+rate*d<y[j]-1e-9:y[j]=v+rate*d;heapq.heappush(h,(y[j],j))
 return y
def main(scratch):
 G={m:Rails(k) for m,k in KINDS.items()};C=city().buffer(420).union(sh.box(1000,-700,6200,3400));sh.prepare(C)
 S=json.load(open(scratch/'services.json'));el=unpack(root/'map/metro.bin')['line'];E=np.array([[p[0],p[2]] for p in el]);EY=np.array([p[1] for p in el]);EH=np.array([p[3] for p in el]);T=np.gradient(E,axis=0);T/=np.hypot(*T.T)[:,None];EN=np.column_stack([-T[:,1],T[:,0]])
 dark=np.array([p[5]==0 for p in el]);ET=np.vstack([E+EN*EH[:,None],E-EN*EH[:,None]])[np.r_[dark,dark]];ETY=np.r_[EY,EY][np.r_[dark,dark]];etree=cKDTree(ET);ec=cKDTree(E[dark]);ecy=EY[dark]
 elst=[(q[1],q[2]) for q in unpack(root/'map/metro.bin')['stations'] if q[3]]
 net={}
 for m,g in G.items():
  d=np.load(scratch/f'rails_{m}.npz');use=sh.contains_xy(C,g.p);under=np.zeros(len(g.p),bool);sky=np.zeros(len(g.p),bool)
  for i in range(g.n):(under if g.e[i][2]=='t' else sky)[[g.a[i],g.b[i]]]=True
  if m=='S':
   # Over the Ben Franklin Bridge the scan saw the ground beside the deck on the north track. An estimate: both tracks at the south one's height.
   n_,s_=[np.unique([v for i in range(g.n) if g.e[i][6]==w and g.e[i][2]!='t' for v in(g.a[i],g.b[i]) if 1395<g.p[v,0]<3640]) for w in(1738,1739)]
   j=cKDTree(g.p[s_]).query(g.p[n_])[1];d=dict(y=d['y'].copy(),w=d['w'].copy());d['y'][n_]=d['y'][s_][j];d['w'][n_]=d['w'][s_][j];print('PATCO north track takes the deck height at',len(n_),'nodes')
  net[m]=dict(use=use,under=under&~sky,mouth=under&sky,y=d['y'],w=np.minimum(d['w'],1),p=g.p.copy(),lev=np.zeros(len(g.p),int),name=np.zeros(len(g.p),int))
  for i in range(g.n):
   for v in(g.a[i],g.b[i]):
    if g.e[i][2]=='t':net[m]['lev'][v]=g.e[i][3]
 # ---- open air first ----
 yard=np.array(json.load(open(scratch/'yard.json')));yard=yard[yard[:,6]==1];Q=np.vstack([yard[:,:3]+(yard[:,3:6]-yard[:,:3])*f for f in np.linspace(0,1,9)]);qt=cKDTree(Q[:,[0,2]])
 for m,g in G.items():
  N=net[m];n=len(g.p);y,w=N['y'],np.maximum(N['w'],0);P=pairs(g);out=[[] for _ in range(n)]
  for i in range(2*g.n):out[g.a[i]].append((int(g.b[i]),float(g.len[i])))
  N['out']=out;N['P']=P;l=np.zeros(n);[np.add.at(l,q[:g.n],g.len[:g.n]/2) for q in(g.a,g.b)];l=np.maximum(l,.1);N['l']=l
  zero=~(w>.02)&N['use']&~N['under'];ter=[terrain(*g.p[i]) if zero[i] else None for i in range(n)]
  for i in np.flatnonzero(zero):
   if ter[i] is not None:y[i]=ter[i];w[i]=.5 if N['mouth'][i] else .2 if g.p[i,0]>4000 and g.p[i,1]<3400 and g.p[i,1]>900 else .02
  # A bridge nobody scanned is drawn between its ends, never down to the ground below.
  for i in range(g.n):
   if g.e[i][2] in 'bc':
    for v in(g.a[i],g.b[i]):
     if zero[v] and not N['mouth'][v]:w[v]=1e-6
  if m=='R':
   # Nothing was scanned under the roof of 30th Street: its lower tracks are level.
   tz=np.zeros(n);[np.maximum.at(tz,q,np.abs(g.t[:g.n,1])) for q in(g.a[:g.n],g.b[:g.n])]
   k=(tz>.8)&(np.abs(g.p[:,0]+1570+.17*(g.p[:,1]+350))<62)&(g.p[:,1]>-545)&(g.p[:,1]<-60)&(w<.1)&(y<12.5);y[k]=4.4;w[k]=.6
  wx=l.copy();ox=g.p.copy();wy=w*l*.6
  if m=='R':
   run=np.zeros(n,bool)
   for s in S:
    if s['mode']=='R':
     for r in s['runs']:run[path(g,r['e'])]=True
   # Only the station's upper platforms fix a track sideways. Heights are the scan's.
   k=np.flatnonzero(run&(g.p[:,0]>-1765)&(g.p[:,0]<-1470)&(g.p[:,1]<-380)&(g.p[:,1]>-540)&(y>12));hit=qt.query_ball_point(g.p[k],3.4);miss=0
   for i,h in zip(k,hit):
    if not h:miss+=1;continue
    h=np.array(h);c=np.hypot(*(Q[h][:,[0,2]]-g.p[i]).T);j=h[c.argmin()]
    ox[i]=Q[j,[0,2]];wx[i]*=30
   print('yard',len(k),'service nodes,',miss,'without a yard rail')
  if m=='R':
   for turn in range(3):
    mv=list(apart(g,ox,out,N['use']&~inbox(g.p)));far=0
    for v,d in mv:ox[v]=ox[v]+d;wx[v]=max(wx[v],3*l[v]);far=max(far,np.hypot(*d))
    print('tracks set apart',len(mv),'nodes, most',round(float(far),2))
  shown=N['use']&(~N['under'])
  yy,=smooth(n,P,[y],wy,16,shown);xx,zz=smooth(n,P,[ox[:,0],ox[:,1]],wx,3.2,N['use'])
  N['p']=np.where(N['use'][:,None],np.column_stack([xx,zz]),g.p);N['y1']=yy;N['wy']=wy;print(m,'moved in plan p99',np.percentile(np.hypot(*(N['p']-g.p)[N['use']&~(inbox(g.p,60))].T),[50,99,100]).round(2))
 # ---- then the tunnels, from the top down ----
 # Every group is settled before the next, so a deep line never drags a shallow one.
 ring=[(0,0)]+[(6*np.cos(a),6*np.sin(a)) for a in np.arange(8)*np.pi/4];ORDER='RTBDP'
 mode=dict(R='R',T='T',B='S',D='S',P='S');near={}
 for m in ORDER:
  g,N=G[mode[m]],net[mode[m]];near[m]=np.zeros(len(g.p),bool)
  for s in S:
   if s['mode']==mode[m] and (m in'RT' or dict(B1='B',B2='B',B3='D',PATCO='P')[s['id']]==m):
    for r in s['runs']:near[m][[g.b[j] for j in r['e'] if g.e[j][2]=='t']]=True
 near['D']&=~near['B']
 g,N=G['S'],net['S'];ed,_=cKDTree(E).query(N['p']);own=np.full(len(g.p),'-');lines=[(m,np.flatnonzero(near[m])) for m in 'BDP'];ok=np.zeros(len(g.p),bool)
 for i in range(g.n):
  e=g.e[i]
  if e[2]=='t' and e[5]!='light_rail' and e[4]!='Market-Frankford Line' and not(e[4]=='' and ed[g.a[i]]<7):ok[[g.a[i],g.b[i]]]=True
 D=np.column_stack([cKDTree(np.column_stack([N['p'][w],N['lev'][w]*3])).query(np.column_stack([N['p'],N['lev']*3]))[0] for _,w in lines]);j=D.argmin(1);own=np.array(list('BDP'))[j];own[(D.min(1)>26)|~ok]='-'
 for m,w in lines:own[w]=m
 z=N['p'][:,1];own[((z<-6950)&(z>-7400)&(N['lev']==-1)|(z>4850)&(N['lev']==-3))&~(near['B']|near['D'])]='-'
 stations=defaultdict(list)
 for s in S:
  q=s['mode'];g,N=G[q],net[q]
  for r in s['runs']:
   nodes,_,L,at=run_stops(g,r,N['p'])
   for name,where,_ in at:stations[q,name].append(np.unique(nodes[np.abs(L-where)<(28 if q=='T' else 66 if q=='S' else 100)]))
 done=[];rows=[]
 # PATCO stays under North 5th and 6th Streets and climbs onto the bridge from there, at the five percent it has.
 N=net['S'];x,z=N['p'].T;k=(x>1340)&(x<1425)&((z>-312)&(z<-272)|(z>-352)&(z<-318));N['y1'][k]=np.minimum(N['y1'][k],8.6+np.maximum(0,x[k]-1352)*.055)
 for m in ORDER:
  q=mode[m];g,N=G[q],net[q];n=len(g.p);p=N['p'];x,z=p.T
  if q=='S':k=own==m
  else:
   k=cKDTree(p[near[m]]).query(p)[0]<26
   if m=='R':k&=(x>-900)&(z>-1300)
  k&=N['under']&N['use'];out=N['out'];Y1=N['y1'] if m!='D' else N['final'];rate=.06 if m=='D' else GRADE
  # Where the group meets track that already has its height.
  mouth=np.zeros(n,bool);other=(N['mouth'] if m!='D' else own=='B')&N['use']
  for i in np.flatnonzero(other):mouth[i]=any(k[j] for j,_ in out[i])
  keep=k|mouth;near_out=[[(j,d) for j,d in out[i] if keep[j]] if keep[i] else [] for i in range(n)]
  U=np.full(n,np.inf);cov=np.full(n,np.nan)
  for i in np.flatnonzero(k):
   h=[v for a,b in ring if (v:=terrain(x[i]+a,z[i]+b)) is not None]
   if h:cov[i]=min(h);U[i]=min(h)-6.2
  idx=np.flatnonzero(k);over=[]
  if m!='B' and m!='D':
   dd,jj=etree.query(p[idx]);cc,kk=ec.query(p[idx])
   for u,a,b,c,e in zip(idx,dd,jj,cc,kk):
    if a<3.4:
     if m=='T' and N['lev'][u]==-1:over.append((u,ETY[b]+PASS))
     elif m=='R':print('R at the El',p[u])
     else:U[u]=min(U[u],ETY[b]-PASS)
    elif m=='T' and c<17 and any(abs(3*np.flatnonzero(dark)[e]-s)<78 and isl and -1900<p[u][0]<-1600 for s,isl in elst):U[u]=min(U[u],ecy[e])   # 30th Street: one level, the El in the middle
    elif m=='T' and c<9.8 and any(abs(3*np.flatnonzero(dark)[e]-s)<58 and not isl for s,isl in elst):U[u]=min(U[u],ecy[e]-4.4)
  if q=='S':
   # Where the railroad lies in a cut or a short underpass the street above says nothing: the subway passes under the tracks.
   R=net['R'];w=np.flatnonzero(R['use']&~R['k']);t=cKDTree(R['p'][w]);c=0
   for u,hs in zip(idx,t.query_ball_point(p[idx],6)):
    if hs and (h:=R['final'][w[hs]].min()-PASS)<U[u]:U[u]=h;c+=1
   print(m,'under open railroad',c)
  if m=='T':
   # The railroad's shallow tunnels keep their surveyed height: the trolleys go beneath.
   R,gr=net['R'],G['R'];e=np.array([i for i in range(gr.n) if gr.e[i][2]=='t']);e=e[R['use'][gr.a[e]]&R['use'][gr.b[e]]];A,B=gr.a[e],gr.b[e]
   rq=np.vstack([R['p'][A]+(R['p'][B]-R['p'][A])*f for f in(0,.33,.67,1)]);ry=np.concatenate([R['final'][A]+(R['final'][B]-R['final'][A])*f for f in(0,.33,.67,1)])
   for u,hs in zip(idx,cKDTree(rq).query_ball_point(p[idx],3.6)):
    if hs and ry[hs].min()>(terrain(*p[u]) or 0)-9.5:U[u]=min(U[u],ry[hs].min()-5.2)
  for q2,p2,y2 in done:
   for u,hs in zip(idx,cKDTree(p2).query_ball_point(p[idx],3.3 if m=='D' and q2=='B' else 4.3)):
    if hs:U[u]=min(U[u],min(y2[hs])-PASS)
  t=idx[cKDTree(p[idx]).query_pairs(9.7,output_type='ndarray')];same=N['lev'][t[:,0]]==N['lev'][t[:,1]]
  if m=='D':same&=z[t[:,0]]>-1500
  t=t[same];tan=np.zeros((n,2))
  for i in idx:
   j=max(out[i],key=lambda v:v[1])[0];tan[i]=p[j]-p[i]
  tan/=np.hypot(*tan.T)[:,None]+1e-9;o=p[t[:,1]]-p[t[:,0]];al=np.abs((o*tan[t[:,0]]).sum(1));sel=(al<4)&(np.hypot(*o.T)>al+1.5)
  # A track beside another may differ only by the grade over their offset.
  for (i,j),d in zip(t[sel],al[sel]):near_out[i].append((j,float(d)));near_out[j].append((i,float(d)))
  ws=[(nm,w2) for (q2,nm),v in stations.items() if q2==q for w in v for w2 in [w[k[w]]] if len(w2)>6 and len(w2)>.6*len(w)]
  # Tracks side by side at a station share one level.
  kt=cKDTree(p[idx]);ws=[(nm,np.array(sorted({int(idx[j]) for u in w2 for j in kt.query_ball_point(p[u],16.5 if m=='R' else 9.5) if N['lev'][idx[j]]==N['lev'][u]}))) for nm,w2 in ws]
  for it in range(400):
   U2=U.copy();U2[mouth]=Y1[mouth];Y=falls(near_out,U2,rate);Y[~k]=np.inf
   for nm,w in ws:Y[w]=min(np.nanmin(Y[w]),np.nanmin(cov[w])-(8.4 if m!='T' else 6.0))
   drop=np.max(U[idx]-Y[idx],initial=0,where=np.isfinite(Y[idx])&np.isfinite(U[idx]));U=np.where(k,np.minimum(U,Y),U)
   if it and drop<.005:break
  low=-falls(near_out,np.where(mouth,-Y1,np.inf),.055 if m!='D' else .06);Y=np.where(k,np.maximum(U,low),Y1);Y=np.where(np.isfinite(Y),Y,Y1)
  l=N['l'];w=np.where(k,.5*l,N['wy'] if 'final' not in N else 20*l);w=np.where(mouth,20*l,w);y,=smooth(n,N['P'],[Y],w,12 if m=='D' else 14,N['use'] if 'final' not in N else keep)
  if 'final' in N:N['final']=np.where(k,y,N['final'])
  else:N['final']=y;N['cov']=cov;N['k']=k.copy()
  N['k']|=k;N['cov']=np.where(k,cov,N['cov']);y=N['final']
  print(m,'settled',it,'nodes',k.sum(),'mouths',mouth.sum(),'cover',np.nanpercentile(cov[k]-y[k],[0,1,5,50,95,100]).round(1))
  for u,h in over:
   if y[u]<h-.3:print('  too low over the El',p[u].round(),round(y[u],1),round(h,1));break
  bad=0
  for q2,p2,y2 in done:
   gaps=[(min(y2[hs])-y[u],u) for u,hs in zip(idx,cKDTree(p2).query_ball_point(p[idx],3.3 if m=='D' and q2=='B' else 3.6)) if hs];t=[v for v in gaps if v[0]<4.9]
   if gaps:print('  under',q2,len(gaps),'closest',round(min(gaps)[0],2),p[min(gaps)[1]].round(),'tight',len(t))
  done.append((m,p[idx],y[idx]))
  for nm in sorted({nm for nm,_ in ws}):w=np.concatenate([w for n2,w in ws if n2==nm]);rows.append((m,nm,round(float(np.median(y[w])),1),round(float(np.nanmedian(cov[w])),1)))
 for r in rows:print(*r,end='; ')
 print()
 for m,g in G.items():
  N=net[m];i=N['use'];s=[]
  for a,v,b,l1,l2 in N['P']:
   if i[a] and i[v] and i[b] and l1>1 and l2>1:s.append(abs(N['final'][b]-N['final'][v])/l2)
  print(m,'grade p50 p99 max',np.percentile(s,[50,99,100]).round(3))
  np.savez(scratch/f'net_{m}.npz',xyz=np.column_stack([N['p'][:,0],N['final'],N['p'][:,1]]),under=N['k'],own=own if m=='S' else np.full(len(g.p),m),mouth=N['mouth'],cov=N['cov'],use=N['use'],w=N['w'])
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
