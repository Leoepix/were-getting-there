"""Railways past the city line, part 1: the tracks and which ones each service runs on.

    python railroute.py        writes RAIL/graph.pkl

The graph and the route finder are the city's (../railgraph.py). The city's own
trains and tracks come from map/rails.bin and are not changed: a run is picked
up where it leaves the city's tiles and carried on from there."""
from common import *
import gzip,pickle
from collections import defaultdict
sys.path.append(str(root/'raw/rebuild'))
import railgraph,railgraph as rg
RAIL=Path('/root/railwork');railgraph.root=RAIL
CLASSES=dict(R=('standard_gauge','unknown'),T=('tram',),M=('nhsl',))
feed=json.load(open(root/'raw/gtfs8.json'))
# Stops the feed's one listed trip leaves out, from the mapped platforms (metres).
MORE=dict(WAR=[('Ardsley',889,-17948),('Roslyn',2488,-18685),('Crestmont',3837,-20067),('Willow Grove',4212,-21250)])
def city_box(i,j):return sh.box(i*128,j*128,i*128+128,j*128+128)
@lru_cache
def town():g=sh.union_all([city_box(i,j) for i,j in city()]);sh.prepare(g);return g
@lru_cache
def land():
 """Every page past the line that has ground."""
 g=sh.union_all([sh.box(u*1024,v*1024,u*1024+1024,v*1024+1024) for u,v in pages()]);sh.prepare(g);return g
@lru_cache
def bin():return unpack(root/'map/rails.bin')
def points(d):return np.cumsum(np.reshape(d,(-1,3)),axis=0)/100
def segments(modes='RT'):
 """The city's track pieces: mode, ends."""
 for t in bin()['tracks']:
  if t[0] in modes:
   p=points(t[2])
   for a,b in zip(p,p[1:]):yield t[0],a,b
@lru_cache
def drops():
 """Tiles past the line where the city's track gives way to ours: not beside a city platform, nor where a run comes back into the city."""
 S=[(p[0],p[1]) for s in bin()['stations'] for q in s['P'] for p in q['c']];tree=sh.STRtree(sh.points(np.array(S)));out=set();P=set(pages());near=set()
 cell=lambda a,b:(math.floor((a[0]+b[0])/256),math.floor((a[2]+b[2])/256))
 for m,a,b in segments():
  c=cell(a,b)
  if c in city() or c in out or c in near:continue
  if (c[0]>>3,c[1]>>3) in P and not len(tree.query(city_box(*c),predicate='dwithin',distance=40)):out.add(c)
  else:near.add(c)
 for s in bin()['services']:
  for r in s['runs']:
   p=points(r['p']);c=[cell(a,b) for a,b in zip(p,p[1:])];k=[i for i,v in enumerate(c) if v not in out]
   if s['mode'] in 'RT':out-=set(c[k[0]:k[-1]+1])
 return out
def gives(a,b):return (math.floor((a[0]+b[0])/256),math.floor((a[2]+b[2])/256)) in drops()
def fetch():
 """segment.parquet in the form railgraph.py reads."""
 import pyarrow.compute as pc
 t=table('segment');t=t.filter(pc.equal(t['subtype'],'rail'));G=shapes('segment',t);near=land().union(town()).buffer(700);sh.prepare(near);core=town().buffer(-900);sh.prepare(core)
 m1=sh.LineString(np.reshape(feed['M1']['d']['0']['p'],(-1,2))/.3).buffer(130);ids={};out=[]
 spans=lambda rules,key:[[r['between'] or [0,1],r[key]] for r in rules or []]
 for r,g in zip(t.drop(['geometry']).to_pylist(),G):
  flags=spans(r['rail_flags'],'values');every={v for _,f in flags for v in f}
  if every&{'is_abandoned','is_disused','is_razed'} or r['class'] in('funicular','narrow_gauge','subway','monorail') or not near.intersects(g) or core.contains(g):continue
  name=(r['names'] or {}).get('primary') or '';c=r['class']
  if c=='light_rail':c='nhsl' if m1.contains(g) or name.startswith('Norristown') else 'tram' if g.centroid.x<-6000 else 'standard_gauge'
  join=[[round(q['at'],6),ids.setdefault(q['connector_id'],len(ids))] for q in r['connectors'] or []]
  out.append([c,name,np.round(sh.get_coordinates(g),2).tolist(),join,flags,spans(r['level_rules'],'value')])
 (RAIL/'raw').mkdir(parents=True,exist_ok=True)
 with gzip.open(RAIL/'raw/rails.json.gz','wt') as f:json.dump(dict(rail=out),f)
 print(len(out),'tracks')
