"""Streets, highways and bridges past the city line, with heights.

    python net.py        writes WORK/net.pkl and WORK/ground.npy

Overture (OpenStreetMap) gives the lines and which parts are bridges, USGS the
bare ground. A deck runs between the ground at its two ends. Where it would
pass too low over a road or track it is raised, and the roads that reach it
climb to it at SLOPE over every branch."""
from common import *
import heapq,pickle,time
from collections import defaultdict
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
t0=time.time();say=lambda *a:print(round(time.time()-t0),*a,flush=True)
SLOPE=.06;CLASS=dict(primary=2,secondary=3,tertiary=3,unclassified=4,residential=4,living_street=4,service=5,trunk=2)
MAIN={'motorway','trunk','motorway_link','trunk_link','primary_link','secondary_link','tertiary_link'}
WIDE={0:14,1:14,2:12,3:9,4:6.8,5:4.5}
def flat(rules,key,default):
 """[(from, to, value)] covering the whole of a segment."""
 out=[(0,1,default)]
 for r in rules or []:
  a,b=r['between'] or (0,1);v=r[key];new=[]
  for p,q,o in out:
   for s,e,w in((p,min(q,a),o),(max(p,a),min(q,b),v),(max(p,b),q,o)):
    if e-s>1e-9:new.append((s,e,w))
  out=sorted(new)
 return out
def lanes():
 """Lane counts of the bigger roads, from the original map's OpenStreetMap extract."""
 way={e['id']:e['tags'] for e in json.load(open(root/'raw/roads-major.json'))['elements']};out={}
 for r in table('segsrc').to_pylist():
  for s in r['sources']:
   if s['property']=='' and (s['record_id'] or ' ')[0]=='w':
    n=way.get(int(s['record_id'][1:].split('@')[0]),{}).get('lanes','').split(';')[0]
    if n.isdigit():out[r['id']]=min(7,int(n))
 return out
def load():
 """Pieces between junctions: [class, name, points, bridge, tunnel, one way, lanes, node, node]"""
 conn=table('connector');P=sh.get_coordinates(shapes('connector',conn));at=dict(zip(conn['id'].to_pylist(),P))
 lane=lanes();t=table('segment');G=shapes('segment',t);R=t.drop(['geometry']).to_pylist();out=[];rail=[];walks=[]
 for r,g in zip(R,G):
  if r['subtype']=='rail':
   if r['class'] in('standard_gauge','light_rail','tram','subway') and not any(v in('is_abandoned','is_disused','is_razed') for f in r['rail_flags'] or [] for v in f['values']):
    for a,b,f in flat(r['rail_flags'],'values',[]):
     p=sh.ops.substring(g,a,b,normalized=True)
     if p.length>.1:rail.append((p,'is_bridge' in f,'is_tunnel' in f,r['class']))
   continue
  c=r['class'];s=r['subclass']
  if c=='footway' and s=='sidewalk':walks.append(g);continue
  if c not in CLASS and c!='motorway' or s in('parking_aisle','driveway'):continue
  one=any(a['access_type']=='denied' and (a['when'] or {}).get('heading')=='backward' and not (a['when'] or {}).get('mode') for a in r['access_restrictions'] or [])
  flags=flat(r['road_flags'],'values',[]);kind=c+'_link' if any('is_link' in f for _,_,f in flags) or s=='link' else c
  L=g.length
  if L<.3:continue
  cuts=sorted({0,1}|{x for a,b,_ in flags for x in(a,b)}|{q['at'] for q in r['connectors'] or []});cuts=[0]+[x for x,y in zip(cuts[1:],cuts[2:]+[2]) if x*L>.15 and (1-x)*L>.15]+[1]
  ids={round(q['at'],7):q['connector_id'] for q in r['connectors'] or []};name=(r['names'] or {}).get('primary') or ''
  node=lambda x:tuple(np.round(at[ids[round(x,7)]] if round(x,7) in ids and ids[round(x,7)] in at else sh.get_coordinates(g.interpolate(x,normalized=True))[0],2))
  for a,b in zip(cuts,cuts[1:]):
   m=(a+b)/2;f=next(f for p,q,f in flags if p<=m<=q);h=sh.get_coordinates(sh.ops.substring(g,a,b,normalized=True)).copy()
   if len(h)<2:continue
   n0,n1=node(a),node(b);h[0]=n0;h[-1]=n1
   if n0==n1 and len(h)<4:continue
   out.append([kind,name,h,'is_bridge' in f,'is_tunnel' in f or 'is_covered' in f,one,lane.get(r['id']),n0,n1])
 return out,rail,walks
