"""Railway bridges that a road bridge crosses.

    python railspan.py [--dry]          (after railpack.py, under.py, bridges.py)

The survey sees only the upper deck there, so railpack.py takes the track for a
trench or a tube and draws walls in the air. map/under has the land below both. A
stretch of either that joins a railway bridge and has that land more than 3 m
under it is bridge too.
"""
import json,sys,zlib
from collections import defaultdict
from patch import root,unpack,pack,pairs
BRIDGE,SHELL,CUT=1,3,4
def points(d):
 x=y=z=0;out=[]
 for i in range(0,len(d),3):x+=d[i];y+=d[i+1];z+=d[i+2];out.append((x/100,y/100,z/100))
 return out
P={};U={}
def ground(x,z):
 i,j=int(x//128),int(z//128);n=f'{i>>3}_{j>>3}';id=str(i*4096+j)
 if n not in P:P[n]=unpack(root/f'map/{n}.bin');U[n]=unpack(root/f'map/under/{n}.bin')
 t=P[n].get(id)
 if not t:return None
 q=min(32,round((x-i*128)/4))+33*min(32,round((z-j*128)/4))
 return pairs(U[n].get(id,{}).get('h',[])).get(q,t['h'][q])/100
def main():
 f=root/'map/rails.bin';D=unpack(f);end=defaultdict(set);Q=[points(t[2]) for t in D['tracks']];key=lambda p:(round(p[0],1),round(p[2],1))
 for t,q in zip(D['tracks'],Q):
  for p in(q[0],q[-1]):end[key(p)].add(t[1])
 n=0;again=True
 while again:   # a trench beside a tube beside a bridge: work outwards from the bridge
  again=False
  for t,q in zip(D['tracks'],Q):
   if t[1] not in(CUT,SHELL) or not any(BRIDGE in end[key(p)] for p in(q[0],q[-1])):continue
   g=[(p[1]-h) for p in q if(h:=ground(p[0],p[2])) is not None]
   if g and min(g)>3:
    print(t[0],t[1],'%.0f, %.0f to %.0f, %.0f'%(q[0][0],q[0][2],q[-1][0],q[-1][2]),'%.1f m up'%min(g))
    t[1]=BRIDGE;n+=1;again=True
    for p in(q[0],q[-1]):end[key(p)].add(BRIDGE)
 print(n,'stretches')
 if n and '--dry' not in sys.argv:f.write_bytes(pack(D))
if __name__=='__main__':main()
