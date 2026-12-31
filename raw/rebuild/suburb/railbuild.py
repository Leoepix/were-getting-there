"""Railways past the city line, part 3: map/suburb/rails.bin.

    python railroute.py; python railheight.py; python railbuild.py; SUBURB=1 node ../phases.cjs

Same schema as map/rails.bin, joined to it by js/suburb-rail.js. Station
shapes, wire poles and stop matching are the city's own code (../stations.py,
../railpack.py, ../halts.py) looking at the suburbs' land."""
from railheight import *
import types
for k in('laspy','pyproj'):
 try:__import__(k)
 except ImportError:sys.modules[k]=types.ModuleType(k)           # only the city's laser scan scripts need them
import halts,stations,railpack,el
from halts import run_stops
MODE=dict(R='R',T='T',M='S')
GROUND,BRIDGE,STREET,SHELL,CUT=0,1,2,3,4;WIRE,FILL,OWN=1,2,4
LOOK=dict(PRR=dict(style='victorian',roof='#54483f',post='#2f4d3d',fence='#3d5146'),RDG=dict(style='victorian',roof='#5b4a42',post='#6b2e2a',fence='#4b4038'),NEW=dict(style='modern',roof='#a7b0b4',post='#7c878c',fence='#6f7b80'),M=dict(style='plain',roof='#6b4a8a',post='#5b5f66',fence='#59666a'),D=dict(style='plain',roof='#5c4a44',post='#5b4a44',fence='#59666a'))
# Extra seconds a train stands at a stop: small stations are quick; the trolleys wait at 69th Street, not on the single track at their far ends.
WAIT=dict(D1=570,D2=370)
ROOFED=False                                       # PATCO's tunnels have a roof; M1 has none worth the name
HIGH={'Ardmore','Villanova','Radnor','Secane','Primos','Elwyn','Conshohocken','Norristown Transit Center','Fort Washington','Cornwells Heights'}
PENN={'PAO','MED','WIL','TRE','CYN'}
def land1(x,z):return float(ground([(x,z)])[0])
_land={}
def terrain(x,z):
 k=(round(x,2),round(z,2))
 if k not in _land:_land[k]=land1(*k)
 return _land[k]
class Road:
 """Street surface, from the lines the suburbs are drawn from."""
 def __init__(s,net):
  from net import CLASS
  s.rows=[r for r in net['rows'] if not r[4]];s.L=np.array([sh.LineString(r[2]) for r in s.rows]);s.tree=sh.STRtree(s.L);s.w=np.array([HALFROAD[CLASS.get(r[0],1)] for r in s.rows]);s.up=np.array([bool(r[3]) for r in s.rows]);s.seen={};s.city=stations.Street()
 def paved(s,x,z):
  k=(round(x,1),round(z,1))
  if k not in s.seen:q=s.tree.query(sh.Point(x,z),'dwithin',7);s.seen[k]=bool(len(q)) and any(s.L[i].distance(sh.Point(x,z))<s.w[i] for i in q) or s.city.paved(x,z)
  return s.seen[k]
 def along(s,x,z,t):
  """A street under a car's track, running the same way: (yes, on a bridge)."""
  p=sh.Point(x,z)
  for i in s.tree.query(p,'dwithin',7):
   g=s.L[i]
   if g.distance(p)<s.w[i]:
    q=g.project(p);a,b=sh.get_coordinates(g.interpolate([max(0,q-3),min(g.length,q+3)]));v=b-a
    if abs(v@t)>.8*np.hypot(*v):return True,bool(s.up[i])
  return False,False
