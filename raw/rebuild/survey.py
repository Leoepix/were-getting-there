"""Read road and deck heights along every bridge approach from the 2022 survey.

    python survey.py SCRATCH

NOAA 9848 is the point cloud behind the 4 m terrain grid (dem.py), so both
share one vertical datum. The grid is bare earth: it has no decks, and it
rounds an abutment off into the road below. The points keep both. Needs numpy,
scipy, shapely, pyproj, laspy and lazrs. Writes SCRATCH/survey.npz with one row
per station: x, z, then the median height and point count of class 17 (deck),
class 2 (ground) and class 1 (unclassified) within 2.6 m.
"""
import concurrent.futures as cf,io,json,math,sys,urllib.request
from collections import defaultdict
from pathlib import Path
import laspy,numpy as np
from pyproj import Transformer
from scipy.spatial import cKDTree
from graph import load
URL='https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/entwine/geoid18/9848/'
DEPTH=8;R=2.6
to_utm=Transformer.from_crs(4269,26918,always_xy=True)
EAST=111320*math.cos(math.radians(39.9524))
def utm(p):return np.column_stack(to_utm.transform(-75.1636+p[:,0]/EAST,39.9524-p[:,1]/110990))
def get(path,cache):
 f=cache/path.replace('/','_')
 if f.exists():return f.read_bytes()
 for i in range(4):
  try:
   b=urllib.request.urlopen(URL+path,timeout=60).read();break
  except Exception:
   if i==3:raise
 t=f.with_suffix('.part'+str(id(b)));t.write_bytes(b);t.replace(f);return b
place={}
def setup(U,cache):place.update(tree=cKDTree(U),cache=cache)
def read(k):
 las=laspy.read(io.BytesIO(get(f'ept-data/{k}.laz',place['cache'])))
 c=np.asarray(las.classification);keep=np.isin(c,(1,2,17))
 if not keep.any():return None
 p=np.column_stack([np.asarray(las.x)[keep],np.asarray(las.y)[keep]]);y=np.asarray(las.z)[keep];c=c[keep]
 near=place['tree'].query(p,distance_upper_bound=R)[0]<R
 p=p[near];y=y[near];c=c[near]
 if not len(p):return None
 hits=place['tree'].query_ball_point(p,R);n=np.fromiter(map(len,hits),int)
 return np.concatenate(hits).astype(np.int32),np.repeat(y,n).astype(np.float32),np.repeat(c,n)
def main(scratch):
 cache=scratch/'ept';cache.mkdir(parents=True,exist_ok=True)
 pts=np.array(load().stations());print(len(pts),'stations',flush=True)
 U=utm(pts)
 e=json.loads(get('ept.json',cache));lo=np.array(e['bounds'][:3]);size=e['bounds'][3]-lo[0]
 want={d:{tuple(c) for o in ((0,0),(R,0),(-R,0),(0,R),(0,-R)) for c in np.unique(np.floor((U+o-lo[:2])/(size/2**d)).astype(int),axis=0)} for d in range(DEPTH+1)}
 nodes=[]
 def walk(root):
  h=json.loads(get(f'ept-hierarchy/{root}.json',cache));more=[]
  for k,n in h.items():
   d,x,y,z=map(int,k.split('-'))
   if d>DEPTH or (x,y) not in want[d]:continue
   if n==-1:more.append(k)
   elif n and k not in seen:seen.add(k);nodes.append(k)
  return more
 seen=set();todo=['0-0-0-0']
 with cf.ThreadPoolExecutor(24) as pool:
  while todo:todo=[k for m in pool.map(walk,todo) for k in m]
  print(len(nodes),'survey blocks',flush=True)
  list(pool.map(lambda k:get(f'ept-data/{k}.laz',cache) and None,nodes))
 with cf.ProcessPoolExecutor(initializer=setup,initargs=(U,cache)) as pool:rows=[r for r in pool.map(read,nodes,chunksize=16) if r]
 i,y,c=map(np.concatenate,zip(*rows));out=np.full((len(pts),8),np.nan);out[:,:2]=pts
 for m,cls in enumerate((17,2,1)):
  sel=c==cls;a,b=i[sel],y[sel];o=np.lexsort((b,a));a,b=a[o],b[o]
  first,count=np.unique(a,return_index=True,return_counts=True)[1:]
  out[:,3+2*m]=0;out[a[first],3+2*m]=count
  out[a[first],2+2*m]=(b[first+(count-1)//2]+b[first+count//2])/2
 np.savez_compressed(scratch/'survey.npz',rows=out);print('measured',(out[:,3]>5).sum(),'deck',(out[:,5]>5).sum(),'ground')
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
