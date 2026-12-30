"""Compile facility lines and 3D transport paths into streamable pages."""
from city import *
from collections import Counter
from functools import lru_cache
from shapely.geometry import shape
from shapely.ops import linemerge
stats=Counter()
outline=read('City_Limits')[0][0].buffer(4)
sh.prepare(outline)
pages=defaultdict(dict)
def bucket(x,z):
 i,j=math.floor(x/128),math.floor(z/128)
 return pages[i//8,j//8].setdefault(i*4096+j,dict(bike=[],way=[],track=[],main=[],buried=[]))
def records(name):
 for f in sorted(Path().glob(name+'-*.gz')):
  yield from json.load(gzip.open(f))
def bikes():
 street={r['properties']['seg_id']:r for r in records('Street_Centerline')}
 g,_=read('Curbs')
 rings=sh.get_parts(sh.boundary(g))
 tree=sh.STRtree(rings)
 for f in records('Bike_Network'):
  if not f['geometry']:stats['null bike']+=1;continue
  p=f['properties'];kind=p['bikewaytyp'];stats[kind]+=1
  s=street.get(p['seg_id'])
  for path in parts(sh.transform(shape(f['geometry']),project)):
   if path.length<.1:continue
   if s:
    ref=sh.transform(shape(s['geometry']),project)
    if ref.geom_type=='LineString':
     a,b=[ref.project(sh.Point(point)) for point in [path.coords[0],path.coords[-1]]]
     if (a>b)!=(s['properties']['oneway']=='TF'):path=path.reverse()
   side=-1 if p['bikeside']=='Left' else 1
   if p['bikeflow']=='Contra':side=-side
   sides=[1,-1] if p['bikeside']=='Both' or 'both sides' in p['grouping'] or 'each side' in p['grouping'] else [side]
   for sign in sides:
    rays=[]
    for fract in [.28,.5,.72]:
     d=path.length*fract
     P=np.array(path.interpolate(d).coords[0])
     dx,dz=np.array(path.interpolate(d+.1).coords[0])-np.array(path.interpolate(max(0,d-.1)).coords[0])
     rays.append(sh.LineString([P,P+np.array([-dz,dx])*sign*15/max(.001,math.hypot(dx,dz))]))
    rays=np.array(rays);a,b=tree.query(rays,predicate='intersects')
    dist=sh.distance(sh.get_point(rays[a],0),sh.intersection(rays[a],rings[b]))
    nearest=[min(dist[a==i],default=0) for i in range(3)]
    curb=np.median(nearest)
    if not 2.3<curb<14:curb=4.9
    width=2.9 if 'two-way' in p['grouping'] else 1.65
    offset=curb-width/2-.26
    if kind=='Sharrow':offset=min(2.6,curb*.44)
    if kind=='Shared Use Sidepath':offset=curb+1.6
    # z increases south, hence positive GEOS offsets are travel-right.
    for line in parts(path.offset_curve(sign*offset,join_style='mitre',mitre_limit=2)):
     x,z,X,Z=line.bounds
     for i in range(math.floor((x-3)/128),math.floor((X+3)/128)+1):
      for j in range(math.floor((z-3)/128),math.floor((Z+3)/128)+1):
       for part in parts(sh.clip_by_rect(line,i*128-3,j*128-3,i*128+131,j*128+131)):
        bucket(i*128,j*128)['bike'].append([kind,width,xy(part),f['id'],sign,-1 if p['bikeflow']=='Contra' or len(sides)==2 and sign<0 else 1,round(line.project(sh.Point(part.coords[0])),3)])
@lru_cache(maxsize=512)
def page(u,v):
 file=dest/f'{u}_{v}.bin'
 return {k:{'h':np.array(t['h'],dtype=np.int16)} for k,t in json.loads(zlib.decompress(file.read_bytes(),-15)).items()} if file.exists() else {}
def dem(x,z):
 i,j=math.floor(x/128),math.floor(z/128)
 t=page(i//8,j//8).get(str(i*4096+j))
 if not t:return 0
 a,b=x/4-i*32,z/4-j*32
 k=math.floor(a)+33*math.floor(b);a%=1;b%=1;h=t['h']
 return ((1-a)*(1-b)*h[k]+a*(1-b)*h[k+1]+(1-a)*b*h[k+33]+a*b*h[k+34])/100
# Class 17 median elevations at measured positions. Other sites interpolate
# between abutments and use relative layers for stacked bridge spans.
deck=np.load('deck.npy') if Path('deck.npy').exists() else None
def measured(x,z,h):
 if deck is None or not (-2000<x<2140 and -1200<z<100):return None
 i=int(x+2050);j=int(z+1250);a=deck[i-2:i+3,j-2:j+3]
 v=a[np.isfinite(a)]
 if len(v)<6:return None
 y=float(np.median(v))
 if h+1<y<h+24 and not (x>1450 and abs(z+318-.226*(x-1350))<23 and y>25):return y
def lanes():
 # Preserve OSM motorway directions and lane counts. Avoid painting through
 # the cut, deck mesh, covered sections and the river.
 exclude=sh.union_all([sh.LineString(json.loads(zlib.decompress(base64.b64decode((root/'js/vine-data.js').read_text().split('"')[1]),-15))['axis']).intersection(sh.box(-1100,-950,-257,-560)).buffer(17),sh.LineString([(1350,-318),(2514,-57)]).buffer(16)])
 def paint(line,w,mode):
  if not outline.intersects(line):return
  for l in parts(line.intersection(outline).difference(exclude)):
   if l.length<1:continue
   s=0
   pts=xy(l.segmentize(24))
   for a,b in zip(pts,pts[1:]):
    d=math.dist(a,b)
    if d<.05:continue
    pad=w/2+2
    rec=[[a[0],0,a[1]],[b[0],0,b[1]],w,False,round(s,2),mode]
    for i in range(math.floor((min(a[0],b[0])-pad)/128),math.floor((max(a[0],b[0])+pad)/128)+1):
     for j in range(math.floor((min(a[1],b[1])-pad)/128),math.floor((max(a[1],b[1])+pad)/128)+1):
      bucket(i*128,j*128)['main'].append(rec)
    s+=d
    stats['highway segments']+=1
 for f in json.load(open(root/'raw/roads-major.json'))['elements']:
  t=f['tags'];mode=t.get('highway')
  if mode not in ('motorway','trunk') or any(t.get(k,'no')!='no' for k in ['tunnel','covered','bridge']):continue
  if mode=='trunk' and t.get('oneway')!='yes':continue
  n=t.get('lanes','2').split(';')[0]
  path=[(q['lon'],q['lat']) for q in f['geometry'] if q]
  if len(path)>1:paint(sh.LineString(project(np.array(path))),3.45*min(6,int(n) if n.isdigit() else 2)+1.1,mode)
 for cat,kind,layer,name,coords,mode,oid in json.load(open(root/'raw/tags.json')):
  if cat=='link' and kind not in ('b','t'):paint(sh.LineString(np.reshape(coords,(-1,2))/.3),4.9,mode)
def structures():
 tags=json.load(open(root/'raw/tags.json'))
 groups=defaultdict(list)
 major={r['id']:r for r in json.load(open(root/'raw/roads-major.json'))['elements']}
 for cat,kind,layer,name,coords,mode,oid in tags:
  rail=cat=='rail'
  if oid in (45333099,62154291):continue # East owns the Franklin deck
  if not rail and kind!='b':continue
  if rail and (kind=='t' or mode=='subway' and kind!='b'):
   path=sh.LineString(np.reshape(coords,(-1,2))/.3)
   for l in parts(path.intersection(outline)):
    if l.length<.1:continue
    pts=xy(l.segmentize(6))
    for a,b in zip(pts,pts[1:]):
     for i in range(math.floor((min(a[0],b[0])-13)/128),math.floor((max(a[0],b[0])+13)/128)+1):
      for j in range(math.floor((min(a[1],b[1])-13)/128),math.floor((max(a[1],b[1])+13)/128)+1):
       bucket(i*128,j*128)['buried'].append([a,b])
  if mode=='narrow_gauge' or kind=='t':continue
  if rail and mode=='subway' and kind!='b':continue
  line=sh.LineString(np.reshape(coords,(-1,2))/.3)
  if not outline.intersects(line):continue
  if not rail and ('Ben Franklin Bridge' in name or 'Benjamin Franklin Bridge' in name):continue
  if oid in major and not rail:
   tags0=major[oid]['tags']
   lanes=tags0.get('lanes','2').split(';')[0]
   width=3.45*min(6,int(lanes) if lanes.isdigit() else 2)+1.1
  else:width=4.9 if cat=='link' else 7.2
  groups[rail,kind=='b',max(1,min(3,layer)),mode,width,name if mode in ('subway','tram') else ''].append(line)
 # Use topologically connected runs, never fit each tile in isolation.
 yard=sh.box(-2176,-1408,-1152,512)
 vine=sh.box(-1098,-850,-259,-619)
 for (rail,bridge,layer,mode,w,name),lines in groups.items():
  for geom in parts(sh.line_merge(sh.MultiLineString(lines))):
   if not outline.intersects(geom):continue
   line=geom.intersection(outline)
   if rail:line=line.difference(yard)
   elif mode!='motorway' and line.intersects(vine):line=line.difference(vine)
   for piece in parts(line):
    if piece.length<1:continue
    path=piece.segmentize(6 if bridge else 4)
    points=np.array(path.coords);ds=np.hypot(*np.diff(points,axis=0).T);ds=np.r_[0,ds.cumsum()]
    floor=np.array([dem(*p) for p in points])
    grade=floor.copy()
    if bridge:
     # Relative deck height only where classified as bridge. Tie down at
     # grade if both ends stand on high ground above a cutting or river.
     length=ds[-1];base=np.interp(ds,[0,length],floor[[0,-1]])
     clearance=6.1*layer
     relief=max(0,clearance-np.percentile(base-floor,75))
     grade=base+np.minimum(np.minimum(ds,length-ds)*.063,relief)
     if not rail:
      pins=[(d,m) for d,p,h in zip(ds,points,floor) if (m:=measured(*p,h)) is not None]
      if len(pins)>=2:
       stats['lidar paths']+=1
       vals=np.array([v for _,v in pins])
       pins=[(d,v) for i,(d,v) in enumerate(pins) if abs(v-np.median(vals[max(0,i-3):i+4]))<2.3]
       if pins:
        grade=np.interp(ds,*zip(*([(0,floor[0])]+pins+[(length,floor[-1])])))
     grade=np.maximum(floor,grade)
    # Smooth out DEM wall and embankment pixels along each alignment.
    # Preserve clearance by raising low points, never lowering the deck.
    limit=.048 if rail else .085
    for i in range(1,len(grade)):grade[i]=max(grade[i],grade[i-1]-limit*(ds[i]-ds[i-1]))
    for i in range(len(grade)-2,-1,-1):grade[i]=max(grade[i],grade[i+1]-limit*(ds[i+1]-ds[i]))
    stats['rail bridge' if rail and bridge else 'rail' if rail else 'road bridge']+=1
    arr=np.round(np.column_stack([points[:,0],grade,points[:,1]]),2).tolist()
    for i,(a,b) in enumerate(zip(arr,arr[1:])):
     if math.hypot(a[0]-b[0],a[2]-b[2])<.03:continue
     tile=bucket((a[0]+b[0])/2,(a[2]+b[2])/2)
     tile['track' if rail else 'way'].append([a,b,w,bridge,round(ds[i],2),mode,name])
import base64
bikes();print(stats,flush=True);lanes();structures()
out=dest/'transit';out.mkdir(exist_ok=True)
for (u,v),data in pages.items():
 tmp=out/f'{u}_{v}.part';dump(tmp,data);tmp.replace(out/f'{u}_{v}.bin')
(out/'index.json').write_text(json.dumps([f'{u}_{v}' for u,v in pages]))
print(len(pages),stats,flush=True)
