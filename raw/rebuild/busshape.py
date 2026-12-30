"""Second half of buslanes.py: cuts every round trip into shared pieces and
bends the corners.  python busshape.py <scratch>  ->  <scratch>/pieces.json"""
import json,math,sys,time
from collections import defaultdict
from pathlib import Path
import numpy as np,shapely as sh
from buslanes import *
dest=Path(sys.argv[1]);J=json.load(open(dest/'chains.json'));O={int(k):np.array(v) for k,v in J['O'].items()};chains=J['chains']
pieces=[];ids={}      # piece: {'p':[[x,z],...], 'e':[edges] or None}
joint=[]              # (piece index, start polyline)
def raw(x):
 return np.array(E[x[1]][2] if x[0]=='e' else x[1],float)
def size(x):
 g=raw(x);return float(np.hypot(*np.diff(g,axis=0).T).sum()) if len(g)>1 else 0.
def resample(P,step=1.):
 P=P[np.r_[True,np.hypot(*np.diff(P,axis=0).T)>.02]]
 if len(P)<2:return P
 s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=max(2,int(math.ceil(s[-1]/step))+1);t=np.linspace(0,s[-1],n);return np.c_[np.interp(t,s,P[:,0]),np.interp(t,s,P[:,1])]
def sub(P,a,b):
 L=sh.LineString(P);return sh.get_coordinates(sh.ops.substring(L,a,b))
import shapely.ops
off={}
def side(x):
 """the driven line of a whole block"""
 k=json.dumps(x)
 if k not in off:
  g=raw(x)
  if x[0]=='e':off[k]=O[x[1]]
  else:
   q=resample(g,3.) if len(g)>1 else g
   for _ in range(6):
    if len(q)>2:q[1:-1]=q[1:-1]*.5+(q[:-2]+q[2:])*.25
   off[k]=q
 return off[k]
def meet(P,Q):
 """join two offset blocks at the crossing of their lines"""
 if len(P)<2 or len(Q)<2:return np.vstack([P,Q])
 a,b=P[-2],P[-1];c,d=Q[0],Q[1];u=b-a;v=d-c;det=u[0]*v[1]-u[1]*v[0]
 if abs(det)>.25*np.hypot(*u)*np.hypot(*v):
  t=((c-a)[0]*v[1]-(c-a)[1]*v[0])/det;s=((c-a)[0]*u[1]-(c-a)[1]*u[0])/det;X=a+u*t
  if np.hypot(*(X-b))<22 and np.hypot(*(X-c))<22 and t>0 and s<1:return np.vstack([P[:-1],X,Q[1:]])
 return np.vstack([P,Q])
def turn(x,y):
 a,b=raw(x),raw(y)
 if len(a)<2 or len(b)<2:return 0
 u=a[-1]-a[-2];v=b[1]-b[0];return ang(math.atan2(v[1],v[0])-math.atan2(u[1],u[0]))
