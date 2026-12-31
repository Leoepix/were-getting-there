"""Give back the surveyed ground where under.py dug a street that is not low.

    python unpit.py

PITS are outlines drawn by hand. Inside them map/under no longer changes the
ground. Run it after under.py and bridges.py. Safe to run again.
"""
import json
from pathlib import Path
from patch import root,unpack,pack,pairs,place
PITS={
 # Cottman Avenue's corner west of the bridges over Roosevelt Boulevard: it is
 # as high as they are, and stood 5 m down behind a wall of earth.
 'Cottman and Roosevelt':[(2236,-12146),(2247,-12156),(2281.5,-12134),(2293,-12129),(2314,-12115),(2322,-12104),(2322,-12080),(2236,-12080)],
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
  if n:f.write_bytes(pack(P));print(f.stem,n,'points back')
if __name__=='__main__':main()
