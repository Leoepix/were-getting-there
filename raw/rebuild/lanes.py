"""Lanes that run on through joints of highway ribbons, for places named here.

    python lanes.py          (after grade.py, resurvey.py and suburb/camden.py)

Only edges, dash distances and lane counts change; heights by centimetres, where
two ends are put together. Safe to run
again: a place already done is left as it is.
JOINS   A fork whose two arms end a few centimetres beside the road they join.
        lay.py took them for two roads and gave the deck a step of 3 to 6 m.
        The ends are put together and laid out again.
FORKS   A fork whose arms lie on top of each other.
PART    The two directions overlap by up to 2 m: each gives way by half.
bridge  The Ben Franklin Bridge from mid-river to Camden. The two directions
        lay 1.8 m over each other. They share the deck between the tracks: four
        lanes west and three east, as js/east.js paints the Philadelphia half.
"""
import json,math,sys,zlib
from collections import defaultdict
from pathlib import Path
from lay import lay
root=Path(__file__).resolve().parents[2]
JOINS=[(7510.3,-5892.7),(7519.7,-5881),(269,4607),(-699.3,4457.3),(10970.3,-7842),(10947.7,-7858.7),(1409,-553.7)]
FORKS=[(3766.25,416.97)]
PART=[(7505,-5900,130),(269,4607,150),(-697,4450,150)]
REACH=700
smooth=lambda t:(lambda t:t*t*(3-2*t))(min(1,max(0,t)))
def read(p):return json.loads(zlib.decompress(p.read_bytes(),-15))
def write(p,d):c=zlib.compressobj(9,zlib.DEFLATED,-15);p.write_bytes(c.compress(json.dumps(d,separators=(',',':')).encode())+c.flush())
class Roads:
 """Every ribbon once, with all its stored copies."""
 def __init__(s):
  s.files={};s.copies=defaultdict(list)
  for f in[*(root/'map/transit').glob('*_*.bin'),root/'map/outer.bin',*(root/'map/highway').glob('*_*.bin')]:
   d=s.files[f]=read(f)
   for t in(d['way'].values() if f.name=='outer.bin' else(v.get('way',[]) for v in(d.get('tiles',{}) if f.parent.name=='highway' else d).values())):
    for r in t:
     if isinstance(r[0],list) and r[3] and len(r)>8 and r[8]:s.copies[*r[0],*r[1]].append((f,r))
  s.dirty=set();s.joined=False;s.link()
 def link(s):
  s.at=defaultdict(list)
  for k in s.copies:s.at[k[:3]].append((k,0));s.at[k[3:]].append((k,1))
 def rec(s,k):return s.copies[k][0][1]
 def set(s,k,i,v):
  for f,r in s.copies[k]:
   if r[i]!=v:r[i]=json.loads(json.dumps(v));s.dirty.add(f)
 def weld(s,p,q):
  """End p moves onto end q."""
  for k,e in s.at[p]:
   s.set(k,e,list(q));c=s.copies.pop(k);s.copies[*c[0][1][0],*c[0][1][1]]+=c
  s.link()
 def save(s):
  for f in s.dirty:write(f,s.files[f]);print('wrote',f.relative_to(root))
def relay(R,x,z,old,new,take=None):
 """What lay.py makes of the new nodes, less what it made of the old ones, is
 added to the stored edges: later fixes stay. take: this end as it comes."""
 use=[k for k in R.copies if math.dist((k[0],k[2]),(x,z))<REACH];n=0
 def run(swap):
  E=[(swap.get((k,0),k[:3]),swap.get((k,1),k[3:]),R.rec(k)[2],R.rec(k)[2]) for k in use];return lay({p:(p[0],p[2]) for e in E for p in e[:2]},E)
 for k,a,b in zip(use,run(old),run(new)):
  E=[list(e) for e in R.rec(k)[8]]
  for e in(0,1):
   d=[v-u for q,w in zip(a[e],b[e]) for u,v in zip(q,w)]
   if (k,e)==take:E[e]=[round(v,2) for q in b[e] for v in q]
   elif max(map(abs,d))>.02:E[e]=[round(u+v,2) for u,v in zip(E[e],d)]
  if E!=R.rec(k)[8]:n+=1;R.set(k,8,E)
 return n
