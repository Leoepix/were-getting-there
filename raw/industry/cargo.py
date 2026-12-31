"""Container stacks and parked imports from the height rasters"""
import where
from boxes import *
import concurrent.futures as cf
def blank(h,b,r,ang,L,W):
  c,s=np.cos(np.radians(ang)),np.sin(np.radians(ang))
  for x,z,l,t in r:
    ll=L/2 if t else L
    for u in np.arange(-ll/2,ll/2+.1,.5):
      for v in np.arange(-W/2,W/2+.1,.5):
        i,j=int(x+u*c-v*s-b[0]),int(z+u*s+v*c-b[1])
        if 0<=j<h.shape[0] and 0<=i<h.shape[1]:h[j,i]=np.nan
def con(a):
  n,bx,angs=a;h,G,b=load(n);out=[]
  for A in angs:
    r=fit(h,b,bx,A,12.2,2.5,[5,4,3,2,1],.8,cover=.8);blank(h,b,r,A,12.2,2.5);out+=[(x,z,A,l,t) for x,z,l,t in r]
  return 'c',out
def car(bx):
  h,G,b=load('autos');best=[]
  for A in list(range(170,190,2))+list(range(80,100,3)):
    r=fit(h,b,bx,A,4.7,2.1,'car',0,cover=.74)
    if len(r)>len(best):best=r;ba=A
  return 'a',[(x,z,ba,l,t) for x,z,l,t in best] if len(best)>12 else []
def go(f,a):return f(a)
if __name__=='__main__':
  T=[(con,('yard',(x,z,min(x+150,2660),z+200),[110,20])) for x in range(2090,2660,150) for z in range(5060,6060,200)]
  T+=[(con,('packer',(x,5000,x+150,5060),[110,20])) for x in (2150,2300,2450)]
  T+=[(con,('south',(1880,z,2090,z+200),[110,20])) for z in (5700,5900)]
  T+=[(con,('tioga',bx,A)) for bx,A in [((6980,-3420,7120,-3200),[58,148]),((7120,-3420,7240,-3200),[58,148]),((6970,-3280,7250,-3150),[160,58]),((6600,-3100,6900,-2960),[168,78])]]
  T+=[(car,(x,z,x+80,z+90)) for x in range(310,1970,80) for z in range(6650,7190,90)]
  R={'c':[],'a':[]}
  with cf.ProcessPoolExecutor(4) as P:
    for k,o in P.map(go,*zip(*T)):R[k]+=o
  json.dump(R,open('cargo.json','w'));print(len(R['c']),sum(r[3] for r in R['c']),len(R['a']))
