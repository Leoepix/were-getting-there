"""wissahickon.py: the whole Wissahickon valley, from the Schuylkill to the city line, as map/parks/wissahickon.bin for js/parks.js and js/wild.js.

Run: python3 raw/parks/wissahickon.py <folder with fetch.py's parquet files> <folder with raw/trees/lidar.py's tops>   (pip install shapely pyarrow numpy scipy)
Trails, their widths, surfaces and bridges, the creek, dams and furniture are OpenStreetMap's, through Overture. Where trees stand and how tall they are comes from the 2022 laser survey, as one bit for each 4 m square and one height for each 8 m: the trees themselves are still grown by rule in wild.js. Streets and buildings of the map are kept clear. Ground heights are not stored."""
import sys, os, json, gzip, math, zlib, collections as C
import numpy as np, shapely as sh, shapely.ops, pyarrow.parquet as pq
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); MAP = os.path.join(HERE, '..', '..', 'map'); SRC, TOPS = sys.argv[1:3]
BOX = (-6656, -14848, -1792, -6784)   # tile edges
# outlines in the city's building file that are not buildings: the covered bridge, and two open walled places
# with a path through them (City air photos of 2025)
GONE = [11210, 121, 11206]
# footbridges the city map already builds (map/transit), by the middle of the deck
THEIRS = [(-3677.7, -6947.5), (-1878.4, -9009.6), (-2785, -12654.2)]
OURS = {'Wissahickon Valley Park', 'Andorra Natural Area', 'Wissahickon Environmental Center', 'Carpenters Woods', 'Dodge Tract', 'Wissahickon East', 'Historic Rittenhouse Town'}
KX = 111320 * math.cos(math.radians(39.9524)); B = sh.box(*BOX); r1 = lambda p: [[round(float(x), 1), round(float(z), 1)] for x, z in p]
def over(f, area, skip=()):
    T = pq.read_table(os.path.join(SRC, f'ov_{f}.parquet')); g = sh.transform(sh.from_wkb(T['geometry'].to_numpy(zero_copy_only=False)), lambda c: (c + [75.1636, -39.9524]) * [KX, -110990]); i = np.flatnonzero(sh.intersects(g, area)); return [(d, g[k]) for d, k in zip(T.take(i).to_pylist(), i)]
