"""Which streets every SEPTA bus route really drives on. Each direction of each
route in raw/gtfs8.json is laid over the city's street centerlines
(map/network.bin, and busnet.py's past the city line) with a hidden Markov model that knows one-way streets, so a
bus never runs against traffic or jumps to a parallel street. Where the feed
leaves the mapped streets (terminal loops, shopping centers) its own line is
kept. The end of one direction is joined to the start of the other by the
shortest legal way.

python busmatch.py <scratch>  ->  <scratch>/match.json"""
import json,math,sys,heapq,os
from collections import defaultdict
from multiprocessing import Pool
from pathlib import Path
import numpy as np,shapely as sh
from graph import root,unpack
STEP=18;NEAR=48;FREE=26
BAD={'TRL','PATH','WALK'} # and the lines that only draw the city limit
feed={k:v for k,v in json.load(open(root/'raw/gtfs8.json')).items() if v['type'] in('3','11') and v['d']}
# The city codes these two stretches of I-76 at Girard Avenue backward.
TURNED={13146,12398}
E=[];out=defaultdict(list);pos={}
for r in unpack(root/'map/network.bin')['street']:
 i,name,a,b,way,kind,g=r
 if len(g)<2 or kind in BAD or name=='CITY BOUNDARY':continue
 g=[p for k,p in enumerate(g) if not k or p!=g[k-1]]
 if len(g)<2:continue
 if i in TURNED:way={'TF':'FT','FT':'TF'}[way]
 L=sh.LineString(g).length
 if L<.05:continue
 pos.setdefault(a,g[0]);pos.setdefault(b,g[-1])
 for d in(0,1):
  if way==('TF','FT')[d]:continue
  if d:e=(b,a,g[::-1])
  else:e=(a,b,g)
  out[e[0]].append(len(E));E.append((*e,L,i,name,d))
# Past the city line: busnet.py. Their ids start at a million, their kind is WIDE's or a road class.
CLASS={}
_o=Path(sys.argv[1] if len(sys.argv)>1 else '.')/'outer.json'
if _o.exists():
 for k,(name,c,a,b,one,g) in enumerate(json.load(open(_o))):
  g=[p for q,p in enumerate(g) if not q or p!=g[q-1]]
  if len(g)<2:continue
  L=sh.LineString(g).length
  if L<.05:continue
  i=1000000+k;CLASS[i]=c;kind='EXPY' if c=='motorway' or c=='trunk' and one else 'ST'
  for d in range(1 if one else 2):
   e=(b,a,g[::-1]) if d else (a,b,g);out[e[0]].append(len(E));E.append((*e,L,i,kind,d))
lines=np.array([sh.LineString(e[2]) for e in E]);tree=sh.STRtree(lines);LEN=np.array([e[3] for e in E])
head=lambda e,s:(lambda p,q:math.atan2(q.y-p.y,q.x-p.x))(lines[e].interpolate(max(0,s-4)),lines[e].interpolate(min(E[e][3],s+4)))
ang=lambda a:abs(math.atan2(math.sin(a),math.cos(a)))
exp=lambda e:'EXPY' in E[e][5]
cache={}
def reach(e,far=260):
 """edges reachable from the end of e: {edge: (metres from the end of e to its start, edge before)}"""
 if e in cache:return cache[e]
 best={};todo=[(0,e,None)]
 while todo:
  d,x,prev=heapq.heappop(todo)
  if x in best and best[x][0]<=d:continue
  if prev is not None:best[x]=(d,prev)
  end=d+(LEN[x] if prev is not None else 0)
  if end>far:continue
  for y in out[E[x][1]]:
   if E[y][4]==E[x][4]:continue # no turning round in the street
   h=ang(head(y,0)-head(x,LEN[x]))
   heapq.heappush(todo,(end+(25 if h>2.4 else 0),y,x))
 cache[e]=best;return best
def back(e,x):
 way=[x];
 while cache[e][way[-1]][1]!=e:way.append(cache[e][way[-1]][1])
 return way[::-1]
