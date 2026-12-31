"""Where cars drive past the city line, and how many: map/traffic-outer.bin.

    python traffic.py        half a minute, no downloads

Reads the finished pages back (land.py, map/highway, map/outer.bin), joins the
streets and ribbons into one network, ties it to the city's streets and writes
lanes in the form of map/traffic.bin (raw/rebuild/traffic.py). js/traffic.js
adds them to the city's. Extra columns: `r` what rules the far end (0 nothing,
1 stop, 2 all stop, 3 give way, 4 signal) and `cut`, the city's lanes that a street
outside runs into halfway, which are cut in two there. `tip`: how high a lane of the
city ends where a highway outside takes over (the city's bridges have no heights). `high`: whole lanes that
need heights, see bridges().

Run it again after map/suburb, map/highway, map/outer.bin, map/network.bin or
map/traffic.bin change."""
import sys,time
from collections import defaultdict,Counter
import multiprocessing as mp
import shapely as sh
from shapely.ops import substring
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree
from land import *
t0=time.time();say=lambda *a:print(f'{time.time()-t0:4.0f}',*a,flush=True)
EAST=111320*math.cos(math.radians(39.9524));OUTER=100000            # streets and nodes out here count from OUTER
WIDTH=[14,14,12,9,6.8,4.5];SERVICE=5;TIE=.7
HWY={'motorway','trunk','motorway_link','trunk_link','primary_link'};CLS=dict(primary=2,secondary=3,tertiary=3,residential=4,service=5,trunk=2)
# Busiest stretch of a road, both ways: SOURCES.md, Car traffic. A road's own count is taken as SHARE of it, as in the city.
SHARE=.62;PEAK={'OGONTZ AVENUE':78308,'EASTON ROAD':60220,'BETHLEHEM PIKE':59982,'RIDGE PIKE':44062,'TROOPER ROAD':36566,'WEST CHESTER PIKE':67781,'BALTIMORE PIKE':50316,'WILMINGTON PIKE':44678,
 'LINCOLN AVENUE':44439,'WANAMAKER AVENUE':44439,'KAIGHNS AVENUE':90997,'MARLTON PIKE':83600,'ADMIRAL WILSON BOULEVARD':71679,'CRESCENT BOULEVARD':60903}
# The rest is a guess by kind: both ways together, and for highways what one lane carries.
TYPICAL={2:20000,3:9000,4:500,5:80};RANGE={2:(9000,32000),3:(3000,22000),4:(500,500),5:(80,80)};LANE=dict(motorway=17500,trunk=12000);LINK=8000
def one(k):p=page(*k);return tuple(k),dict(streets=p['streets'],own=p['main'] or p['way'])
def pieces():
 """Every line a car may take: [points with height or nan, class, one way, kind, width, name]. kind 1 highway, 2 ramp, 3 divided road, 0 street"""
 P=json.load(open(root/'map/suburb/index.json'))['pages'];names=zlib.decompress((root/'map/suburb/names.bin').read_bytes(),-15).decode().split('\n');out=[];rib=[]
 hw={f.stem:unpack(f) for f in (root/'map/highway').glob('*_*.bin')}
 with mp.get_context('fork').Pool(4) as pool:R=dict(pool.map(one,P,chunksize=16))
 for (u,v),p in R.items():
  d=hw.get(f'{u}_{v}',{});box=sh.box(u*1024,v*1024,u*1024+1024,v*1024+1024);gone=d.get('drop',[])
  same=lambda q:any(abs(g[0]-q[0][0])+abs(g[1]-q[0][1])+abs(g[2]-q[-1][0])+abs(g[3]-q[-1][1])<.5 for g in gone)
  for c,flag,n,q in [s for s in p['streets'] if not same(s[3])]+d.get('street',[]):
   c=c-10 if c>9 else c
   if c>=SERVICE:continue
   for g in sh.get_parts(sh.intersection(sh.LineString(q),box)):
    if g.geom_type=='LineString' and g.length>.05:
     g=sh.get_coordinates(g);out.append([np.c_[g,np.full(len(g),np.nan)],c,bool(flag&2),0,WIDTH[c],names[n]])
 for d in hw.values():
  for t in d.get('tiles',{}).values():
   for w in t.get('way',[]):
    if isinstance(w[0],str):rib.append((w[0],w[1],w[4]&3,[v/100 for v in w[5:8]],[v/100 for v in w[8:11]]))
    else:rib.append((w[5],w[2],2,w[0],w[1]))
 for t in unpack(root/'map/outer.bin')['way'].values():
  for w in t:
   if w[3]:rib.append((w[5],w[2],1,w[0],w[1]))
 # the city's ribbons carry on past the last of its lanes: those that hang on to ours
 first=len(rib)
 for k in json.load(open(root/'map/transit/index.json')):
  for t in unpack(root/f'map/transit/{k}.bin').values():rib+=[(w[5],w[2],1,w[0],w[1]) for w in t['way'] if w[3] and w[5] in HWY]
 return out,rib,first
