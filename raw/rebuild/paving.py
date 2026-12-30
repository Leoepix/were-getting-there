"""Identify connected public pavement by centerline support. Carve out non-road
blocks using the holes of the original curb polygons. Split before rendering."""
from city import *
g,m=read('Curbs')
roads,_=read('Street_Centerline')
points=sh.line_interpolate_point(roads,.5,normalized=True)
a,b=sh.STRtree(points).query(g,predicate='contains')
count=np.bincount(a,minlength=len(g))
# Exclude isolated parcels picked up by occasional misaligned centerlines.
pick=(count>=50)&(sh.area(g)/np.maximum(count,1)<2500)
print('connected networks',sum(pick),'street midpoints',sum(count[pick]),flush=True)
tree=sh.STRtree(g[pick]);summary=[]
for u,v in json.load(open(dest/'index.json')):
 f=dest/f'{u}_{v}.bin'
 page=json.loads(zlib.decompress(f.read_bytes(),-15))
 bounds=(u*1024-1,v*1024-1,u*1024+1025,v*1024+1025)
 local=sh.clip_by_rect(tree.geometries[tree.query(sh.box(*bounds))],*bounds)
 for key,t in page.items():
  j=(int(key)+2048)%4096-2048;i=(int(key)-j)//4096
  x=i*128;z=j*128
  t['pave']=[polygons(q) for piece in sh.clip_by_rect(local,x-.25,z-.25,x+128.25,z+128.25) for q in parts(piece) if q.geom_type=='Polygon' and q.area>.01]
  summary.append(len(t['pave']))
 tmp=f.with_suffix('.partial');dump(tmp,page);tmp.replace(f)
print('paved tiles',sum(bool(n) for n in summary))
