from bake1 import *
import zlib,sys
MAP='/home/user/were-getting-there/map/airport'
from PIL import Image
B=[b for b in B if not(b['s']=='rest' and b['top']-b['b']<2.6)]
streets=[]
for t in M['T'].values():
  for q in t['s']:
    L=LineString(q[1]);
    if L.length>1:streets.append(L)
ST=shapely.STRtree(streets)
# where a road runs through a building, that part starts above the road
from roofs import parts,FN,FS
N_=[]
for b in B:
  if b['s'] not in('west','westhall','leaf'):N_.append(b);continue
  q=Polygon(b['r'][0],b['r'][1:]).buffer(0);left=q
  for g,f,e,m in (parts(q,grid,polys) if b['s']!='leaf' else [(q,parts(q,grid,polys,9,9)[0][1],0,30)]):
    if m<6.5:continue
    g=g.simplify(.7).buffer(.75,join_style='mitre').intersection(left);left=left.difference(g)
    for g in polys(g):
      if g.area>12:g=g.simplify(.15);N_.append(dict(b,r=[rr(g.exterior)]+[rr(i) for i in g.interiors if Polygon(i).area>1],fit=f,h=m))
  for g in polys(left.buffer(-.5).buffer(.5)):
    if g.area>150:print('left over',b['n'],round(g.area),g.centroid)
B=N_
C=[]
for b in B:
  q=Polygon(b['r'][0],b['r'][1:]).buffer(0);b['y']=0
  if b['s']=='garage':b['y']=3.2
  elif b['s']=='bridge' and b['top']>12.5:b['y']=round(9.3-b['b'],2)
  else:
    x=[streets[i].intersection(q) for i in ST.query(q) if streets[i].intersection(q).length>1]
    if x and sum(l.length for l in x)>5:
      road=unary_union(x).buffer(7.5,cap_style='square').buffer(1).buffer(-1)
      over=q.intersection(road);rest=q.difference(road)
      for g,y in[(g,0) for g in polys(rest)]+[(g,5.4) for g in polys(over)]:
        if g.area<20:continue
        g=g.simplify(.2);n=dict(b,r=[rr(g.exterior)]+[rr(i) for i in g.interiors],y=y)
        n['t']=[t for t in b['t'] if g.contains(Polygon(t[0]).centroid)];C.append(n)
      print('ROAD under',b['s'],b['n']);continue
  C.append(b)
B=C
for b in B:
  if b['s'] in('west','westhall','leaf','hangar'):
    q=Polygon(b['r'][0],b['r'][1:]).buffer(0);F,Y=field(q,4 if b['s']!='hangar' else 6,5 if b['s']!='hangar' else 7)
    if 'fit' in b:Y=b.pop('fit');F=[[[v[0],round(Y(v[0],v[2]),2),v[2]] for v in f] for f in F]
        # shared vertices
    V={};I=[]
    for f in F:I.append([V.setdefault(tuple(v),len(V)) for v in f])
    b['v']=[round(c*100) for v in V for c in (v[0]-b['r'][0][0][0],v[1],v[2]-b['r'][0][0][1])];b['f']=I
    e=[]
    for a,c in zip(b['r'][0],b['r'][0][1:]+b['r'][0][:1]):
      n=max(1,round(math.dist(a,c)/4));e.append([round(Y(a[0]+(c[0]-a[0])*k/n,a[1]+(c[1]-a[1])*k/n),2) for k in range(n+1)])
    b['e']=e
    if b['s']!='hangar':
      def inn(a,c):
        L=math.dist(a,c) or 1;nx,nz=(c[1]-a[1])/L,-(c[0]-a[0])/L;o=1 if Polygon(b['r'][0]).exterior.is_ccw else -1
        return int(all(any(o_ is not b and Polygon(o_['r'][0]).contains(Point(a[0]+(c[0]-a[0])*f+nx*o*1.3,a[1]+(c[1]-a[1])*f+nz*o*1.3)) for o_ in B if o_['s'] in('west','westhall','leaf')) for f in(.15,.5,.85)))
      b['in']=[inn(a,c) for a,c in zip(b['r'][0],b['r'][0][1:]+b['r'][0][:1])]
    if b.get('h')==22.3:b['saw']=[FN,FS]
    b['top']=round(max(v for q in e for v in q),2);b['t']=[] if b['s']!='westhall' else [t for t in b['t'] if 0]
