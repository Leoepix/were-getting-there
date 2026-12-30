"""Run in the snapshot directory with uses.csv from Philadelphia OPA."""
from prepare import *
import csv,zlib,re
from collections import Counter,defaultdict
from PIL import Image,ImageDraw
dest=Path(__file__).resolve().parents[2]/'map'
rows=list(csv.DictReader(open(sys.argv[1])))
def usage(r):
 c,b=r['c'],r['b']
 if c.startswith(('VACANT','GARAGE')) or b.startswith(('VACANT','PKG LOT','CONDO PARK')):return 'unknown'
 if re.search('WORSHIP|SCHOOL|HOSPITAL|LIBRARY|MUSEUM|UNIVERSITY',b):return 'civic'
 if c=='OFFICES' or b.startswith('OFF BLD'):return 'office'
 if c=='MIXED USE':return 'mixed'
 if c=='INDUSTRIAL':return 'industrial'
 if c=='RETAIL' or b.startswith(('STORE','RESTAUR','SHOPPING','RETAIL','SUPERMARKET','BANK ')):return 'shop'
 if c=='SINGLE FAMILY' and 'CONDO' not in b:return 'house'
 if c=='MULTI FAMILY' or c.startswith('APARTMENTS') or b.startswith(('APT','RES CONDO')):return 'apartment'
 return 'unknown'
with open('LI_BUILDING_FOOTPRINTS.pkl','rb') as f:G,M=pickle.load(f)
P=sh.points(project(np.array([[float(r['x']),float(r['y'])] for r in rows])))
tree=sh.STRtree(G)
matches,dist=tree.query_nearest(P,max_distance=1.5,return_distance=True)
by=defaultdict(list)
for (i,j),d in zip(matches.T,dist):
 if sh.area(G[j])>16:by[j].append((d,i))
colors=dict(house='#73d993',apartment='#4aa6f8',mixed='#ed91f7',shop='#ffc353',office='#4de5ed',industrial='#fa8064',civic='#fff4d6')
zones=dict(R='#73d993',C='#ffc353',I='#fa8064',S='#ed91f7')
out={};counts=Counter()
images=[Image.new('RGBA',(3584,3920)) for _ in range(2)]
draw=[ImageDraw.Draw(i) for i in images]
for j,items in by.items():
 d=min(items)[0]
 rr=[rows[i] for delta,i in items if delta==d]
 uses=set(usage(r) for r in rr)-{'unknown'}
 u=next(iter(uses)) if len(uses)==1 else 'mixed' if 'mixed' in uses or ('shop' in uses and 'apartment' in uses) else 'unknown'
 z=Counter(r['z'] for r in rr).most_common(1)[0][0]
 out[M[j][0]]=[u,z];counts[u]+=1
 for p in sh.get_parts(G[j]):
  if p.geom_type!='Polygon':continue
  pts=[((x+10752)/8,(y+21120)/8) for x,y in p.exterior.coords]
  for g,color in zip(draw,[colors.get(u),zones.get(z[:1])]):
   if color:g.polygon(pts,fill=color)
for img,name in zip(images,['uses','zones']):img.save(dest/(name+'.png'))
(dest/'uses.bin').write_bytes(zlib.compress(json.dumps(out,separators=(',',':')).encode(),7)[2:-4])
print(len(rows),len(out),counts)
