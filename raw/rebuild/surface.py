"""Ground surface classes for every city tile, from public data.

    python surface.py SCRATCH PART PARTS     then     python surface.py SCRATCH pack

SCRATCH holds the unpacked downloads named in docs/ground.md. Each 1024 m
page becomes a 2048 x 2048 grid of 50 cm cells. The class of a cell comes
from the City's 2015 planimetric survey. Where that says only "vegetated",
the 2018 land cover, the land use map and OpenStreetMap say what kind.
Needs numpy, scipy, shapely 2, rasterio, pyogrio and pyproj."""
import json,math,sys,zlib
from pathlib import Path
import numpy as np,pyogrio,pyproj,rasterio,shapely as sh
from rasterio import features
from rasterio.transform import Affine
from rasterio.windows import Window
from scipy import ndimage as nd
root=Path(__file__).resolve().parents[2]
EAST=111320*math.cos(math.radians(39.9524))
to_ft=pyproj.Transformer.from_crs(4326,2272,always_xy=True);to_deg=pyproj.Transformer.from_crs(2272,4326,always_xy=True)
# The survey layers are NAD83, the map's WGS84 web exports sit about 0.9 m
# north of them. Measured by matching building outlines in six districts.
SHIFT=(-.2,-.88)
S,PAD,CELL=1024,32,.5
N=int(S/CELL)+2*PAD
(NONE,ROAD,WALK,LOT,DRIVE,ALLEY,PATIO,PLAZA,YARD,POOL,EARTH,INFIELD,BALLAST,SOIL,WOOD,MARSH,WATER,LAWN,GARDEN,ROUGH,
 TURF,SYNTH,TENNIS,COURT,GREEN,SAND,TRACK,PLAY,RUNWAY)=range(29)
OUTSIDE=np.zeros(101,'uint8');OUTSIDE[[10,20,30,40,50,60,80,90,95]]=WOOD,ROUGH,LAWN,ROUGH,29,SOIL,WATER,MARSH,MARSH
NAMES='none road walk lot drive alley patio plaza yard pool earth infield ballast soil wood marsh water lawn garden rough turf synth tennis court green sand track play runway town'.split()
def feet(x,z):return to_ft.transform((np.asarray(x)-SHIFT[0])/EAST-75.1636,39.9524-(np.asarray(z)-SHIFT[1])/110990)
def local(p):
 a,b=to_deg.transform(p[:,0],p[:,1]);return np.column_stack([(a+75.1636)*EAST+SHIFT[0],(39.9524-b)*110990+SHIFT[1]])
def read(path,box,col=None):
 x,z,X,Z=box;a,b=feet([x,X,x,X],[z,z,Z,Z])
 _,_,g,f=pyogrio.raw.read(path,columns=[col] if col else [],bbox=(min(a)-9,min(b)-9,max(a)+9,max(b)+9))
 if not len(g):return np.array([]),np.array([])
 g=sh.clip_by_rect(sh.transform(sh.from_wkb(g),local),x-3,z-3,X+3,Z+3);bad=~sh.is_valid(g);g[bad]=sh.make_valid(g[bad])
 return g,f[0].astype(str).astype(int) if col else None
def paint(shapes,T,dtype='uint8',size=N):
 if not isinstance(shapes,list):shapes=list(shapes)
 g=np.array([q for q,_ in shapes]);x,z=T.c,T.f;g=sh.clip_by_rect(g,x-2,z-2,x+size*T.a+2,z+size*T.e+2) if len(g) else g
 shapes=[(q,v) for q,(_,v) in zip(g,shapes) if q is not None and not q.is_empty]
 return features.rasterize(shapes,(size,size),transform=T,fill=0,dtype=dtype) if shapes else np.zeros((size,size),dtype)
