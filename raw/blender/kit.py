"""kit.py — shared helpers for the Blender model scripts. Models are built with Blender's own mesh tools and modifiers,
then packed for the game: position, normal, colour slot, limb weights, uv. Blender is z-up and models face -y; the game is y-up and faces +z."""
import bpy, bmesh, math, re, struct, zlib, json, base64
from mathutils import Vector, Matrix
import numpy as np
import hq
HQ = [0]  # 1 while buildhq.py runs: rounder cylinders and balls, softened edges, finer parts
PACK = {}; BLOB = bytearray(); LOW = re.compile(r'((car|body|hair)_.*1|taxi1|house\d+b|r_.*b|tree_.*[12])$')

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def obj_from_bm(bm, name):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def apply(o):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); old = o.data; o.data = me; bpy.data.meshes.remove(old); return o

def decimate(o, tris):
    n = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if n > tris:
        m = o.modifiers.new('d', 'DECIMATE'); m.ratio = tris / n; m.use_collapse_triangulate = True; apply(o)
    return o

def skin(name, pts, edges, sub=1, root=0):
    """a body or a branch grown around a stick figure with Blender's Skin modifier. pts: (x, y, z, rx, ry)"""
    me = bpy.data.meshes.new(name); me.from_pydata([p[:3] for p in pts], edges, []); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('skin', 'SKIN'); m.use_smooth_shade = True; m.branch_smoothing = .6
    for i, p in enumerate(pts): me.skin_vertices[0].data[i].radius = (p[3], p[4])
    me.skin_vertices[0].data[root].use_root = True
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = sub; s.render_levels = sub
    return apply(o)

class Mesh:
    """triangles with a slot per face; vertices are split where slots meet so that colours stay crisp"""
    def __init__(s): s.v = []; s.n = []; s.slot = []; s.uv = []; s.limb = []; s.i = []; s.key = {}
    def tri(s, vs):
        ids = []
        for co, no, slot, uv, limb in vs:
            k = (round(co[0], 4), round(co[1], 4), round(co[2], 4), round(no[0], 2), round(no[1], 2), round(no[2], 2), slot, round(uv[0], 4), round(uv[1], 4), limb[0])
            j = s.key.get(k)
            if j is None: j = s.key[k] = len(s.v); s.v.append(co); s.n.append(no); s.slot.append(slot); s.uv.append(uv); s.limb.append(limb)
            ids.append(j)
        if len(set(ids)) == 3: s.i += ids
    def add(s, o, slotf, limbf=None, normf=None, flat=False, uvlayer=False):
        me = o.data; me.calc_loop_triangles(); M = o.matrix_world; R = M.to_3x3().inverted().transposed(); ul = me.uv_layers.active.data if uvlayer and me.uv_layers.active else None; cn = me.corner_normals if hasattr(me, 'corner_normals') else None
        for t in me.loop_triangles:
            f = me.polygons[t.polygon_index]; c = M @ f.center; slot = slotf(c, f) if callable(slotf) else slotf; vs = []
            for l, vi in zip(t.loops, t.vertices):
                co = M @ me.vertices[vi].co; no = (R @ (f.normal if flat or not f.use_smooth else me.vertices[vi].normal if cn is None else cn[l].vector)).normalized()
                if normf: no = normf(co, no)
                vs.append(((co.x, co.z, -co.y), (no.x, no.z, -no.y), slot, tuple(ul[l].uv) if ul else (0, 0), limbf(co, slot) if limbf else (0, 0, 0)))
            s.tri(vs)
        return s
    def tris(s): return len(s.i) // 3
    def save(s, name, uv=False, limb=False):
        global BLOB
        if HQ[0] and LOW.match(name): return s  # the far versions stay as they are
        V = np.array(s.v, np.float32); m = float(np.abs(V).max()) or 1; P = np.round(V / m * 32000).astype('<i2'); N = np.round(np.array(s.n) * 127).astype('i1'); S = np.array(s.slot, 'u1'); I = np.array(s.i, '<u2'); assert len(V) < 65536
        parts = [P.tobytes(), I.tobytes(), N.tobytes(), S.tobytes()]
        if uv: parts.append(np.round(np.clip(np.array(s.uv), 0, 1) * 65535).astype('<u2').tobytes())
        if limb: parts.append(np.round(np.array(s.limb, np.float32) * 60).astype('i1').tobytes())
        off = len(BLOB)
        for p in parts:
            BLOB += p
            if len(BLOB) % 2: BLOB += b'\0'
        PACK[name] = [off, len(V), len(s.i), round(m, 5), int(uv), int(limb)]; print(f'{name:18s} {s.tris():5d} tris {len(V):5d} verts'); return s

def write(path, extra=None, note=''):
    z = zlib.compressobj(9, zlib.DEFLATED, -15); d = z.compress(bytes(BLOB)) + z.flush()
    t = f"/* {note} */\n'use strict';\nconst MESHD = " + json.dumps({'dir': PACK, 'bin': base64.b64encode(d).decode(), **(extra or {})}, separators=(',', ':')) + ';\n'
    open(path, 'w', encoding='utf8').write(t); print('wrote', path, len(t), 'raw', len(BLOB))

def cube(bm, x, y, z, sx, sy, sz, rot=None, bevel=None, mat=0):
    if not bevel: q = min(sx, sy, sz); bevel = min(.018, q * .16) if HQ[0] == 1 and q >= .035 else 0; seg = 1
    else: seg = 2 if HQ[0] else 1
    M = Matrix.Translation((x, y, z)) @ (rot or Matrix.Identity(4)) @ Matrix.Diagonal((sx, sy, sz, 1)); r = bmesh.ops.create_cube(bm, size=1, matrix=M); fs = {f for v in r['verts'] for f in v.link_faces}
    for f in fs: f.material_index = mat
    if bevel:
        es = {e for f in fs for e in f.edges}; q = bmesh.ops.bevel(bm, geom=list(es), offset=bevel, segments=seg, affect='EDGES', profile=.7 if seg == 1 else .5)
        for f in q['faces']: f.material_index = mat; f.smooth = seg > 1
    return r['verts']

def cyl(bm, a, b, r0, r1, seg, mat=0, cap=True, hard=False):
    if HQ[0] and seg > 4 and not hard:
        seg = min(40, seg * 2 if seg < 24 else seg); M, L = hq.along(a, b); q = min(.02, min(r0, r1) * .14, L * .2); return hq.turn(bm, M, [(r0 - q, 0), (r0, q), (r1, L - q), (r1 - q, L)] if cap and min(r0, r1) > .05 else [(r0, 0), (r1, L)], seg, mat, (cap, cap))
    a, b = Vector(a), Vector(b); d = b - a; M = Matrix.Translation((a + b) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4(); r = bmesh.ops.create_cone(bm, cap_ends=cap, segments=seg, radius1=r0, radius2=r1, depth=d.length, matrix=M)
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mat; f.smooth = len(f.verts) == 4
    return r['verts']

def ball(bm, x, y, z, rx, ry, rz, u=10, v=7, mat=0, rot=None):
    if HQ[0]: k = 2 if max(rx, ry, rz) > .03 else 1.5; u, v = min(28, round(u * k)), min(20, round(v * k))
    r = bmesh.ops.create_uvsphere(bm, u_segments=u, v_segments=v, radius=1, matrix=Matrix.Translation((x, y, z)) @ (rot or Matrix.Identity(4)) @ Matrix.Diagonal((rx, ry, rz, 1)))
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mat; f.smooth = True
    return r['verts']