class World(stations.World):
 def __init__(s,X,use,G,under,road,B):
  super().__init__(X,use,G,under);s.street=road;s.B=B;s.BT=sh.STRtree([b[0] for b in B]);s.high={}
 def near(s,g,d=0):return super().near(g,d)+[s.B[i] for i in s.BT.query(g,'dwithin',d)]
 def ground(s,x,z):
  h=terrain(x,z);u,v=math.floor(x/4),math.floor(z/4);a,b=x/4-u,z/4-v
  def c(i,j):y=s.low.get((u+i,v+j));t=terrain((u+i)*4,(v+j)*4);return y if y is not None and t-9<y<t+4 else t
  return c(0,0)*(1-a-b)+c(1,0)*a+c(0,1)*b if a+b<=1 else c(1,1)*(a+b-1)+c(1,0)*(1-b)+c(0,1)*(1-a)
def houses(zone):
 t=table('building',['geometry','height','num_floors']) if 'height' in __import__('pyarrow.parquet').parquet.read_schema(SRC/'building.parquet').names else table('building',['geometry']);G=shapes('b',t);sh.prepare(zone);k=np.flatnonzero(sh.intersects(zone,G));h=t['height'].to_pylist() if 'height' in t.schema.names else [None]*len(G);out=[]
 for i in k:
  for g in sh.get_parts(sh.make_valid(G[i])):
   if g.geom_type=='Polygon' and g.area>3:out.append((g,h[i] or 7.,None,[]))
 return out