def openstreetmap(path):
 """Local polygons with their tags. Closed running tracks are their lane."""
 def place(g):return [((q['lon']+75.1636)*EAST,(39.9524-q['lat'])*110990) for q in g if q]
 out=[]
 for e in json.load(open(path))['elements']:
  t=e['tags']
  if e['type']=='way':
   g=place(e['geometry'])
   if len(g)<2:continue
   if t.get('leisure')=='track' and t.get('area')!='yes':p=sh.LineString(g).buffer(3.6)
   elif t.get('aeroway') in('runway','taxiway') and g[0]!=g[-1]:continue
   elif len(g)>3:p=sh.make_valid(sh.Polygon(g))
   else:continue
  else:
   side={'outer':[],'inner':[]}
   for m in e.get('members',[]):
    g=place(m.get('geometry',[]))
    if len(g)>1 and m.get('role') in side:side[m['role']].append(sh.LineString(g))
   a,b=(sh.union_all(sh.get_parts(sh.polygonize(sh.get_parts(sh.node(sh.MultiLineString(s)))))) if s else sh.Polygon() for s in (side['outer'],side['inner']))
   p=a.difference(b)
  if not p.is_empty:out.append((p,t))
 return np.array([p for p,_ in out]),[t for _,t in out]
def kind(t):
 """OpenStreetMap tags -> (rank, surface). Only what the survey cannot say."""
 s,f=t.get('sport','') or '',t.get('surface','') or ''
 if t.get('leisure')=='pitch':
  if 'tennis' in s or 'pickle' in s:return 9,TENNIS
  if any(k in s for k in('basketball','hockey','skat','handball','four_square','shuffle')) and 'field' not in s:return 9,COURT
  if 'volley' in s and f=='sand':return 9,SAND
  if 'baseball' in s or 'softball' in s:return 7,INFIELD
  if f in('artificial_turf','tartan'):return 8,SYNTH
  return 6,TURF
 if t.get('leisure')=='track':return 9,TRACK
 if t.get('leisure')=='playground':return 5,PLAY
 g=t.get('golf')
 if g in('green','tee'):return 7,GREEN
 if g=='bunker' or t.get('natural') in('sand','beach') or t.get('landuse')=='sand':return 8,SAND
 if g=='fairway':return 6,TURF
 if g=='rough' or t.get('natural') in('scrub','grassland','heath') or t.get('landuse') in('meadow','farmland','brownfield','greenfield'):return 3,ROUGH
 if t.get('natural') in('wetland','mud'):return 4,MARSH
 if t.get('natural')=='wood' or t.get('landuse')=='forest':return 2,WOOD
 return None
def big(mask,area,reach=2):
 """Patches that survive an opening, so slivers of misfit do not count."""
 m=nd.binary_opening(mask,iterations=reach)
 lab,n=nd.label(m)
 if not n:return m
 keep=np.bincount(lab.ravel())>=area/CELL**2;keep[0]=False
 return keep[lab]