def flow(T):
 """The city's lanes: direction by direction, points and nodes."""
 x,z=np.cumsum(T['x'])/10,np.cumsum(T['z'])/10;f=np.r_[0,np.cumsum(T['p'])];return [np.c_[x[a:b],z[a:b]] for a,b in zip(f,f[1:])]
def bridges(rib,T,C):
 """Streets of the city that run on a highway's deck, such as the Ben Franklin Bridge: map/traffic.bin has no
 heights for them, so their cars would drive on the river bed. [direction, x, z, y, ...] every 10 m."""
 A=np.array([w[3] for w in rib],float);B=np.array([w[4] for w in rib],float);W=np.array([w[1] for w in rib]);fast=np.array([w[0] in HWY for w in rib]);A,B,W=A[fast],B[fast],W[fast];tree=sh.STRtree(sh.linestrings(np.stack([A[:,[0,2]],B[:,[0,2]]],1)))
 at=np.cumsum([0]+T['p']);out=[]
 for i,c in enumerate(C):
  if T['f'][i] or len(c)<2 or any(v is not None for v in T['y'][at[i]:at[i+1]]):continue
  l=sh.LineString(c)
  if l.length<30 or not len(tree.query(l,predicate='dwithin',distance=8)):continue
  s=np.linspace(0,l.length,max(2,math.ceil(l.length/10)+1));p=sh.get_coordinates(sh.line_interpolate_point(l,s));t=np.gradient(p,axis=0);y=np.full(len(p),np.nan);best=np.full(len(p),99.)
  for q,k in zip(*tree.query(sh.points(p),predicate='dwithin',distance=9)):
   d=B[k,[0,2]]-A[k,[0,2]];L2=d@d;L=math.sqrt(L2)
   if L<.05 or d@t[q]<.97*L*np.hypot(*t[q]):continue
   u=(p[q]-A[k,[0,2]])@d/L2;o=abs((p[q]-A[k,[0,2]])[0]*d[1]-(p[q]-A[k,[0,2]])[1]*d[0])/L
   if -.05<=u*1 and u<=1.05 and o<min(best[q],W[k]/2+.6):best[q]=o;y[q]=A[k,1]+(B[k,1]-A[k,1])*u
  if np.isfinite(y).mean()>.6:
   k=np.isfinite(y);y=np.interp(s,s[k],y[k]);out.append([i,*[round(float(v),2) for q in zip(p[:,0],p[:,1],y) for v in q]])
 return out
def rest(rib,first,T,C):
 """Without what the city's cars drive on, and without loose scraps of the city."""
 A=np.array([w[3] for w in rib],float)[:,[0,2]];B=np.array([w[4] for w in rib],float)[:,[0,2]];W=np.array([w[1] for w in rib]);seg=np.vstack([np.c_[c[:-1],c[1:]] for c,k in zip(C,T['f']) if k]);G=sh.linestrings(seg.reshape(-1,2,2));m=(A+B)/2
 I,K=sh.STRtree(G).query(sh.points(m),predicate='dwithin',distance=13);u=(B-A)[I];v=(seg[:,2:]-seg[:,:2])[K];c=(u*v).sum(1)/np.maximum(1e-6,np.hypot(*u.T)*np.hypot(*v.T));d=sh.distance(sh.points(m[I]),G[K]);hit=np.zeros(len(rib),bool);hit[I[(c>.9)&(d<W[I]/2+.6)]]=True
 pts=np.vstack([A,B]);n=len(rib);keep=~hit;pr=cKDTree(pts).query_pairs(.12,output_type='ndarray');pr=pr[keep[pr[:,0]%n]&keep[pr[:,1]%n]];e=np.vstack([pr,np.c_[np.arange(n),np.arange(n)+n]]);_,lab=connected_components(coo_matrix((np.ones(len(e)),e.T),shape=(2*n,)*2),directed=False)
 ours=set(lab[:first][keep[:first]].tolist());keep&=np.array([k in ours for k in lab[:n]]);say(hit.sum(),'ribbons are the city\'s,',keep[first:].sum(),'of its own carry on past its lanes');return [w for w,k in zip(rib,keep) if k]
