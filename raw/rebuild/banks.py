"""Cut the land at the waterline of the tidal rivers, retaining exact
shore vertices. Keep x,z in metres so the runtime can apply local grades."""
from atlas import *
from collections import defaultdict
surfaces=dest/'banks';surfaces.mkdir(exist_ok=True)
main=max(parts(sh.union_all(list(hydro()))),key=lambda p:p.area)
# Leave upstream impoundments and non-tidal streams at their own DEM levels.
region=sh.union_all([sh.box(-9000,-1850,20000,10500),sh.box(750,-18500,20000,-1850)])
main=main.intersection(region).simplify(.22)
sh.prepare(main)
pages=json.loads((dest/'index.json').read_text());ids=[]
def tris(p):
 if p.area<1e-7:return []
 return np.round(sh.get_coordinates(sh.get_parts(sh.constrained_delaunay_triangles(p))).reshape(-1,4,2)[:,:3].reshape(-1),3).tolist()
for u,v in pages:
 if not main.intersects(sh.box(u*1024,v*1024,u*1024+1024,v*1024+1024)):continue
 result={}
 sub=main.intersection(sh.box(u*1024-2,v*1024-2,u*1024+1026,v*1024+1026))
 for i in range(u*8,u*8+8):
  for j in range(v*8,v*8+8):
   x,z=i*128,j*128
   rect=sh.box(x,z,x+128,z+128)
   water=sub.intersection(rect)
   if water.area<.01:continue
   banks=sub.boundary.intersection(rect)
   edge=[xy(a.segmentize(2)) for a in parts(banks) if a.length>.01]
   # Only replace cells touched by water. Render untouched triangles as before.
   X,Z=np.meshgrid(np.arange(x,x+128,4),np.arange(z,z+128,4))
   grid=sh.box(X.ravel(),Z.ravel(),X.ravel()+4,Z.ravel()+4)
   wet=np.flatnonzero(sh.intersects(water,grid))
   remain=sh.difference(grid[wet],water)
   cuts=sh.get_parts(sh.constrained_delaunay_triangles(remain))
   land=np.round(sh.get_coordinates(cuts).reshape(-1,4,2)[:,:3].reshape(-1),3).tolist()
   result[i*4096+j]=[wet.tolist(),land,tris(water),edge]
 if result:
  ids.append(f'{u}_{v}');dump(surfaces/f'{u}_{v}.bin',result)
(surfaces/'index.json').write_text(json.dumps(ids))
print('tidal pages',len(ids))
