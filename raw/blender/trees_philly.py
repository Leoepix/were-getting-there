"""trees_philly.py: five more Philadelphia street trees in the style of trees.py, exported as GLB files.

Species come from the city's 2023 tree inventory (see raw/trees/README.md). This writes models only: nothing in js/ is changed.
Run: python3 raw/blender/trees_philly.py [output folder]   (pip install bpy)"""
import sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import trees as T
from kit import bpy, np, Vector

S = 512
def _leaf(L, A, yy, xx, cx, cy, rot, q, inside, b, rib=.02):
    """one leaf: `inside(u, v)` is its outline in its own axes, u along the leaf from -1 to 1"""
    x0, x1, y0, y1 = [int(max(0, min(S, v))) for v in (cx - q, cx + q, cy - q, cy + q)]
    if x1 <= x0 or y1 <= y0: return
    dx, dy = xx[y0:y1, x0:x1] - cx, yy[y0:y1, x0:x1] - cy
    u = (dx * math.cos(rot) + dy * math.sin(rot)) / q; v = (-dx * math.sin(rot) + dy * math.cos(rot)) / q
    m = inside(u, v); s = b * (1 - .16 * (np.abs(v) < rib)) * (1 - .12 * (v > 0)) * (1 - .1 * np.hypot(u, v))
    L[y0:y1, x0:x1] = np.where(m, s, L[y0:y1, x0:x1]); A[y0:y1, x0:x1] = np.where(m, 1, A[y0:y1, x0:x1])

point = lambda u, v: np.abs(v) < .34 * np.sqrt(np.clip(1 - u * u, 0, 1)) * (1 - .35 * u)                       # cherry, zelkova
heart = lambda u, v: (np.abs(v) < .62 * np.sqrt(np.clip(1 - u * u, 0, 1)) * (1 - .55 * u)) & ~((u < -.62) & (np.abs(v) < .16))  # linden
def fan(u, v):                                                                                                 # ginkgo
    d = np.hypot(u + .8, v); a = np.abs(np.arctan2(v, u + .8)); return ((d < 1.45 - .18 * (a < .07) - .08 * np.cos(9 * a)) & (a < .85) & (d > .1)) | ((np.abs(v) < .035) & (u < -.6) & (u > -1))

def leaf_atlas():
    """four leaf clusters, laid out like trees.py: pointed cherry, honeylocust sprays, linden hearts, ginkgo fans"""
    out = np.zeros((T.AH, T.AW, 4), np.float32); rng = np.random.default_rng(11); yy, xx = np.mgrid[0:S, 0:S]
    for c, (n, sz, shape) in enumerate(((135, 58, point), (46, 92, None), (92, 62, heart), (100, 52, fan))):
        L = np.zeros((S, S)); A = np.zeros((S, S))
        for i in range(n):
            f = i / n; a = rng.uniform(0, 6.283); r = (1 - f) ** .5 * S * .4 * rng.uniform(.5, 1); cx, cy = S / 2 + math.cos(a) * r, S / 2 + math.sin(a) * r
            rot = a + rng.uniform(-.9, .9); q = sz * rng.uniform(.75, 1.2); b = .52 + .4 * f + rng.uniform(-.09, .09)
            if shape: _leaf(L, A, yy, xx, cx, cy, rot, q, shape, b); continue
            for k in range(7):  # a stem with leaflets on both sides
                t = (k / 6 - .5) * 2 * q
                for sd in (-1, 1): _leaf(L, A, yy, xx, cx + math.cos(rot) * t - math.sin(rot) * sd * q * .2, cy + math.sin(rot) * t + math.cos(rot) * sd * q * .2, rot + sd * 1.15, q * .3, lambda u, v: u * u + (v / .42) ** 2 < 1, b + rng.uniform(-.05, .05), .03)
        l = L.reshape(256, 2, 256, 2).sum((1, 3)); a = A.reshape(256, 2, 256, 2).sum((1, 3)); l = np.where(a > 0, l / np.maximum(a, 1e-6), l[a > 0].sum() / a[a > 0].sum())
        out[T.AH - 256:, c * 256:(c + 1) * 256] = np.stack([l, l, l * .96, a / 4], -1)[::-1]
    return out

