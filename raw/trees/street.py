"""street.py: every tree of the city outside its parks, for js/city-trees.js. Writes map/trees/street/U_V.bin.

Run: python3 raw/trees/street.py <scratch folder>      (needs numpy, scipy, shapely 2; two minutes on four cores)
The scratch folder holds:
  tops/U_V.npy    trees found in the 2022 laser survey (raw/trees/lidar.py): x, z in the page, height, crown radius, wood
  wild.json       the part of the Wissahickon that js/wild.js plants
  landuse.json    industrial (3) and transport (5) land, from raw/trees/landuse.py
  inventory.json  optional: the City's own list, [x, z, name, trunk inches], from raw/trees/inventory.py
  crowns/U_V.npz  optional, for West Philadelphia and Center City: one tree a real crown (crowns.py), used instead of tops/
Run it again when streets or buildings move. The game drops a tree that still ends up on a road or a track.

A tree beside a street is put at the kerb, where the City plants them: the survey sees the top of the crown, which
leans over the roadway. Kinds come from the City's list where it has that street, else from the page's mix in plan.json."""
import collections as C, gzip, json, math, os, sys, zlib
import numpy as np, shapely as sh
from scipy.spatial import cKDTree
from multiprocessing import Pool
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..'); W = sys.argv[1]
KINDS = ['cherry', 'honeylocust', 'linden', 'zelkova', 'ginkgo', 'pear', 'plane', 'maple', 'oak', 'spruce', 'tulip', 'hemlock']   # map/parks/trees.bin without the bush
# Only cherries, plums, crabapples and redbuds bloom pink; other small trees get the pear's shape.
GENUS = {'ACER': 'maple', 'PLATANUS': 'plane', 'QUERCUS': 'oak', 'PYRUS': 'pear', 'TILIA': 'linden', 'ZELKOVA': 'zelkova', 'ULMUS': 'zelkova', 'CELTIS': 'zelkova', 'GINKGO': 'ginkgo', 'LIRIODENDRON': 'tulip', 'TSUGA': 'hemlock',
         **dict.fromkeys(('PRUNUS', 'MALUS', 'CERCIS'), 'cherry'), **dict.fromkeys(('GLEDITSIA', 'SOPHORA', 'STYPHNOLOBIUM', 'GYMNOCLADUS', 'ROBINIA', 'CLADRASTIS', 'MAACKIA', 'KOELREUTERIA', 'AILANTHUS'), 'honeylocust'), **dict.fromkeys(('PINUS', 'PICEA', 'JUNIPERUS', 'TAXODIUM', 'METASEQUOIA', 'THUJA', 'CEDRUS', 'ABIES'), 'spruce'),
         **dict.fromkeys(('SYRINGA', 'CRATAEGUS', 'AMELANCHIER', 'CORNUS', 'LAGERSTROEMIA', 'MAGNOLIA', 'CARPINUS', 'OSTRYA', 'BETULA', 'ILEX', 'MORUS'), 'pear'), **dict.fromkeys(('FAGUS', 'JUGLANS', 'CARYA', 'AESCULUS', 'CASTANEA'), 'oak')}
kind_of = lambda name: GENUS.get(((name or '').split() or [''])[0].upper(), 'maple')
WOOD = [('oak', .36), ('tulip', .2), ('maple', .34), ('hemlock', .04), ('linden', .06)]
GAP = .9        # trunk to kerb
SPACE = 3.2     # between two trunks on a street
read = lambda n: json.loads(zlib.decompress(open(os.path.join(ROOT, 'map', n + '.bin'), 'rb').read(), -15))
have = lambda n: os.path.exists(os.path.join(ROOT, 'map', n + '.bin'))
def poly(rings):
    g = sh.Polygon()
    for r in rings:
        if len(r) > 2: g = g.symmetric_difference(sh.make_valid(sh.Polygon(r)))
    return g
