"""Find parked aircraft in the laser scan by fitting outlines."""
import sys;sys.path.insert(0,'/tmp/air')
from osm import *
import numpy as np
from scipy import ndimage as nd
from shapely.geometry import Polygon,Point,LineString
from shapely.ops import unary_union
import shapely,shapely.affinity
# name: length, span, fuselage width, tail span, sweep offset, root chord, wing position (share from nose), max top
TYPES={'crj':(32.5,24.,2.7,8.5,5.2,5.5,.44),'e175':(31.7,28.7,3.,10.,5.,5.6,.40),'a319':(33.8,35.8,3.95,12.45,7.6,7,.36),'b738':(39.5,35.8,3.76,14.3,8,7.8,.36),'a321':(44.5,35.8,3.95,12.45,7.6,7,.39),'b752':(47.3,38,3.76,15.2,9,8.6,.38),'b763':(54.9,47.6,5.03,18.6,13.5,10.6,.36),'a333':(63.7,60.3,5.64,19.4,17,11.5,.37),'b789':(62.8,60.1,5.77,19.8,17.5,11.5,.36)}
def shape(t):
  L,S,w,T,sw,c,p=TYPES[t];h=S/2;x=p*L
  f=Polygon([(0,0),(w*.9,w/2),(L*.7,w/2),(L,w*.12),(L,-w*.12),(L*.7,-w/2),(w*.9,-w/2)])
  wing=Polygon([(x,0),(x+sw+1,h),(x+sw+2.6,h),(x+c*1.15,w/2),(x+c*1.15,-w/2),(x+sw+2.6,-h),(x+sw+1,-h)])
  tt=L-T*.28-3;tail=Polygon([(tt,0),(tt+T*.3,T/2),(tt+T*.3+1.5,T/2),(L-.6,0),(tt+T*.3+1.5,-T/2),(tt+T*.3,-T/2)])
  return unary_union([f,wing,tail])
rng=np.random.default_rng(1);SH={}
for t in TYPES:
  s=shape(t);ring=s.buffer(4.5).difference(s.buffer(1.));out=[]
  for g,n in((s.buffer(-.15),260),(ring,300)):
    b=g.bounds;q=rng.uniform(b[:2],b[2:],(n*12,2));q=q[shapely.contains_xy(g,q[:,0],q[:,1])][:n];out.append(q)
  SH[t]=out
D=np.load('field.npz');x0,z0,x1,z1,r=D['box'];bad=D['k']==0
i=nd.distance_transform_edt(bad,return_distances=False,return_indices=True);top=D['top'][tuple(i)];g=nd.minimum_filter(nd.median_filter(D['bot'][tuple(i)],3),17);g=nd.gaussian_filter(nd.median_filter(g[::4,::4],9),1.5);g=np.kron(g,np.ones((4,4)));g=np.pad(g,((0,max(0,top.shape[0]-g.shape[0])),(0,max(0,top.shape[1]-g.shape[1]))),mode='edge')[:top.shape[0],:top.shape[1]]
hi=np.clip(top-g,0,60);F=np.where((hi>1.9)&(hi<20),1.,0.)
F=nd.uniform_filter(F,1)
def sample(q):
  a=np.clip(((q[...,1]-z0)/r).astype(int),0,F.shape[0]-1),np.clip(((q[...,0]-x0)/r).astype(int),0,F.shape[1]-1);return F[a]
def fit(x,z,h,types,along,lat,turn):
  """nose near x,z, tail toward heading h"""
  best=(-1,)
  for t in types:
    a,b=SH[t]
    for dh in turn:
      c,s=math.cos(h+dh),math.sin(h+dh)
      rot=lambda q:np.stack([q[:,0]*c-q[:,1]*s,q[:,0]*s+q[:,1]*c],-1)
      U,V=np.meshgrid(along,lat,indexing='ij');O=np.stack([x+U*c-V*s,z+U*s+V*c],-1)[:,:,None]
      sc=sample(O+rot(a)).mean(-1)-.85*sample(O+rot(b)).mean(-1);k=np.unravel_index(sc.argmax(),sc.shape)
      if sc[k]>best[0]:best=(float(sc[k]),t,*O[k][0].tolist(),h+dh)
  return best
if __name__=='__main__':
  G=[(e['tags'].get('ref'),*P(e['lat'],e['lon'])) for e in N.values() if e.get('tags',{}).get('aeroway')=='gate']
  B=unary_union([Polygon(pts(w)).buffer(0) for w,e in W.items() if 'building' in e.get('tags',{}) and len(e['nodes'])>3])
  found=[];small=list(TYPES)
  T5=np.radians([-6,-3,0,3,6])
  st=[(w,e['tags'].get('ref')) for w,e in W.items() if e.get('tags',{}).get('aeroway')=='parking_position']
  for w,ref in st:
    p=pts(w)
    e=[(B.distance(Point(q)),q,o) for q,o in((p[0],p[1]),(p[-1],p[-2]))]
    for d,q,o in ([min(e)] if abs(e[0][0]-e[1][0])>8 else e):
      far=max(p,key=lambda v:math.dist(v,q)) if len(p)>2 else o
      for tail in {o,far}:
        h=math.atan2(tail[1]-q[1],tail[0]-q[0]);b=fit(*q,h,small,np.arange(-20,24,2.),np.arange(-4,5,2.),T5)
        if b[0]>.3:found.append((*b,ref))
  # anything else the size of a plane, standing free
  blk=np.zeros(F.shape,bool)
  lab,n=nd.label(F>0);sz=nd.sum(F>0,lab,range(1,n+1));cm=nd.center_of_mass(F>0,lab,range(1,n+1))
  for k in range(n):
    if 120<sz[k]<1300:
      x,z=x0+cm[k][1]*r,z0+cm[k][0]*r
      if B.distance(Point(x,z))<12:continue
      if any(math.dist((x,z),(f[2]+math.cos(f[4])*18,f[3]+math.sin(f[4])*18))<14 for f in found):continue
      b=(-1,)
      for h in np.arange(0,2*np.pi,np.pi/12):
        c=fit(x-20*math.cos(h),z-20*math.sin(h),h,small[::2],np.arange(-12,13,3.),(-2,0,2),(0,))
        if c[0]>b[0]:b=c
      if b[0]>.3:
        b=fit(b[2],b[3],b[4],small,np.arange(-6,7,1.5),np.arange(-3,3.1,1.5),np.radians([-6,-3,0,3,6]))
        if b[0]>.5:found.append((*b,None))
  found.sort(reverse=True);keep=[]
  for f in found:
    s=shapely.affinity.translate(shapely.affinity.rotate(shape(f[1]),f[4],origin=(0,0),use_radians=True),f[2],f[3]) if 0 else None
    c,q=math.cos(f[4]),math.sin(f[4]);poly=Polygon([(f[2]+u*c-v*q,f[3]+u*q+v*c) for u,v in shape(f[1]).exterior.coords])
    if any(poly.intersection(o).area>25 for *_,o in keep):continue
    if poly.intersection(B).area>10:continue
    keep.append((*f,poly))
  # refine
  out=[]
  for f in keep:
    b=fit(f[2],f[3],f[4],small,np.arange(-2,2.1,.5),np.arange(-1.5,1.6,.5),np.radians(np.arange(-3,3.1,1)))
    out.append([b[1],round(b[2],1),round(b[3],1),round(b[4],3),f[5],round(b[0],2)])
  json.dump(out,open('planes.json','w'));print(len(out),collections.Counter(o[0] for o in out),'score',np.percentile([o[5] for o in out],[0,10,50,90]))