def match(p):
 """[[edge, from, to] | ['free', points]] along one feed line"""
 L=sh.LineString(p);n=max(2,math.ceil(L.length/STEP));S=np.linspace(0,L.length,n+1)
 pts=sh.line_interpolate_point(L,S);X=sh.get_coordinates(pts)
 A=sh.get_coordinates(sh.line_interpolate_point(L,np.maximum(0,S-9)));B=sh.get_coordinates(sh.line_interpolate_point(L,np.minimum(L.length,S+9)))
 H=np.arctan2(B[:,1]-A[:,1],B[:,0]-A[:,0])
 I,J=tree.query(pts,predicate='dwithin',distance=NEAR);C=[[] for _ in S]
 at=sh.line_locate_point(lines[J],pts[I]);D=sh.distance(lines[J],pts[I])
 for i,j,s,d in zip(I,J,at,D):
  a=ang(head(j,s)-H[i])
  if a<1.0:C[i].append((int(j),float(s),(d/10)**2+(a/.35)**2*.6))
 score=[];ptr=[]
 for i in range(len(S)):
  now={};pr={};gap=S[i]-S[i-1] if i else 0
  cand=C[i]+[(-1,0.,(FREE/7)**2)]
  for k,(e,s,c) in enumerate(cand):
   if not i:now[k]=c+(0 if e>=0 else 3);continue
   b=1e18;w=None
   for m,(f,t,_) in enumerate(C[i-1]+[(-1,0.,0)]):
    v=score[-1].get(m)
    if v is None:continue
    if e<0 or f<0:u=v+(0 if e==f else 9)
    else:
     if e==f and s>=t-3:r=max(0,s-t)
     else:
      q=reach(f).get(e)
      if not q:continue
      r=LEN[f]-t+q[0]+s
     u=v+abs(r-gap)/4+(0 if e==f else .15)
    if u<b:b=u;w=m
   if w is not None:now[k]=b+c;pr[k]=w
  score.append(now);ptr.append(pr)
 k=min(score[-1],key=score[-1].get);way=[]
 for i in range(len(S)-1,-1,-1):
  way.append((C[i]+[(-1,0.,0)])[k]);k=ptr[i].get(k)
 way.reverse();res=[]
 for i,(e,s,_) in enumerate(way):
  if e<0:
   if res and res[-1][0]=='free':res[-1][1].append(X[i].round(2).tolist())
   else:res.append(['free',[X[i].round(2).tolist()]])
   continue
  if res and res[-1][0]!='free':
   f=res[-1][0]
   if f==e and s>=res[-1][2]-3:res[-1][2]=max(res[-1][2],s);continue
   reach(f);res[-1][2]=float(LEN[f])
   for x in back(f,e)[:-1]:res.append([x,0.,float(LEN[x])])
   res.append([e,0.,s])
  else:res.append([e,s,s])
 return res
def repair(m,L):
 """A hop over a few metres that no street joins is mostly the feed's line
 straying to the other carriageway. Drive past it where a legal way exists."""
 size=lambda x:x[2]-x[1] if x[0]!='free' else sh.LineString(x[1]).length if len(x[1])>1 else 0
 i=0
 while i<len(m):
  if m[i][0]!='free' or size(m[i])>90 or not i or i==len(m)-1:i+=1;continue
  best=None
  for a in range(max(0,i-6),i):
   if m[a][0]=='free':continue
   for b in range(i+1,min(len(m),i+9)):
    if m[b][0]=='free':continue
    e,f=m[a][0],m[b][0]
    was=sum(size(x) for x in m[a+1:b])+LEN[e]-m[a][2]+m[b][1]
    if e==f:r=0 if b>a and m[b][2]>=m[a][1] else None
    else:
     q=far(e).get(f);r=None if not q else q[0]
    if r is None or r>was*1.2+45+(400 if exp(e) and exp(f) else 0) or r<was*.7-60:continue
    c=(b-a)*30+abs(r-was)
    if e!=f:
     q=[m[a][0],*chain(e,f),f] if b-a<3 else [*chain(e,f)]
     c+=sum(float(LEN[x])*(.12 if exp(x) and 'RAMP' not in E[x][5] else 1) for x in q if sh.distance(L,lines[x].interpolate(.5,normalized=True))>30)
    if c>330:continue
    if best is None or c<best[0]:best=c,a,b
  if not best:i+=1;continue
  _,a,b=best;e,f=m[a][0],m[b][0]
  if e==f:m[a:b+1]=[[e,m[a][1],m[b][2]]]
  else:m[a:b+1]=[[e,m[a][1],float(LEN[e])],*[[x,0.,float(LEN[x])] for x in chain(e,f)],[f,0.,m[b][2]]]
  i=a
 return m
wide={}
def far(e):
 if e not in wide:
  old=cache.pop(e,None);wide[e]=reach(e,2200)
  cache.pop(e)
  if old:cache[e]=old
 return wide[e]
def chain(e,f):
 way=[];x=wide[e][f][1]
 while x!=e:way.append(x);x=wide[e][x][1]
 return way[::-1]
def link(e,s,f,t,cap=4500):
 """shortest legal way from s on edge e to t on edge f"""
 if e==f and t>=s:return []
 best={};todo=[(0,e,None)]
 while todo:
  d,x,prev=heapq.heappop(todo)
  if x in best:continue
  if prev is not None or x!=e:best[x]=prev
  if x==f and prev is not None:
   way=[x]
   while best[way[-1]]!=e or len(way)<1:way.append(best[way[-1]])
   return way[::-1]
  if d>cap:return None
  for y in out[E[x][1]]:
   if E[y][4]==E[x][4]:c=400
   else:c=0
   if exp(y):c+=800
   if y not in best:heapq.heappush(todo,(d+LEN[y]+c+20,y,x))
 return None
def one(id):
 r={}
 for d,v in feed[id]['d'].items():
  p=np.array(v['p']).reshape(-1,2)/.3;p=p[np.r_[True,np.hypot(*np.diff(p,axis=0).T)>.3]]
  r[d]=repair(match(p),sh.LineString(p))
 return id,r
if __name__=='__main__':
 dest=Path(sys.argv[1]);only=sys.argv[2:]
 with Pool(4) as pool:res=dict(pool.imap_unordered(one,only or sorted(feed,key=lambda k:-len(str(feed[k]['d'])))))
 json.dump({'route':res,'edge':[[e[4],e[6]] for e in E]},open(dest/'match.json','w'))
 for id in sorted(res)[:]:
  for d,m in res[id].items():
   s=sum(b-a for e,a,b in [x for x in m if x[0]!='free']);f=[sh.LineString(x[1]).length if len(x[1])>1 else 0 for x in m if x[0]=='free']
   print(id,d,round(s),'free',round(sum(f)),len(f))
