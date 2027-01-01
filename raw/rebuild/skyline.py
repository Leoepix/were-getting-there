"""The city seen from far away: map/skyline.bin, drawn by js/skyline.js.

    python3 raw/rebuild/skyline.py          run in the repository, needs only Python

Reads what the game already has: the surveyed outlines and heights in map/*.bin, the land
heights there and in map/suburb, and the lanes of map/traffic*.bin. Run it again when one of
those changes. Out comes deflated JSON:
  b  every building over 24 m: [height, land, x, z of the first corner, then steps, all in dm]
  s  the crowns of the towers people know: first corner's "x,z" -> [from, to, width below, width above] in m
  l  street lamps: x, z, y in m (the first two as steps, sorted), k 0 city street, 1 wide road, 2 past the city line
  c  stretches of fast road that cars run along: x, z, y from and to, in m
"""
import glob,json,math,re,zlib
from itertools import accumulate
raw=lambda f:zlib.decompress(open(f,'rb').read(),-15)
read=lambda f:json.loads(raw(f))
TALL=24
H={}   # land heights of each 128 m tile, 4 m apart, in m
B={}
for f in glob.glob('map/*_*.bin'):
 for k,t in read(f).items():
  H[int(k)]=([v/100 for v in t['h']],33)
  for b in t['b']:
   if b[0]>TALL:B[json.dumps(b[1][0][:3])]=b
class Bytes:
 def __init__(s,b):s.b=b;s.i=0
 def get(s):
  v=0;m=1
  while 1:
   c=s.b[s.i];s.i+=1;v+=(c&127)*m;m*=128
   if c<128:return -(v+1)//2 if v&1 else v//2
SUB={}
for f in glob.glob('map/suburb/*_*.bin'):
 u,v=map(int,f.split('/')[-1][:-4].split('_'));r=Bytes(raw(f))
 for _ in range(r.get()):r.get()
 N=129;h=[0]*(N*N);i=0
 for j in range(N):
  for a in range(N):
   p=h[i-1]+h[i-N]-h[i-N-1] if a and j else h[i-1] if a else h[i-N] if j else 0
   h[i]=p+r.get();i+=1
 SUB[u,v]=h
def key(x,z):return math.floor(x/128),math.floor(z/128)
def land(x,z):
 i,j=key(x,z);t=H.get(tk(i,j))
 if t:
  a=min(32,int((x-i*128)/4));b=min(32,int((z-j*128)/4));return t[0][b*33+a]
 h=SUB.get((math.floor(x/1024),math.floor(z/1024)))
 if h:return h[min(128,int((z%1024)/8))*129+min(128,int((x%1024)/8))]/10
 return None
# how the game numbers its tiles
m=re.search(r'tkey\s*=\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)\s*=>\s*([^;,]+)',''.join(open(f).read() for f in('js/city.js','js/world.js','js/util.js')))
tk=eval('lambda %s,%s:%s'%m.groups())
assert sum(tk(a,b) in H for a in range(8) for b in range(8))>50,'tkey has changed'
def rdp(P,e):
 if len(P)<3:return P
 (a,b),(c,d)=P[0],P[-1];l=math.hypot(c-a,d-b) or 1;D=[abs((x-a)*(d-b)-(z-b)*(c-a))/l if l>1 else math.hypot(x-a,z-b) for x,z in P[1:-1]];m=max(D)
 if m<e:return [P[0],P[-1]]
 i=D.index(m)+1;return rdp(P[:i+1],e)[:-1]+rdp(P[i:],e)
out=[];crown={}
# Shape above the roof line of the survey or under it, in m over the land. Published heights, see SOURCES.md.
CROWN={492450:None,                                       # City Hall, done below
 316763:[[0,180,1,1],[180,206,.86,.86],[206,236,.72,.36],[236,250,.3,.16],[250,288,.06,.02]],   # One Liberty
 283136:[[0,196,1,1],[196,214,.86,.86],[214,240,.72,.3],[240,258,.16,.04]],      # Two Liberty
 493251:[[0,205,1,1],[205,241,.82,.05]],                   # BNY Mellon
 9745:[[0,204,1,1],[204,279,.62,.62],[279,342,.12,.08]],   # Comcast Technology Center
 915:[[0,262,1,1],[262,297,.84,.84]]}                       # Comcast Center
