"""people.py — the people of the city: three builds, a face, ten heads of hair and hats, bags and coats. All parts share joints so the game can pose and mix them.
slots: 0 skin 1 shirt 2 trousers 3 shoes 4 hair 5 dark 6 white 7 accent 8 forearm (sleeve or skin) 9 shin (trouser or skin) 10 lips"""
from kit import *
HIP, KNEE, SH, EL = .93, .5, 1.41, 1.13

KIND = {'k': 'm'}; HAND = {'m': .2, 'f': .186, 'h': .213}; ARM = {'m': .182, 'f': .16, 'h': .214}  # how far out an arm starts, beside the hips and beside the waist
def isarm(ax, z):
    k = KIND['k']; return z < 1.5 and ax > (HAND[k] if z < .98 else ARM[k] if z < 1.3 else lerp(ARM[k], .155, min(1, (z - 1.3) / .06)))
lerp = lambda a, b, t: a + (b - a) * t
def cloth(co, slot):  # coats and skirts swing with the legs, less near the waist
    return (1 if co.x > 0 else -1, .72 * min(1, abs(co.x) / .09) * max(0, min(1, (.98 - co.z) / .3)), 0)
def limb(co, slot):
    x, z = co.x, co.z; ax = abs(x); s = 1 if x > 0 else -1; st = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, (v - a) / (b - a))))
    if isarm(ax, z):  # arm
        return (2 * s, st(.15, .205, ax) * st(1.47, 1.36, z), st(EL + .06, EL - .05, z))
    if z < 1.0: return (1 * s if ax > .001 else 1, st(.99, .84, z) * st(0, .03, ax), st(KNEE + .07, KNEE - .07, z))
    return (0, 0, 0)

def body(kind):
    b = {'m': dict(sh=.2, chest=(.165, .115), waist=(.14, .1), hip=(.145, .108), th=.082, arm=.05, neck=.055), 'f': dict(sh=.172, chest=(.142, .108), waist=(.112, .088), hip=(.158, .115), th=.083, arm=.042, neck=.045), 'h': dict(sh=.215, chest=(.19, .15), waist=(.205, .185), hip=(.19, .155), th=.105, arm=.062, neck=.066)}[kind]
    P = [(0, 0, .96, *b['hip']), (0, -.006, 1.12, *b['waist']), (0, 0, 1.3, *b['chest']), (0, .008, 1.42, b['chest'][0] * .82, b['chest'][1] * .8), (0, .012, 1.52, b['neck'], b['neck'])]; E = [(0, 1), (1, 2), (2, 3), (3, 4)]
    for s in (-1, 1):
        i = len(P); a, t = b['arm'], b['th']; P += [(s * b['sh'], .008, SH + .005, a * 1.25, a * 1.25), (s * (b['sh'] + .045), .012, EL, a * .92, a * .92), (s * (b['sh'] + .06), -.02, .9, a * .68, a * .72), (s * (b['sh'] + .058), -.035, .8, a * .62, a * .9)]; E += [(3, i), (i, i + 1), (i + 1, i + 2), (i + 2, i + 3)]
        i = len(P); P += [(s * .088, 0, .84, t, t * 1.05), (s * .095, -.006, KNEE, t * .72, t * .78), (s * .097, .012, .28, t * .64, t * .72), (s * .098, .01, .07, t * .55, t * .62)]; E += [(0, i), (i, i + 1), (i + 1, i + 2), (i + 2, i + 3)]
    return skin('body_' + kind, P, E, 2 if HQ[0] else 1), b

def cutslots(o, planes):
    bm = bmesh.new(); bm.from_mesh(o.data)
    for z in planes: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z), plane_no=(0, 0, 1), dist=.002)
    bm.to_mesh(o.data); bm.free()

def slot(c, f):
    ax = abs(c.x); arm = isarm(ax + .004, c.z)
    if arm: return 0 if c.z < .885 else 8 if c.z < EL + .02 else 1
    if c.z > 1.475: return 0
    if c.z > .955: return 1
    return 2 if c.z > KNEE - .06 else 9 if c.z > .1 else 3

def shoes():
    bm = bmesh.new()
    for s in (-1, 1):
        cube(bm, s * .1, -.055, .055, .1, .265, .09, bevel=.028, mat=3); cube(bm, s * .1, -.055, .012, .106, .275, .028, mat=6)
    o = obj_from_bm(bm, 'shoes'); return o

