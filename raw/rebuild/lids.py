"""Find where the Vine Street Expressway is really open and really covered.

    python lids.py SCRATCH

Reads the ground and deck returns of the 2022 survey (survey.py) along the
trench. The highest return in a half-metre cell is either the street and the
parks on its covers or the roadway in the cut. Writes vine-lids.json: one
outline for each cover, in metres east and south of City Hall."""
import concurrent.futures as cf,io,json,math,sys
from pathlib import Path
import laspy,numpy as np,shapely as sh
from pyproj import Transformer
from scipy import ndimage as nd
from graph import unpack,root
from survey import get,utm,EAST
def points(cache,x0,z0,x1,z1,classes=(2,17),depth=9):
 e=json.loads(get('ept.json',cache));lo=np.array(e['bounds'][:3]);size=e['bounds'][3]-lo[0]
 c=utm(np.array([[x0,z0],[x1,z0],[x0,z1],[x1,z1]],float));a=c.min(0);b=c.max(0);nodes=set();todo=['0-0-0-0']
 while todo:
  for k,n in json.loads(get(f'ept-hierarchy/{todo.pop()}.json',cache)).items():
   d,x,y,_=map(int,k.split('-'));s=size/2**d
   if d>depth or lo[0]+x*s>b[0] or lo[0]+(x+1)*s<a[0] or lo[1]+y*s>b[1] or lo[1]+(y+1)*s<a[1]:continue
   if n==-1:todo.append(k)
   elif n:nodes.add(k)
 def one(k):
  l=laspy.read(io.BytesIO(get(f'ept-data/{k}.laz',cache)));X=np.asarray(l.x);Y=np.asarray(l.y);c=np.asarray(l.classification)
  m=(X>a[0])&(X<b[0])&(Y>a[1])&(Y<b[1])&np.isin(c,classes)
  return np.column_stack([X[m],Y[m],np.asarray(l.z)[m]])
 with cf.ThreadPoolExecutor(16) as pool:q=np.concatenate(list(pool.map(one,sorted(nodes))))
 lon,lat=Transformer.from_crs(26918,4269,always_xy=True).transform(q[:,0],q[:,1])
 return np.column_stack([(np.array(lon)+75.1636)*EAST,(39.9524-np.array(lat))*110990,q[:,2]])
# The westbound centerline, and the height halfway between street and cut.
chain=[20199,20237,20327,20369,20494]
X=[-1100,-1065,-1010,-880,-720,-600,-400,-250,-150,0,100,200,400,550,650,705,750,800,824]
middle=[5.5,4.75,4.05,5.3,6.1,6.1,6,6.8,7.85,9,10.1,10.15,9.05,8,7.1,7.75,9,10.5,11.3]
def line():
 roads=unpack(root/'map/network.bin')['street'];out=[]
 for a,b in zip(chain,chain[1:]):out+=next(r[6] if r[2]==a else r[6][::-1] for r in roads if {r[2],r[3]}=={a,b})
 return sh.LineString(out+[[872,-487.1]]).simplify(.08)
def main(cache):
 ax=line();P=np.concatenate([points(cache,a,-960,a+500,-400) for a in(-1100,-600,-100,400)])
 q=sh.points(P[:,0],P[:,1]);s=sh.line_locate_point(ax,q);on=lambda d:sh.get_coordinates(sh.line_interpolate_point(ax,np.clip(d,0,ax.length)))
 f=on(s);t=on(s+.5)-on(s-.5);w=P[:,:2]-f;o=(t[:,0]*w[:,1]-t[:,1]*w[:,0])/np.hypot(*t.T)
 m=(np.abs(o)<34)&(np.hypot(*w.T)<34)&(s>1)&(s<ax.length-1);s,o,up=s[m],o[m],P[m,2]-np.interp(f[m,0],X,middle)
 S,O=int(ax.length*2)+1,136;hi=np.full(S*O,-99.);np.maximum.at(hi,(s*2).astype(int)*O+((o+34)*2).astype(int),up);hi=hi.reshape(S,O)
 high=nd.uniform_filter(np.where(hi>0,1.,np.where(hi>-99,-1.,0)),5)>0
 middle_lane=high[:,58:98].mean(1)>.5;edge=np.flatnonzero(np.diff(middle_lane.astype(int)));out=[]
 offs=np.arange(58,98)
 def cross(i):
  # The abutment is a straight line across the cut. Fit it.
  want=middle_lane[i+1];at=[]
  for k in offs:
   d=[j for j in range(max(1,i-24),min(S-1,i+25)) if high[j,k]==want and high[j-1,k]!=want]
   at.append(min(d,key=lambda j:abs(j-i)) if d else np.nan)
  at=np.array(at,float);good=np.isfinite(at)
  for _ in range(4):
   c=np.polyfit(offs[good]/2-34,at[good]/2,1);good&=np.abs(np.polyval(c,offs/2-34)-at/2)<max(.6,2*np.nanstd((np.polyval(c,offs/2-34)-at/2)[good]))
  return c
 def side(c,o):
  d=np.polyval(c,o);p=on([d])[0];t=on([d+.5])[0]-on([d-.5])[0];t=t/np.hypot(*t);return [round(float(p[0]-t[1]*o),2),round(float(p[1]+t[0]*o),2)]
 for a,b in zip(edge,edge[1:]):
  if not middle_lane[a+1] or b-a<8:continue
  A,B=cross(a),cross(b);r=np.arange(-20,41,4.)
  out.append([side(A,o) for o in r]+[side(B,o) for o in r[::-1]]);print(np.round(on([a/2,b/2]).ravel(),1),'slant',round(A[0],2),round(B[0],2))
 (Path(__file__).parent/'vine-lids.json').write_text(json.dumps(out))
if __name__=='__main__':main(Path(sys.argv[1]).resolve()/'ept')
