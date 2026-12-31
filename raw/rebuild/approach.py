"""Where a street bridge meets its street.   Called by bridges.py.

A deck ends in a straight line, the terrain is a 4 m grid. The squares across
that line slope down into the underpass, and the street draped on them hung
below the deck's end in dark triangles. For every end this works out:

 lift  ground heights that carry the road's grade past the end, over its full
       width and with an embankment slope beside it. Nothing is raised by a
       lower street, a track, a building or station stairs.
 slab  a `ride` record that covers the squares which still slope away:
       [ax,az,ay, bx,bz,by, lo,hi, sl,sr, walkL,walkR, 0,0, lo2,hi2, tilt]
       from the deck's end to the street. walkL and walkR hold one 0 or 1 for
       each equal step along it: 0 at the mouth of another street.
 flat  pieces of `fill` ribbon that such ground replaces.
"""
import math
from collections import defaultdict
import numpy as np,shapely as sh
from graph import root,unpack
from under import keep,VINE,hand
SLAB=6;OUT=9
# Ground that other work owns: [x, z, radius].
LEAVE=[(1747,1529,110)]
ease=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
class Ends:
 def __init__(s,ground,road,net,edges,opened):
  """ground: heights in cm by tile key. road(P): on pavement? net: street
  lines. edges: (A, B, ya, yb, lo, hi) of every deck piece, to stay below.
  opened: embankment pieces that under.py made a bridge."""
  s.g=ground;s.road=road;s.lines=net;s.st=sh.STRtree(net);s.decks=edges
  s.dt=sh.STRtree([sh.LineString([e[0],e[1]]) for e in edges]);s.keep=keep();s.inner={};s.outer={};s.bank={};s.slabs=[];s.flat=[];s.skip=defaultdict(int);s.all=[]
  low=[]
  for t in unpack(root/'map/rails.bin')['tracks']:
   if t[1] not in(0,2,4):continue
   p=np.cumsum(np.array(t[2]).reshape(-1,3),axis=0)/100
   low+=[(a,b,7.6 if t[1]==0 else 4.5) for a,b in zip(p,p[1:])] # as far as Rails.grade lowers it
  s.way=defaultdict(list);s.fill=[]
  for f in (root/'map/transit').glob('*_*.bin'):
   for w in (w for t in unpack(f).values() for w in t['way']):
    if (w[0][0],w[0][2],w[1][0],w[1][2]) in opened:w[7]=''
    for e in(0,1):s.way[s.key(w[e][0],w[e][2])].append(w)
    if w[7]=='fill' and not w[5].startswith('motor'):s.fill.append(w)
    if not w[3]:low.append((w[0],w[1],w[2]/2+4))
  s.ft=sh.STRtree(sh.points([((w[0][0]+w[1][0])/2,(w[0][2]+w[1][2])/2) for w in s.fill]))
  s.low=low;s.lt=sh.STRtree([sh.LineString([(a[0],a[2]),(b[0],b[2])]) for a,b,_ in low]);s.house={}
 key=staticmethod(lambda x,z:(round(float(x),1),round(float(z),1)))
 def pt(s,u,v):
  t=s.g.get(u//32*4096+v//32);return None if t is None else t[u%32+33*(v%32)]/100
 def y(s,x,z):
  u,v=math.floor(x/4),math.floor(z/4);a,b=x/4-u,z/4-v;p,q,r,t=s.pt(u,v),s.pt(u+1,v),s.pt(u,v+1),s.pt(u+1,v+1)
  if None in(p,q,r,t):return None
  return p+(q-p)*a+(r-p)*b if a+b<=1 else t+(r-t)*(1-a)+(q-t)*(1-b)
 def built(s,x,z):
  """Is a building within one square?"""
  k=math.floor(x/128),math.floor(z/128)
  for i in(-1,0,1):
   for j in(-1,0,1):
    c=k[0]+i,k[1]+j
    if c not in s.house:
     f=root/f'map/{c[0]//8}_{c[1]//8}.bin';T=unpack(f) if f.exists() else {}
     for a in range(8):
      for b in range(8):
       d=c[0]//8*8+a,c[1]//8*8+b;s.house[d]=[sh.Polygon(r[1][0]) for r in T.get(str(d[0]*4096+d[1]),{}).get('b',[]) if len(r[1][0])>2]
    if any(p.distance(sh.Point(x,z))<4.5 for p in s.house[c]):return True
  return False
 def blocked(s,x,z,y,d):
  """Something runs lower close by, which ground this high would bury."""
  p=sh.Point(x,z)
  for k in s.st.query(p.buffer(10),predicate='intersects'):
   l=s.lines[k];t=l.project(p);a,b=l.interpolate(max(0,t-2)),l.interpolate(min(l.length,t+2));v=np.array([b.x-a.x,b.y-a.y])
   if abs(v@d)/(np.hypot(*v) or 1)>.85:continue
   q=l.interpolate(t);h=s.y(q.x,q.y)
   if h is not None and h<y-2:return True
  for k in s.lt.query(p.buffer(14),predicate='intersects'):
   a,b,r=s.low[k];l=s.lt.geometries[k]
   if l.distance(p)<r and min(a[1],b[1])<y-1.5:return True
  return False
 def under_deck(s,q,y):
  for k in s.dt.query(sh.Point(q).buffer(16),predicate='intersects'):
   A,B,ya,yb,lo,hi=s.decks[k];D=B-A;L=math.hypot(*D) or 1;D=D/L;f=(q-A)@D;o=(q-A)@np.array([-D[1],D[0]])
   # The ends themselves rest on the ground.
   if 1<f<L-1 and -lo-1<o<hi+1 and ya+(yb-ya)*f/L<y+.6:return True
  return False
 def path(s,P,d,h,g,line):
  """Along the fill that continues the deck, then on along its street."""
  X=[P];H=[h];k=s.key(*P);seen=[];n=0
  while n<120:
   best=None
   for w in s.way[k]:
    if w[7]!='fill' or w[5].startswith('motor') or any(w is q for q in seen):continue
    a,b=w[0],w[1]
    if s.key(a[0],a[2])!=k:a,b=b,a
    v=np.array([b[0]-a[0],b[2]-a[2]]);l=math.hypot(*v)
    if l<.02 or v@d/l<.8:continue
    if best is None or v@d/l>best[0]:best=(v@d/l,w,b,v/l,l)
   if not best:break
   _,w,b,d,l=best;seen.append(w);X.append(np.array([b[0],b[2]]));H.append(b[1]);n+=l;k=s.key(b[0],b[2]);g=(H[-1]-H[-2])/max(l,1)
  rest=[w for w in s.way[k] if w[3] and not any(w is q for q in seen)]
  if seen and any(w[7]!='fill' for w in rest):return X,H,None,seen
  if not seen and len(rest)>1:return None
  c=X[-1];t=sh.Point(c);t0=line.project(t);o=c-sh.get_coordinates(line.interpolate(t0))[0];a=sh.get_coordinates(line.interpolate(min(line.length,t0+1)))[0]-sh.get_coordinates(line.interpolate(max(0,t0-1)))[0];sg=1 if a@d>0 else -1
  T=[]
  for f in range(1,41):
   u=t0+sg*f
   if abs(a@d)>.9*np.hypot(*a) and np.hypot(*o)<8 and 0<=u<=line.length:T.append(sh.get_coordinates(line.interpolate(u))[0]+o)
   else:v=(T[-1]-T[-2]) if len(T)>1 else d;T.append((T[-1] if T else c)+v/(np.hypot(*v) or 1))
  return X,H,(np.array(T),float(np.clip(g,-.08,.08))),seen
 def end(s,P,d,h,g,lo,hi,sl,sr,line):
  """One end: point, direction off the deck, height, slope, curbs, walks."""
  n=dict(s.skip);s.lay(P,d,h,g,lo,hi,sl,sr,line)
  why=next((k for k in s.skip if s.skip[k]!=n.get(k,0)),'')
  s.all.append([why,*(round(float(v),2) for v in(*P,h,*d,g,lo,hi,sl,sr))])
 def lay(s,P,d,h,g,lo,hi,sl,sr,line):
  if hand(*P) or any(math.hypot(P[0]-x,P[1]-z)<r for x,z,r in LEAVE) or any(str(math.floor((P[0]+a)/128)*4096+math.floor((P[1]+b)/128)) in VINE for a in(-30,30) for b in(-30,30)):s.skip['fitted by hand']+=1;return
  g0=g;p=s.path(P,d,h,g,line)
  if not p:s.skip['goes on as a highway']+=1;return
  X,H,tail,seen=p;X=np.array(X);st=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))] if len(X)>1 else np.zeros(1);n0=st[-1]
  if tail:
   T,g=tail;r=[]
   for i,q in enumerate(T):
    v=T[min(i+1,39)]-T[max(i-1,0)];v/=np.hypot(*v) or 1;q=[s.y(*(q+np.array([-v[1],v[0]])*o)) for o in(-2,0,2)];r.append(None if None in q else float(np.median(q)))
   if None in r[:16]:s.skip['edge of the map']+=1;return
   ext=10 if seen else 16
   while ext<32 and r[ext] is not None and abs(r[ext-1]-H[-1])>.07*ext:ext+=2
   if r[ext-1] is None or abs(r[ext-1]-H[-1])>.1*ext+.3:s.skip['no ground at its level']+=1;return
   X=np.vstack([X,T[:ext]]);g1=float(np.clip(((r[ext+3] if r[ext+3] is not None else r[ext-1])-r[ext-1])/4,-.08,.08))
   L=n0+ext;t=np.arange(1,ext+1)/ext;H=list(H)+list((2*t**3-3*t*t+1)*H[-1]+(t**3-2*t*t+t)*ext*g+(3*t*t-2*t**3)*r[ext-1]+(t**3-t*t)*ext*g1)
   st=np.r_[0,np.cumsum(np.hypot(*np.diff(X,axis=0).T))];L=st[-1]
  else:L=n0
  if L<.5:return
  at=lambda f:np.array([np.interp(f,st,X[:,0]),np.interp(f,st,X[:,1])]);H=np.array(H)
  A,B=-lo-sl,hi+sr
  # Which way the street leans, away from the end.
  tilt=[]
  for f in np.arange(1,min(L,24)+.1,2.):
   c=at(f);v=at(min(L,f+1))-at(f-1);v/=np.hypot(*v) or 1;O=np.linspace(-lo*.7,hi*.7,5);q=[s.y(*(c+np.array([-v[1],v[0]])*o)) for o in O]
   if None not in q:tilt.append(np.polyfit(O,q,1)[0])
  tilt=float(np.clip(np.median(tilt),-.04,.04)) if tilt and tail else 0
  cand=[];pad=max(-A,B)+OUT;lx,lz=X.min(0)-pad;ux,uz=X.max(0)+pad;V=np.diff(X,axis=0);LL=np.hypot(*V.T);ok=LL>1e-6;U=V/np.maximum(LL,1e-6)[:,None]
  for u in range(math.ceil(lx/4),math.floor(ux/4)+1):
   for v in range(math.ceil(lz/4),math.floor(uz/4)+1):
    q=np.array([u*4.,v*4.]);f=np.clip(((q-X[:-1])*U).sum(1),0,LL);R=q-X[:-1]-U*f[:,None];D=np.hypot(*R.T);i=int(np.argmin(np.where(ok,D,1e9)))
    w=q-X[i];S=st[i]+w@U[i] if i==0 else st[i]+f[i];o=float(w@np.array([-U[i][1],U[i][0]]))
    # Up against the next deck the squares across its end are raised too.
    if i==len(U)-1 and w@U[i]>LL[i]+(0 if tail else 5.7) or S<-5 or not A-OUT<=o<=B+OUT or s.pt(u,v) is None:continue
    # A bend's outside is measured from the end square on.
    if D[i]>abs(o)+3 and S>0:continue
    cand.append((u,v,float(S),o,max(A-o,o-B)))
  stop=set();fixed=[];back=[c for c in cand if c[2]<-.6];cand=[c for c in cand if c[2]>=-.6]
  for u,v,S,o,m in cand:
   y=h+tilt*float(np.clip(o,A,B))*float(ease(S/12))+(np.interp(S,st,H)-h);e=s.pt(u,v)
   if (u,v) in s.keep or y-e>.3 and (s.blocked(u*4,v*4,y,d) or m>1 and s.built(u*4,v*4)) or s.under_deck(np.array([u*4.,v*4.]),y):
    stop.add((u,v))
    if m<4:fixed.append((S,abs(y-e) if m<=0 or y>e else 0))
  # The slab reaches to where all the ground across the street is at its grade.
  off=lambda D:max((e for S,e in fixed if D-4<S<D+5),default=0)
  if tail:
   D=min(np.arange(min(SLAB,L),min(24,L)+.5,1.),key=lambda D:(max(off(D),.1),D))
   if off(D)>1.5:s.skip['no ground to end on']+=1;return
  else:D=min(SLAB,L/2)
  n=max(1,round(D))
  y1=float(np.interp(D,st,H));c=at(D);v=c-P;v/=np.hypot(*v) or 1;N=np.array([-v[1],v[0]])
  level=lambda S:np.where(S<D,h+(y1-h)*S/D,np.interp(S,st,H))
  lean=lambda S:tilt*np.where(S<D,S/D,1)
  # The street's own curbs at the far edge, if they are about where the deck has them.
  R=np.arange(.5,15,.25);W=[lo,hi]
  if tail:
   for i,(sg,w,x) in enumerate(((-1,lo,sl),(1,hi,sr))):
    if x<.3:continue
    q=[]
    for f in(-.5,.5,1.5):
     k=np.flatnonzero(~s.road(c+v*f+N*sg*R[:,None]));q.append(R[k[0]]-.25 if len(k) else 99)
    if abs(np.median(q)-w)<=2.5:W[i]=float(np.median(q))
  walk=[]
  for sg,w0,w1,x in((-1,lo,W[0],sl),(1,hi,W[1],sr)):
   m=''
   for j in range(n):
    f=(j+.5)/n;e=P+(c-P)*f+N*sg*(w0+(w1-w0)*f+x/2);m+='0' if s.road(np.array([e,e+N*sg*1.5,e+N*sg*3])).all() else '1'
   walk.append(m)
  s.slabs.append([*(round(float(q),2) for q in(*P,h,*c,y1,lo,hi,sl,sr)),*walk,0,0,round(W[0],2),round(W[1],2),round(tilt,4)])
  s.flat+=seen
  # A second ribbon in the same street, from a fork.
  for k in s.ft.query(sh.LineString(X).buffer(max(lo,hi)),predicate='intersects'):
   w=s.fill[k];q=np.array(s.ft.geometries[k].coords[0]);i=int(np.argmin(np.hypot(*(X-q).T)));a=X[min(i+1,len(X)-1)]-X[max(i-1,0)];b=np.array([w[1][0]-w[0][0],w[1][2]-w[0][2]])
   if abs(a@b)>.9*np.hypot(*a)*np.hypot(*b) and abs((w[0][1]+w[1][1])/2-H[i])<.7:s.flat.append(w)
  # Ground: on the road's grade, sloping away beside it.
  a=max(D+5,L-8)
  for u,v,S,o,m in cand:
   if (u,v) in stop:continue
   e=s.pt(u,v);k=float(ease((S-a)/max(1,L-a))) if tail else 0
   y=float(level(S)+lean(S)*np.clip(o,A,B))
   if m<=1:s.inner.setdefault((u,v),[]).append((y*(1-k)+e*k,1/(1+abs(o))))
   else:
    y=max(e,y-.04*min(m,4.5)-max(0,m-4.5)*.6)
    # A bank beside the road starts at its edge.
    if e>y-.01 and m<3:y=min(e,float(level(S)+lean(S)*o)+.25*m)
    y=y*(1-k)+e*k;s.outer[u,v]=max(y,s.outer.get((u,v),-99))
  # The bank carries on below the deck's end, so no gap is left beside it.
  for u,v,S,o,m in back:
   e=s.pt(u,v);y=min(e+3,h+g0*S-.75-max(0,m-1)*.6)
   if y>e+.1 and e>.6 and m<6 and not s.blocked(u*4,v*4,y,d) and not s.built(u*4,v*4):s.bank[u,v]=max(y,s.bank.get((u,v),-99))
 def ground(s):
  out=dict(s.bank);out.update(s.outer)
  for k,v in s.inner.items():out[k]=sum(a*b for a,b in v)/sum(b for _,b in v)
  # No bank comes up through a slab.
  at=lambda u,v:out[u,v] if (u,v) in out else s.pt(u,v)
  first={}
  for _ in range(4):
   for ax,az,ay,bx,bz,by,lo,hi,sl,sr,*_,tilt in s.slabs:
    L=math.hypot(bx-ax,bz-az);dx,dz=(bx-ax)/L,(bz-az)/L
    for f in np.arange(0,L-1,1.):
     for o in np.arange(-lo-sl,hi+sr+.1,1.):
      x,z=ax+dx*f-dz*o,az+dz*f+dx*o;u,v=math.floor(x/4),math.floor(z/4);a,b=x/4-u,z/4-v
      T=[(u,v,1-a-b),(u+1,v,a),(u,v+1,b)] if a+b<=1 else [(u+1,v+1,a+b-1),(u+1,v,1-b),(u,v+1,1-a)]
      if any(at(p,q) is None for p,q,_ in T):continue
      up=sum(at(p,q)*w for p,q,w in T)-(ay+(by-ay)*f/L+tilt*f/L*o+.005)
      if up>0:
       k=up/sum(w*w for *_,w in T)
       for p,q,w in T:
        if w>.05 and (p,q) not in s.keep:
          first.setdefault((p,q),at(p,q));out[p,q]=max(first[p,q]-.4,at(p,q)-k*w)
  return {k:round(float(v)*100) for k,v in out.items() if abs(v-s.pt(*k))>.015}
