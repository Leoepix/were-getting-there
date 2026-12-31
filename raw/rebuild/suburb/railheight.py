"""Railways past the city line, part 2: a place and a height for every track.

    python railheight.py        writes RAIL/net.pkl

Open track lies on the surveyed ground, smoothed to what a train can climb.
Bridges run level over what is below them with room for it. Where the city has
track of its own, ours is the city's to the centimetre, so nothing steps."""
from railroute import *
import grade
from railnet import pairs,smooth
from scipy.spatial import cKDTree
LIMIT=dict(R=.0245,T=.058,M=.048);ELL=dict(R=22,T=11,M=16);HALFROAD={0:7,1:7,2:6,3:4.5,4:3.4,5:2.3}
UNDER=dict(road=6.1,R=8.6,T=7.4,M=6.4)          # rail over road, and over each kind of track, girders included
@lru_cache
def height():return np.load(WORK/'ground.npy').astype(float)
def ground(q):
 """The land the game draws: the city's own tiles, else the suburbs' 8 m grid in its triangles (decode() in js/suburbs.js)."""
 q=np.atleast_2d(np.asarray(q,float));H=height();v,u=np.clip((q[:,1]-Z0)/STEP,0,H.shape[0]-1.01),np.clip((q[:,0]-X0)/STEP,0,H.shape[1]-1.01);j,i=v.astype(int),u.astype(int);b,a=v-j,u-i;c=lambda y,x:np.round(H[y,x],1)
 out=np.where(a+b<=1,c(j,i)*(1-a-b)+c(j,i+1)*a+c(j+1,i)*b,c(j+1,i+1)*(a+b-1)+c(j,i+1)*(1-b)+c(j+1,i)*(1-a))
 for k in np.flatnonzero(sh.contains_xy(town(),q)):
  h=grade.terrain(*q[k])
  if h is not None:out[k]=h
 return out
