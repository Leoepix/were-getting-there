"""Pier decks: outline, height and shore of each"""
import where
import json,pickle,zlib,numpy as np,shapely as sh,shapely.geometry as G,glob,math,pyarrow.parquet as pq
from shapely.strtree import STRtree
rt=where.ROOT+'/map/';B,wet=pickle.load(open('base.pkl','rb'));W=STRtree(wet)
rd=lambda n:json.loads(zlib.decompress(open(rt+n+'.bin','rb').read(),-15))
C={}
def page(i,j):
  k=(i//8,j//8)
  if k not in C:
    try:C[k]=rd(f'{k[0]}_{k[1]}')
    except FileNotFoundError:C[k]={}
  return C[k].get(str(i*4096+j))
def H(x,z):
  t=page(int(x//128),int(z//128))
  if not t:return None
  u=(x%128)/4;v=(z%128)/4;i,j=int(u),int(v);a,b=u-i,v-j;h=t['h'];n=i+33*j
  return ((h[n]*(1-a-b)+h[n+1]*a+h[n+33]*b) if a+b<=1 else (h[n+34]*(a+b-1)+h[n+1]*(1-b)+h[n+33]*(1-a)))/100
def iswet(x,z):
  p=G.Point(x,z);return len(W.query(p,predicate='within'))>0 or H(x,z) is None
D={f[4:-4]:np.load(f) for f in glob.glob('dsm_*.npz')};D={k:(d['box'],d['top'],d['gnd']) for k,d in D.items()}
K=list(B);TR=STRtree([B[k][1] for k in K])
def tops(g):
  out=[]
  for bx,t,_ in D.values():
    b=g.bounds;a=[max(0,int(b[0]-bx[0])),max(0,int(b[1]-bx[1])),int(b[2]-bx[0])+1,int(b[3]-bx[1])+1]
    if a[2]<=0 or a[3]<=0 or a[0]>=t.shape[1] or a[1]>=t.shape[0]:continue
    s=t[a[1]:a[3],a[0]:a[2]];yy,xx=np.mgrid[a[1]:a[1]+s.shape[0],a[0]:a[0]+s.shape[1]];v=s[sh.contains_xy(g,xx+bx[0]+.5,yy+bx[1]+.5)];v=v[(v>-90)&(v<900)]
    if len(v)>len(out):out=v
  return np.array(out)
E=math.cos(math.radians(39.9524))*111320
P=lambda g:sh.transform(sh.from_wkb(g),lambda c:np.column_stack([(c[:,0]+75.1636)*E,(39.9524-c[:,1])*110990]))
def heights(g):
  """above the ground beside it: middle, rim"""
  best=None
  for bx,t,gn in D.values():
    c=g.centroid;x,z=c.x-bx[0],c.y-bx[1]
    if not(3<x<t.shape[1]-3 and 3<z<t.shape[0]-3):continue
    r=math.sqrt(g.area/math.pi);R=int(r+8);a,b=max(0,int(x)-R),max(0,int(z)-R);T=t[b:b+2*R,a:a+2*R];yy,xx=np.mgrid[b:b+T.shape[0],a:a+T.shape[1]];d=np.hypot(xx+.5-x,yy+.5-z);ok=(T>-90)&(T<900)
    o=T[ok&(d>r+2)&(d<r+7)];m=T[ok&(d<max(1.5,r*.45))];e=T[ok&(d>r*.72)&(d<r*.93)]
    if len(o)<5 or len(m)<3 or len(e)<3:continue
    g0=np.percentile(o,15);best=(float(np.median(m)-g0),float(np.percentile(e,75)-g0))
  return best
if __name__=='__main__':
  names={x['attributes']['objectid']:x['attributes']['building_name'] for x in json.load(open('piers.json'))['features']}
  # The promenade round the boat basin is filed as a 22 m high building.
  names.update({281:"PIER PENN'S LANDING PROMENADE",5412:'PIER 28 PROMENADE'})
  cand=[(B[f][1],n,f) for f,n in names.items() if f in B and n.startswith('PIER')];omit=[c[2] for c in cand]+where.PULLED_DOWN;allp=[c[0] for c in cand];mer=sh.unary_union(allp)
  for q in pq.read_table('infrastructure.pq').to_pylist():
    if q['class']!='pier':continue
    g=P(q['geometry']);c=g.centroid
    if not page(int(c.x//128),int(c.y//128)):continue
    if 'Line' in g.geom_type:g=g.buffer(1.1,cap_style=2)
    g=sh.make_valid(g)
    for part in getattr(g,'geoms',[g]):
      if part.geom_type!='Polygon' or part.area<25:continue
      r=part.difference(mer.buffer(.5))
      if r.area>.6*part.area:cand.append((part,(q['names'] or {}).get('primary') or '',0,dict(q['source_tags'] or {})))
  out=[];skip=0
  for g,n,f,*tg in cand:
    b=[B[K[i]][1] for i in TR.query(g,predicate='intersects') if K[i] not in names or not names[K[i]].startswith('PIER')];bu=sh.unary_union([q.buffer(2) for q in b]) if b else G.Polygon();op=g.buffer(-.7).difference(bu);v=tops(op) if op.area>4 else np.array([])
    dry=v[v>.9] if len(v) else v
    if len(dry)>8:
      h,e=np.histogram(dry,np.arange(.9,12,.25));k=h.argmax();Y=float(np.median(dry[(dry>e[k]-.25)&(dry<e[k]+.5)]));green=float((dry>Y+2).mean())
    else:Y=.75 if len(v)>8 or g.area<700 and not f else 2.4;green=0
    # what the 4 m ground does under it
    x0,z0,x1,z1=g.bounds;st=max(2,math.sqrt(g.area/400));pts=[(x,z) for x in np.arange(x0+st/2,x1,st) for z in np.arange(z0+st/2,z1,st) if g.contains(G.Point(x,z))];hs=[H(*p) for p in pts];hs=[a for a in hs if a is not None]
    if not hs:continue
    low=np.mean([a<Y-.5 for a in hs])
    if low<.12 and low*g.area<300:skip+=1;continue
    g=g.simplify(.25)
    g=G.Polygon(g.exterior,[i for i in g.interiors if G.Polygon(i).area>20]).buffer(0)
    if g.geom_type!='Polygon':g=max(g.geoms,key=lambda a:a.area)
    # shore: outline points whose outside is dry
    ring=g.exterior;L=ring.length;shore=[]
    for s in np.arange(0,L,3):
      a=ring.interpolate(s);t=ring.interpolate(s+.5);dx,dz=t.x-a.x,t.y-a.y;l=math.hypot(dx,dz) or 1
      for sg in(1,-1):
        x,z=a.x-dz/l*sg*3,a.y+dx/l*sg*3
        if not g.contains(G.Point(x,z)):
          if not iswet(x,z) and (H(x,z) or 0)>1.0:shore.append((round(a.x-dz/l*sg*1.2,1),round(a.y+dx/l*sg*1.2,1)))
          break
    lane=(tg[0] if tg else {})
    kind='float' if Y<1.3 and not f else 'wild' if green>.22 and not b else 'port' if g.area>9000 or b and bu.intersection(g).area>.3*g.area else 'timber'
    out.append([round(Y,2),kind,n,[[round(x,1),round(z,1)] for x,z in list(g.exterior.coords)[:-1]],[[[round(x,1),round(z,1)] for x,z in list(i.coords)[:-1]] for i in g.interiors],shore,round(g.area)])
  json.dump({'omit':omit,'decks':out},open('decks.json','w'))
  import collections
  print(len(omit),len(out),'skipped',skip,collections.Counter(o[1] for o in out),sum(1 for o in out if not o[5]),'without shore')
  for o in sorted(out,key=lambda o:-o[6])[:60]:print(o[0],o[1],o[2][:30],o[6],o[3][0],'shore',len(o[5]))
