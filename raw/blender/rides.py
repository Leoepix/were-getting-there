"""rides.py — version 5: the cars you can buy, the motorbike and quad, the sky train, the bullet train and what holds them up.
car slots as in things.py: 0 paint 1 glass 2 tail light 3 rim 4 plate 5 tyre and trim 6 head light 7 chrome
train slots: 0 body (painted with the line's colour) 1 glass 2 white 3 dark 4 grey 5 head light 6 tail light 7 warm light"""
from kit import *
from things import loft

# belt: (y, shoulder height, width factor, floor) front to back; cab: (y, half width, height) x4
RIDES = {
    'coupe': dict(L=2.32, W=.96, wr=.37, wb=(-1.42, 1.38), belt=[(-2.32, .5, .86, .3), (-2.24, .7, .95, .22), (-1.42, .82, 1, .2), (-.75, .85, .97, .2), (.2, .84, .96, .2), (1.3, .92, 1.03, .2), (2.1, .9, .98, .24), (2.32, .66, .88, .34)], cab=[(-.72, .74, .85), (.02, .6, 1.27), (.85, .56, 1.27), (1.75, .62, .93)]),
    'sport': dict(L=2.2, W=.99, wr=.35, wb=(-1.36, 1.32), belt=[(-2.2, .36, .8, .2), (-2.05, .5, .94, .15), (-1.36, .74, 1.02, .14), (-.7, .72, .95, .14), (.3, .72, .97, .14), (1.3, .84, 1.06, .14), (2.05, .82, .98, .2), (2.2, .6, .9, .28)], cab=[(-1.0, .74, .72), (.0, .56, 1.12), (.5, .53, 1.12), (1.75, .42, .86)]),
    'hyper': dict(L=2.3, W=1.03, wr=.36, wb=(-1.42, 1.4), belt=[(-2.3, .26, .8, .15), (-2.0, .42, .96, .12), (-1.42, .68, 1.03, .12), (-.8, .6, .93, .12), (.3, .64, .95, .12), (1.4, .8, 1.06, .12), (2.12, .78, 1.0, .22), (2.3, .58, .94, .32)], cab=[(-1.25, .66, .58), (-.1, .46, 1.05), (.35, .44, 1.05), (1.9, .24, .84)]),
    'lux': dict(L=2.72, W=1.0, wr=.4, wb=(-1.68, 1.62), belt=[(-2.72, .62, .9, .3), (-2.62, .86, .97, .24), (-1.68, .95, 1, .22), (-.8, .97, 1, .22), (1.0, .97, 1, .22), (1.7, .95, 1, .22), (2.55, .86, .96, .26), (2.72, .66, .88, .34)], cab=[(-.92, .8, .96), (-.2, .64, 1.5), (1.0, .62, 1.51), (1.85, .74, .95)]),
    'classic': dict(L=2.75, W=.99, wr=.36, wb=(-1.6, 1.5), belt=[(-2.75, .6, .92, .32), (-2.68, .84, .98, .28), (-1.6, .9, 1, .26), (-.6, .9, 1, .26), (.9, .9, 1, .26), (1.5, .94, 1, .26), (2.6, .86, .97, .3), (2.75, .62, .92, .36)], cab=None),
}

def wheel(bm, s, y, wr, W, lo):
    if HQ[0] and not lo: hq.arch(bm, s, y, wr, W); hq.wheel(bm, s, y, wr, W); return
    x = s * W; n = 10 if lo else 16
    cyl(bm, (x + s * .012, y, wr + .02), (x - s * .07, y, wr + .02), wr + .065, wr + .065, n, 5); cyl(bm, (x - s * .22, y, wr), (x + s * .03, y, wr), wr, wr, n, 5)
    if lo: cyl(bm, (x + s * .02, y, wr), (x + s * .045, y, wr), wr * .66, wr * .6, 6, 3); return
    cyl(bm, (x + s * .028, y, wr), (x + s * .036, y, wr), wr * .74, wr * .74, 14, 5)
    for k in range(5):  # five spokes
        a = k / 5 * math.tau + .3; d = wr * .36; cube(bm, x + s * .045, y + math.sin(a) * d, wr + math.cos(a) * d, .022, .075, wr * .7, Matrix.Rotation(-a, 4, 'X'), mat=3)
    cyl(bm, (x + s * .03, y, wr), (x + s * .062, y, wr), wr * .2, wr * .15, 8, 7)

