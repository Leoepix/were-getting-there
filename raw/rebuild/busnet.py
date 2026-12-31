"""Streets past the city line that buses use, for busmatch.py: Overture's road
segments (OpenStreetMap, ODbL) cut at their connectors, outside the city limit,
joined to the city's own street ends.

python busnet.py <scratch>  ->  <scratch>/outer.json  [[name, class, a, b, one, points], ...]
a and b are node numbers: city nodes as in map/network.bin, others from 1e7 up."""
import json,math,sys,collections
from pathlib import Path
import numpy as np,shapely as sh,shapely.ops
from graph import root,unpack
import overture as ov
BOX=(-75.46,39.78,-74.76,40.20);EAST=ov.EAST
USE={'motorway','trunk','primary','secondary','tertiary','residential','unclassified','living_street','service'}
def main(dest):
 f=dest/'roads.parquet'
 if not f.exists():
  import pyarrow as pa,pyarrow.compute as pc,pyarrow.parquet as pq
  ov.BOX=BOX;t=ov.fetch('transportation','segment',pc.field('subtype')=='road')
  t=[{k:r[k] for k in('names','class','geometry','connectors','access_restrictions','subclass')} for r in t if r['class'] in USE];pq.write_table(pa.Table.from_pylist(t),f)
 import pyarrow.parquet as pq
 # The city: the union of its tiles is ragged, so its own streets say where it ends.
 city=unpack(root/'map/network.bin')['street']
 lines=[(r[2],r[3],sh.LineString(r[6])) for r in city if len(r[6])>1 and r[1]!='CITY BOUNDARY' and r[5] not in('TRL','PATH','WALK')];T=sh.STRtree([l[2] for l in lines])
 pages=set(map(tuple,json.load(open(root/'map/suburb/index.json'))['pages']))
 near=lambda p:(math.floor(p[0]/1024),math.floor(p[1]/1024))
 ids={};out=[];cut=0;c=dest/'county.wkb'
 if not c.exists():
  import pyarrow.compute as pc
  ov.BOX=(-75.2,39.94,-75.1,40.0);c.write_bytes(next(r['geometry'] for r in ov.fetch('divisions','division_area',(pc.field('subtype')=='county')&(pc.field('class')=='land')) if r['names']['primary'].startswith('Philadelphia')))
 poly=max(sh.get_parts(sh.transform(sh.from_wkb(c.read_bytes()),lambda q:np.column_stack([(q[:,0]+75.1636)*EAST,(39.9524-q[:,1])*110990]))),key=lambda g:g.area)
 print('city km2',round(poly.area/1e6));sh.prepare(poly);inn=poly.buffer(-12);sh.prepare(inn)
 for r in pq.read_table(f).to_pylist():
  g=[((x+75.1636)*EAST,(39.9524-y)*110990) for x,y in sh.get_coordinates(sh.from_wkb(r['geometry']))];L=sh.LineString(g)
  if inn.contains(L) or not any(near(p) in pages for p in (g[0],g[-1],g[len(g)//2])):continue
  if r['class']=='service' and r['subclass'] in('parking_aisle','driveway'):continue
  one=0;shut=False
  for a in r['access_restrictions'] or []:
   if a['access_type']!='denied':continue
   w=a.get('when') or {};
   if w.get('heading')=='backward' and not w.get('mode'):one|=1
   elif w.get('heading')=='forward' and not w.get('mode'):one|=2
  name=(r['names'] or {}).get('primary') or '';C=[(c['at'],c['connector_id']) for c in r['connectors'] or []]
  C=sorted(C)
  if one==3:one=0
  for (s,a),(t,b) in zip(C,C[1:]):
   q=sh.ops.substring(L,s,t,normalized=True)
   if q.geom_type!='LineString' or q.length<.2 or inn.contains(q):continue
   na=ids.setdefault(a,10**7+len(ids));nb=ids.setdefault(b,10**7+len(ids));p=[[round(x,2),round(z,2)] for x,z in sh.get_coordinates(q)]
   parts=[q] if not poly.intersects(q) else [x for x in sh.get_parts(q.difference(poly)) if x.length>.5]
   for x in parts:
    c=sh.get_coordinates(x);ends=[na if np.hypot(*(c[0]-p[0]))<.1 else None,nb if np.hypot(*(c[-1]-p[-1]))<.1 else None]
    for k in(0,1):
     if ends[k] is None or poly.distance(sh.Point(c[-k]))<9:
      # The city's street that takes over: its nearest corner.
      pt=sh.Point(c[-k]);best=None
      for j in T.query(pt,predicate='dwithin',distance=30):
       A,B,l=lines[j]
       for n,e in((A,l.coords[0]),(B,l.coords[-1])):
        d=math.dist(e,c[-k])
        if d<26 and (best is None or d<best[0]):best=d,n,e
      if best:out.append(['','link',ends[k],best[1],0,[c[-k].tolist(),list(best[2])]]) if ends[k] is not None and best[0]>.3 else None;cut+=1
      if ends[k] is None:
       ends[k]=best[1] if best else 10**8+len(out)
       if best:c=np.vstack([best[2],c]) if k==0 else np.vstack([c,best[2]])
    if one==2:c=c[::-1];ends=ends[::-1]
    out.append([name,r['class'],*map(int,ends),int(bool(one)),np.round(c,2).tolist()])
 json.dump(out,open(dest/'outer.json','w'));print(len(out),'pieces',cut,'joined to the city')
if __name__=='__main__':main(Path(sys.argv[1]))
