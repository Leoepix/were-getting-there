"""six.py - version 6: everyday, work and fun vehicles, eight more suburban houses, porch and roof pieces for homes, yard and street props, and the things the new minigames are played with.
Everything faces -y here, which is +z in the game.
vehicle slots: 0 paint 1 glass 2 tail light 3 rim 4 plate 5 tyre and trim 6 head light 7 chrome 8 amber 9 red 10 green 11 white 12 brown
house slots as in things.py. prop slots: 0 red 1 dark metal 2 wood 3 blue 4 yellow 5 green 6 grey 7 white 8 orange 9 pink 10 warm light 11 straw 12 black"""
from kit import *
from things import loft
import rides
from rides import RIDES, wheel, car
R = lambda a, ax='X': Matrix.Rotation(a, 4, ax)

# ---------------------------------------------------------------- vehicles
NEW = {
    'wagon': dict(L=2.45, W=.93, wr=.34, wb=(-1.5, 1.42), belt=[(-2.45, .52, .88, .3), (-2.33, .72, .96, .22), (-1.5, .84, 1, .2), (-.9, .88, 1, .2), (.5, .9, 1, .2), (1.5, .92, 1, .22), (2.36, .9, .98, .26), (2.45, .62, .9, .34)], cab=[(-.98, .76, .88), (-.3, .62, 1.42), (1.85, .61, 1.45), (2.3, .72, .93)]),
    'minivan': dict(L=2.5, W=.99, wr=.35, wb=(-1.55, 1.5), belt=[(-2.5, .6, .86, .3), (-2.36, .82, .95, .24), (-1.55, .98, 1, .22), (-1.2, 1.0, 1, .22), (.5, 1.02, 1, .22), (1.5, 1.04, 1, .22), (2.42, 1.02, .98, .26), (2.5, .66, .9, .34)], cab=[(-1.45, .82, .99), (-.55, .72, 1.68), (1.95, .71, 1.74), (2.38, .82, 1.05)]),
    'muscle': dict(L=2.4, W=.99, wr=.37, wb=(-1.45, 1.4), belt=[(-2.4, .58, .92, .28), (-2.34, .8, .98, .22), (-1.45, .88, 1, .2), (-.7, .88, .98, .2), (.3, .87, .97, .2), (1.4, .95, 1.03, .2), (2.3, .9, .98, .26), (2.4, .68, .92, .32)], cab=[(-.55, .76, .88), (.1, .63, 1.3), (.8, .6, 1.31), (1.95, .66, .93)]),
    'micro': dict(L=1.4, W=.78, wr=.29, wb=(-.92, .92), belt=[(-1.4, .5, .82, .28), (-1.32, .72, .94, .22), (-.92, .84, 1, .2), (.2, .88, 1, .2), (.92, .9, 1, .2), (1.34, .86, .95, .24), (1.4, .6, .86, .32)], cab=[(-1.0, .64, .84), (-.42, .55, 1.47), (.62, .54, 1.5), (1.2, .62, .92)]),
    'roadster': dict(L=1.95, W=.85, wr=.32, wb=(-1.2, 1.14), belt=[(-1.95, .44, .84, .26), (-1.86, .62, .94, .2), (-1.2, .74, 1.02, .18), (-.5, .74, .97, .18), (.4, .74, .97, .18), (1.14, .8, 1.03, .18), (1.85, .74, .95, .24), (1.95, .55, .86, .3)], cab=None),
}
RIDES.update(NEW)

def carx(kind, lo=False):
    """the five that are built like the version 5 cars, with their own faces"""
    o = car(kind, lo); C = RIDES[kind]; L, W = C['L'], C['W']; bm = bmesh.new(); bm.from_mesh(o.data); hf, hb = C['belt'][1][1], C['belt'][-2][1]; yf, yr = -L, L
    def lamps(x, w, h, zf, zr, wr=None):
        for s in (-1, 1): cube(bm, s * x, yf + .05, zf, w, .12, h, mat=6); cube(bm, s * x, yr - .04, zr, wr or w, .1, h * 1.1, mat=2)
    if kind == 'wagon':
        lamps(.68, .3, .13, .62, .74); cube(bm, 0, yf + .03, .6, .92, .08, .13, mat=5); [cube(bm, s * (W + .006), .1, .56, .03, 4.2, .26, mat=12) for s in (-1, 1)]; [cube(bm, s * (W + .012), .1, z, .03, 4.24, .025, mat=11) for s in (-1, 1) for z in (.42, .7)]
        for s in (-1, 1): cube(bm, s * .5, .9, 1.5, .04, 1.9, .03, mat=7)
        for y in (.3, 1.5): cube(bm, 0, y, 1.51, 1.02, .05, .025, mat=7)
        cube(bm, -.12, .85, 1.62, .7, 1.0, .2, bevel=.04, mat=9); cube(bm, .34, .9, 1.58, .2, 1.3, .12, bevel=.03, mat=10); cube(bm, 0, yf, .4, W * 1.9, .12, .11, mat=7); cube(bm, 0, yr, .42, W * 1.9, .12, .11, mat=7)
    if kind == 'minivan':
        lamps(.72, .26, .2, .7, 1.12, .12); cube(bm, 0, yf + .02, .52, 1.3, .1, .22, mat=5); cube(bm, 0, yf + .03, .74, .7, .06, .07, mat=7); [cube(bm, s * (W + .004), .55, .86, .02, 1.5, .025, mat=5) for s in (-1, 1)]; [cube(bm, s * .55, .7, 1.755, .04, 2.0, .035, mat=7) for s in (-1, 1)]; cube(bm, 0, yr + .005, .68, .36, .03, .13, mat=4)
        for i in range(4): cube(bm, -.55 + i * .13, yr - .02, .98 - .0, .07, .05, .1 + .02 * (i % 2), mat=11)  # the stick-figure family
    if kind == 'muscle':
        cube(bm, 0, yf + .02, .64, W * 1.72, .1, .24, mat=5); [cyl(bm, (s * x, yf + .1, .66), (s * x, yf - .045, .66), .095, .095, 10, 6) for s in (-1, 1) for x in (.54, .76)]; cube(bm, 0, yf, .4, W * 1.8, .12, .1, mat=7); cube(bm, 0, yr, .42, W * 1.8, .12, .1, mat=7); cube(bm, 0, yr - .01, .72, W * 1.7, .06, .16, mat=5); [cube(bm, s * (.34 + .24 * i), yr + .01, .72, .18, .05, .11, mat=2) for s in (-1, 1) for i in range(3)]
        for x in (-.2, .2): cube(bm, x, -1.5, .925, .2, 1.65, .012, mat=11); cube(bm, x, .45, 1.342, .2, .72, .012, mat=11); cube(bm, x, 2.12, .968, .2, .42, .012, mat=11)
        cube(bm, 0, -1.3, .96, .42, .6, .09, bevel=.03, mat=5); cube(bm, 0, 2.3, 1.02, W * 1.75, .2, .035, mat=0); [cube(bm, s * (W + .02), 0, .26, .07, 1.8, .07, mat=7) for s in (-1, 1)]
    if kind == 'micro':
        [cyl(bm, (s * .54, yf + .1, .66), (s * .54, yf - .03, .66), .12, .12, 12, 6) for s in (-1, 1)]; [cyl(bm, (s * .58, yr - .1, .74), (s * .58, yr + .03, .74), .08, .08, 10, 2) for s in (-1, 1)]; cube(bm, 0, yf + .02, .5, .6, .08, .1, mat=5); cube(bm, 0, yf + .02, .34, 1.2, .1, .1, mat=11); cube(bm, 0, yr, .5, .32, .04, .12, mat=4); cube(bm, 0, .1, 1.545, .9, .9, .02, mat=11)
    if kind == 'roadster':
        cube(bm, 0, .32, .75, 1.3, 1.25, .06, mat=5); cube(bm, 0, -.32, .95, 1.24, .03, .34, R(-.5), mat=1); [cube(bm, s * .63, -.32, .95, .04, .05, .38, R(-.5), mat=7) for s in (-1, 1)]; [cube(bm, x, .55, .86, .5, .14, .4, R(-.18), bevel=.05, mat=12) for x in (-.32, .32)]; [cyl(bm, (x, .82, .8), (x, .82, 1.12), .03, .03, 6, 7) for x in (-.48, -.16, .16, .48)]; [cyl(bm, (x - .16, .82, 1.12), (x + .16, .82, 1.12), .03, .03, 6, 7) for x in (-.32, .32)]
        [ball(bm, s * .6, yf + .22, .64, .13, .15, .12, 10, 6, 6) for s in (-1, 1)]; ball(bm, 0, yf + .08, .46, .34, .1, .1, 12, 6, 5); cube(bm, 0, yf + .02, .34, 1.3, .08, .07, mat=7); [cyl(bm, (s * .62, yr - .1, .6), (s * .62, yr + .02, .6), .07, .07, 10, 2) for s in (-1, 1)]; cyl(bm, (.3, -.02, .9), (.3, .05, .96), .16, .16, 14, 5)
        cube(bm, 0, 1.45, .84, .8, .5, .05, bevel=.02, mat=12)
    bm.normal_update(); o2 = obj_from_bm(bm, kind); return o2

