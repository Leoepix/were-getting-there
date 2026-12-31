"""Highway ramps south of Market Street whose end hung in the grass, by hand.

    python3 raw/rebuild/rampends_south.py

TUNNELS: ramps that OpenStreetMap tags as a tunnel (way number beside each).
The compiler knows only tunnels of motorways, so it dropped these and the road
stopped at the bank. Each gets the inside of a tunnel and a concrete head at
both ends (js/highway-phase.js: bored, mouth). Heights at the ends are those of
the ramps that meet there, in between a straight grade.
OPEN: the part of such a way that the 2022 survey shows open to the sky. It
gets a normal ribbon, and the ground beside it is cleared.

Run after under.py, bridges.py and unpit.py. Safe to run again.
"""
import json,math
from pathlib import Path
import numpy as np
from patch import root,unpack,pack,pairs
W=4.9
# points [x, z], height at both ends, headroom, top of the head at both ends
# above the road, start of the lane count along it
TUNNELS=[
 # I-95 to Broad Street under Broad Street's southbound roadway, by FDR Park
 dict(way=59516443,p=[(-979.3,5767.3),(-986.3,5776),(-993.7,5785),(-1009,5801.7),(-1024.3,5815.7)],y=(3.93,3.31),room=4.6,top=(5.4,5.4),deep=11,fill=1),
 dict(way=59516461,p=[(-1019.3,5821.3),(-1005,5807.7),(-987.3,5790),(-980,5781.3),(-973,5772)],y=(3.55,4.19),room=4.6,top=(5.4,5.4),deep=11,fill=1),
 # The ramp west of I-95 under the park covers at Penn's Landing
 dict(way=49960922,p=[(1774,781),(1739.7,994.3)],y=(-3.43,0),room=5.4,top=(7.3,7.4)),
 dict(way=49960923,p=[(1825.3,465.7),(1806.9,579.2)],y=(2.7,1.32),room=5.4,top=(6.7,7.4)),
]
# points [x, y, z]
OPEN=[dict(way=49960923,p=[(1806.9,1.32,579.2),(1795.3,-.4,650.7)])]
tile=lambda x,z:(math.floor(x/128),math.floor(z/128))
page=lambda i,j:f'{i//8}_{j//8}'
def curve(p,step=2.):
 """A smooth line through the points, even steps."""
 p=np.array(p,float);s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]
 if len(p)>2:
  from scipy.interpolate import CubicSpline
  f=CubicSpline(s,p);q=f(np.linspace(0,s[-1],400))
 else:q=p
 s=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];n=max(1,round(s[-1]/step));u=np.linspace(0,s[-1],n+1)
 q=np.c_[np.interp(u,s,q[:,0]),np.interp(u,s,q[:,1])];t=np.gradient(q,axis=0);t/=np.hypot(*t.T)[:,None]
 return q,t,u
