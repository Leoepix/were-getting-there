import sys;sys.path.insert(0,'/tmp/air')
from osm import *
import numpy as np,shapely
from scipy import ndimage as nd
from shapely.geometry import Polygon,Point,LineString,MultiPolygon,box
from shapely.ops import unary_union
from rasterio.features import rasterize,shapes
from affine import Affine
M=json.load(open('map.json'))
def tk(i,j):return str(i*4096+j)
def terr(x,z):
  t=M['T'].get(tk(math.floor(x/128),math.floor(z/128)))
  if not t:return 3.
  h=t['h'];u=x/4-math.floor(x/128)*32;v=z/4-math.floor(z/128)*32;i=math.floor(u)+33*math.floor(v);a,b=u%1,v%1
  return (h[i]*(1-a-b)+h[i+1]*a+h[i+33]*b if a+b<=1 else h[i+34]*(a+b-1)+h[i+1]*(1-b)+h[i+33]*(1-a))/100
GR={}
for n in('term','field'):
  D=np.load(n+'.npz');i=nd.distance_transform_edt(D['k']==0,return_distances=False,return_indices=True)
  GR[n]=(D['box'],nd.median_filter(D['top'][tuple(i)],5 if n=='term' else 3),D['top'][tuple(i)])
def grid(p):
  a,b,c,d=p.bounds;q=GR['term'];x0,z0,x1,z1,r=q[0]
  if not(a>x0+2 and c<x1-2 and b>z0+2 and d<z1-2):q=GR['field'];x0,z0,x1,z1,r=q[0]
  i0,j0=int((a-x0)/r)-2,int((b-z0)/r)-2;i1,j1=int((c-x0)/r)+3,int((d-z0)/r)+3
  A=Affine(r,0,x0+i0*r,0,r,z0+j0*r);h=q[1][j0:j1,i0:i1];return A,h,r
rr=lambda R:[[round(float(x),2),round(float(y),2)] for x,y in list(R.coords)[:-1]]
polys=lambda g:[q for q in getattr(g,'geoms',[g]) if q.geom_type=='Polygon' and q.area>1]
def mode(v,w=.5):
  h,e=np.histogram(v,np.arange(-2,90,w));return h,e
def square(q):
  m=q.minimum_rotated_rectangle;return m if q.area/m.area>.74 else q.simplify(1.1)
def tiers(p,h,A,r,base,depth=0,least=None):
  """Main roof level of p, and everything that stands on it."""
  k=rasterize([(p.buffer(-.9 if depth else -1.2),1)],h.shape,transform=A).astype(bool)
  if k.sum()*r*r<6:return None
  v=h[k];H,e=mode(v);H=np.convolve(H,[1,1,1],'same');ok=np.flatnonzero((H>max(.16*k.sum(),1))&(e[:-1]>base+2));
  lvl=e[ok[0]]+.25 if len(ok) else float(np.percentile(v,40))
  lvl=float(np.median(v[abs(v-lvl)<.8])) if (abs(v-lvl)<.8).any() else lvl
  out=[]
  up=nd.binary_opening(k&(h>lvl+1.),iterations=max(1,int(1/r)))
  for s,val in shapes(up.astype(np.uint8),up,transform=A):
    q=Polygon(s['coordinates'][0],s['coordinates'][1:]).buffer(.25)
    if q.area<(9 if r<1 else 30):continue
    kk=rasterize([(q.buffer(-.6),1)],h.shape,transform=A).astype(bool)
    if kk.sum()<4:continue
    if q.area>220 and depth<2:
      sub=tiers(q,h,A,r,lvl,depth+1)
      if sub:
        big=q.buffer(.5).simplify(1.2).buffer(0);out.append([big,sub[0],1]);out+=sub[1];continue
    t=float(np.percentile(h[kk],55));sq=square(q)
    if t-lvl<14 or q.area>40:out.append([sq,t,0])
  return lvl,out
def field(p,step,sm=5):
  """A roof of any shape: the scan sampled on a grid, cut to the outline."""
  A,h,r=grid(p);s=nd.gaussian_filter(nd.median_filter(h,int(sm/r)|1),1.2/r);inv=~A
  k=rasterize([(p.buffer(-1),1)],h.shape,transform=A).astype(bool);i=nd.distance_transform_edt(~k,return_distances=False,return_indices=True);s=s[tuple(i)]
  def Y(x,z):
    c,q=inv*(x,z);c=min(max(c-.5,0),h.shape[1]-1.01);q=min(max(q-.5,0),h.shape[0]-1.01);a,b=int(c),int(q);f,g=c-a,q-b
    return float(s[b,a]*(1-f)*(1-g)+s[b,a+1]*f*(1-g)+s[b+1,a]*(1-f)*g+s[b+1,a+1]*f*g)
  a,b,c,d=p.bounds;F=[]
  x=math.floor(a/step)*step
  while x<c:
    z=math.floor(b/step)*step
    while z<d:
      for t in([(x,z),(x+step,z),(x,z+step)],[(x+step,z),(x+step,z+step),(x,z+step)]):
        for q in polys(p.intersection(Polygon(t))) if not p.contains(Polygon(t)) else [Polygon(t)]:
          if q.area>.05:F.append([[round(u,2),round(Y(u,v),2),round(v,2)] for u,v in list(q.exterior.coords)[:-1]])
      z+=step
    x+=step
  return F,Y
