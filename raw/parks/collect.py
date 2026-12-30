"""collect.py: sorts the mapped detail into the city's parks and writes parks.json.gz, in map metres (x east, z south, City Hall at 0,0).

Run after fetch.py: python3 raw/parks/collect.py <scratch folder>   (needs shapely, pyarrow and parks.json from raw/trees/plan.py)"""
import collections as C, gzip, json, math, os, sys
import numpy as np, shapely as sh, pyarrow.parquet as pq
W = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); KX = 111320 * math.cos(math.radians(39.9524))
proj = lambda c: (c + [75.1636, -39.9524]) * [KX, -110990]   # as raw/rebuild/prepare.py
SKIP = {'land', 'park', 'crossing', 'bridge', 'power_line', 'minor_line', 'river', 'parking', 'parking_space', 'stop_position', 'platform', 'traffic_signals', 'recreation_ground', 'residential', 'protected', 'nature_reserve', 'manhole', 'utility_pole', 'power_pole', 'power_tower', 'national_park', 'street_cabinet', 'communication_pole', 'fire_hydrant', 'stop', 'give_way'}
KEEP_TAGS = ('artwork_type', 'artist_name', 'material', 'start_date', 'height', 'sport', 'backrest', 'direction', 'memorial', 'statue', 'information', 'surface', 'width', 'incline', 'step_count', 'species', 'leaf_type', 'fence_type')
def outline(p):
    g = sh.Polygon()
    for r in p.get('geometry', {}).get('rings', []): g = g.symmetric_difference(sh.make_valid(sh.Polygon(proj(np.array([c[:2] for c in r])))))
    return g
xy = lambda g: [[round(a, 1), round(b, 1)] for a, b in sh.get_coordinates(g)]

if __name__ == '__main__':
    P = json.load(open(os.path.join(W, 'parks.json'))); G = [outline(p) for p in P]; order = np.argsort([g.area for g in G]); tree = sh.STRtree([G[i] for i in order]); out = {}
    for i, p in enumerate(P): out[i] = {'id': p['attributes']['OBJECTID'], 'name': p['attributes']['PUBLIC_NAM'], 'use': p['attributes']['PPR_USE'], 'outline': [xy(h.exterior) for h in sh.get_parts(G[i].simplify(.3)) if h.geom_type == 'Polygon'], 'areas': [], 'lines': [], 'points': []}
    seen = set()
    for t in ('land_use', 'land', 'water', 'infrastructure', 'segment'):
        T = pq.read_table(os.path.join(W, f'ov_{t}.parquet')); g = sh.transform(sh.make_valid(sh.from_wkb(T['geometry'].to_numpy(zero_copy_only=False))), proj); a, b = tree.query(g, predicate='intersects'); home = {}
        for x, y in zip(a.tolist(), b.tolist()):  # a feature belongs to the smallest park it is mostly inside
            j = int(order[y]); L = g[x].area or g[x].length; c = sh.intersection(g[x], G[j]); f = (c.area or c.length) / L if L else 1
            if x not in home or f > home[x][1] + .2: home[x] = (j, f, c)
        rows = T.select(['subtype', 'class', 'names', 'source_tags' if t != 'segment' else 'road_surface']).to_pylist()
        for x, (j, f, c) in home.items():
            r = rows[x]; k = r['class']
            if k in SKIP: continue
            d = {'k': k}; tags = dict(r.get('source_tags') or []); n = (r.get('names') or {}).get('primary')
            if n: d['name'] = n
            d.update({q: tags[q] for q in KEEP_TAGS if q in tags}); s = r.get('road_surface')
            if s: d['surface'] = s[0]['value']
            for h in sh.get_parts(c):
                key = (k, h.wkb)
                if key in seen: continue
                seen.add(key)
                if h.geom_type == 'Polygon' and h.area > .3: h = h.simplify(.1); out[j]['areas'].append({**d, 'p': [xy(h.exterior)] + [xy(q) for q in h.interiors]})
                elif h.geom_type == 'LineString' and h.length > .3: out[j]['lines'].append({**d, 'p': xy(h.simplify(.1))})
                elif h.geom_type == 'Point': out[j]['points'].append({**d, 'p': xy(h)[0]})
    L = list(out.values()); f = os.path.join(HERE, 'parks.json.gz')
    with gzip.GzipFile(f, 'wb', mtime=0) as o: o.write(json.dumps(L, separators=(',', ':')).encode())
    n = C.Counter(); has = C.Counter(); km = 0
    for p in L:
        s = {d['k'] for q in ('areas', 'lines', 'points') for d in p[q]}; n.update(d['k'] for q in ('areas', 'lines', 'points') for d in p[q]); has.update(s)
        for d in p['lines']:
            if d['k'] in ('footway', 'path', 'steps', 'cycleway', 'track'): km += sh.LineString(d['p']).length / 1000
    print(len(L), 'parks', os.path.getsize(f) // 1024, 'KB; path km', round(km)); print(n.most_common(60)); print('parks that have:', {k: has[k] for k in ('footway', 'path', 'bench', 'street_lamp', 'playground', 'pitch', 'garden', 'grass', 'fountain', 'artwork', 'fence', 'tree', 'drinking_water', 'picnic_table')})
    print('parks with nothing mapped', sum(not (p['areas'] or p['lines'] or p['points']) for p in L))
    top = sorted(L, key=lambda p: -len(p['points']) - len(p['areas']) - len(p['lines']))[:12]; print([(p['name'], len(p['areas']), len(p['lines']), len(p['points'])) for p in top])
    r = next(p for p in L if p['name'] == 'Rittenhouse Square'); print('Rittenhouse', C.Counter(d['k'] for q in ('areas', 'lines', 'points') for d in r[q])); print([(d['k'], d.get('name'), d['p']) for d in r['points'] if d.get('name')])
