"""landmarks.py: the shapes of the Wissahickon's statues and rocks, as map/parks/landmarks.bin for js/wild-landmarks.js, and raw/parks/landmarks.json, the ground that must stay free of trees.

Run: python3 raw/parks/landmarks.py   (pip install numpy scipy scikit-image fast-simplification)
Every shape is a sum of rounded limbs or layered stone, turned into a mesh here, so the game only places it. Sizes are in SOURCES.md. Heights are relative to the map's own ground at each place."""
import os, json, math, zlib
import numpy as np
from scipy import ndimage as nd
from skimage.measure import marching_cubes
import fast_simplification as fs
HERE = os.path.dirname(os.path.abspath(__file__)); MAP = os.path.join(HERE, '..', '..', 'map'); pages = {}
def ground(x, z):
    """The map's 4 m ground, read the way js/rebuild.js reads it."""
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); out = np.zeros(x.shape)
    for k, (a, b) in enumerate(zip(x.ravel(), z.ravel())):
        i, j = math.floor(a / 128), math.floor(b / 128); n = f'{math.floor(i / 8)}_{math.floor(j / 8)}'
        if n not in pages: pages[n] = json.loads(zlib.decompress(open(os.path.join(MAP, n + '.bin'), 'rb').read(), -15))
        h = pages[n][str(i * 4096 + j)]['h']; u, v = a / 4 - i * 32, b / 4 - j * 32; p = int(u) + 33 * int(v); s, t = u % 1, v % 1
        out.ravel()[k] = (h[p] * (1 - s - t) + h[p + 1] * s + h[p + 33] * t if s + t <= 1 else h[p + 34] * (s + t - 1) + h[p + 1] * (1 - t) + h[p + 33] * (1 - s)) / 100
    return out

# ---------- limbs: distance to rounded shapes, joined smoothly ----------
def limb(P, a, b, r, s=None):
    a, b = np.array(a, float), np.array(b, float); d = b - a; t = np.clip(((P - a) @ d) / max(d @ d, 1e-9), 0, 1)
    return np.linalg.norm(P - a - t[..., None] * d, axis=-1) - (r + ((r if s is None else s) - r) * t)
def ball(P, c, r):
    r = np.array(r, float); q = (P - np.array(c, float)) / r; return (np.linalg.norm(q, axis=-1) - 1) * r.min()
def slab(P, c, h, r=.02):
    q = np.abs(P - np.array(c, float)) - np.array(h, float) + r; return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
def join(a, b, k=.05):
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def carve(a, b, k=.03): return -join(-a, b, k)
def field(lo, hi, step): return np.stack(np.meshgrid(*[np.arange(a, b + step, step) for a, b in zip(lo, hi)], indexing='ij'), -1)
def surface(D, lo, step, faces, k=1):
    D = np.pad(D, 1, constant_values=1.); v, f, _, _ = marching_cubes(D.astype(np.float32), 0, spacing=(step,) * 3); v = (v + np.array(lo) - step) * k
    if len(f) > faces: v, f = fs.simplify(v.astype(np.float32), f.astype(np.int32), 1 - faces / len(f))
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    if (np.einsum('ij,ij->i', a, np.cross(b, c))).sum() < 0: f = f[:, ::-1]
    return np.asarray(v, float), np.asarray(f)

