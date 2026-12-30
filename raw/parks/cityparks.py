"""cityparks.py: trees, paths, fountains and furniture of every city park but the Wissahickon and Rittenhouse Square.

Run: python3 raw/parks/cityparks.py SURVEY OVERTURE GRIDS RAILS.json [U_V ...]
 SURVEY    folder with tops/U_V.npy and wild.json from raw/trees/lidar.py
 OVERTURE  folder with ov_segment.parquet and ov_water.parquet from raw/parks/fetch.py
 GRIDS     folder with map/ground pages unpacked by raw/parks/grounds.cjs
 RAILS     open-air track pieces [[ax,az,bx,bz], ...] in map metres (Rails.open in the running game)
PAGES limit the run to those map pages; NOTREES=1 in the environment packs everything but the trees.
Writes map/trees/park/U_V.bin (format in docs/parks.md) and map/parks/city/U_V.bin for js/city-parks.js.
Heights are never stored: the game reads its own ground. Needs numpy, scipy, shapely 2, pyarrow."""
import sys, os, json, gzip, math, zlib, collections as C
import numpy as np, shapely as sh, shapely.ops, pyarrow.parquet as pq
from scipy import ndimage as nd
HERE = os.path.dirname(os.path.abspath(__file__)); MAP = os.path.join(HERE, '..', '..', 'map')
SURVEY, OV, GRIDS, RAILS = sys.argv[1:5]; ONLY = set(sys.argv[5:])
KX = 111320 * math.cos(math.radians(39.9524)); proj = lambda c: (c + [75.1636, -39.9524]) * [KX, -110990]
KINDS = 'cherry honeylocust linden zelkova ginkgo pear plane maple oak spruce tulip hemlock'.split()   # trees.bin without the bush
ROAD, WALK, LOT, DRIVE, ALLEY, PATIO, PLAZA, YARD, EARTH, WOOD, WATER, LAWN = 1, 2, 3, 4, 5, 6, 7, 8, 10, 14, 16, 17
HARD = np.zeros(64, bool); HARD[[1, 2, 3, 4, 5, 6, 7, 8, 11, 21, 22, 23, 26, 28, 30]] = True                 # already paved
NOTREE = np.zeros(64, bool); NOTREE[[1, 3, 4, 5, 9, 11, 12, 16, 21, 22, 23, 24, 25, 26, 27, 28, 30]] = True  # nothing grows here
SPORT = np.zeros(64, bool); SPORT[[9, 11, 16, 20, 21, 22, 23, 24, 25, 26, 27, 12, 28]] = True
CARS = [14, 14, 12, 9, 6.8, 4.5]
def rnd(a, b, c=0):
    h = np.sin(np.asarray(a) * 12.9898 + np.asarray(b) * 78.233 + c * 37.719) * 43758.5453; return h - np.floor(h)
poly = lambda r: sh.make_valid(sh.Polygon(r))
r1 = lambda p: [[round(float(x), 1), round(float(z), 1)] for x, z in p]

# ---------- which land ----------
P = json.load(gzip.open(os.path.join(HERE, 'parks.json.gz')))
wild = sh.union_all([poly(r) for r in (lambda w: w if isinstance(w[0][0][0], (int, float)) else [q for a in w for q in a])(json.load(open(os.path.join(SURVEY, 'wild.json'))))])
NOT = {'Wissahickon Valley Park', 'Andorra Natural Area', 'Wissahickon Environmental Center', 'Carpenters Woods', 'Dodge Tract', 'Wissahickon East', 'Historic Rittenhouse Town', 'Rittenhouse Square'}
parks = []
for p in P:
    g = sh.union_all([poly(r) for r in p['outline']])
    if p['name'] in NOT or g.is_empty: continue
    g = g.difference(wild)
    if g.area > 60: parks.append({**p, 'g': g})
