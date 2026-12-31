"""The line every bus drives, from the streets found by busmatch.py. A round
trip becomes a chain of shared pieces: the travel lane beside the parked cars
on each block, measured from the surveyed curbs, and a joint through each
corner that is bent until a full-size bus can turn it without mounting a curb.

python buslanes.py <scratch>  ->  <scratch>/lanes.json"""
import json,math,sys
from collections import defaultdict,Counter
from pathlib import Path
import numpy as np,shapely as sh
from scipy.spatial import cKDTree
import busmatch as bm
from busmatch import E,LEN,lines,feed,ang,head,exp
from graph import root,unpack
HALF=1.3;PARK=2.25;GAP=1.62;TURN=24;BEND=14;OUT=260
def survey():
 tiles={};curb=[];main=[];pave=[]
 for f in (root/'map').glob('*_*.bin'):
  for k,t in unpack(f).items():
   k=int(k);tiles[k]=1;i=(k+2048)//4096;j=k-i*4096
   pave+=[sh.Polygon(q[0],q[1:]) for q in t['pave'] if len(q[0])>2]
   for l in t['c']:
    for a,b in zip(l[0] if len(l)==1 else l,(l[0] if len(l)==1 else l)[1:]):
     if abs(a[0]-b[0])<.03 and min(a[0]%128,128-a[0]%128)<.03 or abs(a[1]-b[1])<.03 and min(a[1]%128,128-a[1]%128)<.03:continue
     curb.append((*a,*b))
 for k in json.load(open(root/'map/transit/index.json')):
  for t in unpack(root/f'map/transit/{k}.bin').values():
   for s in t['way']:main.append((s[0][0],s[0][2],s[1][0],s[1][2],s[2],s[0][1],s[1][1]))
 curb=np.unique(np.array(curb),axis=0);main=np.array(main)
 return curb,main,np.array(sorted(tiles)),sh.to_wkb(np.array(pave))
# The pages take half a minute to read, so what is needed of them is kept.
_keep=Path(sys.argv[1] if len(sys.argv)>1 else '.')/'survey.npz'
if not _keep.exists():np.savez(_keep,**dict(zip(('curb','main','tiles','pave'),survey())))
_z=np.load(_keep,allow_pickle=True);curb,main=_z['curb'],_z['main'];tiles=set(_z['tiles'].tolist());PV=sh.make_valid(sh.from_wkb(_z['pave']));PV=PV[~sh.is_empty(PV)];VT=sh.STRtree(PV)
# Curb outlines are closed across bridges, driveways and unsurveyed streets:
# an edge that runs straight across a centerline is no curb.
def across(c,line):
 L=sh.linestrings(c.reshape(-1,2,2));I,J=sh.STRtree(L).query(line,predicate='crosses');bad=np.zeros(len(c),bool)
 X=sh.intersection(line[I],L[J]);ok=sh.get_type_id(X)==0;I,J,X=I[ok],J[ok],X[ok];s=sh.line_locate_point(line[I],X)
 q=sh.get_coordinates(sh.line_interpolate_point(line[I],s+.6))-sh.get_coordinates(sh.line_interpolate_point(line[I],np.maximum(0,s-.6)));v=c[J,2:]-c[J,:2]
 a=np.abs(q[:,0]*v[:,1]-q[:,1]*v[:,0])/np.maximum(1e-6,np.hypot(*q.T)*np.hypot(*v.T));bad[J[a>.7]]=True;return bad
_b=across(curb,lines);print(_b.sum(),'false curbs across streets');curb=curb[~_b]
CL=sh.linestrings(curb.reshape(-1,2,2));CT=sh.STRtree(CL)
n=np.maximum(1,np.ceil(np.hypot(curb[:,2]-curb[:,0],curb[:,3]-curb[:,1])/.4)).astype(int);w=np.repeat(np.arange(len(n)),n)
f=(np.arange(len(w))-np.repeat(np.cumsum(n)-n,n))/n[w]
CP=curb[w,:2]+(curb[w,2:]-curb[w,:2])*f[:,None];KT=cKDTree(CP)
ML=sh.linestrings(main[:,:4].reshape(-1,2,2));MT=sh.STRtree(ML)
pages=set(map(tuple,json.load(open(root/'map/suburb/index.json'))['pages']))
inside=lambda p:math.floor(p[0]/128)*4096+math.floor(p[1]/128) in tiles or (math.floor(p[0]/1024),math.floor(p[1]/1024)) in pages
# how far right of the centerline a bus drives past the city line, by road class: [two-way, one-way]
SUB={'motorway':[5.1,1.9],'trunk':[5.1,1.9],'primary':[4.2,1.8],'secondary':[4,1.6],'tertiary':[2.4,1.2],'residential':[1.75,.4],'unclassified':[1.75,.4],'living_street':[1.2,.3],'service':[1.1,0],'link':[1.75,0]}
def ray(P,D,far,K=4):
 """metres from each point to the first K curbs in its direction"""
 L=sh.linestrings(np.stack([P,P+D*far],1));I,J=CT.query(L,predicate='intersects');d=np.full((len(P),K),np.inf)
 q=sh.distance(sh.points(P[I]),sh.intersection(L[I],CL[J]));k=np.lexsort((q,I));I,q=I[k],q[k];n=np.arange(len(I))-np.searchsorted(I,I);w=n<K;d[I[w],n[w]]=q[w];return d
