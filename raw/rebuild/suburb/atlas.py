"""The city map past the line: writes map/suburb/atlas.bin from WORK/net.pkl,
WORK/cover.pkl and Overture's land use, divisions and addresses.

    python atlas.py

Everything is vector and cut into squares, so js/outer-map.js draws only what is
on screen. The order here must match read() in js/outer-map.js."""
from common import *
import pickle
from collections import defaultdict
from scipy.ndimage import uniform_filter
from rasterio.features import shapes as trace
from rasterio.transform import Affine
LAND,WOOD,PARK,WET=range(4);BLOCK=2048;BOX=(X0,Z0,19456,13312)
# Places that are not municipalities, at their station or post office (Overture places).
TOWNS={'Ardmore':(-10820,-6202),'Bryn Mawr':(-12990,-7720),'Villanova':(-15240,-9590),'Wayne':(-19130,-10250),'Haverford':(-11668,-6838),'Rosemont':(-13966,-8391),'Wynnewood':(-9357,-5575),'Merion Station':(-7487,-5039),
 'Bala Cynwyd':(-5650,-5700),'Gladwyne':(-9836,-9518),'King of Prussia':(-19700,-15800),'St. Davids':(-17917,-10161),'Devon':(-22119,-10522),'Berwyn':(-23783,-10613),'Wallingford':(-17751,5408),'Elwyn':(-21129,4943),'Broomall':(-16967,-3314),
 'Newtown Square':(-20009,-3727),'Havertown':(-12570,-3119),'Drexel Hill':(-11020,601),'Secane':(-12498,4085),'Glenside':(836,-16527),'Elkins Park':(3071,-13199),'Wyncote':(2209,-15340),'Melrose Park':(2915,-11850),'Roslyn':(2492,-18680),
 'Huntingdon Valley':(7740,-18713),'Fort Washington':(-4115,-20311),'Oreland':(-1885,-18474),'Wyndmoor':(-2826,-13465),'Trevose':(14259,-21567),'Westmont':(8589,5126)}
POSTAL='Plymouth Meeting,Lafayette Hill,Flourtown,Willow Grove,Blue Bell,Dresher,Glendora,Marlton,Abington'.split(',')   # the middle of their addresses
FIRST='King of Prussia,Norristown,Conshohocken,Wayne,Ardmore,Media,Chester,Upper Darby,Jenkintown,Camden,Cherry Hill,Haddonfield,Newtown Square,Swarthmore'.split(',')
def polys(g):return [p for p in sh.get_parts(g) if p.geom_type=='Polygon']
def rank(r):
 k=r[0]
 if k=='motorway' or k=='trunk' and r[5]:return 0
 if k in('motorway_link','trunk_link'):return 4
 return 1 if k in('trunk','primary','secondary') else 2 if k=='tertiary' or k.endswith('_link') else 3
def cover(area):
 """Woods, parks and water inside `area`."""
 C=pickle.load(open(WORK/'cover.pkl','rb'));g=C['grid'];m=uniform_filter(np.isin(g,(14,15)).astype('f4'),5)>.5
 wood=[sh.geometry.shape(s) for s,v in trace(m.astype('u1'),m,transform=Affine(8,0,X0,0,8,Z0))];wood=sh.simplify(np.array([p for p in wood if p.area>12000]),9)
 t=table('land_use');G=shapes('land_use',t);ok=[c in('park','golf_course','cemetery','nature_reserve','state_park','recreation_ground','village_green','forest','camp_site') for c in t['class'].to_pylist()]
 park=[p for q in G[ok] for p in polys(sh.make_valid(q)) if p.area>3000]
 wet=[p for p,c,_ in C['areas'] if c==16 and p.area>1200]
 u=lambda L,tol:sh.make_valid(sh.simplify(sh.union_all(sh.make_valid(np.array(L,dtype=object))),tol)).intersection(area)
 wet=u(wet,2.5);park=u(park,3);wood=u(wood,1)
 L=sh.line_merge(sh.union_all([q for q,c,_ in C['lines'] if c==16 and q.geom_type.endswith('LineString')]));creek=[sh.simplify(q,5) for q in sh.get_parts(L) if q.length>700]
 return wood.difference(wet),park.difference(wet),wet,sh.MultiLineString(creek).intersection(area).difference(wet)
def streets(area):
 """[rank, name, points] joined end to end, then cut at the squares."""
 N=pickle.load(open(WORK/'net.pkl','rb'))['rows'];by=defaultdict(list)
 for r in N:
  if r[0]=='service' and not r[1]:continue
  by[rank(r),r[1]].append(sh.LineString(r[2]))
 out=[]
 for (k,n),L in by.items():
  g=sh.line_merge(sh.MultiLineString(L))
  for p in sh.get_parts(g):out.append((k,n,sh.simplify(p,1.2 if k<3 else 1)))
 return out