def flat(gs):
    """polygons only, one by one, for the search trees"""
    out = []
    for g in gs:
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type == 'Polygon' and q.area > .5: out.append(q)
    return out

def world():
    G = {}
    G['park'] = [poly(p['outline']) for p in json.load(gzip.open(os.path.join(ROOT, 'raw/parks/parks.json.gz'))) if p['outline']]
    p = os.path.join(W, 'wild.json'); w = json.load(open(p)) if os.path.exists(p) else []; G['park'] += [sh.make_valid(sh.Polygon(r)) for r in w]
    G['park'] = flat(G['park'])
    # Industry, the airport and the port terminals: another account builds there.
    G['works'] = flat(poly(r) for c, r in json.load(open(os.path.join(W, 'landuse.json'))) if c == 3 or r[0][0][1] > 6300)
    p = os.path.join(W, 'inventory.json'); G['list'] = np.array([[x, z, KINDS.index(kind_of(n)), min(t or 0, 60)] for x, z, n, t in json.load(open(p))]) if os.path.exists(p) else None
    if G['list'] is not None: G['tree'] = cKDTree(G['list'][:, :2])
    G['wet'] = flat(poly(p) for v in read('water').values() for p in v if p)
    G['city'] = flat([poly([[(r[i] / 10, r[i + 1] / 10) for i in range(0, len(r), 2)] for r in json.load(open(os.path.join(ROOT, 'map/suburb/index.json')))['line']])])   # js/suburb-trees.js plants past the line
    G['plan'] = json.load(open(os.path.join(HERE, 'plan.json'))); return G
if __name__ == '__main__': G = world()

def clear(tree, x, z, d=0):
    """which of the points are inside or within d of a shape"""
    out = np.zeros(len(x), bool)
    if tree is not None and len(x): out[np.unique(tree.query(sh.points(x, z), predicate='dwithin', distance=d)[0])] = True
    return out
def gap(tree, x, z):
    out = np.full(len(x), 99.)
    if tree is None or not len(x): return out
    (a, _), d = tree.query_nearest(sh.points(x, z), max_distance=40, return_distance=True, all_matches=False); out[a] = d; return out
