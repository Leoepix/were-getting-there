"""Estimate block density from enclosed surface-road centerlines.
Counts use pre-screen candidates and retain the old blocks as a comparison.
"""
from streets import g,base,lots,existing,area,zoneIndex,names,Path,json,rectangle
import csv
import math

data=json.loads(Path('../../js/district-data.js').read_text().split('DISTRICTS=')[1].strip(';\n'))
removed=set(data['remove'])
after=[p for p,row in zip(lots,base['lots']) if f'{round(row[0]*100)},{round(row[1]*100)}' not in removed]
for rows in data['tiles'].values():
    for r in rows:
        x,z,w,d,a=r[:5]
        shape=data['rear'].get(f'{round(x*100)},{round(z*100)}')
        if not shape:
            after.append(rectangle(r))
            continue
        s,c=math.sin(a),math.cos(a)
        depth=d*.33
        front=rectangle((x+s*depth/2,z+c*depth/2,w,d-depth,a))
        if shape!='yard':
            u=(-1 if shape=='left' else 1 if shape=='right' else 0)*w*.2
            v=-(d-depth)/2
            wing=rectangle((x+c*u+s*v,z-s*u+c*v,w*.6,depth-.025,a))
            front=front.union(wing)
        after.append(front)
before,new=g.STRtree(lots),g.STRtree(after)
streets=[l for l,row in zip(existing,base['roads']) if row[3] and area.intersects(l)]
streets.extend(g.LineString(p) for n,k,d,p,w in data['roads'] if k not in ('service','alley','walk'))
faces=g.get_parts(g.polygonize(g.get_parts(g.union_all(streets,grid_size=.1))))
rows=[]
shapes=[]
def stats(index,p):
    near=index.geometries[index.query(p,predicate='intersects')]
    # Centerlines sit several units back from the nearest facade. Measure
    # perimeter within 7 units of a building in this block, unioning overlaps.
    inside=near[g.contains(p,g.centroid(near))]
    if not len(inside):return 0,0,0
    footprint=g.area(g.intersection(inside,p)).sum()
    covered=g.intersection(p.exterior,g.union_all(g.buffer(inside,7,quad_segs=2))).length
    return len(inside),round(footprint/p.area*100,1),round(covered/p.exterior.length*100,1)
for p in faces:
    if p.area<80 or not area.contains(p): continue
    center=p.representative_point()
    district=names[int(zoneIndex.nearest(center))]
    rows.append([district,round(center.x,2),round(center.y,2),round(p.area,1),*stats(before,p),*stats(new,p)])
    shapes.append([rows[-1],p.__geo_interface__['coordinates']])
Path('evidence/blocks.json').write_text(json.dumps(shapes,separators=(',',':'))+'\n')
with Path('evidence/blocks.csv').open('w',newline='') as f:
    writer=csv.writer(f,lineterminator='\n')
    writer.writerow(['district','x','z','area','old_lots','old_coverage_pct','old_frontage_pct','candidate_lots','candidate_coverage_pct','candidate_frontage_pct'])
    writer.writerows(sorted(rows))
print(len(rows),'closed blocks')
for i in (4,7):
    print(sum(row[i] for row in rows),sum(row[i+2] for row in rows)/len(rows))
