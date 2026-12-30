"""Crosswalks, stop lines, lane lines and bike lanes, fitted to the measured
curbs. Writes map/markings/, in pages like the map's own.   python3 markings.py [scratch folder]

Every number comes from cross-sections of the curb polygons in the map pages:
a crosswalk sits where a street has narrowed to its normal width after the
corner, and reaches from curb to curb there. Fetches the city's Street_Centerline,
Bike_Network and Intersection_Controls layers into the scratch folder once."""
import sys,json,gzip,zlib,math,subprocess,concurrent.futures as cf
from pathlib import Path
from collections import defaultdict,Counter
from shapely.ops import substring
import numpy as np,shapely as sh
root=Path(__file__).parents[2];tmp=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/markings');tmp.mkdir(exist_ok=True,parents=True)
EAST=111320*math.cos(math.radians(39.9524))
API='https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/'
def layer(name):
 file=tmp/f'{name}.json.gz'
 if not file.exists():
  get=lambda u:json.loads(subprocess.run(['curl','-sS','--retry','3',API+name+'/FeatureServer/0'+u],capture_output=True,check=True).stdout)
  i=get('?f=json');n=get('/query?where=1%3D1&returnCountOnly=true&f=json')['count'];m=min(2000,i['maxRecordCount'])
  one=lambda o:get(f'/query?where=1%3D1&outFields=*&outSR=4326&f=geojson&resultRecordCount={m}&resultOffset={o}&orderByFields={i["objectIdField"]}')['features']
  with cf.ThreadPoolExecutor(8) as p:json.dump([f for q in p.map(one,range(0,n,m)) for f in q],gzip.open(file,'wt'))
 return json.load(gzip.open(file))
def xy(f):
 g=f['geometry']
 if not g:return []
 return [np.array([((a+75.1636)*EAST,(39.9524-b)*110990) for a,b,*_ in l]) for l in ([g['coordinates']] if g['type']=='LineString' else g['coordinates'])]
def inflate(p):return json.loads(zlib.decompress(p.read_bytes(),-15))

# ---- pavement
pages=[p for p in (root/'map').glob('*_*.bin')]
def pavement():
 file=tmp/'pave.wkb'
 if file.exists() and file.stat().st_mtime>max(p.stat().st_mtime for p in pages):return sh.from_wkb(file.read_bytes())
 out=[]
 for p in pages:
  for t in inflate(p).values():
   for poly in t.get('pave') or []:
    r=[q for q in poly if len(q)>2]
    if r:out.append(sh.make_valid(sh.Polygon(r[0],r[1:])))
 u=sh.union_all(out,grid_size=.01);file.write_bytes(sh.to_wkb(u));return u
pave=pavement();poly=[p for p in sh.get_parts(pave) if p.geom_type=='Polygon']
for p in poly:sh.prepare(p)
rings=[r for p in poly for r in (p.exterior,*p.interiors)]
segs=np.concatenate([np.stack([c[:-1],c[1:]],1) for c in (sh.get_coordinates(r) for r in rings)])
stree=sh.STRtree(sh.linestrings(segs))
print(len(poly),'polygons',len(segs),'curb edges',flush=True)
def inside(P):
 out=np.zeros(len(P),bool)
 for p in poly:out|=sh.contains_xy(p,P[:,0],P[:,1])
 return out
REACH=24
def hits(P,D):
 """Sorted distances at which rays from P along unit D cross a curb."""
 out=[[] for _ in P]
 for s in range(0,len(P),200000):
  p=P[s:s+200000];d=D[s:s+200000]
  i,k=stree.query(sh.linestrings(np.stack([p,p+d*REACH],1)))
  a=segs[k,0]-p[i];e=segs[k,1]-segs[k,0];r=d[i];det=r[:,0]*e[:,1]-r[:,1]*e[:,0]
  det=np.where(abs(det)<1e-9,np.nan,det)
  t=(a[:,0]*e[:,1]-a[:,1]*e[:,0])/det;u=(a[:,0]*r[:,1]-a[:,1]*r[:,0])/det
  ok=(u>=0)&(u<1)&(t>=0)&(t<=REACH)
  for q,v in zip(i[ok],t[ok]):out[s+q].append(v)
 for h in out:h.sort()
 return out