def car(kind, lo=False):
    C = RIDES[kind]; L, W, wr = C['L'], C['W'], C['wr']; bm = bmesh.new(); rings = []
    for y, h, k, f in C['belt']:
        w = W * k; crown = .05 if h > .5 else .02
        rings.append([(-w * .42, y, h + crown), (-w * .82, y, h + crown * .35), (-w * .97, y, h - .06), (-w, y, h - .16 if h > .5 else h - .08), (-w * .965, y, max(f + .12, h * .5)), (-w * .92, y, f), (w * .92, y, f), (w * .965, y, max(f + .12, h * .5)), (w, y, h - .16 if h > .5 else h - .08), (w * .97, y, h - .06), (w * .82, y, h + crown * .35), (w * .42, y, h + crown)])
    if HQ[0] and not lo: rings = hq.dense(rings, 5)
    loft(bm, rings); cb = C['cab']; h = lambda y: next((a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]) for a, b in zip(C['belt'], C['belt'][1:]) if a[0] <= y <= b[0]), .8)
    if cb:
        V = [[bm.verts.new(p) for p in ((-w, y, z), (-w * .84, y, z + (.035 if i in (1, 2) else .0)), (w * .84, y, z + (.035 if i in (1, 2) else .0)), (w, y, z))] for i, (y, w, z) in enumerate(cb)]; gl = []
        for a, b, g in ((0, 1, 1), (1, 2, 0), (2, 3, 1)):
            A, B = V[a], V[b]
            if g: gl.append((bm.faces.new((A[0], A[3], B[3], B[0])), .05))
            elif HQ[0] and not lo: hq.roof(bm, cb[1], cb[2])
            else:
                for i in range(3): bm.faces.new((A[i], A[i + 1], B[i + 1], B[i])).smooth = True
        for s in (0, 3): gl.append((bm.faces.new([V[i][s] for i in ((0, 1, 2, 3) if s else (3, 2, 1, 0))]), .045))
        for f, t in gl: bmesh.ops.inset_individual(bm, faces=[f], thickness=t, depth=-.012); f.material_index = 1
        yb = cb[2][0] - .12
        for s in (-1, 1): cube(bm, s * (cb[1][1] + cb[0][1]) / 2, yb, (cb[0][2] + cb[1][2]) / 2, .05, .07, cb[1][2] - cb[0][2], Matrix.Rotation(-s * math.atan((cb[0][1] - cb[1][1]) / (cb[1][2] - cb[0][2])), 4, 'Y'))
    for y in C['wb']:
        for s in (-1, 1): wheel(bm, s, y, wr, W, lo)
    hf, hb = C['belt'][1][1], C['belt'][-2][1]; yf, yr = -L, L
    if kind == 'coupe':
        cube(bm, 0, yf + .03, .52, W * 1.62, .1, .2, mat=5); [cube(bm, s * W * .66, yf + .04, .55, .2, .1, .13, mat=6) for s in (-1, 1)]; cube(bm, 0, yf + .05, .3, W * 1.7, .16, .1, mat=5); cube(bm, 0, yr - .03, .74, W * 1.6, .1, .13, mat=5); [cube(bm, s * W * (.3 + .17 * i), yr - .015, .74, .12, .1, .1, mat=2) for s in (-1, 1) for i in range(3)]; cube(bm, 0, -1.25, .885, .5, .75, .07, Matrix.Rotation(-.03, 4, 'X'), bevel=.02, mat=0); cube(bm, 0, 2.18, 1.0, W * 1.7, .26, .035, mat=0); [cube(bm, s * W * .7, 2.18, .95, .05, .16, .1, mat=0) for s in (-1, 1)]; [cube(bm, s * .22, -.2, .001 + 1.31 - .9 + .9, .001, .001, .001) for s in ()]
        [cyl(bm, (s * .5, yr - .1, .3), (s * .5, yr + .05, .3), .05, .05, 8, 7) for s in (-1, 1)]
    if kind in ('sport', 'hyper'):
        cube(bm, 0, yf + .08, .24, W * 1.5, .2, .1, mat=5); [cube(bm, s * W * .66, -1.92 if kind == 'sport' else -1.86, .53 if kind == 'sport' else .47, .16, .34, .05, Matrix.Rotation(.32, 4, 'X') @ Matrix.Rotation(s * .25, 4, 'Z'), mat=6) for s in (-1, 1)]
        cube(bm, 0, yr - .02, .66, W * 1.66, .08, .05, mat=2); cube(bm, 0, yr - .04, .46, W * 1.5, .12, .2, mat=5); [cube(bm, s * (W + .01), .75, .56, .05, .42, .2, Matrix.Rotation(.25, 4, 'X'), mat=5) for s in (-1, 1)]; [cube(bm, s * (W - .03), 0, .2, .08, 1.9, .08, mat=5) for s in (-1, 1)]; [cyl(bm, (s * .16, yr - .1, .38), (s * .16, yr + .05, .38), .06, .06, 8, 7) for s in (-1, 1)]
        if kind == 'hyper': cube(bm, 0, 2.12, 1.12, W * 1.86, .32, .035, Matrix.Rotation(-.1, 4, 'X'), mat=5); [cube(bm, s * .5, 2.08, .97, .04, .16, .3, mat=5) for s in (-1, 1)]; cube(bm, 0, 1.05, .98, .05, 1.5, .22, Matrix.Rotation(-.09, 4, 'X'), mat=0); [cube(bm, s * (W + .02), yf + .25, .3, .03, .4, .16, mat=5) for s in (-1, 1)]
        else: cube(bm, 0, 1.98, .885, W * 1.5, .22, .03, Matrix.Rotation(-.18, 4, 'X'), mat=0)
    if kind == 'lux':
        cube(bm, 0, yf + .0, .68, .78, .1, .42, bevel=.03, mat=7); [cube(bm, -.3 + i * .1, yf - .055, .68, .03, .02, .36, mat=5) for i in range(7)]; [cyl(bm, (s * .7, yf + .14, .73), (s * .7, yf - .02, .73), .12, .12, 12, 6) for s in (-1, 1)]; cube(bm, 0, yf + .02, .4, W * 1.82, .12, .1, mat=7); cube(bm, 0, yr - .02, .42, W * 1.82, .12, .1, mat=7); [cube(bm, s * .78, yr - .06, .72, .16, .12, .28, mat=2) for s in (-1, 1)]; [cube(bm, s * (W + .005), .0, .9, .02, 4.2, .03, mat=7) for s in (-1, 1)]; cyl(bm, (0, yf + .12, .98), (0, yf + .12, 1.1), .025, .008, 6, 7)
    if kind == 'classic':
        cube(bm, 0, yf + .02, .68, W * 1.5, .1, .2, mat=7); [cube(bm, -.66 + i * .12, yf - .035, .68, .05, .02, .15, mat=5) for i in range(12)]; [cyl(bm, (s * (.62 + .2 * k), yf + .1, .7), (s * (.62 + .2 * k), yf - .03, .7), .085, .085, 10, 6) for s in (-1, 1) for k in (0, 1)]; cube(bm, 0, yf, .45, W * 1.94, .14, .12, bevel=.03, mat=7); cube(bm, 0, yr, .45, W * 1.94, .14, .12, bevel=.03, mat=7); [cyl(bm, (s * (.36 + .22 * k), yr - .1, .7), (s * (.36 + .22 * k), yr + .02, .7), .08, .08, 10, 2) for s in (-1, 1) for k in (0, 1, 2)]; [cube(bm, s * (W + .005), 0, .66, .02, 5.0, .035, mat=7) for s in (-1, 1)]
        cube(bm, 0, .5, .905, 1.62, 2.0, .06, mat=5); cube(bm, 0, -.62, 1.16, 1.5, .03, .46, Matrix.Rotation(-.42, 4, 'X'), mat=1); [cube(bm, s * .77, -.62, 1.16, .04, .05, .5, Matrix.Rotation(-.42, 4, 'X'), mat=7) for s in (-1, 1)]; cube(bm, 0, -.52, 1.39, 1.56, .05, .04, mat=7)
        [cube(bm, x, .34, 1.08, .6, .16, .5, Matrix.Rotation(-.16, 4, 'X'), bevel=.04, mat=4) for x in (-.4, .4)]; cube(bm, 0, 1.32, 1.05, 1.44, .18, .44, Matrix.Rotation(-.16, 4, 'X'), bevel=.04, mat=4); cube(bm, 0, 1.62, .98, 1.56, .46, .16, bevel=.05, mat=3)
    else: cube(bm, 0, 0, C['belt'][0][3] + .02, W * 1.5, L * 1.5, .04, mat=5)
    if cb and HQ[0] and not lo: hq.carbits(bm, cube, cyl, W, L, C['belt'], cb, C['wb'], wr, 2 if kind in ('lux', 'wagon', 'minivan') else 1)
    if cb: [cube(bm, s * (W + .05), cb[0][0] + .3, cb[0][2] + .1, .17, .1, .1, bevel=.02, mat=0) for s in (-1, 1)]
    cube(bm, 0, yr + .035, .56, .3, .02, .11, mat=4); bm.normal_update(); o = obj_from_bm(bm, kind); o.matrix_world = Matrix.Rotation(math.pi, 4, 'Z'); bpy.context.view_layer.update(); return o

