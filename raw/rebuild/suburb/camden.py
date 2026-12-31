"""The New Jersey approach of the Ben Franklin Bridge, in hand/ (run highways.py after).

    python camden.py PAGE.json

map/suburb had it climbing from the river bank to 22 m at Camden; the real one
comes down from 21 m to the ground. Heights are the laser survey's deck as far
as it reaches (x 3690, DECK below, read with survey.py's points). From there
each road lies on the ground, with 5.8 m of room where one passes over another
in the same order as before, and no climb over 4.5%.
PAGE.json is what raw/rig/camden.cjs reads from the running game (?plainhighways):
the drawn ribbons [tile, ribbon] and ground grids, before this change.
"""
import heapq,json,math,sys,zlib
from collections import defaultdict
from pathlib import Path
import shapely as sh
root=Path(__file__).resolve().parents[3];dest=root/'raw/rebuild/suburb/hand'
# along x: height of the deck
DECK=[(3366,21.12),(3372,20.93),(3412,19.7),(3448,18.5),(3473,17.7),(3507,16.6),(3544,15.3),(3577,14.1),(3617,12.4),(3659,10.9),(3680,9.7)]
GRADE,ROOM,LIFT=.045,5.8,.12
def deck(x):
 for a,b in zip(DECK,DECK[1:]):
  if a[0]<=x<=b[0]:return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])
def trim(T):
 """Both roads together are 26 m wide on the map, 24 on the real deck, and
 PATCO's beds lay on their edges. An edge keeps 2.35 m from the track."""
 def clear(e,y):
  for i in(0,2):
   for x,h,z in T:
    if abs(h-y)<4 and math.hypot(x-e[i],z-e[i+1])<8:
     u=(e[i]-e[4],e[i+1]-e[5]);l=math.hypot(*u);u=(u[0]/l,u[1]/l);q=(x-e[4])*u[0]+(z-e[5])*u[1]
     if abs((x-e[4])*u[1]-(z-e[5])*u[0])<2 and l>q-2.35>1.5:e[i],e[i+1]=round(e[4]+u[0]*(q-2.35),2),round(e[5]+u[1]*(q-2.35),2)
  return e
 return clear