def extent(h,on,two):
 """How far the roadway reaches on one side, over narrow medians."""
 if not on:
  if not h or h[0]>5:return None
  h=h[1:]
 while two and len(h)>2 and h[1]-h[0]<5:h=h[2:]
 return h[0] if h else None

# ---- streets
class Street:pass
# Laid by hand in js/roads.js, where the curb map has no roadbed.
PARKWAY={12304,13021,12254,13022,10988,10993}
streets={};nodes=defaultdict(list)
for f in layer('Street_Centerline'):
 k=f['properties'];w=xy(f)
 if not w:continue
 s=Street();s.id=f['id'];s.seg=k['seg_id'];s.name=k['stname'] or '';s.cls=k['class'];s.way=k['oneway'];s.kind=k['st_type']
 s.p=max(w,key=len);s.line=sh.LineString(s.p);s.len=s.line.length;s.ends=[k['fnode_'],k['tnode_']]
 if s.cls is None or not 2<=s.cls<=5 or s.kind in('EXPY','RAMP') or s.len<1:continue
 s.own=s.id in PARKWAY;streets[s.id]=s
 for e in(0,1):nodes[s.ends[e]].append((s,e))
bySeg={s.seg:s for s in streets.values()}
control={f['properties']['node_id']:f['properties']['stoptype'] for f in layer('Intersection_Controls')}
def at(s,d):
 """Position and unit direction at stations d along a street."""
 d=np.clip(d,0,s.len);P=sh.get_coordinates(sh.line_interpolate_point(s.line,d))
 a=sh.get_coordinates(sh.line_interpolate_point(s.line,np.maximum(0,d-1.5)));b=sh.get_coordinates(sh.line_interpolate_point(s.line,np.minimum(s.len,d+1.5)))
 t=b-a;return P,t/np.maximum(1e-9,np.hypot(*t.T))[:,None]
ALL=[];
for s in streets.values():
 s.st=np.arange(.5,s.len,1.);s.st=s.st[(s.st<34)|(s.st>s.len-34)|(np.arange(len(s.st))%5==0)];s.i=(len(ALL),len(ALL)+len(s.st));P,T=at(s,s.st);ALL.extend(np.hstack([P,T]))
ALL=np.array(ALL);print(len(ALL),'sections',flush=True);import time;T0=time.time()
on=inside(ALL[:,:2]);N=np.stack([-ALL[:,3],ALL[:,2]],1) # to the right of travel along the line
R=hits(ALL[:,:2],N);L=hits(ALL[:,:2],-N)
for s in streets.values():
 a,b=s.i;two=s.way=='B'
 s.R=np.array([extent(R[k],on[k],two) or np.nan for k in range(a,b)]);s.L=np.array([extent(L[k],on[k],two) or np.nan for k in range(a,b)])
 w=s.R+s.L;m=(s.st>min(12,s.len*.3))&(s.st<s.len-min(12,s.len*.3))&np.isfinite(w)
 s.w=float(np.percentile(w[m],35)) if m.sum()>2 else np.nan
del R,L

print('measured',round(time.time()-T0),flush=True)
# ---- junctions
def isJunction(n):
 legs=nodes[n]
 if len(legs)<2:return False
 if len(legs)>2:return True
 (a,e),(b,f)=legs
 u=a.p[1]-a.p[0] if e==0 else a.p[-2]-a.p[-1];v=b.p[1]-b.p[0] if f==0 else b.p[-2]-b.p[-1]
 return a.name!=b.name and abs(u@v)<.8*np.hypot(*u)*np.hypot(*v)
junction={n for n in nodes if isJunction(n)}
walks=[];stops=[];stats=Counter()
def mouth(s,e):
 """Station, from end e, at which the street has its normal width."""
 w=s.L+s.R;k=len(w);d=s.st if e==0 else s.len-s.st;o=np.argsort(d)
 lim=min(30,s.len*.45)
 for q in range(len(o)):
  i=o[q]
  if d[i]>lim:break
  if d[i]<2 or not np.isfinite(w[i]):continue
  j=o[q:q+3]
  if np.all(np.isfinite(w[j])) and np.all(w[j]<s.w*1.12+.5):return float(d[i])
 return None
