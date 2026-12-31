"""things.py — cars, suburban houses and street furniture
car slots: 0 paint 1 glass 2 tail light 3 rim 4 plate 5 tyre and trim 6 head light 7 chrome
house slots: 0 walls 1 roof 2 window 3 white trim 4 door 5 brick 6 shutter 7 foundation 8 steps"""
from kit import *

def loft(bm, rings, mat=0, close=True):
    """skin a list of equally long point rings"""
    R = [[bm.verts.new(p) for p in r] for r in rings]; n = len(R[0]); out = []
    for a, b in zip(R, R[1:]):
        for i in range(n): f = bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i])); f.material_index = mat; f.smooth = True; out.append(f)
    if close:
        for r in (R[0][::-1], R[-1]): f = bm.faces.new(r); f.material_index = mat
    return out

CARS = {  # half length, half width, belt (y, height) from front to back, cabin: (y, half width, height) x4, ride
    'sedan': dict(L=2.2, W=.9, belt=[(-2.2, .52), (-2.05, .7), (-.95, .86), (1.25, .9), (2.05, .86), (2.2, .62)], cab=[(-1.02, .74, .86), (-.28, .6, 1.38), (.78, .58, 1.39), (1.55, .72, .89)]),
    'hatch': dict(L=1.98, W=.86, belt=[(-1.98, .5), (-1.85, .7), (-.95, .88), (1.6, .95), (1.92, .9), (1.98, .55)], cab=[(-1.05, .72, .87), (-.35, .58, 1.43), (1.1, .57, 1.44), (1.75, .68, .95)]),
    'suv': dict(L=2.3, W=.97, belt=[(-2.3, .62), (-2.15, .9), (-1.05, 1.02), (2.05, 1.06), (2.25, 1.02), (2.3, .6)], cab=[(-1.1, .82, 1.01), (-.5, .7, 1.66), (1.75, .68, 1.68), (2.12, .8, 1.05)]),
    'van': dict(L=2.5, W=.98, belt=[(-2.5, .6), (-2.35, .92), (-1.55, 1.08), (2.35, 1.1), (2.46, 1.08), (2.5, .55)], cab=[(-1.75, .85, 1.05), (-.95, .78, 1.92), (2.2, .78, 1.95), (2.42, .86, 1.09)]),
    'pickup': dict(L=2.65, W=.98, belt=[(-2.65, .65), (-2.5, .93), (-1.3, 1.03), (.65, 1.05), (.75, 1.0), (2.6, 1.0), (2.65, .6)], cab=[(-1.35, .82, 1.02), (-.75, .7, 1.68), (.35, .7, 1.7), (.62, .8, 1.04)])}