INBOUND='AIR CHE CHW CYN FOX LAN MED NOR PAO TRE WAR WIL WTR M1'.split()
def shape(r,d):
 p=np.reshape(feed[r]['d'][str(d)]['p'],(-1,2))/.3;p=p[np.r_[True,np.hypot(*np.diff(p,axis=0).T)>.5]]
 while r in INBOUND:
  t=np.diff(p,axis=0);t/=np.hypot(*t.T)[:,None];k=np.flatnonzero((t[1:]*t[:-1]).sum(1)<-.8)
  if not len(k):return p
  p=np.delete(p,k[0]+1,0);p=p[np.r_[True,np.hypot(*np.diff(p,axis=0).T)>.5]]
 return p
def stops(r,out):
 """Stops of a line past the city in running order, away from the city if out."""
 best=max((feed[r]['d'][k]['st'] for k in'01'),key=len);c=[(n,x/.3,z/.3) for n,x,z in best if 'not a stop' not in n and 'Employee' not in n]+MORE.get(r,[]);hub=np.array([-1543,-466]);p=shape(r,0);L=sh.LineString(p);s=[L.project(sh.Point(v[1:])) for v in c]
 c=[v for _,v in sorted(zip(s,c),key=lambda v:v[0])];away=np.hypot(*(p[-1]-hub))>np.hypot(*(p[0]-hub));return c if away==out else c[::-1]
# feed line: the city run that carries it, and which end of that run leaves
LINES=dict(NOR=('WIL-NOR',0),WIL=('WIL-NOR',1),WAR=('AIR-WAR',0),LAN=('PAO-LAN',0),PAO=('PAO-LAN',1),WTR=('MED-WTR',0),MED=('MED-WTR',1),TRE=('TRE-CHE',1),CYN=('CYN',1),T3=('T3',0),T4=('T4',0))
FREIGHT=('Trenton Subdivision','Delair','Harrisburg','Morrisville','Philadelphia Subdivision','Subdivision')
cost=lambda e:2.6 if any(k in e[4] for k in FREIGHT) else 1.7 if any(k in e[4] for k in('Industrial','Secondary','Yard','Siding','Wye','Connect')) else 1.
KW=dict(R=dict(lead=450,reach=75),T=dict(bend=.15,free=6,lead=140,reach=95,slack=40,along=.1),M=dict(lead=450,reach=45,bend=.5))
def join(g,a,b):
 """A curve the map lacks, from the node nearest a to the node nearest b: ((x,z),(way it heads))."""
 (A,ta),(B,tb)=[(int(np.hypot(*(g.p-q).T).argmin()),np.array(t)/np.hypot(*t)) for q,t in(a,b)];P,Q=g.p[A],g.p[B];l=np.hypot(*(Q-P))*.45;f=np.linspace(0,1,9)[:,None]
 c=(1-f)**3*P+3*f*(1-f)**2*(P+ta*l)+3*f*f*(1-f)*(Q-tb*l)+f**3*Q;ids=[A,*range(len(g.p),len(g.p)+7),B];g.p=np.vstack([g.p,c[1:-1]]);E=g.e[:g.n]+[(i,j,'',0,'joined','tram',-1) for i,j in zip(ids,ids[1:])]
 g.e=E+[(j,i,*r) for i,j,*r in E];g.n=len(E);k=g.n-8;g.left=np.r_[g.left[:k],np.zeros(8),g.left[k:],np.zeros(8)];g.a=np.array([e[0] for e in g.e]);g.b=np.array([e[1] for e in g.e]);g.d=g.p[g.b]-g.p[g.a];g.len=np.hypot(*g.d.T);g.t=g.d/g.len[:,None];g.mid=(g.p[g.a]+g.p[g.b])/2;g.out=defaultdict(list)
 for i,v in enumerate(g.a):g.out[v].append(i)
