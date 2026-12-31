"""Highway ramps that ended in the grass, in the air or on the wrong level.

    python raw/rebuild/rampends.py          after under.py, bridges.py, unpit.py

LINKS are pieces the map lacks, by hand, each between two loose ends. Their
heights, the corrected heights of the ramps beside them (`runs`) and the ground
(`ground`) are those of the 2022 laser survey (class 17 the deck, class 2 the
land), read once and kept in rampends.json. Safe to run again, and on newer
map files: everything is written as it should be, nothing is added to what is
there. City ground goes to map/under, ground past the city line to map/highway.
"""
import json,math
from collections import defaultdict
from pathlib import Path
from graph import root,unpack,pack
from patch import pairs
DATA=json.loads(Path(__file__).with_suffix('.json').read_text())
# at: the line from one loose end to the other [x, y, z]. deck: a bridge.
# plain: how many of the last pieces lie in a street and have no paint.
LINKS=[
 # Two ramps of the I-76 and Roosevelt Boulevard interchange cross here, one
 # 6 m above the other. The upper one had no bridge and both stood half way.
 dict(name='ramp over the ramp to City Avenue',mode='motorway_link',width=4.9,tag='',
  at=[(-3998.31,42.78,-6609.41),(-3989.33,42.72,-6605)]),
 # I-76 to City Avenue, over two ramps: OpenStreetMap has it as a bridge.
 dict(name='I-76 to City Avenue',mode='motorway_link',width=4.9,tag='',
  at=[(-3822.33,43.9,-6484),(-3830.6,43.7,-6483.2),(-3842.2,43.38,-6480.3),(-3851.6,43.1,-6476.6),(-3862.6,43.02,-6471.6),(-3871.33,43.05,-6466.67)]),
 # This ramp to I-95 began in the grass beside its street.
 dict(name='ramp at (11300, -8050)',mode='motorway_link',width=4.9,tag='road',plain=-2,
  at=[(11304.6,4.36,-8058.2),(11300.3,4.38,-8048.6),(11297.66,4.5,-8040)]),
 # Woodhaven Road over the creek at the city line, both ways.
 dict(name='Woodhaven Road east',mode='motorway_link',width=(8,4.9),tag='road',
  at=[(16958.03,13.5,-13858.5),(16963.5,14,-13836.5),(16969.6,14.5,-13812.5),(16975,14.93,-13790.67)]),
 dict(name='Woodhaven Road west',mode='motorway_link',width=(4.9,8),tag='road',plain=1,
  at=[(17000.99,15.15,-13797.31),(16994.8,14.72,-13817),(16990.3,14.26,-13837),(16986.6,13.92,-13853),(16985.2,13.77,-13859.5)]),
]
# Pieces the links replace: x, z of their middle.
GONE=[(11293.3,-8053.8),(11295.3,-8050.8),(11296.55,-8047.8),(11297,-8044.7),(11297.45,-8041.6)]
# Streets of the suburbs that stop short of the city's own asphalt: more of it.
PAVE={'-4_-7':{-32*4096-50:[[(-4057.3,-6272),(-4060.6,-6281),(-4064,-6290),(-4059,-6298),(-4050.5,-6288),(-4046.5,-6280.5),(-4040.7,-6276.4),(-4042.6,-6272)]]}}
# Pieces of road on an embankment that are part of a bridge: x, z, radius.
DECKS=[(-4004.7,-6612.4,9),(-3871.9,-6466,2.2),(16961.8,-13843.5,11),(16989.5,-13838.5,11)]
tile=lambda x,z:(math.floor(x/128),math.floor(z/128))
page=lambda i,j:f'{i//8}_{j//8}'
near=lambda p,q,r=.3:math.hypot(p[0]-q[0],p[2]-q[2])<r
def curve(P,step=4):
 """Points every 4 m on a smooth line through P, and the direction there."""
 n=len(P);S=[0]
 for a,b in zip(P,P[1:]):S.append(S[-1]+math.dist(a[::2],b[::2]))
 T=[]
 for i in range(n):
  a,b=max(0,i-1),min(n-1,i+1);T.append([(P[b][k]-P[a][k])/(S[b]-S[a]) for k in range(3)])
 if n>2:
  # an end leaves so that its first stretch is an even bend
  for e,o in((0,1),(n-1,n-2)):
   L=S[o]-S[e];T[e]=[2*(P[o][k]-P[e][k])/L-T[o][k] for k in range(3)]
 out=[];N=max(1,round(S[-1]/step));i=0
 for m in range(N+1):
  s=S[-1]*m/N
  while i<n-2 and s>S[i+1]:i+=1
  L=S[i+1]-S[i];t=(s-S[i])/L;h=(2*t**3-3*t*t+1,(t**3-2*t*t+t)*L,3*t*t-2*t**3,(t**3-t*t)*L)
  d=((6*t*t-6*t)/L,3*t*t-4*t+1,(6*t-6*t*t)/L,3*t*t-2*t)
  mix=lambda w,k:w[0]*P[i][k]+w[1]*T[i][k]+w[2]*P[i+1][k]+w[3]*T[i+1][k]
  u=[mix(d,k) for k in(0,2)];l=math.hypot(*u);out.append(([round(mix(h,k),2) for k in range(3)],(u[0]/l,u[1]/l)))
 return out
