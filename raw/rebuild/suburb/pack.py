"""Write map/suburb from WORK: net.pkl, ground.npy, cover.pkl and buildings.pkl.

    python pack.py [U_V ...]      all pages, or just some

buildings.pkl: a list of (polygon in metres, height, use id, fronts) and the
table of uses, from buildings.py. Without it the pages have no buildings.
The order here must match decode() in js/suburbs.js."""
from common import *
import pickle,os,multiprocessing as mp
from collections import defaultdict
from net import WIDE,CLASS
MODES=['motorway','trunk','motorway_link','trunk_link','primary_link','primary','secondary','tertiary','residential','service']
def width(r,deck=False):
 k,n=r[0],r[6]
 if k.endswith('_link'):return 3.45*(n or 1)+1.45
 if k=='motorway' or k=='trunk' and r[5]:return 3.45*(n or (3 if k=='motorway' else 2))+1.1
 return WIDE[CLASS[k]]+(1.6 if deck else 0)
def mode(r):
 k=r[0];return MODES.index('primary_link' if k.endswith('_link') and k not in MODES else k if k in MODES else 'residential')
def big(r):return r[0]=='motorway' or r[0].endswith('_link') or r[0]=='trunk' and r[5]
def chain(items):
 """Join pieces with equal keys end to end. items: (key, points)."""
 at=defaultdict(list)
 for i,(k,p) in enumerate(items):at[k,tuple(p[0][:2])].append((i,0));at[k,tuple(p[-1][:2])].append((i,1))
 used=set();out=[]
 for i,(k,p) in enumerate(items):
  if i in used:continue
  used.add(i);line=[tuple(q) for q in p]
  for end in(1,0):
   while True:
    a,b=(line[-1],line[-2]) if end else (line[0],line[1]);best=None
    for j,e in at[k,a[:2]]:
     if j in used:continue
     q=items[j][1];q=q if e==0 else q[::-1]
     if k[-1] and e!=(0 if end else 1):continue        # one-way: keep the direction
     if len(q[0])>2 and abs(q[0][2]-a[2])>.03:continue
     u=(a[0]-b[0],a[1]-b[1]);v=(q[1][0]-q[0][0],q[1][1]-q[0][1]);c=(u[0]*v[0]+u[1]*v[1])/((math.hypot(*u)*math.hypot(*v)) or 1)
     if c>.7 and (best is None or c>best[0]):best=c,j,q
    if not best:break
    used.add(best[1]);r=[tuple(x) for x in best[2][1:]];line=line+r if end else r[::-1]+line
  out.append((k,np.array(line)))
 return out
def split(p,keep):
 """Runs of whole segments whose middle keep() accepts."""
 m=(p[:-1,:2]+p[1:,:2])/2;ok=keep(m);i=0
 while i<len(ok):
  if not ok[i]:i+=1;continue
  j=i
  while j<len(ok) and ok[j]:j+=1
  yield p[i:j+1];i=j
# Bridges on the city line that neither side has, where Overture marks them: width, then x, z and the height of the road along the middle.
CONTACT=[('Knights Road',23.6,[(17479.2,-16022.7,19.42),(17485,-16034.8,19.55),(17491.6,-16048.4,19.74)])]
def prepare():
 N=pickle.load(open(WORK/'net.pkl','rb'));rows=N['rows'];names={'':0};s=[];main_=[];way=[]
 for r in rows:names.setdefault(r[1],len(names))
 walks=sh.STRtree(N['walks'])
 for k,r in enumerate(rows):
  if r[3] or r[4]:continue
  g=sh.LineString(r[2]);l=g.length;t=0;parts=[]
  for a,b in N['cut'].get(k,[])+[(l,l)]:
   if a-t>.5:parts.append(sh.get_coordinates(sh.ops.substring(g,t,a)))
   t=max(t,b)
  for p in parts:
   if big(r):main_.append(((mode(r),round(width(r)*10),True),p))
   else:s.append(((CLASS[r[0]],r[1],bool(r[5])),p))
 for kind,src in((0,N['decks']),(1,N['fills'])):
  for k,p,_ in src:
   r=rows[k];way.append(((mode(r),round(width(r,True)*10),kind,bool(r[5])),p))
 for name,w,p in CONTACT:
  r=next(r for r in rows if r[1]==name and r[5]);way.append(((mode(r),round(w*10),0,False),np.array(p,float)))
 S=chain(s);M=chain(main_);Y=chain(way)
 # Streets get a sidewalk where one is mapped beside them, or where homes stand close
 near=[];mid=[]
 for (c,n,o),p in S:
  g=sh.LineString(p);q=sh.line_interpolate_point(g,np.linspace(.15,.85,4),normalized=True);near.append(np.mean([len(walks.query(x,predicate='dwithin',distance=16))>0 for x in q])>=.5)
 return names,S,M,Y,near
