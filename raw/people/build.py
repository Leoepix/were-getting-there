#!/usr/bin/env python3
"""Turns a character sheet (front, side, back on a plain ground) into a walking model and adds it to js/people.js.
   python3 build.py            both people below
Each body part is a stack of level rings: widths come from the front view, depths from the side view, colours from the art itself.
L holds the few points a person has to read off the sheet, in pixels: centre lines, armpit, where the arm is cut from the body,
the hem of the top, the crotch, and the arm's edges in the side view (row, front edge, back edge)."""
import json, base64, io, os, re, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../js/people.js')
L = {
    'jameo': dict(h=1.82, split=(600, 920), cx=311, sx=765, bx=1225, neck=143, nk=(279, 341, 738, 806), hand=572, pit=302, cut=(240, 176, 224, 302), arm=8, hem=482, crotch=552, swing=12,
                  side=[(170, 772, 822), (200, 758, 836), (260, 754, 826), (350, 752, 819), (468, 748, 810), (478, 752, 796), (510, 741, 796), (556, 750, 786)]),
    'luca': dict(h=1.80, split=(600, 910), cx=301, sx=760, bx=1228, neck=166, nk=(269, 336, 736, 798), hand=572, pit=300, cut=(232, 190, 214, 300), arm=8, hem=462, crotch=540, swing=12,
                 side=[(180, 768, 815), (205, 754, 832), (284, 750, 826), (292, 757, 820), (345, 756, 818), (380, 760, 818), (455, 744, 788), (500, 727, 786), (552, 744, 776)]),
}
N = 24  # points round a ring

def mask(im, split):
    q = im.copy()
    for x in range(0, q.width, 24):
        for y in (0, 965):
            if q.getpixel((x, y)) != (255, 0, 255): ImageDraw.floodfill(q, (x, y), (255, 0, 255), thresh=26)
    m = np.any(np.array(q) != (255, 0, 255), 2); m[960:] = False; a = np.array(im).astype(int); g = np.median(a[5:15], (0, 1)); lit = (a.min(2) > g.max() + 5)
    for _ in range(10):  # peel the bright halo that sharpening left round the figure
        e = m & ~(np.roll(m, 1, 0) & np.roll(m, -1, 0) & np.roll(m, 1, 1) & np.roll(m, -1, 1)); m = m & ~(e & lit)
    out = []
    for a, b in zip((0,) + split, split + (im.width,)):
        v = np.zeros_like(m); v[:, a:b] = m[:, a:b]; rows = np.where(v.sum(1) > 6)[0]; cols = np.where(v.sum(0) > 3)[0]; out.append((v, rows[0], rows[-1], cols[0], cols[-1]))
    return out

def bleed(rgb, m):  # every ground pixel takes the colour of the figure closest to it
    a = rgb.astype(np.uint8).copy(); m = m.copy()
    for _ in range(3):  # drop the blended rim
        k = m.copy()
        for d, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): k &= np.roll(m, d, ax)
        m = k
    near = m.copy()
    for _ in range(7): near &= np.roll(near, 1, 0) & np.roll(near, -1, 0) & np.roll(near, 1, 1) & np.roll(near, -1, 1)
    halo = m & ~near & (a.min(2) > 135); halo[int(len(m) * .88):] = False  # ground that shows through at the rim, but not the shoes
    for d, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)): halo = halo | np.roll(halo, d, ax)
    m &= ~halo
    while not m.all():
        was = m.copy()
        for d, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1)):
            s = np.roll(was, d, ax); i = 0 if d == 1 else -1
            if ax == 0: s[i] = False
            else: s[:, i] = False
            g = s & ~m; a[g] = np.roll(a, d, ax)[g]; m |= g
    return a

