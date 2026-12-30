import sys;sys.path.insert(0,'/tmp/air')
from osm import *
import numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageDraw
from sklearn.ensemble import HistGradientBoostingClassifier as RF
D=np.load('field.npz');x0,z0,x1,z1,r=D['box'];k=D['k'];bad=k==0
idx=nd.distance_transform_edt(bad,return_distances=False,return_indices=True)
I=D['I'][tuple(idx)].astype(np.float32);H=D['bot'][tuple(idx)];Tt=D['top'][tuple(idx)]
I=np.clip(I/np.percentile(I,98),0,1.5)
H_,W_=I.shape
def mask(polys=(),lines=()):
  im=Image.new('L',(W_,H_));d=ImageDraw.Draw(im)
  for p in polys:d.polygon([((x-x0)/r,(z-z0)/r) for x,z in p],fill=1)
  for p,w in lines:d.line([((x-x0)/r,(z-z0)/r) for x,z in p],fill=1,width=max(1,int(w/r)))
  return np.array(im,bool)
A=lambda *v:[w for w,e in W.items() if e.get('tags',{}).get('aeroway') in v]
taxi=[(pts(w),12) for w in A('taxiway','taxilane')]+[(pts(w),30) for w in A('runway')]+[(pts(w),14) for w in A('stopway') if pts(w)[0]!=pts(w)[-1]]
aer=mask([pts(113482644)]);apr=mask([pts(w) for w in A('apron')]);
bld=mask([pts(w) for w,e in W.items() if 'building' in e.get('tags',{})])
road=mask(lines=[(pts(w),14) for w,e in W.items() if 'highway' in e.get('tags',{})])
pave=mask(lines=taxi)|nd.binary_erosion(apr,iterations=8)
anyp=mask(lines=[(p,130 if w==30 else 95) for p,w in taxi])|nd.binary_dilation(apr,iterations=25)|nd.binary_dilation(road|bld,iterations=12)
grass=aer&~anyp&(Tt-H<.5)
print('pave',pave.sum(),'grass',grass.sum())
F=[]
for s in(1,2.5,6):F.append(nd.gaussian_filter(I,s))
for s in(1.5,4,9):
  m=nd.gaussian_filter(I,s);F.append(np.sqrt(np.maximum(0,nd.gaussian_filter(I*I,s)-m*m)))
rough=np.minimum(Tt-H,1);F+= [nd.gaussian_filter(rough,2),nd.gaussian_filter(rough,6)]
hs=nd.gaussian_filter(np.clip(H,-3,15),2);g=np.hypot(*np.gradient(hs));F+=[nd.gaussian_filter(g,3)]
hf=np.clip(H,-3,15)-hs;F.append(np.sqrt(nd.gaussian_filter(hf*hf,4)))
F.append(nd.median_filter(I,9)[...])
X=np.stack(F,-1).astype(np.float32)
rng=np.random.default_rng(0);p=rng.choice(np.flatnonzero(pave&~bld),60000);q=rng.choice(np.flatnonzero(grass),60000)
XX=X.reshape(-1,X.shape[-1]);c=RF(max_iter=200).fit(np.vstack([XX[p],XX[q]]),np.r_[np.ones(len(p)),np.zeros(len(q))])
near=nd.binary_dilation(aer,iterations=60);P=np.zeros(I.size,np.float32);n=np.flatnonzero(near);P[n]=c.predict_proba(XX[n])[:,1];P=P.reshape(I.shape)
np.savez_compressed('cls.npz',P=(P*255).astype('u1'),aer=aer,apr=apr,bld=bld,I=nd.gaussian_filter(I,1.2).astype(np.float16),H=H.astype(np.float16),T=Tt.astype(np.float16))
Image.fromarray((nd.gaussian_filter(P,1.5)*255).astype('u1')).resize((W_*1600//W_,H_*1600//W_)).save('p.jpg')
