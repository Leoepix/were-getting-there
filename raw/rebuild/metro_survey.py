"""Read the height of the El's two tracks from the 2022 survey.

    python metro_survey.py SCRATCH

Follows the same NOAA points as survey.py, but in a narrow strip on the track
centre line, and keeps the spread of heights rather than one class median:
trains, canopies and the street seen through the open deck all show up there.
Writes SCRATCH/metro.npz: for each track, plan position every 3 m and the
heights seen there as a 0.1 m histogram.
"""
import concurrent.futures as cf,io,json,math,sys
from collections import defaultdict
from pathlib import Path
import laspy,numpy as np
from scipy.spatial import cKDTree
from survey import get,utm
from graph import root
STEP=3;R=1.1;DEPTH=8;LOW=-15;BINS=700
def chains():
 """[eastbound, westbound], each from Millbourne to Frankford."""
 es=[]
 for cat,k,l,name,c,mode,oid in json.load(open(root/'raw/tags.json')):
  if cat=='rail' and mode=='subway' and name=='Market-Frankford Line':
   es.append((k,np.reshape(c,(-1,2))/.3))
 out=[]
 # Eastbound runs on the south side, and later on the east side.
 for start,end in (((-7517,-1320),1),((-7518,-1324),-1)):
  here=min((e for e in es),key=lambda e:min(np.hypot(*(e[1][0]-start)),np.hypot(*(e[1][-1]-start))) if e[0]=='' and abs(e[1][0][0]+7420)<130 else 1e9)
  P=[];K=[];used=set();at=np.array(start,float)
  while True:
   best=None
   for i,(k,p) in enumerate(es):
    if i in used:continue
    for q in (p,p[::-1]):
     d=np.hypot(*(q[0]-at))
     head=q[-1]-q[0]
     if d<1.2 and (best is None or d<best[0]) and (not P or True):
      # Never fold back at a crossover.
      if len(P)>1:
       a=P[-1]-P[-2];b=q[1]-q[0]
       if a@b<.3*np.hypot(*a)*np.hypot(*b):continue
      elif head[0]<0:continue
      best=(d,i,k,q)
   if best is None:break
   _,i,k,q=best;used.add(i)
   P+=list(q if not P else q[1:]);K+=[k]*(len(q) if not K else len(q)-1);at=q[-1]
  P=np.array(P);out.append((P,K))
 return out
def resample(P,K):
 d=np.r_[0,np.hypot(*np.diff(P,axis=0).T).cumsum()];s=np.arange(0,d[-1],STEP)
 i=np.searchsorted(d,s,side='right').clip(1,len(d)-1)
 return np.column_stack([np.interp(s,d,P[:,0]),np.interp(s,d,P[:,1])]),np.array(K)[i]
place={}
def setup(U,cache):place.update(tree=cKDTree(U),cache=cache)
def read(k):
 las=laspy.read(io.BytesIO(get(f'ept-data/{k}.laz',place['cache'])))
 c=np.asarray(las.classification);keep=~np.isin(c,(7,18))
 p=np.column_stack([np.asarray(las.x)[keep],np.asarray(las.y)[keep]]);z=np.asarray(las.z)[keep]
 if not len(p):return None
 d,i=place['tree'].query(p,distance_upper_bound=1.9);n=d<1.9
 if not n.any():return None
 b=((z[n]-LOW)*10).astype(int);ok=(b>=0)&(b<BINS);return i[n][ok],b[ok]
def main(scratch):
 cache=scratch/'ept';cache.mkdir(parents=True,exist_ok=True)
 T=[resample(*c) for c in chains()]
 for (p,k) in T:print(len(p)*STEP,'m',p[0],p[-1],{a:int((k==a).sum()*STEP) for a in set(k)})
 pts=np.concatenate([p for p,_ in T]);kind=np.concatenate([k for _,k in T])
 U=utm(pts);e=json.loads(get('ept.json',cache));lo=np.array(e['bounds'][:3]);size=e['bounds'][3]-lo[0]
 V=U[kind!='t']
 want={d:{tuple(c) for o in ((0,0),(2,0),(-2,0),(0,2),(0,-2)) for c in np.unique(np.floor((V+o-lo[:2])/(size/2**d)).astype(int),axis=0)} for d in range(DEPTH+1)}
 seen=set()
 def walk(r):
  more=[]
  for k,n in json.loads(get(f'ept-hierarchy/{r}.json',cache)).items():
   d,x,y,z=map(int,k.split('-'))
   if d>DEPTH or (x,y) not in want[d]:continue
   if n==-1:more.append(k)
   elif n:seen.add(k)
  return more
 with cf.ThreadPoolExecutor(32) as pool:
  todo=['0-0-0-0']
  while todo:todo=[k for m in pool.map(walk,todo) for k in m]
  print(len(seen),'blocks',flush=True);list(pool.map(lambda k:get(f'ept-data/{k}.laz',cache) and None,seen))
 H=np.zeros((len(pts),BINS),np.uint16)
 with cf.ProcessPoolExecutor(initializer=setup,initargs=(U,cache)) as pool:
  for r in pool.map(read,sorted(seen),chunksize=8):
   if r:np.add.at(H,r,1)
 np.savez_compressed(scratch/'metro.npz',pts=pts,kind=kind,H=H,n=len(T[0][0]));print('measured',(H.sum(1)>5).sum(),'of',len(pts))
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