def trim(x,h):return (TURN if h>.5 else BEND)
routes={}
for id,ch in chains.items():
 ch=[tuple(x) if x[0]=='e' else ('f',tuple(map(tuple,x[1]))) for x in ch]
 ins=[all(inside(p) for p in (raw(x)[0],raw(x)[-1],raw(x)[len(raw(x))//2])) for x in ch]
 # Long free lines are cut at the edge of the city before anything else.
 seq=[]
 for x in ch:
  if x[0]=='f' and size(x)>150:
   g=resample(raw(x),12.);w=[inside(p) for p in g];i=0
   while i<len(g):
    j=i
    while j<len(g) and w[j]==w[i]:j+=1
    q=g[max(0,i-1):j]
    if len(q)>1:seq.append((('f',tuple(map(tuple,q.round(2)))),w[i]))
    i=j
  else:seq.append((x,all(inside(p) for p in raw(x)[[0,-1]])))
 if not any(w for _,w in seq):continue
 # Drop what lies outside, but for a run-out along the road.
 n=len(seq);k=next((i for i in range(n) if not seq[i][1]),None)
 if k is not None:seq=seq[k:]+seq[:k]
 runs=[];cur=None;i=0
 while i<n:
  j=i
  while j<n and seq[j][1]==seq[i][1]:j+=1
  if seq[i][1]:
   cur=cur or [];cur+=[x for x,_ in seq[i:j]]
  else:
   L=sum(size(x) for x,_ in seq[i:j])
   if L<900 and cur:cur+=[x for x,_ in seq[i:j]]
   else:
    G=np.vstack([raw(x) for x,_ in seq[i:j]]);G=G[np.r_[True,np.hypot(*np.diff(G,axis=0).T)>.05]];T=sh.LineString(G) if len(G)>1 else None
    if cur and T is not None:cur.append(('f',tuple(map(tuple,sh.get_coordinates(sh.ops.substring(T,0,min(OUT,L/3))).round(2)))))
    if cur:runs.append((cur,L))
    cur=None
    if T is not None and j<n:cur=[('f',tuple(map(tuple,sh.get_coordinates(sh.ops.substring(T,max(0,T.length-min(OUT,L/3)),T.length)).round(2))))]
  i=j
 if k is None:runs=[(cur,None)]
 elif cur:
  # the outside stretch the list began with is also where it ends
  L=sum(size(x) for x,w in seq[:next(i for i in range(n) if seq[i][1])]);runs.append((cur,L))
  G=np.vstack([raw(x) for x,w in seq[:next(i for i in range(n) if seq[i][1])]]);
  if len(G)>1:
   T=sh.LineString(G);c=min(OUT,L/3)
   if T.length>1:runs[-1][0].append(('f',tuple(map(tuple,sh.get_coordinates(sh.ops.substring(T,0,c)).round(2)))));
 res=[]
 for cur,L in runs:
  if L is not None and sum(size(x) for x in cur)<500:continue
  ring=L is None;m=len(cur);S=[size(x) for x in cur];h=[turn(cur[i],cur[(i+1)%m]) for i in range(m)]
  need=[trim(cur[i],h[i-1])+trim(cur[i],h[i])+4 for i in range(m)]
  big=[i for i in range(m) if S[i]>need[i]]
  if not big:print('no block',id,m);continue
  out=[];first=big[0] if ring else 0
  def piece(key,make):
   if key not in ids:ids[key]=len(pieces);pieces.append(make())
   return ids[key]
  order=[(first+i)%m for i in range(m)] if ring else list(range(m))
  # body of a block, then the joint to the next long block
  i=0;bigs=set(big);seqs=[]
  while i<len(order):
   a=order[i]
   if a not in bigs:
    j=i
    while j<len(order) and order[j] not in bigs:j+=1
    seqs.append(('s',[order[q] for q in range(i,j)]));i=j;continue
   seqs.append(('b',a));i+=1
  q=len(seqs)
  for r,(t,v) in enumerate(seqs):
   if t=='b':
    x=cur[v];pre=trim(x,h[v-1]) if ring or v else 0;post=trim(x,h[v]) if ring or v<m-1 else 0
    P=side(x);l=float(np.hypot(*np.diff(P,axis=0).T).sum())
    f=l/max(S[v],1e-6)
    out.append(piece(json.dumps([x,pre,post]),lambda:{'p':sub(P,min(pre,l*.45),max(l-post,l*.55)),'x':[x]}))
    nxt=seqs[(r+1)%q] if ring or r<q-1 else None
    if nxt is None:continue
    mid=[] if nxt[0]=='b' else nxt[1];w=nxt[1] if nxt[0]=='b' else (seqs[(r+2)%q][1] if (ring or r<q-2) else None)
    def makeJ():
     A=sub(P,max(l-post,l*.55),l);C=A
     for z in mid:C=meet(C,side(cur[z]))
     if w is not None:
      B=side(cur[w]);lb=float(np.hypot(*np.diff(B,axis=0).T).sum());pb=trim(cur[w],h[w-1]);C=meet(C,sub(B,0,min(pb,lb*.45)))
     return {'p':C,'x':[x,*[cur[z] for z in mid],*([cur[w]] if w is not None else [])],'j':1}
    out.append(piece(json.dumps(['j',x,[cur[z] for z in mid],cur[w] if w is not None else None,post,h[w-1] if w is not None else 0]),makeJ))
   elif r==0 and not ring:
    w=seqs[1][1] if q>1 else None
    if w is None:continue
    def makeS():
     C=side(cur[v[0]])
     for z in v[1:]:C=meet(C,side(cur[z]))
     B=side(cur[w]);lb=float(np.hypot(*np.diff(B,axis=0).T).sum());pb=trim(cur[w],h[w-1]);C=meet(C,sub(B,0,min(pb,lb*.45)));return {'p':C,'x':[cur[z] for z in v]+[cur[w]],'j':1}
    out.append(piece(json.dumps(['s',[cur[z] for z in v],cur[w]]),makeS))
  res.append({'k':out,'off':None if ring else round(L)})
 if res:routes[id]=res
js=[i for i,p in enumerate(pieces) if p.get('j')];print(len(routes),'routes',len(pieces),'pieces',len(js),'joints',round(sum(np.hypot(*np.diff(p['p'],axis=0).T).sum() for p in pieces)/1000),'km')
# Bend all joints together: a stiff line held at both ends that curbs push off.
Q=[resample(pieces[i]['p'],1.) for i in js];N=np.array([len(q) for q in Q]);X=np.vstack(Q);X0=X.copy();st=np.cumsum(N)-N
hold=np.zeros(len(X),bool)
for a,l in zip(st,N):hold[a:a+3]=1;hold[a+l-3:a+l]=1
free=~hold;t0=time.time()
for it in range(240):
 lap=np.zeros_like(X);lap[1:-1]=(X[:-2]+X[2:])/2-X[1:-1]
 step=.9*lap+.0055*(X0-X)
 if it%2 and it<232:
  d,k=KT.query(X[free],distance_upper_bound=1.72,workers=4);b=np.isfinite(d);F=np.flatnonzero(free)[b];v=X[F]-CP[k[b]];step[F]+=v/np.maximum(d[b],.05)[:,None]*(1.72-d[b])[:,None]*.45
 m=np.hypot(*step.T);step*=np.minimum(1,.35/np.maximum(m,1e-9))[:,None];X[free]+=step[free]
print('bent',round(time.time()-t0,1))
for i,a,l in zip(js,st,N):pieces[i]['p']=X[a:a+l]
def radius(P):
 R=resample(P,1.)
 if len(R)<9:return 99
 u=R[4:-4]-R[:-8];v=R[8:]-R[4:-4];a=np.abs((np.arctan2(v[:,1],v[:,0])-np.arctan2(u[:,1],u[:,0])+np.pi)%(2*np.pi)-np.pi);return float(4/max(1e-3,a.max()))
rd=np.array([radius(pieces[i]['p']) for i in js]);print('radius',np.percentile(rd,[0,1,5,10,25,50]).round(1))
D=[];
for i,p in enumerate(pieces):
 R=resample(p['p'],1.);d,_=KT.query(R,distance_upper_bound=3);p['d']=float(d.min());D.append(p['d'])
D=np.array(D);print('clearance <1.3',(D<1.3).sum(),'<1.0',(D<1).sum(),'<.5',(D<.5).sum())
json.dump({'routes':routes,'pieces':[{'p':np.round(p['p'],2).tolist(),'x':p['x'],'j':p.get('j',0),'d':round(min(p['d'],9),2)} for p in pieces]},open(dest/'pieces.json','w'))
