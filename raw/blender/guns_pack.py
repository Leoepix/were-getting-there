"""Pack the supplied gun models into js/meshesguns.js and img/guns/<gun>.jpg.

    pip install bpy pillow numpy
    python3 -I raw/blender/guns_pack.py <folder with one unpacked model per folder>

The models are not in the repo. Every gun comes out like the others in the game:
barrel along -z, y up, the grip under the origin, the barrel .045 above it, in metres.
"""
import base64, glob, json, os, sys, zlib
import bpy, bmesh
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = sys.argv[-1]

# folder, picture, muzzle direction, up, length in metres, where the grip and the
# barrel are (share of the length from the butt, share of the height from the bottom)
# and the triangles kept
GUNS = {
    'sar': ('semi-auto-rifle-rust-lowpoly', 'finalcheck3_lambert1_BaseColor.png', '-y', 'z', .95, .33, .875, 5000),
    'hmlmg': ('hmlmg', None, '-y', 'z', 1.1, .245, .79, 5000),
    'revolver': ('revolver-from-rust-modeling-for-game-homework', 'RustGun_Revolver_BaseColor.png', '+x', 'z', .36, .15, .87, 4000),
    'custom': ('smg-rust', None, '-y', 'z', .72, .485, .86, 4000),
    'ak47': ('ak47-rust', 'base_color.png', '+x', 'z', .95, .325, .77, 5000),
    'longbow': ('blooprint-bow', 'bow_lp_DefaultMaterial_Diffuse.png', '-y', 'z', 1.22, 0, 0, 3200),
    'eoka': ('just-a-torch-eoka-pistol', 'eoka_lp_None_Diffuse.png', (-.755, 0, .656), (.656, 0, .755), .36, .2, .84, 1700),
    'mp5': ('mp5-free', 'MP5_diffuse.png', '-x', 'z', .7, .41, .71, 5000),
    'thompson': ('thompson', None, '-y', 'z', .88, .435, .885, 5000),
}
AX = {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}


def axis(s):
    if isinstance(s, tuple):
        return np.array(s, float)
    return np.array(AX[s[-1]], float) * (-1 if s[0] == '-' else 1)


def pieces(bm):
    seen = set()
    for v in bm.verts:
        if v in seen:
            continue
        todo, out = [v], []
        seen.add(v)
        while todo:
            a = todo.pop()
            out.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in seen:
                    seen.add(b)
                    todo.append(b)
        yield out


def load(k):
    folder, pic, muzzle, up, length, grip, barrel, keep = GUNS[k]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    d = os.path.join(SRC, folder)
    f = [x for x in glob.glob(d + '/source/*') if x.endswith(('.fbx', '.obj'))][0]
    if f.endswith('fbx'):
        bpy.ops.import_scene.fbx(filepath=f, use_anim=False)
    else:
        bpy.ops.wm.obj_import(filepath=f)
    tex = d + '/textures/'
    if pic:
        img = Image.open(tex + pic).convert('RGB').resize((1024, 1024), Image.LANCZOS)
    else:  # the gun on the left, its magazine on the right
        main = [x for x in sorted(os.listdir(tex)) if x.startswith('WPN')][0]
        mag = [x for x in sorted(os.listdir(tex)) if x.startswith('MA_')][0]
        img = Image.new('RGB', (1536, 1024))
        img.paste(Image.open(tex + main).convert('RGB').resize((1024, 1024), Image.LANCZOS), (0, 0))
        img.paste(Image.open(tex + mag).convert('RGB').resize((512, 512), Image.LANCZOS), (1024, 0))
    whole = bmesh.new()
    uvs = whole.loops.layers.uv.new('uv')
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.transform(o.matrix_world)
        if o.matrix_world.determinant() < 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        lay = bm.loops.layers.uv[0]
        at = {v: whole.verts.new(v.co) for v in bm.verts}
        for face in bm.faces:
            try:
                n = whole.faces.new([at[v] for v in face.verts])
            except ValueError:
                continue
            n.smooth = True
            for a, b in zip(n.loops, face.loops):
                u, v = b[lay].uv
                if not pic:
                    u, v = (u % 1.00001, v % 1.00001)
                    u, v = (u / 1.5, v) if not o.name.startswith('MA') else ((1024 + 512 * u) / 1536, .5 + v / 2)
                a[uvs].uv = (u, v)
        bm.free()
    P = np.array([v.co for v in whole.verts])
    size = np.ptp(P, 0).max()
    bmesh.ops.remove_doubles(whole, verts=whole.verts, dist=size * 1e-5)
    if k == 'longbow':  # the game draws the string itself, so it can be pulled
        cut = max(pieces(whole), key=lambda q: np.ptp([v.co.z for v in q]))
        bmesh.ops.delete(whole, geom=cut, context='VERTS')
    n = len(whole.faces)
    me = bpy.data.meshes.new(k)
    whole.to_mesh(me)
    o = bpy.data.objects.new(k, me)
    bpy.context.scene.collection.objects.link(o)
    if n > keep:
        m = o.modifiers.new('d', 'DECIMATE')
        m.ratio = keep / n
        m.use_collapse_triangulate = True
    m = o.modifiers.new('t', 'TRIANGULATE')
    me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    me.set_sharp_from_angle(angle=np.radians(38))
    me.calc_loop_triangles()
    P = np.array([v.co for v in me.vertices])
    N = np.array([c.vector for c in me.corner_normals])
    UV = np.array([u.uv for u in me.uv_layers[0].data])
    L = np.array([t.loops for t in me.loop_triangles])
    V = np.array([l.vertex_index for l in me.loops])
    fwd, top = axis(muzzle), axis(up)
    R = np.array([np.cross(fwd, top), top, -fwd])
    P, N = P @ R.T, N @ R.T
    lo, hi = P.min(0), P.max(0)
    if k == 'longbow':
        s = length / (hi[1] - lo[1])
        P = (P - [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, hi[2]]) * s + [0, 0, .125]
    else:
        s = length / (hi[2] - lo[2])
        c = [(lo[0] + hi[0]) / 2, lo[1] + barrel * (hi[1] - lo[1]), hi[2] - grip * (hi[2] - lo[2])]
        near = np.abs(P[:, 2] - lo[2]) < .12 * (hi[2] - lo[2])
        c[0] = (P[near, 0].min() + P[near, 0].max()) / 2  # the muzzle is in the middle
        P = (P - c) * s + [0, .045, .04]
    return P, N, UV, V, L, img, n