def page(name):
    f = os.path.join(W, 'tops', name + '.npy'); U, V = map(int, name.split('_')); fine = os.path.exists(os.path.join(W, 'crowns', name + '.npz'))
    if fine: P, n0 = crowns(name, U, V)
    else:
        if not os.path.exists(f): return None
        P = np.load(f).astype(float); n0 = len(P); P[:, 0] += U * 1024; P[:, 1] += V * 1024; P = np.column_stack([P, np.full(n0, -1.)])
        if G['list'] is not None: P = join(P, U, V)
    box = (U * 1024 - 60, V * 1024 - 60, U * 1024 + 1084, V * 1024 + 1084); pave, build, over, walk = [], [], [], []
    hit = lambda pts: any(box[0] < p[0] < box[2] and box[1] < p[1] < box[3] for p in pts)
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            q = f'{U + a}_{V + b}'
            if not have(q): continue
            for t in read(q).values():
                pave += [poly(r) for r in t.get('pave') or [] if r and hit(r[0])]
                build += [sh.make_valid(sh.Polygon(r[1][0])) for r in t['b'] if hit(r[1][0])]
            if have('transit/' + q):
                for t in read('transit/' + q).values():
                    for w in t['way'] + t['main']:
                        if hit([(w[0][0], w[0][2])]): over.append(sh.LineString([(w[0][0], w[0][2]), (w[1][0], w[1][2])]).buffer(w[2] / 2 + 2))
                    for w in t['track']:
                        if hit([(w[0][0], w[0][2])]): over.append(sh.LineString([(w[0][0], w[0][2]), (w[1][0], w[1][2])]).buffer(5))
            if have('markings/' + q):
                for t in read('markings/' + q).values():
                    for x, z, dx, dz, l, w in t.get('walk') or []:
                        if hit([(x, z)]): walk.append(sh.LineString([(x - dx * l / 2, z - dz * l / 2), (x + dx * l / 2, z + dz * l / 2)]).buffer(w / 2 + .5))
    road = sh.unary_union(flat(pave)) if pave else sh.Polygon(); kerb = road.boundary; tree = lambda L: sh.STRtree(L) if len(L) else None
    # Straight pieces of the kerb, so that the nearest is found fast.
    seg = [s for l in getattr(kerb, 'geoms', [kerb]) if not l.is_empty for c in [sh.get_coordinates(l)] for s in sh.linestrings(np.stack([c[:-1], c[1:]], 1))]
    ROAD, KERB, BUILD, OVER, WET, WALK = tree(flat([road])), tree(seg), tree(flat(build)), tree(over), sh.STRtree(G['wet']), tree(walk)
    S = C.Counter(found=n0); x, z, h, r, wood, hint = P.T
    def keep(ok, why):
        nonlocal P, x, z, h, r, wood, hint
        S[why] += int((~ok).sum()); P = P[ok]; x, z, h, r, wood, hint = P.T
    keep(clear(sh.STRtree(G['city']), x, z), 'past the city line'); keep(~clear(sh.STRtree(G['park']), x, z), 'park'); roof = gap(BUILD, x, z)
    # Edges of buildings, light poles and wires can pass for a treetop.
    keep(~((hint < 0) & (roof < .1) | (hint < 0) & ((wood == 0) & (roof < 5) & (h > 25) | (r < 2) & (h > 15)) & (not fine) | (h < 3.5)), 'not a tree')
    if KERB is None: near = np.zeros(len(P), bool)
    else:
        d = gap(KERB, x, z); inside = clear(ROAD, x, z); near = inside | (d < 5)
        ok = ~(near & (hint < 0) & (r < 1.75) & (h > 6.5) & (not fine)) & ~(inside & (d > np.minimum(7 if fine else 4.5, r + .5))); near = near[ok]; d = d[ok]; inside = inside[ok]; keep(ok, 'pole, or over the road')
        # out to the kerb
        move = np.nonzero(inside | (d < GAP))[0]
        if len(move):
            p = sh.points(x[move], z[move]); (a, b) = KERB.query_nearest(p, all_matches=False); L = np.array(seg, object)[b]; q = sh.get_coordinates(sh.line_interpolate_point(L, sh.line_locate_point(L, p[a])))
            e = sh.get_coordinates(L).reshape(-1, 2, 2); t = e[:, 1] - e[:, 0]; t /= np.hypot(*t.T)[:, None] + 1e-9; n = np.stack([-t[:, 1], t[:, 0]], 1)
            n[sh.contains_xy(road, *(q + n * .15).T)] *= -1; P[move[a], :2] = q + n * GAP; x, z, h, r, wood, hint = P.T
    if not len(P): return None
    ok = ~clear(ROAD, x, z, GAP - .15) & (gap(BUILD, x, z) > .75) & ~clear(OVER, x, z) & ~clear(WET, x, z) & ~clear(WALK, x, z, .4)
    near = near[ok]; keep(ok, 'no room'); ok = near | ~clear(sh.STRtree(G['works']), x, z); near = near[ok]; keep(ok, 'port, airport or industry')
    # the bigger crown wins where two trunks would touch
    o = np.argsort(-r); ok = np.ones(len(P), bool); pts = sh.points(x, z)
    if len(P):
        A, B = sh.STRtree(pts).query(pts, predicate='dwithin', distance=3.8 if fine else SPACE); rank = np.empty(len(P), int); rank[o] = np.arange(len(P)); N = C.defaultdict(list)
        for i, j in zip(A, B):
            if i != j: N[i].append(j)
        for i in o:
            if ok[i]:
                for j in N[i]:
                    if rank[j] > rank[i] and (near[i] or near[j] or fine and wood[i] < .7): ok[j] = False
    near = near[ok]; keep(ok, 'too close'); r = np.minimum(r, np.maximum(1.3, gap(BUILD, x, z) + 1.5))
    rnd = np.random.default_rng((U + 99) * 1000 + V + 99); mix = G['plan'].get(name, {}).get('mix') or {'maple': .5, 'oak': .3, 'plane': .2}
    draw = lambda m, n: rnd.choice([KINDS.index(k) for k in m], n, p=np.array(list(m.values())) / sum(m.values()))
    kind = np.where(near, draw(mix, len(P)), draw({**mix, 'cherry': mix.get('cherry', 0) * .4}, len(P))); w = (wood > .7 if fine else wood > 0) & ~near; kind[w] = draw(dict(WOOD), w.sum())
    if G['list'] is not None:
        # an unlisted tree beside a street is mostly one of the kinds that street has
        k = G['tree'].query(P[:, :2], k=4, distance_upper_bound=70)[1]; k = k[np.arange(len(P)), rnd.integers(0, 4, len(P))]; m = (near | (fine & ~w)) & (k < len(G['list'])) & (rnd.random(len(P)) < np.where(near, .75, .5)); kind[m] = G['list'][k[m], 2]
        m = hint >= 0; kind[m] = hint[m]; S['kind from the list'] += int(m.sum())
    # a cherry is never a big tree, nor a plane a small one
    big = h > 11; kind[(kind == 0) & big & (hint < 0)] = 7
    if fine: kinds(kind, h, r, hint, near, rnd)
    S['street'] = int(near.sum()); S['other'] = int((~near).sum())
    return name, np.column_stack([x, z, h, r, kind, near]), S
