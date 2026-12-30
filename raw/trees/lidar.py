"""Where every tree of the city stands, from the 2022 laser survey.

    python lidar.py fetch SCRATCH        the survey blocks, about 8 GB
    python lidar.py find SCRATCH [u,v]   tree tops, one file for each map page

NOAA 9848 is the point cloud the terrain comes from. A tree is a place where the
beam came back more than once, well above the ground, off the roofs and decks.
Its top is the highest spot within a crown's width. Its own width is the ground
that is nearer to it than to any other top. Nothing here knows where the game's
streets are: whatever plants the trees keeps those clear, so roads may move without
running this again. Needs numpy, scipy, shapely 2, rasterio, pyproj,
laspy and lazrs."""
import concurrent.futures as cf,io,json,math,sys,urllib.request,zlib
from pathlib import Path
import numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from pyproj import Transformer
ROOT=Path(__file__).resolve().parents[2];MAP=ROOT/'map'
URL='https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/entwine/geoid18/9848/'
DEPTH=8;PAD=16;N=1024+2*PAD
EAST=111320*math.cos(math.radians(39.9524))
utm=Transformer.from_crs(4269,26918,always_xy=True)
def world(x,y):
 a,b=utm.transform(x,y,direction='INVERSE');return (a+75.1636)*EAST,(39.9524-b)*110990
def grid(u,v,n=18):
 g=np.linspace(-PAD-4,1024+PAD+4,n);x,z=np.meshgrid(u*1024+g,v*1024+g);return np.column_stack(utm.transform(-75.1636+x.ravel()/EAST,39.9524-z.ravel()/110990))
def pages():return [tuple(p) for p in json.load(open(MAP/'index.json'))]
def page(name):return json.loads(zlib.decompress((MAP/(name+'.bin')).read_bytes(),-15))
def fetch(S):
 C=S/'ept';C.mkdir(parents=True,exist_ok=True)
 def get(p):
  f=C/p.replace('/','_')
  if not f.exists():
   for i in range(6):
    try:b=urllib.request.urlopen(URL+p,timeout=60).read();break
    except Exception:
     if i==5:raise
   t=f.with_suffix('.t');t.write_bytes(b);t.replace(f)
  return f
 e=json.load(open(get('ept.json')));lo=e['bounds'][:2];size=e['bounds'][3]-e['bounds'][0];P=np.concatenate([grid(*p) for p in pages()])
 want=[set(map(tuple,np.unique(np.floor((P-lo)/(size/2**d)).astype(int),axis=0))) for d in range(DEPTH+1)];seen={}
 def walk(r):
  more=[]
  for k,n in json.load(open(get(f'ept-hierarchy/{r}.json'))).items():
   d,x,y,_=map(int,k.split('-'))
   if d>DEPTH or (x,y) not in want[d]:continue
   if n==-1:more.append(k)
   elif n:seen[k]=n
  return more
 with cf.ThreadPoolExecutor(48) as pool:
  todo=['0-0-0-0']
  while todo:todo=[k for m in pool.map(walk,todo) for k in m]
  json.dump(seen,open(S/'nodes.json','w'));list(pool.map(lambda k:get(f'ept-data/{k}.laz') and None,seen))
def around(u,v):
 return {(a,b):page(f'{u+a}_{v+b}') for a in(-1,0,1) for b in(-1,0,1) if (MAP/f'{u+a}_{v+b}.bin').exists()}
def heights(u,v,P):
 """The game's own 4 m ground, read on 1 m cells."""
 H=np.full((769,769),np.nan)
 for p in P.values():
  for k,t in p.items():
   if not t.get('h'):continue
   k=int(k);j=(k+2048)%4096-2048;i=(k-j)//4096;x,z=(i-(u-1)*8)*32,(j-(v-1)*8)*32;H[z:z+33,x:x+33]=np.array(t['h']).reshape(33,33)/100
 bad=np.isnan(H)
 if bad.any():H=H[tuple(nd.distance_transform_edt(bad,return_distances=False,return_indices=True))]
 c=(np.arange(N)+.5-PAD)/4+256;Z,X=np.meshgrid(c,c,indexing='ij');return nd.map_coordinates(H,[Z,X],order=1)
def roofs(u,v,P):
 import shapely as sh
 from rasterio import features
 from rasterio.transform import Affine
 T=Affine(1,0,u*1024-PAD,0,1,v*1024-PAD);box=sh.box(T.c,T.f,T.c+N,T.f+N)
 G=[sh.make_valid(sh.Polygon(q[1][0])) for p in P.values() for t in p.values() for q in t.get('b',[])];G=[(g.buffer(.8),1) for g in G if g.intersects(box)]
 return features.rasterize(G,(N,N),transform=T,dtype='uint8')>0 if G else np.zeros((N,N),bool)
