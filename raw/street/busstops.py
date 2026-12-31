"""busstops.py: every SEPTA bus, trackless and street trolley stop inside the map, for js/bus-stops.js.

Run: python3 raw/street/busstops.py   (pip install pyarrow shapely)   ->   map/street/busstops.bin
raw/gtfs8.json (SEPTA's feed, one main pattern a direction) says where the stops are, what they are called and who
calls there. Overture Maps (OpenStreetMap) says which have a shelter, a bench, a bin and what their stop number is.
Positions are the feed's: the game finds the kerb itself, on the right of the way the bus is heading (the heading
here), so a moved road needs no new run.

Deflated JSON. routes: [id, label, look, end of direction 0, end of direction 1]; look 0 plain, 1 frequent, 2 express, 3 owl, 4 T, 5 G.
name, x, z (steps of half a metre from the stop before), h (heading in 3 degree steps, 0 = east, 30 = south),
f (1 shelter on record, 2 shelter by our rule, 4 bench, 8 bin, 16 street trolley only), no (stop number or 0), r: route index * 4 + direction * 2 + (1 where that route ends)."""
import collections as C, json, math, os, re, zlib
import pyarrow.compute as pc, pyarrow.dataset as ds, shapely as sh
from pyarrow import fs
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); K = .3; RELEASE = '2026-12-16.0'
FREQUENT = 270   # runs a direction over a weekday, a Saturday and a Sunday together: about every 15 minutes, 6 to 9
SHELTERS = 600   # the city's shelter contract; what the record lacks goes to its busiest stops
feed = json.load(open(os.path.join(ROOT, 'raw', 'gtfs8.json')))
city = {(a, b) for a, b in json.load(open(os.path.join(ROOT, 'map', 'index.json')))}
page = city | {(a, b) for a, b in json.load(open(os.path.join(ROOT, 'map', 'suburb', 'index.json')))['pages']}
LABEL = {'L1_OWL': 'L OWL', 'B1_OWL': 'B OWL', 'BLVDDIR': 'BLVD DIR', 'LUCYGO': 'LUCY GO', 'LUCYGR': 'LUCY GR', 'FOX_BUS': 'FOX BUS'}
# "- FS", "- MBNS", "- 2": which side of the corner, for the bus driver, and never on a sign
plain = lambda n: re.sub(r'\s+-\s*(FS|NS|MB|MBFS|MBNS|FSMB|NSMB|\d+|onsite|on-?site)$', '', n.strip(), flags=re.I).replace('Resevoir', 'Reservoir')
def end(n):
    n = plain(n)
    for a, b in ((r'^Frankford Transit Center.*', 'Frankford Transit Center'), (r'^69th St (TC|Transit Center).*', '69th Street Transit Center'), (r'^Olney Transit Center.*', 'Olney Transit Center'), (r'^(.*Transit C(ente)?r).*', r'\1'), (r'\s+-\s+.*$', ''), (r'\s+(Loop) L.*$', r' \1')): n = re.sub(a, b, n)
    return n
def heads(p, st):
    """the way the vehicle faces at each stop: stops laid on the line in order, as close to it as they go"""
    s = [0]
    for a, b in zip(p, p[1:]): s.append(s[-1] + math.dist(a, b))
    L = sh.LineString(p); cand = []
    for x, z in st:
        c = []
        for i in range(len(p) - 1):
            (a, b), (u, v) = p[i], p[i + 1]; l = s[i + 1] - s[i]
            if not l: continue
            f = max(0, min(1, ((x - a) * (u - a) + (z - b) * (v - b)) / l / l)); c.append((math.hypot(a + f * (u - a) - x, b + f * (v - b) - z), s[i] + f * l))
        m = min(c)[0]; cand.append([q for q in c if q[0] < m + 30])
    best = [(d * d, t, None) for d, t in cand[0]]; way = [best]
    for c in cand[1:]:
        old = sorted(range(len(best)), key=lambda i: best[i][1]); new = []; run = (1e12, None); order = sorted(c, key=lambda q: q[1]); k = 0
        for d, t in order:
            while k < len(old) and best[old[k]][1] <= t + .5:
                if best[old[k]][0] < run[0]: run = (best[old[k]][0], old[k])
                k += 1
            new.append((run[0] + d * d + (0 if run[1] is not None else 1e6), t, run[1]))
        best = new; way.append(best)
    i = min(range(len(best)), key=lambda i: best[i][0]); at = []
    for w in reversed(way): at.append(w[i][1]); i = w[i][2] if w[i][2] is not None else min(range(len(w)), key=lambda q: w[q][0])
    # an index picked in one row points into the row before it
    out = []
    for t, (x, z) in zip(reversed(at), st):
        a, b = L.interpolate(max(0, t - 7)), L.interpolate(min(s[-1], t + 7)); h = math.atan2(b.y - a.y, b.x - a.x); m = L.interpolate(t)
        out.append((h, -(x - m.x) * math.sin(h) + (z - m.y) * math.cos(h)))
    return out