def main():
 if not (RAIL/'raw/rails.json.gz').exists():fetch()
 G={m:rg.Rails(c,apart=.15 if m=='R' else 0.) for m,c in CLASSES.items()};ran=set();out=[]
 # Cars coming down 10th Street in Darby turn into the terminal's loop, and out of it to 9th.
 join(G['T'],((-8455,3692),(.4,.92)),((-8427,3697),(.76,-.65)));join(G['T'],((-8393,3674),(1,.05)),((-8356,3677),(.73,-.68)))
 whole=land().union(town()).buffer(1);sh.prepare(whole);SV={s['id']:s for s in bin()['services']}
 rev=lambda g,i:(i+g.n)%(2*g.n)
 def leave(run,tail):
  """The last point the city keeps of a run, and the way it heads out."""
  p=points(run['p']);p=p if tail else p[::-1];k=max(k for k in range(len(p)-1) if not gives(p[k],p[k+1]))+1
  return p[k],p[min(k+1,len(p)-1)]-p[k-1]
 def edge(g,v,t,back=False):
  """Directed edges through a point the way t heads."""
  u=np.array([t[0],t[2]]);u/=np.hypot(*u);d=np.array([v[0],v[2]]);near=np.flatnonzero(np.hypot(*(g.mid-d).T)<14);r=d-g.p[g.a[near]];f=(r*g.t[near]).sum(1);o=np.abs(r[:,0]*g.t[near][:,1]-r[:,1]*g.t[near][:,0])
  ok=(f>-1)&(f<g.len[near]+1)&(o<1.6)&((g.t[near]@u)*(-1 if back else 1)>.9);return near[ok][np.argsort(o[ok])].tolist()
 def onward(g,i,far=150):
  s=[];l=0
  while l<far:
   n=[j for j in g.out[g.b[i]] if g.t[i]@g.t[j]>.9 and cost(g.e[j])<=cost(g.e[i])*1.05]
   if not n:break
   i=max(n,key=lambda j:g.t[i]@g.t[j]);s.append(int(i));l+=g.len[i]
  return s
 def inside(p,v):
  """The part of a shape past a seam, up to the edge of the map, going out."""
  L=np.r_[0,np.hypot(*np.diff(p,axis=0).T).cumsum()];S=np.unique(np.r_[L,np.arange(0,L[-1],15)]);q=np.column_stack([np.interp(S,L,p[:,k]) for k in(0,1)]);q=q[max(0,int(np.argmin(np.hypot(*(q-[v[0],v[2]]).T)))-3):];on=sh.contains_xy(whole,q);b=len(q) if on.all() else int(np.argmin(on));return q[:b],b<len(q)
 def dead(g,a,b):
  """Join two directions through a real loop, or say that cars turn back."""
  k=g.link(a[-1],b[0])
  if k is not None:return k
  tail=[i for i in range(max(0,len(a)-90),len(a)) if a[i]==b[0]]
  if tail:del a[tail[0]:];return []
  for w in(40,80,120,180,240):
   i=int(np.searchsorted(np.cumsum([0]+[g.len[e] for e in a[::-1]]),w));j=int(np.searchsorted(np.cumsum([0]+[g.len[e] for e in b]),w));k=g.link(a[-1-i],b[j],most=500)
   if k is not None:del a[len(a)-i:];del b[:j];return k
  return 'turn'
 def pair(id,line,g,m,one,two,v,ends):
  """one: edges going out, two: edges coming in."""
  out.append(dict(id=id,line=line,m=m,out=[int(i) for i in one],back=[int(i) for i in two],v=v,off=ends))
 for line,(sid,tail) in LINES.items():
  m='T' if line in('T3','T4') else 'R';g=G[m];s=SV[sid];kw=KW[m];base=lambda e:cost(e)*(1.9 if id(e) in ran else 1)
  # runs[0] leaves at its end for side 0, at its start for side 1
  go,come=(0,0) if len(s['runs'])<2 else (0,1) if not tail else (1,0);V=leave(s['runs'][go],True);U=leave(s['runs'][come],False);far=lambda p:np.hypot(*(p[-1]-[-1543,-466]))>np.hypot(*(p[0]-[-1543,-466]));P=[shape(line,d) for d in(0,1)];P=P[::-1] if far(P[1]) else P;P=P if m=='T' else [P[0],P[0][::-1]];(q,off),(q2,_)=inside(P[0],V[0]),inside(P[1][::-1],U[0])
  a=edge(g,*V);b=edge(g,U[0],U[1],back=True);assert a and b,(line,V,U,a,b)
  one,f,x=g.route(q,bad=base,start=set(a),**kw);ran|={id(g.e[rev(g,i)]) for i in one}
  if not one:print('!!',line,V,a,g.t[a],q[:3],0);continue
  if off and f<.99:k=int(np.argmin(np.hypot(*(q2-g.p[g.b[one[-1]]]).T)));q2=q2[:k+1]
  if m=='T':
   two,f2,x2=g.route(q2[::-1],bad=base,goal=set(b),**kw);loop=dead(g,one,two)
   print(line,'reach',round(f,3),round(f2,3),'off',round(x),round(x2),'km',round(g.len[one].sum()/1000,2),round(g.len[two].sum()/1000,2),'loop',loop if loop=='turn' else len(loop),g.p[g.b[one[-1]]],g.p[g.a[two[0]]]);loop=[] if loop=='turn' else loop;pair(sid,line,g,m,one+loop,two,[V[0],U[0]],False);continue
  start=None if off else {rev(g,one[-1])};two,f2,x2=g.route(q2[::-1],bad=base,start=start,goal=set(b),**kw)
  if not off:x_=onward(g,one[-1]);one=one+x_;two=[rev(g,i) for i in x_[::-1]]+two
  ran|={id(g.e[rev(g,i)]) for i in two};km=lambda e:round(g.len[e].sum()/1000,2)
  print(line,'reach',round(f,3),round(f2,3),'off',round(x or -1),round(x2 or -1),'km',km(one),km(two),'leaves the map' if off else 'turns','bridges',sum(g.e[i][2]=='b' for i in one),'shared',len({i%g.n for i in one}&{i%g.n for i in two}),'of',len(one));pair(sid,line,g,m,one,two,[V[0],U[0]],off)
 # ---- lines that never enter the city
 for line,m in(('M1','M'),('D1','T'),('D2','T')):
  g=G[m];p,q=shape(line,0),shape(line,1);one,f,x=g.route(p,**KW[m]);two,f2,x2=g.route(q,start={rev(g,one[-1])},goal={rev(g,one[0])} if m=='M' else None,**KW[m]);near=[]
  if m=='T':near=dead(g,two,one)
  x_=onward(g,one[-1],90 if m=='M' else 20);one=one+x_;two=[rev(g,i) for i in x_[::-1]]+two
  if m=='M':x_=onward(g,two[-1],90);two=two+x_;one=[rev(g,i) for i in x_[::-1]]+one
  print(line,'reach',round(f,3),round(f2,3),'off',round(x),round(x2),'km',round(g.len[one].sum()/1000,2),round(g.len[two].sum()/1000,2),'loop',near if near=='turn' else len(near),'shared',len({i%g.n for i in one}&{i%g.n for i in two}),'of',len(one));pair(line,line,g,m,one,two,None,False);out[-1]['loop']=[int(i) for i in near]
 pickle.dump(dict(G=G,runs=out),open(RAIL/'graph.pkl','wb'))
if __name__=='__main__':main()