def classify(u,v,src):
 x0,z0=u*S-PAD*CELL,v*S-PAD*CELL;box=(x0,z0,x0+N*CELL,z0+N*CELL);T=Affine(CELL,0,x0,0,CELL,z0);rect=sh.box(*box)
 g,code=read(src['imp'],box,'FCODE')
 F=paint(zip(g,code),T,'uint16') if len(g) else np.zeros((N,N),'uint16')
 lu,use=read(src['use'],box,'C_DIG3');U=paint(zip(lu,use),T,'uint16') if len(lu) else np.zeros((N,N),'uint16')
 X,Z=np.meshgrid(x0+(np.arange(N)+.5)*CELL,z0+(np.arange(N)+.5)*CELL);a,b=feet(X.ravel(),Z.ravel())
 t=src['cover'].transform;i=((a-t.c)/t.a).astype(int);j=((b-t.f)/t.e).astype(int)
 C=src['cover'].read(1,window=Window(i.min(),j.min(),i.max()-i.min()+1,j.max()-j.min()+1),boundless=True,fill_value=0)[j-j.min(),i-i.min()].reshape(N,N)
 # OpenStreetMap, lowest rank first
 geo,tags,tree=src['osm'];ranked=sorted(((kind(tags[k]),k) for k in tree.query(rect) if kind(tags[k])),key=lambda q:(q[0][0],-geo[q[1]].area))
 M=paint([(geo[k],c) for (_,c),k in ranked],T)
 # Mappers tag a ball field's dirt as sand
 dirt=(M==SAND)&(paint([(geo[k],1) for (_,c),k in ranked if c==INFIELD],T)>0)
 home=(U>=111)&(U<=129);rough=(U>=911)|((U>=311)&(U<=319));industry=((U>=311)&(U<=319))|((U>=512)&(U<=518))|(U>=911)
 air=paint([(p,1) for p in src['air'] if p.intersects(rect)],T)>0
 out=np.zeros((N,N),'uint8')
 wet=paint([(p,1) for p in src['water'](u,v)],T)>0
 # Growing ground: what kind
 canopy=C==1
 thick=nd.uniform_filter(canopy.astype('float32'),35)>.78
 grow=np.full((N,N),LAWN,'uint8')
 grow[home]=GARDEN;grow[rough]=ROUGH
 # Closed canopy is woodland in open space, and elsewhere only where it is
 # large. Between houses it is a few yard trees over grass.
 lot=(U>=111)&(U<=419);grow[big(thick&~lot,400)]=WOOD;grow[big(thick&~home,4000,4)]=WOOD
 for c in(ROUGH,WOOD,MARSH,TURF,SYNTH,GREEN,SAND):
  m=M==c
  if c==WOOD:m&=nd.uniform_filter(canopy.astype('float32'),35)>.35
  grow[m]=c
 grow[(M==INFIELD)]=TURF
 soil=big(C==3,12,1);grow[soil&~np.isin(M,[SAND,SYNTH,MARSH])]=SOIL
 grow[(soil&(M==INFIELD))|dirt]=INFIELD
 still=big(C==4,25,1);grow[still]=WATER
 # Paved ground: what kind
 slab=np.full((N,N),PLAZA,'uint8');slab[home]=PATIO;slab[industry]=YARD
 slab[(U==0)|(U==511)]=WALK
 green=np.isin(C,[1,2,3])
 for codes,value in((( 1000,1020),ROAD),((2210,),WALK),((2200,),LOT),((2230,),DRIVE),((2240,),ALLEY),((2260,),POOL),((2300,),EARTH),((2310,),BALLAST)):
  out[np.isin(F,codes)]=value
 m=F==2220;out[m]=slab[m]
 island=(F==1010)|(F==2250);seen=nd.uniform_filter(green.astype('float32'),7)>.5
 out[island]=np.where(seen[island],LAWN,WALK)
 # Mud and reeds where the survey sees water beside the drawn river, and
 # along the last two metres of a growing bank
 lab,n=nd.label(grow==WATER)
 if n and wet.any():
  touch=np.zeros(n+1,bool);touch[np.unique(lab[nd.binary_dilation(wet,iterations=8)])]=True;touch[0]=False;grow[touch[lab]]=MARSH
 if wet.any():grow[nd.binary_dilation(wet,iterations=4)&~np.isin(grow,[TURF,SYNTH,GREEN])]=MARSH
 m=(F==9999)|((F==0)&(C>0));out[m]=grow[m]
 # "Vegetated" also fills the survey's gaps, such as the strip between a
 # sidewalk and a wall. Thin ones the land cover calls paved go to a neighbour.
 out[m&~nd.binary_opening(m,np.ones((4,4)))&(nd.uniform_filter(green.astype('float32'),5)<.5)]=NONE
 # Changes between 2015 and 2018, only in patches too big to be misfit
 paved=np.isin(C,[6,7]);now=big((F==9999)&paved,80,3);out[now]=np.where(home,PATIO,YARD)[now]
 gone=big(np.isin(F,[2200,2220,2300])&np.isin(C,[2,3]),120,4);out[gone]=grow[gone]
 # Mapped sport surfaces inside paved or bare ground
 hard=np.isin(out,[LOT,PATIO,PLAZA,YARD,WALK,EARTH,DRIVE])&(F!=2210)
 for c in(TENNIS,COURT,TRACK):
  m=(M==c)&(F>0)&(F!=1000)&(F!=1810);out[m]=c
 m=(M==PLAY)&hard;out[m]=PLAY
 m=(M==INFIELD)&np.isin(out,[EARTH,SOIL]);out[m]=INFIELD
 m=(M==SYNTH)&(F>0)&(F!=1810);out[m]=SYNTH
 m=air&np.isin(F,[1000,1020,2200,2220,0])&np.isin(C,[6,7]);out[m]=RUNWAY
 # Under a building or a bridge. Lots cleared since get rubble ground.
 page=src['tiles'](u,v);under=paint([(p if p.is_valid else p.buffer(0),1) for p in page[sh.intersects(sh.envelope(page),rect)]] if len(page) else [],T)>0;foot=nd.binary_dilation(under,iterations=2)
 lost=big((F==1810)&~foot,20,2)
 out[(F==1810)|np.isin(F,[1200,1210,1220])]=NONE
 out[lost]=np.select([np.isin(C,[1,2])[lost],(C==3)[lost]],[ROUGH,SOIL],EARTH)
 known=out>0
 # Past the edge of the City's survey: the 10 m satellite map
 if not known.all():
  far=(F==0)&(C==0)&(nd.distance_transform_edt(~known)>6 if known.any() else True);w,wx,wz=src['world']
  near=w[((Z[far]-wz)/10).astype(int),((X[far]-wx)/10).astype(int)];out[far]=OUTSIDE[near];known=out>0
 if known.any() and not known.all():
  d,(p,q)=nd.distance_transform_edt(~known,return_indices=True);fill=out[p,q];near=d<=400/CELL
  # A pool or court never runs under a wall
  fill[np.isin(fill,[POOL,WATER,TENNIS,COURT,TRACK])&~known]=WALK
  out=np.where(near,fill,NONE)
 if (out>0).any():out=features.sieve(out,7,connectivity=4).astype('uint8')
 out[wet&~nd.binary_dilation(~wet,iterations=3)]=WATER
 # Nobody sees more than a metre in under a wall. Repeat the cell to the west.
 hidden=nd.binary_erosion(under,iterations=2);at=np.where(hidden,0,np.arange(N));out=out[np.arange(N)[:,None],np.maximum.accumulate(at,1)]
 return out,g[np.isin(code,[2200])] if len(g) else g