def nodes(g,e):return [int(g.a[e[0]])]+[int(v) for v in g.b[e]]
def main():
 D=pickle.load(open(RAIL/'graph.pkl','rb'));G=D['G'];net=pickle.load(open(WORK/'net.pkl','rb'));rows=net['rows'];from net import CLASS
 L=np.array([sh.LineString(r[2]) for r in rows]);RT=sh.STRtree(L);deck=[(sh.LineString(p[:,:2]),p) for _,p,_ in net['decks']];DT=sh.STRtree([d[0] for d in deck])
 kept=[(m,a,b) for m,a,b in segments('RT') if not gives(a,b)];KT={m:([k for k in kept if k[0]==('T' if m=='M' else m)]) for m in 'RTM'}   # the city drew the High Speed Line's rails in Cobbs Creek as trolley track
 KL={m:sh.STRtree([sh.LineString([k[1][[0,2]],k[2][[0,2]]]) for k in v]) for m,v in KT.items()}
 whole=land().union(town().buffer(5));sh.prepare(whole);out={};solved=[];digs=[]
 for m in 'RTM':
  if m not in G:continue                         # patco.py brings one line only
  g=G[m];n=len(g.p);P=pairs(g);use=sh.contains_xy(whole,g.p);l=np.zeros(n);[np.add.at(l,q[:g.n],g.len[:g.n]/2) for q in(g.a,g.b)];l=np.maximum(l,.1)
  gy=ground(g.p);br=np.zeros(n,bool);op=np.zeros(n,bool);tu=np.zeros(n,bool)
  for i in range(g.n):
   k=g.e[i][2];(br if k in('b','c') else tu if k=='t' else op)[[g.a[i],g.b[i]]]=True
  mouth=op&(br|tu);free=(br|tu)&~op
  # The bank beside an opening for a road reads low: trust the ground a little way back.
  near=np.zeros(n,bool)
  if free.any():near=(cKDTree(g.p[br&use]).query(g.p,distance_upper_bound=14)[0]<14)&~free if (br&use).any() else near
  w=.013*l;w[near]*=.12;w[free]=1e-7;y=gy.copy();pos=g.p.copy();pin=np.zeros(n,bool);wx=l.copy();ox=g.p.copy()
  if m in KL:
   q,k=KL[m].query(sh.points(g.p),predicate='dwithin',distance=1.4);best={}
   for i,j in zip(q,k):
    a,b=KT[m][j][1:];v=(b-a)[[0,2]];f=np.clip((g.p[i]-a[[0,2]])@v/(v@v+1e-9),0,1);c=a+(b-a)*f;d=np.hypot(*(c[[0,2]]-g.p[i]))
    if d<best.get(i,(9,))[0]:best[i]=(d,c)
   for i,(d,c) in best.items():pin[i]=True;y[i]=c[1];w[i]=1e5;ox[i]=c[[0,2]];wx[i]=1e5
  yy=y
  # ---- what each bridge must clear, and what stands over open track
  lo=defaultdict(lambda:-1e9);hi=defaultdict(lambda:1e9);seg=np.array([sh.LineString([g.p[g.a[i]],g.p[g.b[i]]]) for i in range(g.n)]);ok=use[g.a[:g.n]]&use[g.b[:g.n]];ids=np.flatnonzero(ok);bridges=[i for i in ids if g.e[i][2] in('b','c')];spans=[]
  A,B=RT.query(seg[bridges],predicate='dwithin',distance=1.) if bridges else ([],[])
  for a,b in zip(A,B):
   r=rows[b]
   if r[3] or r[4]:continue
   i=bridges[a];x=sh.get_coordinates(sh.ops.nearest_points(seg[i],L[b])[1])[0];v=float(ground([x])[0])+UNDER['road'];spans.append((i,v,x,b))
   for q in(g.a[i],g.b[i]):lo[q]
  rail_={}
  for m2,g2,Y2,S2,I2 in solved+[(m,g,None,sh.STRtree(seg[ids]),ids)]:
   for a,b in zip(*(S2.query(seg[bridges],predicate='crosses') if bridges else ((),()))):
    i,j=bridges[a],I2[b]
    if m2==m and abs(g.t[i]@g.t[j])>.8:continue     # a crossover on the bridge itself
    if g2.e[j][2] in('b','c') and (m2!=m or g2.e[j][3]>=g.e[i][3]):continue
    v=(float(ground([g2.mid[j]])[0]) if Y2 is None else (Y2[g2.a[j]]+Y2[g2.b[j]])/2)+UNDER[m2]
    for q in(g.a[i],g.b[i]):lo[q]=max(lo[q],v);rail_[q]=lo[q]
  ops=[i for i in ids if g.e[i][2]=='']
  for a,b in zip(*DT.query(seg[ops],predicate='crosses')):
   i=ops[a];c,p=deck[b];s=c.project(seg[i].intersection(c).centroid);s0=np.r_[0,np.hypot(*np.diff(p[:,:2],axis=0).T).cumsum()];v=float(np.interp(s,s0,p[:,2]))-(7.0 if m=='R' else 6.6)
   for q in(g.a[i],g.b[i]):hi[q]=min(hi[q],v)
  # Rails lie flush where a street crosses them.
  cross=set()
  for a,b in zip(*RT.query(seg[ops],predicate='crosses')):
   r=rows[b];i=ops[a]
   if r[3] or r[4] or pin[g.a[i]]:continue
   cross.add(i)
   for q in(g.a[i],g.b[i]):w[q]=max(w[q],.12*l[q])
  obs,ww=y.copy(),w.copy();out_=[[] for _ in range(n)]
  for i in range(2*g.n):out_[g.a[i]].append((int(g.b[i]),float(g.len[i])))
  rate=LIMIT[m];a_,b_=g.a[:g.n],g.b[:g.n];ln=np.maximum(g.len[:g.n],.5)
  # Over a gap: the straight way between the banks, not a curve thrown across it.
  import scipy.sparse as sp;from scipy.sparse.linalg import spsolve
  k=free&use&~pin;ii=np.flatnonzero(k);at=np.full(n,-1);at[ii]=np.arange(len(ii))
  if len(ii):
   A_,B_=g.a,g.b;e=k[A_]&use[B_];c=1/np.maximum(g.len[e],.4);A=sp.csr_matrix((c,(at[A_[e]],at[A_[e]])),(len(ii),)*2)+sp.eye(len(ii))*1e-6;q=k[B_[e]];A=A-sp.csr_matrix((c[q],(at[A_[e]][q],at[B_[e]][q])),(len(ii),)*2);r_=np.zeros(len(ii));bank=np.where(pin,y,gy);np.add.at(r_,at[A_[e]][~q],(c*bank[B_[e]])[~q]);y[ii]=spsolve(A.tocsc(),r_+1e-6*gy[ii]);w[ii]=.002*l[ii]
  # A road dips further under a bridge than the 8 m survey shows: the track rises a metre, the road gives the rest.
  base,=smooth(n,P,[y],w,ELL[m],use);road={}
  for i,v,x,r in spans:
   for q in(g.a[i],g.b[i]):road[q]=max(road.get(q,-1e9),v)
  for q,v in road.items():lo[q]=max(rail_[q] if q in rail_ else -1e9,min(v,base[q]+1.1))
  # Close to the city's fixed track a bridge can only rise as fast as a train can climb.
  from railnet import falls
  cap=falls(out_,np.where(pin,y,np.inf),rate*.85)
  for k in lo:lo[k]=min(lo[k],cap[k])
  low=-falls(out_,np.where(pin,-y,np.inf),rate*.85)
  for k in hi:hi[k]=max(hi[k],low[k])
  for turn in range(60):
   yy,=smooth(n,P,[obs],ww,ELL[m],use);bad=0
   for k,v in lo.items():
    if use[k] and not pin[k] and yy[k]<v-.03:bad+=1;obs[k]=max(v+.05,obs[k] if ww[k]>1 else -1e9);ww[k]=max(ww[k],.4)*2.2
   for k,v in hi.items():
    if use[k] and not pin[k] and k not in lo and yy[k]>v+.05:bad+=1;obs[k]=min(v,obs[k] if ww[k]>1 else 1e9);ww[k]=max(ww[k],.2)*1.8
   # Too steep: pull the pair toward a slope the train can climb.
   d=yy[b_]-yy[a_];s=np.abs(d)/ln;k=np.flatnonzero((s>rate)&use[a_]&use[b_]&(ln>1))
   steep=len(k)
   if not bad and (steep==0 or turn>40):break
   cone=yy.copy()
   if steep and turn<45:
    # Lipschitz envelope: half way between the lowest and highest profile this grade allows.
    env=(falls(out_,np.where(use,yy,1e3),rate*.96)-falls(out_,np.where(use,-yy,1e3),rate*.96))/2;t=use&~pin&(np.abs(env-yy)>.02)&(ww<1);obs[t]+=(env[t]-yy[t])*.8;ww[t]=np.minimum(.5,ww[t]*1.35)
  xx,zz=smooth(n,P,[ox[:,0],ox[:,1]],wx,3.0,use);X=np.column_stack([np.where(use,xx,g.p[:,0]),np.where(use,yy,gy),np.where(use,zz,g.p[:,1])])
  X[pin]=np.array([[ox[i][0],y[i],ox[i][1]] for i in np.flatnonzero(pin)]).reshape(-1,3)
  s=np.abs(np.diff(X[:,1][np.column_stack([a_,b_])],axis=1)[:,0])/ln;gone=~use[a_]|~use[b_];s[gone]=0;t=use&op&~free&~pin&~near;d=X[t,1]-gy[t]
  live=set(np.concatenate([np.array(r['out']+r['back'])%g.n for r in D['runs'] if r['m']==m]).astype(int).tolist());lv=np.array(sorted(live));run=s[lv][ln[lv]>1]
  miss=[lo[k]-X[k,1] for k in lo if use[k]];print(m,'turns',turn,'nodes',use.sum(),'pinned',pin.sum(),'over the ground',np.percentile(d,[0,1,10,50,90,99,100]).round(2),'grade on routes p50 p99 max',np.percentile(run,[50,99,100]).round(4),'anywhere',round(s.max(),3),'bridge short by',round(max(miss),2) if miss else '-',len(miss),'deck over by',round(max([X[k,1]-hi[k] for k in hi if use[k]] or [0]),2))
  for i in lv[np.argsort(-s[lv])[:4]]:print('   steep',round(s[i],3),X[g.a[i]].round(1),g.e[i][2:5],pin[g.a[i]])
  t2=np.flatnonzero(t)
  for i in t2[np.argsort(d)[:400:40]]:print('   low',round(X[i,1]-gy[i],1),X[i].round(),'live' if any(j%g.n in live for j in g.out[i]) else '')
  for i in t2[np.argsort(-d)[:400:40]]:print('   high',round(X[i,1]-gy[i],1),X[i].round(),'live' if any(j%g.n in live for j in g.out[i]) else '')
  for k in sorted((k for k in lo if use[k]),key=lambda k:X[k,1]-lo[k])[:3]:print('   short',round(lo[k]-X[k,1],2),X[k].round(),lo[k])
  for i,v,x,b in spans:
   yb=(X[g.a[i],1]+X[g.b[i],1])/2;c=L[b];q=c.project(sh.Point(x))
   if use[g.a[i]] and v>yb+.05:
    t=np.array(sh.get_coordinates(c.interpolate([max(0,q-4),min(c.length,q+4)])));t=t[1]-t[0];digs.append([*x,*(t/np.hypot(*t)),HALFROAD[CLASS.get(rows[b][0],1)]+2.2,yb-UNDER['road'],v-yb])
  solved.append((m,g,X[:,1],sh.STRtree(seg[ids]),ids));out[m]=dict(X=X,gy=gy,use=use,pin=pin,near=near,live=live,cross=cross,br=br,tu=tu)
 print(len(digs),'roads to lower, by',np.percentile([d[-1] for d in digs],[50,90,100]).round(2));pickle.dump(dict(net=out,runs=D['runs'],G=G,digs=digs),open(RAIL/'net.pkl','wb'))
if __name__=='__main__':main()