def paved(P):
 out=np.zeros(len(P),bool);out[VT.query(sh.points(P),predicate='intersects')[0]]=True;return out
def lanes(P,R,one):
 """(near curb, far curb) right of each point, of the pavement a bus would use.
 A centerline may lie on an island, or beside its own carriageway."""
 r=ray(P,R,19);l=ray(P,-R,19);lo=-l[:,0].copy();hi=r[:,0].copy();on=paved(P)|~np.isfinite(hi)&~np.isfinite(lo)
 best=np.where(on&((hi-lo>2.9)|~np.isfinite(hi-lo)),0.,99.)
 # Two-way and hardly any room on the right: the line has strayed across the island.
 best=np.where((best==0)&~one&(hi<3.4),50.,best)
 for sg,h in((1,r),(-1,l)):
  for k in range(3):
   a,b=h[:,k],h[:,k+1];w=np.isfinite(b)&(b-a>2.9)&(a<9)&((sg>0)|one);c=a+(3 if sg<0 else 0);w&=c<best;i=np.flatnonzero(w)
   i=i[paved(P[i]+R[i]*(sg*(a[i]+b[i])/2)[:,None])];best[i]=c[i];lo[i]=a[i] if sg>0 else -b[i];hi[i]=b[i] if sg>0 else -a[i]
 return hi,-lo
def along(line,S):
 L=line.length;c=lambda s:sh.get_coordinates(sh.line_interpolate_point(line,np.clip(s,0,L)))
 P=c(S);T=c(S+1.5)-c(S-1.5);T/=np.maximum(1e-9,np.hypot(*T.T))[:,None];return P,T
# Not SEPTA's public bus network: a sports shuttle, and the night buses that stand in for the two subways keep their route.
SKIP={'FOX_BUS'}
WIDE={'EXPY':5.6,'BLVD':5.6,'RAMP':2.6,'PKWY':5.4}
EVERY=3.
def driven(ed):
 """{edge: the line a bus drives}: beside the parked cars, but never nearer to
 a curb than GAP, easing in and out of bump-outs and narrow places"""
 N=[max(2,int(math.ceil(LEN[e]/EVERY))+1) for e in ed];at=np.cumsum(N)-N;PT=[];TT=[]
 for e,n in zip(ed,N):P,T=along(lines[e],np.linspace(0,LEN[e],n));PT.append(P);TT.append(T)
 PT=np.vstack(PT);TT=np.vstack(TT);R=np.c_[-TT[:,1],TT[:,0]];one=np.repeat([not two[E[e][4]] for e in ed],N);r,l=lanes(PT,R,one);out={};how=Counter()
 for e,a,n in zip(ed,at,N):
  S=np.linspace(0,LEN[e],n);H=r[a:a+n];G=l[a:a+n];o,h=want(e,H,G,S);how[h]+=1;o=np.full(n,o)
  if h!='deck' or np.isfinite(H).any():
   w=np.arange(n);step=S[1]-S[0]
   near=lambda c:np.min(np.where(np.isfinite(c),c,1e6)[None]+np.maximum(0,np.abs(w[:,None]-w[None])*step-3)/6,1) if n<700 else np.where(np.isfinite(c),c,1e6)
   hi=near(H)-GAP;lo=-(near(G)-GAP);o=np.where(hi<lo,(np.maximum(hi,-9)+np.minimum(lo,9))/2,np.clip(o,lo,hi))
  P=PT[a:a+n]+R[a:a+n]*o[:,None];out[e]=P
 return out,how
