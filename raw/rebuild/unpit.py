"""Hand corrections to the ground under bridges.

    python unpit.py

PITS are outlines drawn by hand where under.py dug a street that is not low.
Inside them map/under no longer changes the ground. LEVEL holds outlines where
the land below a bridge was guessed too high, and its real height in metres. Run it after under.py and bridges.py. Safe to run again.
"""
import json
from pathlib import Path
from patch import root,unpack,pack,pairs,place
PITS={
 # Cottman Avenue's corner west of the bridges over Roosevelt Boulevard: it is
 # as high as they are, and stood 5 m down behind a wall of earth.
 'Cottman and Roosevelt':[(2236,-12146),(2247,-12156),(2281.5,-12134),(2293,-12129),(2314,-12115),(2322,-12104),(2322,-12080),(2236,-12080)],
 # The south edge of the bridge over Roosevelt Boulevard's underpass at Broad
 # Street: a hole in the street at the crossing.
 'Broad and Roosevelt':[(1250,-7466),(1266,-7466),(1266,-7461),(1250,-7461)],
}
LEVEL={
 # The Schuylkill between its banks under the two Roosevelt Boulevard bridges.
 'Schuylkill at Roosevelt':(3.2,[(-2574,-6031),(-2556,-6017),(-2540,-6005),(-2470,-6030),(-2440,-6063),(-2452,-6072),(-2471,-6085),(-2484,-6094),(-2496,-6103),(-2504,-6112)]),
}
def inside(x,z,p):
 odd=False
 for(a,b),(c,d) in zip(p,p[1:]+p[:1]):
  if(b>z)!=(d>z) and x<(c-a)*(z-b)/(d-b)+a:odd=not odd
 return odd
def main():
 for f in sorted((root/'map/under').glob('*_*.bin')):
  P=unpack(f);n=0
  for id,t in P.items():
   i,j=place(id)
   for key in('h','lift'):
    d=pairs(t.get(key,[]));keep={q:v for q,v in d.items() if not any(inside((i+q%33)*4,(j+q//33)*4,p) for p in PITS.values())}
    if len(keep)<len(d):n+=len(d)-len(keep);t[key]=[w for q in sorted(keep) for w in(q,keep[q])]
   d=pairs(t.get('h',[]));was=dict(d)
   for y,p in LEVEL.values():
    for q in d:
     if inside((i+q%33)*4,(j+q//33)*4,p):d[q]=round(y*100)
   if d!=was:n+=sum(d[q]!=was[q] for q in d);t['h']=[w for q in sorted(d) for w in(q,d[q])]
  if n:f.write_bytes(pack(P));print(f.stem,n,'points changed')
if __name__=='__main__':main()