for s in streets.values():
 s.cut=[0,0];s.walk=[None,None]
 for e in(0,1):
  n=s.ends[e]
  if n not in junction:continue
  m=mouth(s,e) if s.w==s.w and s.len>14 else None
  if m is None:s.cut[e]=min(9,s.len*.45);continue
  c=m+1.6;s.cut[e]=c+3.2
  if c>s.len*.45:s.cut[e]=m;continue
  legs=nodes[n];big=min(q.cls for q,_ in legs);kind=control.get(n)
  if not(kind=='Signalized' or big<=3 or kind=='All Way' and s.cls<=4):stats['plain']+=1;s.cut[e]=m;continue
  s.walk[e]=c
def cross(s,e,c):
 """Curb to curb at a crosswalk, the narrower of its two edges."""
 d=c if e==0 else s.len-c;P,T=at(s,np.array([d-1.4,d,d+1.4]));P=P[1]+T[1]*np.array([[-1.4],[0],[1.4]]);T=np.repeat(T[1:2],3,0)
 n=np.stack([-T[:,1],T[:,0]],1);o=inside(P);two=s.way=='B'
 r=[extent(h,q,two) for h,q in zip(hits(P,n),o)];l=[extent(h,q,two) for h,q in zip(hits(P,-n),o)]
 if None in r or None in l:return None
 return P[1],T[1],min(l),min(r)
todo=[(s,e) for s in streets.values() for e in(0,1) if s.walk[e] is not None and not s.own]
for s,e in todo:
 q=cross(s,e,s.walk[e])
 if not q or not 3<q[2]+q[3]<44:stats['no curb']+=1;s.walk[e]=None;continue
 P,T,l,r=q
 n=np.array([-T[1],T[0]]);walks.append([s,e,P,T,l,r,sh.LineString([P-n*(l-.3),P+n*(r-.3)]).buffer(1.2,cap_style='flat')])
# Two centerlines on one pavement would paint the same crossing twice.
walks.sort(key=lambda w:(w[0].cls,-(w[4]+w[5])))
tree=sh.STRtree([w[6] for w in walks]);dead=set()
for i,w in enumerate(walks):
 if i in dead:continue
 for j in tree.query(w[6],predicate='intersects'):
  if j>i and j not in dead:
   small=min(w[6].area,walks[j][6].area)
   if w[6].intersection(walks[j][6]).area>.12*small:dead.add(int(j))
stats['twice']=len(dead)
W=[]
for i,(s,e,P,T,l,r,_) in enumerate(walks):
 if i in dead:continue
 W.append([*P,*T,l,r])
 # Stop line on the side that arrives here.
 n=np.array([-T[1],T[0]]);sign=-1 if e==0 else 1 # travel along +T arrives at end 1
 arrive=s.way=='B' or (s.way=='FT')==(e==1)
 if arrive and s.ends[e] in control and control[s.ends[e]]!='None':
  back=P-T*sign*2.9
  a,b=(-l+.3,r-.3) if s.way!='B' else ((.25,r-.3) if e==1 else (-l+.3,-.25))
  if b-a>1.5:stops.append([*(back+n*a),*(back+n*b)])
stats['walks']=len(W);stats['stops']=len(stops)

# ---- lane lines
osm=[]
for e in json.load(open(root/'raw/roads-major.json'))['elements']:
 t=e['tags'];g=[q for q in e.get('geometry',[]) if q]
 if t.get('highway') in('primary','secondary','tertiary') and str(t.get('lanes','')).isdigit() and len(g)>1:
  osm.append((sh.LineString([((q['lon']+75.1636)*EAST,(39.9524-q['lat'])*110990) for q in g]),int(t['lanes']),t.get('oneway')=='yes'))
otree=sh.STRtree([o[0] for o in osm])
def count(s):
 q=s.line.interpolate(.5,normalized=True);best=(9,None)
 P,T=at(s,np.array([s.len/2]))
 for i in otree.query(q.buffer(9)):
  l,n,one=osm[i];d=l.distance(q)
  if d>=best[0] or one!=(s.way!='B'):continue
  k=l.project(q);a=sh.get_coordinates(l.interpolate([max(0,k-3),k+3]));u=a[1]-a[0]
  if abs(u@T[0])>.94*np.hypot(*u):best=(d,n)
 return best[1]
lines=[]
def inner(s):
 a=s.cut[0];b=s.len-s.cut[1];return (a,b) if b-a>5 else None
def shifted(s,a,b,o):
 l=substring(s.line,a,b)
 l=l if abs(o)<.01 else l.offset_curve(o,join_style='mitre',mitre_limit=2)
 l=l if l.geom_type=='LineString' else max(sh.get_parts(l),key=lambda q:q.length)
 return sh.get_coordinates(l)