def simple(p,tol):
 g=sh.get_coordinates(sh.simplify(sh.LineString(p[:,:2]),tol));return g
G=None
def write(k):
 u,v=k;d=G;ox,oz=u*1024,v*1024;w=Stream();City=city()
 mine=[a*8+b for a in range(8) for b in range(8) if (u*8+a,v*8+b) in City];w.put(len(mine),*mine)
 a,b=(oz-Z0)//8,(ox-X0)//8;H=np.rint(d['ground'][a:a+129,b:b+129]*10).astype(int);R=H.copy();R[1:,1:]=H[1:,1:]-H[1:,:-1]-H[:-1,1:]+H[:-1,:-1];R[0,1:]=H[0,1:]-H[0,:-1];R[1:,0]=H[1:,0]-H[:-1,0];w.put(*R.ravel())
 seams=[]
 for i in range(8):
  for j in range(8):
   if (u*8+i,v*8+j) in City:continue
   for side,(p,q,sl) in enumerate(((-1,0,np.s_[:,32]),(1,0,np.s_[:,0]),(0,-1,np.s_[32,:]),(0,1,np.s_[0,:]))):
    t=City.get((u*8+i+p,v*8+j+q))
    if t is not None:seams.append((i*8+j,side,np.diff(t[sl],prepend=0)))
 w.put(len(seams))
 for i,side,h in seams:w.put(i,side,*h)
 c=d['cover']['grid'][a:a+128,b:b+128].ravel();e=np.r_[0,np.nonzero(np.diff(c))[0]+1,len(c)]
 for i,j in zip(e,e[1:]):w.put(c[i],j-i)
 box=sh.box(ox-2,oz-2,ox+1026,oz+1026);A=[]
 for i in sorted(d['areaT'].query(box,predicate='intersects')):
  g,cl,bg=d['cover']['areas'][i]
  for p in sh.get_parts(sh.simplify(sh.make_valid(g) if g.is_valid else g.buffer(0),.6).intersection(box)):
   if p.geom_type=='Polygon' and p.area>12:A.append((cl,bg,[sh.get_coordinates(q)[:-1] for q in(p.exterior,*[h for h in p.interiors if sh.Polygon(h).area>20])]))
 w.put(len(A))
 for cl,bg,rings in A:
  w.put(cl,bg,len(rings))
  for q in rings:w.path(q,.25,ox,oz)
 L=[]
 for i in d['lineT'].query(box,predicate='intersects'):
  g,cl,wd=d['cover']['lines'][i]
  for p in sh.get_parts(sh.simplify(g,.5).intersection(box)):
   if p.geom_type=='LineString' and p.length>1:L.append((cl,wd,sh.get_coordinates(p)))
 w.put(len(L))
 for cl,wd,p in L:w.put(cl,round(wd*10));w.path(p,.25,ox,oz)
 pad=sh.box(ox-18,oz-18,ox+1042,oz+1042);out=[]
 for i in d['sT'].query(pad,predicate='intersects'):
  (c,n,o),p=d['S'][i]
  for g in sh.get_parts(sh.simplify(sh.LineString(p),.12).intersection(pad)):
   if g.geom_type=='LineString' and g.length>.5:
    q=sh.get_coordinates(g)
    out.append((c,int(d['near'][i])|(2 if o else 0),d['names'][n],q))
 w.put(len(out))
 for c,f,n,q in out:w.put(c,f,n);w.path(q,.1,ox,oz)
 inside=lambda m:(m[:,0]>=ox)&(m[:,0]<ox+1024)&(m[:,1]>=oz)&(m[:,1]<oz+1024)
 wide=lambda m:(m[:,0]>=ox-20)&(m[:,0]<ox+1044)&(m[:,1]>=oz-20)&(m[:,1]<oz+1044)
 out=[]
 for i in d['mT'].query(sh.box(ox-20,oz-20,ox+1044,oz+1044)):
  (m,wd,_),p=d['M'][i];p=sh.get_coordinates(sh.segmentize(sh.simplify(sh.LineString(p),.12),40));out+=[(m,wd,q) for q in split(p,wide)]
 w.put(len(out))
 for m,wd,q in out:w.put(m,wd);w.path(q,.1,ox,oz)
 out=[]
 for i in d['yT'].query(sh.box(ox,oz,ox+1024,oz+1024)):
  (m,wd,kind,_),p=d['Y'][i];out+=[(m,wd,kind,q) for q in split(p,inside)]
 w.put(len(out))
 for m,wd,kind,q in out:w.put(m,wd,kind);w.path(q,.01,ox,oz)
 B=d['bpage'].get(k,[]);w.put(len(B))
 for i in B:
  g,h,use,f=d['build'][i];rings=[sh.get_coordinates(q)[:-1] for q in(g.exterior,*g.interiors)];w.put(round(h*10),use,len(rings))
  for q in rings:w.path(q,.1,ox,oz)
  w.put(*f)
 # canopy: runs of squares without and with trees
 c=np.r_[0,d['cover']['tree'][a:a+128,b:b+128].ravel().astype(int),0];e=np.nonzero(np.diff(c))[0];w.put(*np.diff(np.r_[0,e,16384] if len(e)%2==0 and (not len(e) or e[-1]<16384) else np.r_[0,e]))
 raw=w.pack();(dest/f'{u}_{v}.bin').write_bytes(raw);return len(raw),len(B)
