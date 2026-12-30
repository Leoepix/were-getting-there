"""Take a full rebuild of map/under/ only at named places.

 under.py and bridges.py work on the whole city at once, and a better rule for
 one crossing can unsettle a road elsewhere that was fine. This keeps the
 committed files and copies over only the patches of ground that reach within
 r metres of a given spot, each whole, so no seam is left at its edge.

   patch.py REBUILT_ROOT [--dry] x,z,r ...
"""
import sys,json,zlib,math
from pathlib import Path
from collections import defaultdict
root=Path(__file__).parents[2]
def unpack(p):return json.loads(zlib.decompress(p.read_bytes(),-15)) if p.exists() else {}
def pack(v):c=zlib.compressobj(9,zlib.DEFLATED,-15);return c.compress(json.dumps(v,separators=(',',':')).encode())+c.flush()
def book(r):return {p.stem:unpack(p) for p in (r/'map/under').glob('*_*.bin')}
pairs=lambda v:dict(zip(v[::2],v[1::2]))
place=lambda id:((q:=(int(id)+2048)//4096)*32,(int(id)-q*4096)*32)
def heights(b):
 """grid point -> [(page, tile, index)], and what each record says there"""
 v={}
 for n,T in b.items():
  for id,u in T.items():
   i,j=place(id);h,l=pairs(u.get('h',[])),pairs(u.get('lift',[]))
   for q in h.keys()|l.keys():v[n,id,q]=(h.get(q),l.get(q),(i+q%33,j+q//33))
 return v
def main():
 new=Path(sys.argv[1]);dry='--dry' in sys.argv;spots=[tuple(map(float,a.split(','))) for a in sys.argv[2:] if ',' in a]
 A,B=book(root),book(new);ha,hb=heights(A),heights(B);diff=defaultdict(list)
 for k in ha.keys()|hb.keys():
  a,b=ha.get(k),hb.get(k)
  if not a or not b or a[:2]!=b[:2]:diff[(a or b)[2]].append(k)
 # whole patches: changed points within 12 m of each other
 take=set();todo=[p for p in diff if any(math.dist((p[0]*4,p[1]*4),s[:2])<s[2] for s in spots)]
 while todo:
  p=todo.pop()
  if p in take:continue
  take.add(p);todo+=[q for u in range(-1,2) for v in range(-1,2) if (q:=(p[0]+u,p[1]+v)) in diff and q not in take]
 near={(p[0]+u,p[1]+v) for p in take for u in range(-4,5) for v in range(-4,5)}
 hit=lambda x,z:(round(x/4),round(z/4)) in near or any(math.dist((x,z),s[:2])<s[2] for s in spots)
 mid={'open':lambda r:((r[0]+r[2])/2,(r[1]+r[3])/2),'flat':lambda r:((r[0]+r[2])/2,(r[1]+r[3])/2),'ride':lambda r:((r[0]+r[3])/2,(r[1]+r[4])/2)}
 changed=set();count=defaultdict(int)
 for p in take:
  for n,id,q in diff[p]:
   u=A.setdefault(n,{}).setdefault(id,{});b=hb.get((n,id,q),(None,None))
   for key,v in(('h',b[0]),('lift',b[1])):
    d=pairs(u.get(key,[]));d.pop(q,None)
    if v is not None:d[q]=v
    if d:u[key]=[w for k in sorted(d) for w in(k,d[k])]
    else:u.pop(key,None)
   changed.add(n)
 for n in A.keys()|B.keys():
  for id in A.get(n,{}).keys()|B.get(n,{}).keys():
   for key,m in mid.items():
    a=A.get(n,{}).get(id,{}).get(key,[]);b=B.get(n,{}).get(id,{}).get(key,[])
    out=[r for r in a if not hit(*m(r))]+[r for r in b if hit(*m(r))]
    if sorted(map(json.dumps,out))!=sorted(map(json.dumps,a)):
     count[key]+=len({json.dumps(r) for r in a}^{json.dumps(r) for r in out});A.setdefault(n,{}).setdefault(id,{})[key]=out;changed.add(n)
     if not out:del A[n][id][key]
 print('of',len(diff),'changed points took',len(take),'in',len(changed),'pages; pieces',dict(count))
 if not dry:
  for n in changed:(root/f'map/under/{n}.bin').write_bytes(pack(A[n]))
  (root/'map/under/index.json').write_text(json.dumps(sorted(p.stem for p in (root/'map/under').glob('*_*.bin'))))
if __name__=='__main__':main()
