"""place.py: writes map/street/<page>.json, what stands on the sidewalks around the demo corner, 18th and Walnut.

Run after fetch.py and poles.py: python3 raw/street/place.py <scratch folder>   (needs shapely, pyarrow)
An item is [kind, x, z, turn, options], in map metres; turn 0 faces +z. `from` in the page says where each kind came from."""
import collections as C, json, math, os, sys, zlib
import numpy as np, shapely as sh, pyarrow.parquet as pq
from shapely.ops import nearest_points, unary_union
W = sys.argv[1]; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); KX = 111320 * math.cos(math.radians(39.9524))
MID, R = (-600, 225), 125   # the demo area
read = lambda n: json.loads(zlib.decompress(open(os.path.join(ROOT, 'map', n + '.bin'), 'rb').read(), -15))
near = lambda x, z, r=R: math.hypot(x - MID[0], z - MID[1]) < r

# ---- the ground the rebuild already has: roadway, buildings, parks, street centrelines with their direction
pave, build, park = [], [], []
for a in {math.floor((MID[0] + d) / 1024) for d in (-R, R)}:
    for b in {math.floor((MID[1] + d) / 1024) for d in (-R, R)}:
        for k, t in read(f'{a}_{b}').items():
            pave += [sh.Polygon(q[0], q[1:]).buffer(0) for q in t.get('pave') or []]; build += [sh.Polygon(q[1][0]).buffer(0) for q in t['b']]; park += [sh.Polygon(q[0], q[1:]).buffer(0) for q in t['park']]
box = sh.box(MID[0] - R - 40, MID[1] - R - 40, MID[0] + R + 40, MID[1] + R + 40)
ROAD, BUILD, PARK = (unary_union(q).intersection(box) for q in (pave, build, park)); CURB = ROAD.boundary
STREETS = [r for r in read('network')['street'] if any(near(*p, R + 60) for p in r[6])]
out = []; note = C.Counter(); add = lambda k, x, z, ry, src, **o: (out.append([k, round(x, 2), round(z, 2), round(ry % math.tau, 3)] + ([o] if o else [])), note.update([f'{k}: {src}']))
face = lambda dx, dz: math.atan2(dx, dz)    # turn that points a model's front along (dx, dz)

def settle(x, z, gap=.6, room=.35):
    """keep the mapped spot, moved only as far as it takes to be on the sidewalk: returns x, z and the way to the kerb"""
    p = sh.Point(x, z); c = nearest_points(CURB, p)[0]; d = p.distance(c); inside = ROAD.contains(p); u = ((c.x - x) / (d or 1), (c.y - z) / (d or 1))
    if inside: u = (-u[0], -u[1])     # u now always points from the sidewalk to the road
    if inside or d < gap: p = sh.Point(c.x - u[0] * gap, c.y - u[1] * gap)
    if BUILD.distance(p) < room: q = nearest_points(BUILD.boundary, p)[0]; s = -1 if BUILD.contains(p) else 1; e = p.distance(q) or 1; p = sh.Point(q.x + s * (p.x - q.x) / e * room, q.y + s * (p.y - q.y) / e * room)
    return p.x, p.y, u

# ---- signals: which junctions have them is mapped; posts, heads and signs follow the city's traffic engineering standards
T = pq.read_table(os.path.join(W, 'inf.parquet'), columns=['class', 'geometry', 'source_tags']); g = sh.get_coordinates(sh.centroid(sh.from_wkb(T['geometry'].to_numpy(zero_copy_only=False))))
P = [(k, (a + 75.1636) * KX, (39.9524 - b) * 110990, dict(t or [])) for k, (a, b), t in zip(T['class'].to_pylist(), g, T['source_tags'].to_pylist())]; P = [p for p in P if near(p[1], p[2])]
CITY = json.load(open(os.path.join(W, 'city.json'))); POST = {'C13': 3.95, 'C20': 5.0, 'D30': 5.0}   # above ground: the standard buries 42 in
joints = C.defaultdict(list); usedpoles = set()
LIGHT = {'CCP': 'acorn', 'SLA': 'cobra', 'SLF': 'cobra', 'D30': 'cobra'}
for r in STREETS:
    for e, o in ((0, 1), (-1, -2)):
        p, q = r[6][e], r[6][o]; L = math.dist(p, q); joints[tuple(p)].append((r[1], (q[0] - p[0]) / L, (q[1] - p[1]) / L, r[4], e))
