"""Street bridges at their real width.

A bridge in the map source is one narrow ribbon per direction. This measures
the street that runs over it, from the City's curbs on the bridge or, where
those stop at its ends, just before and after it, and adds to map/under/:

 ride  [ax,az,ay, bx,bz,by, lo,hi, sl,sr, pl,pr, cross, bare]
       centre line and height of a 5 m piece, curb to the left and right of it,
       sidewalk widths, whether a parapet stands at either side, and whether a
       street passes below. bare: 2 for a two-way street without lane lines,
       1 for a one-way street.

 lift, flat, and more ride records: how each deck meets its street, from
       approach.py.

Run after under.py:  python3 raw/rebuild/bridges.py
With --ends OUT.json it only lists the ends, and why approach.py left some
alone; raw/rebuild/bridgeends.cjs measures them in the game.
"""
import json,math,sys,zlib
from collections import defaultdict
from pathlib import Path
from approach import Ends
from missing import ground as behind
import numpy as np,shapely as sh
root=Path(__file__).resolve().parents[2]
def unpack(p):return json.loads(zlib.decompress(p.read_bytes(),-15))
def main():
 under={p.stem:unpack(p) for p in (root/'map/under').glob('*.bin')}
 opened={tuple(q) for v in under.values() for t in v.values() for q in t.get('open',[])}
 S=[]
 for k in json.load(open(root/'map/transit/index.json')):
  for t in unpack(root/f'map/transit/{k}.bin').values():
   for s in t['way']:
    if not s[3] or len(s)<9 or not s[8] or s[5] in('motorway','motorway_link','trunk_link') or s[7]=='span':continue
    if s[7] and (s[0][0],s[0][2],s[1][0],s[1][2]) not in opened:continue
    S.append(s)
 A=np.array([[s[0][0],s[0][2]] for s in S]);B=np.array([[s[1][0],s[1][2]] for s in S]);D=B-A;D/=np.maximum(1e-6,np.hypot(*D.T))[:,None];N=np.c_[-D[:,1],D[:,0]];M=(A+B)/2
 # The street behind a bridge that the map compiler dropped (missing.py).
 back=behind()
 for p in (root/'map').glob('*_*.bin'):
  for k,t in unpack(p).items():
   i=(int(k)+2048)//4096;j=int(k)-i*4096
   if not any(i*32<=u<=i*32+32 and j*32<=v<=j*32+32 for u,v in back):continue
   e=under.setdefault(p.stem,{}).setdefault(k,{});h=dict(zip(e.get('h',[])[::2],e.get('h',[])[1::2]))
   for (u,v),(y,kind) in back.items():
    q=u-i*32+33*(v-j*32)
    if not(0<=u-i*32<=32 and 0<=v-j*32<=32):continue
    # Only what was dug away comes back, and never above the surveyed land.
    now=h.get(q,t['h'][q])
    if now<y-20 if kind=='road' else now<y-200 and t['h'][q]>=y:h[q]=y
   if h:e['h']=[v for q in sorted(h) for v in(q,h[q])]
 # Terrain as the game has it after under.py, and the curbs.
 ground={};pave=[]
 for p in (root/'map').glob('*_*.bin'):
  for k,t in unpack(p).items():
   h=t['h'][:];e=under.get(p.stem,{}).get(k,{}).get('h',[]);h=np.array(h)
   if e:h[np.array(e[::2])]=e[1::2]
   ground[int(k)]=h;pave+=[q for q in t.get('pave',[])]
 def y(x,z):
  i,j=math.floor(x/128),math.floor(z/128);h=ground.get(i*4096+j)
  return None if h is None else h[int((x-i*128)//4)+33*int((z-j*128)//4)]/100
 curb=[sh.make_valid(sh.Polygon(q[0],q[1:])) for q in pave if len(q[0])>3];ct=sh.STRtree(curb)
 def road(P):
  out=np.zeros(len(P),bool);a,_=ct.query(sh.points(P),predicate='intersects');out[a]=True;return out
 net=[(r[0],np.array(r[6])) for r in unpack(root/'map/network.bin')['street'] if r[5] not in('EXPY','RAMP','TRL') and len(r[6])>1]
 st=sh.STRtree([sh.LineString(p) for _,p in net]);street=[None]*len(S);cross=[0]*len(S)
 for i in range(len(S)):
  for k in st.query(sh.Point(M[i]).buffer(9),predicate='intersects'):
   l=st.geometries[k];s=l.project(sh.Point(M[i]));a,b=l.interpolate(max(0,s-2)),l.interpolate(min(l.length,s+2));v=np.array([b.x-a.x,b.y-a.y]);c=abs(v@D[i])/(np.hypot(*v) or 1)
   if c>.94:
    d=l.distance(sh.Point(M[i]))
    if street[i] is None or d<street[i][0]:street[i]=(d,int(k))
   elif c<.85:cross[i]=1
 use=[i for i in range(len(S)) if street[i]];node=defaultdict(list)
 for i in use:
  for p in(A[i],B[i]):node[tuple(np.round(p,1))].append(i)
 group={};R=np.arange(.5,15,.25)
 for i in use:
  if i in group:continue
  todo=[i];group[i]=i
  while todo:
   a=todo.pop()
   for p in(A[a],B[a]):
    for b in node[tuple(np.round(p,1))]:
     if b not in group and abs(D[a]@D[b])>.9:group[b]=i;todo.append(b)
 chains=defaultdict(list)
 for i in use:chains[group[i]].append(i)
 lo={};hi={}
 for c,m in chains.items():
  P=[(M[i],N[i]) for i in m]
  for i in m:
   for p,sg in((A[i],-1),(B[i],1)):
    if len(node[tuple(np.round(p,1))])==1:P+=[(p+D[i]*sg*d,N[i]) for d in(4,8,12,16,22,28)]
  L=[];H=[]
  for p,n in P:
   if not road(p[None])[0]:continue
   for sg,o in((-1,L),(1,H)):
    q=road(p+n*sg*R[:,None]);k=np.flatnonzero(~q)
    if len(k):o.append(R[k[0]]-.25)
  w=S[m[0]][2]/2
  for i in m:
   # Either direction of drawing along one chain: sides follow the first piece.
   f=D[i]@D[m[0]]>0;own=S[i][2]/2
   # Wide readings are junctions, so the lower middle one counts.
   a=max(own,min(11,float(np.percentile(L,40)))) if len(L)>2 else own;b=max(own,min(11,float(np.percentile(H,40)))) if len(H)>2 else own
   lo[i],hi[i]=(a,b)
 # Bridges that no lane line from markings.py covers get a plain one.
 L=[q[2] for p in (root/'map/markings').glob('*.bin') for t in unpack(p).values() for q in t.get('line',[]) if len(q[2])>1];lt=sh.STRtree([sh.LineString(q) for q in L]);way={r[0]:r[4] for r in unpack(root/'map/network.bin')['street']};bare={}
 for i in use:
  far=sh.LineString([M[i]-N[i]*lo[i],M[i]+N[i]*hi[i]]);bare[i]=0 if len(lt.query(far,predicate='intersects')) else 2 if way[net[street[i][1]][0]]=='B' else 1
 def put(rec):
  X=rec[0],rec[3];Z=rec[1],rec[4]
  for u in range(math.floor((min(X)-16)/128),math.floor((max(X)+16)/128)+1):
   for v in range(math.floor((min(Z)-16)/128),math.floor((max(Z)+16)/128)+1):rows[u,v].append(rec)
 mt=sh.STRtree(sh.points(M[use]));rows=defaultdict(list);wide=0;size={}
 for i in use:
  a,b=lo[i],hi[i];sl=sr=2.4;pl=pr=1;y0=(S[i][0][1]+S[i][1][1])/2
  # The nearest pieces first: twin decks may end some metres apart, or join
  # there in one node, which puts both in the same chain.
  for q in sorted(mt.query(sh.Point(M[i]).buffer(26),predicate='intersects'),key=lambda q:abs((M[use[q]]-M[i])@D[i])):
   j=use[q];v=M[j]-M[i];along=abs(v@D[i]);o=v@N[i]
   if j==i or along>9 or abs(D[i]@D[j])<.97 or abs((S[j][0][1]+S[j][1][1])/2-y0)>1.2 or abs(o)<2:continue
   same=D[i]@D[j]>0
   if o<0:
    if pl==0:continue
    other=(hi if same else lo)[j];gap=-o-a-other
    if gap<5:a=max(1.2,a+gap/2) if gap<0 else a;sl=max(0,gap/2);pl=0
   else:
    if pr==0:continue
    other=(lo if same else hi)[j];gap=o-b-other
    if gap<5:b=max(1.2,b+gap/2) if gap<0 else b;sr=max(0,gap/2);pr=0
  # Where another street meets this one on the deck, or on the ground at its
  # height, no sidewalk or parapet goes across the junction: -1.
  for q,(w,sw) in enumerate(((-a,-sl),(b,sr))):
   e=M[i]+N[i]*(w+sw/2)
   for k in mt.query(sh.Point(e).buffer(26),predicate='intersects'):
    j=use[k]
    if group[j]==group[i] or abs(D[i]@D[j])>.9 or abs((S[j][0][1]+S[j][1][1])/2-y0)>1.2:continue
    v=e-M[j];o=v@N[j]
    if abs(v@D[j])<math.dist(A[j],B[j])/2+1.4 and -lo[j]<o<hi[j]:
     if q:pr=-1
     else:pl=-1
   g=y(*e)
   if g is not None and abs(g-y0)<.8 and all(road(np.array([e+N[i]*np.sign(w)*d])).all() for d in(0,3)):
    if q:pr=-1
    else:pl=-1
  wide+=a+b>S[i][2]+1;size[i]=a,b,sl,sr
  rec=[*(round(float(v),2) for v in(*A[i],S[i][0][1],*B[i],S[i][1][1],a,b,sl,sr)),pl,pr,cross[i],bare[i]]
  put(rec)
 # Each end that no other piece continues gets its approach.
 E=Ends(ground,road,[sh.LineString(p) for _,p in net],[(A[i],B[i],S[i][0][1],S[i][1][1],size[i][0]+size[i][2],size[i][1]+size[i][3]) for i in use],opened);n=0
 for i in use:
  a,b,sl,sr=size[i];L=math.hypot(*(B[i]-A[i])) or 1;g=(S[i][1][1]-S[i][0][1])/L
  for p,sg,h in((A[i],-1,S[i][0][1]),(B[i],1,S[i][1][1])):
   if len(node[tuple(np.round(p,1))])>1:continue
   n+=1;E.end(p,D[i]*sg,h,g*sg,*((a,b,sl,sr) if sg>0 else (b,a,sr,sl)),st.geometries[street[i][1]])
 for r in E.slabs:put(r)
 print('ends',n,'with an approach',len(E.slabs),'left alone',dict(E.skip))
 if '--ends' in sys.argv:json.dump(E.all,open(sys.argv[sys.argv.index('--ends')+1],'w'));return
 for n,pages in under.items():
  for t in pages.values():
   for k in('ride','lift','flat'):t.pop(k,None)
 lift=E.ground();print('ground points set',len(lift))
 page=lambda i,j:under.setdefault(f'{i//8}_{j//8}',{}).setdefault(str(i*4096+j),{})
 for (u,v),h in sorted(lift.items()):
  # Points on a tile's edge belong to both tiles.
  for i,a in((u//32,u%32),(u//32-1,32)) if u%32==0 else((u//32,u%32),):
   for j,b in((v//32,v%32),(v//32-1,32)) if v%32==0 else((v//32,v%32),):
    if i*4096+j in ground:page(i,j).setdefault('lift',[]).extend((a+33*b,h))
 for w in {id(w):w for w in E.flat}.values():
  for i,j in {(math.floor(w[0][0]/128)+a,math.floor(w[0][2]/128)+b) for a in(-1,0,1) for b in(-1,0,1)}:
   if abs((w[0][0]+w[1][0])/2-i*128-64)<72 and abs((w[0][2]+w[1][2])/2-j*128-64)<72 and i*4096+j in ground:page(i,j).setdefault('flat',[]).append([w[0][0],w[0][2],w[1][0],w[1][2]])
 for (i,j),r in rows.items():page(i,j)['ride']=r
 for n,v in under.items():
  c=zlib.compressobj(9,zlib.DEFLATED,-15);(root/f'map/under/{n}.bin').write_bytes(c.compress(json.dumps(v,separators=(',',':')).encode())+c.flush())
 (root/'map/under/index.json').write_text(json.dumps(sorted(under)))
 print('street bridge pieces',len(use),'of',len(S),'chains',len(chains),'wider than drawn',wide)
if __name__=='__main__':main()