def moto(kind):
    """slots as the cars"""
    bm = bmesh.new()
    if kind == 'moto':
        for y in (-.72, .72): cyl(bm, (-.055, y, .33), (.055, y, .33), .33, .33, 18, 5); cyl(bm, (-.06, y, .33), (.06, y, .33), .22, .22, 14, 3); cyl(bm, (-.07, y, .33), (.07, y, .33), .06, .06, 8, 7)
        cube(bm, 0, -.05, .46, .24, .5, .34, bevel=.05, mat=5); cube(bm, 0, -.05, .42, .3, .3, .2, bevel=.03, mat=7); ball(bm, 0, -.16, .84, .16, .3, .14, 12, 8, 0); cube(bm, 0, .38, .84, .22, .66, .09, Matrix.Rotation(.08, 4, 'X'), bevel=.03, mat=5); cube(bm, 0, .72, .84, .18, .3, .08, Matrix.Rotation(.35, 4, 'X'), bevel=.02, mat=0); cube(bm, 0, .9, .9, .12, .03, .05, mat=2)
        for s in (-1, 1): cyl(bm, (s * .1, -.72, .33), (s * .1, -.44, .98), .028, .028, 7, 7); cyl(bm, (s * .11, .72, .33), (s * .11, .15, .42), .025, .025, 6, 5); cyl(bm, (s * .1, -.45, 1.0), (s * .36, -.36, 1.06), .018, .018, 6, 5); cyl(bm, (s * .26, -.4, 1.045), (s * .38, -.35, 1.065), .028, .028, 7, 5)
        cube(bm, 0, -.72, .69, .15, .42, .03, bevel=.01, mat=0); cube(bm, 0, -.56, .92, .2, .1, .18, bevel=.03, mat=0); cyl(bm, (0, -.6, .92), (0, -.64, .92), .07, .07, 10, 6); cyl(bm, (.17, .0, .34), (.2, .85, .5), .05, .065, 8, 7)
    else:
        for y in (-.62, .62):
            for s in (-1, 1): cyl(bm, (s * .34, y, .29), (s * .6, y, .29), .29, .29, 14, 5); cyl(bm, (s * .5, y, .29), (s * .61, y, .29), .15, .15, 10, 3); cube(bm, s * .47, y, .64, .34, .62, .04, bevel=.02, mat=0)
            cyl(bm, (-.4, y, .3), (.4, y, .3), .035, .035, 6, 5)
        cube(bm, 0, 0, .45, .34, 1.3, .24, bevel=.04, mat=5); cube(bm, 0, -.2, .74, .3, .5, .2, bevel=.06, mat=0); cube(bm, 0, .3, .78, .32, .66, .14, bevel=.04, mat=5); cube(bm, 0, -.72, .7, .36, .3, .16, bevel=.04, mat=0); [cyl(bm, (s * .11, -.86, .72), (s * .11, -.89, .72), .05, .05, 8, 6) for s in (-1, 1)]; cube(bm, 0, .92, .7, .3, .04, .05, mat=2); cyl(bm, (0, -.5, .8), (0, -.4, 1.04), .025, .025, 6, 5); cyl(bm, (-.38, -.36, 1.06), (.38, -.36, 1.06), .02, .02, 6, 5); [cyl(bm, (s * .28, -.36, 1.06), (s * .39, -.36, 1.06), .03, .03, 7, 5) for s in (-1, 1)]
    bm.normal_update(); o = obj_from_bm(bm, kind); o.matrix_world = Matrix.Rotation(math.pi, 4, 'Z'); bpy.context.view_layer.update(); return o

