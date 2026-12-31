"""Which of the heights that busheights.cjs found at a point is the one a bus
drives at: of all the ways up and down along its route, the one that climbs and
drops least. Buses that share a piece of street vote.

python busheights.py <scratch> heights0.json [heights1.json ...]  ->  <scratch>/heights.json, for buspack.py"""
import collections,json,sys
from pathlib import Path
import numpy as np
from graph import root,unpack
dest=Path(sys.argv[1]);D=unpack(root/'map/buses.bin');X=np.cumsum(D['x'])/10;Z=np.cumsum(D['z'])/10;first=np.r_[0,np.cumsum(D['p'])];H={}
for f in sys.argv[2:]:
 for i,c in json.load(open(f)):
  if c:H[i]=c
votes=collections.defaultdict(collections.Counter);jumps=[]
for id,_,runs in D['route']:
 for keys,off,_ in runs:
  I=[i for k in keys for i in range(first[k],first[k+1]) if i in H]
  if not I:continue
  # cost of each choice, and which choice before it that came from
  C=np.array([.15*(1-q[1]) for q in H[I[0]]]);back=[]
  for a,b in zip(I,I[1:]):
   ds=float(np.hypot(X[a]-X[b],Z[a]-Z[b]));A=np.array([q[0] for q in H[a]]);B=np.array([q[0] for q in H[b]]);T=C[:,None]+np.maximum(0,np.abs(A[:,None]-B[None])-.08*ds-.05);w=T.argmin(0);back.append(w)
   C=T[w,range(len(B))]+np.array([.15*(1-q[1])*(len(H[b])>1) for q in H[b]])
  j=int(C.argmin());votes[I[-1]][j]+=1
  for a,w in zip(I[-2::-1],back[::-1]):j=int(w[j]);votes[a][j]+=1
y=np.full(len(X),np.nan)
for i,c in H.items():y[i]=c[votes[i].most_common(1)[0][0] if i in votes else 0][0]
none=int(np.isnan(y).sum())
for id,_,runs in D['route']:
 for keys,off,_ in runs:
  I=np.concatenate([np.arange(first[k],first[k+1]) for k in keys]);S=np.r_[0,np.cumsum(np.hypot(np.diff(X[I]),np.diff(Z[I])))];v=y[I];ok=~np.isnan(v)
  if ok.any() and not ok.all():y[I]=np.where(ok,v,np.interp(S,S[ok],v[ok]));v=y[I]
  if ok.any():
   d=np.diff(v);s=np.diff(S)
   # Where the route changes between a road and the one under it, or a road has a step: an even slope instead.
   for k in np.flatnonzero(np.abs(d)>.14*s+.45):
    w=max(12,abs(d[k])*5);a,b=max(0,np.searchsorted(S,S[k]-w)-1),min(len(S)-1,np.searchsorted(S,S[k+1]+w));v[a:b+1]=np.interp(S[a:b+1],S[[a,b]],v[[a,b]]);y[I[a:b+1]]=v[a:b+1];jumps.append((round(float(abs(d[k])),1),id,round(float(X[I[k]])),round(float(Z[I[k]]))))
left=int(np.isnan(y).sum());y=np.nan_to_num(y)
json.dump(np.round(y*100).astype(int).tolist(),open(dest/'heights.json','w'));seen={}
for j in sorted(jumps,reverse=True):seen.setdefault((j[2]//40,j[3]//40),j)
print(len(y),'points',none,'without a height',left,'of them left at 0;',len(seen),'places where that needed evening out, from how high:');print(*list(seen.values())[:40],sep='\n')