def boxy(kind, lo=False):
    """work vehicles: a cab and a box"""
    bm = bmesh.new(); W, wr = 1.05, .44; b = (lambda v: 0 if lo else v)
    def cab(y0, y1, h, z0=.5, hood=0, mat=0, w=W):
        p = [(y0, z0 + .45), (y0 + .08, 1.35 if not hood else 1.2), (y0 + (.42 if not hood else hood), 1.35 if not hood else 1.28), (y0 + (.55 if not hood else hood + .45), h), (y1, h), (y1, z0), (y0, z0)]
        if not hood: p = [(y0, z0), (y1, z0), (y1, h), (y0 + .42, h), (y0 + .04, 1.42), (y0, 1.3)]
        else: p = [(y0, z0), (y1, z0), (y1, h), (y0 + hood + .4, h), (y0 + hood, 1.32), (y0 + .1, 1.2), (y0, 1.05)]
        fs = loft(bm, [[(s * w, y, z) for y, z in p] for s in (-1, 1)], mat)
        for f in fs: f.smooth = False
        a, c = (3, 4) if hood else (3, 4); (ya, za), (yb, zb) = p[a], p[c]; t = math.atan2(yb - ya, za - zb); m = Vector((0, (ya + yb) / 2, (za + zb) / 2)); n = Vector((0, -(za - zb), -(yb - ya))).normalized() * -1; n = Vector((0, -abs(n.y), abs(n.z))); L = math.hypot(ya - yb, za - zb)
        cube(bm, 0, m.y + n.y * .012, m.z + n.z * .012, w * 1.76, .02, L * .86, R(math.atan2(-(yb - ya), za - zb) if 0 else -math.atan2(ya - yb, za - zb)), mat=1)
        for s in (-1, 1): cube(bm, s * (w + .004), (max(ya, yb) + .1 + y1) / 2 - .05, (za + 1.42) / 2 if not hood else (za + 1.36) / 2, .02, max(.3, y1 - max(ya, yb) - .3), (za - 1.42) * .74 + (0 if not hood else 0), mat=1)
    def wheels(ys):
        for y in ys:
            for s in (-1, 1): wheel(bm, s, y, wr, W, True) if lo else wheel(bm, s, y, wr, W, False)
    def ends(yf, yr, zf=.85, zr=.8):
        for s in (-1, 1): cube(bm, s * .78, yf + .01, zf, .26, .08, .18, mat=6); cube(bm, s * .86, yr, zr, .16, .06, .26, mat=2); cube(bm, s * 1.2, yf + .62, 1.55, .2, .06, .34, mat=5)
        cube(bm, 0, yf - .02, .5, W * 1.98, .14, .2, mat=5); cube(bm, 0, yr + .02, .5, W * 1.98, .12, .16, mat=5); cube(bm, 0, (yf + yr) / 2, .45, W * 1.3, yr - yf - .4, .16, mat=5)
    if kind == 'boxtruck':
        cab(-3.1, -1.55, 2.25); cube(bm, 0, .85, 1.95, 2.2, 4.7, 2.5, bevel=b(.03), mat=11); [cube(bm, s * 1.105, .85, 1.75, .02, 4.5, .5, mat=0) for s in (-1, 1)]; [cube(bm, x, .85, 1.95, .025, 4.72, 2.52, mat=7) for x in ()]; cube(bm, 0, 3.21, 1.9, 1.9, .03, 2.1, mat=7); [cube(bm, 0, 3.23, 1.0 + i * .35, 1.9, .02, .03, mat=5) for i in range(6 if not lo else 0)]; wheels((-2.2, 1.9)); ends(-3.1, 3.2); cube(bm, 0, -3.13, .95, 1.1, .04, .22, mat=5)
    if kind == 'schoolbus':
        cab(-4.1, -2.2, 2.5, hood=.95); cube(bm, 0, 1.0, 1.72, 2.12, 6.5, 2.0, bevel=b(.12)); cube(bm, 0, 1, 2.72, 1.7, 6.3, .12, mat=11)
        for s in (-1, 1):
            for i in range(9): cube(bm, s * 1.065, -1.65 + i * .68, 2.12, .02, .56, .56, mat=1)
            for z in (.95, 1.3, 1.6): cube(bm, s * 1.07, 1.0, z, .025, 6.45, .05, mat=5)
            [cube(bm, s * x, -3.02 if 0 else -2.62, 2.62, .16, .1, .12, mat=m) for x, m in ((.86, 2), (.62, 8))]; [cube(bm, s * x, 4.27, 2.5, .16, .06, .14, mat=m) for x, m in ((.86, 2), (.62, 8))]
        cube(bm, 0, 4.26, 1.95, 1.2, .03, .7, mat=1); cube(bm, 0, 4.26, 1.2, .9, .03, .8, mat=0); cube(bm, 0, -4.12, 1.0, 1.3, .06, .4, mat=5); [cube(bm, 0, -4.15, .88 + i * .1, 1.2, .02, .04, mat=7) for i in range(4)]
        cyl(bm, (-1.12, -1.95, 1.45), (-1.16, -1.95, 1.45), .24, .24, 8, 9, hard=True); cube(bm, -1.17, -1.95, 1.45, .012, .3, .08, mat=11); cube(bm, 0, -2.62, 2.62, .9, .06, .16, mat=5); wheels((-3.1, 2.7)); ends(-4.1, 4.25, .95, 1.0)
    if kind == 'icecream':
        cab(-2.6, -1.3, 2.2, w=1.02); cube(bm, 0, .7, 1.72, 2.1, 4.0, 2.05, bevel=b(.1), mat=11); cube(bm, 0, .7, 1.0, 2.13, 4.02, .5, mat=0)
        for i in range(10): cube(bm, 1.13 + .12, -.5 + i * .24, 2.42, .46, .12, .04, R(.42, 'Y'), mat=9 if i % 2 else 11)
        cube(bm, 1.065, .6, 1.95, .02, 2.2, .78, mat=5); cube(bm, 1.16, .6, 1.52, .3, 2.3, .06, mat=7); cube(bm, 1.04, .6, 2.0, .02, 2.0, .62, mat=8)
        for i, (y, m) in enumerate(((-.75, 9), (-.35, 8), (.05, 10), (.45, 12), (.85, 9), (1.25, 8), (1.65, 10), (2.05, 12))): cube(bm, -1.065, y, 1.9, .02, .28, .4, mat=m)
        cyl(bm, (0, .4, 2.72), (0, .4, 3.35), .06, .3, 12, 12); ball(bm, 0, .4, 3.42, .34, .34, .28, 12, 7, 9); ball(bm, 0, .4, 3.68, .27, .27, .24, 12, 7, 11); ball(bm, 0, .4, 3.92, .08, .08, .08, 8, 5, 9); cube(bm, 0, 1.6, 2.86, 1.7, .1, .26, mat=8)
        [cyl(bm, (s * .5, -.9, 2.82), (s * .5, -1.3, 2.86), .06, .17, 10, 7) for s in (-1, 1)]; wheels((-1.75, 1.7)); ends(-2.6, 2.7); cube(bm, 0, -2.63, .9, 1.1, .04, .2, mat=7)
    if kind == 'mail':
        cab(-2.1, -.6, 1.95, z0=.42, mat=11, w=.92); cube(bm, 0, .75, 1.32, 1.86, 2.75, 1.62, bevel=b(.06), mat=11); [cube(bm, s * .935, .5, 1.12, .02, 3.1, .09, R(0), mat=m) for s in (-1, 1) for m in (3,)] if 0 else None; [cube(bm, s * .937, .2, 1.22, .014, 3.6, .08, mat=0) for s in (-1, 1)]; [cube(bm, s * .937, .2, 1.1, .014, 3.6, .06, mat=9) for s in (-1, 1)]
        global W_; 
        for y in (-1.35, 1.35):
            for s in (-1, 1): wheel(bm, s, y, .32, .93, lo)
        [cube(bm, s * .7, -2.1, .72, .22, .06, .16, mat=6) for s in (-1, 1)]; [cube(bm, s * .78, 2.13, 1.0, .14, .04, .3, mat=2) for s in (-1, 1)]; cube(bm, 0, -2.12, .46, 1.8, .1, .14, mat=5); cube(bm, 0, 2.14, .5, 1.8, .1, .14, mat=5); cube(bm, 0, 0, .4, 1.2, 3.8, .12, mat=5); cube(bm, 0, 2.135, 1.35, 1.4, .02, 1.2, mat=7); cube(bm, 0, -1.65, 2.02, .5, .1, .1, mat=8)
    if kind == 'trash':
        cab(-3.9, -2.3, 2.3); cube(bm, 0, .1, 1.95, 2.2, 4.4, 2.3, bevel=b(.08)); [cube(bm, s * 1.12, -1.7 + i * .72, 1.95, .06, .1, 2.2, mat=0) for s in (-1, 1) for i in range(6)]; loft(bm, [[(s * 1.12, 2.3, 3.0), (s * 1.12, 3.1, 2.7), (s * 1.12, 3.65, 1.6), (s * 1.12, 3.5, .8), (s * 1.12, 2.3, .75)] for s in (-1, 1)], 0)
        cube(bm, 0, 3.55, 1.45, 1.9, .3, .9, R(.25), mat=5); [cyl(bm, (s * 1.18, 2.4, 2.9), (s * 1.18, 3.55, 1.5), .06, .06, 8, 7) for s in (-1, 1)]; [cyl(bm, (s * .5, -2.45, 2.38), (s * .5, -2.45, 2.5), .09, .09, 8, 8) for s in (-1, 1)]; cube(bm, 0, 3.75, .62, 2.1, .3, .06, mat=5); wheels((-3.0, .9, 2.0)); ends(-3.9, 3.62)
    bm.normal_update(); return obj_from_bm(bm, kind)