def flow(j, name):
    """the way traffic leaves the junction on this street if it is one-way"""
    f = {(round(s * u, 2), round(s * w, 2)) for n, u, w, d, e in j if n == name and d in ('FT', 'TF') for s in [1 if (d == 'FT') == (e == 0) else -1]}
    v = np.mean(list(f), axis=0) if f else (0, 0); L = math.hypot(*v); return (v[0] / L, v[1] / L) if L > .5 else None
def blocknum(name, x, z):     # Philadelphia's grid: numbered streets count west from Front, east-west streets count from Market
    return {'WALNUT ST': '1800', 'S 18TH ST': '200' if z > 250 else '100', 'SANSOM ST': '1800'}.get(name, '')
for (jx, jz), j in joints.items():
    names = sorted({n for n, *_ in j}); sig = any(q['stoptype'] == 'Signalized' and math.hypot(q['x'] - jx, q['z'] - jz) < 6 for q in CITY['controls'])
    if len(names) != 2 or not sig or not near(jx, jz, R - 25): continue
    ways = {n: flow(j, n) for n in names}
    if not all(ways.values()): continue
    A = ways[names[0]]; B = ways[names[1]]; print('signals at', names, [tuple(np.round(w, 2)) for w in (A, B)])
    lights = []
    for sa in (1, -1):
        for sb in (1, -1):
            u = (A[0] * sa + B[0] * sb, A[1] * sa + B[1] * sb); L = math.hypot(*u); u = (u[0] / L, u[1] / L); d = 3
            while d < 25 and ROAD.contains(sh.Point(jx + u[0] * d, jz + u[1] * d)): d += .1
            cx, cz = jx + u[0] * (d + 1.2), jz + u[1] * (d + 1.2)
            # the city's own post on this corner, if its pole list has one
            q = min((q for q in CITY['poles'] if q['type'] in POST and id(q) not in usedpoles and math.hypot(q['x'] - cx, q['z'] - cz) < 9), key=lambda q: math.hypot(q['x'] - cx, q['z'] - cz), default=None)
            if q: usedpoles.add(id(q))
            x, z, _ = settle(*((q['x'], q['z']) if q else (cx, cz)), .5 if q else .92); tall = q['type'] if q else 'C20'; H = 3.18 if tall == 'C13' else 3.95
            add('post13' if tall == 'C13' else 'post', x, z, 0, 'city pole list' if q else 'city signal standard'); print('  corner', sa, sb, tall if q else 'none listed')
            # street names hang on the corner's streetlight where there is one
            lamp = min((p for p in CITY['poles'] if p['type'] in LIGHT and p.get('nlumin') and math.hypot(p['x'] - cx, p['z'] - cz) < 7), key=lambda p: (p['type'] == 'CCP', math.hypot(p['x'] - cx, p['z'] - cz)), default=None)
            sx, sz = settle(lamp['x'], lamp['z'], .5)[:2] if lamp else (x, z); wide = .13 if lamp else .1
            for i, (w, far, name, other) in enumerate(((A, sa, names[0], names[1]), (B, sb, names[1], names[0]))):
                if far > 0:  # beyond the junction: a head looks back at the traffic it stops
                    f = (-w[0], -w[1]); h = (x + f[0] * .33, z + f[1] * .33); add('head', *h, face(*f), 'city signal standard', y=H, g=i); add('arm', *h, face(-f[0], -f[1]), 'city signal standard', y=H)
                # people crossing `other` walk along w: they watch the head on the far kerb, which goes with this street's green
                f = (-w[0] * far, -w[1] * far); add('ped', x + f[0] * .3, z + f[1] * .3, face(*f), 'city signal standard', y=H - .82 if tall == 'C13' else 2.62, g=i)
            add('button', x, z, face(-u[0], -u[1]), 'guess')
            if sa * sb < 0:  # two assemblies, on opposite corners
                for k, (name, w) in enumerate(((names[0], A), (names[1], B))):
                    n = (-w[1], w[0]); 
                    for s in (1, -1): add('sign', sx + n[0] * s * wide, sz + n[1] * s * wide, face(n[0] * s, n[1] * s), 'street centrelines, city signal standard', y=3.02 + .27 * k, w=1.02, h=.25, t=f'name|{name}|{blocknum(name, x, z)}')
            elif sa > 0:
                # ONE WAY: read by drivers on one street, about the other. The arrow is left or right as they see it
                for y, (mine, cross) in ((2.95, (A, B)), (3.32, (B, A))):
                    f = (-mine[0], -mine[1]); right = (-mine[1], mine[0]); a = 'r' if cross[0] * right[0] + cross[1] * right[1] > 0 else 'l'
                    add('sign', sx + f[0] * .14, sz + f[1] * .14, face(*f), 'street centrelines, city signal standard', y=y, w=.92, h=.31, t='oneway|' + a)