def pieces(m):
 C=curve(m['at']);w0,w1=(m['width'],)*2 if not isinstance(m['width'],tuple) else m['width'];n=len(C)-1;out=[];s=0
 def edge(k):
  (x,_,z),(ux,uz)=C[k];w=(w0+(w1-w0)*k/n)/2;return[round(v,2) for v in(x+uz*w,z-ux*w,x-uz*w,z+ux*w,x,z)]
 for k in range(n):
  a,b=C[k][0],C[k+1][0]
  tag='' if any(math.hypot((a[0]+b[0])/2-x,(a[2]+b[2])/2-z)<r for x,z,r in DECKS) else m['tag'];out.append([a,b,round((w0+(w1-w0)*(k+.5)/n),2),True,s,m['mode'],'',tag,[edge(k),edge(k+1)],0 if k>=n-m.get('plain',0) or k<-m.get('plain',0) else 1]);s+=math.dist(a[::2],b[::2])
 return out
def ribbons():
 """Every list of ribbons in the map, by file: {file: {tile: list}}."""
 F={f:unpack(f) for f in sorted((root/'map/transit').glob('*_*.bin'))};o=root/'map/outer.bin';F[o]=unpack(o)
 return F,lambda f:F[f]['way'] if f==o else {k:t['way'] for k,t in F[f].items() if 'way' in t},o
