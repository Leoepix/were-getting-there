"""trees.py — six plants, each at three levels of detail: branches grown with the Skin modifier and leaf cards, a light version, and a rendered picture for the distance"""
from kit import *
import random, os, tempfile
AW, AH = 1024, 512
def leaf_atlas():
    """four leaf clusters drawn leaf by leaf: broad oak, pointed maple, small round pear, spruce bough"""
    S = 512; out = np.zeros((AH, AW, 4), np.float32); rng = np.random.default_rng(7)
    shapes = {0: lambda t: .42 * (1 + .22 * np.cos(6 * t)) * (1 + .5 * np.cos(t)) * .62, 1: lambda t: .30 * (1 + .5 * np.abs(np.cos(2.5 * t)) ** 1.5) * 1.05, 2: lambda t: .36 * (1 + .25 * np.cos(t)), 3: None}
    for c in range(4):
        L = np.zeros((S, S)); A = np.zeros((S, S)); yy, xx = np.mgrid[0:S, 0:S]
        if c < 3:
            n, sz = ((88, 78), (74, 92), (150, 52))[c]
            for i in range(n):
                f = i / n; a = rng.uniform(0, 6.283); r = (1 - f) ** .5 * S * .41 * rng.uniform(.5, 1.0) if i > 6 else S * .4 * rng.uniform(.8, 1); cx, cy = S / 2 + math.cos(a) * r, S / 2 + math.sin(a) * r; rot = a + rng.uniform(-.9, .9); q = sz * rng.uniform(.75, 1.2); x0, x1, y0, y1 = [int(max(0, min(S, v))) for v in (cx - q, cx + q, cy - q, cy + q)]
                dx, dy = xx[y0:y1, x0:x1] - cx, yy[y0:y1, x0:x1] - cy; u = (dx * math.cos(rot) + dy * math.sin(rot)) / q; v = (-dx * math.sin(rot) + dy * math.cos(rot)) / q; t = np.arctan2(v * 1.5, u); d = np.hypot(u, v * 1.5); m = d < shapes[c](t) * 1.35; b = .52 + .4 * f + rng.uniform(-.09, .09); s = b * (1 - .16 * (np.abs(v) < .02)) * (1 - .12 * (v > 0)) * (1 - .1 * d)
                L[y0:y1, x0:x1] = np.where(m, s, L[y0:y1, x0:x1]); A[y0:y1, x0:x1] = np.where(m, 1, A[y0:y1, x0:x1])
        else:
            for k in range(26):
                t = k / 25; cx = S * (.06 + .88 * t); h = S * .34 * (1 - t * .75)
                for sd in (-1, 1):
                    for j in range(16):
                        w = j / 15; x = cx + w * h * .55; y = S / 2 + sd * w * h; q = 13; x0, x1, y0, y1 = [int(max(0, min(S, v))) for v in (x - q, x + q, y - q, y + q)]
                        if x1 <= x0 or y1 <= y0: continue
                        dx, dy = xx[y0:y1, x0:x1] - x, yy[y0:y1, x0:x1] - y; u = dx * .6 + dy * sd * .8; v = -dx * .8 * sd + dy * .6; m = (np.abs(v) < 3.6) & (np.abs(u) < q); b = .5 + .4 * w + rng.uniform(-.08, .08); L[y0:y1, x0:x1] = np.where(m, b, L[y0:y1, x0:x1]); A[y0:y1, x0:x1] = np.where(m, 1, A[y0:y1, x0:x1])
        l = L.reshape(256, 2, 256, 2).sum((1, 3)); a = A.reshape(256, 2, 256, 2).sum((1, 3)); l = np.where(a > 0, l / np.maximum(a, 1e-6), l[a > 0].sum() / a[a > 0].sum() if (a > 0).any() else .7); col = np.stack([l, l, l * .96, a / 4], -1); out[AH - 256:, c * 256:(c + 1) * 256] = col[::-1]
    return out   # rows bottom-up, as Blender stores them: leaves fill the top half

def image(name, a):
    im = bpy.data.images.new(name, a.shape[1], a.shape[0], alpha=True); im.alpha_mode = 'STRAIGHT'; im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(a.astype(np.float32).ravel()); im.update(); return im

