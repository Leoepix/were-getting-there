"""Highway ramps south of Market Street whose end hung in the grass, by hand.

    python3 raw/rebuild/rampends_south.py

TUNNELS: ramps that OpenStreetMap tags as a tunnel (way number beside each).
The compiler knows only tunnels of motorways, so it dropped these and the road
stopped at the bank. Each gets the inside of a tunnel and a concrete head at
both ends (js/highway-phase.js: bored, mouth). Heights at the ends are those of
the ramps that meet there, in between a straight grade.
OPEN: the part of such a way that the 2022 survey shows open to the sky. It
gets a normal ribbon, and the ground beside it is cleared.
PITS: outlines where under.py dug a street that lies on top. Passyunk Avenue
runs over the tunnel of 26th Street; it was dug 6 m down to it, and the ramps
from I-76 ended above the hole. Its survey heights come back, and under the
highways' decks, where the survey saw only the deck, the street's own height.
HEADS: that tunnel's roof stuck out of the avenue. [x, z] of each mouth, the
height its lid ends at; ROOF is the headroom inside.
BARE: ramps whose last pieces lie across the lanes of the street they reach,
and a toll plaza.
[x, z, r]: pieces with their middle in that circle lose their own lane lines.
WALLED: a box where ramps run right above a sunken road. The land has a point
every 4 m, too few for the wall between them: it drew a row of spikes. In such
a box the land beside the low road stays low as far as under the ramp, and the
ramp gets walls down to it.
rampends_south.json: roads that ran up into the deck above them. Where a road
passes below a highway the survey sees only the highway, and grade.py followed
it: the ramp from University Avenue climbed 7 m into I-76, one half of Penrose
Avenue 7 m into I-95. nodes are [x, z, height] from the survey's returns on the
road itself, straight in between under the decks. ground is x, z and cm of the
land under such a road that lies on the ground (road: true).

Run after under.py, bridges.py and unpit.py. Safe to run again.
"""
import json,math
from pathlib import Path
import numpy as np
from patch import root,unpack,pack,pairs
from unpit import inside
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
OPEN=[dict(way=49960923,p=[(1806.9,1.32,579.2),(1795.3,-.4,650.7)]),
 # Walt Whitman Bridge: the lanes under the roof of the toll plaza
 dict(way=1044593728,p=[(784.42,5.54,4737.98),(768.55,5.61,4733.16)],mode='motorway',width=21.8,end=0)]