# holes of the roof, for the helical ramps: OSM rings are round tiers already
fb=unary_union([Polygon(b['r'][0]).buffer(0) for b in B])
# ---- jet bridges
x0,z0,x1,z1,r=GR['term'][0];TT=GR['term'][1]
top=lambda x,z:float(TT[int((z-z0)/r),int((x-x0)/r)]) if x0<x<x1 and z0<z<z1 else 6.5
J=[]
for w,e in W.items():
  if e.get('tags',{}).get('aeroway')!='jet_bridge':continue
  p=pts(w)
  if fb.distance(Point(p[0]))>fb.distance(Point(p[-1])):p=p[::-1]
  L=LineString(p);q=[]
  for k,(x,z) in enumerate(p):
    s=L.project(Point(x,z));hs=[]
    for d in(-3,-1.5,0,1.5,3):
      v=L.interpolate(max(1,min(L.length-1,s+d)));hs.append(top(v.x,v.y))
    y=min(9.,max(5.6,float(np.median(hs))));q.append([round(x,2),round(y,2),round(z,2)])
  # a slope a bridge can really have
  for k in range(1,len(q)):
    d=math.dist(q[k][::2],q[k-1][::2])*.085;q[k][1]=round(min(max(q[k][1],q[k-1][1]-d),q[k-1][1]+d),2)
  J.append(q)