SP = {  # cell, blobs (x, y, z, r, rz), trunk height, trunk radius, card size, cards near/mid
    'oak': (0, [(0, 0, 2.7, 1.05, .85), (.75, .2, 2.35, .72, .58), (-.72, -.25, 2.4, .74, .58), (.1, -.7, 2.45, .68, .55), (-.1, .7, 2.5, .7, .55)], 1.45, .15, 1.15, (66, 20)),
    'maple': (1, [(0, 0, 2.65, .95, 1.05), (.42, .3, 2.1, .72, .6), (-.45, -.2, 2.15, .72, .6), (.05, 0, 3.35, .55, .55)], 1.25, .125, 1.05, (62, 18)),
    'plane': (0, [(0, 0, 3.0, .85, .75), (.7, -.2, 2.5, .62, .55), (-.65, .3, 2.65, .62, .55), (-.1, -.65, 2.35, .55, .48), (.15, .3, 3.65, .55, .45)], 1.7, .135, 1.1, (58, 18)),
    'pear': (2, [(0, 0, 2.3, .62, .95), (0, 0, 1.75, .6, .5), (0, 0, 3.05, .4, .5)], 1.05, .085, .92, (44, 14)),
    'spruce': (3, None, .5, .11, 1.25, (0, 0)),
    'bush': (2, [(0, 0, .42, .62, .42), (.35, .15, .36, .42, .34), (-.36, -.1, .34, .42, .32)], 0, .03, .72, (26, 9))}

def branches(sp, rng, lod):
    cell, blobs, th, tr, cs, n = SP[sp]
    if sp == 'spruce': bm = bmesh.new(); cyl(bm, (0, 0, -.35), (0, 0, 3.4), .11, .015, 6 if lod == 0 else 4, 0, False); return obj_from_bm(bm, 't')
    if sp == 'bush': return None
    if lod: bm = bmesh.new(); cyl(bm, (0, 0, -.35), (0, 0, th + .9), tr, tr * .45, 5, 0, False); return obj_from_bm(bm, 't')
    P = [(0, 0, -.35, tr * 1.5, tr * 1.5), (0, 0, .12, tr, tr), (.03, .02, th * .6, tr * .82, tr * .82), (0, 0, th, tr * .75, tr * .75), (.02, 0, blobs[0][2] + .1, tr * .4, tr * .4)]; E = [(0, 1), (1, 2), (2, 3), (3, 4)]
    for b in blobs[1:]:
        i = len(P); m = Vector(b[:3]); P += [(m.x * .45, m.y * .45, lerp(th, m.z, .5), tr * .4, tr * .4), (m.x, m.y, m.z, tr * .2, tr * .2)]; E += [(3, i), (i, i + 1)]
    o = skin('trunk', P, E, 1 if HQ[0] else 0); return decimate(o, 420 if HQ[0] else 96)
lerp = lambda a, b, t: a + (b - a) * t

