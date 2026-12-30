"""Where each service really stops: its mapped platform, not the feed's street pin."""
import gzip,json
import numpy as np,shapely as sh
from graph import root
PLAT=[(n,sh.LineString(c) if t=='LineString' else sh.Polygon(c[0] if isinstance(c[0][0],list) else c) if t=='Polygon' else None,lv) for n,t,c,lv in json.load(gzip.open(root/'raw/rails.json.gz'))['platform'] if len(c)]
PLAT=[p for p in PLAT if p[1] is not None and p[1].length>12]
TREE=sh.STRtree([p[1] for p in PLAT])
def along(P,L,q):
 """Station and offset (right positive) of point q on polyline P."""
 a,b=P[:-1],P[1:];d=b-a;l=(d**2).sum(1);f=np.clip(((q-a)*d).sum(1)/np.maximum(l,1e-9),0,1);r=q-(a+d*f[:,None]);k=(r**2).sum(1).argmin()
 t=d[k]/np.sqrt(l[k]);return L[k]+f[k]*np.sqrt(l[k]),float(r[k]@(-t[1],t[0]))
def stops(P,halts,tunnel=None):
 """[(name, s, platform or None)] in running order. Platform: (index, from, to, offset)."""
 L=np.r_[0,np.hypot(*np.diff(P,axis=0).T).cumsum()];out=[];C=[]
 # Every pass of the path by a stop is a candidate; pick the closest ones that keep the order.
 for name,x,z in halts:
  d=np.hypot(*(P-np.array([x,z])).T);ok=np.flatnonzero(d<130);c=[]
  if len(ok):
   for grp in np.split(ok,np.flatnonzero(np.diff(L[ok])>60)+1):
    m=grp[d[grp]<d[grp].min()+.5];c.append((float(L[m[0]]),float(d[m[0]])));far=grp[abs(L[grp]-c[-1][0])>150]
    if len(far):k=far[d[far].argmin()];c.append((float(L[k]),float(d[k])))
  C.append(sorted(c))
 best={-1:(0.,None,-99.)};order=[]
 state=[(0.,-99.,None)]
 for i,c in enumerate(C):
  new=[(q[0]+220,q[1],('skip',q)) for q in state]
  for s,d in c:
   p=min((q for q in state if q[1]<s-8),key=lambda q:q[0],default=None)
   if p:new.append((p[0]+d,s,(i,p)))
  # Keep the frontier: cheaper only counts if it leaves more of the path to come.
  new.sort(key=lambda q:(q[0],q[1]));state=[];low=1e9
  for q in new:
   if q[1]<low:state.append(q);low=q[1]
 q=min(state,key=lambda q:q[0]);pick=[]
 while q[2]:
  if q[2][0]!='skip':pick.append((q[2][0],q[1]))
  q=q[2][1]
 for i,s0 in pick[::-1]:
  name=halts[i][0];best=None
  w=(L>s0-190)&(L<s0+190);W=P[w];LW=L[w]
  if len(W)<2:continue
  for k in TREE.query(sh.LineString(W).buffer(13)):
   g=PLAT[k][1];pts=sh.get_coordinates(g.segmentize(12));sv=np.array([along(W,LW,p) for p in pts]);near=abs(sv[:,1])<14
   if near.sum()<2:continue
   a,b=sv[near,0].min(),sv[near,0].max();v=float(np.median(sv[near,1]));m=(a+b)/2
   if b-a<14 or abs(v)<1.2:continue
   score=abs(m-s0)+4*abs(abs(v)-3)
   if abs(m-s0)<170 and(best is None or score<best[0]):best=(score,int(k),a,b,v)
  s=(best[2]+best[3])/2 if best else s0;out.append((name,float(s),best[1:] if best else None))
 # A platform belongs to the stop nearest to it.
 for i in range(len(out)):
  for j in range(i):
   a,b=out[i],out[j]
   if a[2] and b[2] and a[2][0]==b[2][0] and a[0]!=b[0] and a[1]-b[1]<90:
    at=[next((c[0][0] for (n,_,_),c in zip(halts,C) if n==v[0] and c),v[1]) for v in(a,b)]
    if abs(at[0]-at[1])>60:
     k=i if abs(at[0]-a[1])>abs(at[1]-b[1]) else j;out[k]=(out[k][0],at[0] if k==i else at[1],None)
 return out
def run_stops(g,run,xy):
 """Every stop of one run in order: (name, metres along the run, platform)."""
 e=np.array(run['e']);nodes=np.r_[g.a[e[0]],g.b[e]];P=xy[nodes];L=np.r_[0,np.hypot(*np.diff(P,axis=0).T).cumsum()]
 cut=[0,*([run['split']] if 'split' in run else []),len(nodes)-1];out=[]
 for hs,a,b in zip(run['halts'],cut,cut[1:]):
  # Look a little past the turn: the last platform may lie on the loop.
  a2,b2=(a,min(len(nodes)-1,b+20)) if a==0 else (max(0,a-20),b)
  for n,s,p in stops(P[a2:b2+1],hs):
   s+=L[a2]
   if p:p=(p[0],p[1]+L[a2],p[2]+L[a2],p[3])
   if out and s-out[-1][1]<(60 if p is None else 100) and (out[-1][0].split(' - ')[0]==n.split(' - ')[0] or s-out[-1][1]<25):
    if p and not out[-1][2]:out[-1]=(n,s,p)
    continue
   out.append((n,s,p))
 return nodes,P,L,out