def fork(R,x,z):
 """A fork laid out plainly, its arms on top of each other."""
 p=next((p for p in R.at if len(R.at[p])==3 and math.dist((p[0],p[2]),(x,z))<1),None);mid=lambda k,e:[(R.rec(k)[8][e][i]+R.rec(k)[8][e][i+2])/2 for i in(0,1)]
 if not p or max(math.dist(mid(*a),(p[0],p[2])) for a in R.at[p])>1.5:print(f'({x}, {z}) is done, or not as expected');return
 print(f'({x}, {z}) forks:',relay(R,x,z,{a:(p[0]+i*1e-4,p[1],p[2]) for i,a in enumerate(R.at[p])},{}),'pieces')
def join(R,x,z):
 near=[p for p in R.at if math.dist((p[0],p[2]),(x,z))<1]
 pair=next((p for p in near if len(R.at[p])==2 and len({e for _,e in R.at[p]})==1),None);one=next((p for p in near if len(R.at[p])==1),None)
 if not pair or not one:print(f'({x}, {z}) is done, or not as expected');return
 (k1,e1),=R.at[one];n=relay(R,x,z,{(k1,e1):one},{(k1,e1):pair},(k1,e1))
 R.weld(one,pair);R.joined=True;print(f'({x}, {z}) joined: {n} pieces, {math.dist(one,pair):.2f} m')
def part(R,x,z,r):
 near=[k for k in R.copies if math.dist((k[0],k[2]),(x,z))<r+20 and R.rec(k)[5]=='motorway' and k[:3]!=k[3:]]
 way=lambda k:(k[3]-k[0],k[5]-k[2]);new={}
 for k in near:
  for e in(0,1):
   p=k[3*e:3*e+3];E=R.rec(k)[8][e];d=(E[0]-E[2],E[1]-E[3]);h=math.hypot(*d);d=(d[0]/h,d[1]/h);best=0
   if math.dist((p[0],p[2]),(x,z))>r:continue
   for o in near:
    if abs(o[1]-p[1])>1.5 or math.dist((o[0],o[2]),(p[0],p[2]))>30 or way(o)[0]*way(k)[0]+way(o)[1]*way(k)[1]>0:continue
    a,b=R.rec(o)[8];s,S=((q[0]-E[2])*d[1]-(q[1]-E[3])*d[0] for q in(a,b))
    if s*S>0 or s==S:continue
    f=s/(s-S);u=(a[0]+(b[0]-a[0])*f-E[2])*d[0]+(a[1]+(b[1]-a[1])*f-E[3])*d[1]
    if h-4<u<h-.06:best=max(best,h-u)
   if best:new[k,e]=[round(E[0]-d[0]*best/2,2),round(E[1]-d[1]*best/2,2),*E[2:]]
 for(k,e),v in new.items():E=list(R.rec(k)[8]);E[e]=v;R.set(k,8,E)
 print(f'({x}, {z}) parted: {len(new)} ends')
def chain(R,p,end,stop):
 """The road from node p on; end 0 with the traffic, 1 against it."""
 out=[];k=next(k for k,e in R.at[p] if e==end)
 while True:
  out.append(k);q=k[3:] if end==0 else k[:3]
  if stop(q) or len(R.at[q])!=2:return out
  n=[k for k,e in R.at[q] if e==end]
  if not n:return out
  k=n[0]