def cards(sp, rng, lod):
    cell, blobs, th, tr, cs, n = SP[sp]; bm = bmesh.new(); uv = bm.loops.layers.uv.new('uv'); u0 = cell / 4; du = 1 / 4; info = []
    def quad(c, right, up, w, h, shade, bend=0):
        vs = [bm.verts.new(c + right * sx * w / 2 + up * sy * h / 2) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f = bm.faces.new(vs); f.smooth = True
        for l, (a, b) in zip(f.loops, ((0, 0), (1, 0), (1, 1), (0, 1))): l[uv].uv = (u0 + (a * .98 + .01) * du, .5 + (b * .98 + .01) * .5)
        info.append(shade)
    if sp == 'spruce':
        T = (15 if HQ[0] else 12) if lod == 0 else 6
        for t in range(T):
            f = t / (T - 1); z = lerp(.62, 3.45, f); R = lerp(1.15, .22, f); k = (8 if f < .6 else 6) if lod == 0 else 5
            for i in range(k): a = (i + t * .5) / k * 6.283 + rng.uniform(-.12, .12); d = Vector((math.cos(a), math.sin(a), -.42)).normalized(); s = Vector((-math.sin(a), math.cos(a), 0)); quad(Vector((0, 0, z)) + d * R * .5, d, s, R * 1.02, R * (1.12 if lod == 0 else 1.6), .72 + .26 * f)
    else:
        N = round(n[lod] * (1.3 if HQ[0] and not lod else 1)); w = [b[3] ** 2 for b in blobs]; tot = sum(w); size = cs * ((.9 if HQ[0] else 1) if lod == 0 else 1.62)
        for bi, b in enumerate(blobs):
            m = max(2, round(N * w[bi] / tot))
            for i in range(m):
                y = 1 - 2 * (i + .5) / m; r = math.sqrt(1 - y * y); a = i * 2.39996 + bi; d = Vector((math.cos(a) * r, math.sin(a) * r, y)); c = Vector(b[:3]) + Vector((d.x * b[3], d.y * b[3], d.z * b[4])) * (.82 if lod == 0 else .62)
                nrm = (d + Vector([rng.uniform(-.45, .45) for _ in range(3)])).normalized(); up = nrm.cross(Vector((0, 0, 1))); up = up.normalized() if up.length > .1 else Vector((1, 0, 0)); rt = nrm.cross(up); t = rng.uniform(0, 6.283); quad(c, up * math.cos(t) + rt * math.sin(t), rt * math.cos(t) - up * math.sin(t), size * rng.uniform(.85, 1.15), size * rng.uniform(.85, 1.15), min(1, .5 + .32 * (d.z * .5 + .5) + .22 * (c.z - blobs[0][2] + .8)))
    o = obj_from_bm(bm, 'leaves'); return o, info

def build():
    atlas = leaf_atlas(); im = image('leaves', atlas); sc = bpy.context.scene; tmp = tempfile.mkdtemp(); shots = {}
    mt = bpy.data.materials.new('leaf'); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = im; at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'shade'; mu = nt.nodes.new('ShaderNodeMixRGB'); mu.blend_type = 'MULTIPLY'; mu.inputs[0].default_value = 1; em = nt.nodes.new('ShaderNodeEmission'); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); gt = nt.nodes.new('ShaderNodeMath'); gt.operation = 'GREATER_THAN'; gt.inputs[1].default_value = .5
    lk = nt.links.new; lk(tx.outputs['Color'], mu.inputs[1]); lk(at.outputs['Color'], mu.inputs[2]); lk(mu.outputs[0], em.inputs[0]); lk(tx.outputs['Alpha'], gt.inputs[0]); lk(gt.outputs[0], mx.inputs[0]); lk(tr.outputs[0], mx.inputs[1]); lk(em.outputs[0], mx.inputs[2]); lk(mx.outputs[0], ou.inputs[0])
    bk = bpy.data.materials.new('bark'); bk.use_nodes = True; bn = bk.node_tree; bn.nodes.clear(); e2 = bn.nodes.new('ShaderNodeEmission'); e2.inputs[0].default_value = (.2, .16, .13, 1); o2 = bn.nodes.new('ShaderNodeOutputMaterial'); bn.links.new(e2.outputs[0], o2.inputs[0])
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.transparent_max_bounces = 40; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.resolution_x, sc.render.resolution_y = 170, 256
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = 4.6; cam.location = (0, -20, 2.0); cam.rotation_euler = (math.pi / 2, 0, 0)
    for k, sp in enumerate(SP):
        blobs = SP[sp][1]; cen = Vector((0, 0, 1.7 if sp == 'spruce' else blobs[0][2] - .25))
        for lod in (0, 1):
            rng = random.Random(31 + k); b = branches(sp, rng, lod); o, info = cards(sp, rng, lod); M = Mesh()
            if b: M.add(b, 0)
            nf = (lambda co, no: Vector((co.x, co.y, .75)).normalized()) if sp == 'spruce' else lambda co, no: ((co - cen).normalized() * .9 + Vector((0, 0, .25))).normalized()
            M.add(o, lambda c, f: max(1, min(255, round(info[f.index] * 255))), None, nf, uvlayer=True)
            for i in range(len(M.uv)):
                if M.slot[i] == 0: M.uv[i] = (0, 0)
            M.save(f'tree_{sp}{lod}', uv=True)
            if lod == 0:  # picture for the distance
                at = o.data.color_attributes.new('shade', 'FLOAT_COLOR', 'CORNER')
                for f in o.data.polygons:
                    for l in f.loop_indices: at.data[l].color = (info[f.index],) * 3 + (1,)
                o.data.materials.append(mt); [b and b.data.materials.append(bk)]
                for q in sc.objects: q.hide_render = q not in (o, b)
                sc.render.filepath = f'{tmp}/{sp}.png'; bpy.ops.render.render(write_still=True); r = bpy.data.images.load(f'{tmp}/{sp}.png'); r.colorspace_settings.name = 'Non-Color'; a = np.empty(170 * 256 * 4, np.float32); r.pixels.foreach_get(a); a = a.reshape(256, 170, 4); m = a[..., 3] > .4; mean = a[m][:, :3].mean(0); a[..., :3] = np.where(a[..., 3:4] > .08, a[..., :3], mean); atlas[:256, k * 170:(k + 1) * 170] = a
        S = Mesh(); u0, u1 = (k * 170 + 1) / AW, ((k + 1) * 170 - 1) / AW; w = 4.6 * 170 / 256 / 2; z0, z1 = 2.0 - 2.3, 2.0 + 2.3
        for ang in (0, math.pi / 2):
            c, s = math.cos(ang) * w, math.sin(ang) * w; q = [((-c, z0, -s), (u0, .002)), ((c, z0, s), (u1, .002)), ((c, z1, s), (u1, .498)), ((-c, z1, -s), (u0, .498))]; vs = [(p, Vector((p[0] * .5 / w, .8, p[2] * .5 / w)).normalized(), 255, uv, (0, 0, 0)) for p, uv in q]; S.tri([vs[0], vs[1], vs[2]]); S.tri([vs[0], vs[2], vs[3]])
        S.save(f'tree_{sp}2', uv=True)
    f = image('atlas', atlas); p = f'{tmp}/atlas.png'; f.filepath_raw = p; f.file_format = 'PNG'; f.save(); return 'data:image/png;base64,' + base64.b64encode(open(p, 'rb').read()).decode()