def chain(rib):
 """Ribbons end to end, up to the next fork."""
 pts=np.array([p for r in rib for p in(r[3],r[4])]);pr=cKDTree(pts).query_pairs(.12,output_type='ndarray');N,lab=connected_components(coo_matrix((np.ones(len(pr)),pr.T),shape=(len(pts),)*2),directed=False)
 a,b=lab[::2],lab[1::2];deg=np.bincount(lab,minlength=N);nxt=defaultdict(list)
 for i,k in enumerate(a):nxt[k].append(i)
 into=np.bincount(b,minlength=N);same=lambda i,j:rib[i][0]==rib[j][0] and abs(rib[i][1]-rib[j][1])<.2;used=np.zeros(len(rib),bool);out=[];before=defaultdict(list)
 for i,k in enumerate(b):before[k].append(i)
 joins=lambda k,j:deg[k]==2 and into[k]==1 and same(before[k][0],j)
 start=[i for i in range(len(rib)) if not joins(a[i],i)]
 for i in start+list(range(len(rib))):
  if used[i] or a[i]==b[i]:continue
  run=[i];used[i]=True
  while joins(b[run[-1]],nxt[b[run[-1]]][0] if nxt[b[run[-1]]] else run[-1]) and nxt[b[run[-1]]] and not used[nxt[b[run[-1]]][0]]:
   run.append(nxt[b[run[-1]]][0]);used[run[-1]]=True
  q=np.array([rib[run[0]][3]]+[rib[j][4] for j in run])[:,[0,2,1]];m,w,l=rib[i][:3]
  k=2 if m.endswith('_link') else 1 if m=='motorway' else 0
  if m=='trunk':k=0 if abs(w-13.6)<.1 else 3
  out.append([q,CLS.get(m,1),k>0 or l==2,k,w,''])
 return out
def osm():
 """Names and lane counts of the bigger roads"""
 G=[];A=[]
 for f in json.load(open(root/'raw/roads-major.json'))['elements']:
  t=f['tags'];g=[q for q in f.get('geometry',[]) if q]
  if len(g)>1:G.append(sh.LineString([((q['lon']+75.1636)*EAST,(39.9524-q['lat'])*110990) for q in g]));n=t.get('lanes','').split(';')[0];A.append((int(n) if n.isdigit() else None,t.get('oneway')=='yes',t.get('name','')))
 return G,A,sh.STRtree(G)
def lights(E,A,B,legs,pos,node,geo):
 """The corners with a traffic light: node -> True if the record is real, False if guessed."""
 S=json.load(open(root/'raw/rebuild/suburb/signals.json'));out={}
 big=lambda t:min([E[x[0]][1] if not E[x[0]][3] else 1 for x in legs[t] if E[x[0]][3]!=2],default=9)
 fit=[t for t,l in legs.items() if node[t]>=OUTER and len(l)>2 and sum(E[x[0]][3]!=1 for x in l)>1 and any(not E[x[0]][3] for x in l)]
 tree=cKDTree(pos[fit]);ok=set(fit);miss=[];far=[]
 for p in S:
  # the biggest corner close to the record, then the other half of a divided street
  c=[(math.dist(p,pos[fit[j]])+7*big(fit[j]),fit[j]) for j in tree.query_ball_point(p,32)]
  if not c:miss.append(p);continue
  t=min(c)[1];out[t]=True
  for x in legs[t]:
   i=x[0];o=B[i] if A[i]==t else A[i]
   if o in ok and geo[i].length<32 and big(o)<=3 and any(E[y[0]][2] and E[y[0]][1]<4 for y in legs[o]):out[o]=True
 # past the edge of the records: where two of the bigger roads meet, and nothing else that close is lit
 have=[pos[t] for t in out]
 for t in sorted(fit,key=big):
  c=sorted(E[x[0]][1] for x in legs[t] if not E[x[0]][3])
  if pos[t][0]>-18660 or len(c)<3 or c[2]>3 or len({E[x[0]][5] for x in legs[t]})<2:continue
  if all(math.dist(pos[t],q)>90 for q in have):out[t]=False;have.append(pos[t])
 say(len(S),'recorded signals,',len(miss),'with no corner of ours,',sum(out.values()),'corners lit,',len(out)-sum(out.values()),'more guessed in the far west');print('no corner:',[tuple(map(round,p)) for p in miss][:40]);return out