def rr(w, h, z0, r, n=3, flare=0):
    """rounded-rectangle section, counter-clockwise, (x, z)"""
    P = []
    for cx, cz, a0 in ((w - r, z0 + r, -90), (w - r, z0 + h - r, 0), (-w + r, z0 + h - r, 90), (-w + r, z0 + r, 180)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); P.append((cx + math.cos(a) * r, cz + math.sin(a) * r))
    Q = []  # extra points along the straight runs, so a window can end part way up a side
    for a, b in zip(P, P[1:] + P[:1]):
        d = math.dist(a, b); k = max(1, round(d / .42)); Q += [(a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k) for j in range(k)]
    return Q

def nose(kind):
    """the end of a train, z up, pointing to -y, joined to the car at y = 0. The body between is built in the game around the walkable inside."""
    bm = bmesh.new(); S = {'bullet': (1.5, 3.3, -.42, 6.6, 16), 'sky': (1.45, 3.1, -.3, 1.5, 6)}[kind]; w, h, z0, L, n = S; n *= 1 + HQ[0]; rings = []
    for i in range(n + 1):
        t = i / n; e = (1 - t ** (1.55 if kind == 'bullet' else 2.6)) ** (.8 if kind == 'bullet' else .5); kw = max(.1, (1 - t ** 2.6) ** .6 if kind == 'bullet' else e ** .8); kh = max(.09, e); rings.append([(x * kw, -t * L, (z - z0) * kh + z0 + (.12 * t if kind == 'bullet' else .5 * t * t * (1 - kh))) for x, z in rr(w, h, z0, .5 if kind == 'bullet' else .42, 4)])
    out = loft(bm, rings, 0, False); bm.normal_update(); sec = rr(w, h, z0, .5 if kind == 'bullet' else .42, 4); m = len(sec)
    for i, f in enumerate(out):  # colour by place on the section, so the stripes run clean to the tip
        a, b = sec[i % m], sec[(i % m + 1) % m]; r = ((a[1] + b[1]) / 2 - z0) / h; t = (i // m + .5) / n; x = abs(a[0] + b[0]) / 2
        if kind == 'bullet': f.material_index = 1 if .16 < t < .42 and r > .93 and x < 1.2 else 0 if r < .3 else 2
        else: f.material_index = 1 if t > .3 and .36 < r < .9 else 0 if r < .36 else 2
    for s in (-1, 1):
        if kind == 'bullet': cube(bm, s * .62, -L * .8, z0 + 1.05, .3, .5, .07, Matrix.Rotation(-.36, 4, 'X') @ Matrix.Rotation(s * .3, 4, 'Z'), mat=5); cube(bm, s * 1.34, -L * .22, z0 + .5, .16, 1.3, .3, Matrix.Rotation(s * .09, 4, 'Z'), bevel=.06, mat=3)
        else: cube(bm, s * .85, -L + .1, z0 + .75, .34, .12, .12, mat=5); cube(bm, s * .85, -L + .16, z0 + .55, .34, .12, .07, mat=6)
    if kind == 'bullet':  # little lifting wings: these ones fly
        for s in (-1, 1):
            v = [bm.verts.new(p) for p in ((s * 1.3, -1.7, .1), (s * 1.3, -.1, .1), (s * 2.7, .5, .32), (s * 2.7, -.1, .32), (s * 1.3, -1.6, -.04), (s * 1.3, -.1, -.04), (s * 2.7, .5, .28), (s * 2.7, -.1, .28))]
            for q in ((0, 1, 2, 3), (7, 6, 5, 4), (0, 3, 7, 4), (3, 2, 6, 7), (2, 1, 5, 6)): f = bm.faces.new([v[i] for i in (q if s > 0 else q[::-1])]); f.material_index = 0
            cube(bm, s * 2.7, .22, .42, .05, .5, .32, mat=5)
    bm.normal_update(); return obj_from_bm(bm, 'nose_' + kind)

def part(k):
    """what carries the sky lines. pylon is 1 high and gets stretched; everything else is real size"""
    bm = bmesh.new()
    if k == 'pylon':  # tapered octagon shaft
        r = [[(math.cos(i / 8 * math.tau + .3927) * a, math.sin(i / 8 * math.tau + .3927) * b, z) for i in range(8)] for z, a, b in ((0, .85, .85), (.04, .62, .62), (.8, .5, .5), (1, .62, .62))]; loft(bm, r, 4)
        for f in bm.faces: f.smooth = False
    if k == 'cap':  # the hammerhead on top, 0 = underside of the beam
        v = [(-3.5, 0), (3.5, 0), (3.5, -.35), (.75, -1.5), (-.75, -1.5), (-3.5, -.35)]; loft(bm, [[(x, y, z) for x, z in v] for y in (-.6, .6)], 4)
        for f in bm.faces: f.smooth = False
        [cube(bm, s * 1.75, 0, .06, 1.2, .8, .14, mat=3) for s in (-1, 1)]; cube(bm, 0, -.62, -.6, .5, .04, .5, mat=7); cube(bm, 0, .62, -.6, .5, .04, .5, mat=7)
    if k == 'ring':  # the bullet line's launch ring, lit
        n = 56 if HQ[0] else 28; R = 3.6; r = [[((R + math.cos(b) * .34) * math.cos(a), math.sin(b) * .5, (R + math.cos(b) * .34) * math.sin(a)) for b in (j / 8 * math.tau for j in range(8))] for a in (i / n * math.tau for i in range(n + 1))]; loft(bm, r, 2, False)
        for i in range(n): a = (i + .5) / n * math.tau; cube(bm, math.cos(a) * 3.24, 0, math.sin(a) * 3.24, .06, .5, .5, Matrix.Rotation(-a, 4, 'Y'), mat=7 if i % 2 else 0)
        [cube(bm, s * 3.7, 0, -2.6, .7, 1.1, 2.4, bevel=.1, mat=3) for s in (-1, 1)]
    if k == 'canopy':  # one 8 m bay of station roof: two leaf-shaped shells on a Y column, floor at 0
        for s in (-1, 1):
            V = [[(s * (.15 + u * 4.3), y, 3.5 + math.sin(u * 1.9) * 1.1 + (.16 if t else 0)) for u in (0, .2, .4, .6, .8, 1)] for y in (-3.95, 3.95) for t in (0, 1)]
            a, b, c, d = V[0], V[1], V[3], V[2]; loft(bm, [list(q) for q in zip(a, b, c, d)][::s], 2)
            for f in bm.faces:
                if f.normal.z < -.2: f.material_index = 2
            cyl(bm, (0, 0, 2.2), (s * 2.3, 0, 4.3), .1, .07, 8, 4); [cube(bm, s * (1.2 + i * 1.2), 0, 3.5 + math.sin((1.05 + i * 1.2) / 4.3 * 1.9) * 1.1 - .05, .16, 7.2, .05, mat=7) for i in range(3)]
        cyl(bm, (0, 0, 0), (0, 0, 2.3), .16, .13, 10, 4); cube(bm, 0, 0, .06, .6, .6, .12, bevel=.03, mat=3)
    if k == 'bench2': cube(bm, 0, 0, .46, 2.2, .5, .07, bevel=.03, mat=0); [cube(bm, s * .8, 0, .22, .08, .4, .44, mat=3) for s in (-1, 1)]; cube(bm, 0, .24, .74, 2.2, .06, .4, Matrix.Rotation(-.2, 4, 'X'), bevel=.02, mat=0)
    bm.normal_update(); return obj_from_bm(bm, k)

def build():
    mi = lambda c, f: f.material_index
    for k in RIDES: Mesh().add(car(k), mi).save('car_' + k); o = car(k, True); decimate(o, 260); Mesh().add(o, mi).save('car_' + k + '1')
    for k in ('moto', 'quad'): Mesh().add(moto(k), mi).save('ride_' + k)
    for k in ('bullet', 'sky'): Mesh().add(nose(k), mi).save('nose_' + k)
    for k in ('pylon', 'cap', 'ring', 'canopy', 'bench2'): Mesh().add(part(k), mi).save('sky_' + k)