for s in streets.values():
 q=inner(s)
 if s.own or s.cls>3 or not q or s.w!=s.w:continue
 k=(s.st>q[0])&(s.st<q[1]);r,l=np.nanmedian(s.R[k]) if np.isfinite(s.R[k]).any() else np.nan,np.nanmedian(s.L[k]) if np.isfinite(s.L[k]).any() else np.nan
 if r!=r or l!=l:continue
 n=count(s)
 if s.way=='B':
  if s.w<7.5:continue
  lines.append([1,0,shifted(s,*q,0)])
  for side,room in((1,r),(-1,l)):
   for j in range(1,(n or 2)//2):
    if j*3.25+2.9<room:lines.append([0,0,shifted(s,*q,side*j*3.25)])
 elif n and n>1 and s.w>5.8:
  w=min(3.3,s.w/n);mid=(r-l)/2
  for j in range(1,n):lines.append([0,0,shifted(s,*q,mid+(j-n/2)*w)])
stats['lines']=len(lines)

# ---- bike lanes
PAINT={'Painted Bike Lane','On-Street Separated Bike Lane','Raised Separated Bike Lane','Advisory Bike Lane'}
lanes=[]
for f in layer('Bike_Network'):
 k=f['properties'];kind=k['bikewaytyp'];s=bySeg.get(k['seg_id'])
 for path in xy(f):
  if len(path)<2 or sh.LineString(path).length<.5:continue
  if s is None:
   s0=Street();s0.p=path;s0.line=sh.LineString(path);s0.len=s0.line.length;s0.cut=[0,0];s0.way=k['oneway'];s0.st=np.arange(.5,s0.len,1.)
   P,T=at(s0,s0.st);n=np.stack([-T[:,1],T[:,0]],1);o=inside(P)
   s0.R=np.array([extent(h,q,False) or np.nan for h,q in zip(hits(P,n),o)]);s0.L=np.array([extent(h,q,False) or np.nan for h,q in zip(hits(P,-n),o)]);u=s0
  else:u=s
  both=('both sides' in k['grouping'] or 'each side' in k['grouping']) and u.way=='B'
  flow=-1 if u.way=='TF' else 1 # travel along the digitised line
  side=-1 if k['bikeside']=='Left' else 1
  two='two-way' in k['grouping'] and '&' not in k['grouping']
  for sign in((1,-1) if both else (side*flow,)):
   travel=sign if both else flow*(-1 if k['bikeflow']=='Contra' else 1)
   width=2.9 if two else 1.65
   a,b=u.cut[0],u.len-u.cut[1]
   if kind=='Shared Use Sidepath':a,b=0,u.len
   if b-a<3:stats['short bike']+=1;continue
   c=(u.R if sign>0 else u.L)[(u.st>a)&(u.st<b)];c=c[np.isfinite(c)]
   curb=float(np.percentile(c,40)) if len(c) else 0
   if not 2.3<curb<16:curb=4.9;stats['bike without curb']+=1
   o=curb-width/2-.26
   if kind=='Sharrow':o=min(2.6,curb*.44)
   if kind=='Shared Use Sidepath':o=curb+1.6
   p=shifted(u,a,b,sign*o)
   if travel<0:p=p[::-1]
   # From here on the path runs the way the bicycles go: side 1 has the curb on its right.
   lanes.append(dict(kind=kind,w=width,p=p,id=f['id'],side=1 if sign*travel>0 else -1,two=two))
# Join what carries on. A small step inside a block becomes one line, and
# a lane goes over a junction as a dashed crossing from its end to the next start.
def heading(p,e):
 v=p[min(len(p)-1,3)]-p[0] if e==0 else p[-1]-p[max(0,len(p)-4)];return v/max(1e-9,np.hypot(*v))
draw=[l for l in lanes if l['kind'] in PAINT];starts=sh.STRtree(sh.points([l['p'][0] for l in draw]));links=[];taken=set()
cand=[]
for i,l in enumerate(draw):
 h=heading(l['p'],1);e=l['p'][-1]
 for j in starts.query(sh.Point(e).buffer(62)):
  if j==i:continue
  v=draw[j]['p'][0]-e;d=np.hypot(*v);f=v@h;o=abs(v[0]*h[1]-v[1]*h[0]);g=heading(draw[j]['p'],0)@h
  if f<-1 or g<.8 or o>max(1.2,min(4,d*.24)) or draw[j]['side']!=l['side'] or draw[j]['two']!=l['two']:continue
  cand.append((d+3*o,d,i,int(j)))
cand.sort();used=set()
for _,d,i,j in cand:
 if ('e',i) in used or ('s',j) in used:continue
 a,b=draw[i],draw[j];used|={('e',i),('s',j)}
 if d<3:
  A=sh.LineString(a['p']);B=sh.LineString(b['p']);k=min(5,A.length*.4,B.length*.4)
  a['p']=np.vstack([sh.get_coordinates(substring(A,0,A.length-k)),(a['p'][-1]+b['p'][0])[None]/2]);b['p']=np.vstack([a['p'][-1:],sh.get_coordinates(substring(B,k,B.length))])
 else:links.append(dict(a,p=np.array([a['p'][-1],b['p'][0]]),link=1,w=min(a['w'],b['w'])))
stats['links']=len(links);stats['bikes']=len(lanes)

# ---- traffic islands: a street does not run over one
isle=[]
for p in poly:
 for r in p.interiors:
  q=sh.Polygon(r)
  if 6<q.area<1400:isle.append(np.round(sh.get_coordinates(r)[:-1],1).tolist())
stats['islands']=len(isle)

# ---- pages
out=defaultdict(lambda:dict(walk=[],stop=[],line=[],bike=[],isle=[]))
def tiles(P,pad):
 P=np.asarray(P);a=np.floor((P.min(0)-pad)/128).astype(int);b=np.floor((P.max(0)+pad)/128).astype(int)
 return [int(i*4096+j) for i in range(a[0],b[0]+1) for j in range(a[1],b[1]+1)]
rd=lambda P,n=2:[[round(float(a),n),round(float(b),n)] for a,b in P]
for w in W:
 r=max(w[4:])+2
 for k in tiles([w[:2]],r):out[k]['walk'].append([round(float(v),2 if q!=2 and q!=3 else 3) for q,v in enumerate(w)])
for s in stops:
 for k in tiles([s[:2],s[2:]],1):out[k]['stop'].append([round(float(v),2) for v in s])
def clip(P,pad,rec,name):
 line=sh.LineString(P)
 for k in tiles(P,pad):
  i=round(k/4096);j=k-i*4096
  for part in sh.get_parts(sh.clip_by_rect(line,i*128-pad,j*128-pad,i*128+128+pad,j*128+128+pad)):
   if part.geom_type=='LineString' and part.length>.05:
    c=sh.get_coordinates(part);out[k][name].append(rec(rd(c),round(line.project(sh.Point(c[0])),2)))
for kind,_,p in lines:clip(p,3,lambda c,s:[kind,s,c],'line')
# N 5th Street passes under the Ben Franklin Bridge plaza in a tunnel the map does not draw:
# its lanes are not painted across the plaza on top.
PLAZA=sh.box(1335,-372,1385,-292)
for l in [l for l in lanes+links if sh.LineString(l['p']).intersects(PLAZA)]:
 parts=[dict(l,p=sh.get_coordinates(g)) for g in sh.get_parts(sh.LineString(l['p'])-PLAZA) if g.length>1]
 for L in (lanes,links):
  for i,o in enumerate(L):
   if o is l:L[i:i+1]=parts;break
for l in lanes+links:clip(l['p'],3,lambda c,s:[l['kind'],l['w'],c,l['id'],l['side'],1,s]+([1] if l.get('link') else []),'bike')
for r in isle:
 for k in tiles(r,8):out[k]['isle'].append(r)
dest=root/'map/markings';dest.mkdir(exist_ok=True)
for p in dest.glob('*'):p.unlink()
book=defaultdict(dict);size=0
for k,v in out.items():
 i=round(k/4096);j=k-i*4096;book[i//8,j//8][str(k)]={a:b for a,b in v.items() if b}
for (a,b),v in book.items():
 c=zlib.compressobj(9,zlib.DEFLATED,-15);z=c.compress(json.dumps(v,separators=(',',':')).encode())+c.flush();(dest/f'{a}_{b}.bin').write_bytes(z);size+=len(z)
(dest/'index.json').write_text(json.dumps(sorted(f'{a}_{b}' for a,b in book)))
print(dict(stats),len(book),'pages',size,'bytes')
