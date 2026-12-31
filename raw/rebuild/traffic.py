"""Where cars drive in the city, and how many: map/traffic.bin.

For each direction of each street of map/network.bin: the line down the middle
of its right-hand lane, how many lanes there are, where cars stop at the
corner, and how many go by on an average weekday. Highway lanes come from the
ribbons in map/transit, street lanes from the surveyed curbs (buslanes.py) and
OpenStreetMap's lane counts, as in markings.py.

python traffic.py <scratch>     about three minutes, the scratch folder keeps the curbs"""
import json,math,re,sys,zlib
from collections import defaultdict,Counter
from pathlib import Path
import numpy as np,shapely as sh
scratch=Path(sys.argv[1]);scratch.mkdir(parents=True,exist_ok=True)
if not (scratch/'match.json').exists():(scratch/'match.json').write_text('{"route":{}}') # buslanes wants it, for its own routes
import buslanes as bl
from graph import root,unpack
E,LEN,lines=bl.E,bl.LEN,bl.lines;J=unpack(root/'map/street/junctions.bin');GRADE=J['grade'];EAST=111320*math.cos(math.radians(39.9524))
SKIP={'RUN','CRK','TUNL','SPUR','PATH','WALK','TRL'};N=len(E)
KIND={r[0]:r[5] for r in unpack(root/'map/network.bin')['street']}
kind=lambda e:KIND[E[e][4]]
big=lambda e:kind(e) in('EXPY','RAMP') or kind(e)=='BLVD' and GRADE[E[e][4]]==1
use=[e for e in range(N) if kind(e) not in SKIP and LEN[e]>1]
# ---------- cars a day
"""FHWA's Highway Performance Monitoring System gives each street's busiest stretch (statisticsoftheworld.com lists them);
DVRPC report 23108 has Center City's streets counted one by one in 2019. A street's own count is taken as SHARE of its peak."""
SHARE=.62
PEAK=dict(x.rsplit(':',1) for x in (Path(__file__).parent/'hand/traffic-counts.txt').read_text().splitlines() if x and x[0]!='#')
key=lambda n:re.sub(r'\s+',' ',re.sub(r'^(N|S|E|W|NB|SB|EB|WB) ','',n.upper())).strip()
PEAKS=defaultdict(int)
for k,v in PEAK.items():PEAKS[key(k)]=max(PEAKS[key(k)],int(v))
own={k.upper():int(v) for k,v in PEAK.items()}
RANGE={1:(30000,70000),2:(8000,30000),3:(3500,15000),4:(1200,7000),5:(250,2200)}
def volume(e):
 """both directions together, or all of a one-way street"""
 i=E[e][4];g=GRADE[i];n=(E[e][5] or '').upper()
 if kind(e)=='EXPY':
  return 82000 if 'DELAWARE' in n else 60000 if 'SCHUYLKILL' in n else 50000 if 'VINE' in n else 32000 if 'WOODHAVEN' in n else 30000 # each way
 if kind(e)=='RAMP':return 9000
 lo,hi=RANGE.get(g,(100,900));p=own.get(n) or PEAKS.get(key(n));v=p*SHARE if p else math.sqrt(lo*hi) if g<5 else 350
 if g==1:return 34000 # Roosevelt Boulevard's inner lanes, each way
 if 'ROOSEVELT' in n:return 15000
 return min(hi,max(lo,v))
# ---------- streets
def osm():
 out=[]
 for f in json.load(open(root/'raw/roads-major.json'))['elements']:
  t=f['tags'];g=[q for q in f.get('geometry',[]) if q]
  if t.get('highway') in('primary','secondary','tertiary','trunk') and str(t.get('lanes','')).isdigit() and len(g)>1:out.append((sh.LineString([((q['lon']+75.1636)*EAST,(39.9524-q['lat'])*110990) for q in g]),int(t['lanes']),t.get('oneway')=='yes'))
 return out
O=osm();OT=sh.STRtree([o[0] for o in O])
def count(e,one):
 q=lines[e].interpolate(.5,normalized=True);h=bl.head(e,LEN[e]/2);best=(9,None)
 for i in OT.query(q.buffer(9)):
  l,n,o=O[i];d=l.distance(q)
  if d>=best[0] or o!=one:continue
  k=l.project(q);a,b=l.interpolate(max(0,k-3)),l.interpolate(k+3);t=math.atan2(b.y-a.y,b.x-a.x)-h
  if abs(math.cos(t))>.94:best=(d,n)
 return best[1]