def taxi(lo):
    """a sedan with a light on the roof and checks down the side; the body itself is the game's sedan"""
    bm = bmesh.new(); cube(bm, 0, .2, 1.52, .62, .24, .2, bevel=0 if lo else .03, mat=8); cube(bm, 0, .2, 1.42, .72, .3, .04, mat=5)
    for s in (-1, 1):
        for i in range(14 if not lo else 0): cube(bm, s * .912, -1.05 + i * .17, .64 + (i % 2) * .07, .012, .085, .07, mat=5); cube(bm, s * .912, -1.05 + i * .17 + .085, .64 + ((i + 1) % 2) * .07, .012, .085, .07, mat=5)
    return obj_from_bm(bm, 'taxi')

def small(kind):
    bm = bmesh.new()
    if kind == 'scoot':  # a step-through moped, front at -y
        for y in (-.62, .56): cyl(bm, (-.055, y, .24), (.055, y, .24), .24, .24, 16, 5); cyl(bm, (-.06, y, .24), (.06, y, .24), .13, .13, 12, 3)
        cube(bm, 0, -.62, .46, .16, .42, .06, R(.12), bevel=.02); cyl(bm, (0, -.6, .3), (0, -.42, 1.02), .035, .035, 8, 7); cube(bm, 0, -.4, .66, .36, .05, .62, R(-.24), bevel=.02); cube(bm, 0, -.06, .28, .3, .62, .07, bevel=.02, mat=5); cube(bm, 0, .48, .5, .32, .66, .34, bevel=.09); cube(bm, 0, .42, .74, .3, .7, .11, bevel=.045, mat=12); cyl(bm, (-.3, -.42, 1.02), (.3, -.42, 1.02), .02, .02, 6, 5)
        ball(bm, 0, -.5, 1.0, .1, .09, .09, 10, 6, 0); cyl(bm, (0, -.55, 1.0), (0, -.6, 1.0), .07, .07, 10, 6); cube(bm, 0, .84, .56, .16, .04, .07, mat=2); cube(bm, 0, .72, .84, .26, .24, .22, bevel=.03, mat=11); [cyl(bm, (s * .24, -.44, 1.02), (s * .3, -.44, 1.2), .008, .008, 4, 7) for s in (-1, 1)]; [ball(bm, s * .3, -.44, 1.23, .06, .015, .04, 8, 5, 7) for s in (-1, 1)]
    if kind == 'cart':  # golf cart
        for y in (-.82, .82):
            for s in (-1, 1): cyl(bm, (s * .5, y, .23), (s * .62, y, .23), .23, .23, 14, 5); cyl(bm, (s * .6, y, .23), (s * .63, y, .23), .12, .12, 10, 3)
        cube(bm, 0, 0, .34, 1.1, 2.1, .12, bevel=.03); cube(bm, 0, -.98, .58, 1.06, .34, .42, R(-.2), bevel=.08); cube(bm, 0, .32, .58, 1.06, .52, .36, bevel=.05); cube(bm, 0, .3, .8, 1.02, .5, .1, bevel=.04, mat=11); cube(bm, 0, .58, 1.06, 1.02, .1, .42, R(-.12), bevel=.04, mat=11); [cyl(bm, (s * .5, -.86, .75), (s * .5, -.6, 1.84), .022, .022, 6, 5) for s in (-1, 1)]; [cyl(bm, (s * .5, .66, .8), (s * .5, .66, 1.84), .022, .022, 6, 5) for s in (-1, 1)]; cube(bm, 0, .02, 1.88, 1.16, 1.6, .07, bevel=.03, mat=11); cube(bm, 0, -.72, 1.3, .96, .015, .84, R(-.24), mat=1); cyl(bm, (-.26, -.52, .92), (-.26, -.46, .97), .17, .17, 14, 5)
        [cube(bm, s * .36, -1.17, .62, .16, .05, .1, mat=6) for s in (-1, 1)]; [cube(bm, s * .4, 1.05, .46, .14, .04, .08, mat=2) for s in (-1, 1)]; [cyl(bm, (s * .22, .88, .42), (s * .22, .96, 1.05), .13, .14, 10, m) for s, m in ((-1, 9), (1, 10))]; [cyl(bm, (s * .22 + d, .95, 1.0), (s * .22 + d * 1.6, .99, 1.24), .012, .02, 5, 7) for s in (-1, 1) for d in (-.05, .05)]; cube(bm, 0, .82, .5, 1.0, .46, .08, mat=5)
    bm.normal_update(); return obj_from_bm(bm, kind)

