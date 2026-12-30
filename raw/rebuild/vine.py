"""Compile exclusive upper/lower surfaces from the city pages."""
from city import *
from pathlib import Path as P
from shapely import box
import functools,base64
tiles={}
for u in [-2,-1,0]:
 for v in [-1]:
  tiles.update(json.loads(zlib.decompress((dest/f'{u}_{v}.bin').read_bytes(),-15)))
roads=json.loads(zlib.decompress((dest/'network.bin').read_bytes(),-15))['street']
chain=[20199,20237,20327,20369,20494]
def link(a,b):
 for _,name,u,v,_,_,p in roads:
  if {u,v}=={a,b}:return p if u==a else p[::-1]
 raise ValueError((a,b))
axis=sh.LineString([q for a,b in zip(chain,chain[1:]) for q in link(a,b)]+[[872,-487.1]]).simplify(.08)
extent=box(-1096,-950,824,-410)
cut=axis.buffer(15.5,join_style='mitre').intersection(extent)
fork=[[-969,-782],[-1010,-783.2],[-1024,-783.4],[-1040,-779.69],[-1066,-779.79],[-1098,-780.7]]
cut=cut.union(sh.LineString(fork).buffer(3.6).intersection(extent))
ramp=[[-996,-829],[-970,-819.9],[-942,-809.4],[-918,-801.7],[-887,-791.5],[-854,-780.5]]
cut=cut.union(sh.LineString(ramp).buffer(3.12,join_style='round').intersection(box(-996,-850,-820,-760)))
# Actual street bearings at the crossing. Widths include both sidewalks.
spans={'21ST':16,'22ND':16,'19TH':16,'18TH':16,'17TH':16,'BENJAMIN FRANKLIN':24,'16TH':16,'15TH':16,'BROAD':18,'13TH':16,'12TH':16,'11TH':16,'10TH':16}
bridges=[]
network=[]
for _,label,a,b,_,kind,path in roads:
 r=sh.LineString(path)
 if not r.intersects(extent):continue
 name=next((n for n in spans if n in (label or '')),None)
 if kind not in ('EXPY','RAMP'):network.append([label,a,b,path])
 if name in spans and kind not in ('EXPY','RAMP') and r.crosses(axis):
  bridges.append(r.buffer(spans[name]/2,cap_style='square'))
  print(name,r.intersection(axis))
# Keep the median of each divided bridge on the same deck.
cover=sh.union_all(bridges).buffer(3,join_style='mitre').buffer(-3,join_style='mitre')
deck=cover.intersection(cut)
hole=cut.difference(cover)
# Interpolate deck and lip controls from bare-earth samples on both banks.
X=[-1100,-1065,-1010,-880,-720,-600,-400,-250,-150,0,100,200,400,550,650,705,750,800,824]
upper=[6.9,6.9,6.85,8.43,9.5,9.1,9.6,10.2,11.5,12.3,13.2,13.3,12.2,11.1,10.6,10.6,10.9,11.1,11.3]
lower=[4.0226,2.6,1.25,2.15,2.65,3.15,2.45,3.45,4.2,5.7,7.05,7,5.9,4.9,3.6,4.9,7.2,10,11.3]
@functools.cache
def height(x,z):
 i,j=math.floor(x/128),math.floor(z/128)
 y=tiles[str(i*4096+j)]['h'][round((x-i*128)/4)+33*round((z-j*128)/4)]/100
 d=axis.distance(sh.Point(x,z))
 w=max(0,min(1,(41-d)/16,(x+1152)/14,(886-x)/36))
 h=np.interp(x,X,upper)
 if x< -1030 or x>710:
  # Both banks descend towards the abutment. Do not seal the cut
  # at an arbitrary data boundary with a wall or an ungraded DEM cell.
  low=3.86+(-1096-x)*.043 if x<=-1096 else np.interp(x,X,lower)
  f=max(0,min(1,(-1030-x)/66 if x<0 else (x-710)/114))
  h+=(low-h)*f*f*(3-2*f)*max(0,min(1,(25-d)/9))
 top=y*(1-w)+h*w
 # The lip and road surface must meet across the full ramp mouth.
 if -1007<x< -902:
  lateral=abs(z-np.interp(x,*zip(*ramp)))
  rampWeight=max(0,min(1,(x+1007)/11,(-902-x)/17,(13-lateral)/8))
  top+=(np.interp(x,X,upper)-top)*rampWeight
 blend=max(0,min(1,(10-abs(x+996))/10,(10-abs(z+829))/5))
 return round(top+(6.85-top)*blend,3)
def pt(p,low=False):
 x,z=p
 y=np.interp(x,X,lower) if low else height(x,z)
 if low and -996<=x< -919 and z< -801 and z<np.interp(x,*zip(*ramp))+3.6:
  u=(x+996)/77
  y+=(6.85-y)*(1-u)*(1-u)*(1+2*u)
 return [round(x,4),round(y,4),round(z,4)]
def pieces(g):
 for q in sh.get_parts(g):
  if q.area<1e-8:continue
  for t in sh.get_parts(sh.constrained_delaunay_triangles(q)):
   yield list(t.exterior.coords)[:3]
def edges(g):
 for l in sh.get_parts(g):
  if l.geom_type!='LineString':continue
  p=list(l.segmentize(3).coords)
  for a,b in zip(p,p[1:]):
   if a[0]==b[0] and (a[0] in (-1096,824) or a[0]==-996 and a[1]<-824):continue
   if math.dist(a,b)>.001:yield [pt(a),pt(b),pt(a,True),pt(b,True)]
out={}
for i in range(-9,7):
 for j in range(-7,-2):
  x,z=i*128,j*128
  rect=box(x,z,x+128,z+128)
  if rect.distance(cut)>41:continue
  top=[];bottom=[];soffit=[]
  for u in range(x,x+128,4):
   for v in range(z,z+128,4):
    cell=box(u,v,u+4,v+4)
    if not cell.intersects(cut):
     a,b,c,d=[pt(q) for q in [(u,v),(u,v+4),(u+4,v),(u+4,v+4)]]
     top.extend([a,b,c,b,d,c]);continue
    for tri in pieces(cell.difference(hole)):top.extend(map(pt,tri))
    for tri in pieces(cell.intersection(deck)):soffit.extend([[x,y-.66,z] for x,y,z in map(pt,tri)])
    for tri in pieces(cell.intersection(cut)):bottom.extend(pt(p,True) for p in tri)
  walls=list(edges(cut.boundary.intersection(rect)))
  lips=list(edges(hole.boundary.intersection(rect)))
  out[i*4096+j]=[top,bottom,walls,lips,soffit]
raw=json.dumps(dict(ramp=ramp,fork=fork,mesh=out,network=network,axis=xy(axis)),separators=(',',':')).encode()
(P(__file__).resolve().parents[2]/'js'/'vine-data.js').write_text('const VINE64="'+base64.b64encode(zlib.compress(raw,6)[2:-4]).decode()+'";')
