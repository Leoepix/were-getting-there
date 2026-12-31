"""Roads and bridges that sag or hang away from their surveyed height.

    python resurvey.py SCRATCH [--write] [x,z,r ...]     (after grade.py)

grade.py fits one smooth profile through a bridge and the roads beside it. A
wrong pin at one end, such as a rail cut taken for the ground, bends it by up
to 8 m. Here every joint of a ribbon has the heights the laser survey saw at
that very spot (deck, ground), and each road takes the path through them with
the fewest jumps. A road under a bridge sees only the bridge: it keeps its own
height, because going up there and down again costs more. With places given,
only runs that come within r metres of one are changed. Safe to run again.
"""
import heapq,json,math,sys
from collections import defaultdict
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from graph import pack,unpack,root
# Fitted by hand: Vine Street, 30th Street. Left alone: I-95 beside the airport,
# and Frankford Creek, where the survey saw the El above the street.
hand=lambda x,z:-1790<x<900 and -1290<z<200 or x<-7500 and z>7000 or 5950<x<6170 and -6250<z<-6080
# Highway pieces buried inside the bridge that js/east.js draws whole. Their
# walls stood in PATCO's way.
buried=lambda s:s[5].startswith('motorway') and (1382<(s[0][0]+s[1][0])/2<1480 and -330<(s[0][2]+s[1][2])/2<-280 or 2490<max(s[0][0],s[1][0])<2510 and -80<s[0][2]<-30)
# Decks the map has no bridge for: Belmont Ave over the Main Line at Girard.
# [mode, width, [x, y, z], ...], heights from the survey.
MISSING=[['secondary',12,[-4146.6,39.1,-2307.6],[-4145.3,39.1,-2303.4],[-4144.7,39.1,-2299],[-4144.1,39.1,-2295],[-4143.5,39.1,-2291],[-4143,39.1,-2287],[-4142.4,39.1,-2283],[-4141.8,39.05,-2279],[-4141.3,39,-2275],[-4140.7,38.95,-2271]]]
def add(pages):
 have={(*s[0],*s[1]) for P in pages.values() for t in P.values() for s in t['way']}
 for mode,w,*q in MISSING:
  P=np.array(q);t=np.gradient(P[:,[0,2]],axis=0);t/=np.hypot(*t.T)[:,None];n=np.c_[t[:,1],-t[:,0]]*w/2;d=0
  E=[[round(float(v),2) for v in(p[0]+m[0],p[2]+m[1],p[0]-m[0],p[2]-m[1],p[0],p[2])] for p,m in zip(P,n)]
  for i in range(len(q)-1):
   L=math.dist(q[i],q[i+1])
   if (*q[i],*q[i+1]) not in have:
    a,b=(math.floor((q[i][k]+q[i+1][k])/256) for k in(0,2));T=pages[f'{a//8}_{b//8}'].setdefault(str(a*4096+b),{'way':[]});T['way'].append([q[i],q[i+1],w,True,round(d,2),mode,'','',[E[i],E[i+1]],1])
   d+=L
