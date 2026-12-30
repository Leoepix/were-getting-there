"""Render the geographic picker and supply county hydro polygons separately."""
from city import *
from PIL import Image,ImageDraw
import struct,zipfile
def hydro():
 with zipfile.ZipFile('hydro.zip') as f:
  data=f.read(next(n for n in f.namelist() if n.endswith('.shp')))
 a=100
 while a<len(data):
  size=struct.unpack_from('>i',data,a+4)[0]*2;a+=8
  if struct.unpack_from('<i',data,a)[0]==5:
   partsN,n=struct.unpack_from('<ii',data,a+36)
   starts=np.frombuffer(data,'<i4',partsN,a+44)
   points=project(np.frombuffer(data,'<f8',n*2,a+44+4*partsN).reshape(-1,2))
   rings=np.split(points,starts[1:])
   yield sh.build_area(sh.MultiLineString(rings))
  a+=size
def draw():
 limits=read('City_Limits')[0][0];roads,meta=read('Street_Centerline')
 water=sh.union_all(list(hydro()));sh.prepare(water)
 wet=(np.array([water]),[],sh.STRtree([water]))
 result={}
 for u,v in json.loads((dest/'index.json').read_text()):
  if not water.intersects(sh.box(u*1024,v*1024,u*1024+1024,v*1024+1024)):continue
  page=json.loads(zlib.decompress((dest/f'{u}_{v}.bin').read_bytes(),-15))
  for k in page:
   j=(int(k)+2048)%4096-2048;i=(int(k)-j)//4096
   tile={'water':[]};add(tile,'water',wet,i*128,j*128,1)
   if tile['water']:result[k]=tile['water']
 dump(dest/'water.bin',result)
 print('water',water.area,len(result),flush=True)
 img=Image.new('RGB',(2048,2240),'#132833');g=ImageDraw.Draw(img)
 def pts(r):return [tuple(q) for q in ((sh.get_coordinates(r)+[10752,21120])/14)]
 def fill(geo,color):
  for p in parts(geo):
   if p.geom_type=='Polygon':g.polygon(pts(p.exterior),fill=color)
 fill(limits,'#374951')
 for p in read('PPR_Properties')[0]:fill(p,'#487660')
 fill(water,'#196387')
 for r,m in zip(roads,meta):
  g.line(pts(r),fill='#749097',width=1)
 for r,m in zip(roads,meta):
  if m[1] in [1,2]:g.line(pts(r),fill='#ddbd7c' if m[1]==1 else '#9caeb0',width=3 if m[1]==1 else 2)
 img.save(dest/'atlas.png')
if __name__=='__main__':draw()
