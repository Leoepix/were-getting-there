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
def grade(h,ways):
 """The city's own highways past the line lie on the land: bring the ground to them, easing out over 40 m."""
 I=county();sh.prepare(I);top={};gr=Ground(h)
 for a,b,w,*r in ways:
  if r[4]not in('road','fill'):continue
  d=(a[1]+b[1])/2-float(gr([(a[0]+b[0])/2,(a[2]+b[2])/2])[0])
  if d>2.5 or r[4]=='fill' and d>.5:continue
  R=40+w/2;x0,x1=int((min(a[0],b[0])-R-X0)//STEP)+1,int((max(a[0],b[0])+R-X0)//STEP);z0,z1=int((min(a[2],b[2])-R-Z0)//STEP)+1,int((max(a[2],b[2])+R-Z0)//STEP)
  e=b[0]-a[0],b[2]-a[2];l=e[0]**2+e[1]**2 or 1
  for q in range(z0,z1+1):
   for p in range(x0,x1+1):
    x,z=p*STEP+X0,q*STEP+Z0;t=max(0,min(1,((x-a[0])*e[0]+(z-a[2])*e[1])/l));m=max(0,math.hypot(a[0]+t*e[0]-x,a[2]+t*e[1]-z)-w/2-6)
    if m<31:top[q,p]=min(top.get((q,p),(99,0)),(m,a[1]+(b[1]-a[1])*t-.06))      # under two roads, the lower wins
 n=0
 for (q,p),(m,y) in top.items():
  if I.contains(sh.Point(p*STEP+X0,q*STEP+Z0)):continue
  f=1-m/31;f=f*f*(3-2*f);h[q,p]+=(y-h[q,p])*f;n+=1
 say('ground set to',len(ways),'pieces of the city highways past the line,',n,'points')
def main():
 h=np.load(SRC/'dem8.npy').astype(float);h=np.maximum(h,-60);meet(h);outer=unpack(root/'map/outer.bin')['way'];grade(h,[s for t in outer.values() for s in t]);gr=Ground(h)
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
  for t in unpack(root/f'map/transit/{n}.bin').values():have+=[sh.LineString([(s[0][0],s[0][2]),(s[1][0],s[1][2])]) for s in t.get('main',[]) if math.hypot(s[0][0]-s[1][0],s[0][2]-s[1][2])>.05]
 # how high the city's raised ends stand
 word=lambda n:next((w for w in (n or '').upper().replace('.','').split() if w not in('N','S','E','W','NORTH','SOUTH','EAST','WEST','OLD','THE','SAINT','ST') and len(w)>2),'')
 every=have+span;streets=sum(len(r[-1])>1 for r in N);called=[word(r[1]) for r in N if len(r[-1])>1];called+=['']*(len(every)-len(called))
 def beside(q,u,name):
  """Has the city this road already: a line within 8 m, or one of the same name or a highway 16 m to the side, running the same way?"""
  w=word(name)
  for m in tree.query(sh.Point(q),predicate='dwithin',distance=16):
   t=every[m];d=t.distance(sh.Point(q))
   if d>=(8 if m<streets else 4) and not(w and called[m]==w):continue
   c=t.project(sh.Point(q));a,b=sh.get_coordinates(sh.line_interpolate_point(t,[max(0,c-2),min(t.length,c+2)]));v=b-a
   if abs(v@u)>.8*np.hypot(*v)*np.hypot(*u):return True
  return False
 def heading(q,u,one,far=12):
  """The city's nearest line that runs the same way, so a carriageway never joins its opposite."""
  best=None
  for m in tree.query(sh.Point(q),predicate='dwithin',distance=far):
   t=every[m];c=t.project(sh.Point(q));a,b=sh.get_coordinates(sh.line_interpolate_point(t,[max(0,c-2),min(t.length,c+2)]));k=((b-a)@u)/((np.hypot(*(b-a))*np.hypot(*u)) or 1);k=k if one and m>=streets else abs(k)
   if k>.6:best=min(best or (99,0),(t.distance(sh.Point(q)),m))
  return best and best[1]
 tree=sh.STRtree(every);rows=[];dropped=0;joints=0;ends=cKDTree(np.array([(p[0],p[2]) for p in fixed]))
 edge=sh.union_all([county().boundary.buffer(420),sh.union_all([sh.LineString([(s[0][0],s[0][2]),(s[1][0],s[1][2])]).buffer(60,quad_segs=2) for t in outer.values() for s in t])]);sh.prepare(edge)
 for k in np.nonzero(keep)[0]:
  r=roads[k]
  if edge.intersects(lines[k]):
   # Cut away what the city has: test every 4 m
   L=lines[k].length;n=max(1,math.ceil(L/4));q=np.array([sh.get_coordinates(lines[k].interpolate((i+.5)/n,normalized=True))[0] for i in range(n)])
   dirs=np.gradient(q,axis=0) if n>1 else np.array([sh.get_coordinates(lines[k])[-1]-sh.get_coordinates(lines[k])[0]]);got=np.array([beside(a,b,r[1]) for a,b in zip(q,dirs)])
   far=np.array([tree.query_nearest(sh.Point(p),return_distance=True)[1][0]>25 for p in q])
   got=got|(sh.contains_xy(inner,q[:,0],q[:,1])&~far)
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
      p=sh.Point(g[end]);m=heading(g[end],(g[1]-g[0]) if end==0 else (g[-1]-g[-2]),r[5]);t=every[m] if m is not None else sh.LineString([(1e9,0),(1e9,9)]);o=np.array(sh.get_coordinates(t.interpolate(t.project(p)))[0])-g[end]
      if np.hypot(*o)>12:continue
      g=sh.get_coordinates(sh.segmentize(sh.LineString(g),8)).copy();s=np.r_[0,np.cumsum(np.hypot(*np.diff(g,axis=0).T))];s=s if end==0 else s[-1]-s;f=np.clip(1-s/40,0,1);g+=o*(f*f*(3-2*f))[:,None];joints+=1
     g=np.round(g,2)
     # a scrap between two stretches the city draws
     if i>0 and j<n and sh.LineString(g).length<30:i=j;continue
     if len(g)>1 and sh.LineString(g).length>1:rows.append(r[:2]+[g]+r[3:7]+[tuple(g[0]),tuple(g[-1])])
     i=j
    continue
  rows.append(r)
 # a street cut off short of the city's reaches it
 key=lambda p:tuple(np.round(p,1));deg=defaultdict(int);old=defaultdict(int);tied=0
 for r in rows:
  for e in(0,-1):deg[key(r[2][e])]+=1
 for r in roads:
  for e in(0,-1):old[key(r[2][e])]+=1
 loose=[(tuple(r[2][e]),r[1],id(r)) for r in rows for e in(0,-1) if deg[key(r[2][e])]==1 and old[key(r[2][e])]!=1 or deg[key(r[2][e])]==1 and edge.contains(sh.Point(r[2][e]))];LT=cKDTree([a for a,*_ in loose])
 for r in rows:
  for e in(0,-1):
   p=r[2][e]
   if r[3] or deg[key(p)]>1 or old[key(p)]==1 or not edge.contains(sh.Point(p)):continue
   if r[0] in('motorway','trunk') and r[5]:
    m=heading(p,(r[2][1]-r[2][0]) if e==0 else (r[2][-1]-r[2][-2]),1,42);m=[m];d=[every[m[0]].distance(sh.Point(p)) if m[0] is not None else 99]
   else:m,d=tree.query_nearest(sh.Point(p),return_distance=True)
   # the next piece of the same road, if its end is nearer
   on=min(((math.dist(loose[i][0],p),loose[i][0]) for i in LT.query_ball_point(p,min(24,d[0]+4)) if loose[i][1]==r[1] and loose[i][2]!=id(r)),default=None)
   if on and on[0]>.05:o=np.array([on[1]])
   elif not .5<d[0]<42:continue
   else:t=every[m[0]];o=np.round(sh.get_coordinates(t.interpolate(t.project(sh.Point(p)))),2);r[2]=np.vstack([o,r[2]] if e==0 else [r[2],o]);r[7 if e==0 else 8]=tuple(o[0]);tied+=1
 say(tied,'cut ends carried on to the city street')
 # and one that stops a step away from the end of a city deck meets it exactly
 snap={};
 for r in rows:
  for n in(r[7],r[8]):
   if n not in snap and edge.contains(sh.Point(n)):
    d,j=ends.query(n)
    if .02<d<2.6:snap[n]=(fixed[j][0],fixed[j][2])
 for r in rows:
  for e,s in((0,7),(-1,8)):
   if r[s] in snap:r[2]=r[2].copy();r[2][e]=snap[r[s]];r[s]=tuple(np.round(snap[r[s]],2))
 say(len(snap),'ends set on the end of a city deck')
 meets=[]
 for r in rows:
  for e in(0,-1):
   p=r[2][e]
   if not edge.contains(sh.Point(p)):continue
   m,dd=tree.query_nearest(sh.Point(p),return_distance=True)
   if dd[0]>15:continue
   o=sh.get_coordinates(sh.line_interpolate_point(sh.LineString(r[2] if e==0 else r[2][::-1]),min(12,sh.LineString(r[2]).length)))[0];l=math.dist(o,p)
   if l<2:continue
   t=(have+span)[m[0]];pp=sh.get_coordinates(t);u=(o-p)/l;ang=max(abs(float(np.dot((b-a)/math.dist(a,b),u))) for a,b in zip(pp,pp[1:]) if math.dist(a,b)>.05) if len(pp)>1 else 0
   meets.append([round(float(p[0]),2),round(float(p[1]),2),round(float(u[0]),3),round(float(u[1]),3),r[1],r[0],round(float(dd[0]),2),bool(r[3]),round(ang,2)])
 json.dump(meets,open(root/'raw/rig/crossings.json','w'),separators=(',',':'));say(len(meets),'places where a road meets the city')
 say(len(rows),'kept,',dropped,'already in the city,',joints,'ends joined to it')
 # ---- short tunnels are roads under a railway or another road: open them, and carry what is above
 pipes=[r for r in rows if r[4] and r[0]!='service' and sh.LineString(r[2]).length<200];beneath=[];opened_=set();T0=sh.STRtree([sh.LineString(r[2]) for r in rows]);R0=sh.STRtree([g for g,*_ in rail]);split=defaultdict(list)
 for r in pipes:
  g=sh.LineString(r[2]);hw=WIDE.get(CLASS.get(r[0],1),9)/2
  over=[k for k in T0.query(g,predicate='crosses') if not rows[k][4] and not rows[k][3] and not {rows[k][7],rows[k][8]}&{r[7],r[8]}]
  rr=[k for k in R0.query(g,predicate='crosses') if not rail[k][1] and not rail[k][2]]
  for k in over:split[k].append((sh.LineString(rows[k][2]).project(g.intersection(sh.LineString(rows[k][2])).centroid),hw))
  if rr:
   x=np.mean([sh.get_coordinates(g.intersection(rail[k][0]))[0] for k in rr],axis=0);top=max(float(gr([sh.get_coordinates(g.intersection(rail[k][0]))[0]])[0]) for k in rr);beneath.append((r[1],r[0],tuple(x),top-5.9))
  r[4]=False;opened_.add(id(r))
 for k,at in split.items():
  r=rows[k];g=sh.LineString(r[2]);l=g.length;cuts=[]
  for s,hw in sorted(at):
   a,b=max(0,s-hw-7),min(l,s+hw+7)
   if cuts and a<cuts[-1][1]+6:cuts[-1][1]=b
   else:cuts.append([a,b])
  t=0;n0=r[7];parts=[]
  for a,b in cuts+[[l,l]]:
   if a-t>1:parts.append((t,a,False))
   elif parts and a<l:a=t
   if b-a>1:parts.append((a if a-t>1 else t,b,True))
   t=b
  new=[]
  for i,(a,b,br) in enumerate(parts):
   q=np.round(sh.get_coordinates(sh.ops.substring(g,a,b)),2)
   if i==0:q[0]=r[2][0]
   if i==len(parts)-1:q[-1]=r[2][-1]
   new.append(r[:2]+[q,br,False]+r[5:7]+[r[7] if i==0 else new[-1][8],r[8] if i==len(parts)-1 else tuple(q[-1])])
  if new:rows[k]=new[0];rows.extend(new[1:])
 say(len(pipes),'short tunnels opened,',len(split),'roads carried over them,',len(beneath),'under a railway')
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
 G=np.array([sh.LineString(r[2]) for r in rows]);T=sh.STRtree(G);RT=sh.STRtree([g for g,*_ in rail]);need=[];pit=[]
 for k in bridge:
  mine={rows[k][7],rows[k][8]}
  for o in T.query(G[k],predicate='intersects'):
   if o==k or mine&{rows[o][7],rows[o][8]}:continue
   x=G[k].intersection(G[o]);x=sh.get_coordinates(x)
   if len(x) and (rows[k][1]!=rows[o][1] or not rows[k][1]):(pit if id(rows[o]) in opened_ else need).append((k,G[k].project(sh.Point(x[0])),o,x[0],5.4))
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
   if i in fix and citytree.query(K[i])[0]>9:fix[i]=min(fix[i]+min(g,6)*1.02,max(fix[i],float(gr([K[i]])[0])+16))
  # a deck that starts from a city bridge can only climb so far on its own length
  for k,l in zip(bridge,L):
   u,v=num[rows[k][7]],num[rows[k][8]]
   for p,q in((u,v),(v,u)):
    if p in fix and q in fix and citytree.query(K[p])[0]<9 and fix[q]>fix[p]+.05*l:fix[q]=max(float(gr([K[q]])[0]),fix[p]+.05*l)
  say('turn',turn,low,'decks too low')
 y=solve();sunk=set()
 for k,s,o,x,c in pit:
  if o not in bi:sunk.add((rows[o][1],rows[o][0],tuple(x),level(k,s)-5.5))
 for k,s,o,x,c in need:
  top=level(k,s);under=level(o,G[o].project(sh.Point(x))) if o is not None and o in bi else float(gr([x])[0])
  if o in bi and under>top:continue
  if top-under<c-.3 and o is not None and o not in bi:sunk.add((rows[o][1],rows[o][0],tuple(x),top-5.5))
  if top-under<c-.3:say('low deck',rows[k][0],rows[k][1],'over',(rows[o][0],rows[o][1]) if o is not None else 'rail',x.round(),'clear',round(top-under,1))
 # ---- roads climb to raised abutments, along every branch
 H={};heap=[(-y[i],K[i]) for i in fix if y[i]>float(gr([K[i]])[0])+.1];done={}
 plain=defaultdict(list)
 for k,r in enumerate(rows):
  if not r[3] and not r[4]:plain[r[7]].append((k,1));plain[r[8]].append((k,-1))
 ups=0
 for n in plain:
  d,j=citytree.query(n)
  if d<9 and n not in num and .3<fixed[j][1]-float(gr([n])[0])<4.5:heap.append((-fixed[j][1],n));ups+=1
 say(ups,'roads climb to a raised end of the city')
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
 # and where one runs under a city highway past the line: room below it, or the bank becomes a bridge
 opened={};low=sunk
 for key_,rr in outer.items():
  for n,s_ in enumerate(rr):
   if s_[7] not in('road','fill'):continue
   l=sh.LineString([(s_[0][0],s_[0][2]),(s_[1][0],s_[1][2])])
   for k in T.query(l.buffer(9),predicate='intersects'):
    r=rows[k]
    if r[3] or r[4]:continue
    g=G[k];x=g.interpolate(g.project(l.centroid));d=l.centroid.distance(x);p=sh.get_coordinates(x)[0];y_=(s_[0][1]+s_[1][1])/2;gap=y_-float(gr([p])[0])
    if gap<1.2 or d>9:continue
    a,b=sh.get_coordinates(sh.line_interpolate_point(g,[max(0,g.project(x)-3),g.project(x)+3]));u=b-a;v=np.array([s_[1][0]-s_[0][0],s_[1][2]-s_[0][2]])
    if abs(u@v)>.85*np.hypot(*u)*np.hypot(*v):continue
    opened.setdefault(str(key_),set()).add(n)
    if gap<5.4 and l.distance(g)<.01:low.add((r[1],r[0],tuple(p),y_-5.5))
 def dig(low,out):
  for name,c,p,want in low:
   for k in T.query(sh.Point(p).buffer(130)):
    r=rows[k]
    if r[3] or r[4] or r[1]!=name or r[0]!=c:continue
    hw=WIDE.get(CLASS.get(r[0],1),9)/2+4
    for q in sh.get_coordinates(sh.segmentize(G[k],4)):
     w=want+.07*max(0,math.dist(q,p)-14);i0,i1=int((q[0]-hw-X0)//STEP),int((q[0]+hw-X0)//STEP)+1;j0,j1=int((q[1]-hw-Z0)//STEP),int((q[1]+hw-Z0)//STEP)+1
     out(j0,j1+1,i0,i1+1,w)
 def cutdown(a,b,c,d,w):h[a:b,c:d]=np.minimum(h[a:b,c:d],w)
 dig(low,cutdown)
 # The railway above still wants the bank at its old height, so pack.py makes these cuts
 pits=[];dig(beneath,lambda *a:pits.append(a))
 say('city highway pieces past the line opened over a road:',sum(map(len,opened.values())),'| dug below:',len({n for n,*_ in low}))
 json.dump({k:sorted(v) for k,v in opened.items()},open(WORK/'open.json','w'))
 say(dug,'underpasses opened')
 # no ground through a ribbon: on a side slope it is cut back to the road's edge
 I=county();cut=0
 for src in(fills,decks):
  for k,p,_ in src:
   hw=WIDE.get(CLASS.get(rows[k][0],1),9)/2+6
   for a,b in zip(p,p[1:]):
    e=b[:2]-a[:2];l=e@e or 1;x0,x1=int((min(a[0],b[0])-hw-X0)//STEP)+1,int((max(a[0],b[0])+hw-X0)//STEP);z0,z1=int((min(a[1],b[1])-hw-Z0)//STEP)+1,int((max(a[1],b[1])+hw-Z0)//STEP)
    for q in range(z0,z1+1):
     for i in range(x0,x1+1):
      c=np.array([i*STEP+X0,q*STEP+Z0]);t=min(1,max(0,((c-a[:2])@e)/l));y_=a[2]+(b[2]-a[2])*t-.08
      if 0<h[q,i]-y_<4 and math.dist(c,a[:2]+t*e)<hw and not I.contains(sh.Point(c)):h[q,i]=y_;cut+=1
 say(cut,'ground points cut back beside raised roads')
 np.save(WORK/'ground.npy',h.astype('f4'));pickle.dump(dict(rows=rows,decks=decks,fills=fills,cut=cutout,rail=rail,walks=walks,pits=pits,under=beneath),open(WORK/'net.pkl','wb'));say('done')
if __name__=='__main__':main()