STY={ # OSM way: style, name
101053944:('west','Terminal A-West concourse'),403710337:('westhall','Terminal A-West ticketing'),101053962:('westhall','Customs hall'),101053913:('leaf','International Arrivals Hall'),
101071511:('conc','Terminal A-East'),101053896:('conc','A-East link'),404129834:('conc','A bridge'),145467600:('bag','Baggage Claim A-East'),145467695:('bridge','A bridge'),
101053976:('conc','Terminal B'),101053863:('conc','Terminal C'),101053888:('conc','Terminal D'),145467622:('conc','Terminal E'),101053924:('concf','Terminal F'),
101053967:('ticket','Terminal B/C ticketing'),145467623:('ticket','Terminal D/E ticketing'),145467704:('bridge','C bridge'),145467699:('bridge','D/E bridge'),92970373:('bridge','F bridge'),
101053938:('bag','Terminal F baggage'),568449569:('bag','Baggage Claim D/E'),568465266:('ticket','Terminal F ticketing'),
101096223:('garage','B'),101096225:('garage','E/F'),101096228:('garage','A'),101096234:('garage','D'),145467614:('garage','C'),
788257582:('ramp','Ramp control tower'),890330843:('ramp','Terminal F ramp tower'),788272646:('faa','FAA control tower'),
251924821:('fedex','FedEx'),251924822:('fedex','FedEx'),251924823:('hangar','Hangar'),403710324:('cargo','Cargo C-6'),788272659:('cargo','Cargo C-5'),403696397:('cargo','Cargo C-3'),403696399:('cargo','Cargo C-4'),403726036:('cargo','Cargo C-2'),
145580060:('ups','UPS'),145580008:('hangar','Hangar'),145580009:('hangar','Hangar'),101087742:('hangar','Atlantic Aviation'),788279974:('hangar','Hangar'),788279969:('fire','Engine 78'),788343663:('office','FAA')}
city=[(b[3],Polygon(b[1][0],b[1][1:]).buffer(0),b[0]) for t in M['T'].values() for b in t['b']]
T9030=unary_union([Polygon(q[0],q[1:]).buffer(0) for q in json.load(open('/home/user/were-getting-there/map/station-fix.json'))['trim']['9030']])
def rel(r,role='outer'):
  L=[LineString(pts(m['ref'])) for m in R[r]['members'] if m['type']=='way' and m['ref'] in W];return unary_union(polys(shapely.polygonize(L)) or [Polygon(c.coords) for c in L if c.is_ring])
P={}
for w,(s,n) in STY.items():P[w]=[s,n,Polygon(pts(w)).buffer(0)]
for r,s,n in((16766600,'ticket','Terminal A-East ticketing'),(16766602,'bridge','bridge'),(16777162,'bag','Baggage Claim B/C')):
  g=rel(r);print(r,g.area);P[r]=[s,n,g]
for w,e in W.items():
  t=e.get('tags',{});q=pts(w)
  if t.get('man_made')=='storage_tank' and -9200<q[0][0]<-6200 and q[0][1]<9800 and q[0][1]>8700:P[w]=['tank','Tank',Polygon(q)]
plat=unary_union([LineString([c[:2] for c in p['c']]).buffer(max(p['w'])/2+.4) for s in M['st'] for p in s['P']]+[Polygon(b['ring']).buffer(.1) for s in M['st'] for b in s.get('blocks')or[]])
used=None;out=[]
order=sorted(P,key=lambda w:({'ramp':0,'leaf':1,'bridge':3,'garage':4}.get(P[w][0],2),-P[w][2].area))
for w in order:
  s,n,g=P[w]
  # by the station the City's outline, already fitted to the tracks, decides
  if g.distance(plat)<9 and g.intersects(T9030):g=g.intersection(T9030.buffer(.02))
  g=g.difference(plat)
  if used is not None and s not in('ramp',):g=g.difference(used.buffer(.02))
  used=g if used is None else used.union(g)
  for q in polys(g.buffer(-.4).buffer(.4,join_style='mitre')):
    if q.area>25:out.append([s,n,q])
rest=T9030.difference(used.buffer(.6)).buffer(-1.6).buffer(1.6,join_style='mitre')
for q in polys(rest):
  if q.area>60:out.append(['rest','Terminal',q])
B=[]
for s,n,q in out:
  q=q.simplify(.3).buffer(0)
  for q in polys(q):
    A,h,r=grid(q);g=[terr(*c) for c in q.exterior.coords];lo,hi=min(g),max(g);t=tiers(q,h,A,r,lo)
    if not t:print('no tiers',s,n,q.area);continue
    o=dict(s=s,n=n,r=[rr(q.exterior)]+[rr(i) for i in q.interiors if Polygon(i).area>12],top=round(t[0],2),g=round(lo,2),b=round(hi,2),t=[[rr(a.exterior),round(y,2),k] for a,y,k in t[1] for a in polys(a)])
    k=rasterize([(q.buffer(-1),1)],h.shape,transform=A).astype(bool);o['p']=[round(float(v),1) for v in np.percentile(h[k],[2,25,50,75,98])]
    B.append(o);c=q.centroid;print(s,n,'%.0f,%.0f'%(c.x,c.y),'area %.0f'%q.area,'top',o['top'],'ground',o['g'],o['b'],'tiers',len(o['t']),o['p'])
json.dump(B,open('b1.json','w'));print(len(json.dumps(B)))