def sources(scratch):
 d=scratch/'dl';geo,tags=openstreetmap(d/'osm/osm.json')
 cache={}
 def tiles(u,v):
  out=[]
  for a in range(u-1,u+2):
   for b in range(v-1,v+2):
    f=root/f'map/{a}_{b}.bin'
    if (a,b) not in cache:cache[a,b]=[sh.Polygon(q[1][0],q[1][1:]) for t in json.loads(zlib.decompress(f.read_bytes(),-15)).values() for q in t['b'] if len(q[1][0])>2] if f.exists() else []
    out+=cache[a,b]
  if len(cache)>30:cache.clear()
  return np.array(out)
 pool=json.loads(zlib.decompress((root/'map/water.bin').read_bytes(),-15))
 def water(u,v):
  out=[]
  for i in range(u*8-1,u*8+9):
   for j in range(v*8-1,v*8+9):
    for q in pool.get(str(i*4096+j),[])+pool.get('+'+str(i*4096+j),[]):
     if len(q[0])>2:p=sh.Polygon(q[0],q[1:]);out.append(p if p.is_valid else p.buffer(0))
  return out
 w=np.load(scratch/'work/wc.npz')
 _,_,g,_=pyogrio.raw.read(d/'air/PhillyAirport_Airside_Pavement.shp',columns=[])
 return dict(imp=scratch/'work/imp.gpkg',use=scratch/'work/use.gpkg',cover=rasterio.open(scratch/'work/lc.tif'),
  osm=(geo,tags,sh.STRtree(geo)),air=sh.make_valid(sh.transform(sh.from_wkb(g),local)),tiles=tiles,water=water,world=(w['q'],int(w['x0']),int(w['z0'])))