def labels(area):
 out=[];sh.prepare(area);have=set()
 def add(n,x,z,s):
  if n not in have and area.contains(sh.Point(x,z)):have.add(n);out.append((n,round(x),round(z),0 if n in FIRST else s))
 for n,(x,z) in TOWNS.items():add(n,x,z,1)
 t=table('address',['postal_city','geometry']);a=np.array(t['postal_city'].to_pylist(),dtype=object)
 for n in POSTAL:
  p=sh.get_coordinates(shapes('address',t.filter(a==n)));add(n,*np.median(p,0),1)
 t=table('division_area').to_pylist()
 for r in t:
  if r['subtype']!='locality' or r['class']!='land' or r['names']['primary']=='Philadelphia':continue
  g=metres(sh.from_wkb(r['geometry']));q=g.intersection(area)
  if q.area<2.5e5 or q.area<.3*g.area:continue
  # A borough is a town with a middle; a township is mostly a name on land.
  c=q.centroid;c=c if q.contains(c) else q.representative_point();add(r['names']['primary'],c.x,c.y,1 if g.area<9e6 else 2)
 county=[]
 for r in t:
  if r['subtype']=='county' and r['class']=='land':county.append((r['names']['primary'],metres(sh.from_wkb(r['geometry']))))
 return out,county
def main():
 P=pages();line=sh.box(*BOX);area=sh.union_all([sh.box(u*1024,v*1024,u*1024+1024,v*1024+1024) for u,v in P]).intersection(line).difference(sh.simplify(county(),1))
 wood,park,wet,creek=cover(line.difference(county()))
 inner=lambda g:g.intersection(area)
 S=streets(area);T,C=labels(area);w=Stream();names={'':0}
 for _,n,_ in S:names.setdefault(n,len(names))
 raw='\n'.join(names).encode();w.put(len(raw),*raw)
 # outside the pages only the rivers, dimmed
 far=[p for p in polys(sh.simplify(wet.difference(area),12)) if p.area>40000];w.put(len(far))
 for p in far:
  R=[p.exterior,*[r for r in p.interiors if sh.Polygon(r).area>4e4]];w.put(len(R))
  for r in R:w.path(sh.get_coordinates(r)[:-1],4)
 # squares: fills, creeks, streets
 blocks=[(i,j) for i in range(X0//BLOCK,10) for j in range(Z0//BLOCK,7) if sh.box(i*BLOCK,j*BLOCK,i*BLOCK+BLOCK,j*BLOCK+BLOCK).intersects(area)]
 lay=[(LAND,area),(WOOD,inner(wood)),(PARK,inner(park)),(WET,inner(wet))];lay=[(k,sh.STRtree(polys(g)),polys(g)) for k,g in lay];crk=inner(creek)
 geo=[s[2] for s in S];tree=sh.STRtree(geo);w.put(len(blocks));kinds=Counter()
 for i,j in blocks:
  ox,oz=i*BLOCK,j*BLOCK;box=sh.box(ox,oz,ox+BLOCK,oz+BLOCK);pad=box.buffer(6,join_style='mitre');w.put(i,j)
  for k,t,L in lay:
   F=[p for q in t.query(pad) for p in polys(sh.make_valid(L[q]).intersection(pad)) if p.area>(300 if k==WET else 900)];w.put(len(F))
   for p in F:
    R=[p.exterior,*[r for r in p.interiors if sh.Polygon(r).area>900]];w.put(len(R))
    for r in R:w.path(sh.get_coordinates(r)[:-1],2,ox,oz)
   kinds[k]+=len(w.b)
  L=[p for p in sh.get_parts(crk.intersection(box)) if p.geom_type=='LineString' and p.length>20];w.put(len(L))
  for p in L:w.path(sh.get_coordinates(p),2,ox,oz)
  out=[]
  for q in tree.query(box,predicate='intersects'):
   g=S[q][2].intersection(box);g=sh.line_merge(g) if g.geom_type=='MultiLineString' else g
   for p in sh.get_parts(g):
    if p.geom_type=='LineString' and p.length>1:out.append((S[q][0],names[S[q][1]],p))
  out.sort(key=lambda o:o[:2]);w.put(len(out));last=0
  for k,n,p in out:w.put(k,n-last);last=n;w.path(sh.get_coordinates(p),.5,ox,oz)
 w.put(len(T))
 for n,x,z,s in T:q=n.encode();w.put(len(q),*q,x,z,s)
 # county lines, away from the coast and the city's own edge
 edge=[]
 for n,g in C:
  for m,h in C:
   if n<m and 'Philadelphia County' not in(n,m):edge+=[p for p in sh.get_parts(sh.line_merge(sh.simplify(g,8).boundary.intersection(h.buffer(25)))) if p.geom_type=='LineString' and p.length>900]
 edge=[p for q in edge for p in sh.get_parts(sh.simplify(q,8).intersection(area)) if p.geom_type=='LineString' and p.length>200];w.put(len(edge))
 for p in edge:w.path(sh.get_coordinates(p),4)
 b=w.pack();(dest/'atlas.bin').write_bytes(b);print(len(w.b),'raw',len(b),'bytes',len(S),'streets',len(T),'names',len(edge),'county lines',len(blocks),'squares')
if __name__=='__main__':main()