PITS={'Passyunk Avenue over 26th Street':(9.3,[(-2364,3405),(-2345,3390),(-2330,3366),(-2206,3366),(-2206,3410),(-2262,3425),(-2300,3425),(-2316,3441),(-2316,3457),(-2364,3448)])}
HEADS=[(-2316.64,3359.88,9.05),(-2298.39,3377.39,9.05),(-2304.31,3427.55,9.05),(-2295.58,3428.25,9.05)];ROOF=4.6;DEEP=12
WALLED=[(-2420,3230,-2282,3376)] # Passyunk Avenue, north of the junction
BARE=[(-2297,3393,30),(-7510,7625,21),(-7640,7813,47),(1682,2364,25),(777,4736,44)]
# I-76 above the ramp from University Avenue had moved its edge for it.
WHOLE=[(-2485.27,1010.02)]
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
 def raise_(at,to,deep,y,wide):
  """Land behind a tunnel's face, over its first metres, up to height y."""
  (x0,z0),(ux,uz),g=at,to,round(y*100)
  for i in range(math.floor((x0-20)/128),math.floor((x0+20)/128)+1):
   for j in range(math.floor((z0-20)/128),math.floor((z0+20)/128)+1):
    land=unpack(root/f'map/{page(i,j)}.bin').get(str(i*4096+j))
    if not land:continue
    u=under(i,j);d=pairs(u.get('h',[]))
    for n in range(33*33):
     x,z=i*128+n%33*4-x0,j*128+n//33*4-z0
     if 4.3<x*ux+z*uz<deep+2 and abs(x*uz-z*ux)<wide and d.get(n,land['h'][n])<g:d[n]=g
    if d:u['h']=[v for n in sorted(d) for v in(n,d[n])]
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
   x0,z0=q[k];raise_((x0,z0),t[k]*sg,m['deep'],y+top-.15,9)
 for m in OPEN:
  for (ax,ay,az),(bx,by,bz) in zip(m['p'],m['p'][1:]):
   L=math.hypot(bx-ax,bz-az);n=round(L/4);ux,uz=(bx-ax)/L,(bz-az)/L;w0=m.get('width',W);h=w0/2
   P=[R((ax+(bx-ax)*i/n,ay+(by-ay)*i/n,az+(bz-az)*i/n)) for i in range(n+1)]
   e=lambda p:R((p[0]+uz*h,p[2]-ux*h,p[0]-uz*h,p[2]+ux*h,p[0],p[2]))
   for i,(a,b) in enumerate(zip(P,P[1:])):
    w=way(*tile((a[0]+b[0])/2,(a[2]+b[2])/2));w['way']=[r for r in w['way'] if not(r[0]==a and r[1]==b)]
    w['way'].append([a,b,w0,True,round(i*L/n-L,2),m.get('mode','motorway_link'),'','road',[e(a),e(b)],1])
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
 for y,p in PITS.values():
  X,Z=zip(*p)
  for i in range(math.floor(min(X)/128),math.floor(max(X)/128)+1):
   for j in range(math.floor(min(Z)/128),math.floor(max(Z)/128)+1):
    land=unpack(root/f'map/{page(i,j)}.bin').get(str(i*4096+j))
    if not land:continue
    u=under(i,j);d=pairs(u.get('h',[]))
    for k in [k for k in d if inside(i*128+k%33*4,j*128+k//33*4,p)]:
     if land['h'][k]>1200:d[k]=max(d[k],round(y*100))
     elif d[k]<land['h'][k]-10:del d[k]
    u['h']=[v for k in sorted(d) for v in(k,d[k])]
    # The ramps there lie on that land again, they are no bridges.
    u['open']=[r for r in u.get('open',[]) if not inside((r[0]+r[2])/2,(r[1]+r[3])/2,p)]
 for x,z,y in HEADS:
  t=way(*tile(x,z))
  for r in t.get('mouth',[]):
   if math.dist((r[0],r[2]),(x,z))<1:r[6:]=[round(y-r[1],2),DEEP,ROOF];raise_((x,z),r[3:5],DEEP,y,5.5)
 for i in(-18,-19):
  for r in under(i,26).get('bore',[]):r[5:]=[ROOF]
 for x,z,r in BARE:
  for i in range(math.floor((x-r)/128),math.floor((x+r)/128)+1):
   for j in range(math.floor((z-r)/128),math.floor((z+r)/128)+1):
    for s in way(i,j)['way']:
     if s[5] in('motorway_link','motorway') and len(s)>9 and math.hypot((s[0][0]+s[1][0])/2-x,(s[0][2]+s[1][2])/2-z)<r:s[9]=0
 def full(q,e,w):
  """The edge at q, w wide again: it had made room for the road above it."""
  l=math.dist(e[:2],e[2:4]);u,v=(e[2]-e[0])/l*w/2,(e[3]-e[1])/l*w/2;e[:4]=R((q[0]-u,q[2]-v,q[0]+u,q[2]+v))
 for x,z in WHOLE:
  for r in way(*tile(x,z))['way']:
   for q,e in zip(r[:2],r[8] or []):
    if math.dist((q[0],q[2]),(x,z))<.1 and r[2]==8:full(q,e,r[2])
 for m in json.loads(Path(__file__).with_suffix('.json').read_text()):
  Y={(x,z):y for x,z,y in m['nodes']};G=m['ground'];C={tile(x,z) for x,z in Y}
  C={(i+a,j+b) for i,j in C for a in(-1,0,1) for b in(-1,0,1)}
  for i,j in C:
   if not(root/f'map/transit/{page(i,j)}.bin').exists():continue
   for r in way(i,j).get('way',[]):
    k=[(q[0],q[2]) in Y for q in r[:2]]
    if r[5]!=m['mode'] or not all(k):continue
    for q in r[:2]:q[1]=Y[q[0],q[2]]
    if m['road']:
     r[7]='road'
     for q,e in zip(r[:2],r[8]):full(q,e,r[2])
   for r in under(i,j).get('ride',[]):
    a,b=(r[0],r[1]),(r[3],r[4])
    if len(r)<15 and a in Y and b in Y:
     r[2],r[5]=Y[a],Y[b]
     # It no longer meets the highway: sidewalk and parapet go on.
     r[10:12]=[1 if v<0 else v for v in r[10:12]]
  g={(x,z):h for x,z,h in zip(G[::3],G[1::3],G[2::3])}
  for i,j in {(math.floor((x+a)/128),math.floor((z+b)/128)) for x,z in g for a in(0,-1) for b in(0,-1)}:
   u=under(i,j);d=pairs(u.get('h',[]))
   for n in range(33*33):
    h=g.get((i*128+n%33*4,j*128+n//33*4))
    if h is not None:d[n]=h
   u['h']=[v for n in sorted(d) for v in(n,d[n])]
 for x0,z0,x1,z1 in WALLED:
  I=range(math.floor(x0/128)-1,math.floor(x1/128)+2);J=range(math.floor(z0/128)-1,math.floor(z1/128)+2)
  S=[r for i in I for j in J if (root/f'map/transit/{page(i,j)}.bin').exists() for r in way(i,j).get('way',[]) if x0<r[0][0]<x1 and z0<r[0][2]<z1]
  def at(r,x,z):
   (ax,ay,az),(bx,by,bz)=r[:2];L=math.hypot(bx-ax,bz-az) or 1;ux,uz=(bx-ax)/L,(bz-az)/L;f=(x-ax)*ux+(z-az)*uz
   return max(-f,f-L,0),(z-az)*ux-(x-ax)*uz,ay+(by-ay)*min(1,max(0,f/L))
  low=[r for r in S if r[5]=='trunk' and r[2]==8];ramps=[]
  for r in S:
   if r[5]!='motorway_link':continue
   m=[(r[0][k]+r[1][k])/2 for k in(0,2)];y=(r[0][1]+r[1][1])/2
   n=min(low,key=lambda q:math.hypot(at(q,*m)[0],at(q,*m)[1]));o,d,h=at(n,*m)
   if o>1 or not 6<abs(d)<14 or y-h<1.6:continue
   # on which side of the ramp the low road lies
   c=[(n[0][k]+n[1][k])/2 for k in(0,2)];ramps.append((r,1 if at(r,*c)[1]>0 else -1,n));r[7]='fill'
  for i in I:
   for j in J:
    land=unpack(root/f'map/{page(i,j)}.bin').get(str(i*4096+j)) if ramps else None
    if not land:continue
    u=under(i,j);d=pairs(u.get('h',[]))
    for k in range(33*33):
     x,z=i*128+k%33*4,j*128+k//33*4
     for r,side,n in ramps:
      o,v,_=at(r,x,z)
      if o<2.1 and -1.2<v*side<14 and abs(at(n,x,z)[1])>3:
       g=round((at(n,x,z)[2]-.1)*100)
       if v*side<abs(at(r,(n[0][0]+n[1][0])/2,(n[0][2]+n[1][2])/2)[1]) and d.get(k,land['h'][k])>g:d[k]=g
    if d:u['h']=[v for k in sorted(d) for v in(k,d[k])]
 for B,at in((U,'under'),(T,'transit')):
  for n,p in B.items():
   # A tile that got nothing new keeps no empty list.
   for t in p.values():
    if at=='under':
     for k in [k for k in t if not t[k]]:del t[k]
   (root/f'map/{at}/{n}.bin').write_bytes(pack({k:v for k,v in p.items() if v}))
 print(len(TUNNELS),'tunnels,',len(OPEN),'open part,',len(PITS),'pit')
if __name__=='__main__':main()