def want(e,r,l,S):
 """how far right of the centerline a bus drives on this block"""
 if E[e][4] in bm.CLASS:return SUB[bm.CLASS[E[e][4]]][not two[E[e][4]]],'past'
 L=lines[e];one=not two[E[e][4]];mid=L.interpolate(.5,normalized=True);m=(S>min(6,LEN[e]*.2))&(S<LEN[e]-min(6,LEN[e]*.2))
 if m.sum()<2:m[:]=True
 r=r[m];l=l[m]
 for k in MT.query(mid,predicate='dwithin',distance=5):
  a=math.atan2(main[k][3]-main[k][1],main[k][2]-main[k][0]);h=head(e,L.length/2)
  if min(ang(a-h),ang(a+math.pi-h))<.3:
   w=main[k][4];return round(max(0,w/2-.55-1.75) if w>7 else 0 if one else w/4,2),'deck'
 ok=np.isfinite(r)
 if ok.mean()<.35:
  k=E[e][5].split();q=next((v for a,v in WIDE.items() if a in k),4.6);return (q-1.7 if one else max(1.75,q-2.4)),'guess'
 H=float(np.percentile(r[ok],35));ol=np.isfinite(l);G=float(np.percentile(l[ol],35)) if ol.mean()>.35 else H
 if one:
  if H+G<6.6 or G<0:return round(max((H-G)/2,H-PARK-1.5),2),'curb'
  o=H-PARK-1.5;o=max(o,(H-G)/2);return round(min(o,H-GAP),2),'curb'
 if G<0:return round(max((H-G)/2,H-PARK-1.5),2),'isle'
 o=max(1.7,H-PARK-1.5);return round(min(o,max(H-GAP,.2)),2),'curb'
_c=Counter(e[4] for e in E);two={k:v>1 for k,v in _c.items()}
def offset(P,o):
 P=np.asarray(P,float);d=np.diff(P,axis=0);d/=np.maximum(1e-9,np.hypot(*d.T))[:,None];n=np.c_[-d[:,1],d[:,0]];m=np.vstack([n[:1],n[:-1]+n[1:],n[-1:]]);m[1:-1]/=np.maximum(.5,1+(n[:-1]*n[1:]).sum(1))[:,None];return P+m*np.asarray(o).reshape(-1,1)
def cycle(id):
 """the round trip: list of ('e',edge) and ('f',points), closed"""
 D=M[id];out=[];K=sorted(D)
 for i,d in enumerate(K):
  part=[('e',x[0]) if x[0]!='free' else ('f',tuple(map(tuple,x[1]))) for x in D[d] if x[0]!='free' or len(x[1])>0];out.append(part)
 return out
def ends(x):
 if x[0]=='e':g=E[x[1]][2]
 else:g=x[1]
 return np.array(g[0]),np.array(g[-1])
M=json.load(open(Path(sys.argv[1] if len(sys.argv)>1 else '/home/user/scr/bus')/'match.json'))['route'];note=[]
def join(a,b,id):
 """from the end of one direction to the start of the other"""
 if a[0]=='e' and b[0]=='e':
  if a[1]==b[1]:return []
  if E[b[1]][0]==E[a[1]][1] and E[a[1]][4]!=E[b[1]][4]:return []
  w=bm.link(a[1],0,b[1],0,26000)
  if w is not None:
   w=w[:-1] if w and w[-1]==b[1] else w
   note.append((id,'link',round(sum(float(LEN[x]) for x in w))));return [('e',x) for x in w]
 g=float(np.hypot(*(ends(a)[1]-ends(b)[0])));note.append((id,'gap',round(g)));return []
if __name__=='__main__':
 dest=Path(sys.argv[1]);chains={}
 for id in M:
  if id in SKIP:continue
  P=cycle(id);c=[]
  for i,p in enumerate(P):
   c+=p;c+=join(p[-1],P[(i+1)%len(P)][0],id)
  q=[]
  for x in c:
   if not q or q[-1]!=x:q.append(x)
  if len(q)>1 and q[0]==q[-1]:q.pop()
  chains[id]=q
 ed=sorted({x[1] for c in chains.values() for x in c if x[0]=='e'});O,how=driven(ed)
 print(len(ed),how,[n for n in sorted(note,key=lambda n:-n[2]) if n[1]=='gap' or n[2]>1500][:30])
 json.dump({'chains':chains,'O':{str(k):np.round(v,3).tolist() for k,v in O.items()}},open(dest/'chains.json','w'))
