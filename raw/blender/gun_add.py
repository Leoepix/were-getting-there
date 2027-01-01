"""Add one supplied gun without pictures, only plain colours, to js/meshesguns.js and img/guns/<gun>.jpg.
guns_pack.py writes all the textured ones at once; run this again after it.

    python3 -I raw/blender/gun_add.py <model.fbx> <gun>

The model isn't in the repo. It comes out like the others: barrel along -z, y up, the grip under the
origin, the barrel .045 above it, in metres.
"""
import base64, json, os, sys, zlib
import bpy
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC, GUN = sys.argv[-2:]
# parts nobody sees, size in the game, the point of the model that lands at x 0, y .045, z .04 and the triangles kept.
# Models point along -y with z up. The pistol is 15% over life size, as the hands are.
SET = {'pistol': (('40 S&W', 'Atlas Nemesis V2 1 Magazine Follower'), 1.15, (0, .026, .066), 5000)}
hidden, scale, at, keep = SET[GUN]

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=SRC, use_anim=False)
parts = [o for o in bpy.data.objects if o.type == 'MESH' and not o.name.startswith(hidden)]


def tris(me):
    me.calc_loop_triangles()
    return len(me.loop_triangles)


ratio = keep / sum(tris(o.data) for o in parts)
paint, V, T = [], [], []
srgb = lambda v: 12.92 * v if v <= .0031308 else 1.055 * v ** (1 / 2.4) - .055
for o in parts:
    if ratio < 1:
        o.modifiers.new('d', 'DECIMATE').ratio = ratio
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    me.transform(o.matrix_world)
    if o.matrix_world.determinant() < 0:
        me.flip_normals()
    me.shade_smooth()
    me.set_sharp_from_angle(angle=np.radians(38))
    me.calc_loop_triangles()
    for t in me.loop_triangles:
        m = o.data.materials[t.material_index]
        c = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].default_value
        c = tuple(round(255 * srgb(v)) for v in c[:3])
        if c not in paint:
            paint.append(c)
        for l in t.loops:
            p, n = me.vertices[me.loops[l].vertex_index].co, me.corner_normals[l].vector
            V.append([*((p[i] - at[i]) * scale for i in range(3)), *n, paint.index(c)])
        T.append(0)
V = np.array(V)
turn = lambda a: np.stack([-a[:, 0], a[:, 2], a[:, 1]], 1)  # -y ahead becomes -z, seen from behind left stays left
P, N, K = turn(V[:, :3]) + [0, .045, .04], turn(V[:, 3:6]), V[:, 6].astype(int)
s = float(np.abs(P).max()) + 1e-6
u, inv = np.unique(np.hstack([np.round(P / s * 32000), np.round(N * 127), K[:, None]]).astype(np.int64), axis=0, return_inverse=True)
inv = inv.reshape(-1).astype('<u2')

f = HERE + '/js/meshesguns.js'
text = open(f).read()
i = text.index('const MESHDGUNS = ') + 18
js = json.loads(text[i:].rstrip().rstrip(';'))
binary = zlib.decompress(base64.b64decode(js['bin']), -15)
if js['dir'].pop('gun_' + GUN, None):  # it was the last one added
    binary = binary[:js['own'][GUN]]
js.setdefault('own', {})[GUN] = start = len(binary)
table = np.array([[int(c[k:k + 2], 16) for k in (1, 3, 5)] for c in js['colors']])
near = [int(((table - c) ** 2).sum(1).argmin()) for c in paint]


def put(a):
    global binary
    binary += a.tobytes()
    binary += b'\0' * (len(binary) % 2)


put(u[:, :3].astype('<i2')); put(inv); put(u[:, 3:6].astype('i1')); put(np.array(near)[u[:, 6]].astype('u1'))
put(np.stack([(u[:, 6] + .5) / len(paint) * 65535, np.full(len(u), 32767)], 1).astype('<u2'))
js['dir']['gun_' + GUN] = [start, len(u), len(inv), round(s, 6), 1, 0]
z = zlib.compressobj(9, zlib.DEFLATED, -15)
js['bin'] = base64.b64encode(z.compress(binary) + z.flush()).decode()
open(f, 'w').write(text[:i] + json.dumps(js, separators=(',', ':')) + ';\n')
Image.fromarray(np.repeat(np.repeat(np.array([paint], np.uint8), 32, 0), 32, 1)).save(f'{HERE}/img/guns/{GUN}.jpg', quality=95, subsampling=0)
print(GUN, len(T), 'triangles', len(u), 'vertices', P.min(0).round(3), P.max(0).round(3), paint)
for o in parts:
    q = turn((np.array([o.matrix_world @ v.co for v in o.data.vertices]) - at) * scale) + [0, .045, .04]
    print(' ', o.name, q.min(0).round(3), q.max(0).round(3))
