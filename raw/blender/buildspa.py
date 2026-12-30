"""python raw/blender/buildspa.py (needs bpy, scikit-image, scipy)  -> js/meshesspa.js: the med spa's two people and its furniture, and img/shukun-skin.jpg, painted by formula.
Every point carries its own colour; people also carry four bones each. js/spa.js unpacks it, only when it is wanted."""
import sys, os, json, zlib, base64
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
from sculpt import *; import spa_people, spa_props, spa_shukun as SH
bpy.ops.wm.read_factory_settings(use_empty=True)
BLOB = bytearray(); DIR = {}
def put(b):
    global BLOB; BLOB += b
    if len(BLOB) % 2: BLOB += b'\0'
def save(name, M, J=None):
    V = M['v'][:, [0, 2, 1]] * [1, 1, -1]; N = M['n'][:, [0, 2, 1]] * [1, 1, -1]; s = float(np.abs(V).max()); I = np.asarray(M['i']); assert len(V) < 65536
    # faces must turn the same way as their normals
    a, b, c = (V[I[:, k]] for k in range(3)); bad = (np.cross(b - a, c - a) * (N[I[:, 0]] + N[I[:, 1]] + N[I[:, 2]])).sum(1) < 0; I = np.where(bad[:, None], I[:, ::-1], I); off = len(BLOB)
    put(np.round(V / s * 32000).astype('<i2').tobytes()); put(I.astype('<u2').tobytes()); put(np.round(np.clip(N, -1, 1) * 127).astype('i1').tobytes()); put(np.round(np.clip(M['c'], 0, 1) * 255).astype('u1').tobytes()); put(np.round(M['g'] * 40).astype('u1').tobytes())
    if J: W = M['w']; k = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, k, 1); w /= w.sum(1, keepdims=True); put(k.astype('u1').tobytes()); put(np.round(w * 255).astype('u1').tobytes())
    if 'uv' in M: put(np.round(np.clip(M['uv'], 0, 1) * 65535).astype('<u2').tobytes())
    DIR[name] = [off, len(V), I.size, round(s, 5), 1 if J else 0] + ([[[round(q, 4) for q in (J[b][0], J[b][2], -J[b][1])] for b in spa_people.BN]] if J else []) + ([1] if 'uv' in M else []); print(f'{name:10s} {len(I):6d} tris {len(V):6d} verts')
save('injector', *spa_people.injector())
hair, hat = SH.top()
for n, M in (('shukun', SH.body()), ('shukun_hair', hair), ('shukun_top', hat), ('shukun_face', SH.face())): save(n, M, SH.JS)  # four meshes, one set of bones
from PIL import Image; Image.fromarray((SH.face_picture() * 255).astype('u1')).save(os.path.join(HERE, '..', '..', 'img', 'shukun-skin.jpg'), quality=90)
for n, f in spa_props.ALL.items(): save(n, f())
z = zlib.compressobj(9, zlib.DEFLATED, -15); d = z.compress(bytes(BLOB)) + z.flush()
p = os.path.join(HERE, '..', '..', 'js', 'meshesspa.js'); open(p, 'w', encoding='utf8').write("/* meshesspa.js: the med spa's people and furniture, modelled in Blender by raw/blender/buildspa.py */\n'use strict';\nwindow.MESHDSPA = " + json.dumps(dict(dir=DIR, bones=spa_people.BN, bin=base64.b64encode(d).decode()), separators=(',', ':')) + ';\n'); print(os.path.getsize(p) // 1024, 'KB')
