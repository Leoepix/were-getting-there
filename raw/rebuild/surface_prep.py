"""Turn the downloads named in docs/ground.md into what surface.py reads.

    python -I surface_prep.py SCRATCH

SCRATCH/dl holds the unpacked downloads, SCRATCH/work receives the results.
Needs numpy, rasterio, pyogrio and a network connection for WorldCover."""
import math,sys,zlib
from pathlib import Path
import numpy as np,pyogrio,rasterio
from rasterio.windows import Window,from_bounds
scratch=Path(sys.argv[1]);dl,work=scratch/'dl',scratch/'work';work.mkdir(exist_ok=True)

def polygons():
 """GeoPackages, because box queries on the shapefiles take minutes."""
 for name,out,col in(('imp/PhiladelphiaImperviousSurfaces2015.shp','imp.gpkg','FCODE'),('lu/PhillyPlanning_Land_Use.shp','use.gpkg','C_DIG3')):
  m,_,g,f=pyogrio.raw.read(dl/name,columns=[col])
  pyogrio.raw.write(work/out,g,[f[0].astype(str).astype('int32')],[col],geometry_type='MultiPolygon',crs=m['crs'],driver='GPKG',promote_to_multi=True)

def cover():
 """Level 2 (2 ft cells) of the land cover raster. GDAL reads the tables of
 this file geodatabase but not its rasters, so the blocks are unpacked here.
 Each is 128 x 128 bytes, then a mask."""
 table=next((dl/'lc').rglob('a0000000c.gdbtable'));L=2
 a,_,_,f=pyogrio.raw.read(table,read_geometry=False,where=f'rrd_factor={L}');d=dict(zip(a['fields'],f))
 r,c,b=d['row_nbr'],d['col_nbr'],d['block_data'];w,h=216480>>L,242880>>L
 t=rasterio.transform.from_origin(2645348,307894,.5*2**L,.5*2**L)
 with rasterio.open(work/'lc.tif','w',driver='GTiff',width=w,height=h,count=1,dtype='uint8',crs='EPSG:2272',transform=t,tiled=True,blockxsize=512,blockysize=512,compress='deflate') as o:
  for R in range(0,h//128+1,4):
   A=np.zeros((512,w+512),'uint8')
   for i in np.flatnonzero((r>=R)&(r<R+4)):
    y,x=(r[i]-R)*128,c[i]*128;A[y:y+128,x:x+128]=np.frombuffer(zlib.decompress(bytes(b[i])),'uint8')[:16384].reshape(128,128)
   n=min(512,h-R*128)
   if n>0:o.write(A[:n,:w],1,window=Window(0,R*128,w,n))

def world():
 """ESA WorldCover on the map's own 10 m grid."""
 east=111320*math.cos(math.radians(39.9524));x0,z0,nx,nz=-13000,-24500,3700,3700
 lon=(x0+(np.arange(nx)+.5)*10)/east-75.1636;lat=39.9524-(z0+(np.arange(nz)+.5)*10)/110990;out=np.zeros((nz,nx),'uint8')
 for tile in('N39W078','N39W075'):
  with rasterio.open(f'/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{tile}_Map.tif') as d:
   m=(lon>=d.bounds.left)&(lon<d.bounds.right)
   if not m.any():continue
   L=lon[m];w=from_bounds(L.min()-1e-3,lat.min()-1e-3,L.max()+1e-3,lat.max()+1e-3,d.transform).round_offsets().round_lengths()
   A=d.read(1,window=w,boundless=True,fill_value=0);t=d.window_transform(w)
   i=((L-t.c)/t.a).astype(int).clip(0,A.shape[1]-1);j=((lat-t.f)/t.e).astype(int).clip(0,A.shape[0]-1);out[:,m]=A[j][:,i]
 np.savez_compressed(work/'wc.npz',q=out,x0=x0,z0=z0)

polygons();cover();world()
