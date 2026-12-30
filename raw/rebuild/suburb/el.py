"""The El from the city line to 69th Street, in the schema of map/metro.bin.

    python el.py        # puts it in map/suburb/rails.bin; railbuild.py does so too

Track and platforms are mapped (Overture). Both stations stand on the ground,
so the rails follow the 8 m survey; which end of a platform its steps are at is
an estimate. js/suburb-rail.js puts these points before the city's.
"""
import sys
from common import *
sys.path.insert(1,str(root/'raw/rebuild'))
from scipy.ndimage import gaussian_filter1d
STEP3=3
def build():
 import pyarrow.compute as pc
 M=unpack(root/'map/metro.bin');L=np.array(M['line'],float);join=L[0,[0,2]];G=np.load(WORK/'ground.npy',mmap_mode='r')
 def ground(P):
  u=(P[:,0]-X0)/8;v=(P[:,1]-Z0)/8;i,j=np.floor(u).astype(int),np.floor(v).astype(int);a,b=u-i,v-j
  return G[j,i]*(1-a)*(1-b)+G[j,i+1]*a*(1-b)+G[j+1,i]*(1-a)*b+G[j+1,i+1]*a*b
 t=table('segment');t=t.filter(pc.equal(t['class'],'subway'));E=[]
 for n,q in zip(t['names'].to_pylist(),shapes('segment',t)):
  if q.distance(sh.Point(-8100,-1135))<900 and n and n.get('primary')=='Market-Frankford Line':E.append(q)
 near=lambda x,z:lambda q:q.distance(sh.Point(x,z))
 lines=sh.line_merge(sh.union_all(E));lines=list(getattr(lines,'geoms',[lines]))
 # Along the platforms each track is the one passing its middle; east of them the two long pieces.
 P=np.vstack([np.array(q.coords) for q in (sh.segmentize(q,1) for q in E)])
 def follow(x0,z0,want):
  """Walk one track westward from the joint, nearest mapped points ahead."""
  p=np.array([x0,z0]);d=np.array([-1.,-.2]);out=[p]
  for _ in range(900):
   u=P-p;r=np.hypot(*u.T);k=(r>1.2)&(r<9)&(u@d>.82*r)
   if not k.any():break
   c=np.flatnonzero(k);score=r[c]+abs((P[c]-p)@np.array([-d[1],d[0]])+want*.0)*2;q=P[c[score.argmin()]];v=(q-p)/np.hypot(*(q-p));d=d*.6+v*.4;d/=np.hypot(*d);p=q;out.append(p)
   if p[0]<-8222:break
  return np.array(out)
 n=np.array([L[2,2]-L[0,2],-(L[2,0]-L[0,0])]);n/=np.hypot(*n);sides=[]
 for s in(1,-1):
  a=join+n*2.02*s;a=P[np.hypot(*(P-a).T).argmin()];sides.append(follow(*a,s))
 A,B=(sh.LineString(q) for q in sides);print('tracks',[tuple(q.coords[-1]) for q in(A,B)],A.length,B.length)
 # Evenly along one track, with the foot of its normal on the other.
 mid=[];half=[]
 for s in np.arange(0,A.length,STEP3):
  p=np.array(A.interpolate(s).coords[0]);q=np.array(B.interpolate(B.project(sh.Point(p))).coords[0]);mid.append((p+q)/2);half.append(np.hypot(*(p-q))/2)
 mid=gaussian_filter1d(np.array(mid),2,axis=0,mode='nearest');mid[0]=join
 a=np.r_[0,np.hypot(*np.diff(mid,axis=0).T).cumsum()];s=np.arange(0,a[-1],STEP3);C=np.column_stack([np.interp(s,a,mid[:,k]) for k in(0,1)]);half=gaussian_filter1d(np.interp(s,a,half),3)
 k=min(20,len(half));half[:k]=2.02+(half[:k]-2.02)*np.linspace(0,1,k)
 return M,L,C,half,ground,s
def make():
 M,L,C,half,ground,s=build();T=np.gradient(C,axis=0);T/=np.hypot(*T.T)[:,None];N=np.column_stack([-T[:,1],T[:,0]])*-1   # to the right of eastbound travel
 # At 69th Street the platform between the second and third track; the first has its own, left out.
 f=np.clip((half-2.6)/5.2,0,1);f=f*f*(3-2*f);C=C+N*(1.8*f)[:,None];half=half-1.8*f
 g=ground(C);Y=gaussian_filter1d(g,12,mode='nearest')+.4;w=np.clip(1-np.arange(len(Y))/25,0,1);Y+=(L[0,1]-Y[0])*w*w*(3-2*w)
 at=lambda i,v:ground((C[i]+N[i]*v)[None])[0];i=lambda x,z:int(np.hypot(*(C-[x,z]).T).argmin());n=len(C)-1;S=lambda k:(n-k)*3;st=[]
 k=i(-8160,-1118);e=S(k)+63;st.append(['69th St Transit Center',S(k),1,0,round(float(Y[k]),2),[[-1,0,e,0,round(float(at(n-e//3,0)),2),0]]])
 k=i(-7567,-1333);d=[]
 for side in(-1,1):
  a=S(k)-18;b=n-(a-12)//3;v=round(float(at(b,side*8.5)),2);d.append([-1,side,a,8.5,v,v])
 st.append(['Millbourne',S(k),0,0,round(float(Y[k]),2),d])
 out=[[round(float(v),2) for v in(C[j,0],Y[j],C[j,1],half[j],g[j])]+[1] for j in range(n,0,-1)]
 print(n,'points,',n*3,'m; steepest',round(float(abs(np.diff(Y)).max()/3*100),2),'%; stations',st);return dict(line=out,stations=st)
if __name__=='__main__':
 from graph import pack
 f=dest/'rails.bin';D=unpack(f);D['el']=make();pack(f,D)
