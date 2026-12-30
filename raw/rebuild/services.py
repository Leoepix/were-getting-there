"""Every train and trolley service inside the map as a closed run over real track.

    python services.py SCRATCH

SEPTA's schedule feed gives each route's corridor and stops. Regional Rail
lines run through Center City in the pairs below, as they do on the ground.
Writes SCRATCH/services.json: per service a list of legs, each a list of
directed edges of its graph; a train reverses between legs, or leaves the map.
"""
import builtins,json,sys
from pathlib import Path
import numpy as np,shapely as sh,shapely.ops
from graph import root,unpack
from scipy.spatial import cKDTree
from railgraph import Rails
KINDS={'S':('subway','light_rail'),'R':('standard_gauge','unknown'),'T':('tram','light_rail')}
SUB=(-357,-165)
RAIL=[('WIL','NOR'),('AIR','WAR'),('PAO','LAN'),('MED','WTR'),('CHW','FOX'),('TRE','CHE'),('CYN',None)]
# Which way each feed direction runs: the one that heads for Suburban Station.
INBOUND=dict(AIR=0,PAO=0,WIL=0,MED=0,CHW=0,TRE=0,CYN=0,WAR=1,LAN=1,NOR=1,WTR=1,FOX=1,CHE=1)
def city():
 cells=[]
 for f in(root/'map').glob('[-0-9]*_*.bin'):
  for k in unpack(f):j=(int(k)+2048)%4096-2048;i=(int(k)-j)//4096;cells.append(sh.box(i*128,j*128,i*128+128,j*128+128))
 c=sh.union_all(cells).buffer(1);return max(getattr(c,'geoms',[c]),key=lambda v:v.area)