def car(kind):
    C = CARS[kind]; L, W = C['L'], C['W']; bm = bmesh.new(); rings = []
    for i, (y, h) in enumerate(C['belt']):
        e = .8 if i in (0, len(C['belt']) - 1) else 1; w = W * (.86 if e < 1 else 1); lo = .3 if e == 1 else .36; rings.append([(-w * .5, y, h + .045 * e), (-w * .9, y, h + .005), (-w, y, h - .12), (-w, y, .46), (-w * .93, y, lo), (w * .93, y, lo), (w, y, .46), (w, y, h - .12), (w * .9, y, h + .005), (w * .5, y, h + .045 * e)])
    if HQ[0]: rings = hq.dense(rings, 4)
    loft(bm, rings); cb = C['cab']; q = [[(-w, y, z), (-w * .86, y, z + (.03 if i in (1, 2) else 0)), (w * .86, y, z + (.03 if i in (1, 2) else 0)), (w, y, z)] for i, (y, w, z) in enumerate(cb)]; V = [[bm.verts.new(p) for p in r] for r in q]; gl = []
    for a, b, k in ((0, 1, 'w'), (1, 2, 'r'), (2, 3, 'w')):
        A, B = V[a], V[b]; f = bm.faces.new((A[0], A[3], B[3], B[0])) if k == 'w' else None
        if k == 'w': gl.append((f, .055))
        elif HQ[0]: hq.roof(bm, cb[1], cb[2])
        else:
            for i in range(3): bm.faces.new((A[i], A[i + 1], B[i + 1], B[i])).smooth = True
    for r in V[1:3]: pass
    for s in (0, 3): f = bm.faces.new([V[i][s] for i in ((0, 1, 2, 3) if s else (3, 2, 1, 0))]); gl.append((f, .05))
    for f, t in gl:
        r = bmesh.ops.inset_individual(bm, faces=[f], thickness=t, depth=-.012); f.material_index = 1
    # split the side glass with a pillar
    yb = (cb[1][0] + cb[2][0]) / 2 + (.1 if kind != 'pickup' else .3)
    for s in (-1, 1): cube(bm, s * (cb[1][1] + cb[0][1]) / 2, yb, (cb[0][2] + cb[1][2]) / 2, .05, .07, cb[1][2] - cb[0][2], Matrix.Rotation(-s * math.atan((cb[0][1] - cb[1][1]) / (cb[1][2] - cb[0][2])), 4, 'Y'))
    wb = L * .61; wr = .33 if kind in ('sedan', 'hatch') else .38
    for y in (-wb, wb):
        for s in (-1, 1):
            if HQ[0]: hq.arch(bm, s, y, wr, W); hq.wheel(bm, s, y, wr, W); continue
            cyl(bm, (s * (W + .012), y, wr + .02), (s * (W - .05), y, wr + .02), wr + .07, wr + .07, 10, 5); cyl(bm, (s * (W - .2), y, wr), (s * (W + .03), y, wr), wr, wr, 10, 5); cyl(bm, (s * (W + .02), y, wr), (s * (W + .045), y, wr), wr * .6, wr * .52, 6, 3)
    h0, h1 = C['belt'][1][1], C['belt'][-2][1]
    for s in (-1, 1):
        cube(bm, s * W * .62, -L + .06, h0 - .1, W * .4, .16, .13, mat=6); cube(bm, s * W * .66, L - .05, h1 - .12, W * .34, .14, .15, mat=2); cube(bm, s * (W + .06), cb[0][0] + .42, cb[0][2] + .1, .17, .09, .12, mat=0); cube(bm, s * (W - .08), cb[0][0] + .43, cb[0][2] + .05, .26, .04, .04, mat=5); cube(bm, s * (W + .004), -.05, h1 - .26, .02, .16, .03, mat=7)
    cube(bm, 0, -L + .02, .4, W * 1.7, .12, .16, mat=5); cube(bm, 0, L - .02, .42, W * 1.7, .12, .16, mat=5); cube(bm, 0, -L + .05, h0 - .12, W * .7, .1, .12, mat=5); cube(bm, 0, L + .03, h1 - .16 if kind != 'pickup' else .62, .3, .02, .11, mat=4)
    if kind == 'pickup': cube(bm, 0, 1.65, 1.02, W * 1.62, 1.75, .06, mat=5)
    if HQ[0]: hq.carbits(bm, cube, cyl, W, L, C['belt'], cb, (-wb, wb), wr, 1 if kind == 'pickup' else 2)
    bm.normal_update(); o = obj_from_bm(bm, kind); o.matrix_world = Matrix.Rotation(math.pi, 4, 'Z'); bpy.context.view_layer.update(); return o