routes = []; raw = C.defaultdict(list); side = C.Counter()
for rid, v in feed.items():
    if v['type'] not in ('0', '3', '11') or rid in ('D1', 'D2') or not any(d['trips'] for d in v['d'].values()): continue
    n = [v['d'][q]['trips'] for q in v['d'] if v['d'][q]['trips']]; look = 5 if rid[0] == 'G' and v['type'] == '0' else 4 if v['type'] == '0' else 3 if 'OWL' in rid else 2 if rid == 'BLVDDIR' else 1 if sum(n) / len(n) >= FREQUENT else 0
    routes.append([rid, LABEL.get(rid, v['n']), look, *(end(v['d'][q]['st'][-1][0]) if q in v['d'] and v['d'][q]['trips'] else '' for q in '01')])
    for q, d in v['d'].items():
        if not d['trips']: continue
        p = [(a / K, b / K) for a, b in zip(d['p'][::2], d['p'][1::2])]; st = [(x / K, z / K) for _, x, z in d['st']]
        for k, ((name, *_), (x, z), (h, off)) in enumerate(zip(d['st'], st, heads(p, st))):
            side['right' if off > 1 else 'left' if off < -1 else 'on the line'] += 1
            if (math.floor(x / 1024), math.floor(z / 1024)) in page: raw[name, round(x, 1), round(z, 1)].append((h, d['trips'], len(routes) - 1, int(q), k == len(st) - 1 and st[0] != st[-1]))
