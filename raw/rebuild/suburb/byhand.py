"""Bridges and streets on or past the city line put right by hand. highways.py
adds them to hand/ (run highways.py after); `python byhand.py` alone rewrites only their pages."""
import json,math,zlib
from pathlib import Path
root=Path(__file__).resolve().parents[3];dest=root/'raw/rebuild/suburb/hand'
def unpack(f):return json.loads(zlib.decompress(f.read_bytes(),-15))
def pack(f,d):
 c=zlib.compressobj(9,zlib.DEFLATED,-15);f.write_bytes(c.compress(json.dumps(d,separators=(',',':')).encode())+c.flush())
def tile(d,i,j):return d.setdefault('tiles',{}).setdefault(str(i*4096+j),{})
def knights(d):
 """Knights Road over the Poquessing Creek (page 17_-16, city tile 136,-126).
 The survey has the road surface missing here and its pavement lying in the
 creek. The deck runs from bank to bank at the height of the road; its curbs
 follow the City's pavement, the sidewalks and railings are inferred."""
 A,M,B=(17475.4,-16017.2,19.3),(17485.56,-16035.19,19.5),(17494.2,-16050.4,19.68);half,walk=9.3,1.8;t=tile(d,136,-126);t['gone']=1;t['ride']=[];t['way']=[];s=0
 mix=lambda p,q,f:tuple(round(a+(b-a)*f,2) for a,b in zip(p,q));at=[mix(A,M,-.2),mix(A,M,.12),mix(A,M,.55),M,mix(M,B,.45),mix(M,B,.88),mix(M,B,1.2)]
 for a,b in zip(at,at[1:]):
  L=math.dist(a[:2],b[:2]);u=(b[0]-a[0])/L,(b[1]-a[1])/L;w=half+walk
  e=lambda p:[round(v,2) for v in(p[0]+u[1]*w,p[1]-u[0]*w,p[0]-u[1]*w,p[1]+u[0]*w,p[0],p[1])]
  t['ride'].append([a[0],a[1],a[2],b[0],b[1],b[2],half,half,walk,walk,1,1,0,0])
  t['way'].append([[a[0],a[2],a[1]],[b[0],b[2],b[1]],2*w,True,round(s,2),'primary','','',[e(a),e(b)],0,dict(sl=walk,sr=walk,pl=1,pr=1,bare=0,rail=1)]);s+=L
 # the creek bed under it: banks from both ends down to the water
 h=unpack(root/'map/17_-16.bin')[str(136*4096-126)]['h'];L=math.dist(A[:2],B[:2]);u=(B[0]-A[0])/L,(B[1]-A[1])/L;new={}
 X,Z=136*128,-126*128;point=lambda k:(X+k%33*4,Z+k//33*4)
 for k in range(1089):
  x,z=point(k);q=(x-A[0])*u[0]+(z-A[1])*u[1];o=-(x-A[0])*u[1]+(z-A[1])*u[0]
  if not -30<q<L+30 or abs(o)>60:continue
  # soften the ragged edge of the survey beside the deck
  c,r=k%33,k//33;v=h[k]/100
  if 0<c<32 and 0<r<32 and abs(o)>13 and -4<q<L+4:v=v*.4+.15*sum(h[k+n] for n in(-1,1,-33,33))/100
  if 0<q<L and abs(o)<=13:
   road=A[2]+(B[2]-A[2])*q/L;bank=min(q,L-q);v=max(14.5,road-.12-max(0,bank-4)*.95)
  elif abs(o)<=13:v=(A[2] if q<=0 else B[2])-.05 if -5<q<L+5 else v
  if round(v*100)!=h[k]:new[k]=round(v*100)
 t['h']=[n for p in sorted(new.items()) for n in p]
 # one road instead of two narrow ones on top of each other
 d['drop']=[[17489.8,-16041.0,17503.8,-16068.0],[17500.8,-16069.8,17489.8,-16041.0],[17518.5,-16102.9,17499.7,-16072.4],[17505.9,-16069.3,17518.5,-16102.9]]
 d['street']=[[2,0,10397,[[17489.8,-16041.0],[17492.7,-16047.2],[17495.9,-16054.2],[17502.2,-16069.0],[17518.5,-16102.9]]]]
 # and the asphalt narrows over 45 m
 P=[(17494.2,-16050.4),(17502.2,-16069.0),(17514,-16093.5)];W=(9.3,8,6);l=[];r=[]
 for p,q,w in((P[0],(P[0][0]-u[0],P[0][1]-u[1]),W[0]),(P[1],P[0],W[1]),(P[2],P[1],W[2])):
  n=math.dist(p,q);a=(p[0]-q[0])/n,(p[1]-q[1])/n;l.append([round(p[0]+a[1]*w,2),round(p[1]-a[0]*w,2)]);r.append([round(p[0]-a[1]*w,2),round(p[1]+a[0]*w,2)])
 t['pave']=[[l+r[::-1]]]
PLACES={'17_-16':[knights]}
def main():
 dest.mkdir(exist_ok=True)
 for n,todo in PLACES.items():
  f=dest/f'{n}.bin';d=unpack(f) if f.exists() else {}
  for g in todo:g(d)
  pack(f,d)
 (dest/'index.json').write_text(json.dumps(sorted(p.stem for p in dest.glob('*.bin'))))
if __name__=='__main__':main()