def head(b):
    bm = bmesh.new(); H = 1.645
    if HQ[0]: hq.headshape(bm, H, b); return obj_from_bm(bm, 'head')
    ball(bm, 0, 0, H, .079, .096, .117, 11, 8, 0)
    for v in bm.verts:  # jaw, cheeks, back of the skull
        d = v.co.z - H
        if d < 0: k = -d / .117; v.co.x *= 1 - .3 * k * k; v.co.y = v.co.y * (1 - .16 * k * k) - .012 * k
        if v.co.y > 0 and d > 0: v.co.y *= 1.06
    cyl(bm, (0, .012, 1.47), (0, 0, 1.58), b['neck'] * .98, b['neck'] * .9, 8, 0, False)
    for s in (-1, 1):
        ball(bm, s * .031, -.0835, H + .012, .0125, .007, .0085, 6, 4, 6); ball(bm, s * .031, -.0885, H + .012, .0066, .005, .0072, 5, 4, 5); cube(bm, s * .032, -.0885, H + .033, .029, .007, .0065, Matrix.Rotation(s * -.12, 4, 'Y'), mat=4); ball(bm, s * .08, .008, H - .002, .011, .02, .027, 5, 4, 0)
    n = cube(bm, 0, -.099, H - .012, .02, .03, .034, mat=0)
    for v in n:
        if v.co.z > H - .01 and v.co.y < -.1: v.co.y += .016
        if v.co.z > H - .01: v.co.x *= .5
    cube(bm, 0, -.0875, H - .0475, .04, .009, .008, mat=10); return obj_from_bm(bm, 'head')

def hair(kind):
    bm = bmesh.new(); H = 1.645
    def cap(sx, sy, sz, zmin, front, mat=4, u=12, v=9, dz=0, dy=0):
        ball(bm, 0, dy, H + dz, sx, sy, sz, u, v, mat); kill = [f for f in bm.faces if (lambda c: c.z < H + zmin or (c.y < front and c.z < H + .052))(f.calc_center_median())]; bmesh.ops.delete(bm, geom=kill, context='FACES')
    if kind == 'short': cap(.0855, .106, .126, -.03, -.03)
    if kind == 'crop': cap(.083, .102, .122, .0, -.02)
    if kind == 'side': cap(.089, .11, .131, -.045, -.02); ball(bm, .026, -.05, H + .1, .055, .05, .028, 8, 5, 4)
    if kind == 'long':
        cap(.09, .109, .129, -.06, -.02); cube(bm, 0, .062, H - .1, .165, .06, .25, bevel=.025, mat=4)
        for s in (-1, 1): cube(bm, s * .076, .012, H - .1, .028, .08, .2, bevel=.011, mat=4)
    if kind == 'bob':
        cap(.093, .112, .13, -.075, -.025)
        for s in (-1, 1): cube(bm, s * .08, .01, H - .045, .026, .1, .1, bevel=.011, mat=4)
    if kind == 'bun': cap(.0855, .106, .126, -.03, -.03); ball(bm, 0, .07, H + .115, .045, .045, .042, 8, 6, 4)
    if kind == 'pony': cap(.0855, .106, .126, -.03, -.03); ball(bm, 0, .125, H + .02, .03, .035, .035, 6, 5, 4); ball(bm, 0, .135, H - .08, .032, .028, .1, 7, 6, 4)
    if kind == 'fro': ball(bm, 0, .018, H + .045, .14, .142, .135, 12, 9, 4); kill = [f for f in bm.faces if f.calc_center_median().y < -.055 and f.calc_center_median().z < H + .062]; bmesh.ops.delete(bm, geom=kill, context='FACES')
    if kind == 'braids':
        cap(.087, .107, .127, -.02, -.03)
        for i in range(7): a = math.pi * (i / 6) ; ball(bm, math.cos(a) * .078, .035 + math.sin(a) * .06, H - .07, .013, .013, .115, 5, 5, 4)
    if kind == 'beard': ball(bm, 0, -.03, H - .068, .062, .066, .055, 9, 6, 4); kill = [f for f in bm.faces if f.calc_center_median().z > H - .035]; bmesh.ops.delete(bm, geom=kill, context='FACES')
    if kind == 'beanie': cap(.092, .113, .135, .02, .5, 7); [f for f in bm.faces]; cyl(bm, (0, .002, H + .018), (0, .002, H + .056), .098, .096, 14, 7, False); ball(bm, 0, 0, H + .142, .026, .026, .024, 6, 5, 6)
    if kind == 'capb': cap(.09, .11, .128, .03, .5, 7); cube(bm, 0, -.135, H + .044, .125, .1, .01, Matrix.Rotation(.12, 4, 'X'), mat=7)
    if kind == 'hijab': ball(bm, 0, .012, H - .002, .1, .116, .137, 12, 9, 7); kill = [f for f in bm.faces if f.calc_center_median().y < -.052 and abs(f.calc_center_median().x) < .066 and H - .085 < f.calc_center_median().z < H + .062]; bmesh.ops.delete(bm, geom=kill, context='FACES'); cyl(bm, (0, .01, 1.42), (0, .008, 1.57), .15, .085, 12, 7, False)
    if kind == 'hood': ball(bm, 0, .055, H - .13, .105, .085, .06, 10, 6, 1)
    return obj_from_bm(bm, kind)

def strands(o, kind):
    """locks of hair instead of a smooth cap"""
    for v in o.data.vertices:
        c = v.co; d = Vector((c.x, c.y - .01, c.z - 1.62)); a = math.atan2(d.x, -d.y)
        if kind == 'fro': c += d.normalized() * (.0055 * math.sin(a * 13) * math.sin(c.z * 160) + .003 * math.sin(a * 31 + c.z * 260))
        elif kind != 'hood': c += d.normalized() * (.0024 * math.sin(a * 19 + c.z * 46) + .001)
    return o

