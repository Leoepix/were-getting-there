"""Compile the El inside the city into map/metro.bin.

    python metro_survey.py SCRATCH && python metro.py SCRATCH

Everything is stated along one centre line between the two tracks: s metres
from the west end, v metres to the right of eastbound travel. Open-air heights
are the surveyed top of the ballast or deck. No public source gives the depth
of the Market Street tunnel, so its profile is an estimate: it keeps a set
cover under the street, room for a mezzanine at stations, 4.5 % grades at
most, and meets the surveyed track at both portals.
"""
import json,math,sys
from collections import Counter
from pathlib import Path
import numpy as np,shapely as sh
from scipy.ndimage import gaussian_filter1d
from scipy.spatial import cKDTree
from graph import pack,unpack,root
from grade import terrain
from streetdoors import doors as mapped
from metro_survey import BINS,LOW,STEP
GRADE=.045
# name, feed position (x, z), platform form. Lengths of the mapped platforms
# are 103 to 120 m. OpenStreetMap maps an island at 34th, 30th, Spring Garden
# and Frankford, and a pair of side platforms at all others.
ISLAND={'34th St','Drexel Station at 30th St','Spring Garden','Frankford Transit Center'}
# Middle of each platform pair in OpenStreetMap, metres east and south.
MID={'63rd St':(-7091,-1144),'60th St':(-6588,-1063),'56th St':(-5910,-953),'52nd St':(-5228,-844),'46th St':(-4302,-694),'40th St':(-3272,-530),
 '34th St':(-2381,-384),'Drexel Station at 30th St':(-1743,-280),'15th St/City Hall':(-184,-28),'13th St':(206,36),'8th-Market':(852,140),
 '5th St/Independence Hall':(1256,206),'2nd St':(1643,268),'Spring Garden':(1985,-903),'Front-Girard':(2338,-1833),'Berks':(2567,-2902),
 'York-Dauphin':(2684,-3641),'Huntingdon':(3087,-4034),'Somerset':(3512,-4349),'Kensington-Allegheny':(4275,-4891),'Tioga':(4872,-5318),
 'Erie-Torresdale':(5754,-5945),'Church':(6370,-6459),'Arrott Transit Center':(6783,-7096),'Frankford Transit Center':(7297,-7815)}
def line(scratch):
 d=np.load(scratch/'metro.npz');n=int(d['n']);P,K,H=d['pts'],d['kind'],d['H'].astype(float)
 E,W=P[:n],P[n:];tree=cKDTree(W)
 # Pair each eastbound point with the foot of its normal on the westbound.
 t=np.gradient(gaussian_filter1d(E,2,axis=0),axis=0);t/=np.hypot(*t.T)[:,None]
 near=tree.query(E)[1];pair=np.empty_like(E)
 for i,j in enumerate(near):
  js=np.arange(max(0,j-3),min(len(W),j+4));along=(W[js]-E[i])@t[i]
  o=np.argsort(along);pair[i]=[np.interp(0,along[o],W[js][o,a]) for a in(0,1)]
 mid=gaussian_filter1d((E+pair)/2,2.2,axis=0,mode='nearest');half=np.hypot(*(E-pair).T)/2
 S=np.zeros((n,BINS));S+=H[:n];np.add.at(S,cKDTree(E).query(W)[1],H[n:])
 kind=K[:n]
 # Evenly spaced again along the middle.
 a=np.r_[0,np.hypot(*np.diff(mid,axis=0).T).cumsum()];s=np.arange(0,a[-1],STEP);q=np.interp(s,a,np.arange(n));r=q.round().astype(int)
 C=np.column_stack([np.interp(s,a,mid[:,k]) for k in(0,1)])
 return s,C,gaussian_filter1d(np.interp(s,a,half),3),kind[r],S[r]
def surveyed(H):
 """The most populated continuous surface, never steeper than a train climbs."""
 S=gaussian_filter1d(H,1.2,axis=1)/(H.sum(1,keepdims=True)+4);m,b=S.shape
 cost=np.zeros(b);back=np.zeros((m,b),np.int8);pen=(.12,.02,0,.02,.12)
 for i in range(m):
  c=np.full((5,b),-9e9)
  for k in range(-2,3):c[k+2,max(0,k):b+min(0,k)]=cost[max(0,-k):b-max(0,k)]-pen[k+2]
  back[i]=c.argmax(0)-2;cost=c.max(0)+S[i]
 j=int(cost.argmax());out=np.empty(m)
 for i in range(m-1,-1,-1):out[i]=LOW+j/10+.05;j-=int(back[i][j])
 return gaussian_filter1d(out,4,mode='nearest')
