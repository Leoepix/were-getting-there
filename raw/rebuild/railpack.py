"""Write map/rails.bin: every track, tunnel, station and timetable path.

    python overture.py; python services.py SCRATCH; python rail_survey.py SCRATCH
    node yard.cjs SCRATCH/yard.json; python railnet.py SCRATCH; python railpack.py SCRATCH
    python railtrims.py write

Metres in, centimetres out. js/rails.js draws the tracks and tunnels,
js/stations.js the stations, js/trains.js runs the services.
"""
import json,math,sys
from collections import defaultdict
from pathlib import Path
import numpy as np,shapely as sh
from scipy.spatial import cKDTree
from grade import terrain
from graph import root,pack,unpack
from railgraph import Rails
from services import KINDS
from halts import PLAT
import stations
GROUND,BRIDGE,STREET,SHELL,CUT=0,1,2,3,4;WALL=1.95
def bridge(X,g):
 """PATCO keeps to the outside of the Ben Franklin Bridge's towers, on the deck East draws."""
 row=next(r for r in unpack(root/'map/network.bin')['street'] if r[0]==13644)[6][::-1];(a,b,c)=row;y=[14.8,16.5,18.3,19.9,21.5,23.2,24.8,26.5,28.1,29.8,31.4,33.1,34.8,36.5,38.3,40]
 cen=lambda x:np.interp(x,[a[0],b[0],c[0]],[a[1],b[1],c[1]]) if x<=c[0] else c[1]+(x-c[0])*(c[1]-b[1])/(c[0]-b[0])
 def high(x):
  if x>=2150:t=min(1,(x-2150)/364);return 40+6.2*t*(2-t)
  return float(np.interp(x,1400+50*np.arange(16),y))
 S=lambda u,v,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-u)/(v-u))))
 for i in np.flatnonzero(np.isin(np.arange(len(X)),[v for e in g.e if e[4].startswith('PATCO') for v in e[:2]])&(X[:,0]>1450)&(X[:,0]<2700)&(np.abs(X[:,2]-np.vectorize(cen)(X[:,0]))<40)):
  x,yy,z=X[i];k=S(1450,1600,x)*(1-S(2520,2700,x));side=np.sign(z-cen(x));X[i,2]=z+(cen(x)+side*19.55-z)*k;X[i,1]=yy+(high(x)-.55-yy)*k