page = lambda n: json.loads(zlib.decompress(open(os.path.join(MAP, n + '.bin'), 'rb').read(), -15))
P = [p for p in json.load(gzip.open(os.path.join(HERE, 'parks.json.gz'))) if p['name'] in OURS]
park = sh.union_all([sh.make_valid(sh.Polygon(r)) for p in P for r in p['outline']]).intersection(B); near = park.buffer(12); sh.prepare(near)
name = lambda d: (d.get('names') or {}).get('primary') or ''
water = over('water', near)
river = sh.union_all([g for d, g in water if name(d) == 'Schuylkill River' and 'Polygon' in g.geom_type])
# The tiles this park draws. Where the river is, the map's own water stays.
mine = []
for i in range(BOX[0] // 128, BOX[2] // 128):
    for j in range(BOX[1] // 128, BOX[3] // 128):
        b = sh.box(i * 128, j * 128, i * 128 + 128, j * 128 + 128)
        if park.intersection(b).area > 60 and not river.intersects(b.buffer(2)): mine.append((i, j))
have = {}
for u in range(BOX[0] // 1024, -(-BOX[2] // 1024)):
    for v in range(BOX[1] // 1024, -(-BOX[3] // 1024)):
        if os.path.exists(os.path.join(MAP, f'{u}_{v}.bin')):
            for k, t in page(f'{u}_{v}').items(): k = int(k); j = (k + 2048) % 4096 - 2048; have[(k - j) // 4096, j] = t
mine = [q for q in mine if q in have]; land = sh.union_all([sh.box(i * 128, j * 128, i * 128 + 128, j * 128 + 128) for i, j in mine]); sh.prepare(land)
creek = sh.union_all([sh.make_valid(g) for d, g in water if 'Polygon' in g.geom_type and d['subtype'] not in ('human_made',) and name(d) not in ("Devil's Pool", 'Schuylkill River') and g.intersects(land)])
pool = next(g for d, g in water if name(d) == "Devil's Pool"); creek = creek.difference(pool)
streams = [sh.intersection(g, near) for d, g in water if 'Line' in g.geom_type and d['subtype'] == 'stream' and not g.within(creek) and dict(d['source_tags'] or []).get('tunnel', 'no') == 'no']   # not those in a pipe
keep = []; roads = []; mid = []; lane = []   # lane: park drives the city lists as streets and OpenStreetMap as paths
for q in {(i + a, j + b) for i, j in mine for a in (-1, 0, 1) for b in (-1, 0, 1)} & set(have):
    t = have[q]; keep += [sh.Polygon(r[0]).buffer(3.5) for _, r, *_ in t.get('b', [])]
    for s in t.get('s', []):
        if s[3] == 'TRL' or len(s[1]) < 2: continue
        g = sh.LineString(s[1]); (lane if s[0] == 12 else mid).append(g); roads.append(g.buffer(4 if s[0] == 12 else 6.5))
lane = sh.union_all(lane).buffer(6); mid = sh.union_all(mid); mid7 = mid.buffer(7); sh.prepare(mid); sh.prepare(mid7)
# trails, with the pieces that are bridges taken out of them
def spans(rules, key, L):
    return [((r.get('between') or [0, 1]), r[key]) for r in rules or []]
trails = []; bridges = []; dry = creek.buffer(-1)
for d, g in over('segment', near):
    sub, cls = d.get('subclass'), d['class']; n = name(d); drive = n == 'Forbidden Drive'
    if cls not in ('path', 'footway', 'track', 'cycleway', 'steps', 'bridleway', 'pedestrian') or sub in ('sidewalk', 'crosswalk', 'cycle_crossing') or g.geom_type != 'LineString': continue
    flags = [(r['between'] or [0, 1]) for r in d['road_flags'] or [] if 'is_bridge' in r['values']]
    if any('is_tunnel' in r['values'] or 'is_indoor' in r['values'] for r in d['road_flags'] or []): continue
    surf = [v for _, v in spans(d['road_surface'], 'value', g)]; paved = bool(surf) and all(v in ('paved', 'asphalt', 'concrete', 'paving_stones') for v in surf); wide = [v for _, v in spans(d['width_rules'], 'value', g)]
    kind = 0 if drive else 3 if cls == 'steps' else 4 if paved else 2 if cls in ('track', 'cycleway', 'bridleway') else 1
    w = 5 if drive else min(4.5, max(.9, wide[0])) if wide else {1: 1.3, 2: 2.6, 3: 1.5, 4: 2.2}[kind]; cut = sorted(flags); at = 0; L = g.length
    for a, b in cut + [[1, 1]]:
        for q in sh.get_parts(sh.intersection(sh.ops.substring(g, at * L, a * L), near)) if a - at > 1e-6 else ():
            if q.geom_type == 'LineString' and q.length > 1.5 and q.intersects(park.buffer(6)): trails.append([w, kind, q, n])
        if b > a and (b - a) * L > 1.5:
            q = sh.ops.substring(g, a * L, b * L)
            long = q.length > 60 and not n   # the walks of the great road bridges
            if any(q.distance(sh.Point(p)) < 2 for p in THEIRS): roads.append(q.buffer(w / 2 + 2.5))
            elif q.within(land) and not long and q.distance(park) < 6 and not (mid.distance(q.interpolate(.5, normalized=True)) < 7 and mid7.intersection(q).length > q.length * .6): bridges.append([max(w, 1.4), kind, q, n])
            elif kind == 0: trails.append([w, 0, q, n])
        at = b
# a pavement beside a street is the street's own
trails = [t for t in trails if t[1] != 4 or mid7.intersection(t[2]).length < t[2].length * .7]
drive = sh.union_all([g for w, k, g, n in trails if k == 0])
soft = [g for g in sh.get_parts(sh.line_merge(sh.union_all([sh.intersection(g, lane) for w, k, g, n in trails if k] + [g for w, k, g, n in bridges]))) if g.geom_type == 'LineString' and g.length > 4]
path = sh.union_all([g.buffer(w / 2 + (1.6 if k == 0 else .75), quad_segs=2) for w, k, g, n in trails] + [g.buffer(w / 2 + 2.5) for w, k, g, n in bridges])
# the landmarks of js/wild-landmarks.js keep their own ground free
f = os.path.join(HERE, 'landmarks.json'); marked = [sh.Polygon(d['ring']) for d in json.load(open(f))] if os.path.exists(f) else []
clear = sh.union_all([path, *marked, creek.buffer(1.5), pool.buffer(4), *[s.buffer(1.4) for s in streams], *keep, *roads]); inn = sh.box(-4690, -11400, -4600, -11265)
own = park.buffer(8); grow = own.difference(sh.union_all([clear, inn])); shut = sh.union_all([creek.buffer(-3), *keep]); sh.prepare(grow); sh.prepare(shut); sh.prepare(own)
tops = []
for u in range(BOX[0] // 1024 - 1, -(-BOX[2] // 1024)):
    for v in range(BOX[1] // 1024 - 1, -(-BOX[3] // 1024)):
        f = os.path.join(TOPS, f'{u}_{v}.npy')
        if os.path.exists(f): a = np.load(f); tops.append(a + [u * 1024, v * 1024, 0, 0, 0])
        elif (u * 8, v * 8) in have: print('no survey for', u, v)
tops = np.concatenate(tops); tree = cKDTree(tops[:, :2])
def leafy(x, z, r):
    d, q = tree.query(np.column_stack([x.ravel(), z.ravel()]), k=4); return (d < tops[:, 3][q] + r).any(1).reshape(x.shape), tops[:, 2][q].max(1).reshape(x.shape), d[:, 0].reshape(x.shape)
bits = lambda m, n: [int(sum(1 << b for b in range(n) if row[b])) for row in m]; digit = '0123456789abcdefghijklmnopqrstuvwxyz'
# one bit for each 4 m square where a tree may stand; the canopy and its height each 8 m
tiles = {}
for i, j in mine:
    x, z = np.meshgrid(i * 128 + np.arange(32) * 4 + 2., j * 128 + np.arange(32) * 4 + 2.); m = leafy(x, z, 1.5)[0] & sh.contains_xy(grow, x, z)
    x, z = np.meshgrid(i * 128 + np.arange(17) * 8., j * 128 + np.arange(17) * 8.); a, h, d = leafy(x, z, 2.5); roof = a & sh.contains_xy(own, x, z) & ~sh.contains_xy(shut, x, z)
    if not m.any() and not roof.any(): continue
    wet = sh.distance(creek, sh.points(x[:16:4, :16:4] + 14, z[:16:4, :16:4] + 14))
    tiles[f'{i}_{j}'] = [bits(m, 32), bits(roof, 17), [int(min(250, v)) for v in wet.ravel()], ''.join(digit[int(np.clip(v / 1.5, 1, 30))] for v in h.ravel())]
points = []; got = set()
for p in P:
    for d in p['points']:
        q = tuple(d['p'])
        if d['k'] in ('bench', 'street_lamp', 'information', 'gate', 'swing_gate', 'waste_basket', 'bicycle_parking', 'drinking_water', 'picnic_table') and land.contains(sh.Point(q)) and q not in got: got.add(q); points.append([d['k'], *map(float, np.round(q, 2))])
rails = [[d['k'], r1(sh.get_coordinates(g))] for p in P for d in p['lines'] if d['k'] in ('fence', 'guard_rail', 'wall', 'retaining_wall') for g in sh.get_parts(sh.intersection(sh.LineString(d['p']), land)) if g.geom_type == 'LineString' and g.length > 1]
extra = {d.get('name') or d['k']: r1(d['p']) for p in P for d in p['lines'] if d['k'] in ('artwork',)}
dams = [[d.get('name') or '', r1(d['p'])] for p in P for d in p['lines'] if d['k'] in ('weir', 'dam') and sh.LineString(d['p']).intersects(land)]
marks = [[d.get('name') or d['k'], *r1([d['p']])[0]] for p in P for d in p['points'] if d.get('name') or d['k'] in ('spring', 'fountain', 'viewpoint', 'waterfall', 'cave_entrance')]
ring = lambda g: [[r1(sh.get_coordinates(r)) for r in (q.exterior, *q.interiors)] for q in sh.get_parts(g) if q.geom_type == 'Polygon' and q.area > 4]
line = lambda g: r1(sh.get_coordinates(sh.simplify(g, .15)))
D = {'name': 'Wissahickon', 'at': [(BOX[0] + BOX[2]) / 2, (BOX[1] + BOX[3]) / 2], 'wild': 1, 'box': BOX, 'tiles': tiles, 'trails': [[round(w, 1), k, line(g), n] for w, k, g, n in trails], 'bridges': [[round(w, 1), k, line(g), n] for w, k, g, n in bridges],
     'creek': ring(sh.simplify(creek, .2)), 'pool': ring(pool), 'streams': [r1(sh.get_coordinates(sh.simplify(q, .2))) for g in streams for q in sh.get_parts(g) if q.geom_type == 'LineString' and q.length > 2], 'points': points, 'rails': rails, 'extra': extra, 'dams': dams, 'marks': marks, 'clear': [r1(sh.get_coordinates(q.exterior)) for q in marked]}
z = zlib.compressobj(9, zlib.DEFLATED, -15); b = z.compress(json.dumps(D, separators=(',', ':')).encode()) + z.flush(); open(os.path.join(MAP, 'parks', 'wissahickon.bin'), 'wb').write(b)
f = os.path.join(MAP, 'parks', 'index.json'); rows = {}
for i, j in mine: rows.setdefault(str(j), []).append(i)
L = [p for p in json.load(open(f)) if p['file'] != 'wissahickon'] + [{'file': 'wissahickon', 'box': BOX, 'at': D['at'], 'r': 1200, 'wild': 1, 'own': rows, 'gone': GONE, 'drive': [r1(sh.get_coordinates(sh.simplify(g, .5))) for g in [*sh.get_parts(sh.line_merge(drive)), *soft]]}]; json.dump(L, open(f, 'w'), separators=(',', ':'))
json.dump([r1(sh.get_coordinates(sh.simplify(q.exterior, 1))) for q in sh.get_parts(own.intersection(land)) if q.geom_type == 'Polygon'], open(os.path.join(TOPS, 'wild.json'), 'w'))   # raw/trees/lidar.py leaves these trees to the park
print(len(b) // 1024, 'KB', len(mine), 'tiles', len(tiles), 'with trees', len(trails), 'trails', round(sum(g.length for w, k, g, n in trails)), 'm', 'drive', round(drive.length), 'm;', len(bridges), 'bridges', [(n, round(g.length, 1), r1([g.coords[0]])[0]) for w, k, g, n in bridges], C.Counter(p[0] for p in points), 'dams', [(n, p[0]) for n, p in dams], 'marks', marks, 'extra', extra)