def load():
 global G
 names,S,M,Y,near=prepare();c=pickle.load(open(WORK/'cover.pkl','rb'));P=pages();f=WORK/'buildings.pkl';build,uses=pickle.load(open(f,'rb')) if f.exists() and not os.environ.get('NOBUILD') else ([],[]);by=defaultdict(list)
 if build:
  cx=sh.get_coordinates(sh.centroid(np.array([b[0] for b in build],dtype=object)))
  for i,(x,z) in enumerate(cx):by[int(x//1024),int(z//1024)].append(i)
 tree=lambda L:sh.STRtree([sh.LineString(p[:,:2]) for _,p in L]);G=dict(names=names,S=S,M=M,Y=Y,near=near,cover=c,ground=np.load(WORK/'ground.npy'),build=build,bpage=by,sT=tree(S),mT=tree(M),yT=tree(Y),areaT=sh.STRtree([a[0] for a in c['areas']]),lineT=sh.STRtree([a[0] for a in c['lines']]))
 H=G['ground']
 for a,b,q,r,w in pickle.load(open(WORK/'net.pkl','rb'))['pits']:H[a:b,q:r]=np.minimum(H[a:b,q:r],w)
 return P,uses
def main():
 P,uses=load();dest.mkdir(exist_ok=True);city();want=[tuple(map(int,a.split('_'))) for a in sys.argv[1:]] or P
 with mp.get_context('fork').Pool(4) as pool:R=pool.map(write,want,chunksize=8)
 (dest/'index.json').write_text(json.dumps(dict(pages=P,uses=uses,line=[np.rint(sh.get_coordinates(sh.simplify(q,.5))[:-1]*10).astype(int).ravel().tolist() for p in sh.get_parts(county()) for q in(p.exterior,*p.interiors)],open=json.load(open(WORK/'open.json'))),separators=(',',':')))
 c=zlib.compressobj(9,zlib.DEFLATED,-15);(dest/'names.bin').write_bytes(c.compress('\n'.join(G['names']).encode())+c.flush())
 print(len(want),'pages',sum(r[0] for r in R)/1e6,'MB',sum(r[1] for r in R),'buildings, largest',max(r[0] for r in R))
if __name__=='__main__':main()