def roads():
 F,rows,outer=ribbons();text={f:json.dumps(v) for f,v in F.items()}
 new=[(m,pieces(m)) for m in LINKS];mine={(*r[0][::2],*r[1][::2]) for _,R in new for r in R}
 for f in F:
  for k,v in rows(f).items():v[:]=[s for s in v if (*s[0][::2],*s[1][::2]) not in mine and not any(math.hypot((s[0][0]+s[1][0])/2-x,(s[0][2]+s[1][2])/2-z)<.4 for x,z in GONE)]
 grid=defaultdict(list);moved=0
 for r in DATA['runs'].values():
  for p in r:grid[round(p[0]),round(p[2])].append(p)
 for f in F:
  for v in rows(f).values():
   for s in v:
    hit=[next((q for a in(-1,0,1) for b in(-1,0,1) for q in grid.get((round(p[0])+a,round(p[2])+b),()) if near(p,q,.12)),None) for p in s[:2]]
    if s[2]>5 or not any(hit):continue
    for e,q in enumerate(hit):
     if q:s[e][1]=q[1];moved+=1
    if s[7] and any(math.hypot((s[0][0]+s[1][0])/2-x,(s[0][2]+s[1][2])/2-z)<r for x,z,r in DECKS):s[7]=''
 for m,R in new:
  # Both roads end on one line where they meet, and the dashes run on.
  for r,e in((R[0],0),(R[-1],1)):
   for f in F:
    for v in rows(f).values():
     for s in v:
      for k in(0,1):
       if not near(s[k],r[e],.05) or len(s)<9 or not s[8]:continue
       g=s[8][k]
       # half way between the two directions, the same for both
       x,_,z=r[e];w=math.hypot(g[2]-g[0],g[3]-g[1]);d=(s[1][0]-s[0][0],s[1][2]-s[0][2]);l=math.hypot(*d);q=(r[1][0]-r[0][0],r[1][2]-r[0][2]);t=math.hypot(*q)
       u=-1 if d[0]*q[0]+d[1]*q[1]<0 else 1;c=(d[0]*u/l+q[0]/t,d[1]*u/l+q[1]/t);l=math.hypot(*c)/w*2;c=(c[0]/l,c[1]/l)
       h=[round(v,2) for v in(x+c[1],z-c[0],x-c[1],z+c[0],x,z)];r[8][e]=h;s[8][k]=h if u>0 else [*h[2:4],*h[:2],*h[4:]]
       if not e and k:r0=s[4]+math.dist(s[0][::2],s[1][::2])
       elif not e:r0=0
  for r in R:
   r[4]=round(r[4]+r0,2);i,j=tile((r[0][0]+r[1][0])/2,(r[0][2]+r[1][2])/2);k=str(i*4096+j)
   f=root/f'map/transit/{page(i,j)}.bin'
   if k in F[outer]['way'] or f not in F or k not in F[f]:F[outer]['way'].setdefault(k,[]).append(r)
   else:F[f][k]['way'].append(r)
  print(m['name'],len(R),'pieces')
 n=0
 for f,v in F.items():
  if json.dumps(v)!=text[f]:pack(f,v);n+=1
 print(moved,'ends at their surveyed height;',n,'files written')
def ground():
 """[x/4, z/4, cm] to every tile that has the point."""
 city=set();under={};land={}
 for f in root.glob('map/*_*.bin'):city|={int(k) for k in unpack(f)}
 for x,z,h in DATA['ground']:
  for i in{x//32,(x-1)//32}:
   for j in{z//32,(z-1)//32}:
    id=i*4096+j;n=page(i,j);q=x-i*32+33*(z-j*32)
    if id in city:under.setdefault(n,{}).setdefault(str(id),{})[q]=h
    else:land.setdefault(n,{}).setdefault(str(id),{})[q]=h
 flat=lambda d:[w for q in sorted(d) for w in(q,d[q])]
 for n,T in under.items():
  f=root/f'map/under/{n}.bin';P=unpack(f) if f.exists() else {}
  for id,g in T.items():
   t=P.setdefault(id,{});t['h']=flat({**pairs(t.get('h',[])),**g})
   if t.get('lift'):t['lift']=flat({q:v for q,v in pairs(t['lift']).items() if q not in g})
  pack(f,P)
 (root/'map/under/index.json').write_text(json.dumps(sorted(p.stem for p in (root/'map/under').glob('*_*.bin'))))
 for n,T in land.items():
  f=root/f'map/highway/{n}.bin';P=unpack(f) if f.exists() else {};P.setdefault('tiles',{})
  for id,g in T.items():t=P['tiles'].setdefault(id,{});t['h']=flat({**pairs(t.get('h',[])),**g})
  for id,q in PAVE.get(n,{}).items():P['tiles'].setdefault(str(id),{})['pave']=[[p] for p in q]
  pack(f,P)
 (root/'map/highway/index.json').write_text(json.dumps(sorted(p.stem for p in (root/'map/highway').glob('*_*.bin'))))
 print(len(DATA['ground']),'points of ground in',len(under),'pages of the city and',len(land),'past it')
if __name__=='__main__':roads();ground()
