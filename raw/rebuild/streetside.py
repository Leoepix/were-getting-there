"""Streets beside a highway that stands on a bank or a wall.
     python3 raw/rebuild/streetside.py [list]
The survey has one height every 4 m, and a highway's own height wherever the
highway is. Where a street runs right beside it, the ground between the last
point under the highway and the first one on the street is a slope that lies
across the street, a row of teeth in the lane. The street is right and the
highway has its own deck, so such points under the highway come down to the
street, as far in as a triangle can touch the roadway. The highway's piece gets
walls down to the ground ('fill') where it stood on that bank.
Runs after rampends_south.py and before bridgefix.py. Running it twice is fine."""
import json,math,sys
from collections import defaultdict
import numpy as np
from patch import root,unpack,pack,pairs
HALF=[7,7,6,4.5,3.4,3]  # half a roadway by class, see WIDE in js/cuts.js
NOT=('TRL','EXPY','RAMP','PED','WALK','STEP')
SKIP=[(-1700,-650,-1370,150),(1290,-400,1470,-240)] # drawn by js/station-roads.js, js/east.js
WIDE=13 # how far past our highway's edge the survey still has its height
ROAD=('motorway','motorway_link','trunk','trunk_link')
R=lambda *v:[round(float(q),2) for q in v]
page=lambda i,j:f'{i>>3}_{j>>3}'
def main():
 land={};U={};T={}
 for f in (root/'map').glob('*_*.bin'):
  for k,t in unpack(f).items():
   if isinstance(t,dict) and t.get('h'):land[int(k)]=t
 for at,B in(('under',U),('transit',T)):
  for f in (root/f'map/{at}').glob('*_*.bin'):B[f.stem]=unpack(f)
 ij=lambda k:((k+2048)//4096,k-(k+2048)//4096*4096)
 over={k:pairs(U.get(page(*ij(k)),{}).get(str(k),{}).get('h',[])) for k in land}
 def h(gx,gz):
  """Height in cm of the grid point 4 gx, 4 gz."""
  i,j=gx>>5,gz>>5;k=i*4096+j
  if k not in land:return None
  n=(gx&31)+33*(gz&31);return over[k].get(n,land[k]['h'][n])
 # Highway pieces and street decks, by 32 m cell
 cell=defaultdict(list)
 for name,p in T.items():
  for k,t in p.items():
   for r in t.get('way',[]):
    a,b=r[0],r[1]
    for u in range(int(min(a[0],b[0])-26)>>5,(int(max(a[0],b[0])+26)>>5)+1):
     for v in range(int(min(a[2],b[2])-26)>>5,(int(max(a[2],b[2])+26)>>5)+1):cell[u,v].append((r,name))
 def deck(x,z,pad,road):
  """Nearest piece of a highway (or street) that covers x, z: (piece, height)."""
  best=None
  for r,name in cell.get((int(x)>>5,int(z)>>5),[]):
   if (r[5] in ROAD)!=road:continue
   (ax,ay,az),(bx,by,bz)=r[:2];dx,dz=bx-ax,bz-az;L=dx*dx+dz*dz
   if not L:continue
   f=min(1,max(0,((x-ax)*dx+(z-az)*dz)/L));d=math.hypot(ax+dx*f-x,az+dz*f-z)-r[2]/2
   if d<pad and(best is None or d<best[0]):best=(d,r,ay+(by-ay)*f,name)
  return best
 meets=defaultdict(list)
 for k,t in land.items():
  for c,p,_,kind in t['s']:
   if c>9 or kind in NOT:continue
   for a,b in zip(p,p[1:]):
    n=max(1,math.ceil(math.dist(a,b)/3))
    for m in range(n+1):
     x,z=a[0]+(b[0]-a[0])*m/n,a[1]+(b[1]-a[1])*m/n
     if cell.get((int(x)>>5,int(z)>>5)) and(deck(x,z,1,True) or deck(x,z,.5,False)):meets[int(x//32),int(z//32)].append((x,z))
 new={};edge={};spots=defaultdict(int)
 for k,t in land.items():
  i,j=ij(k)
  for c,p,_,kind in t['s']:
   if c>9 or kind in NOT:continue
   half=HALF[min(c,5)]
   S=[]
   for a,b in zip(p,p[1:]):
    n=max(1,math.ceil(math.dist(a,b)/3));S+=[(a[0]+(b[0]-a[0])*m/n,a[1]+(b[1]-a[1])*m/n) for m in range(n)]
   S.append(tuple(p[-1]));H=[]
   if not any(cell.get((int(x)>>5,int(z)>>5)) for x,z in S):continue
   for x,z in S:
    # The street's own height: ground on it that no highway or deck covers.
    q=[]
    if not deck(x,z,0,True) and not deck(x,z,.5,False):
     gx,gz=round(x/4),round(z/4)
     for u in range(gx-2,gx+3):
      for v in range(gz-2,gz+3):
       d=math.hypot(u*4-x,v*4-z);y=h(u,v)
       if d<half+2 and y is not None:
        D=deck(u*4,v*4,WIDE,True)
        q.append((d,y,bool(D) and(D[0]<1.5 or abs(D[2]*100-y)<150)))
     # Points as high as the highway count only where all are: the two meet.
     if any(not c for *_,c in q):q=[v for v in q if not v[2]]
    q.sort();H.append(float(np.median([y for _,y,_ in q[:3]])) if q else None)
   for m,(x,z) in enumerate(S):
    if any(a<x<c_ and b<z<d for a,b,c_,d in SKIP):continue
    q,w=S[max(0,m-1)],S[min(len(S)-1,m+1)];L=math.dist(q,w) or 1;ux,uz=(w[0]-q[0])/L,(w[1]-q[1])/L
    # Where the street itself goes under or over the highway, under.py has done
    # the ground; a street that climbs to it must keep its slope.
    if any(abs((X-x)*uz-(Z-z)*ux)<5 and abs((X-x)*ux+(Z-z)*uz)<27 for u in(-1,0,1) for v in(-1,0,1) for X,Z in meets.get((int(x//32)+u,int(z//32)+v),())):continue
    near=[(abs(n-m),H[n]) for n in range(max(0,m-3),min(len(S),m+4)) if H[n] is not None]
    if not near or max(q for _,q in near)-min(q for _,q in near)>220:continue
    y=min(near)[1];gx,gz=round(x/4),round(z/4)
    for u in range(gx-4,gx+5):
     for v in range(gz-4,gz+5):
      if math.hypot(u*4-x,v*4-z)>half+5.7:continue
      g=h(u,v)
      if g is None or g<y+80:continue
      D=deck(u*4,v*4,WIDE,True)
      # Only the highway's own height, and not where the two meet.
      if not D or D[0]>3 and abs(D[2]*100-g)>150 or abs(D[2]*100-g)>150 and not D[2]*100>g or D[2]*100<y+120:continue
      new[u,v]=min(new.get((u,v),1e9),round(y));spots[u>>4,v>>4]+=1
      if abs(D[2]*100-g)<150:edge[id(D[1])]=D
 print(len(new),'points,',len(spots),'spots,',len(edge),'pieces with a wall')
 if 'list' in sys.argv:
  for (u,v),n in sorted(spots.items(),key=lambda q:-q[1])[:60]:print(u*64+32,v*64+32,n)
  return
 for (gx,gz),y in new.items():
  for i in{gx>>5,(gx-1)>>5}:
   for j in{gz>>5,(gz-1)>>5}:
    k=i*4096+j
    if k in land:over[k][gx-i*32+33*(gz-j*32)]=y;U.setdefault(page(i,j),{}).setdefault(str(k),{})['h']=None
 for name,p in U.items():
  hit=False
  for k,t in p.items():
   if 'h' in t and t['h'] is None:t['h']=[v for n in sorted(over[int(k)]) for v in(n,over[int(k)][n])];hit=True
  if hit:(root/f'map/under/{name}.bin').write_bytes(pack(p))
 dirty=set()
 for d,r,y,name in edge.values():
  mx,mz=(r[0][0]+r[1][0])/2,(r[0][2]+r[1][2])/2;g=h(round(mx/4),round(mz/4))
  # Still on its bank along the middle, and nothing passes below.
  if r[7]=='' and g is not None and (r[0][1]+r[1][1])*50-g<150:r[7]='fill';dirty.add(name)
 for name in dirty:(root/f'map/transit/{name}.bin').write_bytes(pack(T[name]))
if __name__=='__main__':main()