# ---------- Teedyuscung: a kneeling lookout shading the eyes, x the figure's left, z forward ----------
def teedyuscung():
    lo, st = (-.62, 0, -.45), .0125; P = field(lo, (.62, 1.6, .85), st)
    hipR, hipL, neck, head = (-.11, .36, .0), (.11, .34, -.02), (0, 1.02, .1), np.array((-.02, 1.21, .19))
    D = join(ball(P, (0, .36, -.03), (.2, .16, .16)), limb(P, (0, .45, 0), (0, .8, .06), .15, .185), .08)          # hips, waist to ribs
    D = join(D, ball(P, (0, .86, .09), (.235, .15, .145)), .06)
    for s in (-1, 1): D = join(D, ball(P, (.085 * s, .87, .18), (.09, .07, .05)), .03)                             # chest
    D = join(D, limb(P, (-.17, .95, .06), (.17, .95, .06), .065), .05); D = join(D, limb(P, neck, head + (0, -.05, -.02), .075, .068), .04)
    # right knee up in front of the body, foot flat; left leg folded under, knee out to the side
    kR, aR = (-.05, .69, .43), (-.12, .1, .33)
    for a, b, r, s in ((hipR, kR, .125, .088), (kR, aR, .088, .054), ((-.12, .05, .29), (-.13, .04, .52), .05, .035)): D = join(D, limb(P, a, b, r, s), .035)
    D = join(D, limb(P, (-.06, .5, .37), (-.1, .3, .3), .062, .055), .04)
    kL, aL = (.36, .27, .38), (.2, .08, -.1)
    for a, b, r, s in ((hipL, kL, .13, .092), (kL, aL, .088, .055), (aL, (.18, .05, -.3), .045, .035)): D = join(D, limb(P, a, b, r, s), .035)
    # right arm lifted, hand at the brow; left forearm lying across the raised knee
    for a, b, r, s in (((-.2, .95, .06), (-.45, 1.07, .2), .08, .06), ((-.45, 1.07, .2), (-.15, 1.28, .315), .062, .04), ((-.15, 1.28, .315), (.03, 1.285, .315), .038, .027),
                       ((.2, .95, .06), (.27, .7, .3), .08, .06), ((.27, .7, .3), (-.03, .79, .48), .062, .042), ((-.03, .79, .48), (-.15, .78, .53), .044, .028)): D = join(D, limb(P, a, b, r, s), .025)
    # face
    F = ball(P, head, (.078, .108, .095)); F = join(F, limb(P, head + (0, .02, .088), head + (0, -.02, .108), .013, .02), .012); F = join(F, limb(P, head + (-.04, .032, .083), head + (.04, .032, .083), .016), .012)
    F = join(F, ball(P, head + (0, -.09, .062), (.04, .028, .035)), .02); F = join(F, limb(P, head + (-.022, -.055, .088), head + (.022, -.055, .088), .01), .01)
    for s in (-1, 1): F = carve(F, ball(P, head + (.032 * s, .008, .098), (.02, .012, .018)), .008)
    D = join(D, F, .02)
    # feathered bonnet: a band, feathers swept back over the crown, a trail down each side
    B = limb(P, head + (-.07, .065, .03), head + (.07, .065, .03), .032)
    for i in range(15):
        a = math.radians(-105 + 15 * i); s, c = math.sin(a), math.cos(a); p = head + (.075 * s, .055 + .035 * c, .02 - .03 * abs(s)); q = head + (.135 * s, .06 + .115 * c, -.11 - .05 * abs(s)); B = join(B, limb(P, p, q, .021, .016), .006)
    for s in (-1, 1):
        for i in range(9):
            y = 1.2 - i * .075; c = np.array((s * (.115 + .012 * i), y, .1 - .012 * i)); B = join(B, limb(P, c, c + (s * .055, -.085, -.035), .032, .02), .008)
    D = join(D, B, .012); D = join(D, limb(P, (-.07, .3, .2), (.02, .12, .24), .06, .05), .03)                      # cloth between the legs
    # the rough stone the figure is cut from
    n = nd.gaussian_filter(np.random.default_rng(5).normal(size=P.shape[:3]), 7); n /= n.std()
    D = join(D, slab(P, (.02, .03, .12), (.36, .09, .42), .07) + .02 * n, .04)
    return surface(D, lo, st, 9000, 2.93)       # 1.42 of these units to 4.2 m

