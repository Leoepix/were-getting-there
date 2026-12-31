"""pack.py: packs the city's poles, junction controls and block numbers for js/street-place.js.

Run after `poles.py <scratch> all`: python3 raw/street/pack.py <scratch>   (needs shapely)
Nothing here says where a thing finally stands. A page only holds the recorded spots; the game puts each one beside
the road it has at that moment, so this never has to be run again because a road moved.

map/street/poles/<page>.bin, deflated: 64 counts (uint32, tile row * 8 + column), then five bytes a pole:
x and z in the tile (uint16, quarter metres) and its kind (the order of KINDS, kept in js/street-place.js too).
map/street/junctions.bin, deflated JSON: signal, allway, plain = node ids as steps, mast = signal nodes with mast arms;
hundred and grade = block number / 100 and street class by street id, the order of map/network.bin."""
import json, math, os, sys, zlib, collections as C
from multiprocessing import Pool
import shapely as sh
W = sys.argv[1]; MAP = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'map')
read = lambda n: json.loads(zlib.decompress(open(os.path.join(MAP, n + '.bin'), 'rb').read(), -15))
def save(n, b): z = zlib.compressobj(9, 8, -15); q = z.compress(b) + z.flush(); open(os.path.join(MAP, 'street', n + '.bin'), 'wb').write(q); return len(q)
KINDS = ['wood', 'woodlight', 'alley', 'cobra', 'twin', 'posttop', 'acorn', 'c13', 'c20', 'd30', 'map', 'trolley', 'box']
def kind(p):
    t, n = p.get('type', ''), p.get('nlumin') or 0
    if t == 'WP': return 'woodlight' if n else 'wood'
    if t == 'AEL': return 'alley'
    if t in ('SLFT', 'SLAT', 'AAPT'): return 'twin'
    if t in ('SLA', 'SLF', 'PDT') or t == 'PVT' and n: return 'cobra'
    if t in ('PTA', 'PTC', 'PTF', 'FLP', 'MLP', 'PKY'): return 'posttop'
    if t in ('CCP', 'CCR', 'CHP', 'CTP') and n: return 'acorn'
    return {'C13': 'c13', 'C20': 'c20', 'D30': 'd30', 'MAP': 'map', 'MAPT': 'map', 'AAMP': 'map', 'TP': 'trolley', 'TCB': 'box'}.get(t)
city = json.load(open(os.path.join(W, 'city.json'))); street = read('network')['street']
pages = C.defaultdict(list); note = C.Counter()
for p in city['poles']:
    k = kind(p)
    if k: pages[math.floor(p['x'] / 1024), math.floor(p['z'] / 1024)].append((p['x'], p['z'], k))
def page(job):
    (a, b), P = job; note = C.Counter()
    try: tiles = read(f'{a}_{b}')
    except FileNotFoundError: note['off the map'] += len(P); return None, 0, note
    U = sh.union_all([sh.Polygon(q[0], q[1:]).buffer(0) for t in tiles.values() for q in t.get('pave') or []]); edge = U.boundary or sh.Point(1e9, 1e9); sh.prepare(U)
    near = sh.STRtree(sh.get_parts(edge)); parts = near.geometries; walls = sh.STRtree([sh.Polygon(q[1][0]).buffer(0) for t in tiles.values() for q in t['b']]); T = [[] for _ in range(64)]; seen = set()
    for x, z, k in P:
        g = sh.Point(x, z); d = g.distance(parts[near.nearest(g)])
        # a pole on private land or down a park path has no kerb to follow
        if k != 'alley' and d > (6 if U.contains(g) else 4): note[k + ' away from a kerb'] += 1; continue
        if k == 'alley' and (U.contains(g) or len(walls.query(g, 'within'))): note['alley in a road or a wall'] += 1; continue
        u, v = x - a * 1024, z - b * 1024; i, j = min(7, int(u // 128)), min(7, int(v // 128)); q = (min(511, round((u - i * 128) * 4)), min(511, round((v - j * 128) * 4)))
        if (i, j, q[0] // 3, q[1] // 3) in seen: note['twice'] += 1; continue
        seen.add((i, j, q[0] // 3, q[1] // 3)); T[j * 8 + i].append((*q, KINDS.index(k))); note[k] += 1
    if not any(T): return None, 0, note
    return f'{a}_{b}', save(f'poles/{a}_{b}', b''.join(len(t).to_bytes(4, 'little') for t in T) + b''.join(x.to_bytes(2, 'little') + z.to_bytes(2, 'little') + bytes([k]) for t in T for x, z, k in sorted(t))), note
os.makedirs(os.path.join(MAP, 'street', 'poles'), exist_ok=True); size = 0; index = []
with Pool(4) as pool:
    for name, n, c in pool.imap(page, sorted(pages.items())): note += c; size += n; index += [name] if name else []
json.dump(index, open(os.path.join(MAP, 'street', 'poles', 'index.json'), 'w'), separators=(',', ':'))
mast = C.defaultdict(int); cell = C.defaultdict(list); at = {}
for r in street: at[r[2]] = r[6][0]; at[r[3]] = r[6][-1]
for p in city['poles']:
    if kind(p) == 'map': cell[int(p['x'] // 30), int(p['z'] // 30)].append((p['x'], p['z']))
out = {'signal': [], 'allway': [], 'plain': []}
for c in city['controls']:
    n = c.get('node_id'); s = {'Signalized': 'signal', 'All Way': 'allway', 'Conventional': 'plain'}.get(c.get('stoptype'))
    if n not in at or not s or math.dist(at[n], (c['x'], c['z'])) > 60: note['junction not in our network'] += 1; continue
    out[s].append(n)
    if s == 'signal':
        i, j = int(c['x'] // 30), int(c['z'] // 30); mast[n] = sum(math.hypot(x - c['x'], z - c['z']) < 28 for a in (-1, 0, 1) for b in (-1, 0, 1) for x, z in cell[i + a, j + b])
steps = lambda l: [b - a for a, b in zip([0] + sorted(set(l)), sorted(set(l)))]
J = {k: steps(v) for k, v in out.items()}; J['mast'] = steps([n for n, c in mast.items() if c])
row = {(b['fnode_'], b['tnode_']): b for b in city['blocks'] if 'fnode_' in b}; H = [0] * (max(r[0] for r in street) + 1); G = H[:]
for r in street:
    b = row.get((r[2], r[3]), {}); h = [v for v in (b.get('l_hundred'), b.get('r_hundred')) if v]
    H[r[0]] = min(h) // 100 if h else 0; G[r[0]] = int(b.get('class') or 0)
J.update(hundred=H, grade=G); size += save('junctions', json.dumps(J, separators=(',', ':')).encode())
print({k: len(v) for k, v in J.items()}, 'streets with a block number', sum(map(bool, H))); print(round(size / 1024), 'KB in', len(index), 'pages'); print(*sorted(note.items()), sep='\n')