# same fields as trees.SP: cell, blobs (x, y, z, r, rz), trunk height, trunk radius, card size, cards near and mid
SP = {
    'cherry': (0, [(0, 0, 2.15, .8, .55), (.82, .15, 1.95, .6, .42), (-.8, -.2, 2.0, .62, .42), (.1, -.72, 1.9, .58, .4), (-.1, .72, 2.0, .6, .4)], .85, .1, .92, (64, 19)),
    'honeylocust': (1, [(0, 0, 3.35, .72, .42), (.95, .15, 2.85, .58, .34), (-.95, -.1, 3.0, .6, .34), (.15, -.85, 2.65, .52, .32), (-.2, .85, 2.75, .52, .32), (-.55, -.45, 2.2, .4, .26)], 1.55, .095, 1.0, (56, 18)),
    'linden': (2, [(0, 0, 1.75, .92, .6), (0, 0, 2.45, .74, .6), (0, 0, 3.15, .46, .55)], .95, .11, .95, (60, 18)),
    'zelkova': (0, [(0, 0, 3.0, .8, .62), (.8, .2, 3.0, .58, .5), (-.8, -.15, 3.05, .58, .5), (.05, -.78, 2.95, .55, .48), (-.05, .78, 2.95, .55, .48), (0, 0, 2.3, .55, .42)], 1.15, .11, 1.0, (66, 20)),
    'ginkgo': (3, [(0, 0, 2.25, .6, .68), (.46, .1, 2.5, .38, .46), (-.45, -.15, 2.05, .4, .44), (.05, .44, 1.8, .36, .38), (-.08, 0, 2.95, .44, .55), (.06, 0, 3.45, .26, .42)], 1.05, .09, .74, (66, 20))}
# height in metres, leaf and bark colour (sRGB)
LOOK = {'cherry': (7, 'f2a9c1', '5a3a34'), 'honeylocust': (13, 'a3bf45', '4c4038'), 'linden': (14, '56913a', '5d5046'), 'zelkova': (13, '5b8f3c', '7b7168'), 'ginkgo': (13, '8fae3c', '6e6255')}
srgb = lambda h: [(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)]

def leaf_mat(name, im, colour):
    m = bpy.data.materials.new(name); m.use_nodes = True; m.use_backface_culling = False; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .9; k = nt.links.new
    tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[7].default_value = [min(1, c * 1.5) for c in srgb(colour)] + [1]
    gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .5
    k(tx.outputs[0], mx.inputs[6]); k(mx.outputs[2], b.inputs[0]); k(tx.outputs[1], gt.inputs[0]); k(gt.outputs[0], b.inputs['Alpha']); return m

def tree(sp, lod, im):
    """builds one tree standing on the ground at the origin, in metres; returns its objects and triangle count"""
    T.SP.update(SP); H, leaf, bark = LOOK[sp]; rng = random.Random(61 + list(SP).index(sp)); b = T.branches(sp, rng, lod); o, info = T.cards(sp, rng, lod)
    a = o.data.color_attributes.new('shade', 'FLOAT_COLOR', 'CORNER')
    for f in o.data.polygons:
        for l in f.loop_indices: a.data[l].color = (info[f.index],) * 3 + (1,)
    o.data.materials.append(leaf_mat(f'{sp}_leaf', im, leaf)); m = bpy.data.materials.new(f'{sp}_bark'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs[0].default_value = srgb(bark) + [1]; p.inputs['Roughness'].default_value = .95; b.data.materials.append(m)
    s = H / max(v.co.z for v in o.data.vertices)
    for q in (b, o):
        for v in q.data.vertices: v.co = v.co * s
        q.data.update()
    b.name = f'{sp}{lod}_trunk'; o.name = f'{sp}{lod}_leaves'; return [b, o], sum(len(f.vertices) - 2 for q in (b, o) for f in q.data.polygons)

if __name__ == '__main__':
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'trees'); os.makedirs(out, exist_ok=True)
    for sp in SP:
        for lod in (0, 1):
            bpy.ops.wm.read_factory_settings(use_empty=True); im = T.image('leaves_philly', leaf_atlas()); im.pack(); obs, n = tree(sp, lod, im)
            f = os.path.join(out, f'tree_{sp}{lod}.glb'); bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_vertex_color='ACTIVE', export_all_vertex_colors=True); print('TREE', sp, lod, n, 'triangles', os.path.getsize(f) // 1024, 'KB')
