"""Six more pages of land, so PATCO's last station has ground under it.

    python lindenwold.py        writes map/suburb/12_12 to 14_13, and adds to names.bin and index.json

The original map stopped at z 12288, 950 m short of Lindenwold. Streets and
heights come from net.py and the page format from pack.py, both looking at these
pages only. The other scripts here never write them (EXTRA in common.py), and
this one changes nothing outside them. Run it again after pack.py.

SRC needs Overture's segment, segsrc, connector, building, place, land_use,
land_cover, water and division_area for 39.80 to 39.955 north, -75.12 to -74.96
east. The heights are USGS 3DEP 1/3 arc second, read over the network."""
import common
from common import *
import pickle
from collections import defaultdict
NEW=[tuple(p) for p in common.EXTRA];common.pages=lambda:NEW
common.WORK=WORK=Path('/root/lw');WORK.mkdir(exist_ok=True)
import net,pack,land
from rasterio.features import rasterize
from rasterio.transform import Affine
NX,NZ=49152//8,48128//8
for m in(net,pack):m.pages=common.pages;m.WORK=WORK
net.meet=net.grade=lambda *a:None                                    # the city is ten kilometres away
def heights():
 """The 8 m grid: the finished pages where there are any, 3DEP elsewhere near the new ones."""
 import rasterio
 from rasterio.windows import from_bounds
 from scipy.ndimage import map_coordinates
 h=np.zeros((NZ+1,NX+1),'f4');u0,u1=min(p[0] for p in NEW)-1,max(p[0] for p in NEW)+2;v0,v1=min(p[1] for p in NEW)-1,max(p[1] for p in NEW)+2
 x=np.arange(u0*1024,u1*1024+1,8);z=np.arange(v0*1024,v1*1024+1,8);X,Z=np.meshgrid(x,z);lon,lat=degrees(X,Z);H=np.zeros(X.shape)
 for n,m in(('n40w075',lon>=-74.9999),('n40w076',lon<-74.9999)):
  with rasterio.open(f'/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/{n}/USGS_13_{n}.tif') as d:
   b=d.bounds;w=from_bounds(max(b.left,lon[m].min()-.002),lat.min()-.002,min(b.right,lon[m].max()+.002),lat.max()+.002,d.transform).round_offsets().round_lengths();a=d.read(1,window=w);T=d.window_transform(w)
   H[m]=map_coordinates(a,[(lat[m]-T.f)/T.e-.5,(lon[m]-T.c)/T.a-.5],order=1,mode='nearest')
 a,b=(z[0]-Z0)//8,(x[0]-X0)//8;h[a:a+len(z),b:b+len(x)]=H;edge()(h);return h
def edge():
 """Sets every point the new pages share with a finished one to that page's height."""
 E={}
 for u,v in json.load(open(dest/'index.json'))['pages']:
  if (u,v) not in NEW and any(abs(u-p)<2 and abs(v-q)<2 for p,q in NEW):E[u,v]=land.page(u,v)['h']/100
 def put(h):
  for (u,v),p in E.items():a,b=(v*1024-Z0)//8,(u*1024-X0)//8;h[a:a+129,b:b+129]=p
 return put
def cover():
 C=dict(walk=2,lot=3,drive=4,plaza=7,yard=8,pool=9,earth=10,wood=14,marsh=15,water=16,lawn=17,rough=19,turf=20,synth=21,tennis=22,court=23,play=27,track=26);T=Affine(8,0,X0,0,8,Z0);box=sh.union_all([sh.box(u*1024-50,v*1024-50,u*1024+1074,v*1024+1074) for u,v in NEW]);sh.prepare(box)
 def rows(k,*c):
  t=table(k);g=shapes(k,t);n=np.flatnonzero(sh.intersects(box,g));return [(sh.make_valid(g[i]).intersection(box),*(t[q][int(i)].as_py() for q in c)) for i in n]
 L=rows('land_use','class','subtype','surface');grid=np.full((NZ,NX),C['yard'],'uint8')
 paint=lambda q,c:rasterize([(q_,C[c]) for q_ in q],out=grid,transform=T) if q else None
 paint([g for g,c,s,_ in L if s in('park','recreation','cemetery','education') and 'Polygon' in g.geom_type],'lawn')
 paint([g for g,c,s,_ in L if c in('commercial','retail','industrial','railway') and 'Polygon' in g.geom_type],'rough')
 W=[g for g,s in rows('land_cover','subtype') if s=='forest' and 'Polygon' in g.geom_type];tree=np.zeros((NZ,NX),bool)
 if W:tree=rasterize([(g,1) for g in W],(NZ,NX),transform=T,dtype='uint8')>0
 G=[g.buffer(6) for g,*_ in rows('building')];built=rasterize([(g,1) for g in G],(NZ,NX),transform=T,dtype='uint8')>0
 grid[tree&~built]=np.where(np.isin(grid[tree&~built],(C['yard'],)),C['yard'],C['wood'])
 # Forest far from any house is woods, not yards.
 home=rasterize([(g.buffer(30),1) for g in G],(NZ,NX),transform=T,dtype='uint8')>0;grid[tree&~home]=C['wood'];tree&=~built
 out=[];add=lambda q,c,big=0:out.extend((p,C[c],big) for p in sh.get_parts(q) if p.geom_type=='Polygon' and p.area>12);lines=[]
 for g,c in rows('water','class'):
  if 'Polygon' in g.geom_type:add(g,'pool' if c=='swimming_pool' else 'water',int(g.area>900 and c!='swimming_pool'))
  elif 'LineString' in g.geom_type and c in('stream','river','canal','drain','ditch'):lines.append((g,C['water'],3 if c=='stream' else 1.6 if c in('drain','ditch') else 6))
 for g,c,s,f in L:
  if 'Polygon' not in g.geom_type:continue
  k={'playground':'play','track':'track'}.get(c)
  if c=='pitch':k={'artificial_turf':'synth','asphalt':'court','concrete':'court','acrylic':'tennis'}.get(f,'court' if g.area<900 else 'turf')
  if k:add(g,k)
 for g,c in rows('infrastructure','class'):
  if c=='parking' and 'Polygon' in g.geom_type:add(g,'lot')
 for g,c,s in rows('segment','class','subclass'):
  if s=='driveway' or c in('path','cycleway','track') or c=='footway' and s is None:lines.append((g,C['drive' if s=='driveway' else 'yard' if c=='cycleway' else 'earth' if c in('path','track') else 'walk'],3 if s=='driveway' or c=='track' else 2.6 if c=='cycleway' else 1.6))
 out.sort(key=lambda o:(0 if o[1]==C['water'] else 1 if o[1]==C['lot'] else 2,-o[0].area));pickle.dump(dict(tree=tree,grid=grid,areas=out,lines=lines),open(WORK/'cover.pkl','wb'));print(len(out),'outlines',len(lines),'lines')
