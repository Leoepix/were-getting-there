"""sculpt.py - soft bodies for the two people of the med spa. A figure is a list of rounded shapes that melt into each other (a distance field);
the surface is taken from that at a few millimetres, cleaned up and thinned out in Blender, and every point gets a colour and up to four bones.
Blender is z-up and figures face -y; the game is y-up and faces +z."""
import bpy, math
import numpy as np
from mathutils.kdtree import KDTree
from mathutils import Vector, Matrix
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
A = lambda *v: np.array(v, np.float32)
hexc = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
_r = np.random.default_rng(7); _N = _r.random((32, 32, 32), np.float32)
def noise(p, f):
    return map_coordinates(_N, ((np.asarray(p) + 9.3) * f).T % 32, order=1, mode='grid-wrap') * 2 - 1
def fbm(p, f, n=4): return sum(noise(p + i * 1.7, f * 2 ** i) / 2 ** i for i in range(n)) / 1.6
def sstep(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(c, d, t): return c + (d - c) * np.asarray(t)[..., None]

class Part:
    def __init__(s, kind, bone, col, k=.02, sub=False, **o): s.kind, s.bone, s.col, s.k, s.sub = kind, bone, hexc(col) if isinstance(col, str) else col, k, sub; s.__dict__.update(o)
    def d(s, p):
        if s.kind == 'cap':
            a, b = s.a, s.b; ab = b - a; q = p - a; t = np.clip(q @ ab / float(ab @ ab), 0, 1); w = q - t[..., None] * ab
            if s.flat is not None: w = w / s.flat
            return np.sqrt((w * w).sum(-1)) - (s.r0 + (s.r1 - s.r0) * t)
        q = p - s.c
        if s.rot is not None: q = q @ s.rot
        if s.kind == 'ell': k0 = np.sqrt(((q / s.r) ** 2).sum(-1)); k1 = np.sqrt(((q / (s.r * s.r)) ** 2).sum(-1)); return np.where(k0 < .05, -s.r.min(), k0 * (k0 - 1) / np.maximum(k1, 1e-6))
        if s.kind == 'box': e = np.abs(q) - s.r + s.e; return np.sqrt((np.maximum(e, 0) ** 2).sum(-1)) + np.minimum(e.max(-1), 0) - s.e
        if s.kind == 'tor': u = np.sqrt((q[..., 0] / s.r[0]) ** 2 + (q[..., 1] / s.r[1]) ** 2); return np.sqrt(((u - 1) * min(s.r[0], s.r[1])) ** 2 + q[..., 2] ** 2) - s.e
    def box(s):
        if s.kind == 'cap': m = max(s.r0, s.r1) * (1 if s.flat is None else max(1, float(max(s.flat)))); return np.minimum(s.a, s.b) - m, np.maximum(s.a, s.b) + m
        m = float(max(s.r[:2] if s.kind == 'tor' else s.r)) * (1.75 if s.kind == 'box' else 1) + (s.e if s.kind == 'tor' else 0); return s.c - m, s.c + m

def eul(rx=0, ry=0, rz=0): return np.array((Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X')), np.float32)
class Sculpt:
    def __init__(s, bones): s.p = []; s.bones = bones; s.at = A(0, 0, 0)
    def cap(s, bone, col, a, b, r0, r1=None, k=.02, flat=None, **o): s.p.append(Part('cap', bone, col, k, a=A(*a) + s.at, b=A(*b) + s.at, r0=r0, r1=r0 if r1 is None else r1, flat=None if flat is None else A(*flat), **o)); return s
    def ell(s, bone, col, c, r, k=.02, rot=None, **o): s.p.append(Part('ell', bone, col, k, c=A(*c) + s.at, r=A(*r), rot=None if rot is None else eul(*rot), **o)); return s
    def bx(s, bone, col, c, r, e=.01, k=.01, rot=None, **o): s.p.append(Part('box', bone, col, k, c=A(*c) + s.at, r=A(*r), e=e, rot=None if rot is None else eul(*rot), **o)); return s
    def tor(s, bone, col, c, r, e, k=.01, rot=None, **o): s.p.append(Part('tor', bone, col, k, c=A(*c) + s.at, r=A(*r, 1), e=e, rot=None if rot is None else eul(*rot), **o)); return s
    def field(s, p):
        d = np.full(p.shape[:-1], 9, np.float32)
        for q in s.p:
            e = q.d(p); k = q.k
            if q.sub: h = np.clip(.5 - .5 * (d + e) / k, 0, 1); d = d + (-e - d) * h + k * h * (1 - h)
            else: h = np.clip(.5 + .5 * (d - e) / k, 0, 1); d = d + (e - d) * h - k * h * (1 - h)
        return d
    def grid(s, vox):
        B = [q.box() for q in s.p if not q.sub]; lo = np.min([b[0] for b in B], 0) - .03; hi = np.max([b[1] for b in B], 0) + .03; n = np.ceil((hi - lo) / vox).astype(int) + 1; D = np.full(n, 9, np.float32); ax = [lo[i] + np.arange(n[i], dtype=np.float32) * vox for i in range(3)]
        for q in s.p:
            b0, b1 = q.box(); m = q.k + .035; i0 = np.clip(np.floor((b0 - m - lo) / vox).astype(int), 0, n); i1 = np.clip(np.ceil((b1 + m - lo) / vox).astype(int) + 1, 0, n)
            if (i1 <= i0).any(): continue
            S = tuple(slice(a, b) for a, b in zip(i0, i1)); G = np.stack(np.meshgrid(*[ax[i][S[i]] for i in range(3)], indexing='ij'), -1); e = q.d(G).astype(np.float32); d = D[S]; k = q.k
            if q.sub: h = np.clip(.5 - .5 * (d + e) / k, 0, 1); D[S] = d + (-e - d) * h + k * h * (1 - h)
            else: h = np.clip(.5 + .5 * (d - e) / k, 0, 1); D[S] = d + (e - d) * h - k * h * (1 - h)
        return D, lo
    def grad(s, p, h=.004): return norm(np.stack([s.field(p + np.eye(3, dtype=np.float32)[i] * h) - s.field(p - np.eye(3, dtype=np.float32)[i] * h) for i in range(3)], -1))
    def snap(s, p, d):
        """the point where a ray from p along d meets the figure, and the way the surface faces there"""
        p = A(*p) + s.at; d = norm(A(*d)[None])[0]
        for _ in range(90):
            e = float(s.field(p[None])[0])
            if e < .0006: break
            p = p + d * e * .8
        return p, s.grad(p[None])[0]
    def skinw(s, v, tau):
        P = [q for q in s.p if not q.sub]; E = np.stack([q.d(v) for q in P], 1); E -= E.min(1, keepdims=True); W = np.exp(-E / tau); B = np.zeros((len(v), len(s.bones)), np.float32)
        for i, q in enumerate(P): B[:, s.bones.index(q.bone)] += W[:, i] / 1.
        return B / B.sum(1, keepdims=True)
    def colour(s, v, tau):
        P = [q for q in s.p if not q.sub and q.col is not None]; E = np.stack([q.d(v) for q in P], 1); E -= E.min(1, keepdims=True); W = np.exp(-E / tau); W /= W.sum(1, keepdims=True); return W @ np.stack([q.col for q in P])
    def build(s, name, vox, tris, disp=None, paint=None, tau=.02, ctau=.0035, limit=None):
        D, lo = s.grid(vox); v, f, _, _ = marching_cubes(D, 0, spacing=(vox,) * 3); v = (v + lo).astype(np.float32); n = s.grad(v, vox); w = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); f = f[:, ::-1] if (w * n[f[:, 0]]).sum() < 0 else f
        if disp: v = v + n * disp(v, n)[:, None]
        me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        for p in me.polygons: p.use_smooth = True
        m = o.modifiers.new('sm', 'SMOOTH'); m.factor = .35; m.iterations = 1; full = ev(o); hv = np.empty(len(full.vertices) * 3, np.float32); full.vertices.foreach_get('co', hv); hn = np.empty_like(hv); full.vertices.foreach_get('normal', hn); hv = hv.reshape(-1, 3); hn = hn.reshape(-1, 3)
        kd = KDTree(len(hv))
        for i, c in enumerate(hv): kd.insert(c, i)
        kd.balance(); m = o.modifiers.new('dec', 'DECIMATE'); m.ratio = min(1, tris / len(f)); m.use_collapse_triangulate = True; low = ev(o); low.calc_loop_triangles(); V = np.array([q.co for q in low.vertices], np.float32); I = np.array([t.vertices for t in low.loop_triangles], np.int64)
        a, b, c = V[I[:, 0]], V[I[:, 1]], V[I[:, 2]]; fn = np.cross(b - a, c - a); near = np.array([kd.find(q)[1] for q in V]); N = hn[near]
        if (fn * (N[I[:, 0]])).sum() < 0: I = I[:, ::-1]
        col = s.colour(V, ctau); ao = np.ones(len(V), np.float32)
        for h in (.02, .05, .11): ao *= np.clip(.42 + .58 * s.field(V + N * h) / h, .3, 1) ** .75
        if paint: col = paint(V, N, col, ao)
        col = np.clip(col * (ao ** .8)[:, None], 0, 1); W = s.skinw(V, tau); o.modifiers.clear(); o.data = low; print(name, len(I), 'tris', len(V), 'verts'); return dict(v=V, n=N, c=col, i=I, w=W, g=np.zeros(len(V), np.float32), o=o)
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def ev(o): dg = bpy.context.evaluated_depsgraph_get(); dg.update(); return bpy.data.meshes.new_from_object(o.evaluated_get(dg))

class Bits:
    """small hard parts (stitches, eyes, laces, a syringe) that ride on one bone each"""
    def __init__(s, bones): s.v, s.n, s.c, s.i, s.w, s.g = [], [], [], [], [], []; s.bones = bones; s.k = 0
    def put(s, v, n, i, col, bone, glow=0):
        v = np.asarray(v, np.float32); W = np.zeros((len(v), len(s.bones)), np.float32)
        if isinstance(bone, str): W[:, s.bones.index(bone)] = 1
        else: W[:] = bone
        c = np.broadcast_to(hexc(col) if isinstance(col, str) else col, v.shape).astype(np.float32); s.v.append(v); s.n.append(norm(np.asarray(n, np.float32))); s.c.append(c); s.i.append(np.asarray(i) + s.k); s.w.append(W); s.g.append(np.full(len(v), glow, np.float32)); s.k += len(v)
    def turn(s, a, b, prof, col, bone, seg=14, glow=0, flat=(1, 1)):
        """a turned shape from a to b; prof is [(radius, how far along 0..1)..]"""
        a, b = A(*a), A(*b); L = np.linalg.norm(b - a); w = (b - a) / L; u = norm(np.cross(w, A(0, 0, 1) if abs(w[2]) < .9 else A(1, 0, 0))[None])[0]; t = np.cross(w, u); v = []; n = []; I = []; m = len(prof)
        for j, (r, h) in enumerate(prof):
            p, q = prof[max(0, j - 1)], prof[min(m - 1, j + 1)]; dr, dh = q[0] - p[0], (q[1] - p[1]) * L
            for i in range(seg): z = i / seg * math.tau; d = u * math.cos(z) * flat[0] + t * math.sin(z) * flat[1]; v.append(a + w * h * L + d * r); n.append(d * dh - w * dr + d * 1e-6)
        for j in range(m - 1):
            for i in range(seg): k = (i + 1) % seg; x, y, z, q = j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i; I += [(x, y, z), (x, z, q)]
        s.put(v, n, I, col, bone, glow)
    def rod(s, a, b, r, col, bone, seg=6, glow=0): L = float(np.linalg.norm(A(*b) - A(*a))) or 1; q = min(.3, r * .7 / L); s.turn(a, b, [(r * .1, 0), (r, q), (r, 1 - q), (r * .1, 1)], col, bone, seg, glow)
    def string(s, pts, r, col, bone, seg=6):
        for a, b in zip(pts, pts[1:]): s.rod(a, b, r, col, bone, seg)
    def ball(s, c, r, colf, bone, seg=18, rings=12, glow=0, look=None):
        c = A(*c); r = np.broadcast_to(np.asarray(r, np.float32), 3); d = np.array([(math.sin(j / rings * math.pi) * math.cos(i / seg * math.tau), math.cos(j / rings * math.pi) * -1, math.sin(j / rings * math.pi) * math.sin(i / seg * math.tau)) for j in range(rings + 1) for i in range(seg)], np.float32); I = []
        for j in range(rings):
            for i in range(seg): k = (i + 1) % seg; x, y, z, q = j * seg + i, j * seg + k, (j + 1) * seg + k, (j + 1) * seg + i; I += [(x, z, y), (x, q, z)]
        s.put(c + d * r, d / r, I, colf(d) if callable(colf) else colf, bone, glow)
    def box(s, c, r, col, bone, rot=None, glow=0):
        R = np.eye(3, dtype=np.float32) if rot is None else (rot if isinstance(rot, np.ndarray) else eul(*rot)); v = []; n = []; I = []
        for a in range(3):
            for e in (-1, 1):
                k = len(v); N = np.zeros(3); N[a] = e; b, d = (a + 1) % 3, (a + 2) % 3
                for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): q = np.zeros(3); q[a] = e; q[b] = x; q[d] = y; v.append(R @ (q * np.asarray(r)) + A(*c)); n.append(R @ N)
                I += [(k, k + 1, k + 2), (k, k + 2, k + 3)] if e > 0 else [(k, k + 2, k + 1), (k, k + 3, k + 2)]
        s.put(v, n, I, col, bone, glow)
    def out(s): return dict(v=np.concatenate(s.v), n=np.concatenate(s.n), c=np.concatenate(s.c), i=np.concatenate(s.i), w=np.concatenate(s.w), g=np.concatenate(s.g))
def frame(n, up):
    """a turn whose y looks along n and x across it"""
    n = norm(np.asarray(n)[None])[0]; x = norm(np.asarray(up)[None])[0]; x = norm((x - n * (x @ n))[None])[0]; return np.stack([x, n, np.cross(x, n)], 1).astype(np.float32)
def join(L):
    k = 0; I = []
    for q in L: I.append(q['i'] + k); k += len(q['v'])
    return {**{a: np.concatenate([q[a] for q in L]) for a in 'vncwg'}, 'i': np.concatenate(I)}