def bridge(R):
 centre=lambda x:-58.24+(x-2508)*.2255 # where js/east.js ends
 near=lambda x,z:min((p for p in R.at if len(R.at[p])<3 and any(R.rec(k)[5]=='motorway' for k,_ in R.at[p])),key=lambda p:math.dist((p[0],p[2]),(x,z)))
 far=lambda q:q[0]>3790 or q[2]>400
 # Camden's half came from another file, up to 6 cm lower.
 for x,z in((3371.81,146.41),(3373.92,134.48)):
  e=[p for p in R.at if len(R.at[p])==1 and math.dist((p[0],p[2]),(x,z))<.1]
  if len(e)==2:hw=next(p for p in e if R.copies[R.at[p][0][0]][0][0].name=='3_0.bin');R.weld(hw,next(p for p in e if p!=hw))
 east=chain(R,near(2506.9,-50.5),0,far);west=chain(R,near(2509.1,-61.7),1,far)
 if R.rec(east[0])[9]==3:print('bridge is done');return
 # Both as points going east: [node, right edge going east, left edge]
 def line(ch,end):
  o=[]
  for k in ch:o.append((k[3*end:3*end+3],R.rec(k)[8][end]))
  o.append((ch[-1][3*(1-end):3*(1-end)+3],R.rec(ch[-1])[8][1-end]));return[(p,(e[2],e[3]),(e[0],e[1])) for p,e in o]
 E,W=line(east,0),line(west,1) # W: its right edge is the north one
 def outer(p,q,side):
  f=1-smooth((p[0]-2508)/60);t=math.hypot(1,.2255)
  if f==0:return q
  o=(q[1]-centre(q[0]))/t;v=(side*12.25/t-o)*f;return(q[0]-.2255/t*v,q[1]+v/t)
 E=[(p,outer(p,r,1),l) for p,r,l in E];W=[(p,outer(p,r,-1),l) for p,r,l in W]
 def across(L,p,q,i):
  """where the line through q across the road at p meets edge i of L"""
  best=None;d=(q[0]-p[0],q[1]-p[2]);l=math.hypot(*d);d=(d[0]/l,d[1]/l)
  for a,b in zip(L,L[1:]):
   (x,z),(X,Z)=a[i],b[i];s=(x-q[0])*d[1]-(z-q[1])*d[0];S=(X-q[0])*d[1]-(Z-q[1])*d[0]
   if s*S<=0 and s!=S:
    f=s/(s-S);g=(x+(X-x)*f,z+(Z-z)*f);u=(g[0]-q[0])*d[0]+(g[1]-q[1])*d[1]
    if abs(u)<40 and(best is None or abs(u)<abs(best)):best=u
  return best
 def longer(L):
  # so that the first point of either road has the other beside it
  a,b=L[0],L[1];back=lambda u,v:tuple(p+(p-q)*4 for p,q in zip(u,v));return[tuple(back(u,v) for u,v in zip(a,b))]+L
 new={};E2,W2=longer(E),longer(W)
 for L,M,n in((E,W2,3),(W,E2,4)):
  for p,r,l in L:
   # Lateral positions from this road's outer edge inward.
   d=(p[0]-r[0],p[2]-r[1]);h=math.hypot(*d);d=(d[0]/h,d[1]/h);mine=(l[0]-r[0])*d[0]+(l[1]-r[1])*d[1];u,v=across(M,p,r,2),across(M,p,r,1)
   if u is None or v is None:new[p]=(r,l);continue
   u,v=abs(u),abs(v);lane=(v-2.28)/7;split=n*lane+1.14;w=smooth((mine-u+.3)/.5)
   k=mine+(split-mine)*w;new[p]=(r,(r[0]+d[0]*k,r[1]+d[1]*k))
 for ch,end,n in((east,0,3),(west,1,4)):
  # Dashes line up over the whole deck at the joint with the other half.
  s=R.rec(east[0])[4] if end==0 else 3.05-R.rec(east[0])[4]-(west[0][3]-east[0][0])*math.hypot(1,.2255)
  for k in ch:
   e=[]
   for p in(k[:3],k[3:]):r,l=new[p];e.append([round(v,2) for v in(*l,*r,(l[0]+r[0])/2,(l[1]+r[1])/2)])
   L=math.dist((k[0],k[2]),(k[3],k[5]))
   if end:s-=L
   R.set(k,4,round(s,2));R.set(k,8,e);R.set(k,9,n)
   if not end:s+=L
 print('bridge:',len(east),'pieces east,',len(west),'west')
def main():
 R=Roads()
 for q in JOINS:join(R,*q)
 for q in PART if R.joined else []:part(R,*q)
 for q in FORKS:fork(R,*q)
 bridge(R);R.save()
if __name__=='__main__':main()
