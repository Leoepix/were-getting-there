"""Citywide map compiler. 8x8 pages of 128 m tiles. Run in snapshot directory."""
from prepare import *
import zlib,rasterio,pyproj
from rasterio.windows import Window
from collections import defaultdict
root=Path(__file__).resolve().parents[2]
dest=root/'map';dest.mkdir(exist_ok=True)
def read(l):
 with open(l+'.pkl','rb') as f:return pickle.load(f)
def load(l):
 g,m=read(l);return g,m,sh.STRtree(g)
def dump(path,obj):
 path.write_bytes(zlib.compress(json.dumps(obj,separators=(',',':')).encode(),4)[2:-4])
def xy(p):return np.round(sh.get_coordinates(p),2).tolist()
def parts(g):
 if g.geom_type.startswith('Multi') or g.geom_type=='GeometryCollection':
  for p in g.geoms:yield from parts(p)
 elif not g.is_empty:yield g
def polygons(p):return [xy(q)[:-1] for q in [p.exterior,*p.interiors]]
def water():
 out=[]
 for f in json.load(open(root/'raw/water.json'))['elements']:
  lines=[sh.LineString(project(np.array([[q['lon'],q['lat']] for q in m['geometry']]))) for m in f.get('members',[f]) if m.get('role')!='inner' and len(m.get('geometry',[]))>1 and all(m['geometry'])]
  if not lines:continue
  for line in parts(sh.line_merge(sh.MultiLineString(lines))):
   if line.is_closed:out.extend(parts(sh.Polygon(line).buffer(0)))
 return np.array(out),[],sh.STRtree(out)
def streets(g,m):
 return [[p[0],p[2],*p[3:],xy(line)] for p,line in zip(m,g)]
def add(t,layer,src,x,z,margin):
 geos,meta,idx=src
 bounds=x-margin,z-margin,x+128+margin,z+128+margin
 ids=idx.query(sh.box(*bounds))
 for k,clip in zip(ids,sh.clip_by_rect(geos[ids],*bounds)):
  for p in parts(clip):
   if layer in ['park','water']:
    if p.geom_type=='Polygon':t[layer].append(polygons(p))
   elif p.geom_type=='LineString' and p.length>.04:
    t[layer].append(([meta[k][1],xy(p),meta[k][0],meta[k][-1]] if layer=='s' else [xy(p)]))
def terrain(u,v):
 z,x=np.mgrid[0:1025:4,0:1025:4]
 X,Y=tr.transform((x+u*1024)/kx-75.1636,39.9524-(z+v*1024)/110990)
 a=((X-2646000)/3).astype(int);b=((310000-Y)/3).astype(int)
 i,j=a.min(),b.min()
 vals=dem.read(1,window=Window(i,j,int(a.max()-i+1),int(b.max()-j+1)),boundless=True,fill_value=dem.nodata)[b-j,a-i]
 good=np.isfinite(vals)&(vals!=dem.nodata)
 return np.rint(np.where(good,vals,0)*30.480061).astype(int),good
def buildings(page,u,v):
 rays=[];targets=[]
 for idx in bypage[u,v]:
  for p in parts(houses[idx]):
   if p.geom_type!='Polygon':continue
   a,b=centers[idx]
   t=page.get(int(a//128)*4096+int(b//128))
   if t is None:continue
   rings=polygons(p);pts=rings[0];sign=1 if p.exterior.is_ccw else -1
   faces=[0]*len(pts);fid,h=props[idx]
   t['b'].append([round(max(2.5,(h or 30)*.3048),2),rings,faces,fid])
   for n,((a,b),(c,d)) in enumerate(zip(pts,pts[1:]+pts[:1])):
    w=math.hypot(c-a,d-b)
    if w<1.25:continue
    x,z=(a+c)/2,(b+d)/2;dx,dz=sign*(d-b)/w,sign*(a-c)/w
    rays.append([[x+dx*.1,z+dz*.1],[x+dx*30,z+dz*30]]);targets.append((faces,n,sign,w,idx))
 if not rays:return
 lines=sh.linestrings(rays);q=sh.get_point(lines,0)
 def dist(tree,build):
  a,b=tree.query(lines,predicate='intersects')
  if build:
   valid=np.array([r[4] for r in targets])[a]!=b;a,b=a[valid],b[valid]
  h=np.full(len(lines),100.)
  np.minimum.at(h,a,sh.distance(q[a],tree.geometries[b]))
  return h
 street=dist(roads[2],False);gap=dist(bt,True)
 for k,(faces,n,sign,w,idx) in enumerate(targets):
  faces[n]=0 if gap[k]<.55 else sign*(2 if street[k]<gap[k] and w>2 else 1)
def write(u,v):
 H,G=terrain(u,v);page={}
 for i in range(8):
  for j in range(8):
   a,b=u*8+i,v*8+j;x,z=a*128,b*128
   if not boundary.intersects(sh.box(x,z,x+128,z+128)) and (a,b) not in owners:continue
   sl=np.s_[j*32:j*32+33,i*32:i*32+33]
   t=page[a*4096+b]=dict(b=[],s=[],c=[],a=[],rail=[],park=[],water=[],h=H[sl].flatten().tolist(),missing=int((~G[sl]).sum()))
   for layer,src,m in [('s',roads,16),('c',curbs,3),('rail',rail,3),('park',parks,1),('water',wet,1)]:add(t,layer,src,x,z,m)
 buildings(page,u,v)
 dump(dest/f'{u}_{v}.bin',page)
 return [len(page),sum(len(t['b']) for t in page.values()),sum(t['missing'] for t in page.values())]
if __name__=='__main__':
 boundary=read('City_Limits')[0][0];sh.prepare(boundary)
 roads=load('Street_Centerline');rail=load('Rail');parks=load('PPR_Properties');wet=water()
 rings=sh.get_parts(sh.boundary(read('Curbs')[0]));curbs=rings,[],sh.STRtree(rings)
 houses,props,bt=load('LI_BUILDING_FOOTPRINTS')
 centers=sh.get_coordinates(sh.centroid(houses));assert len(centers)==len(houses)
 bypage=defaultdict(list);owners=set()
 for idx,(x,z) in enumerate(centers):
  bypage[int(x//1024),int(z//1024)].append(idx);owners.add((int(x//128),int(z//128)))
 tr=pyproj.Transformer.from_crs(4326,6565,always_xy=True);dem=rasterio.open('full.tif')
 pages=sorted(set(bypage)|{(i,j) for i in range(-10,18) for j in range(-21,10) if boundary.intersects(sh.box(i*1024,j*1024,i*1024+1024,j*1024+1024))},key=lambda q:math.hypot(q[0],q[1]))
 dump(dest/'network.bin',dict(street=streets(*roads[:2]),rail=streets(*rail[:2])))
 (dest/'index.json').write_text(json.dumps(pages))
 print('pages',len(pages),flush=True)
 for n,(u,v) in enumerate(pages):
  if n%int(sys.argv[2])!=int(sys.argv[1]):continue
  print(n,u,v,*write(u,v),flush=True)
