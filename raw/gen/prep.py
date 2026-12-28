"""prep.py <data folder> <game folder>: turns the raw elevation and map tags into two small inputs for the in-browser baker (grade.html).
raw/ground0.bin  int16 centimetre-ish grid of real ground height in game units (x50), 1793 x 1793, 8 units apart, lightly smoothed
raw/tags.json    every railway, and every road bridge, tunnel, cutting and ramp, in game coordinates with its structure tags"""
import sys, json, math
import numpy as np
D, G = sys.argv[1], sys.argv[2]
KX = 111320 * math.cos(math.radians(39.9524)) * .3; KZ = 110990 * .3
P = lambda g: [v for q in g for v in (round((q['lon'] + 75.1636) * KX, 1), round(-(q['lat'] - 39.9524) * KZ, 1))]
# ---- elevation: metres -> game units at the same 0.3 scale as the map, so hills have their true slope
A = np.load(D + '/dem/dem.npy').astype(np.float64); A = np.where(np.isnan(A), 0, A); A = np.clip(A, -1.0, 260) * .3   # quarry pits and dry docks below the sea are filled
# the elevation server widens a request to square degrees, so every tile dem.py saved covers more north to south than was asked for (its GeoTIFF tags say so).
# Read each tile's rows from where they really are; without this the hills sit up to a mile away from their rivers and roads.
Q = 1344; k = KX / KZ; B = np.empty_like(A)
for t in range(0, A.shape[0], Q):
    y = (np.arange(Q) + .5 - Q / 2) * k + Q / 2 - .5; y0 = np.floor(y).astype(int); f = (y - y0)[:, None]; B[t:t + Q] = A[t + y0] * (1 - f) + A[t + y0 + 1] * f
A = B
# water before smoothing: hydro-flattened surfaces are exactly level in the source, keep them for the water table
def blur(a, s):
    r = int(3 * s + .5); k = np.exp(-.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    for ax in (0, 1):
        b = np.pad(a, [(r, r) if q == ax else (0, 0) for q in (0, 1)], mode='edge'); o = np.zeros_like(a)
        for i, w in enumerate(k): o += w * (b[i:i + a.shape[0], :] if ax == 0 else b[:, i:i + a.shape[1]])
        a = o
    return a
S = blur(A, 2.4)   # ~6.4 units (21 m): keeps river bluffs and railway cuttings, drops kerbs and noise
n = A.shape[0]; v = np.arange(1793) * 3 - .5   # vertex positions in pixel-centre coordinates
def samp(a):
    v0 = np.clip(np.floor(v).astype(int), 0, n - 2); f = np.clip(v - v0, 0, 1)
    r = a[v0] * (1 - f)[:, None] + a[v0 + 1] * f[:, None]; return r[:, v0] * (1 - f) + r[:, v0 + 1] * f
H = samp(S); (np.round(H * 50)).astype('<i2').tofile(G + '/raw/ground0.bin'); print('ground', H.min(), H.max(), H.shape)
M = samp(A); (np.round(M * 50)).astype('<i2').tofile(G + '/raw/ground1.bin')   # unsmoothed, for reading real water levels
# ---- tags
out = []; KEEP = ('bridge', 'tunnel', 'cutting', 'embankment', 'covered', 'layer')
def kind(t):
    no = lambda k: t.get(k, 'no') in ('no', '')
    if not no('tunnel') or t.get('covered') == 'yes' and int(float(t.get('layer', '0') or 0)) < 0: return 't'
    if not no('bridge'): return 'b'
    if not no('cutting'): return 'c'
    if not no('embankment'): return 'e'
    return ''
def lay(t):
    try: return int(float(t.get('layer', '0')))
    except ValueError: return 0
cnt = {}
def add(cls, e, always):
    t = e.get('tags', {}); k = kind(t); g = e.get('geometry')
    if not g or not (k or always or lay(t)): return
    cnt[cls + k] = cnt.get(cls + k, 0) + 1; out.append([cls, k, lay(t), t.get('name') or t.get('ref') or '', P(g), t.get('highway') or t.get('railway'), e['id']])
for e in json.load(open(D + '/osm/rail.json', encoding='utf8'))['elements']:
    if e['tags'].get('service') in ('yard', 'spur', 'siding') and kind(e['tags']) == '': continue
    add('rail', e, True)
seen = set()
for f in ('roads-major', 'res1', 'res2'):
    for e in json.load(open(G + f'/raw/{f}.json', encoding='utf8'))['elements']:
        if e['id'] in seen or e.get('type') != 'way': continue
        seen.add(e['id']); add('road', e, False)
for e in json.load(open(D + '/osm/resbr.json', encoding='utf8'))['elements']:
    if e['id'] not in seen: seen.add(e['id']); add('road', e, False)
for e in json.load(open(D + '/osm/links.json', encoding='utf8'))['elements']: add('link', e, True)
# ---- which tagged piece of track each game line really runs on
RID = {206539: 'P', 1808234: 'G', 7953595: 'L', 7953617: 'M', 10693789: 'B', 10702992: 'T1', 10703187: 'T2', 10696524: 'D1', 10696525: 'D2', 2629938: 'PAO', 1390118: 'NOR', 1388641: 'AIR', 1388638: 'CHE', 1390117: 'MED'}
ways = {e['id']: e for e in json.load(open(D + '/osm/rail.json', encoding='utf8'))['elements']}; LW = {}
for f in ('lines', 'transit2'):
    for e in json.load(open(G + f'/raw/{f}.json', encoding='utf8'))['elements']:
        if e['type'] != 'relation' or e['id'] not in RID: continue
        LW[RID[e['id']]] = [[kind(w['tags']), lay(w['tags']), P(w['geometry'])] for m in e['members'] if m['type'] == 'way' and 'platform' not in m.get('role', '') for w in [ways.get(m['ref'])] if w]
json.dump(LW, open(G + '/raw/linetags.json', 'w'), separators=(',', ':'))
json.dump(out, open(G + '/raw/tags.json', 'w', encoding='utf8'), separators=(',', ':'), ensure_ascii=False); print(cnt, len(out))
