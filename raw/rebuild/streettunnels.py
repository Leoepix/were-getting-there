"""City streets that run through a tunnel, which the map had as a hole with a wall at its end.

    python3 raw/rebuild/streettunnels.py

The city's centreline file tags them TUNL but gives no depth. Known: the line
in plan, the ground, and where the 2022 survey sees a mouth. The rest is a guess:
the depth in between, the headroom, and the open ramp at the end where the survey
sees none (5th Street at Race, Spring Garden Street before the museum steps).
nodes: [x, z, height of the road]. sky: the stretch from this node to the next is
an open cut with walls. head: how far a mouth's front stands above the road.
Drawn by bored() and the mouths in js/highway-phase.js. Safe to run again; the
order does not matter, but hand.py digs the open cut at the north end of 5th.
"""
import math
from patch import root,unpack,pack
R=lambda v,n=3:[round(float(a),n) for a in v]
line=lambda z:1363.19+(-368-z)*.1589 # N 5th Street, centreline 14803
TUNNELS=[
 # Under Race Street, both PATCO tracks and the Franklin Bridge plaza.
 dict(name='N 5th Street',width=6,room=4.3,nodes=[(line(z),z,y) for z,y in((-160,10.5),(-222,6.1),(-290,2.9),(-345,2.9),(-432,4.25))],sky=[0],heads={1:6.2,4:7.5}),
 # Under the hill of the Art Museum.
 dict(name='Spring Garden Street',width=7,room=4.3,nodes=[(-1504.5,-1330.4,14.15),(-1450,-1336,14.6),(-1400,-1341.2,15.3)],sky=[1],heads={0:5.7,1:5.7}),
]
page=lambda i,j:f'{i>>3}_{j>>3}'
def main():
 U={}
 def tile(x,z):
  i,j=math.floor(x/128),math.floor(z/128);p=page(i,j)
  if p not in U:U[p]=unpack(root/f'map/under/{p}.bin')
  return U[p].setdefault(str(i*4096+j),{})
 for m in TUNNELS:
  N=m['nodes'];S=[]
  for k,(a,b) in enumerate(zip(N,N[1:])):
   L=math.dist(a[:2],b[:2]);n=round(L/2);t=((b[0]-a[0])/L,(b[1]-a[1])/L)
   for i in range(n):S.append(([a[c]+(b[c]-a[c])*i/n for c in(0,1,2)],[a[c]+(b[c]-a[c])*(i+1)/n for c in(0,1,2)],t,k in m['sky']))
  mine=lambda x,z:any(math.dist((x,z),a[:2])<1.4 or math.dist((x,z),b[:2])<1.4 for a,b,_,_ in S)
  for a,b,_,_ in S:
   u=tile((a[0]+b[0])/2,(a[1]+b[1])/2)
   if 'bore' in u:u['bore']=[r for r in u['bore'] if not mine(r[0][0],r[0][2])]
   if 'mouth' in u:u['mouth']=[r for r in u['mouth'] if not mine(r[0],r[2])]
  s=0
  for a,b,t,sky in S:
   tile((a[0]+b[0])/2,(a[1]+b[1])/2).setdefault('bore',[]).append([*[R((p[0],p[2],p[1],-t[1],t[0])) for p in(a,b)],m['width'],round(s,2),'residential',m['room'],int(sky)]);s+=math.dist(a[:2],b[:2])
  for k,rise in m['heads'].items():
   # A mouth looks along the road into the tunnel.
   inward=k<len(N)-1 and k not in m['sky'];q=N[k+1] if inward else N[k-1];L=math.dist(N[k][:2],q[:2]);x,z,y=N[k]
   tile(x,z).setdefault('mouth',[]).append(R((x,y,z,(q[0]-x)/L,(q[1]-z)/L,m['width'],rise,3,m['room'])))
  print(m['name'],len(S),'pieces')
 for p,T in U.items():(root/f'map/under/{p}.bin').write_bytes(pack({k:v for k,v in T.items() if v}))
if __name__=='__main__':main()