out, colours, binary = {}, [], b''
os.makedirs(HERE + '/img/guns', exist_ok=True)
for k in GUNS:
    P, N, UV, V, L, img, n = load(k)
    img.save(f'{HERE}/img/guns/{k}.jpg', quality=82)
    px = np.asarray(img.resize((img.width // 4, img.height // 4), Image.BOX))
    s = float(np.abs(P).max()) + 1e-6
    # one vertex for every different corner
    q = np.hstack([np.round(P[V] / s * 32000), np.round(N * 127 / np.linalg.norm(N, axis=1, keepdims=True)),
                   np.round((UV % 1.00001) * 65535)]).astype(np.int64)
    u, inv = np.unique(q, axis=0, return_inverse=True)
    x = (u[:, 6] / 65535 * (px.shape[1] - 1)).astype(int)
    y = ((1 - u[:, 7] / 65535) * (px.shape[0] - 1)).astype(int)
    colours.append(px[y, x])
    out[k] = [u, inv.reshape(-1)[L].astype(np.uint16), s]
    b = P.min(0).round(3), P.max(0).round(3)
    print(k, n, '->', len(L), 'triangles', len(u), 'vertices', *b, flush=True)

# 256 colours for all guns together, for the copies that are drawn without a picture
strip = np.vstack(colours)
pal = Image.fromarray(strip[None].astype(np.uint8)).quantize(256, method=Image.MEDIANCUT, dither=0)
index, table = np.asarray(pal)[0], np.array(pal.getpalette()).reshape(-1, 3)
at, table_js = 0, {}


def put(a):
    global binary
    binary += a.tobytes()
    binary += b'\0' * (len(binary) % 2)


for k, (u, i, s) in out.items():
    table_js['gun_' + k] = [len(binary), len(u), i.size, round(s, 6), 1, 0]
    put(u[:, :3].astype('<i2')); put(i.astype('<u2')); put(u[:, 3:6].astype('i1'))
    put(index[at:at + len(u)].astype('u1')); put(u[:, 6:].astype('<u2'))
    at += len(u)
z = zlib.compressobj(9, zlib.DEFLATED, -15)
packed = z.compress(binary) + z.flush()
js = {'dir': table_js, 'bin': base64.b64encode(packed).decode(), 'colors': ['#%02x%02x%02x' % tuple(c) for c in table]}
open(HERE + '/js/meshesguns.js', 'w').write("/* Generated by raw/blender/guns_pack.py */\n'use strict';\nconst MESHDGUNS = " + json.dumps(js, separators=(',', ':')) + ';\n')
print(len(packed) // 1024, 'KB')