streets=[e for e in use if not big(e)];high=[e for e in use if big(e)]
right,how=bl.driven(streets);print(len(streets),'street directions',dict(how),flush=True)
# room on either side of the centerline, one look in the middle of each
P=[];T=[]
for e in streets:p,t=bl.along(lines[e],np.array([.35,.5,.65])*LEN[e]);P.append(p);T.append(t)
P=np.vstack(P);T=np.vstack(T);one=np.repeat([not bl.two[E[e][4]] for e in streets],3);H,G=bl.lanes(P,np.c_[-T[:,1],T[:,0]],one);H=np.median(H.reshape(-1,3),1);G=np.median(G.reshape(-1,3),1)
# ---------- heights and highway lanes, from the ribbons
R=[]
for k in json.load(open(root/'map/transit/index.json')):
 for t in unpack(root/f'map/transit/{k}.bin').values():
  for s in t['way']:
   a,b=s[0],s[1]
   if len(s)>8 and s[8]:F,Q=s[8];a=[(F[0]+F[2])/2,a[1],(F[1]+F[3])/2];b=[(Q[0]+Q[2])/2,b[1],(Q[1]+Q[3])/2]
   if math.hypot(a[0]-b[0],a[2]-b[2])>.05:R.append((a[0],a[2],b[0],b[2],a[1],b[1],s[2],s[5] in('motorway','motorway_link','trunk_link'),s[5]=='trunk'))
R=np.array(R,float);RT=sh.STRtree(sh.linestrings(R[:,:4].reshape(-1,2,2)))
def ribbon(P,T,fast,reach):
 """for each point the ribbon it lies on, going the same way: middle, width, height"""
 I,K=RT.query(sh.points(P),predicate='dwithin',distance=reach);d=R[K,2:4]-R[K,:2];l=np.hypot(*d.T);d/=l[:,None];v=P[I]-R[K,:2]
 u=(v*d).sum(1);c=(d*T[I]).sum(1);off=d[:,1]*v[:,0]-d[:,0]*v[:,1] # left of the ribbon's middle
 f=fast[I];ok=(u>-1.5)&(u<l+1.5)&np.where(f,c>.93,abs(c)>.95)&np.where(f,(R[K,7]+R[K,8])>0,R[K,7]==0)&np.where(f,True,abs(off)<R[K,6]/2+1)
 I,K,u,l,off=I[ok],K[ok],u[ok],l[ok],off[ok];o=np.lexsort((abs(off),I));I,K,u,l,off=I[o],K[o],u[o],l[o],off[o];first=np.r_[True,I[1:]!=I[:-1]] if len(I) else np.zeros(0,bool)
 I,K,u,l=I[first],K[first],np.clip(u[first]/l[first],0,1),l[first];y=np.full(len(P),np.nan);w=y.copy();m=np.full((len(P),2),np.nan)
 y[I]=R[K,4]+(R[K,5]-R[K,4])*u;w[I]=R[K,6];m[I]=R[K,:2]+(R[K,2:4]-R[K,:2])*u[:,None];return m,w,y
def dense(pts,step=6.):
 L=sh.LineString(pts);n=max(2,int(math.ceil(L.length/step))+1);return sh.get_coordinates(sh.line_interpolate_point(L,np.linspace(0,L.length,n)))
way={};lanes={};width={}
def runs(ed,line,fast,reach):
 Q=[dense(line(e)) for e in ed];A=np.vstack(Q);D=np.vstack([np.gradient(q,axis=0) for q in Q]);D/=np.maximum(1e-9,np.hypot(*D.T))[:,None];m,w,y=ribbon(A,D,np.full(len(A),fast),reach);at=0
 for e,q in zip(ed,Q):
  s=slice(at,at+len(q));at+=len(q);yield e,q,D[s],m[s],w[s],y[s]
def fill(v):
 k=np.isfinite(v);return np.interp(np.arange(len(v)),np.flatnonzero(k),v[k]) if k.any() else v
found=0
for e,q,d,m,w,y in runs(high,lambda e:sh.get_coordinates(lines[e]),True,13):
 r=np.c_[-d[:,1],d[:,0]];o=((m-q)*r).sum(1);ok=np.isfinite(w)
 if ok.any():
  found+=1;W=float(np.median(w[ok]));n=max(1,round((W-1.1)/3.45));o=fill(o);k=np.ones(5)/5;o=np.convolve(np.pad(o,2,'edge'),k,'valid');lw=(W-.84)/n
  way[e]=q+r*(o+W/2-.42-lw/2)[:,None];lanes[e]=n;width[e]=lw;y=np.where(ok,y,np.nan);way[e]=np.c_[way[e],y]
 else:n=1 if kind(e)=='RAMP' else 3;lanes[e]=n;width[e]=3.45;way[e]=np.c_[q+r*((n-1)/2*3.45),y]