# Parking stalls. The survey gives each lot's outline and islands, not its
# lines. Fit 2.7 x 5.4 m stalls in back to back rows with 6.3 m aisles to it.
G=.45;WIDE,DEEP,AISLE=6,12,14;BAY=2*DEEP+AISLE
def stalls(p):
 """Rows of stalls as (x, z, angle step, count, side). Angles are 1/256 of
 a half turn because the page stores them in a byte."""
 if p.area<220:return []
 w=np.zeros(256)
 for ring in sh.get_parts(sh.get_rings(p)):
  q=sh.get_coordinates(ring);d=np.diff(q,axis=0);np.add.at(w,np.rint(np.arctan2(d[:,1],d[:,0])/math.pi*256).astype(int)%256,np.hypot(*d.T))
 w=w[:128]+w[128:];w=np.convolve(np.r_[w[-2:],w,w[:2]],[.5,1,1,1,.5],'valid');best=(0,)
 for step in (int(w.argmax()),int(w.argmax())+128):
  a=step*math.pi/256;c,s=math.cos(a),math.sin(a)
  r=sh.transform(p,lambda q:np.column_stack([q[:,0]*c+q[:,1]*s,-q[:,0]*s+q[:,1]*c]));u,v,U,V=r.bounds
  W,H=int((U-u)/G)+2,int((V-v)/G)+2
  if W*H>4e7:continue
  m=features.rasterize([(r,1)],(H,W),transform=Affine(G,0,u,0,G,v),fill=0,dtype='uint8')
  I=np.pad(m.astype('int32').cumsum(0).cumsum(1),((1,0),(1,0)));B=DEEP+10
  if H<=B or W<=WIDE:continue
  full=(I[B:,WIDE:]-I[:-B,WIDE:]-I[B:,:-WIDE]+I[:-B,:-WIDE])==B*WIDE
  # full[y,x]: a box of stall plus the start of its aisle, top row y
  for o in range(BAY):
   up,down=full[(o-10)%BAY::BAY],full[(o+DEEP)%BAY::BAY]
   A=up.sum(0)+down.sum(0)
   for k in range(WIDE):
    n=int(A[k::WIDE].sum())
    if n>best[0]:best=(n,step,o,k,full,u,v,c,s)
 if best[0]<6:return []
 n,step,o,k,full,u,v,c,s=best;out=[]
 for side,first in((-1,(o-10)%BAY),(1,(o+DEEP)%BAY)):
  for y in range(first,full.shape[0],BAY):
   row=full[y,k::WIDE].astype(int);e=np.flatnonzero(np.diff(np.r_[0,row,0]))
   for a,b in zip(e[::2],e[1::2]):
    if b-a<3:continue
    Y=v+(y+(B_SPINE if side<0 else 0))*G
    for q in range(int(a),int(b),100):
     X=u+(k+q*WIDE)*G;out.append((X*c-Y*s,X*s+Y*c,step,min(100,int(b)-q),side))
 return out
B_SPINE=DEEP+10
def all_stalls(scratch):
 _,_,g,f=pyogrio.raw.read(scratch/'work/imp.gpkg',columns=['FCODE'],where='FCODE=2200');rows=[]
 for p in sh.transform(sh.from_wkb(g),local):
  for q in sh.get_parts(p if p.is_valid else sh.make_valid(p)):
   if q.geom_type=='Polygon':rows+=stalls(q)
 pages={}
 for r in rows:
  x,z,k,n,side=r;a=k*math.pi/256;c,s=math.cos(a),math.sin(a);L=n*2.7;D=side*5.4
  xs=[x+t*c-d*s for t in(0,L) for d in(0,D)];zs=[z+t*s+d*c for t in(0,L) for d in(0,D)]
  for u in range(math.floor(min(xs)/S),math.floor(max(xs)/S)+1):
   for v in range(math.floor(min(zs)/S),math.floor(max(zs)/S)+1):pages.setdefault(f'{u}_{v}',[]).append([round(x-u*S,2),round(z-v*S,2),k,n,side])
 print('stalls',sum(r[3] for r in rows),'rows',len(rows));return pages
