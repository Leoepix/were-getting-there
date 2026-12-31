"""Read the finished pages in map/suburb back, as js/suburbs.js decode() does.

No downloads are needed. Everything comes out in metres, heights in cm."""
import json,math,zlib
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[3]
MODES=['motorway','trunk','motorway_link','trunk_link','primary_link','primary','secondary','tertiary','residential','service']
X0,Z0=-24576,-22528                                                   # corner of the height grid
def unpack(f):return json.loads(zlib.decompress(Path(f).read_bytes(),-15))
def numbers(f):
 """All zigzag varints of a page at once."""
 b=np.frombuffer(zlib.decompress(Path(f).read_bytes(),-15),np.uint8);end=np.flatnonzero(b<128);start=np.r_[0,end[:-1]+1]
 k=np.arange(len(b))-np.repeat(start,end-start+1);v=np.add.reduceat((b&127).astype(np.int64)<<(7*k),start)
 return np.where(v&1,-(v+1)//2,v//2)
class Reader:
 def __init__(s,f):s.v=numbers(f);s.i=0
 def get(s):s.i+=1;return int(s.v[s.i-1])
 def take(s,n):s.i+=n;return s.v[s.i-n:s.i]
 def path(s,unit,ox,oz,d=2):n=s.get();return np.cumsum(s.take(n*d).reshape(n,d),0)*unit+np.array([ox,oz,0][:d])
def page(u,v):
 r=Reader(root/f'map/suburb/{u}_{v}.bin');ox,oz=u*1024,v*1024;p=dict(town=set(r.take(r.get()).tolist()))
 p['h']=np.cumsum(np.cumsum(r.take(129*129).reshape(129,129),0),1)*10
 p['seams']=[(r.get(),r.get(),np.cumsum(r.take(33))) for _ in range(r.get())]
 n=0
 while n<16384:r.get();n+=r.get()
 p['areas']=[]
 for _ in range(r.get()):c,big=r.get(),r.get();p['areas'].append((c,big,[r.path(.25,ox,oz) for _ in range(r.get())]))
 p['lines']=[(r.get(),r.get()/10,r.path(.25,ox,oz)) for _ in range(r.get())]
 p['streets']=[(r.get(),r.get(),r.get(),r.path(.1,ox,oz)) for _ in range(r.get())]
 p['main']=[(MODES[r.get()],r.get()/10,r.path(.1,ox,oz)) for _ in range(r.get())]
 p['way']=[(MODES[r.get()],r.get()/10,r.get(),r.path(.01,ox,oz,3)) for _ in range(r.get())]
 p['build']=[]
 for _ in range(r.get()):
  h=r.get()/10;r.get();rings=[r.path(.1,ox,oz) for _ in range(r.get())];r.take(len(rings[0]));p['build'].append((h,rings))
 return p
def tiles(u,v,p):
 """{(i, j): 33 x 33 cm} for the tiles of a page that are not the city's."""
 out={};H=p['h'];a=np.arange(33);lo,hi=a>>1,(a+1)>>1
 for i in range(8):
  for j in range(8):
   if i*8+j in p['town']:continue
   G=H[j*16:j*16+17,i*16:i*16+17];t=(G[np.ix_(lo,lo)]+G[np.ix_(hi,hi)])/2
   # the diagonal of a square that is halved both ways runs the other way
   odd=np.ix_(a%2==1,a%2==1);t[odd]=((G[:-1,1:]+G[1:,:-1])/2);out[u*8+i,v*8+j]=t
 for k,side,h in p['seams']:
  t=out[u*8+k//8,v*8+k%8]
  if side==0:t[:,0]=h
  elif side==1:t[:,32]=h
  elif side==2:t[0,:]=h
  else:t[32,:]=h
 return out
def tracks(D):
 """Every railway past the line as (kind, points in metres)."""
 return [(c[0],c[1],np.cumsum(np.array(c[2],float).reshape(-1,3),0)/100) for c in D['tracks'] if len(c[2])>5]
