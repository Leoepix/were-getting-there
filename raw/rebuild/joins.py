"""Resolve grade discrepancies at matching path ends before tiling.
A geometric crossing on the interior of two profiles is not a junction.
"""
import math,heapq,json,zlib
from pathlib import Path
from collections import defaultdict
def solve(pages,kind,limit):
 segments=[seg for page in pages.values() for tile in page.values() for seg in tile[kind]]
 links=defaultdict(list);owners=defaultdict(list);height={};ends=set()
 def key(p,seg):return p[0],p[2],seg[5] if kind=='track' else 'road'
 for seg in segments:
  a,b=seg[:2];u,v=key(a,seg),key(b,seg)
  if seg[4]==0:ends.add(u)
  for p,k in [(a,u),(b,v)]:owners[k].append(p)
 for k,pts in owners.items():
  if len(pts)%2:ends.add(k)
 def node(p,seg):
  k=key(p,seg)
  return k if k in ends else (*k,p[1])
 for seg in segments:
  a,b=seg[:2];u,v=node(a,seg),node(b,seg)
  cost=limit*math.hypot(a[0]-b[0],a[2]-b[2])
  links[u].append((v,cost));links[v].append((u,cost))
  for k,p in [(u,a),(v,b)]:height[k]=max(height.get(k,-math.inf),p[1])
 heap=[(-v,k)for k,v in height.items()];heapq.heapify(heap)
 while heap:
  neg,u=heapq.heappop(heap)
  if -neg<height[u]:continue
  for v,w in links[u]:
   if -neg-w>height[v]:
    height[v]=-neg-w;heapq.heappush(heap,(neg+w,v))
 # Stage the update to keep original node keys until both ends are sampled.
 edits=[(p,round(height[node(p,seg)],2))for seg in segments for p in seg[:2]]
 print(kind,'endpoint corrections',sum(y>p[1]+.01 for p,y in edits))
 for p,y in edits:p[1]=y
if __name__=='__main__':
 out=Path(__file__).resolve().parents[2]/'map/transit'
 pages={k:json.loads(zlib.decompress((out/(k+'.bin')).read_bytes(),-15)) for k in json.load(open(out/'index.json'))}
 solve(pages,'track',.048);solve(pages,'way',.085)
 for k,page in pages.items():
  tmp=out/(k+'.part')
  tmp.write_bytes(zlib.compress(json.dumps(page,separators=(',',':')).encode(),4)[2:-4]);tmp.replace(out/(k+'.bin'))
