"""PATCO from Camden to Lindenwold, added to map/suburb/rails.bin.

    python patco.py          works the line out, writes patco.bin beside this file and adds it
    python patco.py add      only adds patco.bin again: railbuild.py does so too

The steps are the other railways' (railroute, railheight, railbuild) with one
line to look at. The city's own PATCO ran on past Broadway a few metres lower
than the land, so ours takes over inside the I-676 tunnel: city track beyond
PAST is not drawn (join() in js/suburb-rail.js).

SRC needs Overture's segment, segsrc, connector, building, division_area and
infrastructure for 39.80 to 39.955 north, -75.12 to -74.96 east."""
import common
from common import *
PAST=[4200,1000,6400,3500,.66,.751,.66*4283.3+.751*1135.5]           # a box, and the line in it the city's track stops at
sys.path.append(str(root/'raw/rebuild'))
KEYS='tracks piers poles stations'.split();HERE=Path(__file__).with_name('patco.bin')
def add():
 """Put the line at the end of rails.bin, in place of any there before."""
 f=dest/'rails.bin';X=unpack(f);P=unpack(HERE);old=X.pop('patco',None)
 if old:
  for k,n in old.items():X[k]=X[k][:n]
  X['ext']=[e for e in X['ext'] if e['id']!='PATCO'];X['turn'].remove('PATCO')
 X['patco']={k:len(X[k]) for k in KEYS+['dig']};n=len(X['stations'])
 for k in KEYS+['dig']:X[k]=X[k]+P[k]
 X['ext']+=[dict(e,st=[[a,b,i+n if i>=0 else i,*o] for a,b,i,*o in e['st']]) for e in P['ext']];X['turn'].append('PATCO');X['to']['PATCO']='Lindenwold';X['past']=P['past']
 from graph import pack
 pack(f,X);print('added',{k:len(P[k]) for k in KEYS},f.stat().st_size//1024,'KB')
WORK=Path('/root/patco')
# Viaducts the map leaves out or the survey shows as the ground below them: from x, height, to x, height.
# 1: a viaduct all the way; 0: a bank, bridges only where they are mapped.
HOLD=[(4536,9.6,4768,9.2,1),(4768,9.2,5340,11.4,0),(8230,14.2,8972,14.4,1),(9560,17.2,10100,21.8,1),(10700,16.5,10760,15.8,0),(10760,15.8,10866,16.1,0)]
# Height of the land at the foot of each way in, read in the running game (Rebuild.sample) where the plan misses it.
FEET={'Ferry Av':[8.44],'Haddonfield':[16.5],'Woodcrest':[15.82,None],'Ashland':[23.2,16.96],'Lindenwold':[24.72,24.15]}
STOPS=[('Ferry Av',6112,3279),('Collingswood',8455,4308),('Westmont',9971,5021),('Haddonfield',10817,6105),('Woodcrest',13004,9124),('Ashland',13177,10408),('Lindenwold',13914,13154)]
EAST_=[(3954,1048),(5730,2977),(5941,3155),(9108,4575),(9311,4658),(11558,7682),(11796,7931),(12822,8810),(13110,9452),(13692,12566),(13699,12589),(13991,13276),(14070,13377)]
def main():
 WORK.mkdir(exist_ok=True);(WORK/'raw').mkdir(exist_ok=True);common.WORK=WORK
 import net,land,railgraph as rg,railroute as rr,railheight as rh,railbuild as rb,graph,el,gzip,pickle
 t=table('segment').to_pylist();ids={};out=[];spans=lambda rules,key:[[r['between'] or [0,1],r[key]] for r in rules or []];L={}
 for r in t:
  if r['subtype']!='rail' or r['class']!='subway':continue
  c=sh.get_coordinates(metres(sh.from_wkb(r['geometry'])))
  if c[:,0].min()<3900:continue
  L[tuple(np.round(c[0])),tuple(np.round(c[-1]))]=c
  out.append(['nhsl','PATCO',np.round(c,2).tolist(),[[round(q['at'],6),ids.setdefault(q['connector_id'],len(ids))] for q in r['connectors'] or []],spans(r['rail_flags'],'values'),spans(r['level_rules'],'value')])
 east=np.vstack([next(c for (p,q),c in L.items() if math.dist(p,a)<3 and math.dist(q,b)<3) for a,b in zip(EAST_,EAST_[1:])]);line=sh.LineString(east);print(len(out),'tracks,',round(line.length),'m')
 # ---- the pages it crosses, and the streets in them
 P=[p for p in pages()+[tuple(p) for p in common.EXTRA] if line.dwithin(sh.box(p[0]*1024,p[1]*1024,p[0]*1024+1024,p[1]*1024+1024),300)];have=[tuple(p) for p in json.load(open(dest/'index.json'))['pages']]
 @lru_cache(None)
 def tiles(u,v):
  if (u,v) not in have:return {}
  T=land.tiles(u,v,land.page(u,v));f=root/f'map/highway/{u}_{v}.bin'
  for k,o in (unpack(f).get('tiles',{}) if f.exists() else {}).items():
   i=(int(k)+2048)//4096;j=int(k)-i*4096
   if o.get('h') and (i,j) in T:a=T[i,j].ravel();a[o['h'][0::2]]=o['h'][1::2];T[i,j]=a.reshape(33,33)
  return T
 def drawn(q):
  """The land as the game draws it, highway corrections included."""
  q=np.atleast_2d(np.asarray(q,float));o=np.zeros(len(q))
  for k,(x,z) in enumerate(q):
   i,j=int(x//128),int(z//128);t=tiles(i//8,j//8).get((i,j))
   if t is None:o[k]=rh_ground(q[k:k+1])[0];continue
   a,b=(x-i*128)/4,(z-j*128)/4;u,v=min(31,int(a)),min(31,int(b));a-=u;b-=v;o[k]=(t[v,u]*(1-a-b)+t[v,u+1]*a+t[v+1,u]*b if a+b<=1 else t[v+1,u+1]*(a+b-1)+t[v,u+1]*(1-b)+t[v+1,u]*(1-a))/100
  return o
 rr.pages=lambda:pages()+[tuple(p) for p in common.EXTRA];rh_ground=rh.ground;rh.WORK=rb.WORK=WORK
 if not (WORK/'open.json').exists():
  src=WORK/'src';src.mkdir(exist_ok=True);[(src/f.name).symlink_to(f) for f in SRC.glob('*.parquet') if not (src/f.name).exists()];h=np.zeros((48128//8+1,49152//8+1),'f4')
  for u,v in have:
   if any(abs(u-a)<3 and abs(v-b)<3 for a,b in P):a,b=(v*1024-Z0)//8,(u*1024-X0)//8;h[a:a+129,b:b+129]=land.page(u,v)['h']/100
  np.save(src/'dem8.npy',h);keep=root/'raw/rig/crossings.json';was=keep.read_bytes();net.pages=lambda:P;net.WORK=WORK;net.SRC=src;net.meet=net.grade=lambda *a:None;net.main();keep.write_bytes(was)
 # ---- routes
 with gzip.open(WORK/'raw/rails.json.gz','wt') as f:json.dump(dict(rail=out),f)
 rg.root=WORK;rg.MOVED={};g=rg.Rails(('nhsl',));sv=next(s for s in rr.bin()['services'] if s['id']=='PATCO');segs=rr.segments
 past=lambda a,b:(lambda x,z:PAST[0]<x<PAST[2] and PAST[1]<z<PAST[3] and x*PAST[4]+z*PAST[5]>PAST[6])((a[0]+b[0])/2,(a[2]+b[2])/2)
 rev=lambda i:(i+g.n)%(2*g.n);kw=dict(lead=600,reach=16,bend=.8,free=3)
 def seam(run,tail):
  p=rr.points(run['p']);p=p if tail else p[::-1];k=max(k for k in range(len(p)-1) if not past(p[k],p[k+1]))+1;return p[k],p[k]-p[k-1]
 def edge(v,t,back):
  u=np.array([t[0],t[2]]);u/=np.hypot(*u);d=np.array([v[0],v[2]]);n=np.flatnonzero(np.hypot(*(g.mid-d).T)<14);r=d-g.p[g.a[n]];f=(r*g.t[n]).sum(1);o=np.abs(r[:,0]*g.t[n][:,1]-r[:,1]*g.t[n][:,0]);return set(n[(f>-1)&(f<g.len[n]+1)&(o<1.6)&((g.t[n]@u)*(-1 if back else 1)>.9)].tolist())
 V=seam(sv['runs'][0],True);U=seam(sv['runs'][1],False);print('seam',V[0],U[0]);q=east[np.argmin(np.hypot(*(east-V[0][[0,2]]).T)):];q=np.vstack([V[0][[0,2]],q])
 one,f,x=g.route(q,start=edge(*V,False),**kw);two,f2,x2=g.route(q[::-1],start={rev(one[-1])},goal=edge(*U,True),**kw);print('reach',f,f2,'off',x,x2,'km',g.len[one].sum()/1000,g.len[two].sum()/1000,'shared',len({i%g.n for i in one}&{i%g.n for i in two}),'of',len(one))
 R=WORK/'rail';R.mkdir(exist_ok=True)
 for m in(rh,rb):m.RAIL=R
 pickle.dump(dict(G=dict(M=g),runs=[dict(id='PATCO',line='PATCO',m='M',out=[int(i) for i in one],back=[int(i) for i in two],v=[V[0],U[0]],off=False)]),open(R/'graph.pkl','wb'))
 # ---- heights, then stations and pieces, with the shared steps looking at this line alone
 mine=lambda modes='RT':(('T',a,b) for m,a,b in segs('S') if a[0]>3900 and PAST[1]<a[2]<PAST[3]) if 'T' in modes else ()
 held=lambda a,b:(g.p[:,0]>a)&(g.p[:,0]<b)
 for a,_,b,_,up in HOLD:g.e=[(i,j,'' if up and a<g.p[i,0]<b else k,*r) for i,j,k,*r in g.e]
 def bare(q):
  """Under the open track the survey keeps the street bridges over the cuts: take off every rise too short for a railway."""
  y=drawn(q)
  if len(q)!=len(g.p):return y
  op=np.zeros(len(y),bool);[op.__setitem__([g.a[i],g.b[i]],True) for i in range(g.n) if g.e[i][2]==''];near=[]
  for k in range(len(y)):
   d={k:0.};todo=[k]
   while todo:
    v=todo.pop()
    for e in g.out[v]:
     w=d[v]+g.len[e]
     if w<75 and w<d.get(g.b[e],99):d[g.b[e]]=w;todo.append(g.b[e])
   near.append([v for v in d if op[v]])
  low=np.array([y[n].min() if n else y[k] for k,n in enumerate(near)]);top=np.array([low[n].max() if n else y[k] for k,n in enumerate(near)]);y=np.where(op&(y>top+1),top,y)
  for a,h,b,k,_ in HOLD:i=held(a,b);y[i]=np.interp(g.p[i,0],[a,b],[h,k])
  return y
 for m in(rh,rb):m.segments=mine;m.gives=past;m.ground=drawn
 rh.ground=bare;rh.main();rh.ground=drawn
 f=R/'net.pkl';D=pickle.load(open(f,'rb'));v=D['net']['M'];h=D['G']['M']
 for a,_,b,_,up in HOLD:
  if not up:continue
  v['br']|=held(a,b);h.e=[(i,j,'b' if a<h.p[i,0]<b else k,*r) for i,j,k,*r in h.e]
 pickle.dump(D,open(f,'wb'))
 if 'heights' in sys.argv:return
 rb.drops=lambda:[];rb.stops=lambda r,o:STOPS if o else STOPS[::-1];rb.LINES=dict(PATCO=('PATCO',0));rb.ROOFED=True;rb.dest=WORK
 # An island platform's far edge follows the other track's own line, so that people can step across on a curve too.
 X=pickle.load(open(R/'net.pkl','rb'))['net']['M']['X'];lines=[sh.LineString(X[rh.nodes(g,e)][:,[0,2]]) for e in(one,two)];S=rb.stations;plain=S.Station.platform
 def platform(s,L,side,*a,**k):
  p=plain(s,L,side,*a,**k)
  if p['isl']:
   c=sh.Point(L.p[len(L.p)//2]);o=max(lines,key=c.distance)
   for i,(q,n) in enumerate(zip(L.p,L.n)):
    x=sh.LineString([q+n*p['g']*2.5,q+n*p['g']*16]).intersection(o)
    if not x.is_empty:p['far'][i]=c_(q,x)-S.EDGE['S']
   p['B']=L.p+L.n*(p['far']*p['g'])[:,None];p['poly']=S.band(p['A'],p['B'])
  return p
 c_=lambda q,x:float(sh.Point(q).distance(x));S.Station.platform=platform
 rb.LOOK['M']=dict(style='concrete',roof='#c9c5ba',post='#b9b5aa',fence='#6f7b80',island=1);el.make=lambda:None;rb.main();D=unpack(WORK/'rails.bin')
 for st in D['stations']:
  for q,y in zip(st['S'],FEET.get(st['n'],())):
   # The land between two tracks lies as low as they do: end the steps on it, no steeper than stairs.
   if y is None:continue
   l=math.dist(q[1:4:2],q[4:7:2]);r=max(l,(q[2]-y)/.62);q[4]=round(q[1]+(q[4]-q[1])*r/l,2);q[6]=round(q[3]+(q[6]-q[3])*r/l,2);q[5]=y
 # Haddonfield lies in a cut: a flight goes up from the platform to a footbridge onto the bank.
 st=next(s for s in D['stations'] if s['n']=='Haddonfield');p=st['P'][0];a,b=p['c'][19],p['c'][24];top=23.1;y=a[2]+p['up'];t=np.array([b[0]-a[0],b[1]-a[1]]);t/=np.hypot(*t);n=np.array([-t[1],t[0]]);n=n if n[0]>0 else -n;run=(top-y)/.62
 at=lambda s,d:[round(float(v),2) for v in np.array(a[:2])+t*s+n*d];q=at(run,0);deck=[at(run,-1.05),at(run+2.4,-1.05),at(run+2.4,22.5),at(run,22.5)];high=lambda *c:[[x,top,z] for x,z in c]
 st['S'].append(['i',a[0],round(y,2),a[1],q[0],top,q[1],.95]);st['F'].append(['m',[high(*deck)]]);st['W']+=[['f',1.1,high(at(run,1.05),deck[3])],['f',1.1,high(deck[0],deck[1])],['f',1.1,high(deck[1],deck[2])]]+[['f',1.1,[[at(0,d)[0],round(y,2),at(0,d)[1]],[at(run,d)[0],top,at(run,d)[1]]]] for d in(-1.05,1.05)];p['roof']=[[6,102]]
 graph.pack(HERE,dict({k:D[k] for k in KEYS+['ext','dig']},past=[round(v,3) for v in PAST]));add()
if __name__=='__main__':add() if 'add' in sys.argv else main()