# Range coder with adaptive bits. Three yes/no questions, then a class. The
# starting odds are trained on the whole city and shipped once in the index.
def coder():
 from numba import njit
 @njit(cache=True)
 def tile(q,P,out,learn):
  """q 256x256 classes, P odds (uint16 of 4096 that the bit is 0). Returns bytes."""
  lo=0;rng=0xffffffff;cache=0;size=1;n=0;T=256
  def_at=0
  for y in range(T):
   for x in range(T):
    c=q[y,x]
    w=q[y,x-1] if x>0 else 0;a=q[y-1,x] if y>0 else 0;b=q[y-1,x+1] if y>0 and x<T-1 else 0;d=q[y-1,x-1] if y>0 and x>0 else 0
    f=q[y-1,x+2] if y>0 and x<T-2 else 0;h=q[y-2,x] if y>1 else 0
    k=int(a==w)|int(b==w)<<1|int(f==w)<<2|int(d==w)<<3|int((q[y,x-2] if x>1 else 0)==w)<<4|int(h==w)<<5
    k|=int((q[y-2,x+1] if y>1 and x<T-1 else 0)==w)<<6|int((q[y-2,x-1] if y>1 and x>0 else 0)==w)<<7|int((q[y,x-3] if x>2 else 0)==w)<<8|int((q[y-1,x-2] if y>0 and x>1 else 0)==w)<<9
    phase=0;tree=1;left=5
    while True:
     if phase==0:slot=k;bit=int(c!=w)
     elif phase==1:slot=1024+(int(b!=a)|int(d!=a)<<1|int(f!=b)<<2|int(d==w)<<3);bit=int(c!=a)
     elif phase==2:slot=1040+int(d==b);bit=int(c!=b)
     else:left-=1;bit=(c>>left)&1;slot=1056+w*32+tree;tree=tree*2+bit
     if learn:
      out[slot*2+bit]+=1
     else:
      p=int(P[slot]);r=(rng>>12)*p
      if bit:lo+=r;rng-=r;P[slot]=p-(p>>5)
      else:rng=r;P[slot]=p+((4096-p)>>5)
      if P[slot]<32:P[slot]=32
      if P[slot]>4064:P[slot]=4064
      while rng<(1<<24):
       rng=(rng<<8)&0xffffffff
       if lo<0xff000000 or lo>0xffffffff:
        carry=lo>>32
        while size:
         out[n]=(cache+carry)&255;n+=1;cache=255;size-=1
        cache=(lo>>24)&255
       size+=1;lo=(lo<<8)&0xffffffff
     if phase==3:
      if left==0:break
     elif not bit:break
     else:
      phase+=1
      if phase==1 and a==w:phase=2
      if phase==2 and (b==w or b==a):phase=3
  if learn:return 0
  for _ in range(5):
   if lo<0xff000000 or lo>0xffffffff:
    carry=lo>>32
    while size:
     out[n]=(cache+carry)&255;n+=1;cache=255;size-=1
    cache=(lo>>24)&255
   size+=1;lo=(lo<<8)&0xffffffff
  return n
 return tile
