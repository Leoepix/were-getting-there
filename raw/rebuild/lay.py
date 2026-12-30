"""Lay out the two edges of every road ribbon so that pieces share them.

A centerline map brings a ramp to the middle of the road it leaves, and jumps
from one width to the next where a lane is added. Drawn as it stands, that is
a deck with steps, notches and railings across it. Here a width changes over a
taper, and the arms of a fork stand side by side: the ramp keeps clear of the
through lanes until its own line has drawn far enough away, and the road before
the fork widens by a lane. Metres; x east, z south, so "right" of a direction
(dx, dz) is (-dz, dx)."""
import math
from collections import defaultdict
import numpy as np
TAPER=45;WALK=260
smooth=lambda t:(lambda t:t*t*(3-2*t))(min(1,max(0,t)))
def lay(pos,edges,fixed={}):
 """pos: node -> (x, z). edges: (a, b, width at a, width at b). fixed: node ->
 (left, right) as seen along the edge that owns it. Returns for each edge
 [(left, right, middle of the nominal lanes) at a, the same at b]."""
 at=defaultdict(list)
 for i,(a,b,*_) in enumerate(edges):at[a].append((i,0));at[b].append((i,1))
 # Per edge end: width, and offset to the right of a->b.
 W=[[e[2],e[3]] for e in edges];O=[[0.,0.] for _ in edges];M=[[0.,0.] for _ in edges]
 length=lambda i:math.dist(pos[edges[i][0]],pos[edges[i][1]])
 def out(i,end):
  a,b=edges[i][:2];p,q=(pos[a],pos[b]) if end==0 else (pos[b],pos[a]);L=math.dist(p,q) or 1
  return (q[0]-p[0])/L,(q[1]-p[1])/L
 def walk(i,end,limit=WALK):
  """(edge, end nearer the start, distance there, distance beyond)"""
  s=0;seen=set();r=[]
  while s<limit and i not in seen:
   seen.add(i);L=length(i);r.append((i,end,s,s+L));s+=L;n=edges[i][1-end]
   nxt=[e for e in at[n] if e[0]!=i]
   if len(nxt)!=1 or n in fixed:break
   i,end=nxt[0]
  return r
 def along(path,s):
  for i,end,p,q in path:
   if s<=q or (i,end,p,q)==path[-1]:
    f=min(1,max(0,(s-p)/((q-p) or 1)));a,b=edges[i][:2]
    if end:a,b=b,a
    return pos[a][0]+(pos[b][0]-pos[a][0])*f,pos[a][1]+(pos[b][1]-pos[a][1])*f
 # Spread a change of width over a taper on both sides of it.
 jumps=[]
 for n,es in at.items():
  if len(es)==2 and n not in fixed:
   (i,p),(j,q)=es;a,b=edges[i][2+p],edges[j][2+q]
   if abs(a-b)>.05:jumps.append((es,(a+b)/2))
 dW=defaultdict(float)
 for es,mean in jumps:
  for i,end in es:
   path=walk(i,end);T=min(TAPER,path[-1][3]);own=edges[i][2+end]
   for k,e,p,q in path:
    if p<T:dW[k,e]+=(mean-own)*(1-smooth(p/T))
    if q<T:dW[k,1-e]+=(mean-own)*(1-smooth(q/T))
 forks=[]
 for n,es in at.items():
  if not 3<=len(es)<=5 or n in fixed:continue
  d=[out(*e) for e in es]
  # Split the arms into the two directions of travel through the node.
  best=min(((sum(d[i][k]*d[j][k] for k in (0,1)),i,j) for i in range(len(es)) for j in range(i)))
  if best[0]>-.8:continue
  ax=d[best[1]][0]-d[best[2]][0],d[best[1]][1]-d[best[2]][1];l=math.hypot(*ax);ax=ax[0]/l,ax[1]/l
  c=[v[0]*ax[0]+v[1]*ax[1] for v in d]
  if min(abs(v) for v in c)<.7:continue
  forks.append((n,ax,[[e for e,v in zip(es,c) if v>0],[e for e,v in zip(es,c) if v<0]]))
 joint={}
 for n,ax,sides in forks:
  paths=[[walk(*e) for e in s] for s in sides];right=(-ax[1],ax[0]);p0=pos[n]
  def lateral(path,s):
   x,z=along(path,s);return (x-p0[0])*right[0]+(z-p0[1])*right[1]
  for k in (0,1):
   o=sorted(range(len(sides[k])),key=lambda i:lateral(paths[k][i],min(45,paths[k][i][-1][3])));sides[k]=[sides[k][i] for i in o];paths[k]=[paths[k][i] for i in o]
  nominal=lambda e:edges[e[0]][2+e[1]]
  sums=[sum(map(nominal,s)) for s in sides];big=0 if (len(sides[0]),sums[0])>=(len(sides[1]),sums[1]) else 1
  small=1-big;want=max(sums) if abs(sums[0]-sums[1])>1.7 else sums[small]
  if sums[small]>sums[big]:want=sums[small]
  centre=0
  if len(sides[small])==1 and sums[big]-sums[small]>1.7:
   # The through road stays on its line and the ramp comes outside it.
   w=[nominal(e) for e in sides[big]];dirs=[out(*e) for e in sides[big]];t=out(*sides[small][0])
   main=max(range(len(w)),key=lambda i:w[i]-6*(1+dirs[i][0]*t[0]+dirs[i][1]*t[1])*8)
   if w[main]>=.75*sums[small]:centre=sum(w)/2-sum(w[:main])-w[main]/2
  joint[n]=ax,centre,want
  for k in (0,1):
   scale=want/sums[k];x=centre-want/2;target=[]
   for e in sides[k]:v=nominal(e)*scale;target.append((x+v/2,v));x+=v
   sgn=1 if k==0 else -1 # right of ax is right of an arm that leaves along ax
   order=list(zip(sides[k],paths[k],target))
   if len(order)==1:
    (i,end),path,(c,v)=order[0];T=min(max(TAPER,abs(v-nominal((i,end)))*14),path[-1][3])
    for q,e,a,b in path:
     f=1 if (e==0) else -1
     for near,s in ((e,a),(1-e,b)):
      if s>=T:continue
      r=1-smooth(s/T);dW[q,near]+=(v-nominal((i,end)))*r;O[q][near]+=c*sgn*f*r
   else:
    # Push neighbours apart as long as their own lines leave too little room.
    ss=np.arange(0,max(p[-1][3] for p in paths[k])+2,2.);shift=np.zeros((len(order),len(ss)))
    for si,s in enumerate(ss):
     at_=[along(p,min(s,p[-1][3])) for _,p,_ in order]
     h=along(order[0][1],s+3);g=along(order[0][1],max(0,s-3));l=math.hypot(h[0]-g[0],h[1]-g[1]) or 1;nx,nz=-(h[1]-g[1])/l*sgn,(h[0]-g[0])/l*sgn
     lat=[(q[0]-at_[0][0])*nx+(q[1]-at_[0][1])*nz for q in at_]
     gap=[math.hypot(q[0]-at_[0][0],q[1]-at_[0][1]) for q in at_]
     lat=[math.copysign(g_,l_) if s>12 else l_ for g_,l_ in zip(gap,lat)]
     c0=[t[0] for _,_,t in order]
     room=[max(0,1-max(0,lat[i+1]-lat[i])/(c0[i+1]-c0[i])) for i in range(len(order)-1)]
     k_=max(room) if room else 0
     for i in range(len(order)):shift[i,si]=c0[i]*k_
    shift=np.minimum.accumulate(np.abs(shift),1)*np.sign(shift[:,:1])
    for (e0,path,(c,v)),row in zip(order,shift):
     for q,e,a,b in path:
      f=1 if e==0 else -1
      for near,s in ((e,a),(1-e,b)):
       fade=1-smooth((s-path[-1][3]*.55)/(path[-1][3]*.45+1e-9)) if path[-1][3]<WALK else 1-smooth((s-180)/60)
       o=float(np.interp(s,ss,row))*fade*sgn*f;O[q][near]+=o;M[q][near]+=o
       dW[q,near]+=(v-nominal(e0))*(1-smooth(s/min(TAPER,path[-1][3])))
 for (i,e),d in dW.items():W[i][e]=max(2.4,W[i][e]+d)
 res=[[None,None] for _ in edges]
 for n,es in at.items():
  p=pos[n]
  if n in joint:ax=joint[n][0]
  for i,end in es:
   d=out(i,end);f=(d[0],d[1]) if end==0 else (-d[0],-d[1]) # along a->b
   if n in fixed:
    l,r=fixed[n];m=((l[0]+r[0])/2,(l[1]+r[1])/2)
    if (r[0]-l[0])*-f[1]+(r[1]-l[1])*f[0]<0:l,r=r,l
    res[i][end]=(l,r,m);continue
   k=1
   if n in joint:
    v=ax if f[0]*ax[0]+f[1]*ax[1]>0 else (-ax[0],-ax[1])
   elif len(es)==2:
    j,e2=next(e for e in es if e[0]!=i);g=out(j,e2);v=(f[0]-g[0],f[1]-g[1]) if end==0 else (f[0]+g[0],f[1]+g[1]);l=math.hypot(*v)
    if l<1.1:v=f
    else:v=v[0]/l,v[1]/l;k=min(1.35,1/max(.3,v[0]*f[0]+v[1]*f[1]))
   else:v=f
   N=-v[1]*k,v[0]*k;o,w,m=O[i][end],W[i][end],M[i][end];q=lambda u:(p[0]+N[0]*u,p[1]+N[1]*u)
   res[i][end]=(q(o-w/2),q(o+w/2),q(m))
 # Two samples closer together than their bend is wide would fold over.
 for i,(a,b,*_) in enumerate(edges):
  d=pos[b][0]-pos[a][0],pos[b][1]-pos[a][1]
  for s in (0,1):
   u=res[i][1][s][0]-res[i][0][s][0],res[i][1][s][1]-res[i][0][s][1]
   if u[0]*d[0]+u[1]*d[1]<0:
    mid=tuple((res[i][0][s][c]+res[i][1][s][c])/2 for c in (0,1))
    for n,end in ((a,0),(b,1)):
     if n in joint or n in fixed:continue
     old=res[i][end][s]
     for j,e in at[n]:
      res[j][e]=tuple(mid if t<2 and math.dist(v,old)<.02 else v for t,v in enumerate(res[j][e]))
 return res