FREIGHT=('Trenton Subdivision','Delair','Harrisburg','Subdivision')
def cost(e):return 2.6 if any(k in e[4] for k in FREIGHT) else 1.6 if any(k in e[4] for k in('Industrial','Secondary','Running','Yard','Connect')) else 1.
def length(p):return np.hypot(*np.diff(p,axis=0).T).sum()
def main(scratch):
 G={k:Rails(v,apart=.15 if k=='R' else 0.) for k,v in KINDS.items()};feed=json.load(open(root/'raw/gtfs8.json'));C=city().buffer(150);sh.prepare(C)
 def shape(r,d):
  p=np.reshape(feed[r]['d'][str(d)]['p'],(-1,2))/.3;p=p[np.r_[True,np.hypot(*np.diff(p,axis=0).T)>.5]]
  if r[0] in 'TG':return p
  # The feed's paths double back for a few metres at some stations.
  while True:
   t=np.diff(p,axis=0);t/=np.hypot(*t.T)[:,None];k=np.flatnonzero((t[1:]*t[:-1]).sum(1)<-.8)
   if not len(k):return p
   p=np.delete(p,k[0]+1,0);p=p[np.r_[True,np.hypot(*np.diff(p,axis=0).T)>.5]]
 def stops(r,d):return [(n,x/.3,z/.3) for n,x,z in feed[r]['d'][str(d)]['st']]
 def cut(p,at,head):
  L=sh.LineString(p);d=L.project(sh.Point(at));q=sh.ops.substring(L,0,d) if head else sh.ops.substring(L,d,L.length);return np.array(q.coords)
 out=[];ran=set()
 def service(id,name,art,mode,shapes,halts,cost=cost,**o):
  g=G[mode];kw=dict(bend=.15,free=6,lead=140,reach=95,slack=40,along=.1) if mode=='T' else dict(lead=450,reach=75)
  legs=[];cutoff=[]
  if mode in'RS':
   # Each track keeps one direction wherever there is another to take.
   base=cost;cost=lambda e:base(e)*(1.9 if builtins.id(e) in ran else 1)
  for p in shapes:
   # A shape may cross itself, so cut it by walking along it.
   L=np.r_[0,np.hypot(*np.diff(p,axis=0).T).cumsum()];S=np.unique(np.r_[L,np.arange(0,L[-1],15)]);q=np.column_stack([np.interp(S,L,p[:,k]) for k in(0,1)])
   ok=np.flatnonzero(sh.contains_xy(C,q));parts=np.split(ok,np.flatnonzero(np.diff(ok)>1)+1);m=max(parts,key=len);c=q[m[0]:m[-1]+1]
   cutoff.append([m[0]>0,m[-1]<len(q)-1]);legs.append(c)
  rev=lambda i:(i+g.n)%(2*g.n);against=lambda run:ran.update(builtins.id(g.e[rev(i)]) for i in run) if mode in'RS' else None
  if id=='PAO-LAN':against(g.route(legs[1],bad=cost,**kw)[0]) # outbound owns the north side at Overbrook
  one,f,x=g.route(legs[0],bad=cost,**kw);against(one);print(id,'reach',round(f,3),'off',round(x),end=' ')
  two,f2,x2=g.route(legs[1],bad=cost,**kw);join=[]
  def dead(a,b):
   """Join the end of one direction to the start of the next through a real loop, or say that trains turn back."""
   k=g.link(a[-1],b[0])
   if k is not None:return k
   # Both directions already hold a piece of the loop.
   tail=[i for i in range(max(0,len(a)-90),len(a)) if a[i]==b[0]]
   if tail:del a[tail[0]:];return []
   if mode!='T':return 'turn'
   la=np.cumsum([0]+[g.len[i] for i in a[::-1]]);lb=np.cumsum([0]+[g.len[i] for i in b])
   for w in(40,80,120,180,240):
    i=int(np.searchsorted(la,w));j=int(np.searchsorted(lb,w));k=g.link(a[-1-i],b[j],most=500)
    if k is not None:
     del a[len(a)-i:];del b[:j];return k
   return 'turn'
  far='off' if cutoff[0][1] else dead(one,two);near='off' if cutoff[1][1] else dead(two,one)
  if id=='B1' and near=='turn':
   # The yard loop has two platform tracks: come round onto the one trains leave from.
   again,f2,x2=g.route(legs[1],bad=cost,start=[rev(one[-1])],goal=[one[0]],**kw)
   if again and again[-1]==one[0] and f2>.95:two=again[:-1];near=[]
  def onward(i,far=150):
   # Rails run on past the last stop: a train needs the room, and platforms reach there.
   out=[];l=0
   while l<far:
    n=[j for j in g.out[g.b[i]] if g.t[i]@g.t[j]>.9 and cost(g.e[j])<=cost(g.e[i])*1.05]
    if not n:break
    i=max(n,key=lambda j:g.t[i]@g.t[j]);out.append(int(i));l+=g.len[i]
   return out
  if (far=='turn' or near=='turn') and not(id=='B1' and near==[]):
   # A train goes back out over the track it came in on.
   s=[rev(one[-1])] if far=='turn' else None;t=[rev(one[0])] if near=='turn' else None
   back=legs[1]
   if mode=='S' and far=='turn':
    # It runs on past the last platform first: the switch to the other track may lie there.
    x=onward(one[-1]);one=one+x;s=[rev(one[-1])]
    if x:back=np.r_[g.p[g.b[x[::-1]]],back[int(np.argmin(np.hypot(*(back-g.p[g.a[x[0]]]).T))):]]
   again,f2,x2=g.route(back,bad=cost,start=s,goal=t,**kw)
   if not again or f2<.95:print('!! cannot turn',far,near,f2,end=' ')
   else:two=again
  print('back',round(f2,3),'off',round(x2),'ends',far if isinstance(far,str) else f'loop {len(far)}',near if isinstance(near,str) else f'loop {len(near)}')
  if far=='turn' and (mode!='S' or id=='B1'):x=onward(one[-1]);one=one+x;two=[rev(i) for i in x[::-1]]+two
  if near=='turn':x=onward(two[-1]);two=two+x;one=[rev(i) for i in x[::-1]]+one
  against(two);runs=[]
  if isinstance(far,list) and isinstance(near,list):runs=[dict(e=one+far+two+near,halts=[halts[0],halts[1]],split=len(one)+len(far))];ends=['ring']
  elif isinstance(far,list):runs=[dict(e=one+far+two,halts=halts,split=len(one)+len(far))];ends=[near]
  elif isinstance(near,list):runs=[dict(e=two+near+one,halts=halts[::-1],split=len(two)+len(near))];ends=[far]
  else:runs=[dict(e=one,halts=[halts[0]]),dict(e=two,halts=[halts[1]])];ends=[far,near]
  out.append(dict(id=id,name=name,art=art,mode=mode,ends=ends,runs=runs,**o))
 T=lambda r,d:(shape(r,d),stops(r,d))
 own=set()
 # Express and Ridge trains keep to the inner pair where the subway has four tracks.
 inner=lambda e:cost(e)*(1.7 if builtins.id(e) in own else 1)
 for r,name in(('B1','Broad Street Line Local'),('B3','Broad-Ridge Spur')):
  a,b=T(r,0),T(r,1)
  if r=='B1':
   # Northbound ends round the Fern Rock yard loop, as the express's path shows.
   x=T('B2',1);o=next(v for v in x[1] if v[0].startswith('Olney'))[1:];k=lambda p:int(np.argmin(np.hypot(*(p-o).T)));b=(np.r_[b[0][:k(b[0])],x[0][k(x[0]):]],b[1])
  service(r,name,'B','S',[a[0],b[0]],[a[1],b[1]],head=300 if r=='B1' else 600,cars=5 if r=='B1' else 2,to=['NRG Station' if r=='B1' else '8th-Market','Fern Rock'],cost=cost if r=='B1' else inner)
  if r=='B1':
   own|={builtins.id(G['S'].e[i]) for q in out[0]['runs'] for e in q['e'] for i in(e,(e+G['S'].n)%(2*G['S'].n))}
   # Trains keep right: under Broad Street a track with more tracks on its right than on its left is the wrong way.
   g=G['S'];mid=(g.p[g.a]+g.p[g.b])/2;near=cKDTree(mid)
   for i in np.flatnonzero([e[4]=='Broad Street Line' for e in g.e]):
    d=mid[near.query_ball_point(mid[i],15)]-mid[i];n=d@np.array([-g.t[i][1],g.t[i][0]]);n=n[(abs(d@g.t[i])<10)&(abs(n)>2.5)&(abs(n)<14)];n=np.unique(np.round(n/3))
    if (n>0).sum()>(n<0).sum():ran.add(builtins.id(g.e[i]))
 # Southbound leaves Fern Rock the way the local does, off the yard loop.
 b=T('B2',1);south=b[0][::-1];olney=next(v for v in b[1] if v[0].startswith('Olney'))[1:];near=lambda p:int(np.argmin(np.hypot(*(p-olney).T)));q=T('B1',0)[0];south=np.r_[q[:near(q)],south[near(south):]]
 service('B2','Broad Street Line Express','B','S',[south,b[0]],[b[1][::-1],b[1]],head=600,cars=5,to=['Walnut-Locust','Fern Rock'],cost=inner)
 # PATCO publishes no feed here: follow its own named track.
 W=[np.array(w[2]) for w in json.load(__import__('gzip').open(root/'raw/rails.json.gz'))['rail'] if 'PATCO' in w[1]]
 at=np.array([-457,401.]);p=[np.array([-613.,376.])];used=set()
 while True:
  c=[(np.hypot(*(q[0]-at)),i,q) for i,w in enumerate(W) if i not in used for q in(w,w[::-1])]
  c=[v for v in c if v[0]<9 and v[2][-1][0]>v[2][0][0]-40]
  if not c or at[0]>5700:break
  d,i,q=min(c,key=lambda v:(v[0]>6,-length(v[2])) );used.add(i);p+=list(q);at=q[-1]
 p=np.array(p);p=np.r_[p,[[5800,3030],[5855,3078],[5911,3124]]] if p[-1][0]<5760 else p;print('PATCO shape',length(p),p[-1])
 S=[('15-16th & Locust',-290,436),('12-13th & Locust',185,512),('9-10th & Locust',600,578),('8th-Market',854,165),('Franklin Square',1125,-292),('City Hall Camden',3625,735),('Broadway',3755,1034)]
 # The land drawn across the river ends here, so trains run on out of sight.
 C=C.union(sh.LineString(p[(p[:,0]<5330)|(p[:,1]<1500)]).buffer(150))
 # Over the bridge the two tracks run 35 m apart, either side of the roadway: eastbound takes the south one.
 sides=[]
 for w in W:
  w=w if w[-1][0]>w[0][0] else w[::-1];k=(w[:,0]>1385)&(w[:,0]<3545)
  if k.sum()>4 and np.ptp(w[k,0])>1900:sides.append(w)
 mid=lambda w:w[np.argmin(abs(w[:,0]-2300)),1];sides.sort(key=mid);north,south=sides[0],sides[-1];print('PATCO over the bridge',len(sides))
 near=lambda v:int(np.argmin(np.hypot(*(p-v).T)));over=lambda w:np.r_[p[:near(w[0])],w,p[near(w[-1])+1:]]
 service('PATCO','PATCO Speedline','P','S',[over(south),over(north)[::-1]],[S,[(n,x,-366 if n=='Franklin Square' else z) for n,x,z in S[::-1]]],head=480,cars=4,to=['Lindenwold','15-16th & Locust'])
 names=dict(T1='Lancaster Avenue',T2='Baltimore Avenue',T3='Chester Avenue',T4='Woodland Avenue',T5='Elmwood Avenue',G1='Girard Avenue')
 for r,name in names.items():
  a,b=T(r,0),T(r,1)
  if r=='G1':
   # The feed's runs detour to the Delaware Avenue loop, but no track turns there from the east.
   a,b=[(p[~((abs(p[:,0]-2500)<45)&(p[:,1]>-1810))],[v for v in h if not(abs(v[1]-2500)<45 and v[2]>-1780)]) for p,h in(a,b)]
  service(r,name,'T' if r[0]=='T' else 'G','T',[a[0],b[0]],[a[1],b[1]],head=600,cars=1,to=[a[1][-1][0],b[1][-1][0]])
 for a,b in RAIL:
  i=INBOUND[a];ins,ino=T(a,i);ous,ouo=T(a,1-i)
  if b:
   j=INBOUND[b];bi,bis=T(b,j);bo,bos=T(b,1-j)
   there=np.r_[cut(ins,SUB,True),cut(bo,SUB,False)];back=np.r_[cut(bi,SUB,True),cut(ous,SUB,False)]
   upto=lambda s:s[:[k for k,v in enumerate(s) if v[0]=='Suburban Station'][0]+1]
   after=lambda s:s[[k for k,v in enumerate(s) if v[0]=='Suburban Station'][0]+1:]
   H=[upto(ino)+after(bos),upto(bis)+after(ouo)]
  else:there,back,H=cut(ins,SUB,True),cut(ous,SUB,False),[ino,ouo]
  service(a+('-'+b if b else ''),' / '.join(feed[k].get('n',k) if isinstance(feed[k].get('n',k),str) else k for k in(a,b) if k),'R','R',[there,back],H,head=1200,cars=3 if a!='CYN' else 2,to=[H[0][-1][0],H[1][-1][0]])
 json.dump(out,open(scratch/'services.json','w'),default=int)
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