# ---------- Toleration: a man in a Quaker's broad hat and long coat ----------
def toleration():
    # From photographs: arms folded in front of the waist, left foot forward, coat open below the
    # waist, a stump behind the right leg, curled hair and a low hat with its brim turned up all round.
    lo, st = (-.46, 0, -.4), .0115; P = field(lo, (.46, 1.84, .46), st); w = P[..., 1]
    D = slab(P, (0, .035, .02), (.27, .035, .27), .012)
    for hip, knee, ankle, toe in (((-.08, .84, 0), (-.095, .5, -.02), (-.1, .13, -.07), (-.155, .085, .09)), ((.08, .84, .02), (.085, .5, .13), (.075, .13, .12), (.105, .08, .3))):
        D = join(D, limb(P, hip, knee, .098, .074), .02); D = join(D, limb(P, knee, np.array(ankle) * .55 + np.array(knee) * .45 + (0, 0, -.012), .064, .066), .012)
        D = join(D, limb(P, np.array(ankle) * .55 + np.array(knee) * .45 + (0, 0, -.012), ankle, .064, .043), .02); D = join(D, limb(P, ankle, toe, .05, .038), .02)
        D = join(D, limb(P, np.array(knee) + (0, -.035, 0), np.array(knee) + (0, .01, 0), .079), .006); D = join(D, slab(P, np.array(toe) * .6 + np.array(ankle) * .4 + (0, .035, 0), (.036, .014, .022), .008), .006)
    D = join(D, limb(P, (-.13, .03, -.13), (-.12, .56, -.12), .1, .075), .02)                                         # stump
    r = np.interp(w, [.46, .7, .98, 1.1, 1.36, 1.46], [.275, .235, .168, .17, .205, .1]); cz = np.interp(w, [.46, .98], [-.035, 0]); e = np.sqrt((P[..., 0] / 1.08) ** 2 + ((P[..., 2] - cz) / .84) ** 2)
    a = np.arctan2(P[..., 2], P[..., 0]); fold = .011 * np.cos(a * 9 + 1) * np.clip((.95 - w) / .4, 0, 1); hem = .46 + .03 * np.cos(a * 2)
    coat = np.maximum((e - r - fold) * .8, np.maximum(hem - w, w - 1.47)); hollow = np.maximum((e - r + .03) * .8, w - .9); coat = carve(coat, hollow, .01)
    front = np.maximum(np.maximum(np.abs(P[..., 0] - .02) - np.interp(w, [.44, .7, .97, 1.02, 1.4], [.15, .11, .05, .014, .03]), .04 - P[..., 2]), w - 1.42); D = join(D, carve(coat, front, .01), .008)
    D = join(D, np.maximum(np.maximum((np.sqrt((P[..., 0] / 1.08) ** 2 + (P[..., 2] / .84) ** 2) - np.minimum(r, .185) + .022) * .8, .8 - w), w - 1.44), .008)     # waistcoat and breeches
    for i in range(6): D = join(D, ball(P, (.05, 1.0 + .07 * i, .84 * np.interp(1.0 + .07 * i, [.98, 1.1, 1.36], [.168, .17, .205]) + .002), (.013, .013, .01)), .004)
    for s in (-1, 1):                                                                                                 # pocket flaps
        q = np.stack([P[..., 2] - .01, w - .84 - .05 * np.cos((P[..., 2]) * 30) * .15], -1); D = join(D, np.maximum(np.maximum(np.abs(q[..., 0]) - .085, np.abs(q[..., 1]) - .035), np.abs(np.abs(P[..., 0]) - 1.08 * (r + .004)) - .02) + np.where(P[..., 0] * s > 0, 0, 9), .004)
        D = join(D, limb(P, (.195 * s, 1.36, -.01), (.255 * s, 1.1, -.015), .073, .064), .03)
    for a, b, h in (((-.255, 1.09, -.01), (.03, 1.08, .215), (.1, 1.07, .225)), ((.255, 1.1, -.01), (-.035, 1.14, .255), (-.11, 1.12, .25))):   # the left arm lies over the right
        D = join(D, limb(P, a, b, .062, .05), .01); a, b, h = map(np.array, (a, b, h)); D = join(D, limb(P, b * .82 + a * .18, b, .06), .005); D = join(D, limb(P, b, h, .036, .028), .006)
        for k in range(3): D = join(D, limb(P, h + (0, .018 * (k - 1), 0), h + (np.sign(h[0]) * .04, .016 * (k - 1) - .012, -.008), .012), .004)
    head = np.array((-.012, 1.62, .035)); D = join(D, limb(P, (0, 1.42, .0), (-.008, 1.56, .02), .07, .06), .02); D = join(D, slab(P, (0, 1.42, .125), (.04, .07, .022), .02), .015)
    c, n = np.cos(.35), np.sin(.35); q = P - head; Q = np.stack([q[..., 0] * c + q[..., 2] * n, q[..., 1], -q[..., 0] * n + q[..., 2] * c], -1)      # the head looks to its right
    F = ball(Q, (0, 0, 0), (.078, .105, .092)); F = join(F, limb(Q, (0, .02, .086), (0, -.022, .106), .012, .019), .012); F = join(F, ball(Q, (0, -.088, .06), (.04, .028, .034)), .02)
    F = join(F, limb(Q, (-.022, -.055, .085), (.022, -.055, .085), .009), .01)
    for s in (-1, 1):
        F = carve(F, ball(Q, (.031 * s, .006, .095), (.019, .011, .017)), .008)
        for i in range(9): t = i * 1.9; F = join(F, ball(Q, (s * (.085 + .012 * np.cos(t)), .02 - .021 * i, -.02 + .022 * np.sin(t)), .03), .008)
    F = join(F, limb(Q, (0, .02, -.05), (0, -.15, -.06), .072, .07), .02)
    q = Q - (0, .055, -.008); R = np.hypot(q[..., 0], q[..., 2]); up = .045 * np.clip((R - .1) / .075, 0, 1.3) ** 2
    F = join(F, np.maximum(R - .172, np.abs(q[..., 1] - up) - .012) * .8, .006); F = join(F, ball(q, (0, .012, 0), (.1, .085, .104)) , .01)
    D = join(D, F, .012)
    return surface(D, lo, st, 9000, 2.9 / 1.79)