def crowns(name, U, V):
    """The page's real crowns, each with its listed trunk and kind where the City has one, without unlisted shrubs."""
    a = np.load(os.path.join(W, 'crowns', name + '.npz')); T = a['t'].astype(float); T[:, 0] += U * 1024; T[:, 1] += V * 1024; n0 = len(T)
    L = G['list']; li = a['li']
    hint = np.full(n0, -1.); trunk = T[:, :2].copy(); taken = np.zeros(len(li), bool); r = T[:, 3]
    if len(li) and n0:
        Q = L[li]; d, k = cKDTree(T[:, :2]).query(Q[:, :2], k=min(6, n0), distance_upper_bound=9); d, k = d.reshape(len(li), -1), k.reshape(len(li), -1); c, e = np.nonzero(np.isfinite(d)); j = k[c, e]; g = d[c, e]
        ok = g < np.maximum(r[j] * .9, 2) + .8; c, j, g = c[ok], j[ok], g[ok]
        for i, t in sorted(zip(c, j), key=dict(zip(zip(c, j), g / (r[j] + 1.5))).get):
            if not taken[i] and hint[t] < 0: taken[i] = True; hint[t] = Q[i, 2]; trunk[t] = Q[i, :2]
    keep = (hint >= 0) | (T[:, 2] >= 5.5) & (r >= 1.45)
    P = np.column_stack([trunk, T[:, 2], r, T[:, 11], hint])[keep]
    # Listed, but no crown of its own: one grown into its neighbour. Where the survey saw no leaves there is no tree.
    m = np.nonzero(~taken)[0]; q = L[li[m]]; t = q[:, 3]; up = a['lh'][m]
    ok = (t > 0) & (up > 4) & (a['ln'][m] > 15); q, t, up = q[ok], t[ok], up[ok]; h = 3.6 + .42 * t.clip(0, 24); h = np.minimum(h, up)
    P = np.vstack([P, np.column_stack([q[:, :2], h, (.9 + .15 * t).clip(0, 4), 0 * t, q[:, 2]])]); return P, n0