stops = []; grid = C.defaultdict(list); split = 0
for (name, x, z), c in sorted(raw.items(), key=lambda e: -sum(q[1] for q in e[1])):
    if name.startswith(('13th St Trolley', '15th St/City Hall', '19th St Trolley', '22nd St Trolley', '30th St Trolley', '33rd St Trolley', '36th St', '37th')) and all(routes[q[2]][2] > 3 for q in c): continue
    # vehicles that leave a stop opposite ways use both sides of the street
    way = []
    for q in sorted(c, key=lambda q: -q[1]):
        for w in way:
            if math.cos(w[0][0] - q[0]) > -.5: w.append(q); break
        else: way.append([q])
    split += len(way) - 1
    for w in way:
        h = math.atan2(sum(q[1] * math.sin(q[0]) for q in w), sum(q[1] * math.cos(q[0]) for q in w)); cell = (int(x // 10), int(z // 10))
        same = next((s for a in (-1, 0, 1) for b in (-1, 0, 1) for s in grid[cell[0] + a, cell[1] + b] if math.hypot(s['x'] - x, s['z'] - z) < 8 and math.cos(s['h'] - h) > .7), None)
        if not same: same = dict(name=plain(name), x=x, z=z, h=h, r={}, n=0, f=0, no=0); stops.append(same); grid[cell].append(same)
        for _, t, r, d, e in w: same['r'].setdefault((r, d), e); same['n'] += t
# ---- what people have mapped at the stops
F = pc.field; G = math.cos(math.radians(39.9524)) * 111320; BOX = (-75.62, 39.82, -74.93, 40.22)
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', request_timeout=60, **({'proxy_options': os.environ['HTTPS_PROXY']} if os.environ.get('HTTPS_PROXY') else {}))
where = (F('bbox', 'xmin') < BOX[2]) & (F('bbox', 'xmax') > BOX[0]) & (F('bbox', 'ymin') < BOX[3]) & (F('bbox', 'ymax') > BOX[1]) & F('class').isin(['bus_stop', 'platform', 'bench', 'waste_basket'])
osm = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme=base/type=infrastructure/', filesystem=s3, format='parquet').to_table(filter=where).to_pylist(); seen = C.Counter(); pairs = []; things = []
for r in osm:
    g = sh.from_wkb(r['geometry']).centroid; p = ((g.x + 75.1636) * G, (39.9524 - g.y) * 110990); t = dict(r['source_tags'] or [])
    if r['class'] in ('bench', 'waste_basket'): things.append((r['class'], p)); continue
    if r['class'] == 'platform' and (t.get('bus') != 'yes' and t.get('highway') != 'bus_stop' or t.get('railway')): continue
    for i, s in enumerate(stops):
        d = math.dist(p, (s['x'], s['z']))
        # the mapped point must not be across the street
        if d < 30 and -(p[0] - s['x']) * math.sin(s['h']) + (p[1] - s['z']) * math.cos(s['h']) > -7: pairs.append((d, i, len(seen), t))
    seen[id(r)] = 1
took = set()
for d, i, k, t in sorted(pairs, key=lambda q: q[:3]):
    if (k, 0) in took or (i, 1) in took: continue
    took |= {(k, 0), (i, 1)}; s = stops[i]; s['osm'] = 1
    if t.get('shelter') == 'yes' or t.get('covered') == 'yes': s['f'] |= 1
    if t.get('shelter') == 'no': s['bare'] = 1
    if t.get('bench') == 'yes': s['f'] |= 4
    if t.get('bin') == 'yes': s['f'] |= 8
    m = re.fullmatch(r'\d{1,5}', t.get('ref', '')); s['no'] = int(m[0]) if m else 0
for k, p in things:
    s = min((s for s in stops if abs(s['x'] - p[0]) < 7 and abs(s['z'] - p[1]) < 7), key=lambda s: math.dist(p, (s['x'], s['z'])), default=None)
    if s: s['f'] |= 4 if k == 'bench' else 8
inside = lambda s: (math.floor(s['x'] / 1024), math.floor(s['z'] / 1024)) in city
known = sum(s['f'] & 1 for s in stops if inside(s)); need = SHELTERS - known
for s in sorted((s for s in stops if inside(s) and not s['f'] & 1 and not s.get('bare') and any(routes[r][2] < 4 for r, _ in s['r'])), key=lambda s: -s['n'])[:need]: s['f'] |= 2; low = s['n']
for s in stops:
    if all(routes[r][2] > 3 for r, _ in s['r']): s['f'] |= 16
stops.sort(key=lambda s: (s['z'] // 128, s['x'], s['name'])); names = {}
def step(a): return [round(a[i] * 2) - (round(a[i - 1] * 2) if i else 0) for i in range(len(a))]
out = dict(routes=routes, names=(N := sorted({s['name'] for s in stops})), name=[N.index(s['name']) for s in stops], x=step([s['x'] for s in stops]), z=step([s['z'] for s in stops]), h=[round(math.degrees(s['h']) / 3) % 120 for s in stops],
           f=[s['f'] for s in stops], no=[s['no'] for s in stops], r=[[r * 4 + d * 2 + e for (r, d), e in sorted(s['r'].items(), key=lambda q: (routes[q[0][0]][2] not in (1, 4, 5), routes[q[0][0]][2] == 3))] for s in stops])
z = zlib.compressobj(9, 8, -15); b = z.compress(json.dumps(out, separators=(',', ':')).encode()) + z.flush(); open(os.path.join(ROOT, 'map', 'street', 'busstops.bin'), 'wb').write(b)
print(len(stops), 'stops,', sum(map(inside, stops)), 'in the city,', len(routes), 'routes,', len(b) // 1024, 'KB; the feed\'s point is', dict(side), 'of its line;', split, 'served both ways and split')
print('matched to a mapped stop', sum('osm' in s for s in stops), '; shelter on record', sum(s['f'] & 1 for s in stops), '(city', known, '), none on record', sum('bare' in s for s in stops), '; added by the rule', sum(s['f'] >> 1 & 1 for s in stops), 'from', low, 'runs up; bench', sum(s['f'] >> 2 & 1 for s in stops), 'bin', sum(s['f'] >> 3 & 1 for s in stops), 'number', sum(s['no'] > 0 for s in stops), 'trolley only', sum(s['f'] >> 4 & 1 for s in stops))
print('frequent:', *[r[1] for r in routes if r[2] == 1]); print(*[f'{r[1]}: {r[3]} / {r[4]}' for r in routes[:25]], sep='; ')