# ---------------------------------------------------------------- houses, one unit wide and deep, scaled by the game
def house(k, lo=False):
    bm = bmesh.new()
    def box(x, y, z, sx, sy, sz, m=0): cube(bm, x, y, z, sx, sy, sz, mat=m)
    def base(x, y, w, d, h, m=0): box(x, y, h / 2 - .2, w, d, h + .4, m)
    def gable(w, d, z, h, x=0, y=0, along='x', ov=.045, mat=1, wall=0, t=.03):
        a, b = (w / 2 + ov, d / 2 + ov) if along == 'x' else (d / 2 + ov, w / 2 + ov); rot = (lambda p: (p[0] + x, p[1] + y, p[2] + z)) if along == 'x' else (lambda p: (-p[1] + x, p[0] + y, p[2] + z))
        fs = loft(bm, [[rot(p) for p in ((s * a, -b, 0), (s * a, 0, h), (s * a, b, 0), (s * a, b, -t), (s * a, 0, h - t), (s * a, -b, -t))] for s in (-1, 1)], mat)
        for f in fs: f.smooth = False
        for s in (-1, 1): f = bm.faces.new([bm.verts.new(rot(p)) for p in ((s * (a - ov), -b + ov, -.001), (s * (a - ov), 0, h * (b - ov) / b), (s * (a - ov), b - ov, -.001))]); f.material_index = wall
        if HQ[0] and not lo: hq.courses(bm, rot, a, b, h, mat)
    def hip(w, d, z, h, x=0, y=0, ridge=.3, ov=.05, mat=1):
        a, b = w / 2 + ov, d / 2 + ov; r = ridge * w / 2; v = [bm.verts.new(p) for p in ((x - a, y - b, z), (x + a, y - b, z), (x + a, y + b, z), (x - a, y + b, z), (x - r, y, z + h), (x + r, y, z + h))]
        for q in ((0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)): f = bm.faces.new([v[i] for i in q]); f.material_index = mat
        box(x, y, z - .012, 2 * a, 2 * b, .024, 3)
    def win(x, z, y=-.5, w=.1, h=.11, side=0, sh=False):
        if lo:
            if side: q = [(side * abs(y) + side * .004, x + side * a * w / 2, z + b * h / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            else: q = [(x + a * w / 2, y - .004, z + b * h / 2) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            f = bm.faces.new([bm.verts.new(p) for p in q]); f.material_index = 2; return
        if side: X = side * abs(y); box(X, x, z, .012, w + .026, h + .026, 3); box(X + side * .005, x, z, .012, w, h, 2); (HQ[0] and hq.sash(cube, bm, x, y, z, w, h, side)); return
        box(x, y, z, w + .026, .012, h + .026, 3); box(x, y - .005, z, w, .012, h, 2)
        if HQ[0]: hq.sash(cube, bm, x, y, z, w, h)
        if w > .13: box(x, y - .012, z, .009, .006, h, 3)
        if sh: [box(x + s * (w / 2 + .032), y - .003, z, .032, .012, h + .02, 6) for s in (-1, 1)]
    def door(x, y, z=0, w=.1, h=.25): box(x, y - .003, z + h / 2 + .01, w + .035, .012, h + .03, 3); box(x, y - .008, z + h / 2, w, .016, h, 4)
    def garage(x, y, w=.24, h=.24):
        box(x, y - .004, h / 2, w + .03, .012, h + .02, 3); box(x, y - .01, h / 2, w, .012, h, 3 if lo else 8)
        if not lo: [box(x, y - .018, h * (i + .5) / 4 , w * .96, .004, h / 4 - .012, 3) for i in range(4)]
    def chim(x, y, z0, z1, s=.075, m=5): box(x, y, (z0 + z1) / 2, s, s * 1.3, z1 - z0, m); [box(x, y, z1 + .008, s * 1.25, s * 1.6, .02, 7) for _ in (0,) if not lo]
    def steps(x, y, w=.16, n=2): [box(x, y - .03 * i, .02 * (n - i) - .06, w, .04, .12, 8) for i in range(n)]
    if k == 3:  # split level: a low side with the garage under the bedrooms
        base(-.24, .02, .52, .9, .3); base(.24, 0, .5, .96, .56); gable(.52, .9, .3, .19, -.24, .02); gable(.5, .96, .56, .2, .24, 0); garage(.24, -.48, .32, .2); win(.13, .41, -.48, .13, .1); win(.36, .41, -.48, .1, .1, sh=True); win(-.32, .17, -.43, .22, .13); door(-.08, -.43, .02, .09, .21); box(-.1, -.5, .29, .3, .16, .02, 1); box(-.22, -.5, .13, .02, .02, .3, 3); steps(-.08, -.5); box(.24, -.482, .305, .5, .02, .06, 5); chim(-.44, .15, .2, .62)
        win(.1, .4, .49, .11, .1, 1); win(-.2, .4, .49, .11, .1, 1); win(.1, .16, .5, .13, .1, -1)
    if k == 4:  # rancher
        base(-.09, 0, .8, .74, .3); base(.4, .06, .2, .6, .27); hip(.82, .74, .3, .19, -.09, 0, .5); gable(.2, .6, .27, .12, .4, .06, 'y'); garage(.4, -.24, .16, .2); win(-.3, .17, -.37, .2, .13); win(.18, .17, -.37, .13, .1, sh=True); door(-.05, -.37, 0, .085, .22); box(-.38, -.375, .13, .18, .02, .26, 5); chim(-.4, .1, .2, .58, .09); steps(-.05, -.4); box(-.05, -.43, .285, .3, .14, .016, 1); [box(-.05 + s * .13, -.49, .14, .014, .014, .28, 3) for s in (-1, 1)]; win(0, .17, .49, .12, .1, -1)
    if k == 5:  # foursquare with a deep porch
        base(0, .06, .86, .84, .6); hip(.86, .84, .6, .26, 0, .06, .22, .07); box(0, -.45, .02, .9, .24, .1, 8); box(0, -.45, .29, .94, .28, .025, 1); [box(x, -.55, .17, .035, .035, .24, 3) for x in (-.4, -.14, .14, .4)]
        if not lo: [box(x, -.555, .13, .22, .012, .012, 3) for x in (-.27, .27)]; [box(x + i * .035, -.555, .1, .008, .008, .06, 3) for x in (-.37, .17) for i in range(7)]
        door(-.24, -.36, .05, .1, .22); win(.16, .19, -.36, .2, .13); win(-.24, .46, -.36, .12, .13); win(.24, .46, -.36, .12, .13); box(0, -.2, .73, .22, .2, .12, 0); hip(.22, .2, .79, .07, 0, -.2, .1, .03); win(0, .73, -.3, .13, .07); steps(-.24, -.58, .16, 3); chim(.3, .2, .6, .92); [win(y, z, .43, .1, .12, s) for s in (-1, 1) for y in (-.12, .22) for z in (.46, .19)]
    if k == 6:  # Victorian: a steep front gable, a round tower and a porch that turns the corner
        base(.06, .05, .76, .86, .56); gable(.76, .86, .56, .3, .06, .05); base(.2, -.4, .38, .14, .56); gable(.38, .3, .56, .3, .2, -.33, 'y', .03); n = 8 if not lo else 6; cyl(bm, (-.34, -.34, -.2), (-.34, -.34, .7), .145, .145, n, 0); cyl(bm, (-.34, -.34, .7), (-.34, -.34, 1.02), .18, .004, n, 1)
        for f in bm.faces: f.smooth = False
        for a in (-.9, 0, .9):
            for z in (.2, .46):
                x, y = -.34 + math.sin(a) * .137, -.34 - math.cos(a) * .137
                if lo: cube(bm, x, y, z, .07, .02, .13, R(a, 'Z'), mat=2)
                else: cube(bm, x, y, z, .09, .016, .16, R(a, 'Z'), mat=3); cube(bm, x + math.sin(a) * .004, y - math.cos(a) * .004, z, .066, .018, .135, R(a, 'Z'), mat=2)
        win(.2, .45, -.47, .16, .14); win(.2, .7, -.485 if 0 else -.47, .07, .09); win(.24, .2, -.47, .16, .14); door(-.06, -.38, .04, .1, .23); box(-.04, -.46, .02, .3, .2, .08, 8); box(-.04, -.47, .3, .32, .22, .02, 1); [box(x, -.56, .17, .018, .018, .27, 3) for x in (-.18, -.04, .1)]; steps(-.05, -.57, .14, 3); chim(.34, .2, .6, .98, .07); [win(y, z, .44, .09, .13, 1) for y in (-.1, .25) for z in (.46, .19)]; [win(y, z, .32, .09, .13, -1) for y in (.1, .32) for z in (.46, .19)]
    if k == 7:  # Main Line stone: long slate roof, cross gable, arched door, two chimneys
        base(-.08, 0, .82, .7, .54); gable(.82, .7, .54, .34, -.08, 0, ov=.03); base(-.28, -.4, .3, .16, .54); gable(.3, .4, .54, .3, -.28, -.28, 'y', .025); base(.41, .1, .17, .5, .28); gable(.17, .5, .28, .18, .41, .1, 'y', .025); garage(.41, -.15, .13, .19); win(-.28, .42, -.48, .13, .13); win(-.28, .16, -.48, .18, .14); [win(x, .42, -.35, .09, .12, sh=not lo) for x in (0, .22)]; win(.22, .17, -.35, .13, .14, sh=not lo); door(0, -.35, .02, .11, .22); cyl(bm, (0, -.35, .24), (0, -.362, .24), .07, .07, 10 if not lo else 5, 3); chim(-.47, .05, .3, .98, .09, 0); chim(.3, .05, .5, .97, .09, 0); steps(0, -.38, .2, 2); [win(x, .62, -.23 if 0 else -.3, .06, .07) for x in ()]
        for x in (.0, .2): box(x, -.24, .67, .1, .14, .12); gable(.1, .14, .73, .07, x, -.24, 'y', .02); win(x, .67, -.31, .06, .08)
        [win(y, z, .49, .1, .12, -1) for y in (-.1, .18) for z in (.42, .17)]
    if k == 8:  # a twin: two front doors under one roof
        base(0, .04, .96, .88, .6); gable(.96, .88, .6, .22, 0, .04); box(0, -.47, .01, .98, .2, .08, 8); box(0, -.48, .27, 1.0, .22, .02, 1)
        for s in (-1, 1): door(s * .08, -.4, .04, .08, .2); win(s * .3, .17, -.4, .18, .13); win(s * .13, .45, -.4, .09, .12); win(s * .36, .45, -.4, .11, .12); [box(s * x, -.57, .15, .025, .025, .23, 3) for x in (.03, .46)]; box(s * .26, -.24, .7, .17, .22, .13); gable(.17, .22, .765, .08, s * .26, -.24, 'y', .025); win(s * .26, .7, -.35, .09, .09); steps(s * .08, -.59, .12, 3); chim(s * .44, .1, .6, .9); [win(y, z, .48, .09, .12, s) for y in (0, .28) for z in (.45, .18)]
        box(0, -.41, .33, .012, .02, .66, 5); box(0, -.56, .09, .012, .16, .09, 3)
    if k == 9:  # Dutch colonial: a barn roof with a long dormer
        base(0, 0, .98, .84, .3); z = .3; P = [(-.47, z - .01), (-.36, z + .3), (0, z + .46), (.36, z + .3), (.47, z - .01)]; fs = loft(bm, [[(s * .53, y, q) for y, q in P] + [(s * .53, y * .94, q - .025) for y, q in P[::-1]] for s in (-1, 1)], 1)
        for f in fs: f.smooth = False
        for s in (-1, 1): f = bm.faces.new([bm.verts.new((s * .49, y * .94, q - .03)) for y, q in P]); f.material_index = 0; win(-.12, .46, .49, .09, .12, s); win(.12, .46, .49, .09, .12, s); win(0, .17, .49, .12, .13, s)
        box(0, -.32, .47, .7, .2, .24); box(0, -.34, .6, .76, .3, .025, 1); [win(x, .47, -.42, .11, .13, sh=not lo) for x in (-.25, 0, .25)]; [win(x, .17, -.42, .15, .13, sh=not lo) for x in (-.31, .31)]; door(0, -.42, .01, .1, .23); box(0, -.47, .29, .24, .1, .03, 3); [box(s * .1, -.51, .14, .018, .018, .29, 3) for s in (-1, 1)]; steps(0, -.48); chim(.42, .05, .3, .92, .09)
    if k == 10:  # new build: white boxes, dark frames, a lot of glass
        base(-.18, 0, .6, .84, .6, 3); base(.26, .06, .44, .72, .34); box(-.18, 0, .61, .64, .88, .03, 6); box(.26, .06, .35, .48, .78, .025, 6); box(.2, -.36, .335, .34, .16, .02, 6)
        for x, z, w, h in ((-.3, .46, .22, .17), (-.03, .46, .14, .17), (-.3, .17, .24, .26)): box(x, -.424, z, w + .02, .012, h + .02, 6); box(x, -.43, z, w, .012, h, 2)
        door(-.04, -.42, .0, .11, .27); garage(.3, -.3, .28, .23); box(-.18, -.425, .32, .6, .02, .04, 6); steps(-.04, -.46, .2, 2); [win(y, z, .48, .16, .16, -1) for y in (-.1, .22) for z in (.46, .17)]; box(.1, -.27, .4, .02, .1, .1, 6)
    for y in ((.42 if k in (3, 7, 8, 9) else .4),):
        pass
    [box(x, {3: .48, 4: .372, 5: .482, 6: .482, 7: .352, 8: .482, 9: .422, 10: .422}[k], .17, .12, .01, .11, 2) for x in (-.26, .2)]
    bm.normal_update(); return obj_from_bm(bm, f'house{k}')

# ---------------------------------------------------------------- pieces for the outside of homes you can buy: one unit, scaled by the game
def cap(k):
    bm = bmesh.new()
    def shed(p, m): f = bm.faces.new([bm.verts.new(q) for q in p]); f.material_index = m
    if k == 'gable':  # ridge along x, gable walls included, eaves with boards
        for s in (-1, 1): loft(bm, [[(x, s * .56, -.03), (x, 0, 1), (x, 0, .93), (x, s * .56, -.1)] for x in (-.53, .53)], 1); f = bm.faces.new([bm.verts.new(p) for p in ((s * .497, -.5, -.06), (s * .497, 0, .9), (s * .497, .5, -.06))]); f.material_index = 0; cube(bm, s * .53, 0, -.02, .012, 1.1, .05, mat=3); cyl(bm, (s * .49, 0, .45), (s * .503, 0, .45), .07, .07, 12, 2)
    if k == 'hip':
        v = [bm.verts.new(p) for p in ((-.56, -.56, 0), (.56, -.56, 0), (.56, .56, 0), (-.56, .56, 0), (-.2, 0, 1), (.2, 0, 1))]
        for q in ((0, 1, 5, 4), (1, 2, 5), (2, 3, 4, 5), (3, 0, 4)): f = bm.faces.new([v[i] for i in q]); f.material_index = 1
        cube(bm, 0, 0, -.03, 1.12, 1.12, .07, mat=3)
    if k == 'dormer':  # stands on its own back edge, front at -y
        cube(bm, 0, .1, .38, .9, .8, .8, mat=0)
        for s in (-1, 1): loft(bm, [[(0, y, 1.2), (s * .56, y, .74), (s * .56, y, .67), (0, y, 1.12)] for y in (-.38, .5)], 1)
        f = bm.faces.new([bm.verts.new(p) for p in ((-.45, -.302, .76), (.45, -.302, .76), (0, -.302, 1.13))]); f.material_index = 0; cube(bm, 0, -.31, .42, .6, .04, .62, mat=3); cube(bm, 0, -.325, .42, .5, .03, .52, mat=2); cube(bm, 0, -.345, .42, .5, .02, .03, mat=3); cube(bm, 0, -.345, .42, .03, .02, .52, mat=3)
    if k == 'turret':
        cyl(bm, (0, 0, 0), (0, 0, 1), .5, .5, 12, 0); cyl(bm, (0, 0, .97), (0, 0, 1.02), .56, .56, 12, 3); cyl(bm, (0, 0, 1.02), (0, 0, 1.55), .6, .01, 12, 1); cyl(bm, (0, 0, 1.52), (0, 0, 1.68), .015, .005, 5, 3)
        for i in range(5):
            a = (i - 2) * .72
            for z in (.25, .72): cube(bm, math.sin(a) * .49, -math.cos(a) * .49, z, .26, .04, .28, R(a, 'Z'), mat=3); cube(bm, math.sin(a) * .5, -math.cos(a) * .5, z, .2, .05, .23, R(a, 'Z'), mat=2)
    if k == 'chimney': cube(bm, 0, 0, .45, .8, .8, .9, mat=5); cube(bm, 0, 0, .93, 1, 1, .07, mat=7); [cyl(bm, (x, 0, .95), (x, 0, 1.12), .12, .1, 8, 5) for x in (-.2, .2)]
    if k == 'garage':  # a door
        cube(bm, 0, .02, .5, 1.08, .06, 1.04, mat=3); [cube(bm, 0, -.03, .125 + i * .25, .98, .05, .225, mat=8) for i in range(4)]; [cube(bm, -.37 + i * .245, -.06, .875, .18, .02, .12, mat=2) for i in range(4)]
    bm.normal_update(); return obj_from_bm(bm, 'cap_' + k)

# ---------------------------------------------------------------- props
def pumpkin(bm, x, y, r, m=8, z=0, face=False):
    for i in range(6): a = i / 6 * math.tau; ball(bm, x + math.cos(a) * r * .42, y + math.sin(a) * r * .42, z + r * .78, r * .62, r * .62, r * .78, 6, 4, m)
    cyl(bm, (x, y, z + r * 1.4), (x + r * .12, y, z + r * 1.95), r * .12, r * .08, 5, 5)
    if face: [cube(bm, x + s * r * .36, y - r * .96, z + r * .98, r * .26, r * .14, r * .26, R(.78, 'Y'), mat=10) for s in (-1, 1)]; [cube(bm, x + (i - 2) * r * .22, y - r * (1.0 - abs(i - 2) * .05), z + r * (.5 + abs(i - 2) * .06), r * .17, r * .14, r * .2, mat=10) for i in range(5)]

def yard(k):
    bm = bmesh.new(); W = lambda *a, **q: cube(bm, *a, **q)
    if k == 'hoop': cyl(bm, (0, .55, 0), (0, .55, 2.9), .06, .05, 8, 1); cyl(bm, (0, .55, 2.75), (0, .1, 3.15), .04, .04, 6, 1); W(0, 0, 3.35, 1.3, .05, .9, mat=7); W(0, -.03, 3.22, .5, .03, .36, mat=0); W(0, -.04, 3.22, .42, .03, .28, mat=7); r = [cyl(bm, (math.cos(a) * .23, -.32 + math.sin(a) * .23, 3.05), (math.cos(a + .63) * .23, -.32 + math.sin(a + .63) * .23, 3.05), .014, .014, 5, 8) for a in [i * .63 for i in range(10)]]; [cyl(bm, (math.cos(a) * .22, -.32 + math.sin(a) * .22, 3.05), (math.cos(a + .3) * .12, -.32 + math.sin(a + .3) * .12, 2.65), .007, .007, 3, 7, False) for a in [i * .7 for i in range(9)]]; W(0, .6, .12, .8, .7, .22, bevel=.05, mat=1)
    if k == 'post': cyl(bm, (0, 0, 0), (0, 0, 1.05), .05, .05, 6, 2); W(0, -.05, 1.12, .2, .5, .1, mat=3); cyl(bm, (0, -.3, 1.17), (0, .2, 1.17), .1, .1, 10, 3); W(.115, .05, 1.22, .01, .03, .16, mat=0); W(.115, .02, 1.28, .012, .1, .06, mat=0)
    if k == 'bins': [(W(x, 0, .5, .55, .6, .95, bevel=.05, mat=m), W(x, -.02, 1.0, .6, .68, .08, bevel=.02, mat=m), [cyl(bm, (x + s * .24, .28, .1), (x + s * .3, .28, .1), .1, .1, 8, 12) for s in (-1, 1)]) for x, m in ((-.36, 5), (.36, 3))]
    if k == 'grill': [cyl(bm, (x, y, 0), (x * .6, y * .6, .7), .02, .02, 5, 1) for x, y in ((-.32, -.22), (.32, -.22), (0, .34))]; ball(bm, 0, 0, .78, .32, .32, .2, 14, 8, 12); ball(bm, 0, .03, .86, .33, .33, .2, 14, 8, 0); cyl(bm, (-.06, 0, 1.07), (.06, 0, 1.07), .02, .02, 5, 2); W(.52, 0, .74, .36, .3, .03, mat=2)
    if k == 'swing':
        for s in (-1, 1): cyl(bm, (s * 1.5, -.8, 0), (s * 1.3, 0, 2.2), .04, .04, 6, 0); cyl(bm, (s * 1.5, .8, 0), (s * 1.3, 0, 2.2), .04, .04, 6, 0)
        cyl(bm, (-1.35, 0, 2.2), (1.35, 0, 2.2), .045, .045, 6, 4); [(cyl(bm, (x - .2, 0, 2.2), (x - .2, y, .52), .008, .008, 3, 6, False), cyl(bm, (x + .2, 0, 2.2), (x + .2, y, .52), .008, .008, 3, 6, False), W(x, y, .5, .46, .2, .03, mat=3)) for x, y in ((-.7, .12), (0, -.2))]; loft(bm, [[(.65 + a, -.1, 1.5), (.65 + a, -1.7, .2), (.65 + a, -1.7, .24), (.65 + a, -.1, 1.55)] for a in (0, .42)], 4); [cyl(bm, (.65 + a, .05, 0), (.65 + a, -.05, 1.55), .02, .02, 5, 0) for a in (0, .42)]
    if k == 'tramp': [cyl(bm, (math.cos(a) * 1.5, math.sin(a) * 1.5, 0), (math.cos(a) * 1.5, math.sin(a) * 1.5, 2.3), .03, .03, 5, 1) for a in [i * math.tau / 8 for i in range(8)]]; cyl(bm, (0, 0, .7), (0, 0, .73), 1.35, 1.35, 20, 12); [cyl(bm, (math.cos(i * math.tau / 16) * 1.45, math.sin(i * math.tau / 16) * 1.45, .74), (math.cos((i + 1) * math.tau / 16) * 1.45, math.sin((i + 1) * math.tau / 16) * 1.45, .74), .1, .1, 6, 3) for i in range(16)]; [cyl(bm, (math.cos(i * math.tau / 8) * 1.5, math.sin(i * math.tau / 8) * 1.5, z), (math.cos((i + 1) * math.tau / 8) * 1.5, math.sin((i + 1) * math.tau / 8) * 1.5, z), .012, .012, 3, 12, False) for i in range(8) for z in (1.2, 1.7, 2.25)]
    if k == 'shed': W(0, 0, 1, 2.2, 1.8, 2, mat=2); [loft(bm, [[(x, s * 1.05, 1.9), (x, 0, 2.7), (x, 0, 2.62), (x, s * 1.05, 1.82)] for x in (-1.22, 1.22)], 1) for s in (-1, 1)]; [bm.faces.new([bm.verts.new(p) for p in ((s * 1.1, -.9, 2), (s * 1.1, 0, 2.62), (s * 1.1, .9, 2))]).__setattr__('material_index', 2) for s in (-1, 1)]; W(0, -.91, .9, 1.1, .03, 1.7, mat=7); [W(s * .27, -.93, .9, .48, .03, 1.6, mat=0) for s in (-1, 1)]
    if k == 'fence': [W(-1.05 + i * .3, 0, .45, .13, .03, .9, mat=7) for i in range(8)]; [W(-1.05 + i * .3, 0, .92, .092, .03, .092, R(.785, 'Y'), mat=7) for i in range(8)]; [W(0, .03, z, 2.4, .04, .07, mat=7) for z in (.25, .68)]
    if k == 'patio': cyl(bm, (0, 0, .7), (0, 0, .74), .6, .6, 14, 7); cyl(bm, (0, 0, 0), (0, 0, 2.4), .03, .03, 6, 7); cyl(bm, (0, 0, 2.05), (0, 0, 2.5), 1.4, .03, 10, 0, False); cyl(bm, (0, 0, 2.03), (0, 0, 2.48), 1.38, .02, 10, 7, False); [(W(math.cos(a) * 1.0, math.sin(a) * 1.0, .44, .46, .46, .05, R(a, 'Z'), mat=5), W(math.cos(a) * 1.22, math.sin(a) * 1.22, .72, .05, .46, .55, R(a, 'Z'), mat=5), [cyl(bm, (math.cos(a) * 1.0 + u, math.sin(a) * 1.0 + v, 0), (math.cos(a) * 1.0 + u, math.sin(a) * 1.0 + v, .43), .015, .015, 4, 1) for u in (-.18, .18) for v in (-.18, .18)]) for a in (.8, 2.9, 5)]
    if k == 'pumpkins': [pumpkin(bm, *p) for p in ((-.38, 0, .27, 8, 0, 0), (.2, -.05, .33, 8, 0, 0), (-.02, -.44, .19, 7, 0, 0))]
    if k == 'jack': pumpkin(bm, 0, 0, .3, face=True)
    if k == 'jack2': W(0, .1, .3, .8, .5, .6, bevel=.03, mat=11); pumpkin(bm, -.12, .05, .28, z=.6, face=True); pumpkin(bm, .5, -.25, .17); cyl(bm, (.42, .3, 0), (.36, .3, 1.7), .03, .02, 5, 11); [cyl(bm, (.4, .3, .4 + i * .3), (.4 + math.cos(i * 2.2) * .45, .3 + math.sin(i * 2.2) * .4, .75 + i * .3), .02, .004, 4, 11) for i in range(5)]
    if k == 'ghost': ball(bm, 0, 0, 1.35, .62, .55, .75, 12, 7, 7); cyl(bm, (0, 0, .15), (0, 0, 1.3), .78, .62, 12, 7); [ball(bm, math.cos(a) * .62, math.sin(a) * .62, .15, .22, .22, .16, 5, 3, 7) for a in [i * 1.047 for i in range(6)]]; [ball(bm, s * .2, -.5, 1.55, .09, .07, .14, 8, 6, 12) for s in (-1, 1)]; ball(bm, 0, -.56, 1.2, .12, .07, .16, 8, 6, 12); [ball(bm, s * .72, -.3, 1.1, .2, .26, .13, 8, 5, 7) for s in (-1, 1)]; pumpkin(bm, 0, -.8, .26, z=.6)
    if k == 'flam': [(cyl(bm, (x, y, 0), (x, y, .55), .012, .012, 4, 1), ball(bm, x, y, .68, .11, .2, .12, 9, 6, 9), cyl(bm, (x, y - .16, .72), (x, y - .26, .98), .035, .025, 6, 9), ball(bm, x, y - .3, 1.0, .045, .07, .045, 7, 5, 9), cyl(bm, (x, y - .35, .99), (x, y - .43, .93), .02, .004, 5, 12)) for x, y in ((-.3, .1), (.28, -.1))]
    if k == 'gnome': [ball(bm, s * .07, -.05, .04, .06, .1, .045, 7, 5, 12) for s in (-1, 1)]; cyl(bm, (0, 0, .05), (0, 0, .34), .15, .11, 12, 5); cyl(bm, (0, 0, .15), (0, 0, .19), .147, .142, 12, 12); W(0, -.145, .17, .05, .02, .05, mat=4); ball(bm, 0, 0, .4, .1, .095, .1, 11, 8, 11); ball(bm, 0, -.06, .32, .095, .07, .12, 10, 7, 7); ball(bm, 0, -.1, .405, .027, .027, .025, 7, 5, 9); [ball(bm, s * .04, -.088, .435, .011, .009, .013, 5, 4, 12) for s in (-1, 1)]; cyl(bm, (0, 0, .45), (.02, .03, .8), .115, .006, 12, 0); [ball(bm, s * .15, -.05, .27, .04, .05, .09, 7, 5, 5) for s in (-1, 1)]
    if k == 'dog': W(0, 0, .4, .8, 1, .75, mat=0); [loft(bm, [[(0, y, 1.2), (s * .52, y, .72), (s * .52, y, .66), (0, y, 1.13)] for y in (-.58, .58)], 1) for s in (-1, 1)]; [bm.faces.new([bm.verts.new(p) for p in ((-.4, q, .77), (.4, q, .77), (0, q, 1.14))]).__setattr__('material_index', 0) for q in (-.5, .5)]; W(0, -.505, .35, .36, .02, .45, mat=12); cyl(bm, (0, -.5, .57), (0, -.515, .57), .18, .18, 10, 12); cyl(bm, (.6, -.7, 0), (.6, -.7, .1), .16, .12, 10, 3)
    if k == 'leafpile': [ball(bm, x, y, 0, rx, rx * .9, h, 7, 4, m) for x, y, rx, h, m in ((0, 0, .8, .5, 8), (.45, .15, .5, .3, 8), (-.45, -.1, .55, .28, 8), (.05, -.45, .5, .24, 8), (.3, -.35, .3, .3, 0), (-.25, .3, .4, .34, 4), (-.7, .25, .28, .14, 0))]; cyl(bm, (.35, .2, .1), (.6, .5, 1.35), .02, .02, 5, 2); W(.33, .17, .12, .5, .06, .05, mat=1)
    if k == 'flag': cyl(bm, (0, 0, 0), (0, 0, 6), .05, .03, 8, 7); ball(bm, 0, 0, 6.05, .08, .08, .08, 8, 6, 4); W(.65, 0, 5.4, 1.2, .015, .75, mat=5); W(.65, 0, 5.4, .5, .02, .3, mat=7)
    if k == 'lamp': cyl(bm, (0, 0, 0), (0, 0, 1.8), .045, .035, 8, 12); W(0, 0, 1.98, .2, .2, .3, mat=10); [W(a * .1, b * .1, 1.98, .02, .02, .32, mat=12) for a in (-1, 1) for b in (-1, 1)]; cyl(bm, (0, 0, 2.13), (0, 0, 2.3), .18, .01, 4, 12); W(.26, 0, 1.45, .4, .02, .14, mat=7)
    if k == 'bath': cyl(bm, (0, 0, 0), (0, 0, .1), .24, .2, 12, 6); cyl(bm, (0, 0, .1), (0, 0, .75), .07, .09, 10, 6); cyl(bm, (0, 0, .75), (0, 0, .87), .12, .38, 16, 6); cyl(bm, (0, 0, .85), (0, 0, .875), .32, .32, 16, 3); ball(bm, .3, 0, .95, .05, .08, .05, 7, 5, 0)
    if k == 'gazebo':
        cyl(bm, (0, 0, 0), (0, 0, .3), 2.3, 2.3, 8, 2); P = [(math.cos((i + .5) * math.pi / 4) * 2.1, math.sin((i + .5) * math.pi / 4) * 2.1) for i in range(8)]
        [cyl(bm, (x, y, .3), (x, y, 2.7), .08, .08, 8, 7) for x, y in P]; cyl(bm, (0, 0, 2.7), (0, 0, 2.85), 2.45, 2.45, 8, 7); cyl(bm, (0, 0, 2.85), (0, 0, 4.0), 2.6, .3, 8, 1); cyl(bm, (0, 0, 4.0), (0, 0, 4.3), .35, .3, 8, 7); cyl(bm, (0, 0, 4.3), (0, 0, 4.7), .42, .02, 8, 1)
        for i in range(8):
            if i in (5,): continue
            (x0, y0), (x1, y1) = P[i], P[(i + 1) % 8]; cyl(bm, (x0, y0, 1.1), (x1, y1, 1.1), .04, .04, 5, 7); cyl(bm, (x0, y0, .5), (x1, y1, .5), .03, .03, 5, 7); [cyl(bm, (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, .5), (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 1.1), .02, .02, 4, 7, False) for t in (.2, .4, .6, .8)]
    if k == 'picnic': W(0, 0, .74, 1.8, .75, .06, mat=2); [W(0, s * .72, .45, 1.8, .27, .05, mat=2) for s in (-1, 1)]; [(W(x, 0, .4, .07, 1.5, .08, mat=2), W(x, .35, .38, .07, .08, .85, R(.45), mat=2), W(x, -.35, .38, .07, .08, .85, R(-.45), mat=2)) for x in (-.65, .65)]
    if k == 'hay': W(0, 0, .25, 1.0, .5, .5, bevel=.03, mat=11); [W(x, 0, .25, .02, .52, .52, mat=2) for x in (-.25, .25)]
    if k == 'round': cyl(bm, (-.6, 0, .7), (.6, 0, .7), .7, .7, 18, 11); [cyl(bm, (s * .6, 0, .7), (s * .61, 0, .7), .45, .45, 14, 2) for s in (-1, 1)]
    if k == 'corn':
        for x, y, h in ((-.28, .05, 2.3), (.05, -.12, 2.5), (.32, .12, 2.2)):
            cyl(bm, (x, y, 0), (x, y, h), .025, .012, 4, 11, False); cyl(bm, (x, y, h - .05), (x, y, h + .22), .05, .01, 4, 2, False); cyl(bm, (x + .03, y, h * .5), (x + .08, y, h * .5 + .26), .045, .02, 5, 4)
            for i in range(5): a = i * 2.4 + x * 9; z = .35 + i * h * .16; f = bm.faces.new([bm.verts.new(p) for p in ((x, y, z), (x + math.cos(a) * .22 + math.sin(a) * .05, y + math.sin(a) * .22 - math.cos(a) * .05, z + .28), (x + math.cos(a) * .5, y + math.sin(a) * .5, z + .08), (x + math.cos(a) * .22 - math.sin(a) * .05, y + math.sin(a) * .22 + math.cos(a) * .05, z + .28))]); f.material_index = 11 if i % 2 else 5
    if k == 'scare': cyl(bm, (0, .05, 0), (0, .05, 1.9), .035, .03, 5, 2); cyl(bm, (-.75, .05, 1.4), (.75, .05, 1.4), .03, .03, 5, 2); W(0, 0, 1.18, .44, .24, .6, bevel=.06, mat=0); [cyl(bm, (s * .2, 0, 1.42), (s * .7, 0, 1.38), .09, .07, 7, 0) for s in (-1, 1)]; [ball(bm, s * .78, 0, 1.38, .1, .06, .07, 6, 4, 11) for s in (-1, 1)]; W(0, 0, .85, .36, .2, .14, mat=3); [cyl(bm, (s * .1, 0, .85), (s * .13, 0, .3), .09, .1, 7, 3) for s in (-1, 1)]; ball(bm, 0, 0, 1.72, .17, .16, .19, 10, 7, 11); [ball(bm, s * .06, -.15, 1.76, .02, .02, .02, 5, 4, 12) for s in (-1, 1)]; cyl(bm, (0, 0, 1.84), (0, 0, 1.86), .32, .32, 12, 2); cyl(bm, (0, 0, 1.86), (.04, .02, 2.12), .16, .07, 10, 2)
    if k == 'dump': loft(bm, [[(x, -.6, .15), (x, .6, .15), (x, .7, 1.25), (x, -.75, 1.05)] for x in (-1, 1)], 5); [W(s * .5, 0, 1.2, .97, 1.45, .06, R(.14), mat=12) for s in (-1, 1)]; [W(x, -.72, .65, .06, .06, .8, R(-.12), mat=5) for x in (-.7, 0, .7)]; [cyl(bm, (x - .04, y, .08), (x + .04, y, .08), .08, .08, 8, 12) for x in (-.8, .8) for y in (-.4, .4)]
    if k == 'barrel': cyl(bm, (0, 0, 0), (0, 0, .06), .34, .34, 12, 12); [cyl(bm, (0, 0, .06 + i * .19), (0, 0, .25 + i * .19), .27 - i * .012, .258 - i * .012, 12, 8 if i % 2 == 0 else 7) for i in range(5)]
    if k == 'cafe': cyl(bm, (0, 0, .72), (0, 0, .75), .36, .36, 14, 1); cyl(bm, (0, 0, 0), (0, 0, .72), .03, .03, 6, 1); cyl(bm, (0, 0, 0), (0, 0, .03), .22, .22, 10, 1); [(cyl(bm, (s * .62, 0, .45), (s * .62, 0, .48), .2, .2, 12, 0), [cyl(bm, (s * .62 + u, v, 0), (s * .62 + u * .8, v * .8, .45), .012, .012, 4, 1) for u in (-.15, .15) for v in (-.15, .15)], W(s * .82, 0, .72, .03, .32, .34, mat=0)) for s in (-1, 1)]; cyl(bm, (.1, .05, .75), (.1, .05, .85), .04, .045, 8, 7)
    if k == 'board': [W(0, s * .16, .5, .6, .03, 1.0, R(s * -.16), mat=2) for s in (-1, 1)]; W(0, -.185, .52, .5, .02, .8, R(.16), mat=12); [W(-.04 * (i % 2), -.2 - (.52 - z) * -.16, z, .34 - .06 * (i % 3), .012, .035, R(.16), mat=m) for i, (z, m) in enumerate(((.8, 7), (.66, 4), (.54, 7), (.42, 9), (.3, 7)))]
    if k == 'kbike':  [cyl(bm, (-.02, y, .22), (.02, y, .22), .22, .22, 14, 12) for y in (-.36, .36)]; [cyl(bm, (-.025, y, .22), (.025, y, .22), .16, .16, 14, 7) for y in (-.36, .36)]; cyl(bm, (0, -.36, .22), (0, -.24, .68), .02, .02, 6, 9); cyl(bm, (0, -.27, .52), (0, .14, .3), .025, .025, 6, 9); cyl(bm, (0, .36, .22), (0, .14, .3), .02, .02, 6, 9); cyl(bm, (0, .14, .3), (0, .2, .56), .02, .02, 6, 9); cyl(bm, (-.2, -.24, .68), (.2, -.24, .68), .015, .015, 5, 12); W(0, .22, .58, .13, .22, .05, bevel=.02, mat=7)
    if k == 'mower':  # walk-behind, handle to +y
        W(0, 0, .22, .56, .66, .16, bevel=.05, mat=0); cyl(bm, (0, -.02, .3), (0, -.02, .5), .17, .15, 14, 12); cyl(bm, (0, -.02, .5), (0, -.02, .54), .12, .1, 12, 0); [cyl(bm, (s * .3, y, r), (s * .36, y, r), r, r, 14, 12) for s in (-1, 1) for y, r in ((-.27, .1), (.27, .13))]; [cyl(bm, (s * .32, y, r), (s * .37, y, r), r * .55, r * .55, 10, 7) for s in (-1, 1) for y, r in ((-.27, .1), (.27, .13))]; [cyl(bm, (s * .24, .28, .25), (s * .24, 1.05, .98), .014, .014, 6, 12) for s in (-1, 1)]; cyl(bm, (-.24, 1.05, .98), (.24, 1.05, .98), .022, .022, 7, 12); W(0, .5, .38, .4, .4, .34, R(-.4), bevel=.06, mat=1)
    if k == 'tractor': W(0, -.75, .95, .8, 1.5, .6, bevel=.06, mat=5); W(0, -1.52, .95, .74, .04, .5, mat=12); [cyl(bm, (s * .25, -1.5, 1.05), (s * .25, -1.56, 1.05), .08, .08, 10, 10) for s in (-1, 1)]; W(0, .45, .85, .9, 1.0, .5, mat=5); [cyl(bm, (s * .55, .5, .75), (s * .95, .5, .75), .75, .75, 20, 12) for s in (-1, 1)]; [cyl(bm, (s * .8, .5, .75), (s * .97, .5, .75), .4, .4, 14, 4) for s in (-1, 1)]; [cyl(bm, (s * .5, -1.15, .4), (s * .75, -1.15, .4), .4, .4, 16, 12) for s in (-1, 1)]; [cyl(bm, (s * .66, -1.15, .4), (s * .77, -1.15, .4), .2, .2, 12, 4) for s in (-1, 1)]; W(0, .55, 1.25, .5, .5, .1, bevel=.03, mat=4); W(0, .82, 1.5, .5, .08, .4, bevel=.03, mat=4); cyl(bm, (0, -.02, 1.2), (0, .12, 1.55), .02, .02, 6, 12); cyl(bm, (0, .1, 1.53), (0, .15, 1.56), .2, .2, 14, 12); cyl(bm, (.25, -.9, 1.2), (.25, -.9, 1.9), .035, .035, 8, 12); [W(s * .72, .5, 1.52, .4, .9, .06, bevel=.02, mat=5) for s in (-1, 1)]
    if k == 'wagon': W(0, 0, .8, 1.9, 3.8, .1, mat=2); [W(s * .93, 0, 1.15, .05, 3.8, .12, mat=2) for s in (-1, 1)]; [W(s * .93, y, 1.0, .06, .08, .5, mat=2) for s in (-1, 1) for y in (-1.8, -.6, .6, 1.8)]; [cyl(bm, (s * .8, y, .4), (s * .95, y, .4), .4, .4, 16, 12) for s in (-1, 1) for y in (-1.2, 1.2)]; [cyl(bm, (s * .9, y, .4), (s * .97, y, .4), .2, .2, 12, 0) for s in (-1, 1) for y in (-1.2, 1.2)]; [W(s * .55, y, 1.1, .5, 1.0, .5, bevel=.03, mat=11) for s in (-1, 1) for y in (-1.2, 0, 1.2)]; cyl(bm, (0, -1.9, .7), (0, -2.9, .6), .04, .04, 6, 12)
    # ---- minigame pieces
    if k == 'pin':
        P = [(.026, 0), (.03, .02), (.045, .08), (.058, .12), (.05, .18), (.03, .245), (.024, .275), (.03, .32), (.032, .345), (.022, .375), (.004, .382)]; [cyl(bm, (0, 0, a[1]), (0, 0, b[1]), a[0], b[0], 12, 7, False) for a, b in zip(P, P[1:])]; [cyl(bm, (0, 0, z), (0, 0, z + .012), r, r, 12, 0, False) for z, r in ((.255, .0285), (.28, .0262))]
    if k == 'goal': [cyl(bm, (s * 3.66, 0, 0), (s * 3.66, 0, 2.44), .06, .06, 10, 7) for s in (-1, 1)]; cyl(bm, (-3.7, 0, 2.44), (3.7, 0, 2.44), .06, .06, 10, 7); [cyl(bm, (s * 3.66, 0, 2.44), (s * 3.66, 1.0, 2.3), .03, .03, 6, 7) for s in (-1, 1)]; [cyl(bm, (s * 3.66, 1.0, 2.3), (s * 3.66, 2.2, 0), .03, .03, 6, 7) for s in (-1, 1)]; [cyl(bm, (-3.66 + i * .366, 1.0, 2.3), (-3.66 + i * .366, 2.2, 0), .007, .007, 3, 7, False) for i in range(21)]; [cyl(bm, (-3.66, 1 + t * 1.2, 2.3 * (1 - t)), (3.66, 1 + t * 1.2, 2.3 * (1 - t)), .007, .007, 3, 7, False) for t in (0, .16, .32, .48, .64, .8, .96)]; [cyl(bm, (-3.66 + i * .366, 0, 2.44), (-3.66 + i * .366, 1.0, 2.3), .007, .007, 3, 7, False) for i in range(21)]
    if k == 'shell':  # a single scull, bow at -y
        P = [(-4.0, .01, .16), (-3.2, .1, .02), (-1.8, .2, -.06), (0, .26, -.08), (1.8, .2, -.06), (3.2, .1, .02), (4.0, .01, .16)]; loft(bm, [[(-w, y, .2), (-w * .8, y, (z + .2) / 2 - .02), (0, y, z), (w * .8, y, (z + .2) / 2 - .02), (w, y, .2), (0, y, .23)] for y, w, z in P], 7); W(0, .1, .2, .4, 1.9, .06, mat=12); W(0, .15, .3, .3, .28, .05, bevel=.02, mat=2); [cyl(bm, (0, -.1, .22), (s * .85, -.2, .34), .015, .015, 5, 1) for s in (-1, 1)]; ball(bm, 0, -4.0, .18, .05, .06, .05, 7, 5, 0)
    if k == 'oar': cyl(bm, (-.9, 0, 0), (1.9, 0, 0), .022, .018, 7, 7); W(2.1, 0, 0, .5, .02, .2, bevel=.008, mat=0); cyl(bm, (-.95, 0, 0), (-.8, 0, 0), .03, .03, 7, 12)
    if k == 'treb': [cyl(bm, (s * .7, -1.2, 0), (s * .55, 0, 2.2), .08, .07, 7, 2) for s in (-1, 1)]; [cyl(bm, (s * .7, 1.2, 0), (s * .55, 0, 2.2), .08, .07, 7, 2) for s in (-1, 1)]; [W(s * .7, 0, .08, .14, 2.9, .16, mat=2) for s in (-1, 1)]; [W(0, y, .1, 1.5, .14, .12, mat=2) for y in (-1.2, 0, 1.2)]; cyl(bm, (-.65, 0, 2.15), (.65, 0, 2.15), .05, .05, 8, 1); [cyl(bm, (s * .9, y, .28), (s * 1.05, y, .28), .28, .28, 12, 2) for s in (-1, 1) for y in (-1.1, 1.1)]
    if k == 'arm6': W(0, -.6, 0, .14, 4.0, .16, mat=2); W(0, 1.3, -.35, .7, .6, .6, bevel=.04, mat=6); [W(0, y, 0, .17, .06, .19, mat=1) for y in (-2, -1, .8)]; cyl(bm, (0, -2.55, .06), (0, -2.55, .2), .16, .26, 10, 1, False)
    # ---- things for your house
    if k == 'arcade': loft(bm, [[(x, -.36, 0), (x, .4, 0), (x, .4, 1.9), (x, -.28, 1.9), (x, -.36, 1.66), (x, -.12, 1.58), (x, -.06, 1.12), (x, -.42, .96), (x, -.36, .86)] for x in (-.36, .36)], 12); [W(s * .365, .05, .95, .02, .74, 1.86, mat=3) for s in ()]; W(0, -.1, 1.35, .58, .03, .42, R(-.12), mat=10); W(0, -.33, 1.78, .66, .03, .18, R(.3), mat=9); cyl(bm, (-.16, -.28, 1.0), (-.16, -.3, 1.13), .012, .012, 5, 6); ball(bm, -.16, -.3, 1.15, .035, .035, .035, 8, 6, 0); [cyl(bm, (.02 + i * .1, -.26, 1.03), (.02 + i * .1, -.265, 1.055), .03, .03, 9, m) for i, m in enumerate((4, 5, 3))]; W(0, -.365, .5, .3, .02, .4, mat=1); [W(x, -.38, .5, .05, .02, .09, mat=0) for x in (-.06, .06)]
    if k == 'pinball': W(0, 0, .86, .68, 1.35, .24, R(.07), bevel=.02, mat=0); W(0, -.02, .985, .6, 1.2, .02, R(.07), mat=3); [cyl(bm, (x, y, 1.0 + y * .07), (x, y, 1.05 + y * .07), .06, .06, 10, m) for x, y, m in ((-.12, .2, 4), (.12, .28, 9), (0, .02, 10))]; [W(x, y, .37, .06, .06, .75, mat=6) for x in (-.29, .29) for y in (-.58, .58)]; W(0, .6, 1.45, .74, .2, .78, bevel=.02, mat=12); W(0, .49, 1.5, .64, .02, .56, mat=10); W(0, .48, 1.62, .5, .02, .16, mat=0)
    if k == 'foos': W(0, 0, .82, .78, 1.4, .2, bevel=.02, mat=2); W(0, 0, .925, .66, 1.26, .01, mat=5); [cyl(bm, (-.7, -.52 + i * .15, .98), (.7, -.52 + i * .15, .98), .009, .009, 5, 6) for i in range(8)]; [W(-.2 + j * .2, -.52 + i * .15, .96, .035, .025, .12, mat=0 if i % 2 else 3) for i in range(8) for j in range(3)]; [W(x, y, .36, .07, .07, .72, mat=2) for x in (-.33, .33) for y in (-.62, .62)]
    if k == 'tank': W(0, 0, .4, 1.3, .45, .8, bevel=.02, mat=2); W(0, 0, 1.12, 1.24, .4, .6, mat=3); W(0, 0, 1.45, 1.3, .44, .07, mat=12); W(0, -.205, .86, 1.24, .01, .08, mat=11); [ball(bm, x, -.21, z, .07, .012, .04, 8, 5, m) for x, z, m in ((-.35, 1.2, 8), (.1, 1.05, 4), (.38, 1.28, 9), (-.1, 1.32, 0))]; [ball(bm, x, -.21, .98, .05, .012, .12, 6, 5, 5) for x in (-.5, .24, .5)]
    if k == 'trophy': W(0, .02, .95, 1.2, .4, 1.9, bevel=.02, mat=2); W(0, -.19, 1.05, 1.06, .02, 1.5, mat=12); [W(0, -.2, z, 1.06, .06, .03, mat=2) for z in (.72, 1.18)]
    if k == 'cup': W(0, 0, .03, .12, .12, .06, mat=12); cyl(bm, (0, 0, .06), (0, 0, .13), .015, .02, 7, 4); cyl(bm, (0, 0, .13), (0, 0, .27), .025, .075, 12, 4); [cyl(bm, (s * .065, 0, .25), (s * .11, 0, .22), .009, .009, 5, 4) for s in (-1, 1)]; [cyl(bm, (s * .11, 0, .22), (s * .045, 0, .16), .009, .009, 5, 4) for s in (-1, 1)]
    if k == 'recl': W(0, 0, .3, .9, .9, .3, bevel=.07, mat=0); W(0, .36, .75, .86, .28, .8, R(.16), bevel=.1, mat=0); [W(s * .46, -.02, .45, .2, .95, .4, bevel=.08, mat=0) for s in (-1, 1)]; W(0, -.72, .32, .74, .5, .16, R(-.15), bevel=.06, mat=0)
    bm.normal_update(); return obj_from_bm(bm, k)
YARD = ('hoop', 'post', 'bins', 'grill', 'swing', 'tramp', 'shed', 'fence', 'patio', 'pumpkins', 'jack', 'jack2', 'ghost', 'flam', 'gnome', 'dog', 'leafpile', 'flag', 'lamp', 'bath', 'gazebo', 'picnic', 'hay', 'round', 'corn', 'scare', 'dump', 'barrel', 'cafe', 'board', 'kbike', 'mower', 'tractor', 'wagon', 'pin', 'goal', 'shell', 'oar', 'treb', 'arm6', 'arcade', 'pinball', 'foos', 'tank', 'trophy', 'cup', 'recl')

def build():
    mi = lambda c, f: f.material_index
    def sv(o, n): Mesh().add(o, mi).save(n); o.name = n; return o
    for k in NEW: sv(carx(k), 'car_' + k); o = carx(k, True); decimate(o, 260); sv(o, 'car_' + k + '1')
    for k in ('boxtruck', 'schoolbus', 'icecream', 'mail', 'trash'): sv(boxy(k), 'car_' + k); o = boxy(k, True); decimate(o, 380); sv(o, 'car_' + k + '1')
    sv(taxi(0), 'taxi'); sv(taxi(1), 'taxi1')
    for k in ('scoot', 'cart'): sv(small(k), 'ride_' + k)
    if HQ[0]: HQ[0] = 2
    for k in range(3, 11): Mesh().add(house(k), mi, flat=True).save(f'house{k}'); Mesh().add(house(k, True), mi, flat=True).save(f'house{k}b')
    for k in ('gable', 'hip', 'dormer', 'turret', 'chimney', 'garage'): Mesh().add(cap(k), mi, flat=True).save('cap_' + k)
    if HQ[0]: HQ[0] = 1
    for k in YARD: sv(yard(k), 'y_' + k)
