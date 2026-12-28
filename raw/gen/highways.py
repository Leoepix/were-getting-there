"""highways.py: one clean, smooth centreline for every expressway, from OpenStreetMap carriageways.
   In:  hw.json (road centrelines as the game had them: [index, name, class, points]), roads-major.json (OSM ways)
   Out: js/highways.js, read by buildRoads in city.js: new lines for the expressways, and the scraps they replace.
   python3 highways.py hw.json roads-major.json out.js"""
import json, math, sys
hw = {r[0]: r for r in json.load(open(sys.argv[1]))}
raw = json.load(open(sys.argv[2]))['elements']
G = lambda la, lo: ((lo + 75.1636) * 111320 * math.cos(math.radians(39.9524)) * .3, -(la - 39.9524) * 110990 * .3)
P = lambda i: [tuple(q) for q in hw[i][3]]
rev = lambda p: p[::-1]
dist = lambda a, b: math.hypot(a[0] - b[0], a[1] - b[1])

def resample(p, st=4.0):
    out = [p[0]]; acc = 0
    for a, b in zip(p, p[1:]):
        L = dist(a, b)
        if L < 1e-9: continue
        d = st - acc
        while d <= L:
            out.append((a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L)); d += st
        acc = L - (d - st)
    if dist(out[-1], p[-1]) > .4 * st: out.append(p[-1])
    else: out[-1] = p[-1]
    return out

def cut(p, a=0, b=None):
    q = resample(p, 2.0); n = len(q)
    return q[int(a / 2):(n if b is None else int(b / 2))]

def near(p, q):
    """arc length along p closest to the point q"""
    r = resample(p, 2.0); i = min(range(len(r)), key=lambda i: dist(r[i], q)); return i * 2, dist(r[i], q)

def bez(a, ta, b, tb, k=.38):
    L = dist(a, b) * k; c = (a[0] + ta[0] * L, a[1] + ta[1] * L); d = (b[0] - tb[0] * L, b[1] - tb[1] * L); o = []
    for i in range(1, 24):
        t = i / 24; u = 1 - t
        o.append(tuple(u**3 * a[j] + 3 * u*u*t * c[j] + 3 * u*t*t * d[j] + t**3 * b[j] for j in (0, 1)))
    return o