# ---------- outcrops of schist: tilted layers, each standing out a little more or less ----------
def outcrop(name, at, face, W, back, out, low, high, top, front, seed, faces, tilt=.22, cut=None, step=.2, apron=1., bored=False):
    """u runs along the rock face, v out of it, y up from the ground at `at`."""
    f = np.array(face, float) / np.hypot(*face); e = np.array((f[1], -f[0])); lo = (-W, low, -back); P = field(lo, (W, high, out), step); u, y, v = P[..., 0], P[..., 1], P[..., 2]
    G0 = float(ground(*at)); U, V = P[:, 0, :, 0], P[:, 0, :, 2]; G = ground(at[0] + U * e[0] + V * f[0], at[1] + U * e[1] + V * f[1]) - G0
    r = np.random.default_rng(seed); noise = lambda s, a: (lambda n: a * n / n.std())(nd.gaussian_filter(r.normal(size=P.shape[:3]), s / step, mode='nearest'))
    big, mid, small = noise(1.5, .3), noise(.6, .13), noise(.25, .05); s = y + tilt * u + .16 * v + big * .5; edge = np.cumsum(r.uniform(.5, 1.5, 60)) - 25; k = np.clip(np.searchsorted(edge, s), 1, 59); push = r.uniform(-.45, .4, 60)[k]
    crack = np.minimum(s - edge[k - 1], edge[k] - s); join_ = np.abs(((u + .35 * y + 1.7 * k) / 2.6 + .3 * big) % 1 - .5) * 2.6
    d = np.maximum(v - front(u, y) - push - big, y - top(u, v) - mid) + mid * .6 + small + .22 * np.exp(-(crack / .13) ** 2) + .16 * np.exp(-(join_ / .12) ** 2)
    d = np.maximum(d, (np.abs(u) + .25 * np.maximum(v, 0) - W + 1.6 + .8 * big - push) * .8 + small)
    # broken stone on the slope round it, so the rock grows out of the hill
    skirt = apron * np.clip(1.15 - np.sqrt((u / (W - .8)) ** 2 + ((v - out * .35) / (out * .6)) ** 2) * (1 + .12 * big), -4, .45) * 2.2; g = G[:, None, :]
    d = np.minimum(d, np.maximum((y - g - skirt * (1 + 1.3 * push) - mid - .3 * big) * .7 + small + .14 * np.exp(-(join_ / .12) ** 2), y - top(u, v) - mid))
    inner = (np.abs(u) < 2.4) & (v < 1.5) if bored else np.zeros(u.shape, bool)
    if cut is not None: d = np.maximum(d, -cut(u, y, v, small, mid))
    keep = inner | (y > np.minimum(g, top(U, V)[:, None, :]) - 1.2); d = np.where(keep, d, np.maximum(d, .5))
    vv, ff = surface(d, lo, step, 10 ** 9); gx = ground(at[0] + vv[:, 0] * e[0] + vv[:, 2] * f[0], at[1] + vv[:, 0] * e[1] + vv[:, 2] * f[1]) - G0
    ff = ff[((vv[ff][..., 1] > gx[ff] - .7) | bored & (np.abs(vv[ff][..., 0]) < 1.9) & (vv[ff][..., 2] < 1.5) & (vv[ff][..., 2] > -7) & (vv[ff][..., 1] > -.6) & (vv[ff][..., 1] < 2.6)).any(1)]; vv, ff = fs.simplify(vv.astype(np.float32), ff.astype(np.int32), max(0, 1 - faces / len(ff)))
    # what the player stands on: the highest stone over each half metre, where it stands above the ground
    n = round(.4 / step); H = np.where(d < 0, y, -99).max(1); H = nd.maximum_filter(H, 1)[::n, ::n]; g = G[::n, ::n]; H = np.where(H > g + .06, H, -99)
    print(name, 'ground', round(G0, 1), 'faces', len(ff), 'top', round(float(H.max()), 1)); return vv, ff, dict(at=at, u=e.tolist(), f=f.tolist(), g=round(G0, 2), grid=[-W, -back, step * n, *H.shape], h=[int(round(q * 100)) for q in H.ravel()])