def extra(kind):
    bm = bmesh.new()
    if kind == 'pack': cube(bm, 0, .185, 1.24, .28, .15, .4, bevel=.045, mat=7); cube(bm, 0, .27, 1.16, .2, .05, .18, bevel=.02, mat=7); [cube(bm, s * .105, -.115, 1.31, .035, .014, .24, mat=5) for s in (-1, 1)]
    if kind == 'tote': cube(bm, .285, -.01, .62, .07, .3, .32, bevel=.012, mat=7); [cyl(bm, (.262, y, .77), (.262, y * .3, .84), .007, .007, 4, 7, False) for y in (-.1, .1)]
    if kind == 'coat':
        r = bmesh.ops.create_cone(bm, cap_ends=False, segments=28 if HQ[0] else 12, radius1=.25, radius2=.185, depth=.4, matrix=Matrix.Translation((0, 0, .84)) @ Matrix.Diagonal((1, .92, 1, 1)))
        for f in bm.faces: f.material_index = 1; f.smooth = True
    if kind == 'skirt':
        r = bmesh.ops.create_cone(bm, cap_ends=False, segments=28 if HQ[0] else 12, radius1=.25, radius2=.165, depth=.42, matrix=Matrix.Translation((0, 0, .77)) @ Matrix.Diagonal((1, .92, 1, 1)))
        for f in bm.faces: f.material_index = 2; f.smooth = True
    if kind == 'glasses': [cyl(bm, (s * .032, -.101, 1.656), (s * .032, -.104, 1.656), .021, .021, 9, 5) for s in (-1, 1)]; cube(bm, 0, -.102, 1.66, .02, .004, .004, mat=5); [cube(bm, s * .072, -.055, 1.66, .005, .09, .006, mat=5) for s in (-1, 1)]
    if kind == 'scarf': cyl(bm, (0, .008, 1.45), (0, .004, 1.535), .098, .085, 10, 7); cube(bm, .045, -.112, 1.33, .06, .02, .24, bevel=.006, mat=7)
    return obj_from_bm(bm, kind)

def build():
    mi = lambda c, f: f.material_index
    for k in 'mfh':
        KIND['k'] = k; fine = HQ[0]; o, b = body(k); hi = o; lo = o.copy(); lo.data = o.data.copy(); bpy.context.scene.collection.objects.link(lo); P = [.955, KNEE - .06, .1, EL + .02, .885, 1.475]
        decimate(hi, 1900 if fine else 470); cutslots(hi, P); decimate(lo, 150); cutslots(lo, [.955, .1, .885])
        for q in (hi, lo):  # clothes sit a little proud of the skin
            bm = bmesh.new(); bm.from_mesh(q.data); bm.normal_update()
            for v in bm.verts:
                if v.co.z > .95 and v.co.z < 1.46 and v.co.z > (EL + .02 if abs(v.co.x) > .2 else 0): v.co += v.normal * (.008 * min(1, max(0, (v.co.z - EL - .02) / .12)) if fine and abs(v.co.x) > .2 else .008)
            for f in bm.faces: f.smooth = True
            bm.to_mesh(q.data); bm.free()
        h = head(b); sh = shoes(); M = Mesh().add(hi, slot, limb).add(sh, mi, limb).add(h, mi)
        if fine:  # fingers and laces
            bm = bmesh.new(); hq.hands(bm, b); M.add(obj_from_bm(bm, 'hands'), mi, limb); bm = bmesh.new()
            for s in (-1, 1): [cube(bm, s * .1, -.085 - i * .024, .103 - i * .003, .05, .007, .006, mat=6) for i in range(4)]
            M.add(obj_from_bm(bm, 'laces'), mi, limb)
        M.save('body_' + k, limb=True)
        hl = h.copy(); hl.data = h.data.copy(); bpy.context.scene.collection.objects.link(hl); decimate(hl, 70); sl = sh.copy(); sl.data = sh.data.copy(); bpy.context.scene.collection.objects.link(sl); decimate(sl, 24); Mesh().add(lo, slot, limb).add(sl, lambda c, f: 3, limb).add(hl, lambda c, f: 0).save('body_' + k + '1', limb=True)
    for k in ('short', 'crop', 'side', 'long', 'bob', 'bun', 'pony', 'fro', 'braids', 'beard', 'beanie', 'capb', 'hijab', 'hood'): o = hair(k); o = strands(o, k) if HQ[0] and k not in ('beanie', 'capb', 'hijab') else o; Mesh().add(o, mi).save('hair_' + k); decimate(o, 46); Mesh().add(o, mi).save('hair_' + k + '1')
    for k in ('pack', 'tote', 'coat', 'skirt', 'glasses', 'scarf'): Mesh().add(extra(k), mi, (lambda c, s: (2, 1, 1)) if k == 'tote' else cloth if k in ('coat', 'skirt') else None).save('x_' + k, limb=k in ('tote', 'coat', 'skirt'))