def tan(p, end, w=24):
    q = resample(p, 2.0); n = min(len(q) - 1, w // 2); a, b = (q[-1 - n], q[-1]) if end else (q[0], q[n])
    L = dist(a, b); return ((b[0] - a[0]) / L, (b[1] - a[1]) / L)

def join(*ps):
    """end to end, with a smooth bend over every gap"""
    o = list(ps[0])
    for p in ps[1:]:
        p = list(p)
        if dist(o[-1], p[0]) > 3: o += bez(o[-1], tan(o, 1), p[0], tan(p, 0))
        o += p
    return o

def to(p, q, end=1, back=40):
    """carry one end of p over to the point q, easing in from a little way back"""
    if not end: return rev(to(rev(p), q, 1, back))
    r = resample(p, 2.0); r = r[:max(2, len(r) - back // 2)]; a = r[-1]; ta = tan(r, 1); L = dist(a, q); tb = ((q[0] - a[0]) / L, (q[1] - a[1]) / L)
    return r + bez(a, ta, q, ((tb[0] + ta[0]) / 2, (tb[1] + ta[1]) / 2)) + [q]

# --- carriageways: every motorway piece as short directed segments, in a grid
grid = {}
for e in raw:
    if e['tags'].get('highway') not in ('motorway', 'trunk') or not e.get('geometry'): continue
    g = [G(p['lat'], p['lon']) for p in e['geometry']]; ow = e['tags'].get('oneway') == 'yes' or e['tags']['highway'] == 'motorway'
    for a, b in zip(g, g[1:]):
        L = dist(a, b)
        if L < .05: continue
        t = ((b[0] - a[0]) / L, (b[1] - a[1]) / L); n = max(1, int(L / 3))
        for i in range(n):
            x, z = a[0] + (b[0] - a[0]) * (i + .5) / n, a[1] + (b[1] - a[1]) * (i + .5) / n
            grid.setdefault((int(x // 10), int(z // 10)), []).append((x, z, t[0], t[1], ow))

def centre(p):
    r = resample(p, 4.0); n = len(r); off = [None] * n
    for i in range(n):
        a, b = r[max(0, i - 2)], r[min(n - 1, i + 2)]; L = dist(a, b) or 1; tx, tz = (b[0] - a[0]) / L, (b[1] - a[1]) / L; nx, nz = -tz, tx; best = [None, None]
        cx, cz = int(r[i][0] // 10), int(r[i][1] // 10)
        for u in range(cx - 2, cx + 3):
            for v in range(cz - 2, cz + 3):
                for x, z, sx, sz, ow in grid.get((u, v), ()):
                    dx, dz = x - r[i][0], z - r[i][1]; al = dx * tx + dz * tz; o = dx * nx + dz * nz; c = sx * tx + sz * tz
                    if abs(al) > 3 or abs(o) > 14 or abs(c) < .92 or not ow: continue
                    k = 0 if c > 0 else 1
                    if best[k] is None or abs(o) < abs(best[k]): best[k] = o
        if best[0] is not None and best[1] is not None: off[i] = (best[0] + best[1]) / 2
    # fill, then ease: no sample may jump sideways
    known = [i for i in range(n) if off[i] is not None]
    if not known: off = [0] * n
    else:
        for i in range(n):
            if off[i] is None:
                a = [k for k in known if k < i][-1:]; b = [k for k in known if k > i][:1]
                if a and b: off[i] = off[a[0]] + (off[b[0]] - off[a[0]]) * (i - a[0]) / (b[0] - a[0]) if b[0] - a[0] < 60 else 0
                else: off[i] = off[(a or b)[0]] if abs((a or b)[0] - i) < 30 else 0
    o = []
    for i in range(n):
        a, b = r[max(0, i - 2)], r[min(n - 1, i + 2)]; L = dist(a, b) or 1; nx, nz = -(b[1] - a[1]) / L, (b[0] - a[0]) / L; o.append((r[i][0] + nx * off[i], r[i][1] + nz * off[i]))
    return o

def smooth(p, it=60, pin=1):
    r = resample(p, 4.0); 
    for k in range(it):
        q = r[:]
        for i in range(1, len(r) - 1): q[i] = ((r[i - 1][0] + r[i][0] * 2 + r[i + 1][0]) / 4, (r[i - 1][1] + r[i][1] * 2 + r[i + 1][1]) / 4)
        r = q
    return resample(r, 6.0)

bfb = json.load(open(sys.argv[1].replace('hw.json', 'bfb.json')))
W, E = tuple(bfb[0]), tuple(bfb[-1]); wt = tan(bfb, 0); et = tan(bfb, 1)
R = {}; gone = [2, 3, 4, 5, 7, 10, 11, 15, 16, 18, 22, 23, 25, 26, 28, 30, 31]
C = {i: centre(P(i)) for i in range(33)}
# I-95: from Woodhaven Road down to the Blue Route
wood = C[19]; R[19] = wood
R[0] = join([wood[-1], (wood[-1][0] + tan(wood, 1)[0] * 6, wood[-1][1] + tan(wood, 1)[1] * 6)], C[0], C[31]); 
six = join(C[6], C[23]); s6 = six[0]; R[6] = six
R[0] = join(R[0], [s6, (s6[0] + tan(six, 0)[0] * 4, s6[1] + tan(six, 0)[1] * 4)])
# Schuylkill Expressway, over the Walt Whitman Bridge to the North-South Freeway
ns = join([E, (E[0] + et[0] * 4, E[1] + et[1] * 4)], cut(C[13], near(C[13], (1107, 93))[0] + 10), rev(C[26]), rev(C[25])); R[13] = ns
one = join(rev(C[28]), C[1]); a = near(ns, one[0]); q = resample(ns, 2.0)[int(a[0] / 2)]; R[1] = to(one, q, 0, 60)
# Vine Street Expressway, from the Ben Franklin Bridge to the Schuylkill
v = C[27]; k = near(v, C[30][-1])[0]; vine = join([W, (W[0] - wt[0] * 8, W[1] - wt[1] * 8)], cut(C[30], near(C[30], (392, -110))[0]), cut(v, k + 40)); a = near(R[1], vine[-1]); R[27] = to(vine, resample(R[1], 2.0)[int(a[0] / 2)], 1, 50)
# Admiral Wilson Boulevard, from the freeway to the circle
aw = join(rev(C[16]), C[32]); a = near(R[13], aw[0]); aw = to(aw, resample(R[13], 2.0)[int(a[0] / 2)], 0, 30); aw = to(aw, tuple(hw[67][3][-1]), 1, 20) if 67 in hw else aw; R[32] = aw
# Roosevelt Expressway: the Boulevard to the Schuylkill
r20 = C[20]; a = near(R[1], r20[-1]); print('RE to I-76', a); r20 = to(r20, resample(R[1], 2.0)[int(a[0] / 2)], 1, 50); r20 = to(r20, tuple(hw[33][3][0]), 0, 24) if 33 in hw else r20; R[20] = r20
R[21] = to(C[21], tuple(hw[59][3][0]), 1, 30)
r24 = join(rev(C[22]), C[24]); a = near(R[21], r24[-1]); print('422 to 202', a); R[24] = to(r24, resample(R[21], 2.0)[int(a[0] / 2)], 1, 40)
a = near(C[8], R[1][-1]); print('76 to turnpike', a); R[1] = to(R[1], resample(C[8], 2.0)[int(a[0] / 2)], 1, 50)
R[8] = C[8]; R[9] = C[9]; R[12] = C[12]; R[29] = C[29]
q9 = resample(R[9], 2.0); n42 = resample(R[13], 2.0); k = next(i for i in range(len(q9) // 2, len(q9)) if min(dist(q9[i], b) for b in n42) < 1.5); R[9] = q9[:k + 1]
R[14] = to(C[14], tuple(hw[94][3][-1]), 0, 24) if 94 in hw else C[14]
r17 = C[17]; r17 = to(r17, tuple(hw[92][3][0]), 0, 24) if 92 in hw else r17; r17 = to(r17, tuple(hw[61][3][0]), 1, 24) if 61 in hw else r17; R[17] = r17
out = {}
for i, p in R.items():
    s = smooth(p); L = sum(dist(a, b) for a, b in zip(s, s[1:])); turn = 0
    for a, b, c in zip(s, s[1:], s[2:]): turn = max(turn, abs((math.atan2(c[1] - b[1], c[0] - b[0]) - math.atan2(b[1] - a[1], b[0] - a[0]) + math.pi) % (2 * math.pi) - math.pi))
    print(i, hw[i][1], 'length %d' % L, 'sharpest bend %.1f deg' % math.degrees(turn)); f = [round(s[0][0] * 10), round(s[0][1] * 10)]; x, z = f
    for q in s[1:]: X, Z = round(q[0] * 10), round(q[1] * 10); f += [X - x, Z - z]; x, z = X, Z
    out[i] = f
open(sys.argv[3], 'w').write("/* highways.js: one smooth centreline per expressway, midway between the real carriageways (© OpenStreetMap contributors). Baked by raw/gen/highways.py */\n'use strict';\nconst HWY = " + json.dumps({'p': out, 'gone': gone}, separators=(',', ':')) + ";\n")
json.dump({str(i): smooth(p) for i, p in R.items()}, open(sys.argv[1].replace('hw.json', 'hw2.json'), 'w'))
