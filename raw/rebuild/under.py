"""Open the ground under every elevated road.   python3 under.py [SCRATCH]

The 4 m terrain grid was made from the air, so under a bridge or a viaduct it
often keeps the bank it saw on both sides, and streets ran into a wall there.
Three passes, all of them only ever lower the ground:
 1. Under a deck the ground carries on from the open land beside it, and from
    the ground returns the survey has below the deck.
 2. A street that passes below a highway gets a gentle grade through, with
    room for a truck. A highway drawn as an embankment there becomes a bridge.
 3. So does a ramp or road that runs below another road.
Writes map/under/, read by js/geography.js. Nothing else in map/ is changed.
Run it after grade.py. SCRATCH holds survey.npz (survey.py)."""
import json,math,sys,zlib
from pathlib import Path
from collections import defaultdict
import numpy as np,shapely as sh
from scipy.sparse import coo_matrix
from scipy.sparse.linalg import splu
from graph import root,unpack,tunnels
from grade import vine
ROOM=4.75;SLOPE=.06
# Reported stretches that stand on columns, whatever the map tags say: I-95 by
# the Franklin Bridge, parking underneath (report 23). [x0, z0, x1, z1]
VIADUCTS=[(1860,-335,1985,95)]
# N 5th Street at the Franklin Bridge plaza: PATCO's roof lies just below the
# old ground, so the street stays on top there and crosses the ramps level.
# Girard at Belmont is a level crossing of streets on a deck over the railway.
CLOSED=[(1300,-412,1444,-252),(-4205,-2350,-4090,-2262)]
inbox=lambda B,x,z:any(a<=x<=c and b<=z<=d for a,b,c,d in B)
def ballast():
 """Grid points that carry a railway on the ground beside such a viaduct."""
 out=set()
 for t in unpack(root/'map/rails.bin')['tracks']:
  if t[1] not in(0,3,4):continue
  r=7 if t[1]==3 else 4.5
  p=np.cumsum(np.array(t[2]).reshape(-1,3),axis=0)/100
  if not any(inbox(VIADUCTS,x,z) for x,_,z in p):continue
  for x,z in sh.get_coordinates(sh.LineString(p[:,[0,2]]).segmentize(3)):
   if inbox(VIADUCTS,x,z):out|={(a,b) for a in range(math.ceil((x-r)/4),math.floor((x+r)/4)+1) for b in range(math.ceil((z-r)/4),math.floor((z+r)/4)+1)}
 return out