class Ground:
 def __init__(self,h):self.h=h
 def __call__(self,p):
  p=np.atleast_2d(p);return map_coordinates(self.h,[(p[:,1]-Z0)/STEP,(p[:,0]-X0)/STEP],order=1,mode='nearest')
def meet(h):
 """Bend the outside ground to the city's own edge within 200 m of it."""
 C=city();E={}
 for (i,j),t in C.items():
  for di,dj,sl,f in((-1,0,np.s_[:,0],lambda k:(0,k)),(1,0,np.s_[:,32],lambda k:(32,k)),(0,-1,np.s_[0,:],lambda k:(k,0)),(0,1,np.s_[32,:],lambda k:(k,32))):
   if (i+di,j+dj) in C:continue
   for k,v in zip(range(0,33,2),t[sl][::2]):a,b=f(k);E[i*128+a*4,j*128+b*4]=v/100
 K=np.array(list(E),float);V=np.array(list(E.values()));tree=cKDTree(K)
 a=((K[:,1]-Z0)/STEP).astype(int);b=((K[:,0]-X0)/STEP).astype(int);diff=V-h[a,b]
 say('city edge',len(K),'points, ground differs by',np.percentile(diff,[1,10,50,90,99]).round(2))
 z0,z1,x0,x1=a.min()-30,a.max()+31,b.min()-30,b.max()+31;z,x=np.mgrid[z0:z1,x0:x1];q=np.column_stack([(x.ravel()*STEP+X0),(z.ravel()*STEP+Z0)])
 d,k=tree.query(q,k=6,distance_upper_bound=200);ok=np.isfinite(d);k=np.where(ok,k,0);w=np.where(ok,1/(d+.01)**2,0);s=w.sum(1);D=np.where(s>0,(w*diff[k]).sum(1)/np.maximum(s,1e-9),0)
 f=np.clip(1-np.where(ok[:,0],d[:,0],200)/200,0,1);f=f*f*(3-2*f);h[z0:z1,x0:x1]+=(D*f).reshape(z.shape);h[a,b]=V
