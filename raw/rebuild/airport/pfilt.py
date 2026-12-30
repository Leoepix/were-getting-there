import sys;sys.path.insert(0,'/tmp/air')
from planes import *
from PIL import Image,ImageDraw
C=np.load('cls.npz');PV=nd.gaussian_filter((C['P']>128).astype(np.float32),8)
out=[]
for t,x,z,h,ref,s in json.load(open('planes.json')):
  L=TYPES[t][0];cx,cz=x+L/2*math.cos(h),z+L/2*math.sin(h);i,j=int(cz-z0),int(cx-x0)
  gate=ref is not None
  air=[PV[min(PV.shape[0]-1,max(0,int(z+math.sin(h+a)*d-z0))),min(PV.shape[1]-1,max(0,int(x+math.cos(h+a)*d-x0)))] for a in(1.2,-1.2,.0,3.1) for d in(28,)]
  ok=s>=.42 if gate else s>.6 and np.mean(air)>.55 and not(-7300<cx<-6500 and cz<8400) and not(cx>-5650 and cz<7750) and cz>7100
  if ok:out.append([t,x,z,h,ref,s])
json.dump(out,open('planes2.json','w'));print(len(out),collections.Counter(o[0] for o in out))
def view(a,b,c,d,fn):
  im=Image.fromarray((np.clip(C['I'][int(b-z0):int(d-z0),int(a-x0):int(c-x0)].astype(np.float32),0,1)*200).astype('u1')).convert('RGB');k=1600/im.width;im=im.resize((1600,int(im.height*k)));dr=ImageDraw.Draw(im)
  for t,x,z,h,ref,s in out:
    p=[((x+u*math.cos(h)-v*math.sin(h)-a)*k,(z+u*math.sin(h)+v*math.cos(h)-b)*k) for u,v in shape(t).exterior.coords];dr.line(p,fill='red' if ref else 'yellow');dr.text(p[0],f'{t} {ref} {s}',fill='cyan')
  im.save(fn)
view(-7750,7650,-6050,9000,'v1.jpg');view(-9300,8600,-7000,10300,'v2.jpg')