ritt = sh.union_all([poly(r) for p in P if p['name'] == 'Rittenhouse Square' for r in p['outline']]).buffer(3)
land = sh.union_all([p['g'] for p in parks]).difference(ritt); sh.prepare(land)
pages = sorted({(u, v) for p in parks for g in sh.get_parts(p['g']) for u in range(int(g.bounds[0] // 1024), int(g.bounds[2] // 1024) + 1) for v in range(int(g.bounds[1] // 1024), int(g.bounds[3] // 1024) + 1) if g.intersects(sh.box(u * 1024, v * 1024, u * 1024 + 1024, v * 1024 + 1024))})
pages = [q for q in pages if os.path.exists(f'{GRIDS}/{q[0]}_{q[1]}.u8')]

# ---------- the map as it stands ----------
class Ground(dict):
    def __missing__(s, k):
        f = f'{GRIDS}/{k[0]}_{k[1]}.u8'; s[k] = np.fromfile(f, 'u1').reshape(2048, 2048) if os.path.exists(f) else None
        if len(s) > 60: s.pop(next(iter(s)))
        return s[k]
grids = Ground()
def cls(x, z):
    x = np.atleast_1d(np.asarray(x, float)); z = np.atleast_1d(np.asarray(z, float)); u = np.floor(x / 1024).astype(int); v = np.floor(z / 1024).astype(int); out = np.zeros(len(x), 'u1')
    for a, b in set(zip(u.tolist(), v.tolist())):
        m = (u == a) & (v == b); g = grids[a, b]
        if g is not None: out[m] = g[((z[m] - b * 1024) * 2).astype(int).clip(0, 2047), ((x[m] - a * 1024) * 2).astype(int).clip(0, 2047)]
    return out
tiles = {}
def page(u, v):
    if (u, v) not in tiles:
        f = os.path.join(MAP, f'{u}_{v}.bin'); t = json.loads(zlib.decompress(open(f, 'rb').read(), -15)) if os.path.exists(f) else {}
        w = {}
        for k, q in t.items(): k = int(k); j = (k + 2048) % 4096 - 2048; w[(k - j) // 4096, j] = q
        tiles[u, v] = w
        if len(tiles) > 30: tiles.pop(next(iter(tiles)))
    return tiles[u, v]
def height(x, z):
    i, j = math.floor(x / 128), math.floor(z / 128); t = page(i >> 3, j >> 3).get((i, j))
    if not t or len(t['h']) != 1089: return None
    a, b = (x - i * 128) / 4, (z - j * 128) / 4; c, d = min(31, int(a)), min(31, int(b)); f, g = a - c, b - d; h = t['h']; q = lambda m, n: h[n * 33 + m] / 100
    return (q(c, d) * (1 - f) + q(c + 1, d) * f) * (1 - g) + (q(c, d + 1) * (1 - f) + q(c + 1, d + 1) * f) * g
rails = [sh.LineString([q[:2], q[2:]]) for q in json.load(open(RAILS)) if q[:2] != q[2:]]; railtree = sh.STRtree(rails)
ways = []   # street bridges and ramps as the map draws them, with half their width
for f in os.listdir(os.path.join(MAP, 'transit')):
    if f.endswith('.bin'):
        for t in json.loads(zlib.decompress(open(os.path.join(MAP, 'transit', f), 'rb').read(), -15)).values():
            for k in ('way', 'main'): ways += [(sh.LineString([(q[0][0], q[0][2]), (q[1][0], q[1][2])]), q[2] / 2) for q in t.get(k) or []]
waytree = sh.STRtree([q for q, _ in ways]); wayw = np.array([w for _, w in ways])
wet = sh.STRtree([sh.make_valid(sh.Polygon(q[0], [r for r in q[1:] if len(r) > 3])) for l in json.loads(zlib.decompress(open(os.path.join(MAP, 'water.bin'), 'rb').read(), -15)).values() for q in l if len(q[0]) > 3])
class Around:
    """streets and buildings near a box"""
    def __init__(s, box):
        st, bl = [], []; x0, z0, x1, z1 = box
        for u in range(int((x0 - 20) // 1024), int((x1 + 20) // 1024) + 1):
            for v in range(int((z0 - 20) // 1024), int((z1 + 20) // 1024) + 1):
                for (i, j), t in page(u, v).items():
                    if i * 128 > x1 + 30 or i * 128 + 128 < x0 - 30 or j * 128 > z1 + 30 or j * 128 + 128 < z0 - 30: continue
                    st += [(sh.LineString(q[1]), CARS[min(q[0], 5)] / 2 if q[3] != 'TRL' else 1.5) for q in t.get('s', []) if len(q[1]) > 1]
                    bl += [poly(h[1][0]) for h in t.get('b', [])]
        s.st = [q for q, _ in st]; s.w = np.array([w for _, w in st] or [0.]); s.bl = bl; s.S = sh.STRtree(s.st); s.B = sh.STRtree(bl)
    def clear(s, pts, road, wall):
        ok = np.ones(len(pts), bool)
        if s.st: a, b = s.S.query(pts, predicate='dwithin', distance=7 + road); ok[a[sh.distance(pts[a], np.array(s.st)[b]) < s.w[b] + road]] = False
        if s.bl: ok[s.B.query(pts, predicate='dwithin', distance=wall)[0]] = False
        return ok

# ---------- paths ----------
T = pq.read_table(os.path.join(OV, 'ov_segment.parquet')); G = sh.transform(sh.from_wkb(T['geometry'].to_numpy(zero_copy_only=False)), proj)
hit = np.flatnonzero(sh.intersects(land, G)); rows = T.select(['class', 'subclass', 'road_surface', 'road_flags', 'width_rules', 'names']).take(hit).to_pylist()
paint = []; steps = []; bridges = []; pathlines = []
WIDE = {'footway': 2.4, 'path': 1.4, 'cycleway': 3, 'track': 2.8, 'pedestrian': 4, 'bridleway': 2, 'steps': 2}
for r, n in zip(rows, hit.tolist()):
    g = G[n]
    if r['subclass'] in ('sidewalk', 'crosswalk', 'cycle_crossing') or g.geom_type != 'LineString' or g.length < 2: continue
    L = g.length; cut = []
    for f in r['road_flags'] or []:
        for w in f['values']:
            a, b = f['between'] or (0, 1); a, b = a * L, b * L
            if w == 'is_bridge': cut.append((a, b, 1))
            elif w in ('is_tunnel', 'is_indoor', 'is_abandoned', 'is_under_construction'): cut.append((a, b, 0))
    ww = r['width_rules']; w = min(6, max(1, ww[0]['value'])) if ww else WIDE[r['class']]
    for a, b, k in cut:
        if k and 2 < b - a < 90: bridges.append((shapely.ops.substring(g, a, b), w, g, a, b))
    s = {q['value'] for q in r['road_surface'] or []}; k = r['class']
    c = EARTH if s & {'unpaved', 'gravel', 'dirt'} else ((YARD if k in ('cycleway', 'track') else WALK) if s & {'paved', 'paving_stones'} else EARTH if k in ('path', 'track', 'bridleway') else YARD if k == 'cycleway' else WALK)
    at = np.arange(0, L + .5, 1.).clip(0, L); xy = sh.get_coordinates(sh.line_interpolate_point(g, at)); q = cls(xy[:, 0], xy[:, 1]); inside = sh.contains_xy(land, xy)
    open_ = inside & ~HARD[q] & (q != WATER)
    for a, b, _ in cut: open_ &= ~((at > a - .5) & (at < b + .5))
    if inside.any(): pathlines.append(g)
    if k == 'steps':
        for h in sh.get_parts(sh.intersection(g, land)):
            if h.geom_type == 'LineString' and h.length > 1: steps.append((round(w, 1), h))
    # short gaps close, short crumbs go
    m = nd.binary_closing(np.pad(open_, 4), np.ones(5))[4:-4] & inside & (q != WATER) & (q != ROAD)
    lab, nn = nd.label(m)
    for f in range(1, nn + 1):
        i = np.flatnonzero(lab == f)
        if len(i) < 4: continue
        a, b = max(0, i[0] - 1), min(len(at) - 1, i[-1] + 1); paint.append((w, c, sh.simplify(sh.LineString(xy[a:b + 1]), .15)))
print(len(paint), 'path pieces to paint', round(sum(g.length for _, _, g in paint) / 1000), 'km;', len(steps), 'flights,', len(bridges), 'bridges flagged', flush=True)

# ---------- paths and a fountain for parks that have none ----------
PLAIN = {'SQUARE_PLAZA', 'MISC_PARK', 'RECREATION_SITE', 'GREENWAY_PARKWAY', 'BREEZEWAY_ISLAND'}
BIG = {'Pennypack Park', 'Cobbs Creek Park', 'Tacony Creek Park', 'Belmont Plateau', 'Morris Park', 'Wisters Woods Park', 'Carroll Park (Cobbs Creek)'}
linetree = sh.STRtree(pathlines); fountains = []; benches = []; lamps = []; lawns = []; made = C.Counter()
def longest(g): return max(sh.get_parts(g), key=lambda q: q.area)
def laid(g):
    """the parts of a new path that fall on open ground"""
    at = np.arange(0, g.length, 1.); xy = sh.get_coordinates(sh.line_interpolate_point(g, at)); q = cls(xy[:, 0], xy[:, 1]); ok = sh.contains_xy(land, xy) & ~HARD[q] & ~SPORT[q] & Around(g.bounds).clear(sh.points(xy), 0, 1.6)
    lab, n = nd.label(nd.binary_closing(np.pad(ok, 3), np.ones(3))[3:-3])
    return [sh.simplify(sh.LineString(xy[max(0, i[0] - 1):i[-1] + 2]), .1) for f in range(1, n + 1) for i in [np.flatnonzero(lab == f)] if len(i) > 4]
for p in parks:
    g = p['g'].difference(ritt); p['real'] = []
    if g.is_empty: continue
    rings = [poly(d['p'][0]) for d in p['areas'] if d['k'] == 'fountain' or d['k'] == 'water' and 'ountain' in (d.get('name') or '')]
    for q in sh.get_parts(sh.union_all(rings)) if rings else []:
        if q.geom_type == 'Polygon' and q.area > 1: p['real'].append(q)
    for d in p['points']:
        if d['k'] == 'fountain' and not any(q.distance(sh.Point(d['p'])) < 6 for q in p['real']): p['real'].append(sh.Point(d['p']).buffer(18.9 if 'Swann' in (d.get('name') or '') else 2.2, quad_segs=10))   # Swann's basin is 124 feet across
    for q in p['real']: fountains.append([q, 0])
    if p['use'] in PLAIN and g.area < 15e4:
        woods = [q for d in p['areas'] if d['k'] in ('wood', 'scrub', 'wetland') for q in [poly(d['p'][0])] if q.area > 15000 or d['k'] == 'wetland']   # a grove in a square stands on grass
        lawns.append(sh.simplify(g.difference(sh.union_all(woods)) if woods else g, .3))
    if p['use'] not in PLAIN and p['name'] not in BIG or g.area < 700: continue
    big = g.area > 6e5; step = 2 if big else 1; x0, z0, x1, z1 = g.bounds
    X, Z = np.meshgrid(np.arange(x0, x1, step), np.arange(z0, z1, step)); sh.prepare(g); inn = sh.contains_xy(g, X, Z); q = np.zeros(X.shape, 'u1'); q[inn] = cls(X[inn], Z[inn])
    a = Around(g.bounds) if not big else None; have = sum(sh.intersection(pathlines[i], g).length for i in linetree.query(g)); core = g.buffer(-5); inner = 0
    if not core.is_empty: sh.prepare(core); inner = (np.isin(q, [WALK, PLAZA, DRIVE, PATIO]) & sh.contains_xy(core, X, Z)).sum() * step * step / 2.6
    new = []
    if not big and max(have, inner) < 1.1 * math.sqrt(g.area):
        G0 = longest(g); d = min(9, .22 * 2 * G0.area / G0.length * 2); loop = G0.buffer(-d); loop = longest(loop.buffer(-3).buffer(3)) if not loop.buffer(-3).is_empty else loop
        if not loop.is_empty and longest(loop).area > 120:
            loop = longest(loop); ring = sh.LineString(loop.exterior.coords); c = loop.centroid; new.append(ring)
            r = np.array(sh.get_coordinates(sh.minimum_rotated_rectangle(G0))[:4]); m = [(r[i] + r[(i + 1) % 4]) / 2 for i in range(4)]
            for A, B in ((m[0], m[2]), (m[1], m[3])):
                for h in sh.get_parts(sh.LineString([A, B]).intersection(G0)):
                    if h.geom_type == 'LineString' and h.length > 6: new.append(h)
        new = [h for n in new for h in laid(n)]
        for h in new: paint.append((2, WALK, h)); pathlines.append(h)
        if new: made['parks given paths'] += 1
    # the fountain: an open, level spot beside the middle of the paths
    if not p['real']:
        R = 1.6 if g.area < 2500 else 2.3 if g.area < 12000 else 3.2 if g.area < 15e4 else 4
        ok = inn & ~np.isin(q, [0, ROAD, LOT, DRIVE, ALLEY, YARD, 13]) & ~SPORT[q] & ((q != WOOD) | (g.area < 15e4)); free = nd.distance_transform_edt(np.pad(ok, 1))[1:-1, 1:-1] * step
        cand = np.argwhere(free > R + 1.8)
        if len(cand):
            if len(cand) > 1500: cand = cand[(rnd(np.arange(1500), 3) * len(cand)).astype(int)]
            xy = np.column_stack([X[cand[:, 0], cand[:, 1]], Z[cand[:, 0], cand[:, 1]]]); pts = sh.points(xy); near = [pathlines[i] for i in linetree.query(g)] + new
            way = sh.distance(pts, sh.union_all(near)) if near else np.zeros(len(pts)); walk = np.isin(q, [WALK, PLAZA]); w2 = nd.uniform_filter(walk.astype(float), int(2 * (R + 3) / step) | 1)[cand[:, 0], cand[:, 1]]
            c = sh.get_coordinates(g.centroid)[0]; far = np.hypot(*(xy - c).T) / math.sqrt(g.area); score = far + np.minimum(way, 60) / 25 - .5 * w2
            for n in np.argsort(score)[:60]:
                x, z = xy[n]; hs = [height(x + (R + 1.5) * math.cos(t), z + (R + 1.5) * math.sin(t)) for t in np.arange(0, 6.28, .79)]
                if None in hs or max(hs) - min(hs) > .7 or (a or Around((x - 9, z - 9, x + 9, z + 9))).clear(np.array([sh.Point(x, z)]), R + 3, R + 4)[0] == False or railtree.query(sh.Point(x, z), predicate='dwithin', distance=12).size: continue
                q2 = sh.Point(x, z).buffer(R); fountains.append([q2, 1]); p['spot'] = (x, z, R); made['fountains added'] += 1
                paint.append((2.4, WALK, sh.Point(x, z).buffer(R + 1.1).exterior)); 
                if near and way[n] > R + 1: l = sh.shortest_line(sh.Point(x, z), sh.union_all(near)); paint.append((2, WALK, l)); pathlines.append(l)
                for t in (.4, 1.97, 3.54, 5.11): benches.append([x + (R + 2.6) * math.cos(t), z + (R + 2.6) * math.sin(t), math.atan2(-math.cos(t), -math.sin(t))])
                break
        if 'spot' not in p: made['no room for a fountain'] += 1
    # lamps and benches where nobody mapped any, in the small ones
    kinds = C.Counter(d['k'] for d in p['points'])
    if g.area < 15e4 and p['use'] != 'BREEZEWAY_ISLAND':
        for what, gap, out in (('street_lamp', 30, lamps), ('bench', 44, benches)):
            if kinds[what]: continue
            for l in [pathlines[i] for i in linetree.query(g)] + new:
                l = sh.intersection(l, g)
                for h in sh.get_parts(l):
                    if h.geom_type != 'LineString' or h.length < 14: continue
                    for t in np.arange(gap * .4 if what == 'bench' else gap * .15, h.length, gap):
                        A, B = sh.get_coordinates(sh.line_interpolate_point(h, [max(0, t - .5), t + .5])); u = (B - A) / (np.hypot(*(B - A)) or 1); s = 1 if rnd(t, A[0]) > .5 else -1; x, z = (A + B) / 2 + np.array([-u[1], u[0]]) * s * 2.1
                        k = cls(x, z)[0]
                        if not SPORT[k] and k not in (0, ROAD, LOT, WATER) and g.contains(sh.Point(x, z)) and not any(np.hypot(x - o[0], z - o[1]) < 9 for o in out[-60:]) and a.clear(np.array([sh.Point(x, z)]), 1.5, 1.2)[0]:
                            out.append([x, z, math.atan2(u[1] * s, -u[0] * s)])
print(dict(made), len(fountains), 'fountains', len(benches), 'benches', len(lamps), 'lamps guessed', flush=True)

# ---------- what is mapped: furniture, walls, hedges ----------
TREE = sh.STRtree(pathlines); things = []; walls = []; seen = set()
def face(x, z):
    """towards the nearest path"""
    p = sh.Point(x, z); i = TREE.query_nearest(p, max_distance=15)
    if not len(i): return 0.
    c = sh.get_coordinates(sh.shortest_line(p, pathlines[i[0]])); d = c[1] - c[0]; return math.atan2(d[0], d[1]) if np.hypot(*d) > .1 else 0.
NAME = {'bench': 0, 'street_lamp': 1, 'waste_basket': 2, 'information': 3, 'drinking_water': 4, 'picnic_table': 5}
for p in parks:
    for d in p['points']:
        x, z = d['p']
        if d['k'] in NAME and (x, z) not in seen and land.contains(sh.Point(x, z)) and cls(x, z)[0] not in (ROAD, WATER, LOT): seen.add((x, z)); things.append([NAME[d['k']], x, z, face(x, z)])
    for d in p['lines']:
        if d['k'] in ('wall', 'retaining_wall', 'hedge') and len(d['p']) > 1: walls.append([{'wall': 0, 'retaining_wall': 1, 'hedge': 2}[d['k']], sh.LineString(d['p'])])
things += [[0, *b] for b in benches] + [[1, *b] for b in lamps]
# ---------- footbridges over water, away from streets and tracks ----------
decks = []; why = C.Counter()
for g, w, line, a, b in bridges:
    m = sh.line_interpolate_point(g, g.length / 2)
    # by hand: a road's barrier crosses the first, the others are steps on the Schuylkill Banks and by the Water Works
    if any(math.hypot(m.x - x, m.y - z) < 9 for x, z in ((5672, -7061), (-1475, 95), (-1474, 90), (-1827, 523))): why['by hand'] += 1; continue
    if not land.dwithin(m, 6) if hasattr(land, 'dwithin') else land.distance(m) > 6: why['outside'] += 1; continue
    xy = sh.get_coordinates(sh.line_interpolate_point(g, np.arange(0, g.length, .5))); q = cls(xy[:, 0], xy[:, 1]); A = Around(g.bounds)
    if len(railtree.query(g, predicate='dwithin', distance=4)): why['over a track'] += 1; continue
    if any(s.distance(g) < 2 and r > 2 for s, r in zip(A.st, A.w)) or (q == ROAD).mean() > .2: why['at a street'] += 1; continue
    i = waytree.query(g, predicate='dwithin', distance=14)
    if len(i) and (sh.distance(waytree.geometries[i], g) < wayw[i] + 3.2).any(): why['beside a street bridge'] += 1; continue
    if g.length < 3: why['too short'] += 1; continue
    if len(A.bl) and len(A.B.query(g, predicate='dwithin', distance=w / 2 + 1)): why['at a building'] += 1; continue
    # start and end on the banks: on from the flagged ends until the ground is as high as the path
    e = 1.5; t0, t1 = max(0, a - e), min(line.length, b + e); g = shapely.ops.substring(line, t0, t1); w = round(max(1.6, min(w, 3.2)), 1); ends = [height(*c) for c in (g.coords[0], g.coords[-1])]
    if None in ends or abs(ends[0] - ends[1]) > .22 * g.length: why['too steep'] += 1; continue
    decks.append([w, sh.simplify(g, .1)]); why['built'] += 1
# one that meets another in mid-span would sit at the wrong height
decks = [d for n, d in enumerate(decks) if not any(m != n and any(o.distance(sh.Point(c)) < 1.5 and min(math.dist(c, e) for e in (o.coords[0], o.coords[-1])) > 4 for c in (d[1].coords[0], d[1].coords[-1])) for m, (_, o) in enumerate(decks))]
clear = sh.STRtree([g for _, g in decks] + [g for _, g in steps]); lines = sh.STRtree(pathlines)
def aside(t):
    # off the path it was mapped on, or gone
    k, x, z, a = t
    for d in (0, .8, 1.5, 2, -.8, -1.5, -2):
        q = sh.Point(x - math.sin(a) * d, z - math.cos(a) * d)
        if not len(lines.query(q, predicate='dwithin', distance=1.9 if k in (0, 5) else 1.45)): return [k, q.x, q.y, a]
things = [q for t in things if not len(clear.query(sh.Point(t[1:3]), predicate='dwithin', distance=2.4)) for q in [aside(t)] if q]
gaps = lambda g: sh.union_all(list(sh.buffer(lines.geometries[lines.query(g, predicate='dwithin', distance=1.3)], 1.3))) if len(lines.query(g, predicate='dwithin', distance=1.3)) else sh.Polygon()
walls = [[k, h] for k, g in walls for h in sh.get_parts(g.difference(gaps(g))) if h.geom_type == 'LineString' and h.length > .8]
print('footbridges', dict(why), len(things), 'things', len(walls), 'walls and hedges', flush=True)

# ---------- trees ----------
allpaths = sh.STRtree(pathlines); wide = 2; plan = json.load(open(os.path.join(HERE, '..', 'trees', 'plan.json'))); basins = sh.union_all([q for q, _ in fountains]); stood = sh.STRtree(sh.points([t[1:3] for t in things])); deckt = sh.STRtree([g for _, g in decks]); wallt = sh.STRtree([g for _, g in walls]); stept = sh.STRtree([g for _, g in steps])
DEEP = [('oak', .3), ('tulip', .24), ('maple', .24), ('plane', .1), ('linden', .07), ('hemlock', .05)]
def pick(mix, r):
    n = np.array([KINDS.index(k) for k, _ in mix]); w = np.cumsum([v for _, v in mix]); return n[np.searchsorted(w / w[-1], r).clip(0, len(n) - 1)]
os.makedirs(os.path.join(MAP, 'trees', 'park'), exist_ok=True); os.makedirs(os.path.join(MAP, 'parks', 'city'), exist_ok=True)
def deflate(b): z = zlib.compressobj(9, zlib.DEFLATED, -15); return z.compress(b) + z.flush()
total = C.Counter(); lost = C.Counter(); names = []; tnames = []
paintt = sh.STRtree([g for *_, g in paint])
f = os.path.join(SURVEY, 'inventory.json'); INV = None   # optional, from raw/trees/inventory.py
if os.path.exists(f):
    from scipy.spatial import cKDTree
    src = open(os.path.join(HERE, '..', 'trees', 'street.py')).read(); GENUS = eval(src[src.index('{', src.index('GENUS =')):src.index('}', src.index('GENUS =')) + 1])
    INV = np.array([[x, z, KINDS.index(GENUS.get(((n or '').split() or [''])[0].upper(), 'maple'))] for x, z, n, t in json.load(open(f))]); INVT = cKDTree(INV[:, :2]); INV = INV.astype(int)
def trees(u, v):
    f = f'{SURVEY}/tops/{u}_{v}.npy'
    if not os.path.exists(f): lost['pages without survey'] += 1; return
    t = np.load(f).astype(float); x = u * 1024 + t[:, 0]; z = v * 1024 + t[:, 1]; h, r, w = t[:, 2], t[:, 3], t[:, 4]
    m = sh.contains_xy(land, x, z) & (h > 2.8) & (h < 46) & ~((r < 2) & (h > 15) & (w == 0)); x, z, h, r, w = x[m], z[m], h[m], r[m], w[m]
    if not len(x): return
    # a treetop leans: move a trunk off a path before giving it up
    A = Around((u * 1024, v * 1024, u * 1024 + 1024, v * 1024 + 1024)); done = np.zeros(len(x), bool); X, Z = x.copy(), z.copy()
    for d, a in [(0, 0)] + [(d, a) for d in (1.3, 2.4) for a in range(8)]:
        i = np.flatnonzero(~done)
        if not len(i): break
        px, pz = x[i] + d * np.cos(a * .785), z[i] + d * np.sin(a * .785); pts = sh.points(px, pz); q = cls(px, pz); ok = ~NOTREE[q] & (q != WALK) & (q != PLAZA)
        for a2, b2 in ((.8, 0), (-.8, 0), (0, .8), (0, -.8)): ok &= cls(px + a2, pz + b2) != WALK   # room for a thick trunk
        ok &= A.clear(pts, 1.2, 2.2); ok[wet.query(pts, predicate='dwithin', distance=.6)[0]] = False
        for tree, gap in ((allpaths, wide), (paintt, 1.9), (stood, 1.1), (deckt, 2.4), (wallt, .8), (stept, 1.9)): 
            if len(tree.geometries): ok[tree.query(pts, predicate='dwithin', distance=gap)[0]] = False
        ok &= sh.distance(pts, basins) > 3.2
        ti, ri = railtree.query(pts, predicate='dwithin', distance=11)
        if len(ti): ok[ti[sh.distance(pts[ti], np.array(rails)[ri]) < 2.5 + r[i][ti].clip(0, 8)]] = False
        X[i[ok]] = px[ok]; Z[i[ok]] = pz[ok]; done[i[ok]] = True
    # a tall "tree" at a wall is the building's edge
    pts = sh.points(X, Z)
    if A.bl:
        e = np.zeros(len(X), bool); e[A.B.query(pts, predicate='dwithin', distance=5)[0]] = True; done &= ~(e & (w == 0) & (h > 25))
    lost['on roads, water, paths, buildings'] += int((~done).sum()); X, Z, h, r, w = X[done], Z[done], h[done], r[done], w[done]
    mix = list((plan.get(f'{u}_{v}') or {}).get('mix', {'maple': .5, 'oak': .3, 'linden': .2}).items()); s = rnd(X, Z)
    k = np.where(w > 0, pick(DEEP, s), pick(mix, s)); K = {n: i for i, n in enumerate(KINDS)}
    if INV is not None:   # the City's own list of park trees: its kind goes to the treetop beside it, and to unlisted neighbours in the open
        P2 = np.column_stack([X, Z]); d, n = INVT.query(P2, distance_upper_bound=6); real = d < 6; d2, n2 = INVT.query(P2, k=4, distance_upper_bound=60); n2 = n2[np.arange(len(X)), (rnd(X, Z, 7) * 4).astype(int).clip(0, 3)]
        near = ~real & (w == 0) & (n2 < len(INV)) & (rnd(X, Z, 8) < .75); k[near] = INV[n2[near], 2]; k[real] = INV[n[real], 2]; lost['kind from the City list'] += int(real.sum())
    else: real = np.zeros(len(X), bool)
    k[~real & (k == K['cherry']) & (h > 11)] = K['maple']; k[(k == K['pear']) & (h > 14)] = K['linden']; k[(h > 27) & np.isin(k, [K['maple'], K['linden'], K['honeylocust'], K['zelkova'], K['ginkgo'], K['spruce']])] = K['tulip']; k[(h < 9) & (w > 0) & (k == K['tulip'])] = K['maple']
    i, j = np.floor(X / 128).astype(int), np.floor(Z / 128).astype(int); slot = (j & 7) * 8 + (i & 7); o = np.argsort(slot, kind='stable'); n = np.bincount(slot, minlength=64)
    if not len(X): return
    rec = np.column_stack([np.floor((X - i * 128) * 2).clip(0, 255), np.floor((Z - j * 128) * 2).clip(0, 255), (h * 4).round().clip(1, 255), (r * 10).round().clip(5, 255), k]).astype('u1')[o]
    open(os.path.join(MAP, 'trees', 'park', f'{u}_{v}.bin'), 'wb').write(deflate(n.astype('<u4').tobytes() + rec.tobytes())); tnames.append(f'{u}_{v}'); total['trees'] += len(X); total['in woods'] += int(w.sum())
# ---------- write ----------
cut = lambda g, B: [q for q in sh.get_parts(sh.intersection(g, B)) if q.geom_type == 'LineString' and q.length > .3]
index = {'paint': paint}
lt = sh.STRtree(lawns); ft = sh.STRtree([q for q, _ in fountains]); mid = lambda g: sh.get_coordinates(sh.centroid(g))[0]
for u, v in pages:
    if ONLY and f'{u}_{v}' not in ONLY: continue
    if not os.environ.get('NOTREES'): trees(u, v)
    B = sh.box(u * 1024, v * 1024, u * 1024 + 1024, v * 1024 + 1024); B8 = B.buffer(6, join_style='mitre'); D = {}; own = lambda x, z: u * 1024 <= x < u * 1024 + 1024 and v * 1024 <= z < v * 1024 + 1024
    L = [[[r1(sh.get_coordinates(c)) for c in (q.exterior, *q.interiors)]for q in sh.get_parts(sh.intersection(lawns[i], B)) if q.geom_type == 'Polygon'] for i in lt.query(B)]
    D['lawn'] = [q for l in L for q in l]
    D['paint'] = [[paint[i][0], paint[i][1], r1(sh.get_coordinates(q))] for i in sorted(paintt.query(B8)) for q in cut(paint[i][2], B8)]
    D['steps'] = [[w, r1(sh.get_coordinates(g))] for w, g in steps if own(*mid(g))]
    D['decks'] = [[w, r1(sh.get_coordinates(g))] for w, g in decks if own(*mid(g))]
    D['walls'] = [[k, r1(sh.get_coordinates(g))] for k, g in walls if own(*mid(g))]
    D['things'] = [[k, round(x, 1), round(z, 1), round(a, 2)] for k, x, z, a in things if own(x, z)]
    D['fountains'] = [[r1(sh.get_coordinates(sh.simplify(q, .12).exterior)), n] for q, n in fountains if own(*mid(q))]
    D = {k: x for k, x in D.items() if x}
    if D: b = deflate(json.dumps(D, separators=(',', ':')).encode()); open(os.path.join(MAP, 'parks', 'city', f'{u}_{v}.bin'), 'wb').write(b); names.append(f'{u}_{v}'); total['KB of paths'] += len(b) / 1024
if not ONLY:
    if tnames: json.dump(sorted(tnames), open(os.path.join(MAP, 'trees', 'park', 'index.json'), 'w'), separators=(',', ':'))
    json.dump(sorted(names), open(os.path.join(MAP, 'parks', 'city', 'index.json'), 'w'), separators=(',', ':'))
for p in parks:
    if 'spot' in p and p['name'] in ('Hunting Park', 'Clarence H Clark Park', 'Norris Square', 'Franklin Delano Roosevelt Park', 'Pennypack Park', 'Cobbs Creek Park'): print(p['name'], p['spot'])
print(dict(total), dict(lost), len(names), 'pages')