KEEP,JUMP,OFF=.2,4,.5
def main():
 scratch=Path(sys.argv[1]);write='--write' in sys.argv;spots=[tuple(map(float,a.split(','))) for a in sys.argv[2:] if ',' in a]
 R=np.load(scratch/'survey.npz')['rows'];T=cKDTree(R[:,:2])
 names=json.loads((root/'map/transit/index.json').read_text());pages={n:unpack(root/f'map/transit/{n}.bin') for n in names}
 # The first two tiles past the city line are in outer.bin; the same roads run on.
 outer=unpack(root/'map/outer.bin');names.append('outer');pages['outer']={k:{'way':v} for k,v in outer.get('way',{}).items()}
 S={};N=defaultdict(list)
 for P in pages.values():
  for t in P.values():
   for s in t['way']:S.setdefault((*s[0],*s[1]),s)
 S=list(S.values());Y={};k2=lambda p:(p[0],p[2])
 for i,s in enumerate(S):
  for e in(0,1):N[k2(s[e])].append((i,e));Y[k2(s[e])]=s[e][1]
 keys=list(N);d,near=T.query(np.array(keys));C={};span=set()
 for p,dd,k in zip(keys,d,near):
  c=[]
  if dd<.3 and not hand(*p):
   r=R[k]
   if r[3]>=4:c.append(float(r[2]))
   if r[5]>=3:c.append(float(r[4]))
  C[p]=c
  if c and R[k][3]>=4 and R[k][5]<3:span.add(p)
 # chains between forks
 used=set();chains=[]
 def walk(i,e):
  out=[k2(S[i][e])]
  while True:
   used.add(i);o=k2(S[i][1-e]);out.append(o);v=[q for q in N[o] if q[0]!=i]
   if len(v)!=1 or v[0][0] in used:return out
   i,e=v[0]
 for i,s in enumerate(S):
  for e in(0,1):
   if i not in used and len(N[k2(s[e])])!=2:chains.append(walk(i,e))
 for i in range(len(S)):
  if i not in used:chains.append(walk(i,0))
 fixed={};new={}
 for ch in sorted(chains,key=len,reverse=True):
  st=[]
  for p in ch:
   if p in fixed:st.append([(fixed[p],0,0)]);continue
   o=[(c,0,1) for c in C[p]];ok=any(abs(c-Y[p])<OFF for c in C[p]);st.append(o+[(Y[p],0 if ok else KEEP if C[p] else .02,0)])
  cost=[np.array([s[1] for s in st[0]],float)];back=[]
  for a,b,p,q in zip(st,st[1:],ch,ch[1:]):
   L=math.dist(p,q);m=np.array([[cost[-1][i]+JUMP*max(0,abs(v[0]-u[0])-.03-.09*L) for i,u in enumerate(a)] for v in b])
   back.append(m.argmin(1));cost.append(m.min(1)+[v[1] for v in b])
  j=int(cost[-1].argmin());pick=[j]
  for bk in reversed(back):j=int(bk[j]);pick.append(j)
  pick.reverse();y=np.array([st[i][j][0] for i,j in enumerate(pick)]);on=np.array([st[i][j][2] for i,j in enumerate(pick)]);y0=np.array([Y[p] for p in ch])
  # Only runs that are really off, out to where the two agree. Gaps in the
  # survey inside a run are bridged.
  dev=np.where(on>0,y-y0,np.nan);bad=np.flatnonzero(np.nan_to_num(abs(dev))>OFF+.2);i=0
  while i<len(bad):
   a=b=bad[i]
   while a>0 and not(on[a-1] and abs(dev[a-1])<.12) and (on[a-1] or on[max(0,a-6):a].any()):a-=1
   while b<len(ch)-1 and not(on[b+1] and abs(dev[b+1])<.12) and (on[b+1] or on[b+2:b+8].any()):b+=1
   g=np.arange(a,b+1);h=g[on[g]>0]
   if len(h)>3:
    v=np.interp(g,h,y[h]);w=np.r_[v[0],v,v[-1]];v=(w[:-2]+2*w[1:-1]+w[2:])/4
    for q,z in zip(g,v):new[ch[q]]=round(float(z),2);
   while i<len(bad) and bad[i]<=b:i+=1
  for p in(ch[0],ch[-1]):fixed[p]=new.get(p,Y[p])
 # groups of touching runs
 seen=set();groups=[]
 for p in new:
  if p in seen:continue
  q=[p];seen.add(p);g=[]
  while q:
   a=q.pop();g.append(a)
   for i,e in N[a]:
    b=k2(S[i][1-e])
    if b in new and b not in seen:seen.add(b);q.append(b)
  groups.append(g)
 take={}
 for g in sorted(groups,key=lambda g:-max(abs(new[p]-Y[p]) for p in g)):
  w=max(g,key=lambda p:abs(new[p]-Y[p]));hit=not spots or any(math.dist(p,s[:2])<s[2] for p in g for s in spots)
  step=max((abs(new.get(k2(S[i][1-e]),S[i][1-e][1])-new[p])/max(.5,math.dist(k2(S[i][1-e]),p)) for p in g for i,e in N[p]),default=0)
  if hit and max(abs(new[p]-Y[p]) for p in g)>1.2:
   # A road on the ground can't sink a little: the land beside it stays up.
   take.update((p,new[p]) for p in g if new[p]>Y[p]-.3 or new[p]<Y[p]-2.5 or p in span);s=S[N[w][0][0]];print(f'({w[0]:.0f}, {w[1]:.0f}) {s[5]} {s[7] or "deck"}: {len(g)} joints, {Y[w]:.1f} to {new[w]:.1f}, steepest {step:.0%}')
 # Beyond a corrected run the change fades out at 2.5%, so its end is no step.
 q=[(-abs(take[p]-Y[p]),p,take[p]-Y[p]) for p in take];heapq.heapify(q);done=set(take);fade={}
 while q:
  _,p,v=heapq.heappop(q)
  if p in fade and fade[p]!=v:continue
  for i,e in N[p]:
   b=k2(S[i][1-e]);w=min([max(0,abs(v)-.025*math.dist(p,b))]+[max(0,math.copysign(1,v)*(c-Y[b])) for c in C[b]])
   if b not in done and w>max(.05,abs(fade.get(b,0))) and not hand(*b):fade[b]=math.copysign(w,v);heapq.heappush(q,(-w,b,fade[b]))
 take.update((p,round(Y[p]+v,2)) for p,v in fade.items())
 # js/east.js ends at x 2512, a metre under the survey: rise from there.
 for p in take:
  if 2490<p[0]<2590 and -80<p[1]<-20:f=max(0,min(1,(p[0]-2508)/80));take[p]=round(46.21+(take[p]-46.21)*f,2)
 if write:
  size={n:sum(len(t['way']) for t in P.values()) for n,P in pages.items()};add(pages)
  for n,P in pages.items():
   ch=size[n]!=sum(len(t['way']) for t in P.values())
   for t in P.values():
    n0=len(t['way']);t['way']=[s for s in t['way'] if not buried(s)];ch|=len(t['way'])<n0
    for s in t['way']:
     # Where the survey saw only a deck at both ends, it is one.
     if s[7] and all(k2(p) in take and k2(p) in span for p in s[:2]):s[7]='';ch=True
     for e in(0,1):
      if k2(s[e]) in take:s[e][1]=take[k2(s[e])];ch=True
   if ch and n=='outer':outer['way']={k:t['way'] for k,t in P.items()};pack(root/'map/outer.bin',outer)
   elif ch:pack(root/f'map/transit/{n}.bin',P)
if __name__=='__main__':main()
