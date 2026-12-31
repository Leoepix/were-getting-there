"""Pieces of a highway's bank left across the streets that pass under it.
     python3 raw/rebuild/underpass.py [--dry] [--all]     --all looks at the whole city: use it with --dry to find more
The survey has a few points at the deck's height beside the deck's own edge, where
under.py does not look: one or two of them are a wall across the street. A street
under or beside a deck at least 4 m above it keeps the level it has on both sides
of such a lump: every grid point its lanes stand on there comes down to that.
Only the places in PLACES are changed, each looked at. Streets that share a line with
the deck itself (Roosevelt, Cottman, Aramingo) turn up with --all and are fine.
Runs after streetside.py, before bridgefix.py. Running it twice is fine."""
import math,sys
from collections import defaultdict
from patch import root,unpack,pack,pairs
HALF=[7,7,6,4.5,3.4,3]  # as in streetside.py
NOT=('TRL','EXPY','RAMP','PED','WALK','STEP','BRG','CIR')
HIGH=('motorway','motorway_link','trunk','trunk_link')
STEP,SPAN,LUMP,BUMP=2,40,.6,1.5   # sampled every 2 m; a bank across the street is over 1.5 m high and under 40 m thick
SKIP=[(-1790,-1240,-1000,200),(-1100,-1290,896,-420),(1290,-412,1470,-240)] # fitted by hand
PLACES=[(4260,-2732),(4288,-2752),(4360,-2804),(4292,-2708),(5784,-3576),(3828,-2376)] # x, z, all within 45 m
ij=lambda k:((int(k)+2048)//4096,int(k)-(int(k)+2048)//4096*4096)
def main():
 dry='--dry' in sys.argv;every='--all' in sys.argv
 land,under,rail,cell={},{},defaultdict(list),defaultdict(list)
 for f in root.glob('map/*_*.bin'):land.update(unpack(f))
 for f in (root/'map/under').glob('*.bin'):
  for k,t in unpack(f).items():under[k]=pairs(t.get('h',[]))
 for f in (root/'map/transit').glob('*.bin'):
  for t in unpack(f).values():
   for r in t.get('way',[]):
    if r[5] in HIGH and r[3] and not r[7]:
     a,b=r[0],r[1];n=max(1,math.ceil(math.dist(a[::2],b[::2])/8))
     for c in {(int((a[0]+(b[0]-a[0])*m/n)//16)+u,int((a[2]+(b[2]-a[2])*m/n)//16)+v) for m in range(n+1) for u in(-1,0,1) for v in(-1,0,1)}:cell[c].append(r)
 import json;from railspan import points
 D=unpack(root/'map/rails.bin')
 for t in D['tracks']:
  if t[1]==0:
   p=points(t[2])
   for a,b in zip(p,p[1:]):
    n=max(1,math.ceil(math.dist(a,b)/3))
    for m in range(n+1):
     x,z=a[0]+(b[0]-a[0])*m/n,a[2]+(b[2]-a[2])*m/n;rail[int(x//8),int(z//8)].append((x,z))
 def h(gx,gz):
  i,j=gx>>5,gz>>5;k=str(i*4096+j);t=land.get(k)
  if not t:return None
  n=gx-i*32+33*(gz-j*32);return under.get(k,{}).get(n,t['h'][n])/100
 def ground(x,z):
  u,v=math.floor(x/4),math.floor(z/4);q=[h(u,v),h(u+1,v),h(u,v+1),h(u+1,v+1)]
  if None in q:return None
  f,g=x/4-u,z/4-v;return (q[0]*(1-f)+q[1]*f)*(1-g)+(q[2]*(1-f)+q[3]*f)*g
 def deck(x,z,pad):
  y=None
  for r in cell.get((int(x//16),int(z//16)),()):
   a,b=r[0],r[1];dx,dz=b[0]-a[0],b[2]-a[2];f=min(1,max(0,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz or 1)))
   if math.hypot(a[0]+dx*f-x,a[2]+dz*f-z)<r[2]/2+pad:q=a[1]+(b[1]-a[1])*f;y=q if y is None else min(y,q)
  return y
 new={};spots={}
 # A street is cut at the tiles' edges: put its pieces together again.
 lines=[]
 for k,t in land.items():
  for c,p,name,kind in t['s']:
   if c<=9 and kind not in NOT:lines.append((c,p,name,kind))
 by=defaultdict(list)
 for l in lines:by[l[2],l[3],l[0]].append(l[1])
 for (name,kind,c),P in by.items():
  half=HALF[min(c,5)]
  for p in P:
   S=[]
   for a,b in zip(p,p[1:]):
    n=max(1,round(math.dist(a,b)/STEP))
    S+=[(a[0]+(b[0]-a[0])*m/n,a[1]+(b[1]-a[1])*m/n) for m in range(n)]
   S.append(tuple(p[-1]))
   # both ends run on straight, so a bank at a tile's edge has two sides
   for end in(0,1):
    a,b=(S[0],S[min(3,len(S)-1)]) if not end else (S[-1],S[max(0,len(S)-4)]);l=math.dist(a,b)
    if l<1:continue
    E=[]
    for q in P:
     if q is p:continue
     for w,v in((q[0],q[1:]),(q[-1],q[-2::-1])):
      if math.dist(w,a)<.6 and v and not E:
       last=w;
       for g in v:
        n=max(1,round(math.dist(last,g)/STEP));E+=[(last[0]+(g[0]-last[0])*m/n,last[1]+(g[1]-last[1])*m/n) for m in range(1,n+1)];last=g
        if len(E)>SPAN/STEP:break
    E=E[:int(SPAN/STEP)]
    if E and math.dist(E[0],b)<l:E=[]
    S=E[::-1]+S if not end else S+E
   if not any(deck(x,z,10) is not None for x,z in S[::2]):continue
   H=[ground(x,z) for x,z in S];n=len(S);w=int(SPAN/STEP/2)
   if None in H:continue
   # the lowest line without bumps shorter than SPAN
   lo=[min(H[max(0,m-w):m+w+1]) for m in range(n)];O=[max(lo[max(0,m-w):m+w+1]) for m in range(n)]
   # a street that comes up to a deck's height runs over it, not under
   T=[deck(x,z,1) for x,z in S];up=[m for m in range(n) if T[m] is not None and abs(H[m]-T[m])<1.5]
   for m,(x,z) in enumerate(S):
    if any(abs(m-q)<60 for q in up):continue
    if any(a<x<c_ and b<z<d for a,b,c_,d in SKIP) or max(a-b for a,b in zip(H[max(0,m-3):m+4],O[max(0,m-3):m+4]))<BUMP:continue
    y=O[m];top=deck(x,z,10)
    if top is None or top-y<4:continue
    gx,gz=round(x/4),round(z/4);R=int((half+5.7)//4)+1
    for u in range(gx-R,gx+R+1):
     for v in range(gz-R,gz+R+1):
      d=math.dist((u*4,v*4),(x,z))
      if d>half+5.7:continue
      g=h(u,v)
      if g is None or g-y<LUMP:continue
      if any(math.dist(q,(u*4,v*4))<6 for a in(-1,0,1) for b in(-1,0,1) for q in rail.get((u*4//8+a,v*4//8+b),())):continue
      if (u,v) not in new or d<new[u,v][0]:new[u,v]=(d,y,g,name)
 dirty=defaultdict(dict);done=0
 for (u,v),(d,y,g,name) in new.items():
  if not every and not any(math.dist((u*4,v*4),p)<45 for p in PLACES):continue
  hit=False
  for i in{u>>5,(u-1)>>5}:
   for j in{v>>5,(v-1)>>5}:
    k=str(i*4096+j);page=f'{i>>3}_{j>>3}'
    if k in land:dirty[page].setdefault(k,{})[u-i*32+33*(v-j*32)]=round(y*100);hit=True
  if hit:
   done+=1;q=next((q for q in spots if math.hypot(q[0]-u*4,q[1]-v*4)<30),None)
   if not q:q=(u*4,v*4);spots[q]=[0,0,name]
   spots[q][0]+=1;spots[q][1]=max(spots[q][1],g-y)
 for q,(n,m,name) in sorted(spots.items(),key=lambda e:-e[1][1]):print('%d,%d'%q,n,'points, up to %.1f m'%m)
 print(done,'points at',len(spots),'spots')
 if dry:return
 for page,T in dirty.items():
  f=root/f'map/under/{page}.bin';U=unpack(f) if f.exists() else {}
  for k,ch in T.items():
   t=U.setdefault(k,{});e=pairs(t.get('h',[]));e.update(ch);t['h']=[v for n in sorted(e) for v in(n,e[n])]
   if 'lift' in t:
    l=pairs(t['lift'])
    for n in ch:l.pop(n,None)
    t['lift']=[v for n in sorted(l) for v in(n,l[n])]
  f.write_bytes(pack(U))
if __name__=='__main__':main()