def limit(U):
 y=U.copy()
 for i in range(1,len(y)):y[i]=min(y[i],y[i-1]+GRADE*STEP)
 for i in range(len(y)-2,-1,-1):y[i]=min(y[i],y[i+1]+GRADE*STEP)
 return y
class Street:
 """Curbs and buildings near a point."""
 pages={}
 def tile(self,x,z):
  i,j=math.floor(x/128),math.floor(z/128);n=f'{i//8}_{j//8}'
  if n not in self.pages:
   f=root/f'map/{n}.bin';self.pages[n]=unpack(f) if f.exists() else {}
  t=self.pages[n].get(str(i*4096+j))
  if t and 'geo' not in t:
   poly=lambda r:sh.make_valid(sh.Polygon(r[0],r[1:]))
   t['geo']=[sh.union_all([poly(r) for r in t.get('pave',[]) if len(r[0])>2])]
   sh.prepare(t['geo'][0])
  return t
 def paved(self,x,z):t=self.tile(x,z);return bool(t and t['geo'][0].contains(sh.Point(x,z)))
 def built(self,x,z):return len(self.houses.query(sh.Point(x,z),'dwithin',.3))>0
def cleared(at,y,kind,half,ground,st):
 """City footprints that are the El itself: the station houses."""
 out=[];rest=[];parts=[];trim={}
 for i in range(0,len(y)-1):
  dark=kind[i]=='t' or kind[i+1]=='t'
  w=[half[i]+1.9,half[i+1]+1.9]
  for q in st:
   if abs(i-q['i'])<19 and not q['island']:w=[v+3.35 for v in w]
  parts.append((sh.Polygon([at(i,-w[0]),at(i+1,-w[1]),at(i+1,w[1]),at(i,w[0])]),y[i],ground[i],dark))
 tree=sh.STRtree([p[0] for p in parts])
 for f in sorted((root/'map').glob('[-0-9]*_*.bin')):
  for t in unpack(f).values():
   for h,rings,_,fid in t['b']:
    if len(rings[0])<3:continue
    g=sh.make_valid(sh.Polygon(rings[0]));k=tree.query(g,'intersects')
    if not len(k):
     if tree.query(g,'dwithin',26).size:rest.append(g)
     continue
    if any(parts[j][3] for j in k):rest.append(g);continue
    lap=sh.union_all([parts[j][0] for j in k]).intersection(g).area
    floor=np.nanmedian([parts[j][2] for j in k]);deck=np.median([parts[j][1] for j in k])
    if floor+h<deck-1.3 or lap<.5*g.area:
     # A real building that reaches into the station: keep what is outside.
     if lap>.3:
      g=max(getattr(q:=g.difference(sh.union_all([parts[j][0] for j in k]).buffer(.4,join_style='mitre')),'geoms',[q]),key=lambda v:v.area)
      trim[str(fid)]=[[[round(x,2),round(z,2)] for x,z in r.coords[:-1]] for r in(g.exterior,*g.interiors)]
     rest.append(g);continue
    out.append((fid,round(lap),round(g.area),h,[round(v) for v in g.centroid.coords[0]]))
 return out,sh.STRtree(rest),trim
