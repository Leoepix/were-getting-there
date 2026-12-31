"""The file the game reads: the pieces of busshape.py as thin lines, the order
in which each bus drives them, where along the way its stops are and how many
buses an hour there are.

python buspack.py <scratch> [heights.json]  ->  map/buses.bin

heights.json comes from busheights.cjs, which reads the finished roads in the
game: run this once without it, then busheights.cjs, then this again.
  p    points in each piece; x, z: their steps, in decimetres; y: in centimetres
  route [id, buses an hour from midnight (base 36), runs]
  run   [pieces, metres driven off the map between its end and its start (0: a closed round trip), stops as [decimetres, id in map/street/busstops.bin, direction]]"""
import json,math,re,sys,zlib
from multiprocessing import Pool
from pathlib import Path
import numpy as np,shapely as sh
from graph import root,unpack,pack
dest=Path(sys.argv[1]);J=json.load(open(dest/'pieces.json'));P=[]
# A route that only runs one way comes back empty: where that would be straight across town, it goes unseen.
size=[float(np.hypot(*np.diff(np.array(q['p']),axis=0).T).sum()) if len(q['p'])>1 else 0 for q in J['pieces']]
for rs in J['routes'].values():
 for r in rs:
  far=[n for n,k in enumerate(r['k']) if r['off'] is None and J['pieces'][k].get('j') and size[k]>1000]
  if far:r['off']=round(size[r['k'][far[0]]]);r['k']=r['k'][far[0]+1:]+r['k'][:far[0]]
hour=json.loads(re.search(r'TIMETABLE = (\{.*?\});',(dest/'tt.js').read_text()).group(1))
feed=json.load(open(root/'raw/gtfs8.json'))
for q in J['pieces']:
 g=sh.LineString(q['p']).simplify(.06) if len(q['p'])>1 else sh.LineString([q['p'][0]]*2);c=sh.get_coordinates(g)
 # A long straight line still needs heights along it.
 out=[c[0]]
 for a,b in zip(c,c[1:]):
  n=max(1,math.ceil(np.hypot(*(b-a))/22));out+=[a+(b-a)*k/n for k in range(1,n+1)]
 P.append(np.round(np.array(out)*10).astype(int))
B=unpack(root/'map/street/busstops.bin');bx=np.cumsum(B['x'])/2;bz=np.cumsum(B['z'])/2;bh=np.array(B['h'])*math.pi/60
serves={}
for i,r in enumerate(B['r']):
 for c in r:serves.setdefault((B['routes'][c>>2][0],c>>1&1),[]).append(i)
def line(keys):
 c=np.vstack([P[k] for k in keys])/10;return c[np.r_[True,np.hypot(*np.diff(c,axis=0).T)>.05]]
def stops(id,L,ring):
 """[metres along, stop, direction], in the order of the feed"""
 l=sh.LineString(L);S=np.arange(0,l.length,4.);X=sh.get_coordinates(sh.line_interpolate_point(l,S));Y=sh.get_coordinates(sh.line_interpolate_point(l,np.minimum(S+3,l.length)));H=np.arctan2(*(Y-X)[:,::-1].T);out=[];lost=0
 for d in sorted(feed[id]['d']):
  ids=serves.get((id,int(d)),[]);seq=[]
  if not ids:continue
  I=np.array(ids)
  for s in feed[id]['d'][d]['st']:
   D=np.hypot(bx[I]-s[1]/.3,bz[I]-s[2]/.3);k=int(D.argmin())
   if D[k]<14 and (not seq or seq[-1]!=I[k]):seq.append(int(I[k]))
  C=[]
  for i in seq:
   D=np.hypot(X[:,0]-bx[i],X[:,1]-bz[i]);A=np.abs((H-bh[i]+math.pi)%(2*math.pi)-math.pi);D=np.where(A>1.2,D+30,D);w=np.flatnonzero(D<48);c=[]
   for g in np.split(w,np.flatnonzero(np.diff(w)>3)+1) if len(w) else []:
    k=g[D[g].argmin()];c.append((float(S[k]),float(D[k])))
   C.append(c)
  # The cheapest choice that only ever goes forward. On a round trip the direction may begin anywhere.
  best=[];N=len(S)*4.
  for off in ([0] if not ring else [0,*[c[0] for c in sorted(C[0],key=lambda c:c[1])[:3]]] if C and C[0] else [0]):
   st=[(0.,-1.,None)]
   for i,c in zip(seq,C):
    nx=[(v+60,s,w) for v,s,w in st]
    for s,cost in c:
     u=(s-off+1)%N if off else s;v=min(((v,w) for v,t,w in st if t<u-2),key=lambda q:q[0],default=None)
     if v:nx.append((v[0]+cost,u,(s,i,v[1])))
    nx.sort(key=lambda q:q[0]);st=nx[:14]
   best.append(st[0])
  w=min(best,key=lambda q:q[0])[2];z=[]
  while w:z.append(w[:2]);w=w[2]
  w=z;lost+=sum(1 for c in C if c)-len(w);out+=[[round(s*10),i,int(d)] for s,i in w]
 out.sort();return out,lost
y=json.load(open(sys.argv[2])) if len(sys.argv)>2 else None;R=[];N=0;lost=0
order=sorted(J['routes'],key=lambda k:(len(k),k))
def work(id):return [stops(id,line(r['k']),r['off'] is None) for r in J['routes'][id]]
with Pool(4) as pool:found=dict(zip(order,pool.map(work,order,chunksize=4)))
for id in order:
 runs=[]
 for r,(st,l) in zip(J['routes'][id],found[id]):
  lost+=l;N+=len(st);runs.append([r['k'],r['off'] or 0,st])
 t=hour.get(id)
 if not t:print('no timetable',id)
 R.append([id,t or '000000111111111111110000',runs])
d=lambda c:np.diff(np.concatenate([[0],c])).tolist();A=np.vstack(P)
pack(root/'map/buses.bin',{'p':[len(p) for p in P],'x':d(A[:,0]),'z':d(A[:,1]),**({'y':d(np.array(y))} if y else {}),'route':R})
print(len(R),'routes',len(P),'pieces',len(A),'points',N,'calls',lost,'lost',(root/'map/buses.bin').stat().st_size,'bytes')
