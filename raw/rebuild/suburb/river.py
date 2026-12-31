"""The far half of the Walt Whitman Bridge. The city's survey drew its deck as
land in the river, and the ground past the city line was filled in from that
edge: a ridge from 52 m down to the New Jersey bank. This puts the river bed
back, in hand/ (run highways.py after). map/under does the city's half.
"""
import json,zlib
from pathlib import Path
from collections import defaultdict
root=Path(__file__).parents[3];out=root/'raw/rebuild/suburb/hand'
BED=[(2944,5188,3136,5292,-1.35)]      # x, z, X, Z, height
def unpack(p):return json.loads(zlib.decompress(p.read_bytes(),-15)) if p.exists() else {}
def pack(v):c=zlib.compressobj(9,zlib.DEFLATED,-15);return c.compress(json.dumps(v,separators=(',',':')).encode())+c.flush()
pages=defaultdict(dict)
for x,z,X,Z,y in BED:
 for a in range(x//4,X//4+1):
  for b in range(z//4,Z//4+1):
   for i in {a//32,(a-1)//32}:
    for j in {b//32,(b-1)//32}:
     if i*128>=2944:pages[f'{i//8}_{j//8}'].setdefault(str(i*4096+j),{})[a-i*32+33*(b-j*32)]=round(y*100)
for n,T in pages.items():
 p=out/f'{n}.bin';d=unpack(p);d.setdefault('tiles',{})
 for id,h in T.items():
  o=d['tiles'].setdefault(id,{});g=dict(zip(o.get('h',[])[::2],o.get('h',[])[1::2]));g.update(h);o['h']=[v for k in sorted(g) for v in(k,g[k])]
 p.write_bytes(pack(d))
index=set(json.loads((out/'index.json').read_text()))|set(pages);(out/'index.json').write_text(json.dumps(sorted(index)))
print(sorted(pages))
