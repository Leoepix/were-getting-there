"""wissahickon.py: the trial stretch of the Wissahickon, Valley Green to Devil's Pool, as map/parks/wissahickon.bin for js/parks.js and js/wild.js.

Run: python3 raw/parks/wissahickon.py <folder with fetch.py's parquet files>   (pip install shapely pyarrow numpy)
Reads parks.json.gz, the Overture extracts and the map pages (for buildings and streets that must stay clear). Heights are not stored."""
import sys, os, json, gzip, math, zlib, re, collections as C
import numpy as np, shapely as sh, pyarrow.parquet as pq
HERE = os.path.dirname(os.path.abspath(__file__)); MAP = os.path.join(HERE, '..', '..', 'map'); SRC = sys.argv[1]
BOX = (-5376, -12032, -3712, -10240)   # tile edges: 13 by 14 tiles of 128 m
KX = 111320 * math.cos(math.radians(39.9524)); B = sh.box(*BOX); r1 = lambda p: [[round(float(x), 1), round(float(z), 1)] for x, z in p]
def over(f):
    T = pq.read_table(os.path.join(SRC, f'ov_{f}.parquet')); g = sh.transform(sh.from_wkb(T['geometry'].to_numpy(zero_copy_only=False)), lambda c: (c + [75.1636, -39.9524]) * [KX, -110990]); i = np.flatnonzero(sh.intersects(g, B)); return [(d, g[k]) for d, k in zip(T.take(i).to_pylist(), i)]
page = lambda n: json.loads(zlib.decompress(open(os.path.join(MAP, n + '.bin'), 'rb').read(), -15))
P = [p for p in json.load(gzip.open(os.path.join(HERE, 'parks.json.gz'))) if any(sh.make_valid(sh.Polygon(r)).intersects(B) for r in p['outline'])]
park = sh.union_all([sh.make_valid(sh.Polygon(r)) for p in P for r in p['outline'] if 'issahickon' in p['name'] or True]).intersection(B)
water = over('water'); land = over('land'); name = lambda d: (d.get('names') or {}).get('primary')
creek = sh.union_all([sh.make_valid(g) for d, g in water if 'Polygon' in g.geom_type and d['subtype'] in ('river', 'water', 'pond') and name(d) != "Devil's Pool"]).intersection(B)
pool = next(g for d, g in water if name(d) == "Devil's Pool"); creek = creek.difference(pool)
streams = [g for d, g in water if 'Line' in g.geom_type and d['subtype'] == 'stream']
wood = sh.union_all([sh.make_valid(sh.Polygon(d['p'][0], d['p'][1:])) for p in P for d in p['areas'] if d['k'] in ('wood', 'forest')]).union(sh.union_all([sh.make_valid(g) for d, g in land if d.get('class') in ('wood', 'forest') and 'Polygon' in g.geom_type])).intersection(B)
# trails, once each, although a property line can cut them
KIND = {'path': 1, 'footway': 1, 'track': 2, 'cycleway': 2, 'steps': 3}; trails = []; seen = set()
for p in P:
    for d in p['lines']:
        if d['k'] not in KIND: continue
        key = json.dumps(d['p'])
        if key in seen: continue
        seen.add(key); drive = d.get('name') == 'Forbidden Drive'; paved = d.get('surface') in ('paved', 'asphalt', 'concrete', 'paving_stones')
        w = 5 if drive else {1: 2.2 if paved else 1.3, 2: 2.6, 3: 1.5}[KIND[d['k']]]
        for g in sh.get_parts(sh.intersection(sh.LineString(d['p']), B)):
            if g.geom_type == 'LineString' and g.length > 1.5: trails.append([w, 0 if drive else 4 if paved else KIND[d['k']], g, d.get('name') or ''])