for b in B.values():
 ring=b[1][0];fid=b[3] if len(b)>3 else 0
 if ring[0]==ring[-1]:ring=ring[:-1]
 k=max(range(len(ring)),key=lambda i:math.dist(ring[0],ring[i]));r=rdp(ring[:k+1],1.2)[:-1]+rdp(ring[k:]+ring[:1],1.2)[:-1]
 if len(r)<3:continue
 cx=sum(p[0] for p in r)/len(r);cz=sum(p[1] for p in r)/len(r);g=land(cx,cz) or 0;h=b[0]
 if fid in CROWN and CROWN[fid] is None:h=34
 P=[(round(x*10),round(z*10)) for x,z in r];o=[round(h*10),round(g*10),*P[0]]
 for p,q in zip(P,P[1:]):o+=[q[0]-p[0],q[1]-p[1]]
 if CROWN.get(fid):crown['%d,%d'%P[0]]=CROWN[fid]
 out.append(o)
# City Hall's tower, measured on the game's own model
sq=lambda x,z,w:[(round((x+a*w)*10),round((z+b*w)*10)) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))]
P=sq(6,-41,11);o=[1660,140,*P[0]]
for p,q in zip(P,P[1:]):o+=[q[0]-p[0],q[1]-p[1]]
out.append(o);crown['%d,%d'%P[0]]=[[0,103,1,1],[103,128,.9,.72],[128,143,.66,.3],[143,156,.3,.2],[156,167,.12,.08]]
print(len(out),'buildings,',len(crown),'crowns')
lamps={};cars=[];seen=set();miss=0
def lanes(f,past):
 global miss
 t=read(f);X=[v/10 for v in accumulate(t['x'])];Z=[v/10 for v in accumulate(t['z'])];Y=[];y=0
 for v in t['y']:
  if v is None:Y.append(None)
  else:y+=v;Y.append(y*.05)
 i=0;ids=list(accumulate(t['id']))
 for n,c in enumerate(t['p']):
  P=list(zip(X[i:i+c],Z[i:i+c],Y[i:i+c]));i+=c;kind=t['f'][n];busy=t['v'][n]*50;fast=kind in(1,3) or busy>24000
  P=[(x,z,y if y is not None else land(x,z)) for x,z,y in P]
  if any(p[2] is None for p in P):miss+=1;continue
  L=[0]
  for p,q in zip(P,P[1:]):L.append(L[-1]+math.hypot(q[0]-p[0],q[1]-p[1]))
  def at(s):
   k=1
   while k<c-1 and L[k]<s:k+=1
   f=(s-L[k-1])/((L[k]-L[k-1]) or 1);return [P[k-1][a]+(P[k][a]-P[k-1][a])*f for a in range(3)]
  if c<2 or L[-1]<8:continue
  if fast:
   m=max(1,round(L[-1]/170));Q=[at(L[-1]*a/m) for a in range(m+1)]
   for p,q in zip(Q,Q[1:]):cars.append([round(v) for v in p+q])
  if ids[n]>>1 in seen:continue
  seen.add(ids[n]>>1);gap=52 if fast else 150 if past else 74;cell=40 if fast else 105 if past else 52;m=max(1,round(L[-1]/gap))
  for a in range(m):
   x,z,y=at(L[-1]*(a+.5)/m);q=(1 if fast else 2 if past else 0);e=(round(x/cell),round(z/cell),cell)
   if e not in lamps:lamps[e]=(round(x),round(z),round(y+(10 if fast else 8)),q)
lanes('map/traffic.bin',0);lanes('map/traffic-outer.bin',1)
A=sorted(lamps.values(),key=lambda p:(p[1]//256,p[0]));d=lambda v:[v[0]]+[q-p for p,q in zip(v,v[1:])]
print(len(A),'lamps,',len(cars),'stretches of fast road,',miss,'lanes without land')
o=dict(b=out,s=crown,l=dict(x=d([p[0] for p in A]),z=d([p[1] for p in A]),y=d([p[2] for p in A]),k=''.join(str(p[3]) for p in A)),c=[v for c in cars for v in c])
c=zlib.compressobj(9,zlib.DEFLATED,-15);q=c.compress(json.dumps(o,separators=(',',':')).encode())+c.flush();open('map/skyline.bin','wb').write(q);print(len(q)//1024,'KB')
