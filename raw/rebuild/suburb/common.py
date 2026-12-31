"""Shared by the scripts that build the land past the city line (docs/suburbs.md).

x is metres east of City Hall, z metres south, as everywhere in the game."""
import json,math,sys,zlib
from collections import Counter
from functools import lru_cache
from pathlib import Path
import numpy as np,shapely as sh,shapely.ops
root=Path(__file__).resolve().parents[3];dest=root/'map/suburb'
SRC=Path('/root/ov');PROP=Path('/root/prop');WORK=Path('/root/sub')   # downloads and working files, outside the repository
EAST=111320*math.cos(math.radians(39.9524));NORTH=110990
X0,Z0,STEP=-24576,-22528,8                                            # corner and spacing of the height grid
def unpack(f):return json.loads(zlib.decompress(Path(f).read_bytes(),-15))
def metres(g):
 """Shapely geometry in degrees to game metres."""
 return sh.transform(g,lambda c:np.column_stack([(c[:,0]+75.1636)*EAST,(39.9524-c[:,1])*NORTH]))
def degrees(x,z):return x/EAST-75.1636,39.9524-z/NORTH
def table(kind,cols=None):
 import pyarrow.parquet as pq
 return pq.read_table(SRC/f'{kind}.parquet',columns=cols)
def shapes(kind,t=None):
 t=t or table(kind);return metres(sh.from_wkb(np.array(t['geometry'].to_pylist(),dtype=object)))
@lru_cache
def county():
 for r in table('division_area').to_pylist():
  if r['subtype']=='county' and r['names']['primary']=='Philadelphia County' and r['class']=='land':
   g=metres(sh.from_wkb(r['geometry']));sh.prepare(g);return g
@lru_cache
def city():
 """{(i,j): 33 x 33 heights in cm} for every 128 m tile of the finished city."""
 out={}
 for u,v in json.load(open(root/'map/index.json')):
  for k,t in unpack(root/f'map/{u}_{v}.bin').items():
   k=int(k);i=(k+2048)//4096;out[i,k-i*4096]=np.array(t['h'],dtype=np.int32).reshape(33,33)
 return out
# Pages past the original map, made by lindenwold.py alone.
EXTRA=[[u,v] for u in(12,13,14) for v in(12,13)]
@lru_cache
def pages():
 """1024 m pages the original map had streets in, less those the city fills."""
 s=(root/'js/streets.js').read_text();S=json.JSONDecoder().raw_decode(s[s.index('{'):])[0];seen=Counter()
 for r in S['r']:
  x,z=r[2],r[3];seen[int(x/.6//2048),int(z/.6//2048)]+=1
  for i in range(4,len(r)-1,2):x+=r[i];z+=r[i+1];seen[int(x/.6//2048),int(z/.6//2048)]+=1
 full=Counter((i>>3,j>>3) for i,j in city());out=[]
 for i,j in seen:
  for u in (i*2,i*2+1):
   for v in (j*2,j*2+1):
    if full[u,v]<64 and X0<=u*1024 and u*1024+1024<=24576 and Z0<=v*1024 and v*1024+1024<=25600:out.append((u,v))
 return sorted(out)
class Stream:
 """Whole numbers as zigzag varints, then raw deflate. js/suburbs.js reads it back in the same order."""
 def __init__(self):self.b=bytearray()
 def put(self,*v):
  for n in v:
   n=int(n);n=n*2 if n>=0 else -n*2-1
   while n>127:self.b.append(n&127|128);n>>=7
   self.b.append(n)
 def path(self,pts,unit,ox=0,oz=0):
  """A count, then steps in units of `unit` metres from ox, oz."""
  q=np.rint((np.asarray(pts,float)-np.array([ox,oz,0][:np.shape(pts)[1]]))/unit).astype(int)
  self.put(len(q));self.put(*np.diff(q,axis=0,prepend=np.zeros((1,q.shape[1]),int)).ravel())
 def pack(self):
  c=zlib.compressobj(9,zlib.DEFLATED,-15,9);return c.compress(bytes(self.b))+c.flush()
