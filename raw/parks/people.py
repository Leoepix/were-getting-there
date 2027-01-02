"""people.py: the paths people walk in the parks, as a graph, for js/park-people.js.

Run: python3 raw/parks/people.py        (pip install shapely; a few seconds)
Reads raw/parks/parks.json.gz (the City's park outlines with OpenStreetMap's paths), independence.json
(the same kind of paths in Independence National Historical Park, which isn't a City park; Overture 2026-12-16),
the invented paths in map/parks/city/*.bin and the trails in map/parks/wissahickon.bin.
Writes map/parks/people.bin, deflated JSON: {names, paths: [[park, people per 100 m at the busiest hour,
width, node, node, [x, z, dx, dz, ...]], ...]} in decimetres. Run it again after parks or trails change."""
import json, gzip, zlib, glob, math, os, collections as C, shapely as sh, shapely.ops
H = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(H, '..', '..', 'map', 'parks')
raw = lambda f: json.loads(zlib.decompress(open(f, 'rb').read(), -15))
P = json.load(gzip.open(os.path.join(H, 'parks.json.gz'))); W = raw(os.path.join(M, 'wissahickon.bin'))
WIDE = {'footway': 2.4, 'path': 1.4, 'cycleway': 3, 'pedestrian': 4, 'track': 2.8, 'boardwalk': 2}
# people per 100 m of path at the busiest hour: a judgement, not a count. The first name that fits wins.
BUSY = [('Rittenhouse', 5), ('LOVE', 4), ('Washington Square', 3.4), ('Independence', 3), ('Logan', 2.4), ('Sister Cities', 4), ('Franklin Square', 3.4), ('Schuylkill Banks', 3), ('Schuylkill River Park', 3), ('Clarence H Clark', 3),
        ('Water Works', 2.6), ('Fitler', 3.4), ('Penn Treaty', 2.4), ('Franklin Delano', 1.3), ('Fairmount Park', .9), ('Golf', .1)]
KIND = {'SQUARE_PLAZA': 2.4, 'GREENWAY_PARKWAY': 1, 'BREEZEWAY_ISLAND': .6, 'RECREATION_SITE': 1.8, 'MISC_PARK': 1.6, 'CONSERVATION_DRAINAGE_WATERSHED': .5, 'HISTORIC_SITE': 1.2, 'MUSEUM': 1.2, 'ATHLETIC_OTHER': 1.2, 'ATHLETIC_GOLF': .1}
SHUT = {'ZOO', 'OPERATIONS', 'RESERVOIR', 'POOL', 'UNDEVELOPED', 'URBANAGRICULTURE_FARM'}
names, paths, count = [], [], 0

def graph(name, busy, lines):
    global count
    """lines: [(line, width, busy or None)], crossing each other anywhere. Ends nearer than 8 m become one meeting point: the game's sidewalks are no shorter."""
    lines = [(g, w, b) for g, w, b in lines if g.length > 1]
    if not lines: return
    whole = sh.line_merge(sh.node(sh.MultiLineString([g for g, *_ in lines]))); T = sh.STRtree([g for g, *_ in lines])
    E = [g for g in sh.get_parts(whole) if g.geom_type == 'LineString']
    ends = sorted({c for g in E for c in (g.coords[0], g.coords[-1])}); at = {c: c for c in ends}
    def top(c):
        while at[c] != c: c = at[c]
        return c
    for g in E:
        if g.length < 8 and g.coords[0] != g.coords[-1]: at[top(g.coords[0])] = top(g.coords[-1])
    Q = sh.STRtree(sh.points(ends))                          # a path drawn just short of the next one
    for i, c in enumerate(ends):
        for j in Q.query(sh.Point(c), predicate='dwithin', distance=1.5):
            if j > i: at[top(c)] = top(ends[j])
    keep = [g for g in E if g.length >= 8]; ids = {}; deg = C.Counter(top(c) for g in keep for c in (g.coords[0], g.coords[-1]))
    n = len(names); used = 0
    for g in keep:
        a, b = top(g.coords[0]), top(g.coords[-1])
        if deg[a] + deg[b] <= 2 and g.length < 40 and a != b: continue     # a scrap on its own
        o = lines[T.nearest(g.interpolate(.5, normalized=True))]; k = math.ceil(g.length / 80); mid = [(a, 0), *[((a, b, g.coords[0], g.length, i), i) for i in range(1, k)], (b, k)]
        for (p, i), (q, j) in zip(mid, mid[1:]):                 # no longer than 80 m, so that all of it is loaded when somebody is near
            flat = []; x = z = 0
            for u, v in sh.simplify(shapely.ops.substring(g, i / k, j / k, normalized=True), .25).coords: u, v = round(u * 10), round(v * 10); flat += [u - x, v - z]; x, z = u, v
            paths.append([n, round(o[2] if o[2] is not None else busy, 2), o[1], *[ids.setdefault(c, count + len(ids)) for c in (p, q)], flat])
        used += g.length
    if used: names.append(name); count += len(ids)
    return used