def house(k, lo=False):
    bm = bmesh.new(); H = .62; W, D = 1, 1
    def roof(w, d, z, h, y=0, x=0, along='x', ov=.05, mat=1, t=.03):  # gable, ridge along the given axis
        a, b = (w / 2 + ov, d / 2 + ov) if along == 'x' else (d / 2 + ov, w / 2 + ov); P = []
        for s in (-1, 1): P.append([(s * a, -b, 0), (s * a, 0, h), (s * a, b, 0), (s * a, b, -t), (s * a, 0, h - t), (s * a, -b, -t)])
        rot = (lambda p: (p[0] + x, p[1] + y, p[2] + z)) if along == 'x' else (lambda p: (-p[1] + x, p[0] + y, p[2] + z)); fs = loft(bm, [[rot(p) for p in r] for r in P], mat)
        for f in fs: f.smooth = False
        g = [[rot((s * (a - ov), -b + ov, -.001)), rot((s * (a - ov), 0, h * (b - ov) / b)), rot((s * (a - ov), b - ov, -.001))] for s in (-1, 1)]
        for r in g: f = bm.faces.new([bm.verts.new(p) for p in r]); f.material_index = 0
        if HQ[0] and not lo: hq.courses(bm, rot, a, b, h, mat)
    def win(x, z, y=-.5, w=.105, h=.105, sh=True, side=0):
        if lo:
            q = [(x - w / 2, y - .004, z - h / 2), (x + w / 2, y - .004, z - h / 2), (x + w / 2, y - .004, z + h / 2), (x - w / 2, y - .004, z + h / 2)] if not side else [(side * .504, x + side * a * w / 2, z + b_ * h / 2) for a, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f = bm.faces.new([bm.verts.new(p) for p in q]); f.material_index = 2; return
        if side: cube(bm, side * .5, x, z, .012, w + .03, h + .03, mat=3); cube(bm, side * .505, x, z, .012, w, h, mat=2); (HQ[0] and hq.sash(cube, bm, x, .5, z, w, h, side)); return
        cube(bm, x, y, z, w + .03, .012, h + .03, mat=3); cube(bm, x, y - .005, z, w, .012, h, mat=2)
        if HQ[0]: hq.sash(cube, bm, x, y, z, w, h)
        if sh: [cube(bm, x + s * (w / 2 + .036), y - .003, z, .034, .012, h + .02, mat=6) for s in (-1, 1)]
    cube(bm, 0, 0, -.2, .99, .99, .44, mat=7); cube(bm, 0, 0, H / 2, 1, 1, H, mat=0)
    if k == 0:  # centre-hall colonial
        roof(1, 1, H, .34); [win(x, .47) for x in (-.33, 0, .33)]; [win(x, .19) for x in (-.33, .33)]; cube(bm, 0, -.505, .15, .13, .02, .27, mat=4); cube(bm, 0, -.503, .15, .17, .012, .3, mat=3); cube(bm, 0, -.57, .33, .3, .17, .025, mat=3); [cube(bm, s * .13, -.64, .165, .022, .022, .31, mat=3) for s in (-1, 1)]; cube(bm, .36, .1, .82, .09, .14, .34, mat=5); cube(bm, 0, -.6, .012, .34, .22, .05, mat=8)
    if k == 1:  # stone and siding, front gable
        roof(1, 1, H, .3); cube(bm, -.24, -.53, .31, .46, .1, H, mat=0); roof(.46, .3, H, .27, -.43, -.24, 'y'); win(-.24, .45, -.582, .15, .13); win(-.24, .18, -.582, .2, .13); win(.27, .46); cube(bm, .27, -.62, .3, .5, .26, .025, mat=1); [cube(bm, x, -.72, .15, .025, .025, .3, mat=3) for x in (.05, .49)]; cube(bm, .27, -.62, .01, .5, .26, .04, mat=8); cube(bm, .14, -.505, .15, .12, .02, .27, mat=4); win(.36, .19, -.5, .13, .12, False); cube(bm, -.4, .2, .83, .1, .13, .34, mat=5)
    if k == 2:  # cape with dormers
        H2 = .44; bmesh.ops.scale(bm, verts=[v for v in bm.verts if v.co.z > .3], vec=(1, 1, H2 / H)); roof(1, 1, H2, .5)
        for x in (-.27, .27): cube(bm, x, -.3, .63, .2, .3, .2, mat=0); roof(.2, .3, .73, .1, -.3, x, 'y', .025); win(x, .63, -.452, .1, .11, False)
        [win(x, .22) for x in (-.33, .33)]; cube(bm, 0, -.505, .15, .13, .02, .27, mat=4); cube(bm, 0, -.503, .15, .17, .012, .3, mat=3); cube(bm, 0, -.58, .012, .26, .18, .05, mat=8); cube(bm, .0, .1, .9, .12, .12, .22, mat=5)
    top = (.47, .19) if k < 2 else (.22,)
    for s in (-1, 1):
        for y in (-.25, .25): [win(y, z, side=s) for z in top]
    for x in (-.3, .3): [cube(bm, x, .503, z, .11, .012, .11, mat=2) for z in top]
    bm.normal_update(); return obj_from_bm(bm, f'house{k}')

def prop(k):
    """slots: 0 red 1 dark metal 2 wood 3 blue 4 yellow 5 green 6 grey 7 white"""
    bm = bmesh.new()
    if k == 'hydrant': cyl(bm, (0, 0, 0), (0, 0, .08), .17, .17, 10, 4); cyl(bm, (0, 0, .08), (0, 0, .58), .12, .115, 10, 4); ball(bm, 0, 0, .58, .125, .125, .13, 10, 5, 4); cyl(bm, (0, 0, .69), (0, 0, .76), .035, .035, 5, 4); cyl(bm, (-.2, 0, .42), (.2, 0, .42), .06, .06, 7, 4); cyl(bm, (0, -.21, .4), (0, 0, .4), .08, .08, 8, 6)
    if k == 'bench':
        for i in range(4): cube(bm, 0, -.18 + i * .13, .47, 1.7, .1, .04, mat=2)
        for i in range(3): cube(bm, 0, .28 + i * .035, .6 + i * .13, 1.7, .035, .1, Matrix.Rotation(-.22, 4, 'X'), mat=2)
        for s in (-1, 1): cube(bm, s * .7, .02, .23, .05, .5, .46, mat=1); cube(bm, s * .7, .3, .62, .05, .05, .5, Matrix.Rotation(-.22, 4, 'X'), mat=1); cube(bm, s * .7, -.02, .66, .06, .46, .04, mat=1)
    if k == 'bin': cyl(bm, (0, 0, .05), (0, 0, .85), .27, .31, 12, 1, False); cyl(bm, (0, 0, .85), (0, 0, .93), .33, .33, 12, 5); ball(bm, 0, 0, .93, .31, .31, .12, 12, 5, 5); cube(bm, 0, -.29, .98, .28, .1, .1, mat=1)
    if k == 'mailbox': cube(bm, 0, 0, .72, .5, .46, .82, bevel=.03, mat=3); cyl(bm, (-.25, 0, 1.13), (.25, 0, 1.13), .23, .23, 12, 3); [cube(bm, x, y, .15, .06, .06, .32, mat=3) for x in (-.2, .2) for y in (-.18, .18)]; cube(bm, 0, -.225, 1.12, .36, .03, .05, mat=1); cube(bm, 0, -.234, .84, .26, .01, .16, mat=7)
    if k == 'newsbox': [(cube(bm, x, 0, .55, .42, .4, .72, bevel=.02, mat=m), cube(bm, x, -.2, .72, .32, .02, .26, mat=7), cyl(bm, (x, 0, 0), (x, 0, .22), .06, .06, 6, 1)) for x, m in ((-.46, 0), (0, 4), (.46, 3))]
    if k == 'planter': cube(bm, 0, 0, .28, 1.1, .5, .56, bevel=.03, mat=6); [ball(bm, x, y, .62, .2, .18, .17, 7, 5, 5) for x, y in ((-.34, 0), (0, .05), (.33, -.02))]; [ball(bm, x, y, .8, .06, .06, .06, 5, 4, m) for x, y, m in ((-.4, -.06, 0), (-.2, .05, 4), (.05, -.06, 0), (.28, .04, 4), (.4, -.05, 0))]
    if k == 'rack': [(cyl(bm, (x, 0, 0), (x, 0, .75), .028, .028, 6, 6, False), cyl(bm, (x - .02, 0, .75), (x + .52, 0, .75), .028, .028, 6, 6), cyl(bm, (x + .5, 0, 0), (x + .5, 0, .75), .028, .028, 6, 6, False)) for x in (-.75, .25)]
    if k == 'cone': cube(bm, 0, 0, .03, .42, .42, .05, mat=1); cyl(bm, (0, 0, .05), (0, 0, .7), .15, .03, 10, 0); cyl(bm, (0, 0, .3), (0, 0, .44), .105, .078, 10, 7, False)
    return obj_from_bm(bm, k)

def build():
    mi = lambda c, f: f.material_index
    for k in CARS: o = car(k); Mesh().add(o, mi).save('car_' + k); decimate(o, 170); Mesh().add(o, mi).save('car_' + k + '1')
    if HQ[0]: HQ[0] = 2  # houses are stretched by the game: no softened edges
    for k in range(3): Mesh().add(house(k), mi, flat=True).save(f'house{k}'); Mesh().add(house(k, True), mi, flat=True).save(f'house{k}b')
    if HQ[0]: HQ[0] = 1
    for k in ('hydrant', 'bench', 'bin', 'mailbox', 'newsbox', 'planter', 'rack', 'cone'): Mesh().add(prop(k), mi).save('prop_' + k)