def main():
 D=pickle.load(open(RAIL/'net.pkl','rb'));net=pickle.load(open(WORK/'net.pkl','rb'));G={MODE[m]:g for m,g in D['G'].items()};N={MODE[m]:v for m,v in D['net'].items()};road=Road(net);runs=D['runs']
 for v in N.values():v['xyz']=v['X'];v['under']=v['tu']&(v['gy']-v['X'][:,1]>4.2)
 # ---- the city's modules see the suburbs from here on
 import pyarrow.compute as pc
 t=table('infrastructure');t=t.filter(pc.equal(t['class'],'platform'));PL=[]
 for r,g in zip(t.drop(['geometry']).to_pylist(),shapes('i',t)):
  tags=dict(r['source_tags'] or [])
  if tags.get('bus')!='yes' and tags.get('highway')!='bus_stop' and g.length>8 and land().union(town()).intersects(g):PL.append(((r['names'] or {}).get('primary') or '',g,r.get('level') or 0))
 halts.PLAT=stations.PLAT=PL;ALL=halts.TREE=sh.STRtree([p[1] for p in PL]);NONE=sh.STRtree([sh.Point(9e6,9e6)]);stations.terrain=railpack.terrain=terrain;stations.HOUSE={}
 lines_of={}
 def facts(mode,name,lines=()):
  L=set(lines)|lines_of.get((mode,name),set());f=dict(LOOK['NEW' if name in HIGH else 'M' if mode=='S' else 'D' if mode=='T' else 'PRR' if L&PENN else 'RDG']);f['canopy']=.3 if mode=='R' else .2
  q=name.replace(' South','').replace('Av','Avenue') if mode=='S' else name.replace(' Av','').replace('/Sharon Hill','').replace('69th St TC West Trolley Platform','69th St Transit Center') if mode=='T' else name
  if q!=name:f['label']=q
  return f
 def scanned(mode,name,x,z):
  if mode=='S':return dict(high=1,up=None,roof=None,pad=[],shed=[])
  if mode=='T':return dict(high=0,up=None,roof=[],pad=[],shed=[])
  hi=name in HIGH;return dict(high=int(hi),up=None,roof=[],pad=[] if hi else [[2.,10.]],shed=[])
 stations.facts=facts;stations.scanned=scanned
 # ---- which run stops where
 SV={s['id']:s for s in bin()['services']};todo=[]
 for r in runs:
  m=MODE[r['m']];g=G[m];line=r['line']
  if r['v'] is None:a,b=stops(line,True),stops(line,False)
  else:
   have={q[0] for x in SV[r['id']]['runs'] for q in x['st'] if q[2]>=0};a,b=stops(line,True),stops(line,False);sel=lambda c,e:[q for q in c if q[0] not in have and sh.LineString(g.p[nodes(g,e)]).distance(sh.Point(q[1:]))<(60 if m=='T' else 150)];a,b=sel(a,r['out']),sel(b,r['back'])
   if m=='T':A,B=(({n for n,*_ in feed[line]['d'][d]['st']}) for d in'10');a=[q for q in [(n,x/.3,z/.3) for n,x,z in feed[line]['d']['1']['st']] if q in sel([q],r['out'])];b=[q for q in [(n,x/.3,z/.3) for n,x,z in feed[line]['d']['0']['st']] if q in sel([q],r['back'])]
  if line=='CYN':a,b=[q for q in a if q[0]=='Cynwyd'],[q for q in b if q[0]=='Cynwyd']
  for way,e,h in(('out',r['out'],a),('back',r['back'],b)):
   for q in h:lines_of.setdefault((m,q[0].split(' - ')[0]),set()).add(line)
   todo.append((r,way,dict(e=e,halts=[h])))
 zone=sh.union_all([sh.Point(q[1:]).buffer(230) for _,_,t in todo for q in t['halts'][0]]);B=houses(zone);w=World({m:N[m]['xyz'] for m in N},{m:N[m]['use'] for m in N},G,{m:N[m]['under'] for m in N},road,B);print(len(B),'houses near stations',flush=True)
 ST=[];H={}
 trees={m:cKDTree(N[m]['xyz'][:,[0,2]]) for m in N}
 near=lambda m:lambda p,r:[(X[i,0],X[i,2],X[i,1]) for X in[N[m]['xyz']] for i in trees[m].query_ball_point(p,r) if N[m]['use'][i]]
 for r,way,t in todo:
  m=MODE[r['m']];g=G[m];X=N[m]['xyz'];halts.TREE=NONE if r['line'] in('T3','T4') else ALL;nd,P,L,at=run_stops(g,t,X[:,[0,2]]);Y=X[nd,1];out=H[r['line'],way]=[];got=[q[0] for q in at];lost=[q[0] for q in t['halts'][0] if q[0] not in got]
  if lost:print('!! not found',r['line'],way,lost)
  pins={q[0]:np.array(q[1:]) for q in t['halts'][0]}
  for name,q,p in at:
   # A mapped platform far from the stop's own pin is some other stop's.
   d=np.hypot(*(P-pins[name]).T)
   if p and m!='R' and np.hypot(*(np.array([np.interp(q,L,P[:,k]) for k in(0,1)])-pins[name]))>d.min()+75:k=int(d.argmin());p=None;q=float(L[k]);print('   own spot',r['line'],name)
   nm=name.split(' - ')[0];row=[name,q,None,0];out.append(row)
   if m=='T' and p is None:
    k=int(np.clip(np.searchsorted(L,q),1,len(L)-1));u=P[k]-P[k-1]
    if r['line'] in('T3','T4') or road.along(*P[k],u/max(1e-6,np.hypot(*u)))[0]:continue
   if p is None:hf=(60 if m=='R' else 17);a,b,gs,k=q-hf,q+hf,1,None
   else:
    a,b,gs,k=p[1],p[2],1 if p[3]>0 else -1,p[0];least=80 if m=='R' else 34 if m=='S' else 18
    if b-a<least:c=(a+b)/2;a,b=c-least/2,c+least/2
   a,b=max(a,2),min(b,L[-1]-2);row[1]=(a+b)/2;row[3]=gs;W=stations.Line(P,Y,L,a,b);y=float(np.median(W.y));mid=len(W.p)//2
   st=next((v for v in ST if v.mode==m and v.name==nm and abs(v.y-y)<4 and sh.LineString(W.p).distance(v.zone)<60),None)
   if st is None:st=stations.Station(w,m,nm,y,False);st.zone=sh.LineString(W.p).buffer(5);ST.append(st)
   st.zone=st.zone.union(sh.LineString(W.p).buffer(5));st.lines.add(r['line']);row[2]=st
   if any(sh.Point(W.p[mid]+W.n[mid]*gs*(stations.EDGE[m]+.6)).within(q2['poly'].buffer(.3)) for q2 in st.plats):continue
   new=st.platform(W,gs,a,b,k,near(m),abs(p[3]) if p else 0);st.plats.pop();row[3]=new['g']
   if any(q2['poly'].intersection(new['poly']).area>.4*min(q2['poly'].area,new['poly'].area) for q2 in st.plats):continue
   st.plats.append(new)
 if '-v' in sys.argv:[print(k,[(q[0],round(q[1]),st_(q)) for q in v]) for st_ in [lambda q:'street' if q[2] is None else len(q[2].plats)] for k,v in H.items()]
 bad=0
 for st in ST:
  st.others=ST;st.fact=facts(st.mode,st.name,st.lines)
  try:stations.open_air(st)
  except Exception as e:st.note.append('ERR '+repr(e))
  if st.note and any('no way' in n or 'ERR' in n for n in st.note):bad+=1;print('  ',st.mode,st.name,len(st.plats),st.note)
 w.stairs=[(stations.foot(q[1:4:2],(q[4],q[6]),q[7]),q) for st in ST for q in st.S];print(len(ST),'stations,',bad,'with trouble',flush=True)
 # ---- tracks
 plats=[(p['poly'],st) for st in ST for p in st.plats];pt=sh.STRtree([p[0] for p in plats]);tracks=[];piers=[];poles=[];km=defaultdict(float);KS={}
 part={'R':'R','T':'T','S':'T'}
 for m in part:
  tree=lambda L:(sh.STRtree([sh.LineString([a[[0,2]],b[[0,2]]]) for a,b in L]),L);KS[m]=[tree([(a,b) for mm,a,b in segments(part[m]) if gives(a,b)==q]) for q in(False,True)]
 ends=[];  # loose ends the city leaves
 for m in 'RT':
  c=defaultdict(int);gone=set()
  for mm,a,b in segments(m):
   for v in(a,b):
    if gives(a,b):gone.add(tuple(v))
    else:c[tuple(v)]+=1
  ends+=[(m,np.array(v)) for v in c if v in gone]
 print(len(ends),'loose ends of city track');DK=[(sh.LineString(p[:,:2]),p) for _,p,_ in net['decks']];DT=sh.STRtree([d[0] for d in DK]);lost=defaultdict(int);inland=land().buffer(3);sh.prepare(inland);step=0
 for m,g in G.items():
  v=N[m];X=v['xyz'];gy=ground(X[:,[0,2]]);live=v['live'];A,B_=g.a[:g.n],g.b[:g.n];mid=(X[A]+X[B_])/2;tt=(X[B_]-X[A])[:,[0,2]];ln=np.hypot(*tt.T);tt=tt/np.maximum(ln,1e-6)[:,None]
  mine=v['use'][A]&v['use'][B_]&(ln>.02);mz=mid[:,[0,2]]
  def beside(k):
   q,j=KS[m][k][0].query(sh.points(mz),predicate='dwithin',distance=.7);o=np.zeros(g.n,bool)
   for i,n_ in zip(q,j):
    a,b=KS[m][k][1][n_];u=(b-a)[[0,2]]
    if abs(u@tt[i])>.95*np.hypot(*u):o[i]=True
   return o
  mine&=(sh.contains_xy(inland,mz)&~sh.contains_xy(town(),mz)|beside(1))&~beside(0)
  for i in range(g.n):
   if mine[i] and g.e[i][5]=='unknown' and i not in live:mine[i]=False
  if True:
   E=np.flatnonzero(mine);tr=cKDTree(X[:,[0,2]]);touch=defaultdict(set)
   # Close the joint: our first node past the city's last point moves onto it.
   for i in E:touch[A[i]].add(i);touch[B_[i]].add(i)
   for mm,e in ends:
    if mm!=part[m]:continue
    c=[k for k in tr.query_ball_point(e[[0,2]],10) if 0<len(touch[k])<2];k=min(c,key=lambda k:np.hypot(*(X[k]-e)[[0,2]]),default=None)
    if k is None:lost[mm,tuple(e)]+=1;continue
    step=max(step,abs(X[k,1]-e[1]))
    if abs(X[k,1]-e[1])>.3:print('   step',e.round(1),X[k].round(1),m)
    X[k]=e
   mid=(X[A]+X[B_])/2
  nn=np.column_stack([-tt[:,1],tt[:,0]]);kind=np.zeros(g.n,int);own=np.zeros(g.n,bool);far=v['br'].copy();
  brt=cKDTree(X[v['br']&v['use']][:,[0,2]]) if (v['br']&v['use']).any() else None;E=np.flatnonzero(mine)
  side=np.max([ground(mid[E][:,[0,2]]+nn[E]*o) for o in(-1.7,0,1.7)],axis=0);low=np.min([ground(mid[E][:,[0,2]]+nn[E]*o) for o in(-1.7,0,1.7)],axis=0)
  for i,top,bot in zip(E,side,low):
   x,y,z=mid[i];f=g.e[i][2]
   if m=='T' and not(i in live and f=='b'):
    on,up=road.along(x,z,tt[i])
    if on or i in v['cross']:kind[i]=STREET;continue
   if f=='t' and top>y+3.6:kind[i]=SHELL if m!='S' or ROOFED else CUT;continue
   if ROOFED and f=='' and bot>y+4.6:kind[i]=SHELL;continue           # a street bridge over the cut, solid in the survey
   if f in('b','c') and y>bot+.8:
    kind[i]=BRIDGE;own[i]=True;continue
   if i in v['cross'] and abs(top-y)<.5:kind[i]=STREET;continue
   if brt is not None and y>bot+1.2 and brt.query((x,z),distance_upper_bound=16)[0]<16 or y>bot+7:kind[i]=BRIDGE;own[i]=True;continue
   if top>y+3.4:kind[i]=CUT
  # A car's track on a road bridge rests on that deck.
  if m=='T':
   for i in E[kind[E]==BRIDGE]:
    on,up=road.along(mid[i,0],mid[i,2],tt[i])
    if on and up:own[i]=False
  touch=defaultdict(list)
  for i in E:touch[A[i]].append(i);touch[B_[i]].append(i)
  for _ in range(3):
   for i in E:
    r=[kind[q] for e in(A[i],B_[i]) for q in touch[e] if q!=i and abs(tt[q]@tt[i])>.9]
    if len(r)>1 and len(set(r))==1 and r[0]!=kind[i] and {r[0],kind[i]}<={GROUND,STREET,CUT} and i not in v['cross']:kind[i]=r[0]
  flag=np.array([(WIRE if m!='S' and i in live else 0)|(OWN if own[i] else 0)|(FILL if kind[i]==GROUND else 0) for i in range(g.n)]);done=np.zeros(g.n,bool);done[~mine]=True;v['kind']=kind;v['mine']=mine
  def grow(k,e):
   o=[]
   while True:
    r=[q for q in touch[e] if not done[q] and kind[q]==kind[k] and flag[q]==flag[k]]
    if len(touch[e])!=2 or len(r)!=1:return o
    q=r[0];done[q]=True;f=A[q]==e;o.append((q,f));e=B_[q] if f else A[q];k=q
  for k0 in E:
   if done[k0]:continue
   done[k0]=True;fw=grow(k0,B_[k0]);bw=grow(k0,A[k0]);ch=[(q,not f) for q,f in bw[::-1]]+[(k0,True)]+fw
   P=np.array([X[A[q] if f else B_[q]] for q,f in ch]+[X[B_[ch[-1][0]] if ch[-1][1] else A[ch[-1][0]]]]);K=int(kind[k0]);P=P[railpack.thin(P,.05)];km[m,K]+=np.hypot(*np.diff(P[:,[0,2]],axis=0).T).sum()
   Q=np.round(P*100).astype(int);tracks.append([m,K,np.vstack([Q[:1],np.diff(Q,axis=0)]).ravel().tolist(),0,int(flag[k0])])
   if K==BRIDGE and flag[k0]&OWN:
    L=np.r_[0,np.hypot(*np.diff(P[:,[0,2]],axis=0).T).cumsum()]
    for q in np.arange(9,L[-1]-4,22):
     c=np.array([np.interp(q,L,P[:,i]) for i in range(3)]);j=min(len(P)-2,int(np.searchsorted(L,q,'right')-1));u=(P[j+1]-P[j])[[0,2]];u=u/max(1e-6,np.hypot(*u))
     for off in(0,3,-3,6,-6,9,-9):
      x,z=c[[0,2]]+u*off;gr=terrain(x,z)
      if c[1]-gr<3.2 or road.paved(x,z) or w.near(sh.Point(x,z),.6) or w.rail(x,z,2.6,-99,c[1]-2):continue
      piers.append([round(float(x),2),round(float(c[1]),2),round(float(z),2),round(float(gr),2),round(math.atan2(-u[1],u[0]),3)]);break
  if m!='S':
   S=[dict(mode=m,runs=[dict(e=[int(i) for i in part])]) for r in runs if MODE[r['m']]==m for way in('out','back') for part in stretch(r[way],mine,g.n)];ix=np.flatnonzero(v['use'][A]&v['use'][B_]);railpack.wires(m,g,X,v['under'],S,cKDTree(mid[ix][:,[0,2]]),mid[ix],tt[ix],nn[ix],kind[ix],w,road,pt,poles)
 print({f'{a}{b}':round(q/1000,1) for (a,b),q in sorted(km.items())},'km;',len(tracks),'chains',sum(len(t[2])//3 for t in tracks),'points',len(piers),'piers',len(poles),'poles; largest step at the line',round(step,3))
 for (m,e),k in lost.items():
  if k>(m=='T'):print('  no track of ours at',m,np.round(e))
 # ---- stations and services
 out=[];omit=set()
 for i,st in enumerate(ST):
  st.i=i;c=np.mean([p['poly'].centroid.coords[0] for p in st.plats],axis=0);P=[]
  for p in st.plats:
   k=range(0,len(p['L'].s),2);L=p['L'];cen=[float(stations.EDGE[st.mode]/2+p['far'][j]/2)*p['g'] for j in k]
   P.append(dict(roof=p['roof'] or [],shed=p['shed'],pad=[round(float(q),1) for q in p.get('raised',[])],isl=int(p['isl']),up=p['up'],g=p['g'],c=[[round(float(q),2) for q in(*L.at(L.s[j],o),st.height(p,*L.at(L.s[j],o)))] for j,o in zip(k,cen)],w=[round(float(p['far'][j]-stations.EDGE[st.mode]),2) for j in k]))
   if town().intersects(p['poly']):omit|={fid for poly,h,fid,_ in stations.World.near(w,p['whole'],0) if poly.intersection(p['whole']).area>.45*poly.area}
   if not P[-1]['roof']:P[-1]['roof']=None if st.mode=='S' else []
  out.append(dict(n=st.name,m=st.mode,l=sorted(st.lines),u=0,c=[round(float(q),2) for q in c],y=round(st.y,2),mezz=None,F=st.F,S=st.S,W=st.W,E=st.E,C=st.C,P=P,fact=st.fact))
 def track(m,e,rows,cut=None,split=None):
  """One run as cm steps with its stops; cut: begin (or end) on the city's own point."""
  n=nodes(G[m],e);P=N[m]['xyz'][n];L0=np.r_[0,np.hypot(*np.diff(P[:,[0,2]],axis=0).T).cumsum()];keep=railpack.thin(P,.04);L=np.r_[0,np.hypot(*np.diff(P[keep][:,[0,2]],axis=0).T).cumsum()];to=lambda q:float(np.interp(np.interp(q,L0,L0),L0[keep],L));Q=np.round(P[keep]*100).astype(int)
  return dict(p=np.vstack([Q[:1],np.diff(Q,axis=0)]).ravel().tolist(),st=[[name,round(to(q),2),st.i if st else -1,int(sd)]+([-12] if m=='R' else []) for name,q,st,sd in rows]),L0,to
 ext=[];sv=[]
 for r in runs:
  m=MODE[r['m']];g=G[m];line=r['line']
  if r['v'] is None:
   if line=='M1':
    a,_,_=track(m,r['out'],H[line,'out']);b,_,_=track(m,r['back'],H[line,'back']);sv.append(dict(id='M1',name='Norristown High Speed Line',art='N',mode='S',ends=['turn','turn'],head=900,cars=1,to=['Norristown','69th St'],runs=[dict(a,split=None),dict(b,split=None)]))
   else:
    e=r['back']+r['loop']+r['out'];lb=float(np.hypot(*np.diff(N[m]['xyz'][nodes(g,r['back']+r['loop'])][:,[0,2]],axis=0).T).sum());rows=H[line,'back']+[[q[0],q[1]+lb,*q[2:]] for q in H[line,'out']];a,_,to=track(m,e,rows);a['split']=round(to(lb),1);[q.append(WAIT[line]) for q in a['st'] if q[2]>=0 and q[0][:4]=='69th'];t=stops(line,True)[-1][0]
    sv.append(dict(id=line,name='Media Line' if line=='D1' else 'Sharon Hill Line',art='K',mode='T',ends=['turn'],head=1200,cars=1,to=['69th St',{'D1':'Media','D2':'Sharon Hill'}[line]],runs=[a]))
   continue
  city_=SV[r['id']];two=len(city_['runs'])>1;tail=LINES[line][1]
  for way,k in(('out',0),('back',1)):
   run=(0 if (way=='out')==(tail==0) else 1) if two else 0;v=np.array(r['v'][k]);a,_,_=track(m,r[way],H[line,way]);ext.append(dict(id=r['id'],line=line,run=run,end=int(way=='out'),v=[round(float(q),2) for q in v],**a))
 real=dict(NOR='Norristown',WAR='Warminster',LAN='Doylestown',WTR='West Trenton',WIL='Newark',MED='Wawa',PAO='Thorndale',TRE='Trenton',CYN='Cynwyd',T3='Darby Transit Center',T4='Darby Transit Center')
 data=dict(drop=sorted(drops()),tracks=tracks,piers=piers,poles=poles,stations=out,services=sv,ext=ext,to=real,turn=[r['line'] for r in runs if r['v'] is not None and not r['off']],dig=[[round(float(q),2) for q in d[:6]] for d in D['digs']],omit=sorted(omit),el=el.make())
 from graph import pack
 pack(dest/'rails.bin',data);print((dest/'rails.bin').stat().st_size//1024,'KB',{k:len(zlib.compress(json.dumps(v,separators=(',',':')).encode()))//1024 for k,v in data.items()});pickle.dump(dict(kind={m:v['kind'] for m,v in N.items()},mine={m:v['mine'] for m,v in N.items()}),open(RAIL/'kinds.pkl','wb'))
 if not ROOFED:import patco;patco.add()                              # the file starts empty of PATCO
def stretch(e,mine,n):
 """Runs of a path over our own track."""
 out=[];cur=[]
 for i in e:
  if mine[i%n]:cur.append(i)
  elif cur:out.append(cur);cur=[]
 return out+[cur] if cur else out
if __name__=='__main__':main()