def outside(scratch,dest):
 """Land past the limit, 10 m cells, only where map/outer.bin has land."""
 w=np.load(scratch/'work/wc.npz');q=OUTSIDE[w['q']];x0,z0,nx,nz=-12800,-23296,3328,3584
 i,j=x0-int(w['x0']),z0-int(w['z0']);q=q[j//10:j//10+nz,i//10:i//10+nx].copy();q=np.pad(q,((0,nz-q.shape[0]),(0,nx-q.shape[1])),'edge')
 cells=json.loads(zlib.decompress((root/'map/outer.bin').read_bytes(),-15))['cell'];use=np.zeros(q.shape,bool)
 for k in map(int,cells):
  a=(k+2048)//4096;b=k-a*4096;X=(a*128-x0)/10;Z=(b*128-z0)/10;use[max(0,int(Z)-1):int(Z)+15,max(0,int(X)-1):int(X)+15]=True
 q[~use]=0;out=zlib.compress(q.tobytes(),9)[2:-4];(dest/'outer.bin').write_bytes(out);print('outer',len(out))
def verge(u,v,grid):
 """The survey's roadway can reach a metre or two past the City's curb line,
 which the game draws. Give such strips to the ground beside them."""
 K=16;q=np.zeros((2048+2*K,)*2,'uint8');streets=[]
 for a in(-1,0,1):
  for b in(-1,0,1):
   g=grid(u+a,v+b)
   if g is None:continue
   x,z=K+a*2048,K+b*2048;X,Z=max(0,x),max(0,z);U,V=min(len(q),x+2048),min(len(q),z+2048)
   q[Z:V,X:U]=g[Z-z:V-z,X-x:U-x]
 for a in(-1,0,1):
  for b in(-1,0,1):
   f=root/f'map/{u+a}_{v+b}.bin'
   if not f.exists():continue
   for t in json.loads(zlib.decompress(f.read_bytes(),-15)).values():
    for p in t.get('pave') or[]:
     if len(p[0])>2:streets.append(sh.make_valid(sh.Polygon(p[0],[r for r in p[1:] if len(r)>2])))
 if not streets:return q[K:-K,K:-K]
 inside=paint([(p,1) for p in streets],Affine(CELL,0,u*S-K*CELL,0,CELL,v*S-K*CELL),size=len(q))>0
 stray=(q==ROAD)&~inside;y,x=np.ogrid[-3:4,-3:4]
 lane=nd.binary_opening(np.pad(stray,4,'edge'),x*x+y*y<=6.5)[4:-4,4:-4]
 strip=stray&~lane&(nd.distance_transform_edt(~inside)<=6)
 far,(i,j)=nd.distance_transform_edt((q==ROAD)|(q==NONE)|(q==WATER)|(q==POOL)|inside,return_indices=True)
 fill=strip&(far<=8);q[fill]=q[i,j][fill];return q[K:-K,K:-K]
SLOTS=1056+32*32
def tiles_of(q):
 for i in range(8):
  for j in range(8):yield i*8+j,q[j*256:j*256+256,i*256:i*256+256]
def main(scratch,args):
 grids=scratch/'work/grids';grids.mkdir(exist_ok=True)
 pages=json.loads((root/'map/index.json').read_text())
 if args[0]=='pack':
  raw=lambda u,v:np.load(grids/f'{u}_{v}.npz')['q'] if (grids/f'{u}_{v}.npz').exists() else None
  tile=coder();count=np.zeros(SLOTS*2,'int64');P0=np.zeros(SLOTS,'uint16');blank=np.zeros(0,'uint16')
  for u,v in pages[::3]:
   for _,q in tiles_of(np.load(grids/f'{u}_{v}.npz')['q'].astype('int64')):
    if q.any():tile(q,P0,count,True)
  zero,one=count[::2],count[1::2];P0=np.clip(np.rint((zero+.4)/(zero+one+.8)*4096),32,4064).astype('uint16')
  dest=root/'map/ground';dest.mkdir(exist_ok=True);rows=all_stalls(scratch);total=0;hist=np.zeros(32,'int64')
  for u,v in pages:
   head=np.zeros(65,'<u4');body=b'';q=verge(u,v,raw);hist+=np.bincount(q.ravel(),minlength=32)
   for k,t in tiles_of(q.astype('int64')):
    if t.any():
     out=np.zeros(200000,'uint8');P=P0.copy();n=tile(t,P,out,False);body+=out[1:n].tobytes()
    head[k+1]=len(body)
   r=rows.get(f'{u}_{v}',[]);a=np.array([[round(x*20),round(z*20),k|(0 if s<0 else 256),n] for x,z,k,n,s in r],'<i2').reshape(-1,4)
   # Offsets are after the header; rows of stalls follow the last tile
   data=head.tobytes()+a.shape[0].to_bytes(4,'little')+a.tobytes()+body;(dest/f'{u}_{v}.bin').write_bytes(data);total+=len(data)
  outside(scratch,dest)
  (dest/'odds.bin').write_bytes(P0.astype('<u2').tobytes())
  print('pages',len(pages),'bytes',total);print({n:round(hist[k]*CELL**2/1e6,2) for k,n in enumerate(NAMES)},'km2')
  return
 src=sources(scratch);part,parts=map(int,args)
 for n,(u,v) in enumerate(pages):
  f=grids/f'{u}_{v}.npz'
  if n%parts!=part or f.exists():continue
  q,_=classify(u,v,src);np.savez_compressed(f,q=q[PAD:-PAD,PAD:-PAD]);print(n,u,v,flush=True)
if __name__=='__main__':main(Path(sys.argv[1]).resolve(),sys.argv[2:])
