"""Willow Grove in detail: the mall in parts, its lots, islands, stalls, trees
and lamps. Writes map/suburb/willow.json for js/willow-grove.js.

    curl -o osm.json "https://api.openstreetmap.org/api/0.6/map.json?bbox=-75.128,40.136,-75.112,40.147"
    python willowgrove.py osm.json

Outlines, parking aisles, grass and entrances are OpenStreetMap's (ODbL). Stalls
are fitted to the mapped aisles; trees and lamps are placed by rule. Roof
heights are judged: three storeys from the low side of the hill (88 m), with
the carousel's door on the top floor (99 m). Needs numpy and shapely."""
import json,math,sys,random
from pathlib import Path
import numpy as np,shapely as sh
root=Path(__file__).resolve().parents[3]
EAST=111320*math.cos(math.radians(39.9524));NORTH=110990
E=json.load(open(sys.argv[1]))['elements']
N={e['id']:((e['lon']+75.1636)*EAST,(39.9524-e['lat'])*NORTH) for e in E if e['type']=='node'}
W=[(e.get('tags',{}),[N[i] for i in e['nodes'] if i in N],e['id']) for e in E if e['type']=='way']
poly=lambda p:sh.Polygon(p).buffer(0)
r1=lambda g:[[round(x,1),round(z,1)] for x,z in np.array(g.exterior.coords)[:-1]]
parts=lambda g,k=1:[p for p in sh.get_parts(g) if p.geom_type=='Polygon' and p.area>k]
ids={i:poly(p) for t,p,i in W if len(p)>3}

# ---- the mall, cut where its stores meet. TOP is the roof in metres above the sea; BASE the highest ground at each part's walls, read in the running game.
mall=ids[90952464];cut=lambda a,b,c,d:mall.intersection(sh.box(a,b,c,d))
P={'primark':cut(3340,-21100,3425,-20928),'macys':cut(3405,-20782,3503.5,-20500),'bloomingdales':cut(3543.65,-21000,3700,-20700),'west':cut(3200,-21000,3319.95,-20800)}
P['hall']=mall.difference(sh.union_all(list(P.values())).buffer(.02)).buffer(-.05).buffer(.05)
NAME=dict(primark='Primark · Willow Grove',macys="Macy's · Willow Grove",bloomingdales="Bloomingdale's · Willow Grove",west='Nordstrom Rack · Willow Grove',hall='Willow Grove Park Mall')
TOP=dict(primark=107,macys=108,bloomingdales=107.5,west=107.5,hall=106)
BASE=json.loads((Path(__file__).parent/'hand/willow-base.json').read_text())
mallparts=[]
for k,g in P.items():
 g=max(parts(sh.simplify(g,.12)),key=lambda p:p.area);c=g.centroid
 mallparts.append([('wg'+k),round(TOP[k]-BASE.get(k,99),2),[r1(g)],[round(c.x,1),round(c.y,1),1,0],[-50,50,-50,50],NAME[k]])

for k,i,h,n in(('plaza',90952465,8.6,'The Plaza at Willow Grove Park'),('athome',90952472,8.4,'At Home · Willow Grove')):
 g=sh.simplify(ids[i],.12);c=g.centroid;mallparts.append(['wg'+k,h,[r1(g)],[round(c.x,1),round(c.y,1),1,0],[-50,50,-50,50],n])

# ---- ground, in the order it is painted: 3 lot, 2 walk, 17 lawn
skip={90952464,90952479,533910901}
shops=sh.union_all([poly(p) for t,p,i in W if t.get('landuse')=='retail' and len(p)>3])
park=sh.union_all([poly(p) for t,p,i in W if t.get('amenity')=='parking' and not t.get('building') and len(p)>3])
houses=sh.union_all([poly(p) for t,p,i in W if t.get('building') not in(None,'roof') and len(p)>3])
green=sh.union_all([poly(p) for t,p,i in W if (t.get('landuse')=='grass' or t.get('leisure')=='garden') and len(p)>3])
walks=[(p,2.2) for t,p,i in W if t.get('highway')=='footway' and not t.get('bridge') and len(p)>1]
lots=sh.union_all([shops,park]);apron=houses.intersection(shops).buffer(3.2,join_style=2).difference(houses).intersection(shops)
areas=[]
def put(c,g,k):
 for p in parts(sh.simplify(g,.15),k):areas.append([c,[r1(p)]+[[[round(x,1),round(z,1)] for x,z in np.array(h.coords)[:-1]] for h in p.interiors if sh.Polygon(h).area>2]])
