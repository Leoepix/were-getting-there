"""plan.py: rough tree counts and species per area, from a 1 in 15 sample of the city's tree inventory.

Run: python3 raw/trees/plan.py <scratch folder>   (needs shapely; the city's data is downloaded into the folder once)
Writes plan.json (every 1024 m map page) and rittenhouse.json (one test park) next to this file. The game doesn't read them yet."""
import json, math, os, sys, urllib.request, urllib.parse, collections as C
import numpy as np, shapely as sh
B = 'https://mapservices.pasda.psu.edu/server/rest/services/pasda/CityPhillyParks/MapServer/'
HERE = os.path.dirname(os.path.abspath(__file__)); W = sys.argv[1]
EVERY = 15
# share of the real tree count to plant: full where people gather, thin elsewhere
BUSY, QUIET, PARK, SQUARE = 1.0, .4, .4, .7
ZONES = {'Center City': (-1350, -1100, 2050, 1500), 'University City': (-3700, -700, -1650, 1000)}  # x0, z0, x1, z1 in map metres
KX = 111320 * math.cos(math.radians(39.9524)); pr = lambda lon, lat: ((lon + 75.1636) * KX, (39.9524 - lat) * 110990)  # as raw/rebuild/prepare.py
KIND = {'ACER': 'maple', 'PLATANUS': 'plane', 'PRUNUS': 'cherry', 'QUERCUS': 'oak', 'PYRUS': 'pear', 'GLEDITSIA': 'honeylocust', 'SOPHORA': 'honeylocust', 'GYMNOCLADUS': 'honeylocust', 'TILIA': 'linden',
        'ZELKOVA': 'zelkova', 'ULMUS': 'zelkova', 'CELTIS': 'zelkova', 'GINKGO': 'ginkgo', 'PINUS': 'spruce', 'PICEA': 'spruce', 'TSUGA': 'spruce', 'ILEX': 'pear', 'MALUS': 'cherry', 'CERCIS': 'cherry', 'CRATAEGUS': 'cherry',
        'AMELANCHIER': 'cherry', 'SYRINGA': 'cherry', 'LAGERSTROEMIA': 'cherry', 'MAGNOLIA': 'cherry', 'CORNUS': 'cherry'}  # small flowering trees share the cherry's shape
SIZE = {'maple': 12, 'plane': 16, 'cherry': 7, 'oak': 17, 'pear': 10, 'honeylocust': 13, 'linden': 14, 'zelkova': 13, 'ginkgo': 13, 'spruce': 12}
kind = lambda name: KIND.get(((name or '').split() or [''])[0].upper(), 'maple')

def q(layer, **k):
    k = {'f': 'json', 'outSR': 4326, 'outFields': '*', **k}; j = json.load(urllib.request.urlopen(B + f'{layer}/query', urllib.parse.urlencode(k).encode(), timeout=60))
    if 'error' in j: raise SystemExit(j['error'])
    return j['features']
def saved(name, get):
    p = os.path.join(W, name)
    if not os.path.exists(p): json.dump(get(), open(p, 'w'))
    return json.load(open(p))
def pages(layer, size, **k):
    out = []
    while 1:
        r = q(layer, orderByFields='OBJECTID', resultOffset=len(out), resultRecordCount=size, **k); out += r
        if len(r) < size: return out