def main():
 h=np.load(SRC/'dem8.npy').astype(float);h=np.maximum(h,-60);meet(h);gr=Ground(h)
 c=WORK/'load.pkl'
 if not c.exists():pickle.dump(load(),open(c,'wb'))
 roads,rail,walks=pickle.load(open(c,'rb'));say(len(roads),'road pieces',len(rail),'rail pieces')
 # ---- only what lies past the line, in the pages of the original map
 P=set(pages());inner=county().buffer(-1);sh.prepare(inner)
 mids=np.array([sh.get_coordinates(sh.LineString(r[2]).interpolate(.5,normalized=True))[0] for r in roads])
 lines=np.array([sh.LineString(r[2]) for r in roads]);inside=sh.contains(inner,lines);area=sh.union_all([sh.box(u*1024,v*1024,u*1024+1024,v*1024+1024) for u,v in P]).buffer(60);sh.prepare(area)
 keep=~inside&sh.intersects(area,lines)
 # The finished city already draws these: its own streets, its highways and the far ends of its bridges
 N=unpack(root/'map/network.bin')['street'];have=[sh.LineString(r[-1]) for r in N if len(r[-1])>1]
 span=[];fixed=[]
 for k,rows in list(unpack(root/'map/outer.bin')['way'].items())+[(k,t['way']) for n in json.load(open(root/'map/transit/index.json')) for k,t in unpack(root/f'map/transit/{n}.bin').items()]:
  for s in rows:
   a,b=s[0],s[1];span.append(sh.LineString([(a[0],a[2]),(b[0],b[2])]));fixed+=[a,b]
 for n in json.load(open(root/'map/transit/index.json')):
  for t in unpack(root/f'map/transit/{n}.bin').values():have+=[sh.LineString([(s[0][0],s[0][2]),(s[1][0],s[1][2])]) for s in t['main'] if math.hypot(s[0][0]-s[1][0],s[0][2]-s[1][2])>.05]
 tree=sh.STRtree(have+span);rows=[];dropped=0;joints=0;ends=cKDTree(np.array([(p[0],p[2]) for p in fixed]))
 edge=county().boundary.buffer(420);sh.prepare(edge)
 for k in np.nonzero(keep)[0]:
  r=roads[k]
  if edge.intersects(lines[k]):
   # Cut away what the city has: test every 4 m
   L=lines[k].length;n=max(1,math.ceil(L/4));q=np.array([sh.get_coordinates(lines[k].interpolate((i+.5)/n,normalized=True))[0] for i in range(n)])
   near=tree.query(sh.points(q),predicate='dwithin',distance=8.);got=np.zeros(n,bool);got[np.unique(near[0])]=1
   # only where it runs along the city's line, not where it merely crosses one
   run=got.copy()
   for i in np.nonzero(got)[0]:
    a=i
    while a>0 and got[a-1]:a-=1
    b=i
    while b<n-1 and got[b+1]:b+=1
    if (b-a+1)*L/n<20 and (b-a+1)<n:run[i]=0
   got=run|sh.contains_xy(inner,q[:,0],q[:,1])
   if got.all():dropped+=1;continue
   if got.any():
    i=0
    while i<n:
     if got[i]:i+=1;continue
     j=i
     while j<n and not got[j]:j+=1
     g=sh.get_coordinates(sh.ops.substring(lines[k],i/n,j/n,normalized=True)).copy()
     # Move the cut end onto the city's own line, easing back over 40 m
     for end,cut in((0,i>0),(-1,j<n)):
      if not cut or len(g)<2:continue
      p=sh.Point(g[end]);m=tree.nearest(p);t=(have+span)[m];o=np.array(sh.get_coordinates(t.interpolate(t.project(p)))[0])-g[end]
      if np.hypot(*o)>12:continue
      g=sh.get_coordinates(sh.segmentize(sh.LineString(g),8)).copy();s=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))];s=s if end==0 else s[-1]-s;f=np.clip(1-s/40,0,1);g+=o*(f*f*(3-2*f))[:,None];joints+=1
     g=np.round(g,2)
     if len(g)>1 and sh.LineString(g).length>1:rows.append(r[:2]+[g]+r[3:7]+[tuple(g[0]),tuple(g[-1])])
     i=j
    continue
  rows.append(r)
 say(len(rows),'kept,',dropped,'already in the city,',joints,'ends joined to it')
 # ---- graph with a node every 8 m, so slopes can start and stop anywhere
 for r in rows:r[2]=np.round(r[2],2)
 bridge=[k for k,r in enumerate(rows) if r[3]];touch=defaultdict(list)
 for k,r in enumerate(rows):touch[r[7]].append(k);touch[r[8]].append(k)
 say(len(bridge),'bridge pieces')
 # heights at bridge nodes: free where only bridges meet, else the ground just before the abutment
 num={};
 for k in bridge:
  for n in rows[k][7:9]:num.setdefault(n,len(num))
 fix={};citytree=ends
 for n,i in num.items():
  best=None
  if not any(not rows[k][3] for k in touch[n]) and len(touch[n])>1:continue
  best=float(gr([n])[0])
  for k in touch[n]:
   if rows[k][3]:continue
   g=rows[k][2];g=g if tuple(g[0])==n else g[::-1];l=sh.LineString(g);q=sh.get_coordinates(sh.line_interpolate_point(l,np.arange(0,min(32,l.length),4)));best=max(best,float((gr(q)-np.arange(len(q))*4*.02).max()))
  d,j=citytree.query(n)
  if d<9:best=fixed[j][1]
  fix[i]=best
 K=list(num);free=[i for i in range(len(K)) if i not in fix];pos={i:q for q,i in enumerate(free)}
 L=[sh.LineString(rows[k][2]).length for k in bridge]
 def solve():
  import scipy.sparse as sp,scipy.sparse.linalg as sl
  if not free:return [fix[i] for i in range(len(K))]
  A=sp.lil_matrix((len(free),len(free)));b=np.zeros(len(free))
  for q in range(len(free)):A[q,q]=1e-9
  for k,l in zip(bridge,L):
   u,v=num[rows[k][7]],num[rows[k][8]];w=1/max(l,.5)
   for x,y in((u,v),(v,u)):
    if x in pos:
     A[pos[x],pos[x]]+=w
     if y in pos:A[pos[x],pos[y]]-=w
     else:b[pos[x]]+=w*fix[y]
  s=sl.spsolve(A.tocsr(),b);return [fix[i] if i in fix else float(s[pos[i]]) for i in range(len(K))]
 # what passes under or over each deck
 G=np.array([sh.LineString(r[2]) for r in rows]);T=sh.STRtree(G);RT=sh.STRtree([g for g,*_ in rail]);need=[]
 for k in bridge:
  mine={rows[k][7],rows[k][8]}
  for o in T.query(G[k],predicate='intersects'):
   if o==k or mine&{rows[o][7],rows[o][8]}:continue
   x=G[k].intersection(G[o]);x=sh.get_coordinates(x)
   if len(x):need.append((k,G[k].project(sh.Point(x[0])),o,x[0],5.4))
  for o in RT.query(G[k],predicate='intersects'):
   if rail[o][2] or rail[o][1]:continue
   x=sh.get_coordinates(G[k].intersection(rail[o][0]))
   if len(x):need.append((k,G[k].project(sh.Point(x[0])),None,x[0],7.2))
 say(len(need),'crossings under decks');bi={k:n for n,k in enumerate(bridge)};lift=0
 for turn in range(6):
  y=solve();low=0;up=defaultdict(float)
  level=lambda k,s:(lambda a,b,l:a+(b-a)*min(1,s/max(l,.1)))(y[num[rows[k][7]]],y[num[rows[k][8]]],L[bi[k]])
  for k,s,o,x,c in need:
   top=level(k,s)
   if o is not None and o in bi:
    under=level(o,G[o].project(sh.Point(x)))
    if under>top or under==top and o>k:continue
   else:under=float(gr([x])[0])
   gap=c-(top-under)
   if gap>.05:
    low+=1;l=max(L[bi[k]],.1)
    for n,f in((rows[k][7],1-s/l),(rows[k][8],s/l)):up[num[n]]=max(up[num[n]],gap)
  if not low:break
  lift=low
  # raise the anchors nearest to a low deck
  todo=dict(up);seen=set()
  while todo:
   i,g=todo.popitem()
   if (i,round(g,2)) in seen:continue
   seen.add((i,round(g,2)))
   if i in fix:up[i]=max(up[i],g);continue
   for k in touch[K[i]]:
    for n in rows[k][7:9]:
     j=num.get(n)
     if j is not None and j!=i and up.get(j,0)<g*.8 and len(seen)<20000:up[j]=max(up[j],g*.8);todo[j]=g*.8
  for i,g in up.items():
   if i in fix and citytree.query(K[i])[0]>9:fix[i]+=min(g,6)*1.02
  say('turn',turn,low,'decks too low')
 y=solve()
 # ---- roads climb to raised abutments, along every branch
 H={};heap=[(-y[i],K[i]) for i in fix if y[i]>float(gr([K[i]])[0])+.1];done={}
 plain=defaultdict(list)
 for k,r in enumerate(rows):
  if not r[3] and not r[4]:plain[r[7]].append((k,1));plain[r[8]].append((k,-1))
 heapq.heapify(heap);part=defaultdict(list)                       # road piece -> [(from, height, toward)]
 while heap:
  v,n=heapq.heappop(heap);v=-v
  if done.get(n,-1e9)>=v:continue
  done[n]=v
  for k,way in plain[n]:
   g=G[k];l=g.length;part[k].append((0 if way>0 else l,v));m=rows[k][8] if way>0 else rows[k][7];w=v-SLOPE*l
   if w>float(gr([m])[0])+.1 and w>done.get(m,-1e9):heapq.heappush(heap,(-w,m))
 fills=[];cutout={}
 for k,src in part.items():
  g=G[k];l=g.length;n=max(1,math.ceil(l/8));s=np.linspace(0,l,n+1);q=np.round(sh.get_coordinates(sh.line_interpolate_point(g,s)),2);q[0]=rows[k][2][0];q[-1]=rows[k][2][-1];base=gr(q)
  top=np.max([v-SLOPE*np.abs(s-a) for a,v in src],axis=0);e=[done.get(rows[k][7]),done.get(rows[k][8])]
  over=top>base+.1;keep_=np.zeros(n,bool)
  for i in range(n):keep_[i]=over[i] or over[i+1]
  if not keep_.any():continue
  yy=np.maximum(top,base+.02);i=0
  while i<n:
   if not keep_[i]:i+=1;continue
   j=i
   while j<n and keep_[j]:j+=1
   fills.append((k,np.column_stack([q[i:j+1],yy[i:j+1]]),s[i]));cutout.setdefault(k,[]).append((s[i],s[j]));i=j
 say(len(fills),'raised approaches, metres:',round(sum(np.hypot(*np.diff(f[1][:,:2],axis=0).T).sum() for f in fills)))
 decks=[]
 for k in bridge:
  l=L[bi[k]];n=max(1,math.ceil(l/8));s=np.linspace(0,l,n+1);g=rows[k][2]
  # keep corners of the source line
  c=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))];s=np.unique(np.round(np.r_[s,c],2));s=s[np.r_[True,np.diff(s)>1]];s=np.array([0,l]) if len(s)<3 else np.r_[s[:-1],l]
  q=np.round(sh.get_coordinates(sh.line_interpolate_point(G[k],s)),2);q[0]=g[0];q[-1]=g[-1];a,b=y[num[rows[k][7]]],y[num[rows[k][8]]];decks.append((k,np.column_stack([q,a+(b-a)*s/l]),0.))
 # ---- the ground gives way where a road runs under a bridge
 dug=0;RB=[(g,3.2 if c!='tram' else 2.5) for g,b,t,c in rail if b]+[(G[k],WIDE[2]/2) for k in bridge];BT=sh.STRtree([g for g,_ in RB])
 for k,r in enumerate(rows):
  if r[3] or r[4]:continue
  for o in BT.query(G[k],predicate='crosses'):
   x=sh.get_coordinates(G[k].intersection(RB[o][0]))
   if not len(x):continue
   s=G[k].project(sh.Point(x[0]));l=G[k].length;a,b=max(0,s-34),min(l,s+34)
   ss=np.arange(a,b+.1,4);q=sh.get_coordinates(sh.line_interpolate_point(G[k],ss));v=gr(q)
   if len(ss)<4:continue
   want=np.interp(ss,[a,b],[v[0],v[-1]])
   if (v-want).max()<.8:continue
   dug+=1;hw=(WIDE.get(CLASS.get(r[0],1),9))/2+3
   for p,wv in zip(q,want):
    i0,i1=int((p[0]-hw-X0)//STEP),int((p[0]+hw-X0)//STEP)+1;j0,j1=int((p[1]-hw-Z0)//STEP),int((p[1]+hw-Z0)//STEP)+1
    h[j0:j1+1,i0:i1+1]=np.minimum(h[j0:j1+1,i0:i1+1],wv)
 say(dug,'underpasses opened')
 np.save(WORK/'ground.npy',h.astype('f4'));pickle.dump(dict(rows=rows,decks=decks,fills=fills,cut=cutout,rail=rail,walks=walks),open(WORK/'net.pkl','wb'));say('done')
if __name__=='__main__':main()
