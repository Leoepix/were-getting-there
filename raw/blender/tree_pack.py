"""tree_pack.py: every park tree at two levels of detail as map/parks/trees.bin, with one leaf picture, for js/parks.js.

Run: python3 raw/blender/tree_pack.py   (pip install bpy). Models come from trees.py and trees_philly.py; tulip tree and hemlock are added here for the Wissahickon."""
import sys, os, json, zlib, random
import park_build as B, trees as T, trees_philly as TP
from kit import bpy, np, Vector
OUT = os.path.join(B.HERE, '..', '..', 'map', 'parks')
MORE = {'tulip': (1, [(0, 0, 3.0, .62, .8), (.38, .15, 2.45, .5, .5), (-.38, -.12, 2.6, .5, .5), (0, 0, 3.85, .5, .6), (.05, -.3, 4.5, .3, .4)], 2.1, .115, 1.0, (60, 18)), 'hemlock': (3, None, .5, .11, 1.25, (0, 0))}
LOOK = {**B.TREES, 'tulip': (27, '6f9a3c', '6b6156'), 'hemlock': (20, '4f7d4c', '4f3f36')}
def pack(sp, lod):
    rng = random.Random(61 + list(LOOK).index(sp)); base = 'spruce' if sp == 'hemlock' else sp; H, leaf, bark = LOOK[sp]; b = T.branches(base, rng, lod); o, info = T.cards(base, rng, lod)
    s = H / max(v.co.z for v in o.data.vertices); m = {'p': [], 'n': [], 'uv': [], 's': [], 'i': []}; k = 0; new = sp in TP.SP; low = min(v.co.z for v in o.data.vertices) * s; mid = Vector((0, 0, low + (H - low) * .4))
    uv = o.data.uv_layers[0].data
    for f in o.data.polygons:
        for l in f.loop_indices:
            v = o.data.vertices[o.data.loops[l].vertex_index].co * s; n = (v - mid); n = Vector((n.x, n.y, n.z * .7 + .25 * H * .3)).normalized(); u = uv[l].uv
            m['p'] += [v.x, v.z, -v.y]; m['n'] += [n.x, n.z, -n.y]; m['uv'] += [u[0], u[1] - (.5 if new else 0)]; m['s'].append(max(.02, info[f.index]))
        c = len(f.loop_indices)
        for i in range(2, c): m['i'] += [k, k + i - 1, k + i]
        k += c
    if b:
        b.data.calc_loop_triangles(); at = k
        for v in b.data.vertices: q = v.co * s; n = v.normal; m['p'] += [q.x, q.z, -q.y]; m['n'] += [n.x, n.z, -n.y]; m['uv'] += [0, 0]; m['s'].append(0)
        for t in b.data.loop_triangles: m['i'] += [at + i for i in t.vertices]
    r = lambda a, q: [round(x * q) for x in a]
    return {'p': r(m['p'], 500), 'n': r(m['n'], 100), 'uv': r(m['uv'], 1024), 's': r(m['s'], 200), 'i': m['i']}
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); T.SP.update(TP.SP); T.SP.update({'tulip': MORE['tulip']}); D = {}
    for sp in LOOK:
        D[sp] = {'h': LOOK[sp][0], 'leaf': LOOK[sp][1], 'bark': LOOK[sp][2], 'lod': [pack(sp, l) for l in (0, 1)]}; print(sp, [len(l['i']) // 3 for l in D[sp]['lod']])
    a, b = T.leaf_atlas(), TP.leaf_atlas(); a[:256] = b[256:]; im = T.image('atlas', a); f = os.path.join(OUT, 'leaves.png'); os.makedirs(OUT, exist_ok=True); im.filepath_raw = os.path.abspath(f); im.file_format = 'PNG'; im.save()
    z = zlib.compressobj(9, zlib.DEFLATED, -15); d = z.compress(json.dumps(D, separators=(',', ':')).encode()) + z.flush(); open(os.path.join(OUT, 'trees.bin'), 'wb').write(d); print('trees.bin', len(d) // 1024, 'KB, leaves.png', os.path.getsize(f) // 1024, 'KB')
