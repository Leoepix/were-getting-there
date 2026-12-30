"""Finds rectangles of a given size and height in a raster"""
import where
import numpy as np,shapely as sh,pickle,json,sys
from scipy.ndimage import uniform_filter,label,median_filter,find_objects,grey_opening
B,_=pickle.load(open('base.pkl','rb'));from shapely.strtree import STRtree
decks={x['attributes']['objectid'] for x in json.load(open('piers.json'))['features'] if x['attributes']['building_name'].startswith(('PIER','PIERS'))}
decks|=set(where.PULLED_DOWN);K=[k for k in B if k not in decks];TR=STRtree([B[k][1] for k in K])
def load(n):
  d=np.load(f'dsm_{n}.npz');t=d['top'].copy();g=d['gnd'].copy();g[g>900]=np.nan;t[t<-90]=np.nan
  gg=np.where(np.isnan(g),np.nan,g);m=np.nan_to_num(gg,nan=0);w=(~np.isnan(gg)).astype(float);G=uniform_filter(m,31)/np.maximum(uniform_filter(w,31),1e-3)
  return t-G,G,d['box']
def fit(h,b,box,ang,L,W,levels,tol,step=.5,cover=.82,poly=None):
  """rectangles L along the axis `ang` degrees from x, W across"""
  c,s=np.cos(np.radians(ang)),np.sin(np.radians(ang));cx,cz=(box[0]+box[2])/2,(box[1]+box[3])/2;R=np.hypot(box[2]-box[0],box[3]-box[1])/2
  u=np.arange(-R,R,step);U,V=np.meshgrid(u,u);X=cx+U*c-V*s;Z=cz+U*s+V*c;i=np.floor(X-b[0]).astype(int);j=np.floor(Z-b[1]).astype(int)
  ok=(X>box[0])&(X<box[2])&(Z>box[1])&(Z<box[3])&(i>=0)&(j>=0)&(i<h.shape[1])&(j<h.shape[0]);S=np.full(X.shape,np.nan);S[ok]=h[j[ok],i[ok]]
  if poly is not None:S[~sh.contains_xy(poly,X,Z)]=np.nan
  for k in TR.query(sh.box(*box)):
    P=B[K[k]][1].buffer(1.2);x0,z0,x1,z1=P.bounds;q=(X>x0)&(X<x1)&(Z>z0)&(Z<z1)
    if q.any():
      I=np.where(q);m=sh.contains_xy(P,X[I],Z[I]);S[I[0][m],I[1][m]]=np.nan
  used=np.zeros(S.shape,bool);out=[]
  for (l,w,tag) in [(L,W,0)]+([(L/2,W,1)] if levels!='car' else []):
    nl,nw=int(round(l/step)),int(round(w/step))
    for lv in (levels if levels!='car' else [1]):
      m=(np.abs(S-lv*2.62)<tol) if levels!='car' else (S>1.05)&(S<2.35);M=(m&~used).astype(np.int32);I=np.pad(M.cumsum(0).cumsum(1),((1,0),(1,0)))
      A=(I[nw:,nl:]-I[:-nw,nl:]-I[nw:,:-nl]+I[:-nw,:-nl])/(nl*nw)
      for th in ([.95,cover] if levels!='car' else [.92,cover]):
        for a,e in zip(*np.where(A>=th)):
          if used[a:a+nw,e:e+nl].any():continue
          used[a:a+nw,e:e+nl]=True;uu=u[e]+l/2-step/2;vv=u[a]+w/2-step/2;out.append((cx+uu*c-vv*s,cz+uu*s+vv*c,lv,tag))
  return out