print(len(J),'jet bridges',np.percentile([v[1] for q in J for v in q],[0,20,50,80,100]))
# ---- ground
box_=GR['field'][0];X0,Z0=int(box_[0]),int(box_[1]);CL=np.load('cls.npz');H_,W_=CL['P'].shape
lines=[(LineString(pts(w)),{'runway':30,'taxiway':11,'taxilane':9,'stopway':20}[e['tags']['aeroway']]) for w,e in W.items() if e.get('tags',{}).get('aeroway') in('runway','taxiway','taxilane','stopway')]
AF=Affine(1,0,X0,0,1,Z0);ras=lambda g:rasterize([(x,1) for x in g],(H_,W_),transform=AF).astype(bool)
# the terminal apron is paved from wall to taxiway; bright slabs there looked like grass to the classifier
bay=[(240,740),(130,850),(130,1030),(500,960),(620,950),(830,900),(1150,840),(1400,770),(1440,740),(1700,570),(1760,330),(1800,200),(1740,0),(1390,0),(1400,220),(1300,440),(750,580),(330,720)]
sure=ras([Polygon([(x-7850,z+7950) for x,z in bay])]+[l.buffer(w*.95) for l,w in lines]+[Polygon(pts(w)).buffer(0) for w,e in W.items() if e.get('tags',{}).get('aeroway')=='apron'])
aer=Polygon(pts(113482644)).buffer(0)
# landside: the terminal loop, its garages and lots, by hand from the scan
land=Polygon([(-7950,8600),(-7560,8700),(-7480,8655),(-7225,8580),(-7060,8590),(-6900,8510),(-6640,8460),(-6500,8385),(-6420,8230),(-6458,8060),(-6470,7935),(-6530,7900),(-6470,7640),(-6350,7280),(-6260,7050),(-9000,7050),(-9000,8400)])
yards=unary_union([Polygon([(-8900,8600),(-8420,8600),(-8420,8890),(-8900,8890)]),Polygon([(-8250,10300),(-7820,10180),(-7000,9960),(-7000,10470),(-8300,10470)]),Polygon([(-6650,9550),(-6260,9550),(-6260,10000),(-7000,10000),(-7000,9930)]),Polygon([(-5980,9430),(-5850,9430),(-5850,9700),(-5980,9700)])])
air=ras([aer.difference(land)])
CL=np.load('cls.npz');P=nd.gaussian_filter(CL['P'].astype(np.float32)/255,1.6)>.5
P=(P|sure)&air
lab,n=nd.label(P);keep=np.unique(lab[sure&air]);P=np.isin(lab,keep[keep>0])
P=nd.binary_opening(P,iterations=2)|(sure&air)
lab,n=nd.label(~P);s=np.bincount(lab.ravel());P|=(s<420)[lab]&(lab>0)
P=nd.median_filter(P.astype(np.uint8),7)>0
I=nd.median_filter(CL['I'].astype(np.float32),9);print('pavement intensity',np.percentile(I[P],[5,20,35,50,65,80,95]))
apron=ras([Polygon([(x-7850,z+7950) for x,z in bay])]+[Polygon(pts(w)).buffer(0) for w,e in W.items() if e.get('tags',{}).get('aeroway')=='apron'])
ups=ras([Polygon([(-7960,10010),(-7120,9790),(-7060,10000),(-7900,10230)])])
conc=nd.gaussian_filter((I>.47).astype(np.float32),9)>.5
conc&=P;e=nd.distance_transform_edt(conc)>8;conc=conc&(nd.distance_transform_edt(~e)<9)
conc=(conc|apron)&~ups&~ras([l.buffer(w*.62) for l,w in lines if w in(30,20)])
G=np.zeros(P.shape,np.uint8);G[air&(nd.distance_transform_edt(~sure)<130)&~nd.binary_dilation(ras([Polygon(b['r'][0]) for b in B]),iterations=1)]=1;G[P]=2;G[P&conc]=3
# where the public roads run the ground stays as it is
rd=ras([streets[i].buffer(7) for i in ST.query(aer) if streets[i].intersects(aer.exterior.buffer(12))]) if 0 else np.zeros(P.shape,bool)
Image.fromarray(np.array([0,90,150,220,255],np.uint8)[G]).resize((1600,1600*H_//W_)).save('g.jpg')
G=G.astype(np.uint8);ys,xs=np.nonzero(G);print(G.shape,[int((G==k).sum()) for k in range(4)])
# pavement along the terminal doors, off the roadway
cur=unary_union([Polygon(b['r'][0]).buffer(4.9,join_style='mitre') for b in B if b['s'] in('ticket','bag','westhall') and not b.get('y')]);way=unary_union([l.buffer(3.4) for l in streets if l.distance(cur)<4])
G[ras(polys(cur.difference(way)))&(G==0)]=4
np.save('ground.npy',G)
# ---- lines
ways=lambda *k:[(w,e['tags'],pts(w)) for w,e in W.items() if e.get('tags',{}).get('aeroway') in k]
rd1=lambda p:[[round(x,1),round(z,1)] for x,z in p]
out=dict(origin=[X0,Z0,W_,H_],b=B,jet=J,taxi=[[t.get('ref',''),1 if t['aeroway']=='taxilane' else 0,rd1(p)] for w,t,p in ways('taxiway','taxilane')],
 stand=[[t.get('ref',''),rd1(p)] for w,t,p in ways('parking_position')],stop=[rd1(p) for w,t,p in ways('stopway')],
 gate=[[e['tags']['ref'],*[round(v,1) for v in P0]] for e in N.values() if e.get('tags',{}).get('aeroway')=='gate' and 'ref' in e['tags'] for P0 in [globals()['pr'](e)]] if 0 else [],
 nav={})
from osm import P as PR
for e in N.values():
  t=e.get('tags',{})
  if t.get('aeroway')=='gate' and 'ref' in t:x,z=PR(e['lat'],e['lon']);out['gate'].append([t['ref'],round(x,1),round(z,1)])
  if t.get('aeroway')=='navigationaid':x,z=PR(e['lat'],e['lon']);out['nav'].setdefault(t['navigationaid'],[]).append([round(x,1),round(z,1)])
R={}
for w,t,p in ways('runway'):R.setdefault(t['ref'],[]).append((p,t.get('width')))
out['run']=[]
for ref,L in R.items():
  a=min((p for q,_ in L for p in q),key=lambda p:p[1] if ref=='17/35' else p[0]);b=max((p for q,_ in L for p in q),key=lambda p:p[1] if ref=='17/35' else p[0])
  out['run'].append([ref,[round(v,2) for v in a],[round(v,2) for v in b],float(L[0][1] or 46)]);print(ref,a,b,round(math.dist(a,b)*3.28084),'ft')
pl=[p[:5] for p in json.load(open('planes3.json'))]
for p in pl:p[4]=p[4] or ('UPS' if p[2]>9700 else '')
# freighters on the marked UPS stands the scan found empty
for n,(ref,p) in enumerate(out['stand']):
  if p[0][1]>9860 and n%2==0 and p[0][0]>-7800:
    a,c=p[-1],p[0]
    h=math.atan2(c[1]-a[1],c[0]-a[0])
    if all(math.dist((q[1]+math.cos(q[3])*20,q[2]+math.sin(q[3])*20),(a[0]+math.cos(h)*20,a[1]+math.sin(h)*20))>48 for q in pl) and len(p)>2:pl.append([['b763','b752'][n%4//2],a[0],a[1],round(h,3),'UPS+'])
out['plane']=pl;print(len(pl),'planes')
json.dump(out,open('air.json','w'),separators=(',',':'));
raw=open('air.json','rb').read();c=zlib.compressobj(9,8,-15);z=c.compress(raw)+c.flush()
c=zlib.compressobj(9,8,-15);g=c.compress(G.tobytes())+c.flush()
import os;os.makedirs(MAP,exist_ok=True);open(MAP+'/airport.bin','wb').write(z);open(MAP+'/ground.bin','wb').write(g);print(len(raw),len(z),len(g))