def main():
 r=json.loads(Path(sys.argv[1]).read_text());H=r['H']
 def ground(x,z):
  i,j=int(x//128),int(z//128);h=H[str(i*4096+j)];a,b=(x-i*128)/4,(z-j*128)/4;c,d=min(31,int(a)),min(31,int(b));a-=c;b-=d;k=c+33*d
  return((h[k]*(1-a)+h[k+1]*a)*(1-b)+(h[k+33]*(1-a)+h[k+34]*a)*b)/100
 W=[(i,w) for i,w in r['W'] if (len(w)<9 or not w[8]) and w[0][0]>3368 and w[0][2]>100];key=lambda p:(round(p[0],1),round(p[2],1))
 N=defaultdict(list);old={};at={}
 for n,(_,w) in enumerate(W):
  for e in(0,1):k=key(w[e]);N[k].append((n,e));old[k]=w[e][1];at[k]=(w[e][0],w[e][2])
 # what hangs together with the bridge
 seen=set();q=[k for k in old if k[0]<3375]
 while q:
  k=q.pop()
  if k in seen:continue
  seen.add(k);q+=[key(W[n][1][1-e]) for n,e in N[k]]
 use=[n for n,(_,w) in enumerate(W) if key(w[0]) in seen];far=lambda k:at[k][0]>4060 or at[k][1]>700
 base={k:old[k] if far(k) else ground(*at[k])+LIFT for k in seen};main=set()
 for n in use:
  w=W[n][1]
  if w[5]=='motorway':
   for e in(0,1):
    k=key(w[e]);v=deck(at[k][0])
    if v and at[k][1]<310:base[k]=v;main.add(k)
 L=[sh.LineString([w[0][::2],w[1][::2]]) for _,w in W];tree=sh.STRtree([L[n] for n in use]);cross=[]
 for n in use:
  for m in tree.query(L[n].buffer(W[n][1][2]/2)):
   m=use[m]
   if m<=n or {key(W[n][1][0]),key(W[n][1][1])}&{key(W[m][1][0]),key(W[m][1][1])} or not L[n].crosses(L[m]):continue
   ya,yb=(sum(old[key(W[v][1][e])] for e in(0,1))/2 for v in(n,m));cross.append((n,m) if ya>yb else (m,n))
 print(len(use),'pieces',len(cross),'crossings')
 y={}
 for turn in range(12):
  y={};q=[(-v,k) for k,v in base.items()];heapq.heapify(q)
  while q:
   v,k=heapq.heappop(q)
   if k in y:continue
   y[k]=-v
   for n,e in N[k]:
    o=key(W[n][1][1-e])
    if o not in y and o not in main and not far(o):heapq.heappush(q,(-max(base[o],-v-GRADE*L[n].length),o))
  short=0
  for a,b in cross:
   up=max(y[key(W[b][1][e])] for e in(0,1))+ROOM
   for e in(0,1):
    k=key(W[a][1][e])
    if y[k]<up-.02 and k not in main and not far(k):base[k]=up;short+=1
  if not short:break
 print('turns',turn+1)
 steep=[(abs(y[key(w[0])]-y[key(w[1])])/max(1,L[n].length),w[0]) for n in use for w in[W[n][1]]];print('steepest',max(steep),'highest past the survey',max((v,k) for k,v in y.items() if k not in main))
 def edge(n,e):
  # across the road, along the mean of this piece and the one it runs on into
  w=W[n][1];d=(w[1][0]-w[0][0],w[1][2]-w[0][2]);l=math.hypot(*d) or 1;d=(d[0]/l,d[1]/l);best=None
  for m,f in N[key(w[e])]:
   v=W[m][1]
   if m==n or v[2]!=w[2]:continue
   q=(v[1][0]-v[0][0],v[1][2]-v[0][2]);l=math.hypot(*q) or 1;g=1 if f!=e else -1;q=(q[0]*g/l,q[1]*g/l);c=q[0]*d[0]+q[1]*d[1]
   if c>.8 and (not best or c>best[0]):best=(c,q)
  if best:d=(d[0]+best[1][0],d[1]+best[1][1]);l=math.hypot(*d);d=(d[0]/l,d[1]/l)
  x,_,z=w[e];h=w[2]/2;return[round(v,2) for v in(x+d[1]*h,z-d[0]*h,x-d[1]*h,z+d[0]*h,x,z)]
 clear=trim(r['T'])
 # every ribbon of a touched tile is written again; map/highway drops the old
 pages=defaultdict(dict);tiles={W[n][0] for n in use};new=set(use)
 for n,(id,w) in enumerate(W):
  if id not in tiles:continue
  p=[list(w[0]),list(w[1])]
  if n in new:
   for e in(0,1):p[e][1]=round(y[key(w[e])],2)
  up=max(p[e][1]-ground(p[e][0],p[e][2]) for e in(0,1));i=(id+2048)//4096;j=id-i*4096
  tag='' if n in new and up>4.5 else 'road' if n in new and up<.6 else 'fill' if n in new else (w[7] if len(w)>7 else '')
  pages[f'{i//8}_{j//8}'].setdefault(str(id),{'gone':1,'way':[]})['way'].append([p[0],p[1],w[2],True,round(w[4],2),w[5],w[6],tag,[clear(edge(n,0),p[0][1]),clear(edge(n,1),p[1][1])],1])
 # The old road had dragged a ridge across the river bed and the bank down.
 # Between 64 m on either side of the bridge the ground is natural again.
 def cm(x,z):i,j=x//128,z//128;return H[str(i*4096+j)][(x-i*128)//4+33*((z-j*128)//4)]
 bed=defaultdict(dict)
 for x in range(2564,2972,4):
  c=round((-57.2+(x-2514)*.2255)/4)*4;a,b=cm(x,c-64),cm(x,c+64)
  for d in range(-60,64,4):
   for i in{x//128,(x-1)//128}:
    for j in{(c+d)//128,(c+d-1)//128}:
     if i>=20:bed[i,j][(x-i*128)//4+33*((c+d-j*128)//4)]=round(a+(b-a)*(d+64)/128)
 for(i,j),g in bed.items():pages[f'{i//8}_{j//8}'].setdefault(str(i*4096+j),{})['h']=[v for k in sorted(g) for v in(k,g[k])]
 have=set(json.loads((dest/'index.json').read_text()))
 for n,T in pages.items():
  f=dest/f'{n}.bin';d=json.loads(zlib.decompress(f.read_bytes(),-15)) if f.exists() else {}
  d.setdefault('tiles',{})
  for id,t in T.items():d['tiles'].setdefault(id,{}).update(t)
  c=zlib.compressobj(9,zlib.DEFLATED,-15);f.write_bytes(c.compress(json.dumps(d,separators=(',',':')).encode())+c.flush());have.add(n);print(n,len(T),'tiles',f.stat().st_size)
 # the same for the half in the city's own files
 for f in(root/'map/outer.bin',root/'map/transit/2_-1.bin'):
  d=json.loads(zlib.decompress(f.read_bytes(),-15));n=0
  for t in(d['way'].values() if 'way' in d else(v['way'] for v in d.values())):
   for s in t:
    if 2500<s[0][0]<3400 and -100<s[0][2]<180 and s[5]=='motorway' and len(s)>8 and s[8]:
     for k in(0,1):was=list(s[8][k]);n+=clear(s[8][k],s[k][1])!=was
  c=zlib.compressobj(9,zlib.DEFLATED,-15);f.write_bytes(c.compress(json.dumps(d,separators=(',',':')).encode())+c.flush());print(f.name,n,'edges in')
 (dest/'index.json').write_text(json.dumps(sorted(have)))
if __name__=='__main__':main()