def post(light,E,legs,pos,node,number):
 """map/street/signals-outer.bin for js/street-place.js: names, and [node, x, z, [street, name, direction in degrees, 1 out + 2 in, size], ...]"""
 names=[''];J=[]
 for t in light:
  row=[int(node[t]),*(round(float(v),1) for v in pos[t])]
  for i,k,h,_,_ in legs[t]:
   e=E[i];name=e[5] or ''
   if name not in names:names.append(name)
   row.append([number[i],names.index(name),round(math.degrees(h)),3 if not(e[2] or e[3]) else 2 if k else 1,{0:e[1],1:1,2:5,3:1}[e[3]]])
  J.append(row)
 c=zlib.compressobj(9,zlib.DEFLATED,-15);(root/'map/street/signals-outer.bin').write_bytes(c.compress(json.dumps(dict(names=names,at=J),separators=(',',':')).encode())+c.flush())
def main():
 S,rib,first=pieces();T=unpack(root/'map/traffic.bin');C=flow(T);high=bridges(rib,T,C);say(len(high),'city streets on a highway deck',[tuple(map(int,h[1:4])) for h in high]);rib=rest(rib,first,T,C);H=chain(rib);say(len(S),'street pieces',len(rib),'ribbons in',len(H),'runs')
 # the city's own streets, whose nodes and lines the outer ones meet
 have=set();q=0
 for i,v in enumerate(T['id']):q+=v;have.add(q//2)
 N=[r for r in unpack(root/'map/network.bin')['street'] if r[0] in have and len(r[-1])>1];at={}
 for r in N:at[r[2]]=r[-1][0];at[r[3]]=r[-1][-1]
 cid=np.array(list(at));cxz=np.array([at[k] for k in cid],float);CT=cKDTree(cxz);CL=np.array([sh.LineString(r[-1]) for r in N]);CS=sh.STRtree(CL);fast=np.array([r[5] in('EXPY','RAMP') for r in N])
 L=S+H;geo=np.array([sh.LineString(p[0][:,:2]) for p in L]);ok=sh.length(geo)>.2
 # what the city already drives (its map reaches a little past the line) is left to it
 far,_=CT.query(sh.get_coordinates(sh.line_interpolate_point(geo,.5,normalized=True)),distance_upper_bound=400)
 for i in np.flatnonzero(ok&np.isfinite(far)):
  g=geo[i];n=max(3,int(g.length/12));p=sh.line_interpolate_point(g,(np.arange(n)+.5)/n,normalized=True);hit=0
  for x in p if not L[i][3] else []:
   for k in CS.query(x,predicate='dwithin',distance=3.5 if L[i][3] else 2.5):
    if fast[k]!=(L[i][3]>0):continue
    c=CL[k];s=c.project(x);a,b=sh.get_coordinates(c.interpolate(np.array([max(0,s-2),min(c.length,s+2)])));s=g.project(x);e,f=sh.get_coordinates(g.interpolate(np.array([max(0,s-2),min(g.length,s+2)])))
    if abs((b-a)@(f-e))>.9*math.dist(a,b)*math.dist(e,f):hit+=1;break
  if hit>.7*n:ok[i]=False
 say((~ok).sum(),'pieces the city has or too short');L=[p for p,k in zip(L,ok) if k];geo=geo[ok];n=len(L);tree=sh.STRtree(geo)
 # ---------- cut lines where others end on them or cross them
 kind=np.array([p[3] for p in L]);ends=np.vstack([sh.get_coordinates(sh.get_point(geo,0)),sh.get_coordinates(sh.get_point(geo,-1))]);cut=defaultdict(list)
 I,K=tree.query(sh.points(ends),predicate='dwithin',distance=TIE);m=(I%n!=K)&(kind[K]==0);I,K=I[m],K[m];d=sh.line_locate_point(geo[K],sh.points(ends[I]));m=(d>TIE)&(d<sh.length(geo)[K]-TIE)
 for k,s in zip(K[m],d[m]):cut[k].append(s)
 st=np.flatnonzero((kind==0)&np.array([math.isnan(p[0][0,2]) for p in L]));ST=sh.STRtree(geo[st]);I,K=ST.query(geo[st],predicate='crosses');m=I<K;I,K=st[I[m]],st[K[m]];X=sh.intersection(geo[I],geo[K])
 for i,k,x in zip(I,K,X):
  for x in sh.get_coordinates(x):
   for j in(i,k):
    s=geo[j].project(sh.Point(x))
    if TIE<s<geo[j].length-TIE:cut[j].append(s)
 # numbered roads and divided ones have heights and may pass over a street, so they are cut only where a signal is on record
 S=cKDTree(np.array(json.load(open(root/'raw/rebuild/suburb/signals.json'))));flat=np.flatnonzero(kind==0);deck=np.flatnonzero((kind==3)|(kind==0)&np.array([not math.isnan(p[0][0,2]) for p in L]));DT=sh.STRtree(geo[deck]);isdeck=np.isin(np.arange(n),deck);met=0
 I,K=DT.query(geo[np.r_[flat,deck[kind[deck]==3]]],predicate='dwithin',distance=TIE);I=np.r_[flat,deck[kind[deck]==3]][I];K=deck[K]
 def up(i,s):q=L[i][0];return float(np.interp(s,np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))],q[:,2]))
 for i,k in zip(I,K):
  if i==k or isdeck[i] and kind[i]==kind[k] and i>k:continue
  x=sh.intersection(geo[i],geo[k]);x=[p for p in sh.get_coordinates(x)] or [sh.get_coordinates(p)[0] for p in (sh.get_point(geo[i],0),sh.get_point(geo[i],-1)) if geo[k].distance(p)<TIE]
  for p in x:
   if S.query(p)[0]>32:continue
   p=sh.Point(p);a,b=geo[i].project(p),geo[k].project(p)
   if isdeck[i] and abs(up(i,a)-up(k,b))>2:continue
   for j,s in((i,a),(k,b)):
    if TIE<s<geo[j].length-TIE:cut[j].append(s);met+=1
 say(met,'more at signals on numbered roads')
 say(sum(map(len,cut.values())),'cuts')
 E=[]
 for i,p in enumerate(L):
  s=[]
  for v in sorted(cut.get(i,[])):
   if not s or v-s[-1]>TIE:s.append(v)
  if not s:E.append(p);continue
  q=p[0];S_=np.r_[0,np.cumsum(np.hypot(*np.diff(q[:,:2],axis=0).T))];v=np.r_[0,s,S_[-1]]
  for a,b in zip(v,v[1:]):
   t=np.r_[a,S_[(S_>a+.05)&(S_<b-.05)],b];E.append([np.column_stack([np.interp(t,S_,q[:,k]) for k in range(3)])]+p[1:])
 # ---------- nodes
 n=len(E);P=np.vstack([[p[0][0,:2] for p in E],[p[0][-1,:2] for p in E]]);pr=cKDTree(P).query_pairs(TIE,output_type='ndarray');M,lab=connected_components(coo_matrix((np.ones(len(pr)),pr.T),shape=(2*n,)*2),directed=False)
 pos=np.column_stack([np.bincount(lab,P[:,k])/np.bincount(lab) for k in(0,1)]);A,B=lab[:n].copy(),lab[n:].copy()
 # a street that goes on over a bridge or across a page is one street
 alive=np.ones(n,bool);inc=defaultdict(list)
 for i in range(n):inc[A[i]].append(i);inc[B[i]].append(i)
 for k in list(inc):
  if len(inc[k])!=2:continue
  i,j=inc[k]
  if i==j or E[i][1:4]!=E[j][1:4] and not(E[i][3]==E[j][3]==0 and E[i][2]==E[j][2]):continue
  if E[i][3]:continue
  if B[i]!=k:
   if E[i][2]:i,j=j,i
   else:E[i][0]=E[i][0][::-1];A[i],B[i]=B[i],A[i]
  if B[i]!=k:continue
  if A[j]!=k:
   if E[j][2]:continue
   E[j][0]=E[j][0][::-1];A[j],B[j]=B[j],A[j]
  if A[i]==B[j]:continue
  a,b=E[i],E[j];r=min(a,b,key=lambda e:(e[1],-len(e[0])));l=[sh.LineString(e[0][:,:2]).length for e in(a,b)];name=a[5] if l[0]>=l[1] and a[5] else b[5] or a[5];r=a if l[0]>l[1] else b
  E[i]=[np.vstack([a[0],b[0][1:]]),r[1],r[2],r[3],r[4],name];B[i]=B[j];alive[j]=False;inc[B[j]]=[i if x==j else x for x in inc[B[j]]];inc[k]=[]
 deg=np.bincount(np.r_[A[alive],B[alive]],minlength=M);say(alive.sum(),'streets,',(deg>0).sum(),'nodes, loose ends',(deg==1).sum())
 # ---------- the city: its nodes first, then the middle of its streets
 node=np.arange(M)+OUTER;halves=defaultdict(list);tied=0;mid=0;fastnode=defaultdict(bool)
 for r in N:
  for k in r[2:4]:fastnode[k]|=r[5] in('EXPY','RAMP')
 where=defaultdict(int)
 last_={}
 for i in np.flatnonzero(alive):
  for k in(A[i],B[i]):last_[k]=i;where[k]|=2 if E[i][3] else 1
 # a highway goes on in the lane of the city that ends or starts there and runs the same way
 way=lambda c,e:(lambda v:v/max(1e-6,np.hypot(*v)))(c[-1]-c[max(0,len(c)-3)] if e else c[min(2,len(c)-1)]-c[0])
 tip={0:cKDTree(np.array([c[-1] for c in C])),1:cKDTree(np.array([c[0] for c in C]))};near={};tips={}
 for i in np.flatnonzero(alive):
  if not E[i][3] and math.isnan(E[i][0][0,2]):continue
  p=E[i][0][:,:2]
  for e,k in((0,A[i]),(1,B[i])):
   if deg[k]>1:continue
   h=way(p,e);best=9
   for j in tip[e].query_ball_point(p[-e],16):
    if way(C[j],1-e)@h<.9:continue
    v=(C[j][0] if e else C[j][-1])-p[-e];side=abs(v[0]*h[1]-v[1]*h[0])+abs(v@h)/4
    if side<best and side<E[i][4]/2+2.5:best=side;near[k]=T['a' if e else 'b'][j];tips[k]=(int(j),1-e,round(float(E[i][0][-e,2]),2)) # which lane of the city, its end, how high the road is there
 say(len(near),'highway ends go on in the city')
 for k in np.flatnonzero(deg):
  hw=where[k]&2
  if k in near:node[k]=near[k];tied+=1;continue
  hw=where[k]&2;ramp=deg[k]==1 and E[last_[k]][3]==2;c=[(math.dist(cxz[j],pos[k]),j) for j in CT.query_ball_point(pos[k],14 if hw and deg[k]==1 else 5) if not hw or ramp or fastnode[cid[j]]]
  if c:node[k]=cid[min(c)[1]];tied+=1;continue
  if deg[k]>1 and not where[k]&1:continue
  c=[(CL[j].distance(sh.Point(pos[k])),j) for j in CS.query(sh.Point(pos[k]),predicate='dwithin',distance=10 if hw else 4) if ramp or fast[j]==bool(hw)]
  if c:j=min(c)[1];halves[N[j][0]].append((CL[j].project(sh.Point(pos[k]))/CL[j].length,k));mid+=1
 say(tied,'nodes shared with the city,',mid,'halfway along its streets')
 # ---------- lanes
 G,O,OT=osm();ids=[i for i in np.flatnonzero(alive)];geo={i:sh.LineString(E[i][0][:,:2]) for i in ids};lanes={};vol={}
 look=[i for i in ids if E[i][3] or E[i][1]<4]
 def head(l,s):a,b=sh.get_coordinates(sh.line_interpolate_point(l,[max(0,s-3),min(l.length,s+3)]));v=b-a;return v/max(1e-6,math.hypot(*v))
 for i in ids:
  q,c,oneway,k,w,name=E[i];n=None;ln=None
  if k or c<4:
   x=geo[i].interpolate(.5,normalized=True);h=head(geo[i],geo[i].length/2);best=9
   for j in OT.query(x,predicate='dwithin',distance=9):
    d=G[j].distance(x)
    if d<best and O[j][1]==(oneway or k>0) and abs(head(G[j],G[j].project(x))@h)>.94:best=d;n=O[j][0];ln=O[j][2]
   name=name or ln or '';E[i][5]=name
  if k:lanes[i]=(max(1,round((w-1.1)/3.45)),)
  elif oneway:lanes[i]=(int(max(1,min(n or 2,{2:4,3:2}.get(c,1),math.floor(w/2.9)))),)
  else:t=int(min(max(1,(n or (4 if c==2 else 2))//2),{2:2}.get(c,1)));lanes[i]=(t,t)
  if k==2:v=LINK*lanes[i][0]
  elif k:v=LANE['motorway' if k==1 else 'trunk']*lanes[i][0]
  else:
   p=next((PEAK[x] for x in PEAK if x in name.upper()),0) if c<4 else 0;v=min(RANGE[c][1],max(RANGE[c][0],p*SHARE if p else TYPICAL[c]))
   if oneway and c<4:v*=.6
  vol[i]=v
 # ---------- corners
 legs=defaultdict(list)
 for i in ids:
  g=geo[i];d=min(12,g.length)
  for k,p,q in((0,0,d),(1,g.length,g.length-d)):
   a,b=sh.get_coordinates(sh.line_interpolate_point(g,[p,q]));t=[A,B][k][i];legs[t].append((i,k,math.atan2(b[1]-a[1],b[0]-a[0]),E[i][4]/2,E[i][1] if not E[i][3] else 9))
 light=lights(E,A,B,legs,pos,node,geo)
 ang=lambda v:abs(math.atan2(math.sin(v),math.cos(v)));rule={};back={}
 for t,l in legs.items():
  street=[x for x in l if x[4]<9];best=None
  for a in street:
   for b in street:
    if a[:2]<b[:2] and ang(a[2]-b[2])>2.2:
     s=a[4]+b[4]-ang(a[2]-b[2])/9
     if best is None or s<best[0]:best=(s,a,b)
  for x in l:
   i,k,h,_,c=x;o=[y for y in l if y is not x];big=E[i][3]
   r=0
   if t in light:r=4
   elif big==2 and any(E[y[0]][3] in(1,3) for y in o):r=3
   elif c==9 and street and len(l)>2 and big==2:r=1
   elif c<9 and len(street)>2:
    top=best and x in best[1:];side=[y for y in street if not best or y not in best[1:]]
    # two busy streets, or a crossing of equals, stop all
    if best and side and (min(y[4] for y in side)<=3 and max(y[4] for y in best[1:])<4 and len(street)>3 and min(y[4] for y in side)<=min(y[4] for y in best[1:])+1):r=2
    elif len(street)>3 and all(y[4]==4 for y in street):r=2
    elif not top:r=1
   rule[i,k]=r
   if not o:back[i,k]=.5
   elif big:back[i,k]=6
   elif len(o)==1:back[i,k]=min(1+7*(math.pi-ang(o[0][2]-h)),8)
   else:back[i,k]=max([y[3]/max(.5,abs(math.sin(y[2]-h))) for y in o if abs(math.sin(y[2]-h))>.35] or [2])+1.2
 rows=[];junk=0;number={i:OUTER+n for n,i in enumerate(ids)};post(light,E,legs,pos,node,number)
 def off(q,o):
  d=np.diff(q[:,:2],axis=0);d/=np.maximum(1e-9,np.hypot(*d.T))[:,None];m=np.vstack([d[:1],d[:-1]+d[1:],d[-1:]]);m[1:-1]/=np.maximum(1,1+(d[:-1]*d[1:]).sum(1))[:,None];p=q.copy();p[:,0]-=m[:,1]*o;p[:,1]+=m[:,0]*o;return p
 def thin(p):
  keep={0,len(p)-1};todo=[(0,len(p)-1)]
  while todo:
   a,b=todo.pop()
   if b-a<2:continue
   t=np.linspace(0,1,b-a+1)[1:-1,None];s=np.r_[0,np.cumsum(np.hypot(*np.diff(p[a:b+1,:2],axis=0).T))];t=(s[1:-1]/max(s[-1],1e-6))[:,None];q=p[a+1:b];m=p[a]+(p[b]-p[a])*t;d=np.hypot(*(q-m)[:,:2].T)/.08;z=np.abs((q-m)[:,2])/.12;z[~np.isfinite(z)]=0
   z[np.isfinite(q[:,2])!=np.isfinite(p[a,2])]=9;d=np.maximum(d,z);i=int(d.argmax())
   if d[i]>1:i+=a+1;keep.add(i);todo+=[(a,i),(i,b)]
  return p[sorted(keep)]
 for num,i in enumerate(ids):
  q,c,oneway,k,w,name=E[i];q=q[np.r_[True,np.hypot(*np.diff(q[:,:2],axis=0).T)>.02]]
  if len(q)<2 or geo[i].length<1:junk+=1;continue
  # bends in 8 m steps, or a shifted lane cuts the corner of a long piece
  for dir,n in enumerate(lanes[i]):
   p=q if not dir else q[::-1]
   if k:lw=(w-.84)/n;o=w/2-.42-lw/2
   elif oneway:lw=min(3.3,(w-1.2)/n);o=(n-1)/2*lw
   else:lw=2.9 if n>1 else 3;o=w/2-1.55 if n>1 else w/4
   a,b=(A[i],B[i]) if not dir else (B[i],A[i]);e0,e1=((i,0),(i,1)) if not dir else ((i,1),(i,0));l=geo[i].length;r=rule[e1];s,t=back[e0],back[e1]+(3 if r in(1,2,4) else 0)
   rows.append(((OUTER+num)*2+dir,int(node[a]),int(node[b]),n,round(lw*100),[0,1,2,3][k],round(min(s,l*.45)*10),round(min(t,l*.45)*10),max(1,round(vol[i]/len(lanes[i])/50)),thin(off(p,o)),r))
 out={k:[] for k in('id','a','b','n','w','f','s','t','v','r','p','x','z','y')};last=[0,0,0]
 for r in rows:
  for k,v in zip(('id','a','b','n','w','f','s','t','v'),r):out[k].append(v)
  out['r'].append(r[10]);out['p'].append(len(r[9]))
  for x,z,y in r[9]:
   q=[round(x*10),round(z*10)];out['x'].append(q[0]-last[0]);out['z'].append(q[1]-last[1]);last[:2]=q
   if math.isfinite(y):h=round(y*20);out['y'].append(h-last[2]);last[2]=h
   else:out['y'].append(None)
 i0=0
 for i,v in enumerate(out['id']):out['id'][i],i0=v-i0,v
 out['high']=high;out['tip']=[t for t in tips.values() if math.isfinite(t[2])]
 out['cut']=[[int(k),*[w for f,t in sorted(v) for w in(round(f,4),int(node[t]))]] for k,v in halves.items()]
 c=zlib.compressobj(9,zlib.DEFLATED,-15);z=c.compress(json.dumps(out,separators=(',',':')).encode())+c.flush();(root/'map/traffic-outer.bin').write_bytes(z)
 say(len(rows),'directions',len(out['x']),'points',len(z),'bytes; kinds',Counter(out['f']),'lanes',Counter(out['n']),'rules',Counter(out['r']),'left out',junk)
 # how much of it hangs together with the city
 a,b=np.array(out['a']),np.array(out['b']);u,ix=np.unique(np.r_[a,b],return_inverse=True);ix=ix.ravel();m=len(a);town=np.flatnonzero(u<OUTER);g=np.r_[ix[:m],town];h=np.r_[ix[m:],np.full(len(town),town[0])];_,lab=connected_components(coo_matrix((np.ones(len(g)),(g,h)),shape=(len(u),)*2),directed=False);say('tied to the city:',round(float((lab[ix[:m]]==lab[town[0]]).mean()),4))
 loose=[k for k in np.flatnonzero(deg==1) if node[k]>=OUTER and not any(k==t for v in halves.values() for _,t in v) and where[k]&2];say(len(loose),'highway ends that lead nowhere');print([tuple(np.round(pos[k]).astype(int).tolist()) for k in loose][:80])
if __name__=='__main__':main()
