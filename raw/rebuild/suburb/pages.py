"""Read map/suburb back: the counterpart of write() in pack.py, for scripts that
work on the finished pages and need none of the downloads."""
from common import *
MODES=['motorway','trunk','motorway_link','trunk_link','primary_link','primary','secondary','tertiary','residential','service']
class Reader:
 def __init__(self,raw):
  b=np.frombuffer(zlib.decompress(raw,-15),np.uint8).astype(np.int64);end=np.nonzero(b<128)[0];start=np.r_[0,end[:-1]+1];n=end-start
  v=np.zeros(len(end),np.int64)
  for k in range(int(n.max())+1):
   m=n>=k;v[m]+=(b[start[m]+k]&127)<<(7*k)
  self.v=np.where(v&1,-(v+1)//2,v//2);self.i=0
 def get(self):self.i+=1;return int(self.v[self.i-1])
 def take(self,n):self.i+=n;return self.v[self.i-n:self.i]
 def path(self,k,ox,oz,d=2):
  n=self.get();return np.cumsum(self.take(n*d).reshape(n,d),0)/k+np.array([ox,oz,0][:d])
def read(u,v):
 r=Reader((dest/f'{u}_{v}.bin').read_bytes());ox,oz=u*1024,v*1024;p=dict(u=u,v=v);p['town']=set(r.take(r.get()).tolist())
 R=r.take(129*129).reshape(129,129).copy();R[0]=np.cumsum(R[0]);R[1:,0]=R[0,0]+np.cumsum(R[1:,0])
 D=np.cumsum(np.cumsum(R[1:,1:],0),1);H=R;H[1:,1:]=D+R[0,1:]+R[1:,:1]-R[0,0];p['h']=H/10
 p['seams']=[(r.get(),r.get(),np.cumsum(r.take(33))) for _ in range(r.get())]
 n=0
 while n<16384:r.get();n+=r.get()
 p['areas']=[]
 for _ in range(r.get()):c,big,m=r.get(),r.get(),r.get();p['areas'].append((c,big,[r.path(4,ox,oz) for _ in range(m)]))
 p['lines']=[(r.get(),r.get()/10,r.path(4,ox,oz)) for _ in range(r.get())]
 p['streets']=[(r.get(),r.get(),r.get(),r.path(10,ox,oz)) for _ in range(r.get())]
 p['main']=[(MODES[r.get()],r.get()/10,r.path(10,ox,oz)) for _ in range(r.get())]
 p['way']=[(MODES[r.get()],r.get()/10,r.get(),r.path(100,ox,oz,3)) for _ in range(r.get())]
 p['build']=[]
 for _ in range(r.get()):
  h,use,m=r.get(),r.get(),r.get();p['build'].append((h/10,use,[r.path(10,ox,oz) for _ in range(m)]));r.take(4) if False else None
  p.setdefault('tail',r.i);break
 return p