put(3,lots,20);put(2,apron,6);put(17,green,6)
lines=[[2,w,[[round(x,1),round(z,1)] for x,z in p]] for p,w in walks]

# ---- stalls along every mapped aisle: [x, z, heading/pi*256, side, count], as GroundCover.rows wants them
DEEP,WIDE,BACK=5.4,2.7,8.6
roads=[(t,sh.LineString(p),i) for t,p,i in W if 'highway' in t and t['highway'] not in('footway','path','steps','cycleway') and len(p)>1 and t.get('layer')!='-1']
half=lambda t:{'parking_aisle':2.9,'driveway':3}.get(t.get('service'),3.3 if t['highway']=='service' else 6.5)
NEWER=sh.Point(4209,-21732).buffer(16)   # a building the survey has and OpenStreetMap lacks
DOORS=sh.MultiPoint([(3397,-20800),(3340,-20841),(3283,-20927),(3236,-20868),(3236,-20894),(3243,-20842),(3296,-20834),(3383,-20996),(3351,-20945),(3411,-20730),(3455,-20680),(3503,-20725),(3612,-20782),(3575,-20753),(3595,-20860)]).buffer(15)   # no tree in front of a sign
room=lots.difference(sh.union_all([NEWER,houses.buffer(2.6),green.buffer(.25),sh.union_all([sh.LineString(p).buffer(1) for p,_ in walks])]))
road={i:g.buffer(half(t),cap_style='flat') for t,g,i in roads};tree=sh.STRtree(list(road.values()));keys=list(road);sh.prepare(room)
grid={};near=lambda b:[o for i in(-1,0,1) for j in(-1,0,1) for o in grid.get((int(b.centroid.x//8)+i,int(b.centroid.y//8)+j),())]
rows=[];stalls=[]
for t,g,i in sorted(roads,key=lambda r:-r[1].length):
 if t.get('service')!='parking_aisle' or not lots.contains(g.interpolate(.5,normalized=True)):continue
 q=np.array(sh.simplify(g,.5).coords)
 for a,b in zip(q,q[1:]):
  L=math.dist(a,b)
  if L<8:continue
  k=round(math.atan2(b[1]-a[1],b[0]-a[0])/math.pi*256)%256;c,s=math.cos(k*math.pi/256),math.sin(k*math.pi/256);m=(a+b)/2
  for way in(1,-1):                       # the side of the aisle the cars stand on
   n=int(L//WIDE);run=[]
   def close(run):
    if len(run)>1:
     u=run[0]*WIDE-n*WIDE/2;o=m+np.array([c,s])*u+np.array([-s,c])*way*BACK;rows.append([round(float(o[0]),2),round(float(o[1]),2),k,-way,len(run)])
     for e in run:
      v=m+np.array([c,s])*((e+.5)*WIDE-n*WIDE/2)+np.array([-s,c])*way*(BACK-DEEP/2);stalls.append((v,k,way))
   for e in range(n+1):
    ok=False
    if e<n:
     f=lambda u,v:m+np.array([c,s])*(u-n*WIDE/2)+np.array([-s,c])*way*v
     bx=sh.Polygon([f(e*WIDE+.05,BACK-DEEP+.1),f((e+1)*WIDE-.05,BACK-DEEP+.1),f((e+1)*WIDE-.05,BACK-.5),f(e*WIDE+.05,BACK-.5)])
     ok=room.contains(bx) and not any(keys[j]!=i and road[keys[j]].intersection(bx).area>.6 for j in tree.query(bx)) and not any(bx.intersection(o).area>1 for o in near(bx))
    if ok:run.append(e);grid.setdefault((int(bx.centroid.x//8),int(bx.centroid.y//8)),[]).append(bx)
    else:close(run);run=[]
   close(run)

# ---- a tree for every island, more on the banks; lamps on the lines between rows
rnd=random.Random(19090);trees=[];clear=sh.union_all([*road.values(),houses.buffer(3.2)]);sh.prepare(clear);yards=shops.buffer(5)
for g in parts(green,14):
 if not yards.contains(g.centroid):continue
 want=1 if g.area<130 else int(g.area/95);p=g.representative_point();pool=[(p.x,p.y)]
 x0,z0,x1,z1=g.bounds
 for _ in range(want*14):pool.append((rnd.uniform(x0,x1),rnd.uniform(z0,z1)))
 got=0
 for x,z in pool:
  o=sh.Point(x,z)
  if got>=want:break
  if not g.contains(o) or g.exterior.distance(o)<(.7 if g.area<130 else 1.3) or DOORS.contains(o) or clear.distance(o)<.8 or any(math.dist((x,z),t)<7.5 for t in trees):continue
  trees.append((round(x,1),round(z,1)));got+=1
lamps=[];wide=room.buffer(.5);sh.prepare(wide)
for x,z,k,side,n in sorted(rows,key=lambda r:-r[4]):
 if n<6:continue
 c,s=math.cos(k*math.pi/256),math.sin(k*math.pi/256)
 for j in range(3,n-1,9):
  v=(round(x+c*j*WIDE,1),round(z+s*j*WIDE,1))
  if all(math.dist(v,q)>27 for q in lamps) and wide.contains(sh.Point(v)):lamps.append(v)
# ---- the garage's inside, laid out like the city's (raw/industry/parking.py). Its outline is the survey's, read in the running game.
G0=json.loads((Path(__file__).parent/'hand/willow-garage.json').read_text())
src=(root/'raw/industry/parking.py').read_text();lib={'__file__':str(root/'raw/industry/parking.py')}
i,j,k=src.index('use=rd('),src.index('r2=lambda'),src.index('for f,(h,rings,sides)');tail=src[k:src.index("(rt/'parking.json')")]
exec(src[:i],lib);lib.update(B={G0['id']:(12.4,G0['rings'],G0['sides'])},allb=[(G0['id'],G0['rings'][0])]);lib['tree']=sh.STRtree([sh.Polygon(G0['rings'][0])]);exec(src[j:k],lib);exec(tail,lib)
garage=[G0['id'],round(99+1.05-G0['base'],2),lib['out'][G0['id']]]
garage[2]['gaps']=[[3430.7,-20934.8,1.5],[3463.7,-20886.2,2]]   # where the footbridges land, and half their width
garage[2]['stalls']=[q for q in garage[2]['stalls'] if all(math.dist((q[0]*math.cos(garage[2]['a'])-q[1]*math.sin(garage[2]['a']),q[0]*math.sin(garage[2]['a'])+q[1]*math.cos(garage[2]['a'])),p[:2])>6 for p in garage[2]['gaps'])]
# shops OpenStreetMap has here; js/willow-grove.js adds the ones the survey lacks
extra=[[round(float(t.get('height','5.4').split()[0]),1),r1(g),'food' if t.get('amenity') in('restaurant','fast_food') else 'store'] for t,p,i in W if t.get('building') not in(None,'roof','parking') and len(p)>3 and i not in skip for g in [sh.simplify(ids[i],.15)] if g.geom_type=='Polygon' and g.area>80 and shops.contains(g.centroid)]
roofs=[r1(sh.simplify(ids[i],.2)) for t,p,i in W if t.get('building')=='roof' and i!=534162889 and shops.contains(ids[i].centroid)]
out=dict(roofs=roofs,extra=extra,parts=mallparts,garage=garage,areas=areas,lines=lines,rows=rows,trees=trees,lamps=lamps)
(root/'map/suburb/willow.json').write_text(json.dumps(out,separators=(',',':')))
print({k:len(v) for k,v in out.items()},garage[1],len(garage[2]['stalls']),'stalls',len(stalls),(root/'map/suburb/willow.json').stat().st_size,'bytes')
for m in mallparts:print(m[0],m[1],len(m[2][0]),'corners')