def keep():
 """Ground that stays as it is: around station stairs, which are built to
 meet it, and the parking deck by 30th Street, which is the terrain."""
 out={(a,b) for a in range(-393,-368) for b in range(-152,-126)}
 out|={(a,b) for x,z,X,Z in CLOSED for a in range(math.ceil(x/4),X//4+1) for b in range(math.ceil(z/4),Z//4+1)}
 for st in unpack(root/'map/rails.bin')['stations']:
  for k,x,y,z,X,Y,Z,w in st['S']:
   if k!='s':continue
   n=max(1,math.ceil(math.hypot(X-x,Z-z)/3))
   for i in range(n+1):
    u,v=x+(X-x)*i/n,z+(Z-z)*i/n;r=w+6
    out|={(a,b) for a in range(math.ceil((u-r)/4),math.floor((u+r)/4)+1) for b in range(math.ceil((v-r)/4),math.floor((v+r)/4)+1)}
 return out
class Land:
 """The terrain grid by global index, with what this pass lowers."""
 def __init__(s):s.t={};s.new={};s.pages={};s.water={};s.keep=keep()
 def tile(s,i,j):
  if (i,j) not in s.t:
   p=(i//8,j//8)
   if p not in s.pages:
    f=root/f'map/{p[0]}_{p[1]}.bin';s.pages[p]=unpack(f) if f.exists() else {}
   v=s.pages[p].get(str(i*4096+j));s.t[i,j]=v['h'] if v and str(i*4096+j) not in VINE else None
  return s.t[i,j]
 def at(s,a,b):
  if (a,b) in s.new:return s.new[a,b]
  h=s.tile(a//32,b//32);return None if h is None else h[a%32+33*(b%32)]/100
 def wet(s,a,b):
  """Is this grid point in open water? The grid under a bridge does not say."""
  i,j=a//32,b//32
  if s.at(a,b) is None:return False
  k=i,j
  if k not in s.water:
   v=s.pages[i//8,j//8].get(str(i*4096+j));P=[sh.make_valid(sh.Polygon(q[0],q[1:])) for q in(v.get('water') or []) if q and len(q[0])>2];s.water[k]=sh.buffer(sh.union_all(P),.6) if P else None
  return s.water[k] is not None and bool(sh.contains_xy(s.water[k],a*4,b*4))
 def y(s,x,z):
  u,v=x/4,z/4;a,b=math.floor(u),math.floor(v);u-=a;v-=b
  q=[s.at(a,b),s.at(a+1,b),s.at(a,b+1),s.at(a+1,b+1)]
  if None in q:return None
  return q[0]*(1-u-v)+q[1]*u+q[2]*v if u+v<=1 else q[3]*(u+v-1)+q[1]*(1-v)+q[2]*(1-u)
 def was(s,x,z):
  """The height before any of this."""
  new,s.new=s.new,{};y=s.y(x,z);s.new=new;return y
 def lower(s,a,b,y):
  h=s.at(a,b)
  if (a,b) in s.keep:return
  if h is not None and y<h-.02:s.new[a,b]=y;return True
VINE=vine()
hand=lambda x,z:-1790<x<-1000 and -1240<z<200
# Ramps that only the City's centerlines have: feature, and the stretches along
# it (z from, z to) that run under the park covers beside I-95.
RAMPS=[(14548,1011,791),(14548,590,470)]
def ramp_tunnels(L):
 net={r[0]:r[6] for r in unpack(root/'map/network.bin')['street']};out=[];mouths=[];under=[]
 for f,z0,z1 in RAMPS:
  l=sh.LineString(net[f]);q=sh.get_coordinates(l.segmentize(2));q=q[(q[:,1]<=z0)&(q[:,1]>=z1)];q=q[np.argsort(-q[:,1])];n=len(q)
  y=[L.y(*(q[0]+(q[0]-q[2])*3)),L.y(*(q[-1]+(q[-1]-q[-3])*3))];s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];h=y[0]+(y[1]-y[0])*s/s[-1]
  t=np.gradient(q,axis=0);t/=np.hypot(*t.T)[:,None];w=5.
  for k,sg in((0,1),(-1,-1)):
   top=np.median([L.y(*(q[k]+t[k]*sg*d)) for d in(9,12,16)])
   c=(math.floor(q[k][0]/128),math.floor(q[k][1]/128));mouths.append((c,[round(float(v),2) for v in(q[k][0],h[k],q[k][1],*(t[k]*sg),w,top-h[k])]))
  for i in range(n-1):
   m=(q[i]+q[i+1])/2;c=(math.floor(m[0]/128),math.floor(m[1]/128))
   out.append((c,[*[[round(float(v),3) for v in(q[k][0],h[k],q[k][1],-t[k][1],t[k][0])] for k in(i,i+1)],w,round(float(s[i]),2),'motorway_link']));under.append((c,[round(float(v),1) for v in(*q[i],*q[i+1])]))
 return out,mouths,under
def tunnel_pieces():
 """The inside of each covered stretch of highway, from mouth to mouth:
 [centre, height, unit normal to the right] at both ends of 4 m pieces."""
 M=[m for k in json.load(open(root/'map/transit/index.json')) for t in unpack(root/f'map/transit/{k}.bin').values() for m in t.get('mouth',[])];out=[]
 for l,w,mode in tunnels()[0]:
  e=[min(M,key=lambda m:math.dist((m[0],m[2]),p)) for p in(l[0],l[-1])]
  if any(math.dist((m[0],m[2]),p)>4.5 for m,p in zip(e,(l[0],l[-1]))):continue
  p=np.array(l);d=[np.array([m[0],m[2]])-q for m,q in zip(e,(p[0],p[-1]))];s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))];f=s/s[-1]
  p=p+d[0]*(1-f[:,None])+d[1]*f[:,None];y=e[0][1]+(e[1][1]-e[0][1])*f;t=np.gradient(p,axis=0)
  t[0]=e[0][3:5];t[-1]=[-v for v in e[1][3:5]];t/=np.hypot(*t.T)[:,None];w=max(e[0][5],e[1][5])
  for i in range(len(p)-1):
   a,b=[[*map(lambda v:round(float(v),3),(p[k][0],y[k],p[k][1],-t[k][1],t[k][0]))] for k in(i,i+1)];m=(p[i]+p[i+1])/2
   out.append(((math.floor(m[0]/128),math.floor(m[1]/128)),[a,b,w,round(float(s[i]),2),mode]))
 return out
def main(scratch):
 L=Land();R=[]
 for k in json.load(open(root/'map/transit/index.json')):
  for t in unpack(root/f'map/transit/{k}.bin').values():
   R+=[s if s[7]!='span' else s[:7]+['']+s[8:] for s in t['way'] if s[3] and len(s)>8]
 raised=set()
 for i,s in enumerate(R):
  if s[7] and s[5].startswith('motorway') and inbox(VIADUCTS,(s[0][0]+s[1][0])/2,(s[0][2]+s[1][2])/2):s[7]='';raised.add(i)
 n=len(R);E=np.array([[*s[8][0][:4],*s[8][1][:4]] for s in R]);ya=np.array([s[0][1] for s in R]);yb=np.array([s[1][1] for s in R])
 quad=sh.convex_hull(sh.multipoints(E.reshape(n,4,2)));A=np.array([[s[0][0],s[0][2]] for s in R]);B=np.array([[s[1][0],s[1][2]] for s in R])
 deck=np.array([not s[7] for s in R]);tree=sh.STRtree(quad)
 def level(i,p):
  d=B[i]-A[i];return ya[i]+(yb[i]-ya[i])*min(1,max(0,((p-A[i])@d)/((d@d) or 1)))
 own=np.array([hand(*p) or inbox(CLOSED,*p) for p in A])
 # ---- 1. under the decks
 net=unpack(root/'map/network.bin')['street'];busy=set()
 lines=[(r[0],np.array(r[6])) for r in net if r[5] not in('EXPY','RAMP') and len(r[6])>1]
 dt=sh.STRtree(quad[deck]);di=np.flatnonzero(deck)
 joint=defaultdict(list)
 for i in range(n):
  for e,p in((0,A[i]),(1,B[i])):joint[tuple(np.round(p,1))].append(i)
 far={k:0. for k,v in joint.items() if any(deck[i] for i in v) and (len(v)==1 or not all(deck[i] for i in v))};todo=list(far)
 while todo:
  nxt=[]
  for k in todo:
   for i in joint[k]:
    if not deck[i]:continue
    a,b=(tuple(np.round(p,1)) for p in(A[i],B[i]));o=b if a==k else a;d=far[k]+math.dist(A[i],B[i])
    if d<16 and d<far.get(o,1e9):far[o]=d;nxt.append(o)
  todo=nxt
 bank=np.array([deck[i] and min(far.get(tuple(np.round(p,1)),99) for p in(A[i],B[i]))<9 for i in range(n)])
 for _,p in lines:
  for m in sh.get_coordinates(sh.LineString(p).segmentize(3)):
   x,z=m
   # On its own bridge, or below another. Only the last metres lie on the bank.
   if any(not bank[di[k]] for k in dt.query(sh.Point(m),predicate='intersects') if R[di[k]][5] not in('motorway','motorway_link')):continue
   busy|={(math.floor(x/4)+u,math.floor(z/4)+v) for u in(0,1) for v in(0,1)}
 cover=defaultdict(lambda:1e9);solid=ballast()
 for i in range(n):
  # The last few metres of a bridge lie on its bank.
  if deck[i] and bank[i]:continue
  q=quad[i].buffer(10 if i in raised else 5.5 if deck[i] else 1);x,z,X,Z=q.bounds;pts=[(a,b) for a in range(math.ceil(x/4),math.floor(X/4)+1) for b in range(math.ceil(z/4),math.floor(Z/4)+1)]
  if not pts:continue
  P=np.array(pts)*4.;ok=sh.contains_xy(q,P[:,0],P[:,1])
  if deck[i]:
   # Beside a deck, not past its end, and never a street that lies there.
   d=(B[i]-A[i])/(math.dist(A[i],B[i]) or 1);f=(P-A[i])@d;ok&=(f>-.5)&(f<math.dist(A[i],B[i])+.5)
   inn=sh.contains_xy(quad[i],P[:,0],P[:,1]);ok&=inn|np.array([p not in busy for p in pts])
  for c,p in zip(np.array(pts)[ok],P[ok]):
   c=tuple(map(int,c))
   if deck[i]:cover[c]=min(cover[c],level(i,p))
   else:solid.add(c)
 grid=[c for c in cover if c not in solid and L.at(*c) is not None and not hand(c[0]*4,c[1]*4) and L.at(*c)>.4]
 idx={c:k for k,c in enumerate(grid)};pin={}
 rows=np.load(scratch/'survey.npz')['rows']
 for r in rows[(rows[:,3]>=4)&(rows[:,5]>=4)&(rows[:,2]-rows[:,4]>3.5)]:
  c=round(r[0]/4),round(r[1]/4)
  if c in idx:pin[c]=min(pin.get(c,1e9),r[4])
 I=[];J=[];V=[];rhs=np.zeros(len(grid));diag=np.full(len(grid),1e-6)
 for c,k in idx.items():
  rhs[k]+=1e-6*L.at(*c)
  if c in pin:diag[k]+=3;rhs[k]+=3*pin[c]
  for d in((1,0),(-1,0),(0,1),(0,-1)):
   e=c[0]+d[0],c[1]+d[1];h=L.at(*e)
   if h is None:continue
   diag[k]+=1
   if e in idx:I.append(k);J.append(idx[e]);V.append(-1)
   else:rhs[k]+=h
 m=len(grid);sol=splu((coo_matrix((V,(I,J)),shape=(m,m))+coo_matrix((diag,(range(m),range(m))),shape=(m,m))).tocsc()).solve(rhs)
 # Tidal water goes on below a bridge at the depth it has beside it.
 low=sum(bool(L.lower(*c,-1.3 if sol[k]<3 and L.wet(*c) else float(max(.3,sol[k])))) for c,k in idx.items())
 # Beside a long river bridge the air survey drew the deck itself as land.
 wide_=0
 for i in range(n):
  if not deck[i] or min(ya[i],yb[i])<20:continue
  # A tidal river, not a creek in its valley.
  c=(A[i]+B[i])/2;d=B[i]-A[i];d=np.array([-d[1],d[0]])/(np.hypot(*d) or 1)*60
  if not all((h:=L.y(*(c+d*s)))is None or h<0 for s in(1,-1)):continue
  x,z,X,Z=quad[i].buffer(26).bounds
  for a in range(math.ceil(x/4),math.floor(X/4)+1):
   for b in range(math.ceil(z/4),math.floor(Z/4)+1):
    h=L.tile(a//32,b//32)
    if h is not None and h[a%32+33*(b%32)]/100>min(ya[i],yb[i])-8 and L.wet(a,b):L.lower(a,b,-1.3);wide_+=1
 print('deck drawn as land over water:',wide_)
 print('under decks:',m,'points,',low,'lowered,',len(pin),'seen by the survey',flush=True)
 # ---- 2. streets
 cls={}
 for p in (root/'map').glob('*_*.bin'):
  for t in unpack(p).values():
   for s in t['s']:cls[s[2]]=s[0]
 WIDE=[14,14,12,9,6.8,4.5];wide=sh.STRtree(quad);openset=set(raised);count=0;shallow=[]
 def rides(P):
  """Where the street is on its own bridge: the land there is not its level."""
  on=np.zeros(len(P),bool);l=sh.LineString(P)
  for i in tree.query(l,predicate='intersects'):
   if not deck[i] or R[i][5] in('motorway','motorway_link'):continue
   k=np.flatnonzero(sh.contains_xy(sh.buffer(quad[i],1.5),P[:,0],P[:,1]))
   if not len(k):continue
   c=k[len(k)//2];v=P[min(len(P)-1,c+2)]-P[max(0,c-2)];e=B[i]-A[i]
   if abs(v@e)>.9*math.hypot(*v)*math.hypot(*e):on[k]=True
  return on
 def through(P,half,above,cap,on,margin=2.6):
  """P: points every metre [x,z]; above: mask under a road; cap: highest allowed."""
  y=np.array([v if (v:=L.y(*p)) is not None else np.nan for p in P])
  if np.isnan(y).all():return None
  y=np.where(np.isnan(y),np.nanmedian(y),y);s=np.arange(len(P));k=np.abs(s[:,None]-s[None])*SLOPE
  # Room below the deck, eased in at 6%. The land itself may be steeper.
  g=np.minimum((np.minimum(cap,1e6)[None]+k).min(1),(np.where(on,1e6,y)[None]+k*2.7).min(1))
  d=np.where(above[None],np.abs(s[:,None]-s[None]),1e9).min(1);w=np.clip((38-d)/22,0,1);w=w*w*(3-2*w)
  g=np.minimum(y-(y-g)*w,y);return y,g,w
 def carve(P,g,half,w,margin):
  T=np.gradient(P,axis=0);T/=np.maximum(1e-9,np.hypot(*T.T))[:,None];best={}
  r=half+margin+3.2;R2=r+12
  use=np.flatnonzero(w>0)
  if not len(use):return
  a0,b0=np.floor((P[use].min(0)-R2)/4).astype(int);a1,b1=np.ceil((P[use].max(0)+R2)/4).astype(int)
  for a in range(a0,a1+1):
   for b in range(b0,b1+1):
    dd=np.hypot(P[use,0]-a*4,P[use,1]-b*4);q=int(dd.argmin());d=dd[q]
    if d>R2 or hand(a*4,b*4):continue
    c=(a,b)
    if d>r and c not in cover and (c in solid or c in busy):continue
    L.lower(a,b,float(g[use[q]]-.02+max(0,d-r)*.75))
 ends=defaultdict(list)
 for q,(f,p) in enumerate(lines):
  for e in(0,-1):ends[tuple(np.round(p[e],1))].append((q,e))
 def reach(q,e,far):
  """Carry a street on into the next one, for its grade."""
  out=[];p=lines[q][1];seen={q}
  while far>0:
   k=tuple(np.round(p[e],1));u=p[e]-p[1 if e==0 else -2];u=u/np.hypot(*u);best=(.8,None)
   for q2,e2 in ends[k]:
    if q2 in seen:continue
    p2=lines[q2][1];v=p2[1]-p2[0] if e2==0 else p2[-2]-p2[-1];c=u@v/np.hypot(*v)
    if c>best[0]:best=(c,(q2,e2))
   if best[1] is None:break
   q2,e2=best[1];seen.add(q2);p2=lines[q2][1];t=p2[1:] if e2==0 else p2[-2::-1];out+=list(t);far-=np.hypot(*np.diff(p2,axis=0).T).sum();p=p2;e=-1 if e2==0 else 0
  return out
 jobs=[]
 hit=wide.query([sh.LineString(p) for _,p in lines],predicate='intersects');by=defaultdict(list)
 for q,i in zip(*hit):by[int(q)].append(int(i))
 # The City's own centrelines of an expressway or ramp, some filed under
 # CITY BOUNDARY, are the highway. Nothing passes below it along them.
 def itself(q,over):
  if name[lines[q][0]]=='CITY BOUNDARY':return True
  m=sh.get_coordinates(sh.LineString(lines[q][1]).segmentize(4));c=(m[1:]+m[:-1])/2;v=np.diff(m,axis=0);w=np.hypot(*v.T);on=np.zeros(len(c),bool)
  for i in over:
   if not R[i][5].startswith('motorway'):continue
   d=B[i]-A[i];on|=sh.contains_xy(quad[i],c[:,0],c[:,1])&(np.abs(v@d)>.94*w*math.hypot(*d))
  return w[on].sum()>.5*w.sum()
 name={r[0]:r[1] for r in net};own_lines=0
 for q,over in by.items():
  f,p=lines[q]
  if itself(q,over):own_lines+=1;continue
  before=reach(q,0,70)[::-1];after=reach(q,-1,70)
  full=sh.LineString([*map(tuple,before),*map(tuple,p),*map(tuple,after)]);P=sh.get_coordinates(sh.line_interpolate_point(full,np.arange(0,full.length,1.)))
  if len(P)<4:continue
  half=WIDE[min(5,cls.get(f,5))]/2;cand=set(map(int,wide.query(full,predicate='intersects')));jobs.append((f,P,half,cand))
 def crossing(P,half,cand,on):
  cap=np.full(len(P),1e9);mask=np.zeros(len(P),bool);who=[]
  if not cand:return cap,mask,who
  base=np.array([v if (v:=L.y(*p)) is not None else np.nan for p in P])
  if np.isnan(base).all():return cap,mask,who
  roofed=None;s=np.arange(len(P));env=np.nanmin(np.where(np.isnan(base)|on,1e6,base)[None]+np.abs(s[:,None]-s[None])*.1,1)
  for i in cand:
   q=sh.buffer(quad[i],half*.8);m=sh.contains_xy(q,P[:,0],P[:,1])
   if not m.any():continue
   k=np.flatnonzero(m);c=k[len(k)//2];h=level(i,P[c])
   # The street's own bridge is not something it passes below.
   if R[i][5] not in('motorway','motorway_link'):
    v=P[min(len(P)-1,c+2)]-P[max(0,c-2)];e=B[i]-A[i]
    if abs(v@e)>.9*math.hypot(*v)*math.hypot(*e):continue
   # Level with the street: a junction, not a crossing.
   if h-env[k].min()<3.3:continue
   # Nor does a street pass below that only runs downhill from here.
   if not deck[i] and i not in raised:
    if roofed is None:
     roofed=np.zeros(len(P),bool)
     for q in cand:roofed|=sh.contains_xy(sh.buffer(quad[q],half*.8+3),P[:,0],P[:,1])
    if not sinks(P,k,h,roofed):refused[i]=f;continue
   mask|=m;cap[m]=np.minimum(cap[m],h-(.51+ROOM-.35 if True else 0));who.append(i)
  return cap,mask,who
 refused={}
 def sinks(P,k,h,roofed):
  """A street that passes below an embankment is well below it on both sides,
  in the first 36 m of open land."""
  low=[]
  for q in(range(k[0]-1,-1,-1),range(k[-1]+1,len(P))):
   v=[y for c in [c for c in q if not roofed[c]][:36] if (y:=L.was(*P[c])) is not None]
   if len(v)>8:low.append(h-min(v))
  return bool(low) and max(low)>=3 and min(low)>=1.8
 for f,P,half,cand in jobs:
  on=rides(P);cap,mask,who=crossing(P,half,cand,on)
  if not who or all(own[i] for i in who):continue
  v=through(P,half,mask,cap,on)
  if v is None:continue
  y,g,w=v;count+=1;carve(P,g,half,w,2.6)
  strip=sh.LineString(P).buffer(half+2.4)
  for i in wide.query(strip,predicate='intersects'):
   if deck[i] or own[i] or i in refused:continue
   k=np.hypot(*(P-(A[i]+B[i])/2).T).argmin()
   if level(i,P[k])-g[k]>3.2:openset.add(int(i))
 print('highway centrelines left out:',own_lines)
 print('streets through:',count,'embankment pieces opened:',len(openset),flush=True)
 print('left as embankment, no street below:',len(set(refused)-openset),flush=True)
 json.dump([[*map(float,(A[i]+B[i])/2),R[i][5],int(f),int(i in openset)] for i,f in refused.items()],open(scratch/'refused.json','w'))
 # ---- 3. roads below roads
 a,b=tree.query(quad,predicate='intersects');n3=0
 mid=(A+B)/2;ym=(ya+yb)/2
 for i,j in zip(a,b):
  if ym[j]-ym[i]<3.3 or own[i] or own[j]:continue
  # i runs below j
  if not deck[j]:openset.add(int(j))
  w=math.dist(E[i][:2],E[i][2:4])/2
  q=quad[i].buffer(4.6);x,z,X,Z=q.bounds
  for u in range(math.ceil(x/4),math.floor(X/4)+1):
   for v in range(math.ceil(z/4),math.floor(Z/4)+1):
    if sh.contains_xy(q,u*4.,v*4.):n3+=bool(L.lower(u,v,float(level(i,np.array([u*4.,v*4.])))-.08))
 print('ground lowered on roads below roads:',n3,'pieces opened in all:',len(openset),flush=True)
 bores=tunnel_pieces();more,mouths,hide=ramp_tunnels(L);bores+=more;print('tunnel pieces',len(bores))
 # Close single pieces left standing between two openings.
 node=defaultdict(list)
 for i in range(n):
  node[tuple(np.round(A[i],1))].append(i);node[tuple(np.round(B[i],1))].append(i)
 for _ in range(2):
  add=set()
  for i in range(n):
   if deck[i] or i in openset or own[i]:continue
   if all(any(k!=i and (deck[k] or k in openset) for k in node[tuple(np.round(p[i],1))]) for p in(A,B)):add.add(i)
  openset|=add
 # ---- 4. beside the last metres of a bridge (js/cuts.js: banks)
 # Pass 1 leaves bridge ends on their bank. Land next to them that the air
 # survey drew at deck height would stay as spikes: no such point may stand
 # steeper than .6 over the open land within 12 m.
 hw=[i for i in range(n) if deck[i] and R[i][5].startswith(('motorway','trunk')) and not own[i]];rail=[]
 for t in unpack(root/'map/rails.bin')['tracks']:
  p=np.cumsum(np.array(t[2]).reshape(-1,3),axis=0)/100
  if len(p)>1:rail.append(sh.LineString(p[:,[0,2]]))
 rail+=[sh.LineString([(p[0],p[2]) for p in unpack(root/'map/metro.bin')['line']])];rail=sh.STRtree(rail)
 roads=sh.STRtree([sh.LineString(p) for _,p in lines]);build=[]
 for f in (root/'map').glob('*_*.bin'):
  for t in unpack(f).values():build+=[sh.Polygon(b[1][0]) for b in t['b'] if b[1] and len(b[1][0])>2]
 build=sh.STRtree(build);trim={}
 for i in hw:
  d=B[i]-A[i];l=math.hypot(*d) or 1;x,z,X,Z=quad[i].buffer(8).bounds
  for a in range(math.ceil(x/4),math.floor(X/4)+1):
   for b in range(math.ceil(z/4),math.floor(Z/4)+1):
    c=(a,b);p=np.array([a*4.,b*4.]);h=L.at(a,b)
    if c in trim or h is None or not -1.2<=h-level(i,p)<=2 or hand(*p) or inbox(CLOSED,*p):continue
    q=sh.Point(p);f=(p-A[i])@d/l/l
    if not(.5<=quad[i].distance(q)<=8 and -.2<=f<=1.2):continue
    cap=min(v+2.4*math.hypot(u,w) for u in range(-3,4) for w in range(-3,4) if (v:=L.at(a+u,b+w)) is not None)
    if cap>h-1 or len(tree.query(q,predicate='dwithin',distance=.5)) or len(rail.query(q,predicate='dwithin',distance=6)) or len(build.query(q,predicate='dwithin',distance=4.5)):continue
    if any(q.distance(roads.geometries[k])<WIDE[min(5,cls.get(lines[k][0],5))]/2+5 for k in roads.query(q,predicate='dwithin',distance=12)):continue
    trim[c]=cap
 print('beside bridge ends:',sum(bool(L.lower(*c,y)) for c,y in trim.items()),flush=True)
 # ---- pages
 out=defaultdict(lambda:dict(h=[],open=[],bore=[],mouth=[],under=[],join=[]))
 for (a,b),y in L.new.items():
  for i in {(a-1)//32,a//32}:
   for j in {(b-1)//32,b//32}:
    if L.tile(i,j) is not None:out[i,j]['h']+= [a-i*32+33*(b-j*32),round(y*100)]
 for i in openset:
  m=mid[i];out[math.floor(m[0]/128),math.floor(m[1]/128)]['open'].append([float(v) for v in(*A[i],*B[i])])
 for c,p in bores:out[c]['bore'].append(p)
 for c,p in mouths:out[c]['mouth'].append(p)
 for c,p in hide:out[c]['under'].append(p)
 # A ramp that stops just short of the street it leaves is carried to it.
 street=sh.STRtree([sh.LineString(p) for _,p in lines]);joins=0
 for i in range(n):
  if deck[i] or not R[i][5].endswith('_link') or own[i]:continue
  for p,o in((A[i],B[i]),(B[i],A[i])):
   if len(node[tuple(np.round(p,1))])>1:continue
   d=(p-o)/(math.dist(p,o) or 1);ray=sh.LineString([p-d,p+d*24]);hit=[sh.intersection(ray,street.geometries[k]) for k in street.query(ray,predicate='intersects')]
   hit=[h for h in hit if h.geom_type=='Point']
   if not hit:continue
   e=min(hit,key=lambda h:h.distance(sh.Point(p)));g=np.array([e.x,e.y])
   if math.dist(g,p)<1 or abs((L.y(*g) or 99)-level(i,p))>1.5:continue
   joins+=1;rec=[round(float(v),2) for v in(*(p-d),*g,R[i][2])]
   for c in {(math.floor(v[0]/128),math.floor(v[1]/128)) for v in(p,g)}:out[c]['join'].append(rec)
 print('ramps joined to a street',joins)
 book=defaultdict(dict);size=0;dest=root/'map/under';dest.mkdir(exist_ok=True)
 for f in dest.glob('*'):f.unlink()
 for (i,j),v in out.items():book[i//8,j//8][str(i*4096+j)]={k:x for k,x in v.items() if x}
 for (a,b),v in book.items():
  c=zlib.compressobj(9,zlib.DEFLATED,-15);z=c.compress(json.dumps(v,separators=(',',':')).encode())+c.flush();(dest/f'{a}_{b}.bin').write_bytes(z);size+=len(z)
 (dest/'index.json').write_text(json.dumps(sorted(f'{a}_{b}' for a,b in book)))
 print('points lowered',len(L.new),'pages',len(book),size,'bytes')
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
