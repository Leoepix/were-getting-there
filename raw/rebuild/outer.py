"""Land and water around the city limit, so the map does not end in the air.

    python outer.py SCRATCH          (needs numpy, pillow, scipy, shapely)

Heights are AWS Terrain Tiles (USGS 3DEP here), water and parks are the
OpenStreetMap snapshots in raw/. Cells are the game's 128 m tiles. Within
NEAR tiles of the city a cell has heights every 32 m, beyond it its corners.
Corners on the city's own edge copy the city terrain. Writes map/outer.bin
and adds the far half of boundary rivers to map/water.bin and the last stretch of
boundary roads to map/transit."""
import concurrent.futures as cf,io,json,math,sys,urllib.request
from pathlib import Path
import numpy as np,shapely as sh
from PIL import Image
from scipy.ndimage import distance_transform_cdt
from graph import EAST,city_streets,osm,pack,place,root,unpack
URL='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';Z=13
NEAR,FAR=4,20
def elevation(cache):
 cache.mkdir(parents=True,exist_ok=True);n=2**Z;tiles={}
 def get(k):
  f=cache/f'{Z}_{k[0]}_{k[1]}.png'
  if not f.exists():f.write_bytes(urllib.request.urlopen(f'{URL}{Z}/{k[0]}/{k[1]}.png',timeout=60).read())
  a=np.asarray(Image.open(io.BytesIO(f.read_bytes())).convert('RGB'),float)
  return k,a[...,0]*256+a[...,1]+a[...,2]/256-32768
 def sample(x,z):
  lon=np.asarray(x)/EAST-75.1636;lat=np.radians(39.9524-np.asarray(z)/110990)
  u=(lon+180)/360*n*256-.5;v=(1-np.arcsinh(np.tan(lat))/math.pi)/2*n*256-.5
  i,j=np.floor(u).astype(int),np.floor(v).astype(int);a,b=u-i,v-j
  need={(int(p),int(q)) for di in(0,1) for dj in(0,1) for p,q in np.unique(np.column_stack([(i+di)//256,(j+dj)//256]),axis=0)}-tiles.keys()
  with cf.ThreadPoolExecutor(12) as pool:tiles.update(pool.map(get,need))
  def px(i,j):
   out=np.empty(len(i));t=np.column_stack([i//256,j//256])
   for k in np.unique(t,axis=0):
    m=(t==k).all(1);out[m]=tiles[tuple(k.tolist())][j[m]%256,i[m]%256]
   return out
  return (1-a)*(1-b)*px(i,j)+a*(1-b)*px(i+1,j)+(1-a)*b*px(i,j+1)+a*b*px(i+1,j+1)
 return sample
def areas(name):
 out=[]
 for e in json.load(open(root/f'raw/{name}.json'))['elements']:
  if e['type']=='way':
   g=[place(q) for q in e['geometry'] if q]
   if len(g)>3:out.append(sh.Polygon(g))
   continue
  sides={'outer':[],'inner':[]}
  for m in e.get('members',[]):
   g=[place(q) for q in m.get('geometry',[]) if q]
   if len(g)>1 and m.get('role') in sides:sides[m['role']].append(sh.LineString(g))
  # Lines cut at the query box do not close; polygonize drops them.
  a,b=(sh.union_all(sh.get_parts(sh.polygonize(sh.get_parts(sh.node(sh.MultiLineString(s)))))) if s else sh.Polygon() for s in (sides['outer'],sides['inner']))
  out.append(a.difference(b))
 return sh.union_all([sh.make_valid(p) for p in out])
def roads(city,cells,d,lo):
 """OpenStreetMap roads outside the limit: painted in the city's border
 tiles, where the city layers stop, and as ribbons on the land beyond."""
 names=json.load(open(root/'map/transit/index.json'));T={k:unpack(root/f'map/transit/{k}.bin') for k in names}
 have=[sh.LineString(g) for g in city_streets()]
 for t in (t for p in T.values() for t in p.values()):
  t['main']=[r for r in t['main'] if len(r)<7]
  have+=[sh.LineString([(r[0][0],r[0][2]),(r[1][0],r[1][2])]) for r in t['main']+t['way']]
 have=sh.STRtree(have);out={};n=0
 for g,w,mode,bridge in osm():
  if len(g)<2:continue
  line=sh.LineString(g)
  if bridge and line.length>300:continue
  g=sh.get_coordinates(sh.segmentize(line,16));s=0
  for a,b in zip(g,g[1:]):
   L=math.dist(a,b);s+=L
   if L<.05:continue
   m=(a+b)/2;i,j=(int(v) for v in np.floor(m/128));k=str(i*4096+j);a_,b_=np.round(a,2).tolist(),np.round(b,2).tolist()
   if (i,j) in city:
    if bridge or d[i-lo[0]-1:i-lo[0]+2,j-lo[1]-1:j-lo[1]+2].max()==0:continue
    if len(have.query(sh.Point(m),predicate='dwithin',distance=9)):continue
    pad=w/2+2
    for u in range(math.floor((min(a[0],b[0])-pad)/128),math.floor((max(a[0],b[0])+pad)/128)+1):
     for v in range(math.floor((min(a[1],b[1])-pad)/128),math.floor((max(a[1],b[1])+pad)/128)+1):
      page=T.get(f'{u//8}_{v//8}')
      if page is None or (u,v) not in city:continue
      page.setdefault(str(u*4096+v),dict(bike=[],way=[],track=[],main=[],buried=[]))['main'].append([[a_[0],0,a_[1]],[b_[0],0,b_[1]],round(w,2),False,round(s-L,2),mode,'edge']);n+=1
   elif i*4096+j in cells:out.setdefault(k,[]).append([*a_,*b_,round(w,1)])
 for k,p in T.items():pack(root/f'map/transit/{k}.bin',p)
 print(n,'boundary road pieces',sum(map(len,out.values())),'outside')
 return out
def main(scratch):
 city={}
 for u,v in json.load(open(root/'map/index.json')):
  for k,t in unpack(root/f'map/{u}_{v}.bin').items():
   k=int(k);i=(k+2048)//4096;city[i,k-i*4096]=t['h']
 I=np.array(list(city));lo=I.min(0)-FAR-1;grid=np.ones(I.max(0)-lo+FAR+2,bool);grid[tuple((I-lo).T)]=0
 d=distance_transform_cdt(grid,'chessboard');cells=[(int(i+lo[0]),int(j+lo[1]),int(d[i,j])) for i,j in np.argwhere((d>0)&(d<=FAR))]
 water,park=areas('water'),areas('parks');sh.prepare(water);sh.prepare(park)
 pts={}
 for i,j,q in cells:
  n=4 if q<=NEAR else 1
  for b in range(n+1):
   for a in range(n+1):pts.setdefault((i*4+a*4//n,j*4+b*4//n),0)
 K=np.array(list(pts));X,Y=K[:,0]*32.,K[:,1]*32.
 h=elevation(scratch/'terrarium')(X,Y);wet=sh.contains_xy(water,X,Y)
 h=np.where(wet&(h<3),0,h);pts=dict(zip(map(tuple,K.tolist()),np.round(h*100).astype(int).tolist()))
 for (i,j),v in city.items():
  for b in range(5):
   for a in range(5):
    if a%4 and b%4:continue
    if (i*4+a,j*4+b) in pts:pts[i*4+a,j*4+b]=v[b*8*33+a*8]
 out={}
 for i,j,q in cells:
  n=4 if q<=NEAR else 1;s=128/n
  c=np.array([(i*128+(a+.5)*s,j*128+(b+.5)*s) for b in range(n) for a in range(n)])
  w,p=sh.contains_xy(water,*c.T),sh.contains_xy(park,*c.T)
  out[i*4096+j]=[[pts[i*4+a*4//n,j*4+b*4//n] for b in range(n+1) for a in range(n+1)],''.join('w' if x else 'p' if y else '-' for x,y in zip(w,p))]
 # The county water layer stops in mid-river at the limit. Add the rest of
 # wide rivers inside the city's border tiles.
 pages=unpack(root/'map/water.bin') if not (scratch/'water0.bin').exists() else unpack(scratch/'water0.bin')
 if not (scratch/'water0.bin').exists():(scratch/'water0.bin').write_bytes((root/'map/water.bin').read_bytes())
 known=sh.union_all([sh.make_valid(sh.Polygon(p[0],p[1:])) for t in pages.values() for p in t if len(p[0])>2]).buffer(.05)
 rest=water.difference(known).buffer(-6).buffer(6.5,join_style='mitre').difference(known);big=sh.MultiPolygon([p for p in sh.get_parts(rest) if p.geom_type=='Polygon' and p.area>6000]);added=0
 sh.prepare(big)
 for i,j in city:
  if d[i-lo[0]-1:i-lo[0]+2,j-lo[1]-1:j-lo[1]+2].max()==0:continue
  g=big.intersection(sh.box(i*128,j*128,i*128+128,j*128+128))
  for p in sh.get_parts(g):
   if p.geom_type!='Polygon' or p.area<4:continue
   pages.setdefault('+'+str(i*4096+j),[]).append([np.round(np.array(r.coords)[:-1],2).tolist() for r in (p.exterior,*p.interiors)]);added+=1
 pack(root/'map/water.bin',pages);road=roads(city,out,d,lo)
 pack(root/'map/outer.bin',dict(cell=out,road=road,way={}))
 print(len(cells),'cells',len(pts),'heights',added,'river pieces',(root/'map/outer.bin').stat().st_size)
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
