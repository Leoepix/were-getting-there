"""Street bridges, or parts of one, that the map does not mark as a bridge or
that the compiler dropped at the city limit.

City Ave is the limit. Its eastbound bridge over the I-76 ramps begins on the
line and lies past it, so transport.py cut it off and the road ended in the air
at (-3770, -6443). The line is OpenStreetMap way 43284716, the heights are those
of the 2022 survey (class 17 on the deck, class 2 on the street behind it).

Girard Ave over the Main Line west of Belmont Ave goes on for 30 m past the
piece that OpenStreetMap tags as a bridge: way 1200621936, over four tracks. The
survey sees its deck at 39.1 to 39.4 m.

   python3 raw/rebuild/missing.py     adds the decks to map/transit

bridges.py calls ground() for the street at the far end: under.py let it sink
to the ramps, because without the bridge it seemed to run down to them. Safe to
run again. Run it after grade.py and before under.py and bridges.py.
"""
import json,math
from graph import root,unpack,pack
# deck: [x, y, z] of the ends, from where the known ribbon stops.
# street: the same on the ground behind it. half: half the graded width.
MISSING=[dict(name='City Avenue',mode='primary',width=11.45,
 deck=[(-3770.43,39.3,-6442.64),(-3807.82,42.2,-6410.15)],
 street=[(-3807.82,42.2,-6410.15),(-3816,42.7,-6403.1),(-3832.25,44.05,-6388.94),(-3844.3,44.9,-6378.9),(-3856.28,45.8,-6368.87),(-3873.2,47,-6355.4),(-3885.9,47.95,-6345.4)],half=9),
 dict(name='West Girard Avenue',mode='trunk',width=8.0,deck=[(-4229.3,38.72,-2303.15),(-4209.3,39.08,-2305.94),(-4195.26,39.41,-2307.9)],street=[],half=0)]
tile=lambda x,z:(math.floor(x/128),math.floor(z/128))
def pieces(m):
 out=[];s=0
 for a,b in zip(m['deck'],m['deck'][1:]):
  L=math.dist(a[::2],b[::2]);n=round(L/4);ux,uz=(b[0]-a[0])/L,(b[2]-a[2])/L;w=m['width']/2
  P=[[round(p+(q-p)*i/n,2) for p,q in zip(a,b)] for i in range(n+1)]
  edge=lambda p:[round(v,2) for v in(p[0]+uz*w,p[2]-ux*w,p[0]-uz*w,p[2]+ux*w,p[0],p[2])]
  for p,q in zip(P,P[1:]):out.append([p,q,m['width'],True,round(s,2),m['mode'],'','',[edge(p),edge(q)],1]);s+=L/n
 return out
def decks():
 pages={}
 for m in MISSING:
  R=pieces(m);keys={(*r[0],*r[1]) for r in R};start=0
  for r in R:
   i,j=tile((r[0][0]+r[1][0])/2,(r[0][2]+r[1][2])/2);n=f'{i//8}_{j//8}';pages.setdefault(n,unpack(root/f'map/transit/{n}.bin'))
  for T in pages.values():
   for t in T.values():
    t['way']=[s for s in t['way'] if (*s[0],*s[1]) not in keys]
    for s in t['way']:
     if s[1]==R[0][0]:start=s[4]+math.dist(s[0][::2],s[1][::2])
     # At the joint both decks end on one line, or a wedge stays open in a bend.
     for r,e in((R[0],0),(R[-1],1)):
      for k in(0,1):
       if s[k]!=r[e] or not s[8]:continue
       g=s[8][k];l=math.dist(g[:2],g[2:4]);u,v=(g[2]-g[0])/l,(g[3]-g[1])/l;o=r[8][e]
       if (o[2]-o[0])*u+(o[3]-o[1])*v<0:u,v=-u,-v
       w,(x,_,z)=m['width']/2,r[e];r[8][e]=[round(q,2) for q in(x-u*w,z-v*w,x+u*w,z+v*w,x,z)]
  for r in R:
   r[4]=round(r[4]+start,2);i,j=tile((r[0][0]+r[1][0])/2,(r[0][2]+r[1][2])/2)
   pages[f'{i//8}_{j//8}'].setdefault(str(i*4096+j),dict(bike=[],way=[],track=[],main=[],buried=[]))['way'].append(r)
  print(m['name'],len(R),'pieces')
 for n,T in pages.items():pack(root/f'map/transit/{n}.bin',T)
def near(P,x,z):
 """Distance from a line of [x, y, z] and its height there, not past its ends."""
 best=None
 for i,(a,b) in enumerate(zip(P,P[1:])):
  dx,dz=b[0]-a[0],b[2]-a[2];L2=dx*dx+dz*dz;f=((x-a[0])*dx+(z-a[2])*dz)/L2
  if i==0 and f*math.sqrt(L2)<-1 or i==len(P)-2 and f>1:continue
  f=min(1,max(0,f));d=math.hypot(x-a[0]-dx*f,z-a[2]-dz*f)
  if best is None or d<best[0]:best=(d,a[1]+(b[1]-a[1])*f)
 return best
def ground():
 """grid point -> (height in cm, kind). 'road': 6 cm under the surveyed street
 behind a bridge. 'bank': a slope of 0.6 beside it, where the land was dug away."""
 out={}
 for m in MISSING:
  P,r=m['street'],m['half']+16
  if not P:continue
  for u in range(math.floor((min(p[0] for p in P)-r)/4),math.ceil((max(p[0] for p in P)+r)/4)+1):
   for v in range(math.floor((min(p[2] for p in P)-r)/4),math.ceil((max(p[2] for p in P)+r)/4)+1):
    q=near(P,u*4,v*4)
    if q and q[0]<r:out[u,v]=round((q[1]-.06-max(0,q[0]-m['half'])*.6)*100),'road' if q[0]<=m['half'] else 'bank'
 return out
if __name__=='__main__':decks()
