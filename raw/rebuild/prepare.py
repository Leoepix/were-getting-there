from pathlib import Path
import numpy as np,shapely as sh,json,gzip,math,pickle,sys
kx=111320*math.cos(math.radians(39.9524))
def project(coords):
 return (coords+[75.1636,-39.9524])*[kx,-110990]
def compile_layer(name):
 geoms=[];meta=[]
 for path in sorted(Path().glob(name+'-*.gz')):
  data=json.load(gzip.open(path))
  keep=[f for f in data if f['geometry']]
  if len(keep)<len(data):print('null',name,len(data)-len(keep))
  g=sh.from_geojson([json.dumps(f['geometry']) for f in keep],on_invalid='ignore')
  for i in np.flatnonzero(sh.is_missing(g)):
   from shapely.geometry import shape
   g[i]=shape(keep[i]['geometry'])
  g=sh.transform(g,project)
  if name in ('LI_BUILDING_FOOTPRINTS','PPR_Properties','Curbs'):
   bad=~sh.is_valid(g)
   g[bad]=sh.buffer(g[bad],0)
  geoms.extend(g)
  for f in keep:
   p=f['properties']
   meta.append([f['id'],p.get('approx_hgt')] if name.startswith('LI_') else [f['id'],p.get('class'),p.get('streetlabe'),p.get('fnode_'),p.get('tnode_'),p.get('oneway'),p.get('st_type')])
 if not geoms:raise ValueError(name)
 print(name,len(geoms),sh.total_bounds(geoms),flush=True)
 with open(name+'.pkl','wb') as out:pickle.dump((np.array(geoms),meta),out)
if __name__=='__main__':
 for name in sys.argv[1:]:compile_layer(name)
