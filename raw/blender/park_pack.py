"""park_pack.py: writes a park built by park_build.py as map/parks/<file>.bin for js/parks.js, in map metres.

Run: python3 raw/blender/park_pack.py "Rittenhouse Square" rittenhouse
Ground pieces are cut along the 4 m terrain triangles, so the game can lay them on the ground by adding its own height at every corner."""
import sys, os, json, zlib, math
import park_build as B
from kit import bpy
import shapely as sh, numpy as np
ROOT = os.path.join(B.HERE, '..', '..'); LIFT = .05
def rnd(v): return round(v * 100)
def ground(pieces, cx, cz):
    """{colour: triangles}: each flat piece cut along the terrain's own triangles, which are 4 m squares halved along x + z"""
    L = {}; TONE = {'6a9a45': '5f8842', '6f9a4a': '658a46'}   # lawns a little quieter in the game's sun
    for c, g, top in pieces:
        c = TONE.get(c, c)
        g = sh.transform(g, lambda a: a * [1, -1] + [cx, cz]).simplify(.04)
        if g.is_empty: continue
        x0, z0, x1, z1 = g.bounds; T = []
        for i in range(math.floor(x0 / 4), math.ceil(x1 / 4)):
            for j in range(math.floor(z0 / 4), math.ceil(z1 / 4)): a, b, d, e = (i * 4, j * 4), (i * 4 + 4, j * 4), (i * 4, j * 4 + 4), (i * 4 + 4, j * 4 + 4); T += [sh.Polygon((a, b, d)), sh.Polygon((b, e, d))]
        out = L.setdefault(c, []); sh.prepare(g); T = np.array(T); hit = T[sh.intersects(g, T)]; inside = sh.contains(g, hit)
        for q in [*hit[inside], *sh.get_parts(sh.intersection(g, hit[~inside]))]:
            if q.geom_type != 'Polygon' or q.area < .004: continue
            for t in sh.get_parts(sh.constrained_delaunay_triangles(q)):
                p = sh.get_coordinates(t)[:3]
                if (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]) > 0: p = p[::-1]
                for x, z in p: out += [rnd(x - cx), rnd(top + LIFT), rnd(z - cz)]
        if top > .15:   # stone edging has a face down to the path
            for q in sh.get_parts(g):
                for r in (q.exterior, *q.interiors) if q.geom_type == 'Polygon' else ():
                    r = sh.get_coordinates(r)
                    for a, b in zip(r, r[1:]):
                        if math.dist(a, b) < .02: continue
                        f = {0., 1.}
                        for u, v in ((a[0], b[0]), (a[1], b[1]), (sum(a), sum(b))):
                            if abs(v - u) > 1e-6: f |= {(k * 4 - u) / (v - u) for k in range(math.ceil(min(u, v) / 4), math.floor(max(u, v) / 4) + 1)}
                        f = sorted(k for k in f if 0 <= k <= 1); P = [a + (b - a) * k for k in f]
                        for c0, c1 in zip(P, P[1:]):
                            if math.dist(c0, c1) < .02: continue
                            A, Bq, C_, D_ = ((c0, 0), (c1, 0), (c1, top), (c0, top))
                            for t in ((A, Bq, C_), (A, C_, D_)):
                                for (x, z), y in t: out += [rnd(x - cx), rnd(y + LIFT - (.04 if y == 0 else 0)), rnd(z - cz)]
    return L
def layer(obs, cx, cz):
    """{colour: flat list of x, y, z in centimetres from the park's middle}, triangle by triangle"""
    L = {}
    for o in obs:
        c = o.name[5:].split('.')[0]; me = o.data; me.calc_loop_triangles(); out = L.setdefault(c, [])
        for t in me.loop_triangles:
            p = [me.vertices[i].co for i in t.vertices]
            if max(q.z for q in p) < -.05: continue
            for u in [[(q.x + cx, q.z + LIFT, cz - q.y) for q in p]]:
                e, f = ([u[i][k] - u[0][k] for k in range(3)] for i in (1, 2)); n = (e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0])
                if math.hypot(*n) < 2e-4: continue
                for q in u: out += [round((q[0] - cx) * 100), round(q[1] * 100), round((q[2] - cz) * 100)]
    return {c: v for c, v in L.items() if v}
def delta(v):
    a = np.array(v).reshape(-1, 3); return np.diff(a, axis=0, prepend=0 * a[:1]).ravel().tolist()
if __name__ == '__main__':
    name, file = sys.argv[1:3]; bpy.ops.wm.read_factory_settings(use_empty=True); t = os.path.join(B.RAW, 'trees', file + '.json'); trees = json.load(open(t))['trees'] if os.path.exists(t) else None
    B.REC = R = {'plants': [], 'col': [], 'ground': []}; put, out = B.build(name, trees); cx, cz = (round(v, 2) for v in R['at']); r2 = lambda *a: [round(v, 2) for v in a]
    L = {'ground': ground(R['ground'], cx, cz), 'main': layer(R['main'], cx, cz), 'detail': layer(R['detail'], cx, cz)}
    D = {'name': name, 'at': [cx, cz], 'r': round(math.dist((0, 0), out.bounds[2:]), 1), 'outline': [[r2(x + cx, cz - y) for x, y in sh.get_coordinates(sh.get_parts(out)[0].exterior)]],
         **{k: {c: delta(v) for c, v in d.items()} for k, d in L.items()},
         'plants': [[k, *r2(x + cx, cz - y, z, s, a)] for k, x, y, z, s, a in R['plants']], 'col': [r2(x + cx, cz - y, w, d, a, h) for x, y, w, d, a, h in R['col']]}
    f = os.path.join(ROOT, 'map', 'parks', file + '.bin'); os.makedirs(os.path.dirname(f), exist_ok=True); z = zlib.compressobj(9, zlib.DEFLATED, -15); b = z.compress(json.dumps(D, separators=(',', ':')).encode()) + z.flush(); open(f, 'wb').write(b)
    print('PACKED', len(b) // 1024, 'KB', {k: sum(len(v) // 9 for v in d.values()) for k, d in L.items()}, 'plants', len(D['plants']), 'solids', len(D['col']), dict(put))