if __name__ == '__main__':
    S = saved('sample.json', lambda: [f['attributes'] for f in pages(11, 1000, where=f'MOD(OBJECTID,{EVERY})=0', returnGeometry='false')])
    P = saved('parks.json', lambda: pages(5, 250, where='1=1')); G, M = [], []
    for p in P:
        g = sh.Polygon()
        for r in p.get('geometry', {}).get('rings', []): g = g.symmetric_difference(sh.make_valid(sh.Polygon([pr(*c[:2]) for c in r])))
        G.append(g); M.append(p['attributes'])
    S = [a for a in S if a['LOC_X'] and -75.3 < a['LOC_X'] < -74.9]; xy = np.array([pr(a['LOC_X'], a['LOC_Y']) for a in S]); a, b = sh.STRtree(G).query(sh.points(xy), predicate='within')
    park = dict(zip(a.tolist(), b.tolist())); busy = lambda x, z: any(x0 <= x < x1 and z0 <= z < z1 for x0, z0, x1, z1 in ZONES.values()); cells = C.defaultdict(lambda: [0, 0, C.Counter()]); keep = []
    for i, ((x, z), t) in enumerate(zip(xy, S)):
        c = cells[int(x // 1024), int(z // 1024)]; sq = i in park and M[park[i]]['PPR_USE'] in ('SQUARE_PLAZA', 'GREENWAY_PARKWAY')
        f = SQUARE if sq else PARK if i in park else QUIET
        if busy(x, z): f = max(f, SQUARE if i in park else BUSY)
        keep.append(f); c[i in park] += EVERY * f; c[2][kind(t['TREE_NAME'])] += 1
    out = {f'{u}_{v}': {'street': round(s), 'park': round(p), 'mix': {k: round(n / sum(m.values()), 2) for k, n in m.most_common(6)}} for (u, v), (s, p, m) in sorted(cells.items())}
    json.dump(out, open(os.path.join(HERE, 'plan.json'), 'w'), separators=(',', ':')); keep = np.array(keep)
    print('trees planned', round(keep.sum() * EVERY), 'of about', len(S) * EVERY, 'in', len(out), 'pages,', os.path.getsize(os.path.join(HERE, 'plan.json')), 'bytes')
    best = max(((r2, (keep[np.hypot(*(xy - c).T) < r2].sum() * EVERY)) for c in xy[::4] for r2 in (250,)), key=lambda t: t[1]); print('busiest 250 m circle, estimated trees', round(best[1]))
    for r in (60, 250, 800):
        n = [keep[np.hypot(*(xy - c).T) < r].sum() * EVERY for c in xy if -1350 < c[0] < 2050 and -1100 < c[1] < 1500]; print('Center City, within', r, 'm: mean', round(np.mean(n)), 'max', round(max(n)))

    R = saved('ritt.json', lambda: [f['attributes'] for f in pages(11, 1000, where='1=1', geometry='-75.1735,39.9478,-75.1700,39.9512', geometryType='esriGeometryEnvelope', inSR=4326, spatialRel='esriSpatialRelIntersects', returnGeometry='false')])
    g = next(g for g, m in zip(G, M) if m['PUBLIC_NAM'] == 'Rittenhouse Square'); T = [(pr(t['LOC_X'], t['LOC_Y']), t) for t in R]; T = [(p, t) for p, t in T if g.contains(sh.Point(p))]; n = len(T); T.sort(key=lambda t: -(t[1]['TREE_DBH'] or 0)); chosen = []
    for gap in (6, 4, 2.5):  # biggest trunks first, spaced out so crowns don't pile up
        for p, t in T:
            if len(chosen) < n * SQUARE and all(math.dist(p, c[:2]) >= gap for c in chosen): k = kind(t['TREE_NAME']); chosen.append((round(p[0], 1), round(p[1], 1), k, round(SIZE[k] * min(1.15, max(.6, .6 + (t['TREE_DBH'] or 8) / 45)), 1)))
    json.dump({'outline': [[round(v, 1) for v in c] for c in g.simplify(.3).exterior.coords] if g.geom_type == 'Polygon' else [[round(v, 1) for v in c] for c in max(g.geoms, key=lambda h: h.area).simplify(.3).exterior.coords], 'trees': chosen}, open(os.path.join(HERE, 'rittenhouse.json'), 'w'), separators=(',', ':'))
    print('Rittenhouse Square', len(chosen), 'of', n, C.Counter(c[2] for c in chosen))
