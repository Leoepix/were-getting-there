"""Measure the real platforms in the 2022 laser scan.

    python platform_survey.py SCRATCH

For every open-air station: how high each platform stands over its track and
where a roof covers it. Writes platforms.json beside this script, which
stations.py reads.
"""
import concurrent.futures as cf,json,sys
from collections import defaultdict
from pathlib import Path
import io,laspy,numpy as np
import metro_survey as ms,stations
from survey import get,utm
from scipy.spatial import cKDTree
from railgraph import Rails
from services import KINDS
DEPTH=8
def read(k):
 las=laspy.read(io.BytesIO(get(f'ept-data/{k}.laz',ms.place['cache'])));c=np.asarray(las.classification);keep=~np.isin(c,(7,18))
 p=np.column_stack([np.asarray(las.x)[keep],np.asarray(las.y)[keep]]);z=np.asarray(las.z)[keep]
 if not len(p):return None
 d,i=ms.place['tree'].query(p,distance_upper_bound=11);n=d<11
 return (i[n],p[n],z[n]) if n.any() else None
def main(scratch):
 G={m:Rails(k) for m,k in KINDS.items()};N={m:dict(np.load(scratch/f'net_{m}.npz')) for m in G};S=json.load(open(scratch/'services.json'))
 ST,_,w=stations.build(G,N,S,log=lambda *a:None);ST=[s for s in ST if not s.under];P=[];tag=[]
 for i,s in enumerate(ST):
  for j,p in enumerate(s.plats):
   L=p['L']
   for q in np.arange(p['a']-24,p['b']+24,2.):x=L.at(q,0);u=L.at(q+.5,0)-x;P.append(x);tag.append((i,j,q,float(np.interp(q,L.s,L.y)),*(u/np.hypot(*u)),p['g']))
 P=np.array(P);tag=np.array(tag);U=utm(P);cache=scratch/'ept';e=json.loads(get('ept.json',cache));lo=np.array(e['bounds'][:3]);size=e['bounds'][3]-lo[0]
 want={d:{tuple(c) for o in np.array(np.meshgrid((-9,0,9),(-9,0,9))).reshape(2,-1).T for c in np.unique(np.floor((U+o-lo[:2])/(size/2**d)).astype(int),axis=0)} for d in range(DEPTH+1)};seen=set()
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
  print(len(seen),'blocks');list(pool.map(lambda k:get(f'ept-data/{k}.laz',cache) and None,seen))
 V=utm(P+tag[:,4:6]*1.)-U;V/=np.hypot(*V.T)[:,None];right=np.column_stack([V[:,1],-V[:,0]]);D=defaultdict(list)
 with cf.ProcessPoolExecutor(initializer=ms.setup,initargs=(U,cache)) as pool:
  for r in pool.map(read,sorted(seen),chunksize=8):
   if r:
    i,p,z=r;o=((p-U[i])*right[i]).sum(1);a=((p-U[i])*V[i]).sum(1)
    for t in np.unique(tag[i,0]*100+tag[i,1]):k=tag[i,0]*100+tag[i,1]==t;D[int(t)].append(np.column_stack([tag[i[k],2]+a[k],o[k]*tag[i[k],6],z[k]-tag[i[k],3]]))
 np.savez_compressed(scratch/'platforms.npz',**{str(k):np.vstack(v).astype(np.float32) for k,v in D.items()});out=[]
 runs=lambda f,q,least,join:[r for r in merge([(x,x+4) for x,v in zip(q,f) if v],join) if r[1]-r[0]>=least]
 for i,s in enumerate(ST):
  for j,p in enumerate(s.plats):
   A=np.vstack(D[i*100+j]) if i*100+j in D else np.zeros((0,3));e=stations.EDGE[s.mode];far=float(np.median(p['far']));c=p['L'].at((p['a']+p['b'])/2,0)
   on=A[(A[:,0]>p['a']-20)&(A[:,0]<p['b']+20)&(A[:,1]>e+.5)&(A[:,1]<min(far-.3,7))];mid=on[(on[:,0]>p['a']+4)&(on[:,0]<p['b']-4)]
   hi=(mid[:,2]>1.1)&(mid[:,2]<1.75);low=(mid[:,2]>-.2)&(mid[:,2]<.7);n=int(hi.sum()+low.sum());high=n>60 and hi.sum()>.5*n;q=np.arange(p['a'],p['b'],4.)
   roof=[];rise=[]
   for x in q:
    v=on[(on[:,0]>=x)&(on[:,0]<x+4)][:,2];top=v[(v>(3.2 if high else 2.2))&(v<7.2)];near=top[np.abs(top-np.median(top))<.9] if len(top) else top;roof.append(len(near)>max(3,.42*len(v)));k=v[(v>-.2)&(v<1.75)];rise.append(not high and len(k)>3 and (k>1.1).mean()>.55)
   y=mid[hi if high else low][:,2];out.append(dict(m=s.mode,n=s.name,at=[round(float(c[0]),1),round(float(c[1]),1)],seen=n,high=bool(high),up=round(float(np.median(y)),2) if len(y) else None,
    roof=[[float(round(u-p['a'])),float(round(v-p['a']))] for u,v in runs(roof,q,4,4)],pad=[[float(round(u-p['a'])),float(round(v-p['a']))] for u,v in runs(rise,q,4,4)]))
   print(s.mode,s.name,j,out[-1]['seen'],'HIGH' if high else 'low',out[-1]['up'],'roof',out[-1]['roof'],'pad',out[-1]['pad'],round(p['b']-p['a']))
 json.dump(out,open(Path(__file__).with_name('platforms.json'),'w'),separators=(',',':'))
def merge(r,join):
 out=[]
 for a,b in r:
  if out and a-out[-1][1]<=join:out[-1]=(out[-1][0],b)
  else:out.append((a,b))
 return out
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
