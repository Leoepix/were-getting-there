"""Screen parcels and front doors for review. Flag candidates, never infer ownership."""
from streets import Path,json,cache,lots,base,fixed,g,rectangle,area,existing,names,zoneIndex,np,math
from collections import defaultdict,Counter
data=json.loads(Path('../../js/district-data.js').read_text().split('DISTRICTS=')[1].strip(';\n'))
removed=set(data['remove'])
sites=[r for rows in data['tiles'].values() for r in rows]
keep=[p for r,p in zip(base['lots'],lots) if f'{round(r[0]*100)},{round(r[1]*100)}' not in removed]
solids=g.STRtree(keep+fixed+[rectangle(r) for r in sites])
streets=[g.LineString(r[3]) for r in data['roads']]+[p for p,r in zip(existing,base['roads']) if r[3]]
widths=[r[4] for r in data['roads']]+[r[1] for r in base['roads'] if r[3]]
roads=g.STRtree(streets)
out=[]
seen=set()
def flag(kind,p):
    key=(kind,round(p.x,2),round(p.y,2))
    if key in seen:return
    seen.add(key)
    out.append([*key,names[int(zoneIndex.nearest(p))]])
# Measure the direction of the street-facing wall, and check a player-width
# passage from the offset front door to the first road it faces.
edges=defaultdict(list)
for x,z,w,d,a,*rest in sites:
    c,s=math.cos(a),math.sin(a)
    start=g.Point(x+s*(d/2+.36)-c*w*.25,z+c*(d/2+.36)+s*w*.25)
    ray=g.LineString([start,(start.x+s*13,start.y+c*13)])
    found=[]
    for i in roads.query(ray,predicate='intersects'):
        pos=ray.intersection(streets[i])
        found.append((pos.distance(start),int(i)))
    if not found:
        flag('orientation',start)
        continue
    dist,i=min(found)
    if dist>widths[i]+3:flag('orientation',start)
    reach=dist-widths[i]
    if reach>.05 and solids.query(g.LineString([start,ray.interpolate(reach)]),predicate='dwithin',distance=.27).size:
        flag('entrance',start)
    street=streets[i]
    u=street.project(start)
    p=street.interpolate(max(0,u-.5));q=street.interpolate(u+.5)
    if abs((q.x-p.x)*s+(q.y-p.y)*c)>.48:continue
    side=1 if (q.x-p.x)*c-(q.y-p.y)*s>0 else -1
    edges[i,side].append((u,w))
for (i,side),points in edges.items():
    points.sort()
    for (a,w),(b,v) in zip(points,points[1:]):
        if b-a-(w+v)/2<7:continue
        p=streets[i].interpolate((a+b)/2)
        q=streets[i].interpolate((a+b)/2+.5)
        t=side*(widths[i]+2.5)/max(.01,p.distance(q))
        mid=g.Point(p.x+t*(q.y-p.y),p.y-t*(q.x-p.x))
        if area.contains(mid) and not solids.query(mid,predicate='dwithin',distance=1.1).size:flag('gap',mid)
# A parcel needs a mapped building, no retained/generated mass, and surface
# frontage to be a candidate. Zoning and ownership still require review.
for file in sorted((cache/'overlay').glob('*,*.json')):
    tile=json.loads(file.read_bytes())
    polygons=[g.Polygon(p) for p in tile.get('footprints',[])]
    if not polygons:continue
    mapped=g.STRtree(polygons)
    for ring in tile.get('parcels',[]):
        p=g.Polygon(ring)
        if p.area<12 or not p.is_valid or not area.contains(p):continue
        m=p.representative_point()
        if not mapped.query(m,predicate='intersects').size:continue
        if solids.query(m,predicate='dwithin',distance=1.4).size:continue
        i=roads.nearest(m)
        if 1.8<streets[i].distance(m)-widths[i]<9:flag('parcel',m)
Path('evidence/frontage.json').write_text(json.dumps(sorted(out),separators=(',',':'))+'\n')
print(Counter(row[0] for row in out))