drive = sh.union_all([g for w, k, g, n in trails if k == 0])
# the stretch round Valley Green where the drive is a shared street has no name in the data: close the gap
ends = [sh.Point(c) for g in sh.get_parts(sh.line_merge(drive)) for c in (g.coords[0], g.coords[-1])]
# streets and buildings of the 1:1 map stay clear
keep = []; roads = []
for u in range(BOX[0] // 1024, -(-BOX[2] // 1024)):
    for v in range(BOX[1] // 1024, -(-BOX[3] // 1024)):
        for k, t in page(f'{u}_{v}').items():
            for h, rings, *_ in t.get('b', []): keep.append(sh.Polygon(rings[0]).buffer(3.5))
            for s in t.get('s', []):
                if s[3] != 'TRL' and len(s[1]) > 1: roads.append(sh.LineString(s[1]).buffer(6.5))
path = sh.union_all([g.buffer(w / 2 + (1.6 if k == 0 else .75), quad_segs=2) for w, k, g, n in trails])
clear = sh.union_all([path, creek.buffer(1.5), pool.buffer(4), *[s.buffer(1.4) for s in streams], *keep, *roads]); inn = sh.box(-4690, -11400, -4600, -11265)
grow = wood.intersection(park.buffer(25)).difference(sh.union_all([clear, inn]))
# a tree may stand in a 4 m square whose middle is free: one bit a square, 32 rows of 32 for each tile; and the same for the canopy at 8 m
tiles = {}
for i in range(BOX[0] // 128, BOX[2] // 128):
    for j in range(BOX[1] // 128, BOX[3] // 128):
        x, z = np.meshgrid(i * 128 + np.arange(32) * 4 + 2., j * 128 + np.arange(32) * 4 + 2.); m = sh.contains_xy(grow, x, z)
        if not m.any(): continue
        x8, z8 = np.meshgrid(i * 128 + np.arange(17) * 8., j * 128 + np.arange(17) * 8.); roof = sh.contains_xy(wood.buffer(2).difference(sh.union_all([creek.buffer(-3), *keep])), x8, z8)
        wetd = sh.distance(creek, sh.points(x[::8, ::8] + 14, z[::8, ::8] + 14))
        tiles[f'{i}_{j}'] = [[int(sum(1 << b for b in range(32) if row[b])) for row in m], [int(sum(1 << b for b in range(17) if row[b])) for row in roof], [int(min(250, v)) for v in wetd.ravel()]]
points = []; got = set()
for p in P:
    for d in p['points']:
        if d['k'] in ('bench', 'street_lamp', 'information', 'gate', 'swing_gate', 'waste_basket', 'bicycle_parking', 'drinking_water', 'picnic_table') and B.contains(sh.Point(d['p'])) and tuple(d['p']) not in got: got.add(tuple(d['p'])); points.append([d['k'], *map(float, np.round(d['p'], 2))])
rails = [[d['k'], r1(sh.get_coordinates(g))] for p in P for d in p['lines'] if d['k'] in ('fence', 'guard_rail', 'wall', 'retaining_wall') for g in sh.get_parts(sh.intersection(sh.LineString(d['p']), B)) if g.geom_type == 'LineString' and g.length > 1]
extra = {d.get('name') or d['k']: r1(d['p']) for p in P for d in p['lines'] if d['k'] in ('weir', 'dam', 'artwork') and sh.LineString(d['p']).intersects(B)}
ring = lambda g: [[r1(sh.get_coordinates(r)) for r in (q.exterior, *q.interiors)] for q in sh.get_parts(g) if q.geom_type == 'Polygon' and q.area > 4]
D = {'name': 'Wissahickon', 'at': [(BOX[0] + BOX[2]) / 2, (BOX[1] + BOX[3]) / 2], 'wild': 1, 'box': BOX, 'tiles': tiles, 'trails': [[w, k, r1(sh.get_coordinates(sh.simplify(g, .15))), n] for w, k, g, n in trails],
     'creek': ring(sh.simplify(creek, .2)), 'pool': ring(pool), 'streams': [r1(sh.get_coordinates(sh.simplify(q, .2))) for g in streams for q in sh.get_parts(sh.intersection(g, B)) if q.length > 2], 'points': points, 'rails': rails, 'extra': extra}
z = zlib.compressobj(9, zlib.DEFLATED, -15); b = z.compress(json.dumps(D, separators=(',', ':')).encode()) + z.flush(); open(os.path.join(MAP, 'parks', 'wissahickon.bin'), 'wb').write(b)
f = os.path.join(MAP, 'parks', 'index.json'); L = [p for p in json.load(open(f)) if p['file'] != 'wissahickon'] + [{'file': 'wissahickon', 'box': BOX, 'at': D['at'], 'r': 1200, 'wild': 1, 'drive': [r1(sh.get_coordinates(sh.simplify(g, .5))) for g in sh.get_parts(sh.line_merge(drive))]}]; json.dump(L, open(f, 'w'))
print(len(b) // 1024, 'KB', len(tiles), 'tiles', len(trails), 'trails', round(sum(g.length for w, k, g, n in trails)), 'm', C.Counter(p[0] for p in points), 'woods ha', round(grow.area / 1e4, 1), 'extra', extra, 'drive ends', [(round(p.x), round(p.y)) for p in ends])