_n={}
def nodes(S):
 if not _n:
  for k in json.load(open(S/'nodes.json')):d,x,y,_=map(int,k.split('-'));_n.setdefault((d,x,y),[]).append(k)
 return _n
def find(S,u,v):
 import laspy
 out=S/'tops'/f'{u}_{v}.npy'
 if out.exists():return
 e=json.load(open(S/'ept'/'ept.json'));lo=np.array(e['bounds'][:2]);size=e['bounds'][3]-e['bounds'][0];U=grid(u,v);by=nodes(S);P=around(u,v)
 G=heights(u,v,P);top=np.zeros((N,N),'f4');deck=np.zeros((N,N),bool);n=np.zeros((N,N),'i4');m=np.zeros((N,N),'i4')
 for d in range(DEPTH+1):
  for c in map(tuple,np.unique(np.floor((U-lo)/(size/2**d)).astype(int),axis=0)):
   for k in by.get((d,*map(int,c)),()):
    las=laspy.read(io.BytesIO((S/'ept'/f'ept-data_{k}.laz').read_bytes()));cl=np.asarray(las.classification);keep=(cl==1)|(cl==17)
    if not keep.any():continue
    x,z=world(np.asarray(las.x)[keep],np.asarray(las.y)[keep]);y=np.asarray(las.z)[keep];r=np.asarray(las.number_of_returns)[keep];cl=cl[keep]
    i,j=np.floor(x-u*1024+PAD).astype(int),np.floor(z-v*1024+PAD).astype(int);ok=(i>=0)&(j>=0)&(i<N)&(j<N);i,j,y,r,cl=i[ok],j[ok],y[ok],r[ok],cl[ok]
    h=y-G[j,i];b=cl==17;deck[j[b],i[b]]=True;b=(cl==1)&(h>2.6)&(h<48);i,j,h,r=i[b],j[b],h[b],r[b]
    np.maximum.at(top,(j,i),h);np.add.at(n,(j,i),1);np.add.at(m,(j,i),r>1)
 # leaves and twigs split the beam; roofs, lorries and walls do not
 a=nd.uniform_filter(n.astype('f4'),5);leafy=(nd.uniform_filter(m.astype('f4'),5)>.42*a)&(a>.12)
 shut=roofs(u,v,P)|nd.binary_dilation(deck,iterations=3);top[~leafy|shut]=0
 C=np.where(top>0,top,np.where((nd.uniform_filter((top>0).astype('f4'),3)>.3)&~shut,nd.maximum_filter(top,3),0))
 C[~nd.binary_opening(C>0,np.ones((2,2)))]=0   # poles and wires are thin
 F=nd.gaussian_filter(C,1);cover=nd.uniform_filter((C>0).astype('f4'),35)
 z,x=np.nonzero((F==nd.maximum_filter(F,3))&(C>3.4));h=nd.maximum_filter(C,3)[z,x];o=np.argsort(-h,kind='stable');z,x,h=z[o],x[o],h[o];w=cover[z,x]>.7
 gap=np.where(w,np.clip(2.6+.16*h,4.6,7),np.clip(1.6+.17*h,2.6,6));gone=np.zeros(len(x),bool);pick=[]
 if not len(x):return np.save(out,np.zeros((0,5),'f4'))
 near=cKDTree(np.column_stack([x,z])).query_ball_point(np.column_stack([x,z]),gap)
 for q in range(len(x)):   # tallest first, none within another's crown
  if gone[q]:continue
  pick.append(q);l=np.array(near[q]);gone[l[l>q]]=True
 x,z,h,w=x[pick],z[pick],h[pick],w[pick];Z,X=np.nonzero(C>0);d,q=cKDTree(np.column_stack([x,z])).query(np.column_stack([X,Z]),distance_upper_bound=9)
 area=np.bincount(q[d<9],minlength=len(x));r=np.sqrt(area/math.pi);ok=(x>=PAD)&(x<N-PAD)&(z>=PAD)&(z<N-PAD)&(area>=6)
 np.save(out,np.column_stack([x+.5-PAD,z+.5-PAD,h,r,w])[ok].astype('f4'))
def one(a):find(*a)
if __name__=='__main__':
 S=Path(sys.argv[2]).resolve()
 if sys.argv[1]=='fetch':fetch(S)
 if sys.argv[1]=='find':
  (S/'tops').mkdir(exist_ok=True);L=[tuple(map(int,p.split(','))) for p in sys.argv[3:]] or pages()
  with cf.ProcessPoolExecutor(3) as pool:
   for i,_ in enumerate(pool.map(one,[(S,*p) for p in L])):print(i+1,'of',len(L),flush=True)