def main(scratch):
 G={m:Rails(k) for m,k in KINDS.items()};N={m:dict(np.load(scratch/f'net_{m}.npz')) for m in G};S=json.load(open(scratch/'services.json'))
 bridge(N['S']['xyz'],G['S'])
 ST,H,w=stations.build(G,N,S,log=lambda *a:None);print(len(ST),'stations, trouble:',[(s.name,s.note) for s in ST if any('no way' in n or 'no flight' in n for n in s.note)])
 plats=[(p['poly'],st) for st in ST for p in st.plats];pt=sh.STRtree([p[0] for p in plats])
 el=w.elL;eltree=cKDTree(el[:,[0,2]]);street=w.street
 tracks=[];piers=[];poles=[];count=defaultdict(float);live={m:{int(i)%G[m].n for s in S if s['mode']==m for r in s['runs'] for i in r['e']} for m in G}
 for m,g in G.items():
  n=N[m];X=n['xyz'];use=n['use'];tun=n['under'];E=[]
  for i in range(g.n):
   a,b=g.a[i],g.b[i]
   if not(use[a] and use[b]) or g.len[i]<.02:continue
   if m=='T' and g.e[i][5]=='light_rail' and False:continue
   if g.e[i][2]=='t' and i not in live[m] and not(tun[a] or n['mouth'][a]) :continue
   if g.e[i][2]=='t' and i not in live[m] and not(tun[b] or n['mouth'][b]):continue
   if m=='T' and i and g.e[i][5]=='light_rail' and not(tun[a] or tun[b]) and X[a,0]<-7000:pass
   if m=='S' and i not in live[m] and not g.e[i][4] and eltree.query((X[a]+X[b])[[0,2]]/2)[0]<14:continue   # the El's own crossovers
   if m=='S':
    d,j=eltree.query((X[a]+X[b])[[0,2]]/2)
    if g.e[i][5]=='light_rail' or d<el[j][3]+3.4 and abs(X[a,1]-el[j][1])<2.2 or g.e[i][4]=='Market-Frankford Line' and d<30:continue
   # Crossovers and stubs no service uses, where the two ends' heights cannot be true.
   if i not in live[m] and abs(X[a,1]-X[b,1])>.075*max(1.,math.hypot(*(X[a]-X[b])[[0,2]])):continue
   E.append(i)
  # Trolley tunnel track is tagged light_rail and belongs to T alone.
  E=np.array(E);A,B=g.a[E],g.b[E];mid=(X[A]+X[B])/2;t=(X[B]-X[A])[:,[0,2]];ln=np.hypot(*t.T);t/=np.maximum(ln,1e-6)[:,None];nn=np.column_stack([-t[:,1],t[:,0]]);tree=cKDTree(mid[:,[0,2]])
  kind=np.zeros(len(E),int);side=np.zeros((len(E),2))
  for k,i in enumerate(E):
   x,y,z=mid[k];e=g.e[i][2]
   if e=='t':kind[k]=SHELL;continue
   gs=[v for o in(-1.7,0,1.7) if (v:=terrain(x+nn[k,0]*o,z+nn[k,1]*o)) is not None];top=max(gs) if gs else None
   if top is None:kind[k]=BRIDGE if e=='b' else GROUND;continue
   # The land grid counts a viaduct's wide deck as ground in places, so a mapped bridge stays one unless land rises over it.
   if e=='b' and (min(gs)<y-1.2 or top<y+.6):kind[k]=BRIDGE
   elif m=='T' and top>y+3:kind[k]=STREET if street.paved(x,z) else GROUND
   elif m!='T' and top>y+(5.0 if m=='R' else 4.6):kind[k]=SHELL   # trolleys have no tunnel but the mapped one
   elif m!='T' and abs((terrain(x,z) or 99)-y)<.45 and street.paved(x,z):kind[k]=STREET   # level crossing
   elif top>y+(.3 if m!='T' or not street.paved(x,z) else .6):kind[k]=CUT
   elif min(gs)<y-2.2:kind[k]=BRIDGE
   elif m=='T' and street.paved(x,z):kind[k]=STREET
  # No tunnel shell where its roof would stand out of the ground on both sides: that is an open cut.
  for k in np.flatnonzero(kind==SHELL):
   x,y,z=mid[k];gs=[v for o in(-7,-4,0,4,7) if (v:=terrain(x+nn[k,0]*o,z+nn[k,1]*o)) is not None]
   if gs and max(gs)<y+stations.CEIL[m]+.1:kind[k]=CUT
  # A road bridge over open track reads as land above it. The track under it is no tunnel.
  sky=np.flatnonzero(kind!=SHELL);open_=cKDTree(mid[sky][:,[0,2]]);tubes=np.array([g.e[i][2]=='t' for i in E])
  for k in np.flatnonzero((kind==SHELL)&~tubes):
   way=[j for j in open_.query_ball_point(mid[k][[0,2]],26)];o=np.array([(mid[sky[j]][[0,2]]-mid[k][[0,2]]) for j in way]).reshape(-1,2)
   al=o@t[k];sl=np.abs(o@np.array([-t[k][1],t[k][0]]))<3
   if (sl&(al>0)).any() and (sl&(al<0)).any():kind[k]=5
  kind[kind==5]=CUT
  # The survey has no curbs where a highway was being rebuilt (Girard Avenue at I-95): track that keeps
  # to the middle of a mapped street is in its pavement all the same.
  if m=='T':
   for k in np.flatnonzero((kind==GROUND)|(kind==BRIDGE)|(kind==CUT)):
    if terrain(*mid[k][[0,2]]) is not None and w.on_street(mid[k][[0,2]],t[k]):kind[k]=STREET
  # Single odd pieces between two of the same kind follow their neighbours.
  touch=defaultdict(list)
  for k in range(len(E)):touch[A[k]].append(k);touch[B[k]].append(k)
  for _ in range(2):
   for k in range(len(E)):
    r=[kind[q] for v in(A[k],B[k]) for q in touch[v] if q!=k and abs(t[q]@t[k])>.9]
    if len(r)>1 and len(set(r))==1 and r[0]!=kind[k] and ln[k]<9 and {r[0],kind[k]}<= {GROUND,STREET,CUT}:kind[k]=r[0]
  # What lies on each side of an enclosed track: a wall, a neighbour or a platform.
  for k in np.flatnonzero((kind==SHELL)|(kind==CUT)):
   x,y,z=mid[k];near=tree.query_ball_point((x,z),10.2)
   for s,sg in enumerate((-1,1)):
    q=sh.Point(x+nn[k,0]*sg*(stations.EDGE[m]+.35),z+nn[k,1]*sg*(stations.EDGE[m]+.35))
    if any(abs(plats[j][1].y-y)<1.8 and plats[j][1].mode==m for j in pt.query(q,'within')):side[k,s]=0;continue
    best=99
    for j in near:
     o=(mid[j]-mid[k])[[0,2]];v=o@nn[k]*sg
     if 2.4<v<best and abs(o@t[k])<4.5 and abs(mid[j,1]-y)<1.3 and abs(t[j]@t[k])>.9 and kind[j] in(kind[k],SHELL,CUT):best=v
    side[k,s]=-best/2 if best<9.8 else WALL
    if best>=9.8 and any(1.2<(o:=(mid[j]-mid[k])[[0,2]])@nn[k]*sg<=2.4+WALL and abs(o@t[k])<4 and abs(mid[j,1]-y)<1.3 for j in near if j!=k):side[k,s]=-max(1.2,min((mid[j]-mid[k])[[0,2]]@nn[k]*sg for j in near if j!=k and 1.2<(mid[j]-mid[k])[[0,2]]@nn[k]*sg<=2.4+WALL and abs((mid[j]-mid[k])[[0,2]]@t[k])<4)/2)
  # Chains of like pieces between joints.
  done=np.zeros(len(E),bool)
  def grow(k,v):
   out=[]
   while True:
    r=[q for q in touch[v] if not done[q]];r=[q for q in r if kind[q]==kind[k]]
    if len(touch[v])!=2 or len(r)!=1:return out
    q=r[0];done[q]=True;f=A[q]==v;out.append((q,f));v=B[q] if f else A[q];k=q
  for k0 in range(len(E)):
   if done[k0]:continue
   done[k0]=True;fw=grow(k0,B[k0]);bw=grow(k0,A[k0]);ch=[(q,not f) for q,f in bw[::-1]]+[(k0,True)]+fw
   P=[X[A[q] if f else B[q]] for q,f in ch]+[X[B[ch[-1][0]] if ch[-1][1] else A[ch[-1][0]]]];P=np.array(P);K=kind[k0];lr=[(side[q][::1] if f else side[q][::-1]) for q,f in ch]
   if K in(GROUND,BRIDGE,STREET):keep=thin(P);P=P[keep];lr=None
   count[m,int(K)]+=np.hypot(*np.diff(P[:,[0,2]],axis=0).T).sum()
   Q=np.round(P*100).astype(int);d=np.vstack([Q[:1],np.diff(Q,axis=0)]).ravel().tolist()
   tracks.append([m,int(K),d]+([[int(round(v*10)) for v in np.array(lr).ravel()]] if lr else []))
   if K==BRIDGE:
    L=np.r_[0,np.hypot(*np.diff(P[:,[0,2]],axis=0).T).cumsum()]
    for q in np.arange(9,L[-1]-4,22):
     c=np.array([np.interp(q,L,P[:,i]) for i in range(3)]);j=min(len(P)-2,int(np.searchsorted(L,q,'right')-1));u=P[j+1]-P[j];u=u[[0,2]]/max(1e-6,np.hypot(*u[[0,2]]))
     if m=='S' and 1400<c[0]<2700 and abs(c[2]+130)<140:continue
     for off in(0,3,-3,6,-6,9,-9):
      x,z=c[[0,2]]+u*off;gr=terrain(x,z);y=c[1]
      if gr is None or y-gr<3.2:continue
      if street.paved(x,z) or w.near(sh.Point(x,z),.6) or w.rail(x,z,2.6,-99,y-2) or any(s[0].distance(sh.Point(x,z))<1.4 for s in w.stairs):continue
      piers.append([round(float(x),2),round(float(y),2),round(float(z),2),round(float(gr),2),round(math.atan2(-u[1],u[0]),3)]);break
  if m!='S':wires(m,g,X,tun,S,tree,mid,t,nn,kind,w,street,pt,poles)
 print({f'{a}{b}':round(v/1000,1) for (a,b),v in count.items()},'km;',len(tracks),'chains',len(piers),'piers',len(poles),'poles')
 # ---- buildings that are really the stations and canopies drawn here ----
 omit=set();trim={}
 zone=[p['whole'] for st in ST if not st.under for p in st.plats]+[stations.foot(q[1:4:2],(q[4],q[6]),q[7],.3) for st in ST for q in st.S if q[0] in'or'];zt=sh.STRtree(zone)
 for m,g in G.items():
  for r in(r for s in S if s['mode']==m for r in s['runs']):
   n=np.r_[g.a[r['e'][0]],g.b[r['e']]];X=N[m]['xyz'][n];sky=~N[m]['under'][n]
   # A tunnel whose roof is not yet under the ground takes its room from a house as open track does: 40th Street's portal.
   for q in np.flatnonzero(~sky):
    gr=terrain(X[q,0],X[q,2]);sky[q]=gr is not None and X[q,1]+stations.CEIL[m]>gr+.3
   for part in np.split(np.arange(len(n)),np.flatnonzero(np.diff(sky.astype(int)))+1):
    if sky[part[0]] and len(part)>1:
     L=X[part][:,[0,2]]
     for a in range(0,len(L)-1,12):zone.append(sh.LineString(L[a:a+13]).buffer(1.75,cap_style='flat'));zone[-1]=(zone[-1],float(np.median(X[part][a:a+13,1])))
 zone=[z if isinstance(z,tuple) else (z,None) for z in zone];cut=defaultdict(list);seen={}
 for z,y in zone:
  for poly,h,fid,rings in w.near(z,0):
   if poly.intersection(z).area<.25:continue
   c=poly.representative_point();gr=terrain(c.x,c.y)
   if y is not None and gr is not None and gr+h<y-1:continue
   cut[fid].append(z);seen[fid]=(poly,h)
 for fid,zs in cut.items():
  poly,h=seen[fid];lap=sh.union_all(zs).intersection(poly).area
  if poly.area>4000 and h>12 and poly.centroid.x>-6000 and lap>.04*poly.area:continue   # built over the railway: 30th Street, the Convention Center
  if lap>.45*poly.area:omit.add(fid);continue
  # What is left of a building may fall in several pieces, as the airport does along its railway.
  left=[q for q in stations.polys(sh.make_valid(poly.difference(sh.union_all(zs).buffer(.35,join_style='mitre'))).buffer(0)) if q.area>(6 if poly.area<4000 else 60)]
  if not left:omit.add(fid)
  else:trim[str(fid)]=[[[[round(x,2),round(z,2)] for x,z in r.coords[:-1]] for r in(q.exterior,*q.interiors)] for q in left]
 for st in ST:
  if hasattr(st,'house'):omit.add(st.house['id']);trim.pop(str(st.house['id']),None)
 print(len(omit),'footprints replaced',len(trim),'trimmed')
 # ---- stations and services ----
 # Second exits, by the head of their stairs, that end in a bank, against a
 # raised platform end or in a landing cut off from the rest of the station.
 SHUT=[(-1901.38,-12291.62),(-1425.98,-8567.34),(-2309.37,-12505.67),(-169.27,-163.48),(-2674.34,-164.52),(-2377.22,-10910.98)]
 for st in ST:st.S=[q for q in st.S if not any(abs(q[1]-x)+abs(q[3]-z)<1.5 for x,z in SHUT)]
 cm=lambda v:round(float(v)*100)
 names={};out=[]
 for i,st in enumerate(ST):
  st.i=i;c=np.mean([p['poly'].centroid.coords[0] for p in st.plats],axis=0);P=[]
  for p in st.plats:
   k=range(0,len(p['L'].s),2);L=p['L'];cen=[float(EDGE/2+f/2)*p['g'] for EDGE,f in((stations.EDGE[st.mode],p['far'][j]) for j in k)]
   P.append(dict(roof=p['roof'],shed=p['shed'],pad=[round(float(v),1) for v in p.get('raised',[])],isl=int(p['isl']),up=p['up'],g=p['g'],c=[[round(float(v),2) for v in(*L.at(L.s[j],o),st.height(p,*L.at(L.s[j],o)))] for j,o in zip(k,cen)],w=[round(float(p['far'][j]-stations.EDGE[st.mode]),2) for j in k]))
  out.append(dict(n=st.name,m=st.mode,l=sorted(st.lines),u=int(st.under),c=[round(float(v),2) for v in c],y=round(st.y,2),mezz=round(st.mezz,2) if hasattr(st,'mezz') else None,F=st.F,S=st.S,W=st.W,E=st.E,C=st.C,P=P,fact=st.fact,**({'house':st.house} if hasattr(st,'house') else {})))
 sv=[]
 for s in S:
  g=G[s['mode']];X=N[s['mode']]['xyz'];runs=[]
  for ri,r in enumerate(s['runs']):
   n=np.r_[g.a[r['e'][0]],g.b[r['e']]];P=X[n];keep=thin(P,.03);L=np.r_[0,np.hypot(*np.diff(P[:,[0,2]],axis=0).T).cumsum()]
   Q=np.round(P[keep]*100).astype(int);L2=np.r_[0,np.hypot(*np.diff(P[keep][:,[0,2]],axis=0).T).cumsum()]
   runs.append(dict(p=np.vstack([Q[:1],np.diff(Q,axis=0)]).ravel().tolist(),st=[[name,round(float(np.interp(q,L,np.interp(L,L[keep],L2))),2),(v.i if v else -1),int(sd)] for name,q,v,sd in H[s['id'],ri]],split=(round(float(np.interp(L[r['split']],L[keep],L2)),1) if 'split' in r else None)))
  sv.append({k:s[k] for k in('id','name','art','mode','ends','head','cars','to')}|dict(runs=runs))
 extra=[[ [[round(x,2),z2] for x,z2 in ((c[0],round(c[1],2)) for c in PLAT[k][1].exterior.coords[:-1])],4.4 if PLAT[k][2]<0 else 16.42] for k in range(len(PLAT)) if PLAT[k][1].geom_type=='Polygon' and -1660<PLAT[k][1].centroid.x<-1480 and -560<PLAT[k][1].centroid.y<-380 and not any(PLAT[k][1].intersection(q).area>50 for q,_ in plats)]
 pack(root/'map/rails.bin',dict(tracks=tracks,piers=piers,poles=poles,stations=out,services=sv,omit=sorted(omit),trim=trim,extra=extra));print((root/'map/rails.bin').stat().st_size//1024,'KB')
def wires(m,g,X,tun,S,tree,mid,t,nn,kind,w,street,pt,poles):
 """Poles for the overhead wire: one beside one or two tracks, a gantry over more, pairs across a street."""
 seen=[];step=48 if m=='R' else 36
 def clear(x,z,y):
  q=sh.Point(x,z);i=tree.query_ball_point((x,z),2.25 if m=='R' else 1.9)
  return not any(abs(mid[j,1]-y)<7 for j in i) and not street.paved(x,z) and not w.near(q,.35) and not len(pt.query(q,'dwithin',.5)) and not any(s[0].distance(q)<.9 for s in w.stairs)
 for r in(r for s in S if s['mode']==m for r in s['runs']):
  n=np.r_[g.a[r['e'][0]],g.b[r['e']]];P=X[n];L=np.r_[0,np.hypot(*np.diff(P[:,[0,2]],axis=0).T).cumsum()];last=-99
  for q in np.arange(10,L[-1]-5,6):
   if q-last<step:continue
   i=min(len(P)-2,int(np.searchsorted(L,q,'right')-1));
   if tun[n[i]] or tun[n[i+1]]:continue
   u=(P[i+1]-P[i])[[0,2]];l=np.hypot(*u)
   if l<.05:continue
   u=u/l;f=(q-L[i])/max(1e-6,L[i+1]-L[i]);c=P[i]+(P[i+1]-P[i])*f;v=np.array([-u[1],u[0]])
   if any(abs(d@u)<step*.72 and lo-1.2<d@v<hi+1.2 and abs(y-c[1])<3 for o,lo,hi,y in seen if abs((d:=c[[0,2]]-o)[0])<70 and abs(d[1])<70):last=q;continue
   near=[j for j in tree.query_ball_point(c[[0,2]],36) if abs((mid[j]-c)[[0,2]]@u)<3.5 and abs(mid[j,1]-c[1])<1.6 and abs(t[j]@u)>.93]
   if any(kind[j]==SHELL for j in tree.query_ball_point(c[[0,2]],3)):continue
   off=sorted(float((mid[j]-c)[[0,2]]@v) for j in near)or[0.];lo=hi=0.
   for o in off:
    if 0<=o-hi<9.5:hi=o
   for o in off[::-1]:
    if 0<=lo-o<9.5:lo=o
   if m=='T':
    # Paved streets: from curb to curb.
    ends=[]
    for e,b in((-1,lo),(1,hi)):
     for d in np.arange(1.9,11,.5):
      x,z=c[[0,2]]+v*(b+e*d)
      if clear(x,z,c[1]) and clear(*(c[[0,2]]+v*(b+e*(d+.45))),c[1]):ends.append(b+e*(d+.45));break
     else:ends.append(None)
   else:
    ends=[(b+e*d) if(d:=next((d for d in(3.05,3.4,3.9,4.5,5.2,6.5,8) if clear(*(c[[0,2]]+v*(b+e*d)),c[1])),None)) else None for e,b in((-1,lo),(1,hi))]
    if hi-lo<5.2 and None not in ends:ends[0 if abs(ends[0]-lo)>abs(ends[1]-hi)+.05 else 1]=None
   if ends==[None,None] or (m=='R' and hi-lo>10 and None in ends) or m=='T' and None in ends and max(hi-lo,0)>9:continue
   gr=[None if e is None else terrain(*(c[[0,2]]+v*e)) for e in ends]
   gr=[None if e is None else round(float(min(c[1] if h is None else h,c[1]+3)),2) for e,h in zip(ends,gr)]
   seen.append((c[[0,2]],lo,hi,c[1]));last=q
   poles.append([*[round(float(k),2) for k in c],round(math.atan2(v[0],v[1]),3),*[None if e is None else round(e,2) for e in ends],*gr,round(lo,2),round(hi,2),int(m=='T')])
def thin(P,tol=.035):
 """Points a straight line cannot stand in for, in plan and height."""
 keep=np.zeros(len(P),bool);keep[[0,-1]]=True;todo=[(0,len(P)-1)]
 while todo:
  a,b=todo.pop()
  if b-a<2:continue
  d=P[b]-P[a];l=d@d;q=P[a+1:b]-P[a];f=np.clip(q@d/l,0,1) if l>1e-9 else np.zeros(len(q));e=np.abs(q-f[:,None]*d)@np.array([1,.7,1]);i=int(e.argmax())
  if e[i]>tol or np.hypot(d[0],d[2])>90:i=i if e[i]>tol else len(q)//2;keep[a+1+i]=True;todo+=[(a,a+1+i),(a+1+i,b)]
 return np.flatnonzero(keep)
if __name__=='__main__':main(Path(sys.argv[1]).resolve())
