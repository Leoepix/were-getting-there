"""Compare the whole compiled city to original records and shared DEM edges."""
from city import *
pages=json.load(open(dest/'index.json'))
boundary=read('City_Limits')[0][0];sh.prepare(boundary)
needed={i*4096+j for i in range(-79,140) for j in range(-162,75) if boundary.intersects(sh.box(i*128,j*128,i*128+128,j*128+128))}
seen=set();houses=set();roads=set();edges={};seams=errors=missing=0
regions=defaultdict(lambda:[0,0,0])
for u,v in pages:
 p=json.loads(zlib.decompress((dest/f'{u}_{v}.bin').read_bytes(),-15))
 for id,t in p.items():
  k=int(id);j=(k+2048)%4096-2048;i=(k-j)//4096
  assert k not in seen;seen.add(k)
  x=i+.5;z=j+.5
  d='north' if -z>=abs(x) else 'south' if z>abs(x) else 'east' if x>0 else 'west'
  r=regions[d];r[0]+=1;r[1]+=len(t['b']);r[2]+=int(not(t['s'] or t['b']))
  houses.update(b[3] for b in t['b']);roads.update(s[2] for s in t['s'])
  missing+=t['missing'];h=t['h'];assert len(h)==1089
  for other,line in [(k-1,h[:33]),(k+1,h[-33:]),(k-4096,h[::33]),(k+4096,h[32::33])]:
   if other in seen:
    seams+=1;errors+=int(edges.pop((other,k))!=line)
   else:edges[k,other]=line
print('regions [tiles, polygons, no street or footprint]',dict(regions))
print('tiles',len(seen),'missing city',len(needed-seen),'buildings',len(houses),'roads',len(roads),'seams',seams,'mismatch',errors,'missing DEM',missing)
assert needed<=seen and errors==0
for name,ids in [('Street_Centerline',roads),('LI_BUILDING_FOOTPRINTS',houses)]:
 g,m=read(name)
 missing=[i for i,p in enumerate(m) if p[0] not in ids and boundary.intersects(g[i])]
 print(name,'missing within city',len(missing));assert not missing