def served(p, x, z, u):
    """does this route pass the stop on its own side: the kerb is on the right of the way it drives"""
    q = np.array(p).reshape(-1, 2) / .3; m = (q[1:] + q[:-1]) / 2; d = np.hypot(m[:, 0] - x, m[:, 1] - z); w = q[1:] - q[:-1]; i = int(np.argmin(d)); return d[i] < 60 and bool(w[i][0] * -u[1] + w[i][1] * u[0] > 0)

# ---- everything mapped as a point. Parks have their own builder
S = json.load(open(os.path.join(ROOT, 'raw', 'gtfs8.json')))
done = []
def free(x, z, r=.7):
    if any(math.hypot(x - a, z - b) < r for a, b in done): return False
    done.append((x, z)); return True
for i in out:
    if i[0] == 'post': done.append((i[1], i[2]))
for k, x, z, t in sorted(P, key=lambda p: p[0]):
    if PARK.contains(sh.Point(x, z)) and CURB.distance(sh.Point(x, z)) > 5: continue   # the kerbside bins at Rittenhouse Square stay
    if k in ('waste_basket', 'recycling') and any(math.hypot(b['x'] - x, b['z'] - z) < 16 for b in CITY['bins']):
        # the city lists Bigbelly pairs here, but two share one wrong corner, so the pair stands where the bin is mapped
        if any(i[0] == 'belly' and math.hypot(i[1] - x, i[2] - z) < 6 for i in out): continue
        X, Z, u = settle(x, z, .75)
        for s, w in ((-.36, 'belly'), (.36, 'bellyr')): done.append((X - u[1] * s, Z + u[0] * s)); add(w, X - u[1] * s, Z + u[0] * s, face(-u[0], -u[1]), 'city Bigbelly list, spot from OpenStreetMap')
    elif k in ('waste_basket', 'recycling'):
        mate = any(p[0] != k and p[0] in ('waste_basket', 'recycling') and math.hypot(p[1] - x, p[2] - z) < 3 for p in P); X, Z, u = settle(x, z, .75)
        if not free(X, Z): X += u[1] * .75; Z -= u[0] * .75; done.append((X, Z))
        add('bellyr' if k == 'recycling' else 'belly' if mate else 'bin', X, Z, face(-u[0], -u[1]), 'OpenStreetMap')
    elif k == 'fire_hydrant': X, Z, u = settle(x, z, .5); free(X, Z) and add('hydrant', X, Z, face(*u), 'OpenStreetMap')
    elif k == 'post_box': X, Z, u = settle(x, z, .7); free(X, Z) and add('mailbox', X, Z, face(*u), 'OpenStreetMap')
    elif k == 'bench': X, Z, u = settle(x, z, .9); free(X, Z) and add('bench', X, Z, face(-u[0], -u[1]), 'OpenStreetMap')
    elif k == 'bicycle_parking' and t.get('bicycle_parking') in ('stands', 'bollard', 'wave', None):
        X, Z, u = settle(x, z, .75); n = max(1, min(6, int(t.get('capacity', 2) or 2) // 2))
        for i in range(n): a = (i - (n - 1) / 2) * .95; free(X - u[1] * a, Z + u[0] * a, .5) and add('rack', X - u[1] * a, Z + u[0] * a, face(-u[1], u[0]) + math.pi / 2 if n > 1 else face(*u), 'OpenStreetMap')
    elif k == 'bus_stop':
        X, Z, u = settle(x, z, 1.35, .9); free(X, Z, 2)
        if t.get('shelter') == 'yes': add('shelter', X, Z, face(*u), 'OpenStreetMap')
        q = settle(X - u[1] * 3.4, Z + u[0] * 3.4, .7); add('stop', q[0], q[1], face(*u), 'OpenStreetMap')
        rt = sorted({n for n, l in S.items() if l['type'] == '3' for d in l['d'].values() for q in d['st'] if math.hypot(q[1] / .3 - x, q[2] / .3 - z) < 28 and abs(q[1] / .3 - x) < 28 and served(d['p'], x, z, u)}, key=lambda a: (len(a), a)); print('bus stop', t.get('ref'), rt)
        for s in (1, -1): f = (-u[1] * s, u[0] * s); add('sign', q[0] + f[0] * .05, q[1] + f[1] * .05, face(*f), 'OpenStreetMap', y=2.72, w=.5, h=.62, t='bus|' + ' '.join(rt[:4]))
    elif k == 'bicycle_rental':
        X, Z, u = settle(x, z, 1.1); n = int(t.get('capacity', 12)); rnd = np.random.default_rng(int(t.get('ref', 1)))
        for i in range(n):
            a = (i - (n - 1) / 2) * .78; q = (X - u[1] * a, Z + u[0] * a); q = settle(*q, 1.0); add('dock', q[0], q[1], face(-q[2][0], -q[2][1]), 'OpenStreetMap, layout guessed')
            if rnd.random() < .6: add('bike', q[0] + q[2][0] * .05, q[1] + q[2][1] * .05, face(-q[2][0], -q[2][1]), 'guess')
        a = (n / 2 + 1.4) * .78; q = settle(X - u[1] * a, Z + u[0] * a, 1.0); add('kiosk', q[0], q[1], face(-q[2][0], -q[2][1]), 'OpenStreetMap, layout guessed')
# ---- the city's own streetlights
for p in CITY['poles']:
    x, z = p['x'], p['z']
    if p['type'] not in LIGHT or not p.get('nlumin') or not near(x, z) or PARK.contains(sh.Point(x, z)) and CURB.distance(sh.Point(x, z)) > 5: continue
    X, Z, u = settle(x, z, .5); add(LIGHT[p['type']], X, Z, face(*u), 'city pole list')

pages = C.defaultdict(list)
for i in out: pages[f'{math.floor(i[1] / 1024)}_{math.floor(i[2] / 1024)}'].append(i)
D = os.path.join(ROOT, 'map', 'street'); os.makedirs(D, exist_ok=True)
for k, v in pages.items(): json.dump({'items': v}, open(os.path.join(D, k + '.json'), 'w'), separators=(',', ':'))
json.dump(sorted(pages), open(os.path.join(D, 'index.json'), 'w'))
print(len(out), 'items', {k: len(v) for k, v in pages.items()}); print(*sorted(note.items()), sep='\n')
off = [i for i in out if i[0] not in ('sign', 'head', 'arm', 'ped') and (ROAD.contains(sh.Point(i[1], i[2])) or BUILD.contains(sh.Point(i[1], i[2])))]; print('in the road or a wall:', off)