ramp = lambda x, a, b, p, q: p + (q - p) * np.clip((x - a) / (b - a), 0, 1)
def smooth(v, f):
    n = np.zeros_like(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3): np.add.at(n, f[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def pack(v, f, extra=None, unit=200, normals=True):
    used = np.unique(f); m = np.zeros(len(v), int); m[used] = np.arange(len(used)); v, f = v[used], m[f]
    d = dict(k=unit, p=np.round(v * unit).astype(int).ravel().tolist(), i=np.diff(f.ravel(), prepend=0).tolist())
    if normals: d['n'] = np.round(smooth(v, f) * 100).astype(int).ravel().tolist()
    return {**d, **(extra or {})}
if __name__ == '__main__':
    out = {}
    v, f = teedyuscung(); out['teedyuscung'] = pack(v, f); print('Teedyuscung', len(f), 'size', np.round(np.ptp(v, axis=0), 2))
    v, f = toleration(); out['toleration'] = pack(v, f); print('Toleration', len(f), 'size', np.round(np.ptp(v, axis=0), 2))
    # Council Rock: a double ledge with a dark gap between the two beds and a hollow at its foot
    hollow = lambda u, y, v, small, mid: np.minimum(np.sqrt(((u - 2.2) / 2.) ** 2 + ((y + 7.2) / 2.1) ** 2 + ((v - 4.6) / 2.6) ** 2) - 1 + mid, np.maximum(np.abs(y + 3.6 + .22 * u) - .22, 1.5 - v))
    out['council'] = pack(*(lambda v, f, e: (v, f, e))(*outcrop('Council Rock', (-4841.3, -12855.8), (-.8, .6), 9.5, 4.5, 8, -11, 2.2, lambda u, v: .75 - .035 * u ** 2 - .05 * np.maximum(v, 0) ** 2, lambda u, y: 3.4 - .02 * u ** 2 + ramp(y, -3.6, 0, .9, -.9), 3, 5200, cut=hollow)), unit=100, normals=False)
    out['rinker'] = pack(*outcrop("Mom Rinker's Rock", (-3085.4, -9187.7), (-1, .12), 11, 5, 9, -14, 2, lambda u, v: .55 - .012 * u ** 2 - .03 * np.maximum(v - 1, 0) ** 2 - .05 * np.maximum(-v - 1.5, 0) ** 2, lambda u, y: 3.6 - .012 * u ** 2 + ramp(y, -9, 0, 2.2, -.4), 8, 5200, tilt=-.18), unit=100, normals=False)
    # Gorgas Cave: a prospector's tunnel, about 20 ft into a 20 ft outcrop
    bore = lambda u, y, v, small, mid: np.maximum(np.maximum(np.sqrt((u / ramp(v, -6, 0, .72, .95)) ** 2 + (np.maximum(y - .85, 0) / ramp(v, -6, 0, .95, 1.2)) ** 2) - 1 + small, -.35 - y), -6.1 - v)
    out['gorgas'] = pack(*outcrop('Gorgas Cave', (-4212.4, -10108.6), (-.574, .819), 8, 8, 3.4, -3, 7.4, lambda u, v: 5.9 - .03 * u ** 2 + .12 * np.maximum(-v, 0), lambda u, y: .4 - .02 * u ** 2 + ramp(y, 0, 6, .3, -.9), 14, 5600, cut=bore, apron=.8, bored=True), unit=100, normals=False)
    z = zlib.compressobj(9, zlib.DEFLATED, -15); b = z.compress(json.dumps(out, separators=(',', ':')).encode()) + z.flush(); open(os.path.join(MAP, 'parks', 'landmarks.bin'), 'wb').write(b); print(len(b) // 1024, 'KB')
    def ring(at, face, u0, u1, v0, v1): f = np.array(face) / np.hypot(*face); e = np.array((f[1], -f[0])); return [[round(at[0] + a * e[0] + b * f[0], 1), round(at[1] + a * e[1] + b * f[1], 1)] for a, b in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))]
    clear = [dict(name='Teedyuscung on Council Rock', ring=ring((-4841.3, -12855.8), (-.8, .6), -10, 10, -5, 14)), dict(name="Toleration on Mom Rinker's Rock", ring=ring((-3085.4, -9187.7), (-1, .12), -10, 10, -6, 13)), dict(name='Gorgas Cave', ring=ring((-4212.4, -10108.6), (-.574, .819), -7, 7, -7, 8))]
    json.dump(clear, open(os.path.join(HERE, 'landmarks.json'), 'w'), indent=1)