def build(name):
    D = L[name]; im = Image.open(f'{HERE}/{name}.png').convert('RGB'); rgb = np.array(im); F, S, B = mask(im, D['split']); y0, y1 = F[1], F[2]; k = D['h'] / (y1 - y0)
    row = lambda V, y: int(np.clip(round(V[1] + (y - y0) / (y1 - y0) * (V[2] - V[1])), V[1], V[2]))
    def runs(V, y):
        r = np.where(V[0][row(V, y)])[0]; return r
    def ext(V, y, lo=-1, hi=1e9):
        r = runs(V, y); r = r[(r >= lo) & (r <= hi)]; return (r[0], r[-1]) if len(r) else None
    cx = D['cx']; ax, ay, bx_, by = D['cut']
    def cut(y): return (cx - np.interp(y, (ay, by), (ax, bx_)))  # half width of the body where the arm begins
    # atlas: the three views side by side
    pad = 10; box = [(V[3] - pad, V[1] - pad, V[4] + pad, V[2] + pad) for V in (F, S, B)]; W = [b[2] - b[0] for b in box]; tw = [round(1024 * w / sum(W)) for w in W]; tw[2] = 1024 - tw[0] - tw[1]; at = Image.new('RGB', (1024, 768)); ox = [0, tw[0], tw[0] + tw[1]]
    for V, b, w, o in zip((F, S, B), box, tw, ox): at.paste(Image.fromarray(bleed(rgb[b[1]:b[3], b[0]:b[2]], V[0][b[1]:b[3], b[0]:b[2]])).resize((w, 768), Image.LANCZOS), (o, 0))
    def uv(v, px, y):
        b = box[v]; q = row((F, S, B)[v], y); return (ox[v] + (np.clip(px, b[0] + 1, b[2] - 1) - b[0]) / (b[2] - b[0]) * tw[v]) / 1024, 1 - (q - b[1]) / (b[3] - b[1])
    X = lambda px: (px - cx) * k; Y = lambda y: (y1 - y) * k; Z = lambda px: (D['sx'] - px) * k
    P, NN, U, LB, I = [], [], [], [], []
    def stack(rings, limb, side=0, e=2.3, turn=None, calm=0):
        """rings: (row, x left, x right, z back, z front), top to bottom. side: 0 no side art, 1 both sides, 2 only the outer side of an arm. calm: passes of smoothing on the shading, so a face isn't striped by its own brow and lips"""
        t = np.arange(N) / N * 2 * np.pi - np.pi / 2 + np.pi / N * 0; c, s = np.cos(t), np.sin(t); sg = lambda v: np.sign(v) * np.abs(v) ** (2 / e)
        G = np.array([np.stack([(a + b) / 2 + (b - a) / 2 * sg(c), np.full(N, Y(y)), (f + g) / 2 + (g - f) / 2 * sg(s)], 1) for y, a, b, f, g in rings])
        dr = np.roll(G, -1, 1) - np.roll(G, 1, 1); dy = np.empty_like(G); dy[1:-1] = G[2:] - G[:-2]; dy[0] = G[1] - G[0]; dy[-1] = G[-1] - G[-2]; n = np.cross(dr, dy); n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9
        out = G - G.mean(1, keepdims=True); n *= np.sign((n * out).sum(2).mean()); src = G.copy()
        for _ in range(calm): q = np.pad(n, ((1, 1), (0, 0), (0, 0)), 'edge'); n = (q[:-2] + 2 * n + q[2:]) / 4; n /= np.linalg.norm(n, axis=2, keepdims=True) + 1e-9
        if turn:
            jx, jy, a = turn; ca, sa = np.cos(a), np.sin(a)
            for A, o in ((G, (jx, jy)), (n, (0, 0))): p, q = A[..., 0] - o[0], A[..., 1] - o[1]; A[..., 0], A[..., 1] = o[0] + p * ca - q * sa, o[1] + p * sa + q * ca
        ids = {}
        def vert(r, j, v):
            j %= N; key = (r, j, v)
            if key not in ids:
                ids[key] = len(P); x, y, z = src[r, j]; px = cx + x / k if v == 0 else D['sx'] - z / k if v == 1 else D['bx'] - x / k; P.append(G[r, j]); NN.append(n[r, j]); U.append(uv(v, px, rings[r][0])); LB.append(limb)
            return ids[key]
        def tri(a, b, c):
            m = np.cross(P[b] - P[a], P[c] - P[a]); I.extend((a, b, c) if m @ (NN[a] + NN[b] + NN[c]) >= 0 else (a, c, b))
        for j in range(N):
            m = t[j] + np.pi / N; ux, uz = np.cos(m), np.sin(m); v = 0 if uz > 0 else 2
            if side and abs(ux) > .78 and (side == 1 or ux * (rings[0][1] + rings[0][2]) > 0): v = 1
            for r in range(len(G) - 1):
                w = (0 if uz > 0 else 2) if v == 1 and limb in (1, 2) and rings[r][0] < D['hand'] else v; a, b, c_, d = vert(r, j, w), vert(r, j + 1, w), vert(r + 1, j + 1, w), vert(r + 1, j, w); tri(a, b, c_); tri(a, c_, d)
        for r, up in ((0, 1.), (len(G) - 1, -1.)):  # close both ends
            i = len(P); q = G[r].mean(0); P.append(q); NN.append(np.array([0, up, 0])); m = src[r].mean(0); U.append(uv(0, cx + m[0] / k, rings[r][0])); LB.append(limb)
            for j in range(N): a, b = vert(r, j, 0), vert(r, j + 1, 0); w = np.cross(P[a] - q, P[b] - q); I.extend((i, a, b) if w[1] * up > 0 else (i, b, a))
    def soft(R, n=1):
        R = np.array(R, float)
        for _ in range(n): Q = R.copy(); Q[1:-1, 1:] = (R[:-2, 1:] + 2 * R[1:-1, 1:] + R[2:, 1:]) / 4; R = Q
        return R
    def dome(R):  # round off a top
        a = R[0].copy(); m = (a[1] + a[2]) / 2; z = (a[3] + a[4]) / 2; a[0] -= 1; a[1:3] = m + (a[1:3] - m) * .55; a[3:] = z + (a[3:] - z) * .55; return np.vstack([a, R])
    # head and neck
    R = []
    for y in range(y0 + 2, D['neck'] + 22, 5):
        f, s = (ext(F, y), ext(S, y)) if y < D['neck'] - 3 else (D['nk'][:2], D['nk'][2:]); R.append([y, X(f[0]), X(f[1]), Z(s[1]), Z(s[0])])
    stack(dome(soft(R)), 0, 1, 2.15, calm=40)
    # body, from collar to hem
    R = []
    for y in range(D['neck'], D['hem'] + 1, 9):
        f, s = ext(F, y), ext(S, y); h = cut(y) if y < D['pit'] else 1e9
        if y >= D['pit']:
            r = runs(F, y); g = np.split(r, np.where(np.diff(r) > 3)[0] + 1); f = next((q[0], q[-1]) for q in g if q[0] <= cx <= q[-1])
        q = np.clip((y - D['neck']) / 40, 0, 1); s = (max(s[0], D['nk'][2] - 6) * (1 - q) + s[0] * q, s[1])  # leave the chin out of the collar
        R.append([y, X(max(f[0], cx - h)), X(min(f[1], cx + h)), Z(s[1]), Z(s[0])])
    stack(soft(R, 2), 0, 0, 2.5)
    # hips
    R = []
    for y in range(D['hem'] - 14, D['crotch'] + 1, 8):
        yy = max(y, D['hem'] + 14); r = runs(F, yy); g = np.split(r, np.where(np.diff(r) > 3)[0] + 1); q = [q for q in g if q[-1] > cx - 100 and q[0] < cx + 100 and len(q) > 20]; s = ext(S, yy); R.append([y, X(q[0][0]), X(q[-1][-1]), Z(s[1]), Z(s[0])])
    b = R[-1]; R.append([b[0] + 14, b[1] * .4, b[2] * .4, b[3] * .7, b[4] * .7]); stack(np.array(R), 0, 0, 2.6)
    # legs and shoes
    for sd in (-1, 1):
        R = []
        for y in list(range(D['hem'] + 18, y1 - 12, 11)) + [y1 - 8, y1 - 1]:
            r = runs(F, y); r = r[(r < cx - 2) if sd < 0 else (r > cx + 2)]; r = r[abs(r - cx) < 150]
            if y < D['crotch'] + 6: g = r
            else: g = max(np.split(r, np.where(np.diff(r) > 3)[0] + 1), key=len)
            s = ext(S, y); R.append([y, X(g[0]), X(g[-1]), Z(s[1]), Z(s[0])])
        stack(np.array(R), 1 if sd < 0 else 2, 1, 2.5)
    # arms and hands
    ys, za, zb = np.array(D['side']).T; jy = D['cut'][1] + 26
    for sd in (-1, 1):
        R = []
        for y in range(D['cut'][1] - 4, int(ys[-1]) + 4, 8):
            r = runs(F, y); u = (r - cx) * sd; h = cut(y) - np.interp(y, (D['cut'][1], D['pit']), (30, D['arm'])) if y < D['pit'] else None
            if h is None: q = np.split(np.sort(u), np.where(np.diff(np.sort(u)) > 3)[0] + 1); q = [g for g in q if g[0] > cut(D['pit']) - 14 and not (g[0] <= 0 <= g[-1])]; u = np.concatenate(q) if q else np.array([])
            else: u = u[u > h]
            if len(u) < 4: continue
            a, b = u.min(), u.max(); z = Z(np.interp(y, ys, zb)), Z(np.interp(y, ys, za)); R.append([y, *sorted((a * sd * k, b * sd * k)), *z])
        R = np.array(R); w = R[0]; stack(dome(R), 3 if sd < 0 else 4, 2, 2.2, turn=(sd * cut(jy) * k * 1.02, Y(jy), -sd * np.radians(D['swing'])))
    P, NN, U = np.array(P), np.array(NN), np.array(U); P[:, 1] -= P[:, 1].min(); buf = io.BytesIO(); at.save(buf, 'JPEG', quality=86); e64 = lambda a: base64.b64encode(a.tobytes()).decode()
    assert len(P) < 65536 and np.isfinite(P).all(); print(name, len(P), 'points', len(I) // 3, 'faces', 'x', P[:, 0].min().round(3), P[:, 0].max().round(3), 'z', P[:, 2].min().round(3), P[:, 2].max().round(3))
    return dict(p=e64(np.round(P * 10000).astype('<i2')), n=e64(np.round(NN * 127).astype('i1')), uv=e64(np.round(U * 65535).astype('<u2')), i=e64(np.array(I, '<u2')), l=e64(np.array(LB, 'u1')), hip=round(float(Y(D['crotch']) + .04), 3), sh=round(float(Y(jy)), 3), shz=round(float(Z((za[1] + zb[1]) / 2)), 3), t='data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode())

if __name__ == '__main__':
    s = open(OUT, encoding='utf8').read(); i = s.index('const PEOPLE = ') + 15; A, n = json.JSONDecoder().raw_decode(s[i:])
    for w in sys.argv[1:] or L: A[w] = build(w)
    open(OUT, 'w', encoding='utf8').write(s[:i] + json.dumps(A) + s[i + n:])
