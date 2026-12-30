"""1 m height rasters from the 2022 laser survey: dsm.py packer ; dsm.py tioga ; ... (names in BOX)"""
import where
import concurrent.futures as cf,io,json,math,sys,urllib.request,numpy as np,laspy,pathlib,time
from pyproj import Transformer
URL='https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/entwine/geoid18/9848/'
E=111320*math.cos(math.radians(39.9524));T=Transformer.from_crs(4269,26918,always_xy=True);C=pathlib.Path('ept');C.mkdir(exist_ok=True)
BOX={'autos':(300,6640,1980,7200,9),'yard':(2080,5040,2680,6120,10),'packer':(1500,3300,2800,5300,9),'south':(300,5300,2950,7200,8),'tioga':(5800,-3500,7800,-2600,9),'navy':(-2700,6300,-300,7700,8),'girard':(-5300,4300,-2700,6600,8),'breeze':(-3900,2200,-2600,3600,8),'mifflin':(-5300,8700,-4300,9400,8),'delaware':(1750,-900,2450,3300,8),'fishtown':(2200,-2000,3850,-800,8),'richmond':(3800,-2950,5900,-2100,8),'bridesburg':(7000,-6300,9200,-3100,8)}
def get(p):
  f=C/p.replace('/','_')
  if f.exists():return f.read_bytes()
  for i in range(4):
    try:b=urllib.request.urlopen(URL+p,timeout=40).read();break
    except Exception:
      if i==3:raise
  t=f.with_suffix('.p%d'%id(b));t.write_bytes(b);t.rename(f);return b
def utm(x,z):return T.transform(-75.1636+np.asarray(x)/E,39.9524-np.asarray(z)/110990)
def main(name):
  x0,z0,x1,z1,D=BOX[name];t0=time.time();e=json.loads(get('ept.json'));lo=e['bounds'][:3];S=e['bounds'][3]-lo[0]
  ux,uy=utm([x0,x1,x0,x1],[z0,z0,z1,z1]);bx=(min(ux),min(uy),max(ux),max(uy))
  def hit(d,x,y):
    s=S/2**d;return lo[0]+x*s<bx[2] and lo[0]+(x+1)*s>bx[0] and lo[1]+y*s<bx[3] and lo[1]+(y+1)*s>bx[1]
  nodes=[];todo=['0-0-0-0'];seen=set()
  with cf.ThreadPoolExecutor(24) as P:
    while todo:
      nx=[]
      for h in P.map(lambda r:json.loads(get(f'ept-hierarchy/{r}.json')),todo):
        for k,n in h.items():
          d,x,y,z=map(int,k.split('-'))
          if d>D or not hit(d,x,y):continue
          if n==-1:nx.append(k)
          elif n and k not in seen:seen.add(k);nodes.append(k)
      todo=nx
    print(name,len(nodes),flush=True);W,H=x1-x0,z1-z0;top=np.full(W*H,-99,np.float32);gnd=np.full(W*H,999,np.float32)
    # affine fit utm->local (area is small)
    gx,gz=np.meshgrid(np.linspace(x0,x1,5),np.linspace(z0,z1,5));u=np.column_stack([*utm(gx.ravel(),gz.ravel()),np.ones(25)]);u0=u[0].copy();u0[2]=0
    A=np.linalg.lstsq(u-u0,np.column_stack([gx.ravel(),gz.ravel()]),rcond=None)[0]
    def rd(k):
      l=laspy.read(io.BytesIO(get(f'ept-data/{k}.laz')));c=np.asarray(l.classification);k=~np.isin(c,(7,18));p=np.column_stack([np.asarray(l.x)[k],np.asarray(l.y)[k],np.ones(k.sum())])-u0
      q=p@A;y=np.asarray(l.z)[k];i=np.floor(q[:,0]-x0).astype(int);j=np.floor(q[:,1]-z0).astype(int);m=(i>=0)&(i<W)&(j>=0)&(j<H)&(y>-5)&(y<250);return (i+W*j)[m],y[m],c[k][m]
    for a,y,c in P.map(rd,nodes):
      np.maximum.at(top,a,y);g=c==2;np.minimum.at(gnd,a[g],y[g])
  np.savez_compressed('dsm_'+name+'.npz',top=top.reshape(H,W),gnd=gnd.reshape(H,W),box=np.array([x0,z0]));print(name,'done',round(time.time()-t0),'s cover',round(float((top>-99).mean()),2),flush=True)
if __name__=='__main__':main(sys.argv[1])