def main(scratch):
 s,C,half,kind,H=line(scratch);n=len(s)
 T=np.gradient(C,axis=0);T/=np.hypot(*T.T)[:,None];N=np.column_stack([-T[:,1],T[:,0]])
 at=lambda i,v:C[i]+N[i]*v
 ground=np.array([v if (v:=terrain(*p)) is not None else np.nan for p in C])
 y=np.full(n,np.nan);dark=np.flatnonzero(kind=='t');a,b=dark[0],dark[-1]
 for part in(slice(0,a),slice(b+1,n)):y[part]=surveyed(H[part])
 tree=cKDTree(C);st=[]
 for name,p in MID.items():
  i=int(tree.query(p)[1]);st.append(dict(name=name,i=i,island=name in ISLAND,under=bool(a<=i<=b)))
 # Room for an island platform between the tracks.
 for q in st:
  if q['island'] and half[q['i']]<(4.2 if q['under'] else 5):
   half=np.maximum(half,2.02+(2.22 if q['under'] else 3.6)*np.clip((130-np.abs(s-s[q['i']]))/65,0,1));half=gaussian_filter1d(half,4)
 # Ground above the tunnel: the lowest anywhere across the box.
 cover=np.array([min((v for o in(-7,-3.5,0,3.5,7) if (v:=terrain(*at(i,o))) is not None),default=np.nan) for i in range(a,b+1)])
 U=cover-6.2
 # The river bed at Market Street is taken as 6 m below the water.
 for i in range(a,b+1):
  if -1500<C[i][0]<-1395:U[i-a]=min(U[i-a],-11)
  # The rail yard and expressway beside the river lie at about 4 m.
  if -1700<C[i][0]<=-1500:U[i-a]=min(U[i-a],-2.6)
  # The outbound trolley track crosses above the El west of 32nd Street.
  if -2200<C[i][0]<-2125:U[i-a]=min(U[i-a],4.1 if C[i][0]<-2160 else 1.9)
  # The railroad's own tunnel to West Chester passes above, its rails at 7.2 m.
  if -2125<=C[i][0]<-1970:U[i-a]=min(U[i-a],1.6)
 for q in st:
  if q['under']:
   i=q['i']-a;w=slice(max(0,i-22),i+23);q['cover']=float(np.nanmin(cover[w]));U[w]=np.minimum(U[w],q['cover']-8.3)
 U[0]=y[a-1];U[-1]=y[b+1];Y=limit(U)
 for _ in range(30):
  for q in st:
   if q['under']:i=q['i']-a;w=slice(max(0,i-21),i+22);Y[w]=Y[w].min()
  Y=limit(Y)
 # Keep the portals where the survey has them.
 Y=np.minimum(Y,gaussian_filter1d(Y,5,mode='nearest')+.25);y[a:b+1]=gaussian_filter1d(Y,5,mode='nearest')
 for e,k in((a,-1),(b,1)):
  gap=y[e+k]-y[e]
  for m in range(24):
   j=e-k*m
   y[j]+=gap*(1-m/24)
 print('portal steps',y[a]-y[a-1],y[b+1]-y[b],'steepest',np.abs(np.diff(y)).max()/STEP)
 gone,Street.houses,trim=cleared(at,y,kind,half,ground,st);print(len(gone),'station footprints')
 # How far each mouth needs a roof slab before the ground is high enough.
 lid=[next(m for m in range(3,40) if min(cover[e*(j) if e>0 else -1-j]-y[(a+j) if e>0 else (b-j)] for j in(m,m+1,m+2))>4.9)*STEP for e in(1,-1)];print('lids',lid)
 poke=[int(i) for i in range(n) if kind[i]=='b' and np.isfinite(ground[i]) and max((v for o in(-4,-2,0,2,4) if (v:=terrain(*at(i,o))) is not None),default=-99)>y[i]-.5]
 print('bank under the deck',len(poke),[p*STEP for p in poke][::8])
 street=Street();sort=np.where(kind=='t',0,np.where(kind=='b',2,1))
 bent=[]
 def reach(i,sign,top=16):
  for r in np.arange(2.5,top,.25):
   if not street.paved(*at(i,sign*r)):return float(r)
  return None
 for i in range(0,n,5):
  if kind[i]!='b' or not np.isfinite(ground[i]) or y[i]-ground[i]<4.2:continue
  for j in(i,i+1,i-1,i+2):
   if j>=n:continue
   legs=[reach(j,g) for g in(-1,1)]
   if None in legs or max(legs)>13:continue
   legs=[max(3.6,r+.55) for r in legs]
   if any(street.built(*at(j,g*r)) for g,r in zip((-1,1),legs)):continue
   h=[terrain(*at(j,g*r)) for g,r in zip((-1,1),legs)]
   if None in h:continue
   bent.append([j,*[round(r,2) for r in legs],*[round(v,2) for v in h]]);break
 # Where no street runs below, two columns stand close under the deck.
 have=np.array([v[0] for v in bent]);lone=0
 for i in range(0,n,6):
  if kind[i]!='b' or not np.isfinite(ground[i]) or y[i]-ground[i]<2.2 or np.abs(have-i).min()<=6:continue
  for w in(2.6,3.6,1.4,4.6):
   if any(street.paved(*at(i,g*w)) or street.built(*at(i,g*w)) for g in(-1,1)):continue
   h=[terrain(*at(i,g*w)) for g in(-1,1)]
   if None in h:continue
   bent.append([i,w,w,*[round(float(v),2) for v in h]]);lone+=1;break
 bent.sort();gaps=[(a[0]*STEP,(b[0]-a[0])*STEP) for a,b in zip(bent,bent[1:]) if b[0]-a[0]>14 and all(kind[a[0]:b[0]]=='b')]
 print('columns in the median',lone,'long spans',gaps)
 out=[]
 for q in st:
  i=q['i'];doors=[]
  if q['island'] and not q['under']:
   # Stairs through the middle of the platform, down toward the street below.
   for d in(-1,1):
    j=[i+d*4,i+d*8];g=[terrain(*C[k]) for k in j];doors.append([d,0,round(float(s[j[0]]),2),0,round(float(g[0]),2),round(float(g[1]),2)])
  # The real entrances of this station, from the map: which side and how far along.
  real=[]
  for x,z,*_ in mapped():
   j=int(((C-np.array([x,z]))**2).sum(1).argmin());v=float((np.array([x,z])-C[j])@N[j])
   if abs(j-i)*STEP<(130 if q['under'] else 85) and 3<abs(v)<34 and all(abs(j-o['i'])>=abs(j-i) for o in st):real.append((1 if j>i else -1,1 if v>0 else -1,abs(j-i)))
  if not(q['island'] and not q['under']):
   for d,side,last in[(d,g,0) for d in(-1,1) for g in(-1,1)]+[(d,g,1) for g in(-1,1) for d in(-1,1)]:
    if 1:
     if last and any(v[1]==side and v[2] is not None for v in doors):continue
     # A clear strip of sidewalk for the stairs, looked for outward from the platform end.
     best=None;need=4 if not q['under'] else 3;low=5 if q['under'] else 2
     here=[k for a,b,k in real if (a,b)==(d,side)]
     # Above the street each platform needs its own way down, even where only the other side's is mapped.
     if not last and len(real)>1 and not here and (q['under'] or any(b==side for _,b,_ in real) or d!=max((-1,1),key=[a for a,_,_ in real].count)):doors.append([d,side,None]);continue
     # The head of the stairs belongs at the mapped spot; without one, a likely place.
     near=here or [k for a,_,k in real if a==d];aim=max(low,min(near)-need) if near else 10
     for loose,k in [(l,k) for l in(0,1) for k in sorted(range(low,max(17+(4*l if q['under'] else 0),aim+5)),key=lambda k:abs(k-aim))]:
      js=[i+d*(k+m) for m in range(need+1)]
      if min(js)<0 or max(js)>=n:continue
      rs=[reach(j,side,24) for j in js]
      if None in rs or max(rs)-min(rs)>1.2+3*loose:continue
      r=max(rs)+(1.2 if loose else 1.75)
      # Platforms leave their stairs this much room from the middle.
      if not q['under']:r=max(r,6.6)
      if any(street.built(*at(j,side*(r+o))) for j in js for o in((-.6,.75) if loose else (-1,0,1.35))):continue
      # Room to step off at the street end.
      foot=max(0,min(n-1,i+d*(k+need+1)))
      if any(street.built(*at(foot,side*(r+o))) for o in(-.5,0,.5)):continue
      gs=[terrain(*at(j,side*r)) for j in js]
      if None in gs:continue
      best=[d,side,round(float(s[js[0]]),2),round(r,2),round(float(gs[0]),2),round(float(gs[-1]),2)];break
     if last:doors[[v[:2] for v in doors].index([d,side])]=best or [d,side,None]
     else:doors.append(best or [d,side,None])
  out.append([q['name'],round(float(s[i]),2),int(q['island']),int(q['under']),round(float(y[i]),2),doors])
  print(q['name'],'rail',round(float(y[i]),2),'ground',round(float(ground[i]),2),'half',round(float(half[i]),2),doors)
 print(Counter(sort.tolist()),'bents',len(bent))
 pack(root/'map/metro.bin',dict(lid=lid,poke=poke,trim=trim,omit=sorted({v[0] for v in gone}),step=STEP,line=[[round(float(v),2) for v in(C[i][0],y[i],C[i][1],half[i],ground[i] if np.isfinite(ground[i]) else y[i])]+[int(sort[i])] for i in range(n)],stations=out,bents=bent))
 np.savez(scratch/'el.npz',C=C,y=y,ground=ground,kind=sort)
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