print(found,'of',len(high),'highway pieces lie on a ribbon',flush=True)
off={}
for i,(e,q,d,m,w,y) in enumerate(runs(streets,lambda e:right[e],False,12)):
 g=GRADE[E[e][4]];o1=not bl.two[E[e][4]];c=sh.Point(q[len(q)//2]);n=count(e,o1) if g<4 else None
 L=lines[e];k=L.project(c);a,b=L.interpolate(max(0,k-1)),L.interpolate(min(LEN[e],k+1));o=(-(b.y-a.y)*(c.x-a.x)+(b.x-a.x)*(c.y-a.y))/max(1e-6,math.hypot(b.x-a.x,b.y-a.y));off[e]=o
 h,l=[v if math.isfinite(v) else 4 for v in(H[i],G[i])]
 if o1:room=o+l-1.35;n=n or(2 if g<4 and room>3 else 1)
 else:
  up=max(0,min(1.6,h-1.1)-o) # a car keeps nearer to the curb than a bus on a narrow two-way street
  if up:q=q+np.c_[-d[:,1],d[:,0]]*up;o+=up
  room=o-1.45;n=max(1,(n or(4 if g==2 else 2))//2)
 n=int(max(1,min(n,5,math.floor(max(0,room)/2.85)+1)));lanes[e]=n;width[e]=min(3.3,room/(n-1)) if n>1 else 3;way[e]=np.c_[q,y]
# ---------- where cars stop, and where they are back in lane after the corner
S=[]
for p in (root/'map/markings').glob('*_*.bin'):
 for t in unpack(p).values():S+=t.get('stop',[])
S=np.unique(np.array(S),axis=0);SL=sh.linestrings(S.reshape(-1,2,2));ST=sh.STRtree(SL)
legs=defaultdict(dict)
for e in use:
 for n,k in((E[e][0],0),(E[e][1],1)):
  L=lines[e];p,q=(L.interpolate(0),L.interpolate(min(12,LEN[e]))) if not k else (L.interpolate(LEN[e]),L.interpolate(max(0,LEN[e]-12)));legs[n][E[e][4]]=(math.atan2(q.y-p.y,q.x-p.x),e)
half={}
for i,e in enumerate(streets):half[E[e][4]]=(min(H[i],G[i],9) if not math.isfinite(H[i]+G[i]) else min(9,(H[i]+G[i])/2)) if math.isfinite(min(H[i],G[i])) else {2:7,3:5.5,4:4.5}.get(GRADE[E[e][4]],3.8)
def back(e,k):
 n=E[e][k];A=legs[n];me=A[E[e][4]][0];o=[(v[0],i) for i,v in A.items() if i!=E[e][4]]
 if not o:return .5
 if len(o)==1 or big(e):t=min(math.pi-bl.ang(v-me) for v,_ in o);return min(1+7*t,8) if not big(e) else 6
 return max([half.get(i,5)/max(.5,abs(math.sin(v-me))) for v,i in o if abs(math.sin(v-me))>.35] or [2])+1.2
rows=[];painted=0;junk=0
def thin(p):
 """drops points a car would not miss: 8 cm sideways, 12 cm up"""
 keep={0,len(p)-1};todo=[(0,len(p)-1)]
 while todo:
  a,b=todo.pop()
  if b-a<2:continue
  t=np.linspace(0,1,b-a+1)[1:-1,None];q=p[a+1:b];m=p[a]+(p[b]-p[a])*t;d=np.hypot(*(q-m)[:,:2].T)/.08;z=np.abs((q-m)[:,2])/.12;z[~np.isfinite(z)]=0
  z[np.isfinite(q[:,2])!=np.isfinite(p[a,2])]=9;d=np.maximum(d,z);i=int(d.argmax())
  if d[i]>1:i+=a+1;keep.add(i);todo+=[(a,i),(i,b)]
 return p[sorted(keep)]
for e in use:
 p=way[e];L=sh.LineString(p[:,:2])
 if L.length<1:junk+=1;continue
 a,b=back(e,0),back(e,1)
 if not big(e) and len(legs[E[e][1]])>2:
  end=sh.get_coordinates(L.interpolate([max(0,L.length-32),L.length])) if L.length>1 else None
  c=ST.query(L.buffer(.4),predicate='intersects');s=[L.project(L.intersection(SL[i]).centroid) for i in c if L.intersects(SL[i])];s=[L.length-x for x in s if x>L.length*.5 and L.length-x<30]
  if s:b=max(s)+.7;painted+=1
  else:b+=3
 b=min(b,L.length*.45);a=min(a,L.length*.45);f=(1 if E[e][5]=='EXPY' else 2 if kind(e)=='RAMP' else 3 if big(e) else 0);v=volume(e)
 if bl.two[E[e][4]]:v/=2
 rows.append((E[e][4]*2+E[e][6],E[e][0],E[e][1],lanes[e],round(width[e]*100),f,round(a*10),round(b*10),max(1,round(v/50)),thin(p)))
rows.sort(key=lambda r:r[0]);out={k:[] for k in('id','a','b','n','w','f','s','t','v','p','x','z','y')};last=[0,0,0]
for r in rows:
 for k,v in zip(('id','a','b','n','w','f','s','t','v'),r):out[k].append(v)
 out['p'].append(len(r[9]))
 for x,z,y in r[9]:
  q=[round(x*10),round(z*10)];out['x'].append(q[0]-last[0]);out['z'].append(q[1]-last[1]);last[:2]=q
  if math.isfinite(y):h=round(y*20);out['y'].append(h-last[2]);last[2]=h
  else:out['y'].append(None)
i0=0
for i,v in enumerate(out['id']):out['id'][i],i0=v-i0,v
z=zlib.compress(json.dumps(out,separators=(',',':')).encode(),9)[2:-4];(root/'map/traffic.bin').write_bytes(z)
print(len(rows),'directions',len(out['x']),'points',painted,'stop at a painted line,',len(z),'bytes; lanes',Counter(out['n']),'left out',junk)
