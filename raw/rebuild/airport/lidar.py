import sys,io,json,math,concurrent.futures as cf,numpy as np,laspy
sys.path[:0]=['/home/user/were-getting-there/raw/rebuild']
from pathlib import Path
import survey as S
cache=Path('/tmp/air/ept');cache.mkdir(exist_ok=True)
x0,z0,x1,z1,res,DEPTH,out=*map(float,sys.argv[1:7]),sys.argv[7];DEPTH=int(DEPTH)
from pyproj import Transformer
back=Transformer.from_crs(26918,4269,always_xy=True)
C=S.utm(np.array([[x0,z0],[x1,z0],[x0,z1],[x1,z1]]));lo2,hi2=C.min(0),C.max(0)
e=json.loads(S.get('ept.json',cache));lo=np.array(e['bounds'][:3]);size=e['bounds'][3]-lo[0]
print([d['name'] for d in e['schema']])
nodes=[]
def walk(r):
  more=[]
  for k,n in json.loads(S.get(f'ept-hierarchy/{r}.json',cache)).items():
    d,x,y,z=map(int,k.split('-'));s=size/2**d
    if d>DEPTH or lo[0]+x*s>hi2[0] or lo[0]+(x+1)*s<lo2[0] or lo[1]+y*s>hi2[1] or lo[1]+(y+1)*s<lo2[1]:continue
    if n==-1:more.append(k)
    elif n:nodes.append(k)
  return more
W,H=int((x1-x0)/res),int((z1-z0)/res)
def read(k):
  las=laspy.read(io.BytesIO(S.get(f'ept-data/{k}.laz',cache)))
  X,Y=np.asarray(las.x),np.asarray(las.y);m=(X>lo2[0])&(X<hi2[0])&(Y>lo2[1])&(Y<hi2[1]);c=np.asarray(las.classification);m&=~np.isin(c,(7,18))
  lon,la=back.transform(X[m],Y[m]);x=(np.array(lon)+75.1636)*S.EAST;z=(39.9524-np.array(la))*110990
  i=((x-x0)/res).astype(int);j=((z-z0)/res).astype(int);q=(i>=0)&(i<W)&(j>=0)&(j<H)
  return (j[q]*W+i[q]).astype(np.int32),np.asarray(las.z)[m][q].astype(np.float32),np.asarray(las.intensity)[m][q].astype(np.float32),c[m][q]
if __name__=='__main__':
  todo=['0-0-0-0']
  with cf.ThreadPoolExecutor(32) as p:
    while todo:todo=[k for m in p.map(walk,todo) for k in m]
    print(len(nodes),flush=True);list(p.map(lambda k:len(S.get(f'ept-data/{k}.laz',cache)),nodes))
  with cf.ProcessPoolExecutor() as p:R=[r for r in p.map(read,nodes,chunksize=8)]
  i,y,n,c=map(np.concatenate,zip(*R));print(len(i),'pts')
  top=np.full(W*H,-99.,np.float32);np.maximum.at(top,i,y);bot=np.full(W*H,999.,np.float32);np.minimum.at(bot,i,y)
  s=np.zeros(W*H);k=np.zeros(W*H);np.add.at(s,i,n);np.add.at(k,i,1);o=np.lexsort((y,i));
  I=np.where(k>0,s/np.maximum(k,1),np.nan)
  np.savez_compressed(out,top=top.reshape(H,W),bot=bot.reshape(H,W),I=I.reshape(H,W).astype(np.float32),k=k.reshape(H,W).astype(np.uint16),box=[x0,z0,x1,z1,res])
