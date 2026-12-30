"""Read the 2022 laser scan along every open-air track in the city.

    python rail_survey.py SCRATCH

Same method as metro_survey.py, for the whole rail graph: a histogram of the
heights seen within 1.7 m of the track every 3 m, then the best continuous
surface along each chain of track. Writes SCRATCH/rails_<mode>.npz: node
heights and how well each was seen.
"""
import concurrent.futures as cf,json,sys
from pathlib import Path
import numpy as np,shapely as sh
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
import metro_survey as ms
BINS=1000;LOW=-15
from survey import get,utm
import io,laspy
from grade import terrain
from railgraph import Rails
from services import KINDS,city
DEPTH=8
def read(k):
 """Heights over the lowest ground along the same chain."""
 las=laspy.read(io.BytesIO(get(f'ept-data/{k}.laz',ms.place['cache'])));c=np.asarray(las.classification);keep=~np.isin(c,(7,18))
 p=np.column_stack([np.asarray(las.x)[keep],np.asarray(las.y)[keep]]);z=np.asarray(las.z)[keep]
 if not len(p):return None
 d,i=ms.place['tree'].query(p,distance_upper_bound=1.9);n=d<1.9
 if not n.any():return None
 b=((z[n]-ms.place['base'][i[n]]-LOW)*10).astype(int);ok=(b>=0)&(b<BINS);return i[n][ok],b[ok]
def setup(U,cache,base):ms.setup(U,cache);ms.place['base']=base
def chains(g,use):
 """Edges strung together through every joint along the straightest way."""
 near={}
 for i in np.flatnonzero(use):
  for v in(g.a[i],g.b[i]):near.setdefault(v,[]).append(i)
 mate={}
 for v,es in near.items():
  out=[g.t[i] if g.a[i]==v else -g.t[i] for i in es]
  pairs=sorted((float(out[a]@out[b]),a,b) for a in range(len(es)) for b in range(a))
  done=set()
  for c,a,b in pairs:
   if c>-.93 or a in done or b in done:continue
   done|={a,b};mate[es[a],v]=es[b];mate[es[b],v]=es[a]
 seen=set();res=[]
 for i in np.flatnonzero(use):
  if i in seen:continue
  def walk(i,v):
   r=[]
   while (i,v) in mate:
    i=mate[i,v]
    if i in seen:break
    seen.add(i);u=g.b[i] if g.a[i]==v else g.a[i];r.append((i,v,u));v=u
   return r
  seen.add(i);fw=walk(i,g.b[i]);bw=walk(i,g.a[i])
  res.append([u for _,_,u in bw[::-1]]+[g.a[i],g.b[i]]+[u for _,_,u in fw])
 return res
def surface(H,prior):
 """The most populated continuous surface no steeper than 6 percent."""
 S=gaussian_filter1d(H.astype(float),1.2,axis=1)/(H.sum(1,keepdims=True)+6);m,b=S.shape;y=LOW+np.arange(b)/10+.05
 for i,p in enumerate(prior):
  if np.isfinite(p):S[i]+=.10*np.exp(-((y-p)/1.1)**2)
 cost=np.zeros(b);back=np.zeros((m,b),np.int8);pen=(.12,.02,0,.02,.12)
 for i in range(m):
  c=np.full((5,b),-9e9)
  for k in range(-2,3):c[k+2,max(0,k):b+min(0,k)]=cost[max(0,-k):b-max(0,k)]-pen[k+2]
  back[i]=c.argmax(0)-2;cost=c.max(0)+S[i]
 j=int(cost.argmax());out=np.empty(m);hit=np.empty(m)
 for i in range(m-1,-1,-1):
  out[i]=y[j];hit[i]=H[i,max(0,j-2):j+3].sum()
  j-=int(back[i][j])
 return out,hit
def solve(a):
 L,H,prior,node=a;y,h=surface(H,prior-(base:=np.nanmin(prior)));y=y+base;s=np.arange(len(y))*3.
 return np.interp(L,s,gaussian_filter1d(y,1.5,mode='nearest')),np.interp(L,s,h),node
def main(scratch):
 cache=scratch/'ept';cache.mkdir(parents=True,exist_ok=True);C=city().buffer(420);sh.prepare(C);jobs=[];P=[]
 for m in KINDS:
  g=Rails(KINDS[m]);use=np.array([e[2]!='t' for e in g.e[:g.n]])&sh.contains_xy(C,g.mid[:g.n]);km=g.len[:g.n][use].sum()/1000
  ch=chains(g,use);print(m,round(km),'km',len(ch),'chains',len(g.p),'nodes')
  for c in ch:
   p=g.p[c];L=np.r_[0,np.hypot(*np.diff(p,axis=0).T).cumsum()];s=np.arange(0,L[-1]+3,3.)
   q=np.column_stack([np.interp(s,L,p[:,k]) for k in(0,1)]);jobs.append((m,c,L,len(P),len(q)));P+=list(q)
 P=np.array(P);print(len(P),'stations',flush=True);U=utm(P)
 e=json.loads(get('ept.json',cache));lo=np.array(e['bounds'][:3]);size=e['bounds'][3]-lo[0]
 want={d:{tuple(c) for o in((0,0),(2,0),(-2,0),(0,2),(0,-2)) for c in np.unique(np.floor((U+o-lo[:2])/(size/2**d)).astype(int),axis=0)} for d in range(DEPTH+1)}
 seen=set()
 def walk(r):
  more=[]
  for k,n in json.loads(get(f'ept-hierarchy/{r}.json',cache)).items():
   d,x,y,z=map(int,k.split('-'))
   if d>DEPTH or (x,y) not in want[d]:continue
   if n==-1:more.append(k)
   elif n:seen.add(k)
  return more
 with cf.ThreadPoolExecutor(48) as pool:
  todo=['0-0-0-0']
  while todo:todo=[k for m in pool.map(walk,todo) for k in m]
  new=[k for k in seen if not (cache/f'ept-data_{k}.laz').exists()];print(len(seen),'blocks',len(new),'to fetch',flush=True)
  list(pool.map(lambda k:get(f'ept-data/{k}.laz',cache) and None,new))
 if '--fetch' in sys.argv:return
 prior=np.array([v if (v:=terrain(*p)) is not None else np.nan for p in P]);base=np.zeros(len(P))
 for *_,a,n in jobs:base[a:a+n]=np.nanmin(prior[a:a+n])
 H=np.zeros((len(P),BINS),np.uint16)
 with cf.ProcessPoolExecutor(initializer=setup,initargs=(U,cache,base)) as pool:
  for r in pool.map(read,sorted(seen),chunksize=8):
   if r:np.add.at(H,r,1)
 print('seen',round((H.sum(1)>5).mean(),3),'terrain',round(np.isfinite(prior).mean(),3),flush=True)
 np.savez_compressed(scratch/'railH.npz',H=H,prior=prior,P=P)
 with cf.ProcessPoolExecutor() as pool:done=list(pool.map(solve,[(L,H[a:a+n],prior[a:a+n],c) for _,c,L,a,n in jobs],chunksize=16))
 for m in KINDS:
  g=Rails(KINDS[m]);w=np.zeros(len(g.p));y=np.zeros(len(g.p))
  for j,(v,h,c) in zip(jobs,done):
   if j[0]==m:
    k=np.minimum(h,20)/20+1e-3;np.add.at(w,c,k);np.add.at(y,c,k*v)
  np.savez(scratch/f'rails_{m}.npz',y=y/np.maximum(w,1e-9),w=w);print(m,'nodes seen',round((w>.2).mean(),3))
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
