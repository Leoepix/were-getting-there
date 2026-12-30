"""Every mapped railway track as one directed graph, and the path of each
SEPTA and PATCO service over it.

Edges keep the OpenStreetMap way they came from. States are directed edges, so
a train can never reverse or cut a sharp corner at a switch. SEPTA's own route
shapes say which corridor to follow; within it the right-hand track is taken.
"""
import gzip,heapq,json,math
from collections import defaultdict
import numpy as np
from scipy.spatial import cKDTree
from graph import root
# The switches between the express tracks at Walnut-Locust are mapped beside the
# platforms, where every train stopping would stand across them. An estimate:
# they lie just south of the platforms, before the tail tracks.
W0,W1,E0,E1=[-77.74,449.61],[-81.71,474.],[-74.01,450.26],[-77.92,474.2];X0=[(W0[k]+W1[k]+E0[k]+E1[k])/4 for k in(0,1)]
MOVED={1536:lambda P:[*P,W0],1537:lambda P:[E0,*P],1541:lambda P:[W0,W1],1544:lambda P:[E1,E0],1542:lambda P:[W1,X0,E0],1543:lambda P:[W0,X0,E1],1531:lambda P:[W1,P[-1]],1532:lambda P:[P[0],E1]}
class Rails:
 def __init__(s,classes,cut=8.0,apart=0.):
  s.apart=apart
  s.p=[];ids={};E=[];s.names=[]
  def node(q,key):
   if key not in ids:ids[key]=len(s.p);s.p.append(q)
   return ids[key]
  def tag(rules,at):return [v for (a,b),v in rules if a-1e-9<=at<=b+1e-9]
  for w,(cls,name,P,join,flags,levels) in enumerate(json.load(gzip.open(root/'raw/rails.json.gz'))['rail']):
   if cls not in classes:continue
   if w in MOVED:P=MOVED[w](P)
   P=np.array(P);L=np.r_[0,np.hypot(*np.diff(P,axis=0).T).cumsum()]
   # Every joint, every change of structure and every bend is a node.
   # Joints always sit on a vertex; their stated fraction is only roughly planar.
   at={round(float(L[np.abs(L-a*L[-1]).argmin()]),3):('j',k) for a,k in join}
   cuts={round(float(a*L[-1]),3) for r in(flags,levels) for (x,y),_ in r for a in(x,y)}
   stops=sorted({*at,*cuts,*(round(float(v),3) for v in L)});keep=[stops[0]]
   for v in stops[1:]:
    if v-keep[-1]>.02:keep.append(v)
    elif v in at:keep[-1]=v
   for u,v in zip(keep,keep[1:]):
    n=max(1,math.ceil((v-u)/cut));q=np.linspace(u,v,n+1);xy=np.column_stack([np.interp(q,L,P[:,k]) for k in(0,1)])
    f={x for l in tag(flags,(u+v)/2/L[-1]) for x in l};lv=(tag(levels,(u+v)/2/L[-1]) or [0])[-1]
    kind='t' if f&{'is_tunnel'} else 'c' if 'is_covered' in f and not('is_bridge' in f or lv>1) else 'b' if 'is_bridge' in f else ''
    k=[node(xy[a],at.get(b,(w,round(float(b),2)))) for a,b in enumerate([u,*q[1:-1],v])]
    for i,j in zip(k,k[1:]):
     if i!=j:E.append((i,j,kind,lv,name,cls,w))
  s.p=np.array(s.p)
  s.e=E+[(j,i,*r) for i,j,*r in E];s.n=len(E)
  s.a=np.array([e[0] for e in s.e]);s.b=np.array([e[1] for e in s.e])
  s.d=s.p[s.b]-s.p[s.a];s.len=np.hypot(*s.d.T);s.t=s.d/s.len[:,None];s.mid=(s.p[s.a]+s.p[s.b])/2
  s.out=defaultdict(list)
  for i,a in enumerate(s.a):s.out[a].append(i)
  # Is there another track close by on the right?
  tree=cKDTree(s.mid[:s.n]);s.left=np.zeros(len(s.e))
  for i,near in enumerate(tree.query_ball_point(s.mid,13)):
   sides=set()
   for j in near:
    r=s.mid[j]-s.mid[i]
    if j%s.n==i%s.n or abs(s.t[j]@s.t[i])<.97:continue
    side=r@(-s.t[i][1],s.t[i][0])
    if side>2.4 and abs(r@s.t[i])<6 and s.e[j][2]==s.e[i][2] and abs(s.e[j][3]-s.e[i][3])<2:s.left[i]=max(s.left[i],.45 if np.hypot(*r)<6.6 else s.apart);sides.add(round(side/3.6))
   # Of several tracks the outermost is the one for stopping trains.
   if s.apart and s.left[i]:s.left[i]+=.1*(len(sides)-1)
 def route(s,shape,reach=45,bad=lambda e:1.,bend=.86,free=12,lead=60,slack=13,along=.45,start=None,goal=None):
  """Edges of the cheapest path that keeps to a shape."""
  shape=np.asarray(shape,float);keep=np.r_[True,np.hypot(*np.diff(shape,axis=0).T)>.05];shape=shape[keep]
  L=np.r_[0,np.hypot(*np.diff(shape,axis=0).T).cumsum()];S=np.arange(0,L[-1],4.);Q=np.column_stack([np.interp(S,L,shape[:,k]) for k in(0,1)])
  T=np.gradient(Q,axis=0);T/=np.hypot(*T.T)[:,None]+1e-9;tree=cKDTree(Q)
  # Progress along the shape: a path may only move forward.
  d,_=tree.query(s.mid,distance_upper_bound=reach);use=np.flatnonzero(d<reach);info={}
  for i in use:
   # Only the part of the shape that heads this edge's way counts: lines cross themselves.
   k=np.array([j for j in tree.query_ball_point(s.mid[i],reach) if T[j]@s.t[i]>along])
   if len(k):v=np.hypot(*(Q[k]-s.mid[i]).T);d[i]=v.min();k=k[v<d[i]+6]
   if len(k):info[i]=[(S[g[0]],S[g[-1]]) for g in np.split(np.array(sorted(k)),np.flatnonzero(np.diff(sorted(k))>8)+1)]
  first=[i for i in info if any(a<lead for a,_ in info[i]) and (start is None or i in start)]
  best={};heap=[]
  for i in first:
   for r,(a,b) in enumerate(info[i]):
    if a<lead:
     c=a*3+d[i]*2+(30 if s.left[i]>.4 else 0);best[i,r]=(c,None);heapq.heappush(heap,(c,i,r))
  done=None;far=(-1,None)
  while heap:
   c,i,r=heapq.heappop(heap)
   if c>best[i,r][0]:continue
   at=info[i][r][1]
   if at>far[0]:far=(at,(i,r))
   if i in goal if goal else at>L[-1]-30:done=(i,r);break
   for j in s.out[s.b[i]]:
    if j not in info or s.t[i]@s.t[j]<bend:continue
    for q,(a,b) in enumerate(info[j]):
     if b<info[i][r][0]-slack or a>info[i][r][1]+3*slack:continue
     w=s.len[j]*(1+min(4,(max(0,d[j]-free)/8)**2)+s.left[j])*bad(s.e[j])+(1-s.t[i]@s.t[j])*60
     if c+w<best.get((j,q),(9e9,))[0]:best[j,q]=(c+w,(i,r));heapq.heappush(heap,(c+w,j,q))
  k=done or far[1];out=[]
  while k:out.append(k[0]);k=best[k][1]
  return out[::-1],far[0]/L[-1],float(np.max(d[out])) if out else None
 def link(s,a,b,bend=.15,most=1500):
  """Shortest way on from the end of edge a to the start of edge b, without reversing."""
  best={a:(0,None)};heap=[(0,a)]
  while heap:
   c,i=heapq.heappop(heap)
   if c>best[i][0]:continue
   if i==b:
    out=[]
    while i is not None:out.append(i);i=best[i][1]
    return out[::-1][1:-1]
   for j in s.out[s.b[i]]:
    if s.t[i]@s.t[j]<bend:continue
    w=c+s.len[j]
    if w<most and w<best.get(j,(9e9,))[0]:best[j]=(w,i);heapq.heappush(heap,(w,j))
  return None