def unit(*a):
 h=2166136261
 for v in a:h=((h^(int(v)&0xffffffff))*16777619)&0xffffffff;h^=h>>13
 h=(h*2654435761)&0xffffffff;return (h^h>>16)%100003/100003
def buildings():
 """Outlines from Overture. Kind and style are judged from class, size and the shops inside: there is no parcel record here."""
 uses=json.load(open(dest/'index.json'))['uses'];ID={(u[1] if u[1] else u[2]):i for i,u in reversed(list(enumerate(uses)))};N=pickle.load(open(WORK/'net.pkl','rb'));rows=N['rows']
 t=table('building').to_pandas();G=shapes('building');c=sh.get_coordinates(sh.centroid(G));ok=np.array([(int(x//1024),int(z//1024)) in NEW for x,z in c])&(sh.area(G)>14)&~t['class'].isin(['roof','bridge_structure','carport','shelter']).values;t=t[ok].reset_index(drop=True)
 G=np.array([max(sh.get_parts(sh.make_valid(g)),key=lambda q:q.area) for g in G[ok]],dtype=object)
 cut=[sh.LineString(r[2]).buffer(pack.width(r)/2+.3,cap_style='flat') for r in rows if not r[4]]+[sh.LineString(p[:,:2]).buffer(pack.width(rows[k],True)/2+.8,cap_style='flat') for L in(N['decks'],N['fills']) for k,p,_ in L]+[g.buffer(3,cap_style='flat') for g,b,u,_ in N['rail'] if not u]
 cut=np.array(cut,dtype=object);i,j=sh.STRtree(cut).query(G,'intersects');by=defaultdict(list);[by[a].append(b) for a,b in zip(i,j)];keep=np.ones(len(G),bool)
 for a,b in by.items():
  q=max((x for x in sh.get_parts(sh.difference(G[a],sh.union_all(cut[b]))) if x.geom_type=='Polygon'),key=lambda x:x.area,default=None)
  if q is None or q.area<28 or q.area<.4*G[a].area:keep[a]=False
  else:G[a]=q
 t=t[keep].reset_index(drop=True);G=sh.set_precision(sh.orient_polygons(sh.simplify(G[keep],.3)),.1);ok=(sh.get_type_id(G)==3)&(sh.area(G)>12);t=t[ok].reset_index(drop=True);G=G[ok]
 from pyarrow import parquet
 import re
 src=(Path(__file__).parent/'buildings.py').read_text();space={};exec(src[src.index('PLACES={'):src.index('OSM=dict')],space);PL=space['PLACES'];space2={};exec(src[src.index('OSM=dict'):src.index('USE=dict')],space2);OSM=space2['OSM']
 p=table('place').to_pandas();g=shapes('place');k=(p.confidence>.55).values&p.basic_category.isin(PL).values;T=sh.STRtree(G);trade=defaultdict(Counter);cat=p[k].basic_category.tolist();[trade[b].update([PL[cat[a]]]) for a,b in zip(*T.query(g[k],'dwithin',3))]
 A=sh.area(G);C=sh.get_coordinates(sh.centroid(G));near=T.query(G,'dwithin',.45);touch=Counter(int(a) for a,b in zip(*near) if a!=b and A[b]>45);kinds=Counter();out=[]
 for n in range(len(G)):
  a=A[n];h=t.height[n];x,z=C[n];o=OSM.get(t['class'][n] or '','');tr=trade.get(n);block=unit(x//110,z//110,5);own=unit(x*10,z*10,17);home=t['class'][n] in('house','detached','semidetached_house','terrace','bungalow','static_caravan')
  if o=='shed' or a<50 and not tr:k='shed'
  elif t['class'][n] in('apartments','dormitory'):k='flats'
  elif home:k='home'
  elif tr and (a>330 or not touch[n] and a>150):k=tr.most_common(1)[0][0]
  elif o:k=o
  elif a<330:k='home'
  elif a<1500:k='flats' if not tr else 'store'
  else:k='strip' if tr else 'warehouse'
  k={'supermarket':'store'}.get(k,k) if a<900 else k;k='strip' if k=='bigbox' and a<1200 or k=='store' and a>1500 else k
  if k=='home':
   tall=h==h and h>6
   k=('~colonial' if tall else '~ranch') if touch[n] else '~cape' if a<92 else ('~split' if block<.3 and a>105 else '~colonial' if own<.5 else '~house') if tall else '~split' if block<.22 and a>105 else '~ranch' if a>118 or block<.5 else '~cape'
   lo,hi={'~cape':(5.6,6.8),'~split':(6.2,7.2),'~ranch':(4.6,5.6)}.get(k,(7.6,9.2));h=min(hi,max(lo,h*1.18 if h==h else (lo+hi)/2))
   i=next(i for i,u in enumerate(uses) if u[1]==k and (u[2]=='row')==bool(touch[n]>0 and k=='~colonial'))
  else:h=min(5.2,max(2.5,h if h==h else 3.1)) if k=='shed' else min(40,max(4.6,h if h==h else 6.8));h=min(h,12.9) if k in('bigbox','strip','supermarket') else h;i=next((i for i,u in enumerate(uses) if u[2]==k and not u[1] and u[0]!='mixed'),ID['store'])
  kinds[k]+=1;out.append([G[n],round(float(h),1),i])
 # Which walls face a street: 0 shut, 1 open, 2 the front; the sign is the ring's turn.
 lines=np.array([sh.LineString(r[2]) for r in rows if not r[4] and r[0]!='service'],dtype=object);ST=sh.STRtree(lines);build=[]
 for n,(q,h,i) in enumerate(out):
  c=sh.get_coordinates(q.exterior)[:-1];s=1 if q.exterior.is_ccw else -1;d=np.roll(c,-1,0)-c;w=np.hypot(*d.T);mid=(c+np.roll(c,-1,0))/2;f=[];best=None;o=sh.Point(C[n]);l=lines[ST.query_nearest(o,all_matches=False)[0]];to=np.array(l.interpolate(l.project(o)).coords[0])-C[n];to/=max(1,np.hypot(*to))
  for k in range(len(c)):
   if w[k]<1.25:f.append(0);continue
   nn=np.array([s*d[k,1],-s*d[k,0]])/w[k];e=mid[k]+nn*.3;shut=any(b!=n and A[b]>45 for b in T.query(sh.Point(e),'dwithin',.1));f.append(0 if shut else s)
   if not shut and w[k]>2.4:v=float(nn@to)+min(1,w[k]/12)*.4;best=max(best or (-9,0),(v,k))
  if best:f[best[1]]=2*s
  build.append((q,h,i,f))
 pickle.dump((build,uses),open(WORK/'buildings.pkl','wb'));print(len(build),'buildings',kinds.most_common())
def main():
 keep={f:(root/f).read_bytes() for f in('raw/rig/crossings.json',)};src=net.SRC;tmp=Path('/root/lw/src');tmp.mkdir(exist_ok=True)
 for f in SRC.glob('*.parquet'):
  if not (tmp/f.name).exists():(tmp/f.name).symlink_to(f)
 np.save(tmp/'dem8.npy',heights());net.SRC=tmp;net.main();[(root/f).write_bytes(b) for f,b in keep.items()]
 h=np.load(WORK/'ground.npy');edge()(h);np.save(WORK/'ground.npy',h);cover();buildings()
 # New street names go after the ones the finished pages count on.
 f=dest/'names.bin';names=zlib.decompress(f.read_bytes(),-15).decode().split('\n');idx=json.load(open(dest/'index.json'));pack.CONTACT=[];pack.load();G=pack.G;N={n:i for i,n in reversed(list(enumerate(names)))}
 for (c,n,o),_ in G['S']:
  if n not in N:N[n]=len(names);names.append(n)
 G['names']=N;edge()(G['ground'])
 for p in NEW:print(p,pack.write(p))
 z=zlib.compressobj(9,zlib.DEFLATED,-15);f.write_bytes(z.compress('\n'.join(names).encode())+z.flush());idx['pages']=sorted({tuple(p) for p in idx['pages']}|set(NEW));(dest/'index.json').write_text(json.dumps(idx,separators=(',',':')))
if __name__=='__main__':main()
