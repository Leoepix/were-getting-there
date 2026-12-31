"""Terminal A-West and the arrivals hall: split each roof where the scan steps, and fit a smooth curve to each part."""
import numpy as np,json
from scipy import ndimage as nd

from rasterio.features import rasterize,shapes
from shapely.geometry import shape,Polygon
# Read off the height picture by hand where the scan is too busy: the sawtooth hall
# (nine fins, six rows of north-facing glass), the clerestory over it, the ridged pier
FN=[(-7422,8558),(-7404,8550),(-7386,8543),(-7366,8536),(-7345,8530),(-7326,8526),(-7306,8522),(-7286,8519),(-7265,8518)]
FS=[(-7404,8597),(-7389,8590),(-7371,8584),(-7352,8578),(-7335,8573),(-7317.5,8569),(-7299,8565),(-7281,8563),(-7263,8561)]
CUT=[FN+FS[::-1],FS+[(-7250,8562),(-7249,8577),(-7264,8578.5),(-7300,8582),(-7340,8590),(-7380,8604),(-7409,8618),(-7416,8605)],
 [(-7502,8686),(-7483,8712),(-7478,8716),(-7528,8872),(-7563,8874)],[(-7502,8686),(-7500,8676),(-7522,8684),(-7568,8832),(-7544,8810)],[(-7544,8810),(-7568,8832),(-7602,8850),(-7602,8892),(-7563,8874)]]
def parts(p,grid,polys,step=.9,small=90):
  out=[];left=p
  for k,c in enumerate(CUT):
    c=Polygon(c).buffer(0).intersection(left)
    for g in polys(c):
      if g.area<40:continue
      out+=[(g,(lambda x,z:22.3),0,22.3)] if k==0 else auto(g,grid,polys,99,1);left=left.difference(g)
  for g in polys(left.buffer(-.6).buffer(.6)):
    if g.area>25:out+=auto(g,grid,polys,step,small)
  return out
def auto(p,grid,polys,step=.9,small=90):
  A,h,r=grid(p);inn=rasterize([(p,1)],h.shape,transform=A).astype(bool)
  core=rasterize([(p.buffer(-.6),1)],h.shape,transform=A).astype(bool)
  s=nd.median_filter(h,int(1.6/r)|1);rng=nd.maximum_filter(s,int(1.4/r)|1)-nd.minimum_filter(s,int(1.4/r)|1)
  ok=core&(rng<step);ok=nd.binary_opening(ok,iterations=max(1,int(.8/r)))
  L,n=nd.label(ok);a=np.bincount(L.ravel());L[(a[L]*r*r)<small]=0
  if not L.any():L=core.astype(int) if core.sum()>20 else inn.astype(int)
  W=np.where(inn,L[tuple(nd.distance_transform_edt(L==0,return_distances=False,return_indices=True))],0);out=[]
  for i in np.unique(W):
    if not i:continue
    m=W==i;m=nd.binary_closing(nd.binary_opening(m,iterations=3),iterations=3)
    g=[shape(q) for q,v in shapes(m.astype('u1'),m,transform=A)]
    if not g:continue
    g=max(g,key=lambda q:q.area)
    if g.area<small*.6:continue
    y,x=np.nonzero(L==i);px=A.c+(x+.5)*A.a;pz=A.f+(y+.5)*A.e;hh=s[y,x]
    cx,cz=px.mean(),pz.mean();B=lambda x,z:np.stack([np.ones_like(x),(x-cx)/50,(z-cz)/50,((x-cx)/50)**2,((x-cx)/50)*((z-cz)/50),((z-cz)/50)**2]+[((x-cx)/50)**a*((z-cz)/50)**b for a,b in((3,0),(2,1),(1,2),(0,3))],-1)
    w=np.ones(len(hh))
    for _ in range(6):
      c=np.linalg.lstsq(B(px,pz)*w[:,None],hh*w,rcond=None)[0];e=hh-B(px,pz)@c;w=1/(1+(e/.4)**2)
    out.append((g,lambda x,z,c=c,B=B,lo=float(np.percentile(hh,1))-.3,hi=float(np.percentile(hh,99))+.3:float(np.clip(B(np.float64(x),np.float64(z))@c,lo,hi)),float(np.sqrt(np.mean(e**2))),float(np.median(hh))))
  return out
if __name__=='__main__':
  from bake1 import *
  from PIL import Image,ImageDraw
  im=Image.new('RGB',(1400,1300));d=ImageDraw.Draw(im);rg=np.random.default_rng(3)
  for b in B:
    if b['s'] in('west','westhall','leaf'):
      q=Polygon(b['r'][0],b['r'][1:]).buffer(0)
      for g,f,e,m in parts(q,grid,polys):
        print(b['n'],round(g.area),'rms',round(e,2),'h',round(m,1));d.polygon([((x+7640)*2,(z-8270)*2) for x,z in g.exterior.coords],fill=tuple(int(v) for v in rg.integers(60,255,3)))
  im.save('shots/parts.png')