def kinds(kind, h, r, hint, near, rnd):
    """For trees without a listed kind: what the height rules out."""
    K = {n: i for i, n in enumerate(KINDS)}; free = hint < 0; n = len(h)
    small = free & (h < 6.5) & ~near & (kind != K['spruce']); kind[small] = rnd.choice([K['cherry'], K['pear'], K['maple'], K['zelkova']], n, p=[.32, .38, .2, .1])[small]
    tall = free & (h > 19) & np.isin(kind, [K[k] for k in ('cherry', 'pear', 'honeylocust', 'zelkova', 'ginkgo', 'spruce')]); kind[tall] = rnd.choice([K['oak'], K['plane'], K['tulip'], K['maple']], n, p=[.4, .3, .1, .2])[tall]
def join(P, U, V):
    """The City's listed trees: each lends its kind to the treetop it belongs to; small ones the survey missed are added."""
    L = G['list']; m = (L[:, 0] >= U * 1024) & (L[:, 0] < U * 1024 + 1024) & (L[:, 1] >= V * 1024) & (L[:, 1] < V * 1024 + 1024); L = L[m]
    if not len(L): return P
    d, k = cKDTree(P[:, :2]).query(L[:, :2], k=4, distance_upper_bound=5); a, b = np.nonzero(np.isfinite(d)); o = np.argsort(d[a, b]); mine, top = set(), set()
    for i, j in zip(a[o], k[a[o], b[o]]):
        if i not in mine and j not in top: mine.add(i); top.add(j); P[j, 5] = L[i, 2]
    new = L[[i for i in range(len(L)) if i not in mine and 0 < L[i, 3] <= 12]]; t = new[:, 3]
    return np.vstack([P, np.column_stack([new[:, :2], 3.6 + .42 * t, 1 + .13 * t, 0 * t, new[:, 2]])])

if __name__ == '__main__':
    names = sorted({f[:-4] for d in ('tops', 'crowns') if os.path.isdir(os.path.join(W, d)) for f in os.listdir(os.path.join(W, d))}); only = sys.argv[2:]
    with Pool(4) as p: R = [q for q in p.imap_unordered(page, only or names) if q]
    S = sum((q[2] for q in R), C.Counter()); print(dict(S)); A = np.concatenate([q[1] for q in R]); print(C.Counter(KINDS[int(k)] for k in A[:, 4]).most_common())
    out = os.path.join(ROOT, 'map/trees/street'); os.makedirs(out, exist_ok=True); x, z, h, r, k, near = A.T; i = np.floor(x / 128).astype(int); j = np.floor(z / 128).astype(int); size = 0; done = []
    for u, v in sorted(set(zip((i >> 3).tolist(), (j >> 3).tolist()))):
        m = (i >> 3 == u) & (j >> 3 == v)
        if f'{u}_{v}' not in names and os.path.exists(os.path.join(out, f'{u}_{v}.bin')): continue   # a trunk moved over the edge of a page that was not packed
        cell = (j[m] & 7) * 8 + (i[m] & 7); o = np.argsort(cell, kind='stable'); q = lambda a, s: np.clip(np.round(a * s), 0, 255).astype(np.uint8)[o]
        body = np.column_stack([q(x[m] - i[m] * 128, 2), q(z[m] - j[m] * 128, 2), q(h[m], 4), q(r[m], 10), q(k[m], 1)])
        c = zlib.compressobj(9, zlib.DEFLATED, -15); b = c.compress(np.bincount(cell, minlength=64).astype('<u4').tobytes() + body.tobytes()) + c.flush()
        open(os.path.join(out, f'{u}_{v}.bin'), 'wb').write(b); size += len(b); done.append(f'{u}_{v}')
    json.dump(sorted(f[:-4] for f in os.listdir(out) if f.endswith('.bin')), open(os.path.join(out, 'index.json'), 'w'), separators=(',', ':')); print(len(done), 'pages', size, 'bytes,', len(A), 'trees')
