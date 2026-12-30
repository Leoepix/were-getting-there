"""Optional private geometry overlays. Never include source IDs or attributes."""
from streets import g, area, np, project, cache, base, lots, fixed, Path, json
from collections import defaultdict
from math import floor

removed=set(json.loads(Path('../../js/district-data.js').read_text().split('DISTRICTS=')[1].strip(';\n'))['remove'])
tiles=defaultdict(lambda:defaultdict(list))
def add(layer,p):
    if p.geom_type!='Polygon' or p.is_empty: return
    x,z,X,Z=p.bounds
    coords=np.round(p.exterior.coords,2).tolist()
    for i in range(floor(x/128),floor(X/128)+1):
        for j in range(floor(z/128),floor(Z/128)+1):
            tiles[f'{i},{j}'][layer].append(coords)

for r,p in zip(base['lots'],lots):
    if area.intersects(p):
        add('removed' if f'{round(r[0]*100)},{round(r[1]*100)}' in removed else 'retained',p)
for p in fixed:
    if area.intersects(p): add('protected',p)
for layer,prefix in [('footprints','LI_BUILDING_FOOTPRINTS'),('parcels','PWD_PARCELS')]:
    for page in sorted(cache.glob(prefix+'-*.json')):
        geoms=g.transform(g.get_parts(g.from_geojson(page.read_text(encoding='utf8'))),project)
        for poly in geoms[g.is_valid(geoms)&g.intersects(area,geoms)]:
            for part in g.get_parts(poly): add(layer,part)
out=cache/'overlay'
out.mkdir(exist_ok=True)
for name,data in tiles.items():
    (out/(name+'.json')).write_text(json.dumps(data,separators=(',',':')))
(out/'index.json').write_text(json.dumps(sorted(tiles)))
print(len(tiles),'overlay tiles')