R=lambda v,n=2:[round(float(a),n) for a in v]
def main():
 U={};T={}
 def under(i,j):return U.setdefault(page(i,j),unpack(root/f'map/under/{page(i,j)}.bin')).setdefault(str(i*4096+j),{})
 def way(i,j):return T.setdefault(page(i,j),unpack(root/f'map/transit/{page(i,j)}.bin')).setdefault(str(i*4096+j),dict(bike=[],way=[],track=[],main=[],buried=[]))
 for m in TUNNELS:
  q,t,s=curve(m['p']);y=np.linspace(*m['y'],len(q));mine={tile(*v) for v in q}
  near=lambda x,z:np.hypot(q[:,0]-x,q[:,1]-z).min()<1.4
  for c in mine:
   u=under(*c)
   for k,at in(('bore',lambda r:(r[0][0],r[0][2])),('mouth',lambda r:(r[0],r[2])),('under',lambda r:r[:2])):u[k]=[r for r in u.get(k,[]) if not near(*at(r))]
  for k,sg,top in((0,1,m['top'][0]),(-1,-1,m['top'][1])):
   under(*tile(*q[k])).setdefault('mouth',[]).append(R((q[k][0],y[k],q[k][1],*(t[k]*sg),W,top,m.get('deep',8),m['room'])))
  for i in range(len(q)-1):
   u=under(*tile(*(q[i]+q[i+1])/2))
   u['bore'].append([*[R((q[k][0],y[k],q[k][1],-t[k][1],t[k][0]),3) for k in(i,i+1)],W,round(float(s[i]),2),'motorway_link',m['room']]);u['under'].append(R((*q[i],*q[i+1]),1))
 for m in TUNNELS:
  if not m.get('fill'):continue
  # The survey's bank steps back behind the head. Bring the land up to its lid.
  q,t,_=curve(m['p'])
  for k,sg,y,top in((0,1,m['y'][0],m['top'][0]),(-1,-1,m['y'][1],m['top'][1])):
   x0,z0=q[k];ux,uz=t[k]*sg
   for i in range(math.floor((x0-20)/128),math.floor((x0+20)/128)+1):
    for j in range(math.floor((z0-20)/128),math.floor((z0+20)/128)+1):
     land=unpack(root/f'map/{page(i,j)}.bin').get(str(i*4096+j))
     if not land:continue
     u=under(i,j);d=pairs(u.get('h',[]));g=round((y+top-.15)*100)
     for n in range(33*33):
      x,z=i*128+n%33*4-x0,j*128+n//33*4-z0
      if 4.3<x*ux+z*uz<m['deep']+2 and abs(x*uz-z*ux)<9 and d.get(n,land['h'][n])<g:d[n]=g
     if d:u['h']=[v for n in sorted(d) for v in(n,d[n])]
 for m in OPEN:
  for (ax,ay,az),(bx,by,bz) in zip(m['p'],m['p'][1:]):
   L=math.hypot(bx-ax,bz-az);n=round(L/4);ux,uz=(bx-ax)/L,(bz-az)/L;h=W/2
   P=[R((ax+(bx-ax)*i/n,ay+(by-ay)*i/n,az+(bz-az)*i/n)) for i in range(n+1)]
   e=lambda p:R((p[0]+uz*h,p[2]-ux*h,p[0]-uz*h,p[2]+ux*h,p[0],p[2]))
   for i,(a,b) in enumerate(zip(P,P[1:])):
    w=way(*tile((a[0]+b[0])/2,(a[2]+b[2])/2));w['way']=[r for r in w['way'] if not(r[0]==a and r[1]==b)]
    w['way'].append([a,b,W,True,round(i*L/n-L,2),'motorway_link','','road',[e(a),e(b)],1])
   # Ground: 8 cm below the road, and nothing higher within one square of its edge.
   for i in range(math.floor((min(ax,bx)-8)/128),math.floor((max(ax,bx)+8)/128)+1):
    for j in range(math.floor((min(az,bz)-8)/128),math.floor((max(az,bz)+8)/128)+1):
     land=unpack(root/f'map/{page(i,j)}.bin').get(str(i*4096+j))
     if not land:continue
     u=under(i,j);d=pairs(u.get('h',[]))
     for k in range(33*33):
      x,z=i*128+k%33*4,j*128+k//33*4;f=((x-ax)*ux+(z-az)*uz)
      if not -6<f<L+2 or abs((x-ax)*uz-(z-az)*ux)>h+3.4:continue
      g=round((ay+(by-ay)*min(1,max(0,f/L))-.08)*100)
      if d.get(k,land['h'][k])>g:d[k]=g
     if d:u['h']=[v for k in sorted(d) for v in(k,d[k])]
 for B,at in((U,'under'),(T,'transit')):
  for n,p in B.items():
   # A tile that got nothing new keeps no empty list.
   for t in p.values():
    if at=='under':
     for k in [k for k in t if not t[k]]:del t[k]
   (root/f'map/{at}/{n}.bin').write_bytes(pack({k:v for k,v in p.items() if v}))
 print(len(TUNNELS),'tunnels,',len(OPEN),'open part')
if __name__=='__main__':main()