invented = [(sh.LineString(p), w) for f in glob.glob(os.path.join(M, 'city', '*_*.bin')) for w, _, p in raw(f).get('paint') or [] if len(p) > 1]
I = sh.STRtree([g for g, _ in invented]); total = 0
for p in P:
    if p['use'] in SHUT or p['name'].startswith('Wissahickon Valley') or 'Drainage' in p['name']: continue
    land = sh.union_all([sh.make_valid(sh.Polygon(r)) for r in p['outline']]).buffer(2)
    L = [(h, WIDE[d['k']], None) for d in p['lines'] if d['k'] in WIDE and len(d['p']) > 1 for h in sh.get_parts(sh.intersection(sh.LineString(d['p']), land)) if h.geom_type == 'LineString']
    L += [(sh.LineString(d['p']), 2, None) for d in p['lines'] if d['k'] == 'steps' and len(d['p']) > 1 and land.contains(sh.LineString(d['p']))]
    near = sh.union_all([g for g, *_ in L]).buffer(1.5) if L else sh.Polygon()
    for i in I.query(land, predicate='intersects'):            # paths this map made up, where nobody mapped any
        g, w = invented[i]; L += [(h, w, None) for h in sh.get_parts(sh.intersection(g, land).difference(near)) if h.geom_type == 'LineString' and h.length > 3]
    busy = next((v for k, v in BUSY if k in p['name']), KIND.get(p['use'], 1)); total += graph(p['name'], busy, L) or 0
lines = lambda l: [(sh.LineString(list(zip(q[::2], q[1::2]))), 2.6, None) for q in l]
total += graph('Independence National Historical Park', 3, lines(json.load(open(os.path.join(H, 'independence.json')))))
# the Wissahickon: Forbidden Drive is busy, the trails are not
total += graph('Wissahickon', .35, [(sh.LineString(p), max(w, 1.2), 1.6 if k == 0 or n == 'Forbidden Drive' else .35) for L in (W['trails'], W['bridges']) for w, k, p, n in L if len(p) > 1])
z = zlib.compressobj(9, zlib.DEFLATED, -15); b = z.compress(json.dumps({'names': names, 'paths': paths}, separators=(',', ':'), ensure_ascii=False).encode()) + z.flush()
open(os.path.join(M, 'people.bin'), 'wb').write(b); print(len(names), 'parks', len(paths), 'paths', round(total / 1000), 'km', len(b) // 1024, 'KB')
for n in ('Rittenhouse Square', 'Logan Square', 'Clarence H Clark Park', 'Independence National Historical Park'): print(n, round(sum(sum(math.hypot(*q[5][i:i + 2]) for i in range(2, len(q[5]), 2)) for q in paths if names[q[0]] == n) / 10), 'm')
