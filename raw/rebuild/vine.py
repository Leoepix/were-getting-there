"""Compile exclusive upper/lower surfaces from the city pages."""
import base64,functools,json,math,zlib
from pathlib import Path as P
import numpy as np,shapely as sh
from shapely import box
root=P(__file__).resolve().parents[2];dest=root/'map'
def xy(p):return np.round(sh.get_coordinates(p),2).tolist()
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
west=sh.LineString([q for a,b in zip(chain,chain[1:]) for q in link(a,b)]+[[872,-487.1]]).simplify(.08)
# That chain is the westbound roadway. The survey puts the middle of the cut
# this far south of it, and the open cut this wide on either side. Both ends
# meet the roads that carry on (Interchange, and the painted lanes at 824).
middle=[(-1330,9),(-1096,8.7),(-1060,8.4),(-1010,8.2),(-870,8.5),(-815,8.4),(-600,7.5),(-440,7.5),(-350,6.3),(-200,6),(-160,5.6),(0,5.7),(100,6.2),(190,6.5),(280,6.8),(310,8),(400,7.6),(540,7.3),(600,8),(740,8.3),(765,7.5),(800,4.3),(824,.4),(880,0)]
half=[(-1096,15.5),(-430,15.2),(-200,15),(-160,12.8),(185,12.6),(290,13.2),(310,15.2),(824,15.5)]
def beside(line,off):
 out=[];L=line.length
 for d in np.linspace(0,L,math.ceil(L/6)+1):
  x,z=line.interpolate(d).coords[0];(a,b),(c,e)=[line.interpolate(min(L,max(0,d+k))).coords[0] for k in(-4,4)];r=math.hypot(c-a,e-b);o=off(x)
  out.append((x-(e-b)/r*o,z+(c-a)/r*o))
 return sh.LineString(out)
at=lambda table:lambda x:float(np.interp(x,*zip(*table)))
axis=beside(west,at(middle)).simplify(.03)
extent=box(-1096,-950,824,-410)
wide=at(half);north=beside(axis,lambda x:-wide(x));south=beside(axis,wide)
def straight(l):
 # Run each edge past the ends so the clip leaves a clean end section.
 c=list(l.coords);(a,b),(p,q)=c[0],c[1];(e,f),(g,h)=c[-1],c[-2];u=30/math.hypot(p-a,q-b);v=30/math.hypot(g-e,h-f)
 return [(a-(p-a)*u,b-(q-b)*u)]+c+[(e-(g-e)*v,f-(h-f)*v)]
cut=sh.Polygon(straight(north)+straight(south)[::-1]).buffer(0).intersection(extent)
fork=[[-969,-782],[-1010,-783.2],[-1024,-783.4],[-1040,-779.69],[-1066,-779.79],[-1098,-780.7]]
cut=cut.union(sh.LineString(fork).buffer(3.6).intersection(extent))
ramp=[[-996,-829],[-970,-819.9],[-942,-809.4],[-918,-801.7],[-887,-791.5],[-854,-780.5],[-826,-773.2]]
cut=cut.union(sh.LineString(ramp).buffer(3.12,join_style='round').intersection(box(-996,-850,-812,-755)))
# Streets and parks cross on covers. Their outlines are measured (lids.py):
# a street's own width leaves out the plazas, and most of the Parkway.
cover=sh.union_all([sh.Polygon(p).buffer(0) for p in json.loads((P(__file__).parent/'vine-lids.json').read_text())])
network=[[label,a,b,path] for _,label,a,b,_,kind,path in roads if kind not in('EXPY','RAMP') and sh.LineString(path).intersects(extent)]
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
