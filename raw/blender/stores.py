"""stores.py: what stands in the shops of the 1:1 city (js/stores.js). Built by build_stores.py.

Every model stands on the floor at its middle, faces the customer (-y here, +z in
the game) and is in metres. S names the colour slots; COLORS in build_stores.py
gives them their colours, and a shop can repaint the first two."""
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler
import kit

S = {n: i for i, n in enumerate('accent trim wood dark white black steel grey glass screen lamp red blue yellow green orange purple pink cream brown teal leaf skin mirror tan gold navy tile'.split())}
GOODS = ['red', 'blue', 'yellow', 'green', 'orange', 'purple', 'pink', 'cream', 'teal', 'white', 'navy', 'tan']
R = random.Random(7)


class M:
    def __init__(s): s.bm = bmesh.new()
    def box(s, x, y, z, w, d, h, c, bevel=0, rot=None):
        kit.cube(s.bm, x, y, z + h / 2, w, d, h, rot and Euler(rot).to_matrix().to_4x4(), bevel, S[c]); return s
    def cyl(s, x, y, z, r, h, c, n=12, r2=None):
        kit.cyl(s.bm, (x, y, z), (x, y, z + h), r, r if r2 is None else r2, n, S[c]); return s
    def rod(s, a, b, r, c, n=6): kit.cyl(s.bm, a, b, r, r, n, S[c]); return s
    def ball(s, x, y, z, rx, ry, rz, c, u=10, v=7): kit.ball(s.bm, x, y, z, rx, ry, rz, u, v, S[c]); return s
    def done(s, name):
        o = kit.obj_from_bm(s.bm, name); m = kit.Mesh(); m.add(o, lambda c, f: f.material_index); m.save(name); return o


def bottle(m, x, y, z, h, c, cap='black', r=.036, n=5):
    m.cyl(x, y, z, r, h * .62, c, n); m.cyl(x, y, z + h * .62, r, h * .16, c, n, r * .4); m.cyl(x, y, z + h * .78, r * .42, h * .22, cap, n)


def goods(m, *a):
    """one shelf's worth of things, without the undersides and backs nobody sees"""
    keep = set(m.bm.faces); shelf(m, *a); m.bm.normal_update()
    bmesh.ops.delete(m.bm, geom=[f for f in m.bm.faces if f not in keep and (f.normal.z < -.5 or f.normal.y > .6)], context='FACES')


def shelf(m, x0, x1, y, z, h, kind, deep=.26):
    """the front row is at y"""
    x = x0 + .02
    while x < x1 - .05:
        c = R.choice(GOODS)
        if kind == 'box':
            w = R.uniform(.09, .2); k = min(h * R.uniform(.55, .92), .34)
            for i in range(1 if w > .15 else 2):
                if x + w < x1: m.box(x + w / 2, y + deep / 2, z, w - .012, deep, k, c)
                x += w
        elif kind == 'can':
            r = R.uniform(.035, .05); k = min(h * .8, R.choice([.11, .14]))
            for i in range(R.randint(2, 4)):
                if x + 2 * r < x1:
                    m.cyl(x + r, y + r, z, r, k, c, 6)
                    if h > .3: m.cyl(x + r, y + r, z + k + .004, r, k, c, 6)
                x += 2 * r + .008
        elif kind == 'bottle':
            k = min(h * .9, R.uniform(.24, .33)); r = R.uniform(.034, .044); c = R.choice(['green', 'dark', 'red', 'tan', 'blue', 'orange', 'gold', 'teal', 'white'])
            for i in range(R.randint(2, 4)):
                if x + 2 * r < x1: bottle(m, x + r, y + r + .01, z, k, c, R.choice(['black', 'gold', 'white']), r)
                x += 2 * r + .012
        elif kind == 'book':
            w = R.uniform(.022, .055); k = min(h * R.uniform(.7, .93), .3); m.box(x + w / 2, y + .1, z, w - .003, .2, k, R.choice(GOODS + ['brown', 'dark'])); x += w
        elif kind == 'paint':
            if x + .19 < x1: m.cyl(x + .095, y + .1, z, .085, .19, 'steel', 10); m.cyl(x + .095, y + .1, z + .05, .087, .1, c, 10)
            x += .2
        elif kind == 'toy':
            t = R.random(); w = .2
            if x + w > x1: break
            if t < .35: m.ball(x + .1, y + .12, z + .09, .08, .08, .09, c, 8, 6); m.ball(x + .1, y + .1, z + .21, .06, .06, .06, c, 8, 6); m.ball(x + .06, y + .1, z + .27, .02, .02, .02, c, 5, 4); m.ball(x + .14, y + .1, z + .27, .02, .02, .02, c, 5, 4)
            elif t < .65: m.ball(x + .1, y + .12, z + .1, .1, .1, .1, c, 9, 7)
            else: m.box(x + .1, y + .12, z, .17, .1, min(h * .85, .27), c); m.box(x + .1, y + .065, z + .05, .11, .02, .13, 'white')
            x += w + .02
        elif kind == 'shoe':
            if x + .24 > x1: break
            for d in (0, .11): m.box(x + .05 + d, y + .15, z, .085, .27, .035, 'white'); m.box(x + .05 + d, y + .18, z + .035, .078, .2, .05, c); m.box(x + .05 + d, y + .235, z + .085, .075, .09, .05, c)
            x += .27
        elif kind == 'jar':
            r = .045; m.cyl(x + r, y + r, z, r, min(.13, h * .7), R.choice(['white', 'orange', 'white', 'teal', 'blue']), 8); m.cyl(x + r, y + r, z + min(.13, h * .7), r * .9, .03, 'white', 8); x += .1
        elif kind == 'bread':
            t = R.random()
            if t < .5: m.ball(x + .11, y + .14, z + .05, .11, .13, .065, 'tan', 8, 6); x += .23
            else: m.ball(x + .06, y + .17, z + .045, .045, .17, .05, 'gold', 7, 6); x += .11
        x += R.choice([0, 0, .015])


def gondola(name, kind, w=1.2, tiers=4, high=1.5):
    m = M(); m.box(0, 0, 0, w, .8, .14, 'grey'); m.box(0, 0, .14, w, .05, high - .14, 'white')
    for i in range(tiers):
        z = .16 + i * (high - .16) / tiers; d = .38 if i == 0 else .32; h = (high - .16) / tiers - .03
        for q in (-1, 1):
            m.box(0, q * (.025 + d / 2), z - .025, w, d, .025, 'white'); m.box(0, q * (.03 + d), z - .035, w, .012, .045, 'accent')
        goods(m, -w / 2, w / 2, -.02 - d, z, h, kind, d * .8)
        n = len(m.bm.faces); keep = set(m.bm.faces); goods(m, -w / 2, w / 2, -.02 - d, z, h, kind, d * .8)
        vs = list({v for f in m.bm.faces if f not in keep for v in f.verts}); bmesh.ops.rotate(m.bm, verts=vs, cent=(0, 0, 0), matrix=Matrix.Rotation(math.pi, 3, 'Z'))
    for q in (-1, 1): m.box(q * w / 2, 0, 0, .03, .8 if high < 1 else .7, high, 'white')
    m.done(name)


def wallshelf(name, kind, w=1.2, tiers=5, high=2.1, back='white', deep=.34):
    m = M(); m.box(0, -.02, 0, w, .04, high, back); m.box(0, -deep / 2 - .04, 0, w, deep, .12, 'trim')
    for i in range(tiers):
        z = .14 + i * (high - .2) / tiers; m.box(0, -.04 - deep / 2, z - .022, w, deep, .022, back); goods(m, -w / 2, w / 2, -.03 - deep, z, (high - .2) / tiers - .03, kind, deep * .85)
    for q in (-1, 1): m.box(q * (w / 2 - .012), -.04 - deep / 2, 0, .024, deep, high, back)
    m.box(0, -.04 - deep / 2, high - .06, w, deep, .06, 'accent'); m.done(name)


def fridge(name, kind='bottle'):
    m = M(); w = 1.3; m.box(0, -.36, 0, w, .72, .18, 'black'); m.box(0, -.03, .18, w, .06, 1.72, 'white'); m.box(0, -.36, 1.9, w, .72, .26, 'accent'); m.box(0, -.725, 1.94, w - .2, .012, .18, 'lamp')
    for q in (-1, 1): m.box(q * (w / 2 - .025), -.36, .18, .05, .72, 1.72, 'grey')
    for i in range(5):
        z = .22 + i * .34; m.box(0, -.34, z - .02, w - .1, .56, .02, 'steel'); goods(m, -w / 2 + .06, w / 2 - .06, -.6, z, .31, kind if i % 3 else 'can', .2)
    m.box(0, -.09, .2, w - .1, .02, 1.68, 'lamp')
    for x in (-w / 2 + .03, 0, w / 2 - .03): m.box(x, -.72, .18, .05, .04, 1.72, 'black')
    for x in (-.07, .07): m.box(x, -.76, .85, .025, .035, .5, 'steel')
    m.done(name)


def freezer():
    m = M(); m.box(0, 0, .06, 1.5, .8, .74, 'white', .03); m.box(0, 0, 0, 1.4, .7, .06, 'black'); m.box(0, 0, .8, 1.42, .72, .02, 'glass')
    for q in (-1, 1): m.box(0, q * .39, .78, 1.52, .05, .09, 'accent')
    for q in (-1, 1): m.box(q * .74, 0, .78, .05, .8, .09, 'accent')
    for i in range(14): m.box(-.6 + (i % 7) * .2, -.18 + (i // 7) * .34, .81, .16, .24, .045, R.choice(GOODS))
    m.done('s_freezer')


def counter(name, top='wood', body='accent', w=1.2):
    m = M(); m.box(0, 0, 0, w, .58, .1, 'black'); m.box(0, 0, .1, w, .64, .84, body); m.box(0, -.04, .94, w + .001, .8, .05, top)
    for x in (-w / 4, w / 4): m.box(x, -.325, .2, w / 2 - .1, .02, .62, 'trim')
    m.done(name)


def showcase(name, kind):
    """glass counter: the panes are left out, the edges and what lies inside are there"""
    m = M(); w = 1.2; m.box(0, 0, 0, w, .6, .42, 'trim'); m.box(0, 0, .42, w - .02, .56, .02, 'cream'); m.box(0, .27, .44, w, .03, .52, 'white')
    for x in (-w / 2 + .012, w / 2 - .012):
        for y in (-.288, .288): m.box(x, y, .42, .024, .024, .54, 'steel')
    for y in (-.288, .288): m.box(0, y, .95, w, .026, .026, 'steel')
    for x in (-w / 2 + .012, w / 2 - .012): m.box(x, 0, .95, .024, .6, .026, 'steel')
    m.box(0, .06, .69, w - .05, .36, .012, 'glass')
    if kind == 'jewel':
        for z, y0 in ((.44, -.2), (.702, -.06)):
            for i in range(6):
                x = -.46 + i * .184; m.box(x, y0 + .06, z, .13, .13, .03, 'navy'); c = R.choice(['gold', 'steel', 'gold'])
                for a in range(8): t = a * math.pi / 4; m.box(x + math.cos(t) * .035, y0 + .06 + math.sin(t) * .035, z + .03, .018, .018, .012, c)
                m.ball(x, y0 + .015, z + .05, .012, .012, .012, R.choice(['red', 'white', 'blue', 'green']), 6, 4)
    elif kind == 'phone':
        for z, y0 in ((.44, -.2), (.702, -.06)):
            for i in range(7): x = -.48 + i * .16; m.box(x, y0 + .07, z, .08, .15, .012, 'black'); m.box(x, y0 + .07, z + .012, .068, .13, .002, 'screen')
    elif kind == 'pastry':
        for z, y0 in ((.44, -.24), (.702, -.1)):
            for i in range(6):
                x = -.47 + i * .188; m.box(x, y0 + .1, z, .16, .22, .012, 'steel'); t = (i + (z > .5)) % 4
                if t == 0:
                    for k in range(4): m.ball(x - .035 + (k % 2) * .07, y0 + .05 + (k // 2) * .09, z + .035, .036, .042, .026, 'gold', 7, 5)
                elif t == 1: m.cyl(x, y0 + .1, z + .012, .075, .07, 'pink', 12); m.cyl(x, y0 + .1, z + .082, .076, .015, 'white', 12); m.ball(x, y0 + .1, z + .108, .014, .014, .014, 'red', 6, 4)
                elif t == 2:
                    for k in range(3): m.rod((x - .05 + k * .05, y0 + .03, z + .035), (x - .05 + k * .05, y0 + .17, z + .035), .02, 'tan', 7); m.ball(x - .05 + k * .05, y0 + .03, z + .035, .017, .012, .017, 'white', 6, 4)
                else:
                    for k in range(4): m.cyl(x - .035 + (k % 2) * .07, y0 + .05 + (k // 2) * .09, z + .012, .03, .03, 'brown', 8, .036); m.ball(x - .035 + (k % 2) * .07, y0 + .05 + (k // 2) * .09, z + .05, .034, .034, .022, R.choice(['white', 'pink', 'brown', 'teal']), 7, 5)
    elif kind == 'ammo':
        for z, y0 in ((.44, -.2), (.702, -.06)):
            x = -.55
            while x < .5:
                w2 = R.choice([.08, .11]); m.box(x + w2 / 2, y0 + .07, z, w2 - .01, .13, R.choice([.05, .09]), R.choice(['red', 'green', 'tan', 'navy', 'yellow', 'orange'])); x += w2 + .015
    elif kind == 'deli':
        for z, y0 in ((.44, -.24), (.702, -.1)):
            for i in range(4):
                x = -.42 + i * .28; t = R.choice(['pink', 'red', 'yellow', 'cream', 'tan'])
                if i % 2: m.ball(x, y0 + .12, z + .07, .1, .13, .07, t, 9, 6)
                else: m.box(x, y0 + .11, z, .2, .2, .035, 'steel'); m.box(x, y0 + .11, z + .035, .17, .17, .04, t)
    m.done(name)


def register():
    m = M(); m.box(0, .02, 0, .38, .38, .1, 'black', .01); m.box(0, .1, .1, .06, .06, .12, 'black'); m.box(0, .06, .2, .34, .04, .24, 'black', 0, (-.3, 0, 0)); m.box(0, .036, .215, .3, .004, .2, 'screen', 0, (-.3, 0, 0)); m.box(.3, -.06, 0, .1, .16, .05, 'grey', 0, (.25, 0, 0)); m.box(.3, -.08, .05, .06, .05, .01, 'screen', 0, (.25, 0, 0)); m.done('s_register')


def candy():
    m = M()
    for i in range(3): m.box(0, -.12 + i * .13, i * .13, .5, .13, .02 + i * .001, 'accent'); goods(m, -.25, .25, -.18 + i * .13, .02 + i * .13, .13, 'box', .1)
    m.done('s_candy')


def shirt(m, x, y, z, c, turn=0, long=0):
    k = Matrix.Rotation(turn, 3, 'Z'); old = set(m.bm.verts)
    m.box(0, 0, -.72, .4, .055, .62, c); m.box(-.23, 0, -.42 - .22 * long, .12, .05, .28 + .22 * long, c, 0, (0, .2, 0)); m.box(.23, 0, -.42 - .22 * long, .12, .05, .28 + .22 * long, c, 0, (0, -.2, 0)); m.box(0, -.03, -.15, .1, .02, .05, 'white')
    m.rod((-.17, 0, -.11), (0, 0, -.04), .008, 'steel'); m.rod((.17, 0, -.11), (0, 0, -.04), .008, 'steel'); m.rod((0, 0, -.04), (0, 0, .03), .006, 'steel')
    vs = [v for v in m.bm.verts if v not in old]; bmesh.ops.rotate(m.bm, verts=vs, cent=(0, 0, 0), matrix=k); bmesh.ops.translate(m.bm, verts=vs, vec=(x, y, z))


def rails():
    m = M()
    for q in (-1, 1): m.rod((q * .75, 0, 0), (q * .75, 0, 1.45), .018, 'steel'); m.box(q * .75, 0, 0, .05, .5, .03, 'steel')
    m.rod((-.75, 0, 1.42), (.75, 0, 1.42), .016, 'steel')
    for i in range(17): shirt(m, -.66 + i * .083, 0, 1.4, R.choice(GOODS), math.pi / 2 + R.uniform(-.12, .12), i % 2)
    m.done('s_rail')
    m = M(); m.cyl(0, 0, 0, .3, .03, 'steel', 14); m.cyl(0, 0, 0, .025, 1.36, 'steel', 8)
    for i in range(20): a = i * math.tau / 20; b = a + math.tau / 20; m.rod((math.cos(a) * .45, math.sin(a) * .45, 1.34), (math.cos(b) * .45, math.sin(b) * .45, 1.34), .013, 'steel')
    for i in range(4): a = i * math.pi / 2; m.rod((0, 0, 1.34), (math.cos(a) * .45, math.sin(a) * .45, 1.34), .01, 'steel')
    for i in range(20): a = i * math.tau / 20; shirt(m, math.cos(a) * .46, math.sin(a) * .46, 1.32, R.choice(GOODS), a, i % 2)
    m.done('s_round')
    m = M(); m.box(0, -.02, 0, 1.6, .04, 2.2, 'white')
    for i in range(3): m.rod((-.52 + i * .52, -.03, 1.75), (-.52 + i * .52, -.3, 1.7), .012, 'steel'); shirt(m, -.52 + i * .52, -.26, 1.68, R.choice(GOODS), 0, i % 2); shirt(m, -.52 + i * .52, -.2, 1.68, R.choice(GOODS), 0, i % 2)
    m.box(0, -.2, .62, 1.55, .34, .03, 'wood')
    for i in range(5):
        for k in range(4): m.box(-.6 + i * .3, -.2, .65 + k * .035, .25, .28, .032, R.choice(GOODS))
    m.done('s_wallwear')
    m = M(); m.box(0, 0, .72, 1.5, .85, .05, 'wood')
    for x in (-.68, .68):
        for y in (-.35, .35): m.box(x, y, 0, .06, .06, .72, 'wood')
    m.box(0, 0, .25, 1.4, .75, .03, 'wood')
    for i in range(5):
        for j in (-.2, .2):
            c = R.choice(GOODS)
            for k in range(R.randint(2, 5)): m.box(-.58 + i * .29, j, .77 + k * .036, .24, .3, .033, c if k % 2 else R.choice(GOODS))
    m.done('s_folded')


def mannequin(name, c1, c2, dress=False):
    m = M(); m.cyl(0, 0, 0, .17, .02, 'steel', 14)
    pts = [(0, 0, .98, .15, .11), (0, 0, 1.2, .12, .09), (0, 0, 1.42, .15, .1), (0, 0, 1.55, .055, .055), (-.19, 0, 1.44, .06, .06), (-.25, .02, 1.15, .045, .045), (-.27, -.05, .9, .035, .035), (.19, 0, 1.44, .06, .06), (.25, .02, 1.15, .045, .045), (.2, -.1, .95, .035, .035), (-.09, 0, .88, .09, .09), (-.1, 0, .48, .06, .06), (-.1, .01, .09, .045, .045), (.09, 0, .88, .09, .09), (.1, 0, .48, .06, .06), (.1, .01, .09, .045, .045)]
    o = kit.skin('b', pts, [(0, 1), (1, 2), (2, 3), (2, 4), (4, 5), (5, 6), (2, 7), (7, 8), (8, 9), (0, 10), (10, 11), (11, 12), (0, 13), (13, 14), (14, 15)], 1); kit.decimate(o, 900)
    q = kit.Mesh(); q.add(o, lambda c, f: S[c1] if c.z > .96 and abs(c.x) < .235 and c.z < 1.5 else S[c2] if .3 < c.z <= .96 and abs(c.x) < .2 else S['skin'])
    m.ball(0, -.01, 1.72, .08, .1, .125, 'skin', 12, 9)
    for x in (-.1, .1): m.box(x, -.04, .02, .09, .25, .08, 'white')
    if dress: m.cyl(0, 0, .55, .3, .5, c1, 14, .15)
    o2 = kit.obj_from_bm(m.bm, name); q.add(o2, lambda c, f: f.material_index); q.save(name)


def mirror_():
    m = M(); m.box(0, -.03, .1, .75, .05, 1.85, 'wood'); m.box(0, -.06, .16, .65, .01, 1.73, 'mirror'); m.done('s_mirror')
    m = M()
    for x in (-.5, .5): m.box(x, 0, 0, .05, 1, 2.1, 'wood')
    m.box(0, .48, 0, 1, .04, 2.1, 'white'); m.box(0, 0, 2.05, 1.05, 1, .06, 'wood'); m.rod((-.5, -.48, 1.95), (.5, -.48, 1.95), .015, 'steel')
    for i in range(9): m.box(-.42 + i * .068, -.48 + (i % 2) * .03, .2, .07, .03, 1.74, 'accent')
    m.box(0, .3, .42, .9, .3, .05, 'wood'); m.done('s_booth_fit')


def barber():
    m = M(); m.cyl(0, 0, 0, .3, .05, 'steel', 18); m.cyl(0, 0, .05, .07, .38, 'steel', 10); m.box(0, 0, .43, .56, .56, .13, 'accent', .03); m.box(0, .27, .56, .54, .13, .6, 'accent', .03, (-.15, 0, 0)); m.box(0, .37, 1.17, .26, .09, .17, 'accent', .02, (-.15, 0, 0))
    for q in (-1, 1): m.box(q * .31, 0, .7, .08, .46, .05, 'black', .01); m.box(q * .31, -.12, .5, .04, .05, .2, 'steel'); m.box(q * .31, .16, .5, .04, .05, .2, 'steel')
    m.box(0, -.42, .16, .4, .24, .03, 'steel', 0, (.3, 0, 0)); m.box(0, -.32, .2, .08, .2, .26, 'steel', 0, (.5, 0, 0)); m.done('s_barberchair')
    m = M(); m.box(0, -.02, .95, 1.1, .04, 1.15, 'dark'); m.box(0, -.045, 1.02, .95, .02, 1, 'mirror'); m.box(0, -.2, .82, 1.3, .4, .06, 'wood'); m.box(0, -.16, 0, 1.2, .3, .82, 'trim')
    for x in (-.52, .52): m.box(x, -.06, 1.1, .05, .05, .85, 'lamp')
    for i in range(6): bottle(m, -.5 + i * .09, -.12, .88, R.uniform(.16, .24), R.choice(['blue', 'green', 'white', 'orange']), r=.026)
    m.cyl(.3, -.2, .88, .045, .16, 'glass', 10); m.box(.3, -.2, 1.02, .02, .01, .14, 'black'); m.box(.46, -.2, .88, .06, .16, .04, 'black'); m.done('s_station')
    m = M(); m.cyl(0, 0, .0, .09, .06, 'steel', 14); m.cyl(0, 0, .78, .09, .06, 'steel', 14); m.ball(0, 0, .88, .075, .075, .075, 'white', 12, 8)
    for i in range(12):
        for k in range(12): a = i * math.tau / 12; c = ['red', 'white', 'blue', 'white'][((i + k) // 3) % 4]; m.box(math.cos(a) * .066, math.sin(a) * .066, .06 + k * .06, .037, .018, .06, c, 0, (0, 0, a + math.pi / 2))
    m.done('s_pole')
    m = M(); m.box(0, 0, .72, 1, .46, .04, 'white', .01); m.box(-.4, 0, 0, .16, .42, .72, 'accent'); m.box(.4, 0, 0, .16, .42, .72, 'accent'); m.cyl(-.34, .12, .76, .06, .02, 'black', 10); m.rod((-.34, .12, .77), (-.2, .05, 1.1), .012, 'black'); m.cyl(-.16, .03, 1.06, .07, .06, 'lamp', 10, .03); m.box(.05, -.05, .76, .3, .16, .04, 'pink', .01)
    for i in range(6): bottle(m, .2 + i * .045, .14, .76, .09, R.choice(['red', 'pink', 'purple', 'orange', 'teal', 'blue']), r=.017)
    m.done('s_nailtable')
    m = M(); m.box(0, 0, .3, .5, .5, .16, 'accent', .03); m.box(0, .24, .4, .5, .12, .62, 'accent', .03); m.cyl(0, 0, 0, .22, .04, 'steel', 14); m.cyl(0, 0, .04, .05, .28, 'steel'); m.rod((0, .34, .3), (0, .34, 1.62), .025, 'steel'); m.ball(0, .08, 1.52, .21, .23, .2, 'white', 14, 9); m.box(0, -.13, 1.33, .3, .1, .04, 'black'); m.done('s_dryerchair')


def laundry():
    for name, body, hi in (('s_washer', 'white', 1.05), ('s_dryer', 'steel', 1.95)):
        m = M(); m.box(0, 0, .04, .72, .74, hi - .04, body, .015); m.box(0, 0, 0, .68, .7, .04, 'black')
        for z in ([.45] if hi < 1.5 else [.5, 1.35]):
            for r, c, y in ((.24, 'steel', -.385), (.195, 'black', -.4), (.17, 'glass', -.41)): m.rod((0, y + .03, z), (0, y, z), r, c, 20)
            for i in range(4): m.ball(-.07 + i * .05, -.4, z - .08 + (i % 2) * .05, .05, .02, .05, R.choice(GOODS), 6, 5)
            m.box(.21, -.43, z - .03, .03, .03, .08, 'white')
        m.box(0, -.375, hi - .19, .68, .02, .15, 'accent'); m.box(.18, -.39, hi - .16, .16, .01, .08, 'screen')
        for i in range(3): m.rod((-.26 + i * .11, -.41, hi - .12), (-.26 + i * .11, -.38, hi - .12), .03, 'white', 10)
        m.done(name)
    m = M(); m.box(0, 0, .86, 1.8, .8, .05, 'cream'); 
    for x in (-.8, .8): m.box(x, 0, 0, .06, .7, .86, 'steel')
    for i in range(3):
        for k in range(3): m.box(-.6 + i * .34, .1, .91 + k * .05, .28, .32, .045, R.choice(GOODS))
    m.box(.55, 0, .91, .5, .36, .05, 'blue'); 
    for q in (-1, 1): m.box(.55, q * .18, .91, .52, .02, .26, 'blue'); m.box(.55 + q * .25, 0, .91, .02, .36, .26, 'blue')
    for i in range(6): m.ball(.4 + (i % 3) * .14, -.07 + (i // 3) * .15, 1.12, .1, .09, .06, R.choice(GOODS), 7, 5)
    m.done('s_foldtable')
    m = M()
    for i in range(3): m.box(-.52 + i * .52, 0, .42, .46, .46, .04, 'accent', .012); m.box(-.52 + i * .52, .23, .5, .46, .04, .4, 'accent', .012)
    m.box(0, 0, .37, 1.5, .06, .05, 'steel')
    for x in (-.6, .6): m.box(x, 0, 0, .05, .4, .37, 'steel')
    m.done('s_chairs')


def eat():
    m = M(); m.cyl(0, 0, 0, .27, .03, 'black', 16); m.cyl(0, 0, .03, .04, .69, 'black', 8); m.box(0, 0, .72, .74, .74, .04, 'wood', .012); m.cyl(-.2, .22, .76, .022, .08, 'white', 8); m.cyl(-.13, .24, .76, .022, .08, 'black', 8); m.box(.05, .26, .76, .16, .08, .1, 'steel'); m.done('s_table')
    m = M(); m.box(0, 0, .44, .42, .42, .04, 'accent', .012)
    for x in (-.18, .18):
        for y in (-.18, .18): m.box(x, y, 0, .035, .035, .44 if y < 0 else .95, 'wood')
    for z in (.62, .78, .92): m.box(0, .19, z, .38, .025, .06, 'wood')
    m.done('s_chair')
    m = M(); m.box(0, .3, 0, 1.2, .1, 1.15, 'trim'); m.box(0, .2, .44, 1.18, .12, .62, 'accent', .03); m.box(0, -.02, .32, 1.18, .5, .14, 'accent', .03); m.box(0, 0, 0, 1.14, .42, .32, 'trim'); m.done('s_booth')
    m = M(); m.cyl(0, 0, 0, .19, .025, 'steel', 14); m.cyl(0, 0, .02, .025, .7, 'steel', 8); m.cyl(0, 0, .7, .17, .07, 'accent', 16)
    for i in range(12): a = i * math.tau / 12; b = a + math.tau / 12; m.rod((math.cos(a) * .15, math.sin(a) * .15, .26), (math.cos(b) * .15, math.sin(b) * .15, .26), .01, 'steel', 5)
    m.done('s_stool')
    m = M(); m.box(0, 0, 0, 1.2, .5, 1.02, 'dark'); m.box(0, -.06, 1.02, 1.201, .72, .06, 'wood', .012); m.rod((-.6, -.34, .2), (.6, -.34, .2), .025, 'gold', 8)
    for x in (-.3, .3): m.box(x, -.255, .18, .5, .02, .72, 'brown')
    m.done('s_bar')
    m = M(); m.box(0, -.2, 0, 1.4, .4, .9, 'dark'); m.box(0, -.2, .9, 1.42, .44, .04, 'wood'); m.box(0, -.02, .94, 1.4, .04, 1.4, 'mirror')
    for i in range(3): m.box(0, -.12, 1.2 + i * .36, 1.36, .2, .025, 'wood'); goods(m, -.66, .66, -.17, 1.225 + i * .36, .33, 'bottle')
    goods(m, -.66, .66, -.17, .94, .25, 'bottle')
    for q in (-1, 1): m.box(q * .7, -.13, .94, .05, .26, 1.45, 'dark')
    m.box(0, -.14, 2.36, 1.46, .32, .08, 'dark'); m.done('s_backbar')
    m = M(); m.cyl(0, 0, 0, .05, .3, 'gold', 10); m.rod((-.24, 0, .3), (.24, 0, .3), .045, 'gold', 10)
    for i in range(4): x = -.2 + i * .133; m.rod((x, -.03, .3), (x, -.12, .24), .012, 'steel'); m.box(x, -.02, .34, .035, .03, .16, R.choice(['red', 'green', 'blue', 'yellow', 'white']), .006)
    m.done('s_taps')
    m = M(); m.box(0, 0, 0, 1.4, .95, .5, 'black'); m.box(0, 0, .5, 1.5, 1.02, .42, 'steel', .02); m.box(0, 0, .96, 1.5, 1.02, .42, 'steel', .02); m.box(0, .1, 1.38, .3, .3, .5, 'steel')
    for z in (.6, 1.06): m.box(-.1, -.52, z, 1.1, .02, .22, 'black'); m.box(-.1, -.535, z + .03, .8, .01, .1, 'lamp'); m.rod((-.55, -.56, z + .2), (.35, -.56, z + .2), .014, 'steel')
    for z in (.7, 1.16):
        for i in range(2): m.rod((.6, -.54, z + i * .1), (.6, -.5, z + i * .1), .03, 'black', 8)
    m.done('s_oven')
    m = M(); m.box(0, 0, 0, 1.4, .75, .8, 'steel'); m.box(0, 0, .8, 1.4, .75, .06, 'black'); m.box(0, .35, .86, 1.4, .05, .35, 'steel')
    for i in range(3): m.box(-.35 + i * .25, -.05, .86, .16, .38, .035, 'brown'); m.box(-.35 + i * .25, -.05, .895, .1, .32, .012, 'yellow')
    for i in range(5): m.rod((-.5 + i * .25, -.4, .7), (-.5 + i * .25, -.37, .7), .025, 'black', 8)
    m.box(.5, 0, .86, .25, .4, .05, 'tan'); m.done('s_grill')
    m = M(); m.box(0, 0, 0, .75, .5, .06, 'black'); m.box(0, .08, .06, .75, .34, .36, 'steel', .02); m.box(0, -.02, .36, .75, .5, .1, 'accent', .015)
    for x in (-.2, .2): m.cyl(x, -.16, .27, .04, .08, 'steel', 10); m.rod((x, -.18, .29), (x, -.36, .27), .014, 'black')
    for i in range(6): m.cyl(-.28 + i * .11, .05, .46, .035, .07, 'white', 8, .045)
    m.cyl(-.1, -.16, .06, .04, .07, 'white', 8, .045); m.done('s_espresso')
    m = M(); m.box(0, 0, 0, .9, .5, .85, 'white'); m.box(0, 0, .85, .92, .52, .04, 'steel'); m.box(0, .1, .89, .86, .26, .52, 'accent', .015); m.box(0, -.035, 1.22, .8, .012, .16, 'lamp'); 
    for i in range(6): m.box(-.34 + i * .136, -.07, 1.08, .06, .07, .07, 'black'); m.box(-.34 + i * .136, -.04, 1.2, .1, .01, .12, R.choice(['red', 'orange', 'green', 'blue', 'brown', 'white']))
    m.done('s_soda')
    m = M(); m.box(0, .3, 0, 1.3, .06, 1.25, 'white'); m.box(0, 0, 0, 1.3, .7, .82, 'white', .02); m.box(0, 0, .3, 1.302, .704, .16, 'accent'); 
    for i in range(10): x, y = -.48 + (i % 5) * .24, -.14 + (i // 5) * .26; m.box(x, y, .82, .21, .23, .02, 'steel'); m.ball(x, y, .85, .09, .1, .05, ['pink', 'cream', 'brown', 'green', 'orange', 'yellow', 'white', 'purple', 'red', 'teal'][i], 9, 6)
    for x in (-.64, .64): m.box(x, 0, .82, .02, .7, .02, 'steel')
    m.box(0, -.34, 1.22, 1.3, .02, .02, 'steel'); m.done('s_icecase')
    m = M(); m.cyl(0, 0, 0, .19, .62, 'grey', 14, .22); m.cyl(0, 0, .62, .23, .06, 'black', 14); m.ball(0, 0, .69, .2, .2, .12, 'black', 12, 6); m.done('s_bin')


def more():
    m = M()  # flowers in buckets on steps
    for t in range(3): m.box(0, -.1 + t * .32, 0, 1.4, .32, .02 + t * .28, 'wood')
    for t in range(3):
        for i in range(5):
            x, y, z = -.56 + i * .28, -.1 + t * .32, .02 + t * .28; m.cyl(x, y, z, .08, .22, R.choice(['steel', 'black', 'accent']), 9, .11); c = R.choice(['red', 'pink', 'yellow', 'purple', 'orange', 'white', 'blue'])
            for k in range(7): a = k * 2.4; r = .032 * math.sqrt(k); h = .42 - r * .5 + R.uniform(-.03, .03); m.rod((x, y, z + .2), (x + math.cos(a) * r * 1.6, y + math.sin(a) * r * 1.6, z + h), .006, 'leaf', 3); m.ball(x + math.cos(a) * r * 1.6, y + math.sin(a) * r * 1.6, z + h, .04, .04, .033, c, 5, 4)
    m.done('s_flowers')
    m = M(); m.cyl(0, 0, 0, .17, .36, 'accent', 12, .22); m.cyl(0, 0, .34, .2, .02, 'brown', 12)
    for i in range(11): a = i * 2.4; l = R.uniform(.35, .6); m.rod((0, 0, .34), (math.cos(a) * l * .4, math.sin(a) * l * .4, .55 + l * .9), .01, 'leaf', 4); m.ball(math.cos(a) * l * .5, math.sin(a) * l * .5, .6 + l * .95, .13, .13, .035, 'leaf', 7, 5)
    m.done('s_plant')
    m = M(); m.box(0, 0, .12, 2, .85, .3, 'accent', .05); m.box(0, .34, .35, 2, .22, .5, 'accent', .06)
    for q in (-1, 1): m.box(q * .92, 0, .12, .2, .85, .5, 'accent', .05); m.box(q * .43, -.06, .42, .82, .62, .13, 'accent', .04); m.box(q * .85, -.34, 0, .06, .06, .12, 'dark'); m.box(q * .85, .34, 0, .06, .06, .12, 'dark'); m.box(q * .6, .1, .55, .36, .12, .34, 'trim', .05, (-.3, 0, q * .15))
    m.done('s_sofa')
    m = M(); m.box(0, 0, 0, 1.5, 2, .26, 'dark'); m.box(0, 0, .26, 1.5, 2, .24, 'white', .05); m.box(0, -.35, .49, 1.54, 1.3, .06, 'accent', .02); m.box(0, 1.02, 0, 1.56, .07, 1.1, 'wood')
    for q in (-1, 1): m.box(q * .36, .72, .5, .6, .38, .13, 'white', .05)
    m.done('s_bed')
    m = M(); m.cyl(0, 0, 0, .15, .03, 'black', 14); m.cyl(0, 0, .03, .014, 1.35, 'black', 6); m.cyl(0, 0, 1.33, .2, .26, 'lamp', 14, .13); m.done('s_lamp')
    m = M(); m.box(0, 0, .42, 1.1, .6, .04, 'wood', .01); m.box(0, 0, .15, 1, .5, .025, 'wood')
    for x in (-.5, .5):
        for y in (-.25, .25): m.box(x, y, 0, .05, .05, .42, 'dark')
    m.box(-.2, .05, .46, .3, .22, .03, 'blue'); m.box(-.2, .05, .49, .26, .2, .025, 'orange'); m.cyl(.25, 0, .46, .07, .16, 'teal', 12, .04); m.done('s_lowtable')
    m = M()  # treadmill
    m.box(0, 0, .08, .72, 1.6, .12, 'black', .02); m.box(0, .06, .2, .48, 1.4, .012, 'grey')
    for q in (-1, 1): m.rod((q * .33, .62, .15), (q * .33, .74, 1.2), .03, 'steel', 8); m.rod((q * .33, .74, 1.05), (q * .33, .3, 1), .022, 'black', 8)
    m.box(0, .74, 1.14, .74, .1, .3, 'black', .02, (-.3, 0, 0)); m.box(0, .685, 1.2, .4, .012, .18, 'screen', 0, (-.3, 0, 0)); m.done('s_treadmill')
    m = M(); m.box(0, 0, .42, .3, 1.25, .08, 'accent', .02); m.box(0, -.45, 0, .5, .07, .06, 'black'); m.box(0, .45, 0, .5, .07, .06, 'black'); m.box(0, -.45, .05, .07, .07, .38, 'black'); m.box(0, .45, .05, .07, .07, .38, 'black')
    for q in (-1, 1): m.box(q * .55, .5, 0, .06, .06, 1.05, 'steel'); m.box(q * .55, .44, 1.0, .06, .12, .05, 'steel')
    m.rod((-1, .42, 1.08), (1, .42, 1.08), .014, 'steel', 8)
    for q in (-1, 1):
        for k, r in ((0, .22), (1, .22), (2, .16)): m.rod((q * (.72 + k * .05), .42, 1.08), (q * (.76 + k * .05), .42, 1.08), r, ['black', 'red', 'black'][k], 18)
    m.done('s_bench')
    m = M()
    for z, d in ((.25, 0), (.62, .14), (.98, .28)):
        m.box(0, d, z, 1.7, .3, .04, 'black', 0, (.3, 0, 0))
        for i in range(7): x = -.7 + i * .235; r = .05 + i * .006; m.rod((x - .07, d, z + .1), (x + .07, d, z + .1), .015, 'steel'); m.rod((x - .1, d, z + .1), (x - .05, d, z + .1), r, 'black', 8); m.rod((x + .05, d, z + .1), (x + .1, d, z + .1), r, 'black', 8)
    for q in (-1, 1): m.box(q * .82, .14, 0, .05, .5, .1, 'black'); m.box(q * .82, .28, 0, .05, .06, 1.05, 'black')
    m.done('s_weights')
    m = M(); m.box(0, 0, 0, 1.4, .7, .72, 'wood'); m.box(0, -.03, .72, 1.5, .8, .04, 'dark'); m.box(-.25, .1, .76, .24, .16, .02, 'black'); m.box(-.25, .14, .78, .04, .03, .14, 'black'); m.box(-.25, .1, .88, .5, .03, .3, 'black'); m.box(-.25, .118, .9, .46, .004, .26, 'screen'); m.box(-.25, -.12, .76, .42, .14, .02, 'white'); m.box(.4, .05, .76, .22, .3, .08, 'white'); m.cyl(.62, .2, .76, .04, .1, 'accent', 8); m.done('s_desk')
    m = M(); m.cyl(0, 0, .05, .03, .4, 'steel', 8)
    for i in range(5): a = i * math.tau / 5; m.rod((0, 0, .09), (math.cos(a) * .27, math.sin(a) * .27, .05), .018, 'black'); m.ball(math.cos(a) * .27, math.sin(a) * .27, .03, .03, .03, .03, 'black', 6, 4)
    m.box(0, 0, .44, .48, .48, .08, 'accent', .025); m.box(0, .23, .56, .44, .07, .52, 'accent', .025); m.done('s_officechair')
    m = M(); m.box(0, 0, 0, .56, .5, 1.05, 'accent', .02); m.box(0, .05, 1.05, .56, .4, .5, 'accent', .02); m.box(0, -.16, 1.16, .36, .012, .26, 'screen'); m.box(0, -.255, .8, .3, .012, .05, 'black'); m.box(.1, -.255, .95, .16, .02, .08, 'steel'); m.box(0, -.16, 1.46, .5, .02, .07, 'lamp'); m.done('s_atm')
    m = M(); m.box(0, 0, 0, 1.4, .4, 1.05, 'wood'); m.box(0, -.05, 1.05, 1.4, .56, .05, 'dark')
    for x in (-.7, .7): m.box(x, 0, 1.1, .04, .1, .95, 'gold')
    m.box(0, 0, 2.02, 1.44, .1, .06, 'gold'); m.box(0, 0, 1.1, .4, .03, .06, 'gold'); m.box(-.4, .1, 1.1, .3, .03, .22, 'black'); m.done('s_teller')
    m = M()  # rope posts
    for q in (-1, 1): m.cyl(q * .6, 0, 0, .15, .03, 'gold', 14); m.cyl(q * .6, 0, .03, .025, .9, 'gold', 8); m.ball(q * .6, 0, .96, .045, .045, .045, 'gold', 8, 6)
    for i in range(8): f = lambda t: (-.6 + 1.2 * t, 0, .86 - .22 * (1 - (2 * t - 1) ** 2)); m.rod(f(i / 8), f((i + 1) / 8), .02, 'red', 6)
    m.done('s_rope')
    m = M(); m.box(0, -.02, .3, 1.6, .04, 1.9, 'tan')  # tools on a board
    for r in range(4):
        for i in range(7):
            x, z, y, t = -.68 + i * .226, .5 + r * .44, -.06, (i + r * 2) % 5
            if t == 0: m.box(x, y, z, .03, .03, .22, 'wood'); m.box(x, y, z + .2, .12, .04, .05, 'steel')
            elif t == 1: m.box(x, y, z, .035, .035, .1, R.choice(['red', 'yellow'])); m.box(x, y, z + .1, .012, .012, .16, 'steel')
            elif t == 2: m.box(x, y, z + .02, .1, .02, .24, 'steel', 0, (0, .2, 0)); m.box(x + .02, y, z + .2, .12, .035, .08, 'orange', 0, (0, .2, 0))
            elif t == 3: m.box(x, y, z, .03, .015, .26, 'steel'); m.box(x, y, z + .22, .07, .02, .06, 'steel')
            else: m.box(x, y - .02, z + .05, .14, .06, .07, 'yellow', .01); m.box(x + .04, y - .02, z - .04, .05, .05, .1, 'black'); m.box(x - .1, y - .02, z + .07, .08, .02, .02, 'steel')
    m.done('s_toolwall')
    m = M()  # tyres
    for z in (.1, .85): m.box(0, 0, z + .0, 1.5, .5, .04, 'steel')
    for x in (-.74, .74):
        for y in (-.24, .24): m.box(x, y, 0, .04, .04, 1.6, 'steel')
    for z in (.44, 1.19):
        for i in range(6): x = -.6 + i * .24; m.rod((x - .1, 0, z), (x + .1, 0, z), .31, 'black', 18); m.rod((x - .104, 0, z), (x + .104, 0, z), .18, 'steel', 14)
    m.done('s_tires')
    m = M(); m.box(0, 0, 0, 1.2, .5, .75, 'dark'); m.box(0, 0, .75, 1.2, .5, .05, 'black'); m.box(0, .22, .8, 1.18, .02, .55, 'blue'); m.box(0, 0, .8, 1.18, .46, .05, 'tan'); m.box(0, 0, 1.35, 1.2, .5, .08, 'black'); m.box(0, 0, 1.33, 1.1, .4, .015, 'lamp')
    for i in range(6): m.rod((-.5 + i * .19, .1, .84), (-.48 + i * .19 + R.uniform(-.05, .05), .1, 1.1 + R.uniform(0, .12)), .014, 'leaf', 5)
    for i in range(8): x, z = R.uniform(-.5, .5), R.uniform(.95, 1.25); m.ball(x, -.08, z, .045, .015, .025, R.choice(['orange', 'yellow', 'red']), 7, 5); m.box(x + .05, -.08, z - .02, .03, .008, .04, 'orange')
    m.box(.3, -.02, .85, .16, .14, .1, 'grey', .02)
    for x in (-.59, .59):
        for y in (-.24, .24): m.box(x, y, .8, .02, .02, .55, 'black')
    m.done('s_tank')
    m = M()  # kennel with a dog in it
    m.box(0, 0, 0, .95, .65, .06, 'grey'); m.box(0, 0, .72, .95, .65, .03, 'steel')
    for i in range(13): m.rod((-.46 + i * .0767, -.31, .06), (-.46 + i * .0767, -.31, .72), .006, 'steel', 4)
    m.box(0, .31, .06, .95, .02, .66, 'white'); m.box(0, .05, .06, .7, .4, .07, 'red', .03); m.ball(-.05, .05, .24, .2, .12, .12, 'tan', 10, 7); m.ball(.18, 0, .34, .09, .08, .085, 'tan', 9, 7); m.ball(.25, -.02, .31, .05, .045, .04, 'cream', 7, 5); m.ball(.295, -.02, .325, .015, .015, .015, 'black', 5, 4)
    for q in (-1, 1): m.ball(.15, q * .075, .36, .03, .02, .06, 'brown', 6, 5)
    m.done('s_kennel')
    m = M()  # record bin
    m.box(0, 0, .55, 1.3, .75, .04, 'wood'); m.box(0, -.37, .55, 1.3, .03, .28, 'wood'); m.box(0, .37, .55, 1.3, .03, .4, 'wood')
    for x in (-.64, -.21, .21, .64): m.box(x, 0, .55, .025, .75, .3, 'wood')
    for x in (-.6, .6):
        for y in (-.32, .32): m.box(x, y, 0, .05, .05, .55, 'dark')
    for c in range(3):
        for i in range(12): m.box(-.42 + c * .42, -.3 + i * .05, .6, .31, .008, .31, R.choice(GOODS + ['black', 'dark']), 0, (-.18, 0, 0))
    m.done('s_records')
    m = M(); m.box(0, -.02, .5, 1.8, .04, 1.7, 'wood')  # guitars
    for i in range(4):
        x, c = -.66 + i * .44, ['red', 'tan', 'blue', 'dark'][i]; m.ball(x, -.09, .78, .16, .045, .14, c, 14, 8); m.ball(x, -.09, 1.0, .125, .042, .12, c, 14, 8); m.box(x, -.13, 1.02, .05, .025, .62, 'brown'); m.box(x, -.125, 1.62, .075, .02, .15, 'black'); m.rod((x, -.135, .86), (x, -.128, .855), .045, 'black', 12)
        for k in (-1, 0, 1): m.rod((x + k * .012, -.145, .74), (x + k * .012, -.145, 1.7), .0025, 'steel', 3)
    m.done('s_guitars')
    m = M(); m.box(0, 0, 0, .62, .32, .55, 'black', .02); m.box(0, -.165, .04, .54, .012, .36, 'grey'); m.box(0, -.165, .43, .54, .012, .07, 'gold'); m.done('s_amp')
    m = M(); m.box(0, -.025, .7, 1.5, .05, .88, 'black', .01); m.box(0, -.053, .73, 1.44, .006, .82, 'screen'); m.done('s_tv')
    m = M(); m.box(0, 0, .85, 1.6, .7, .05, 'wood', .01)
    for x in (-.7, .7): m.box(x, 0, 0, .08, .6, .85, 'white')
    for i in range(5): m.box(-.6 + i * .3, -.08, .9, .02, .06, .12, 'white'); m.box(-.6 + i * .3, -.12, .98, .085, .012, .17, 'black', 0, (-.3, 0, 0)); m.box(-.6 + i * .3, -.127, .985, .075, .004, .155, 'screen', 0, (-.3, 0, 0))
    m.done('s_phones')
    m = M()  # slat wall for guns: what hangs on it is the game's own guns
    for i in range(11): m.box(0, -.02, .1 + i * .2, 1.6, .035, .185, 'wood')
    m.box(0, -.01, .1, 1.6, .015, 2.2, 'dark'); m.done('s_slat')
    m = M(); m.box(0, .1, 0, 1.4, .3, .1, 'wood'); m.box(0, .2, .1, 1.4, .06, 1.05, 'dark'); m.box(0, .12, .72, 1.4, .14, .05, 'wood')
    for i in range(6): m.box(-.58 + i * .232, .06, .72, .015, .05, .06, 'green')
    m.box(0, .12, 1.15, 1.44, .3, .05, 'wood'); m.done('s_rack')
    m = M(); m.box(0, 0, 0, .85, .65, 1.5, 'green', .02); m.box(0, -.335, .06, .77, .02, 1.38, 'navy'); m.rod((.0, -.4, .85), (0, -.34, .85), .05, 'steel', 14)
    for i in range(3): a = i * math.tau / 3 + .5; m.rod((-.22, -.4, .8), (-.22 + math.cos(a) * .12, -.4, .8 + math.sin(a) * .12), .012, 'steel')
    m.box(-.22, -.37, .78, .04, .06, .04, 'steel'); m.done('s_safe')
    m = M(); m.box(0, -.01, .9, .5, .01, .75, 'white')
    for r, c in ((.2, 'black'), (.14, 'white'), (.085, 'red')): m.rod((0, -.015 - .003 * (3 - r * 10), 1.3), (0, -.02 - .003 * (3 - r * 10), 1.3), r, c, 20)
    m.done('s_target')
    m = M(); m.box(0, 0, 0, 1.2, .5, .06, 'wood')
    for k in range(3):
        for i in range(3): m.box(-.38 + i * .38 + R.uniform(-.02, .02), 0, .06 + k * .19, .34, .24, .18, 'green'); m.box(-.38 + i * .38, -.125, .11 + k * .19, .18, .006, .06, 'yellow')
    m.done('s_ammocans')
    m = M()  # vests on a stand
    for q in (-.35, .35):
        m.cyl(q, 0, 0, .15, .02, 'steel', 12); m.cyl(q, 0, 0, .02, 1.45, 'steel', 6); m.box(q, -.02, .85, .42, .2, .5, 'black' if q < 0 else 'green', .03); m.box(q - .13, -.02, 1.33, .08, .18, .14, 'black' if q < 0 else 'green'); m.box(q + .13, -.02, 1.33, .08, .18, .14, 'black' if q < 0 else 'green')
        for i in range(3): m.box(q - .13 + i * .13, -.14, .9, .1, .05, .16, 'dark', .01)
    m.done('s_vests')
    m = M()  # produce on a slope
    m.box(0, 0, 0, 1.4, .8, .5, 'wood'); m.box(0, .38, .5, 1.4, .04, .3, 'wood')
    for r in range(2):
        for c in range(4):
            x, y, z = -.51 + c * .34, -.2 + r * .38, .56 + r * .14; m.box(x, y, z - .1, .32, .36, .08, 'dark'); q = ['red', 'orange', 'yellow', 'green', 'purple', 'leaf', 'tan', 'red'][(r * 4 + c)]
            for k in range(9): m.ball(x - .1 + (k % 3) * .1, y - .11 + (k // 3) * .11, z + .02, .05, .05, .05, q, 6, 5)
    m.done('s_produce')
    m = M(); m.box(0, 0, 0, .44, .34, .05, 'black')
    for i in range(6): m.box(0, 0, .05 + i * .07, .43, .3, .05, 'red' if i % 2 else 'accent')
    m.box(0, 0, .47, .43, .3, .16, 'red'); m.box(0, 0, .5, .39, .26, .131, 'dark'); m.done('s_baskets')
    m = M(); m.box(0, 0, 0, .4, .5, 1.6, 'accent')  # magazine and card stand
    for z in range(5):
        for i in range(3): m.box(-.12 + i * .12, -.27 + z * .012, .3 + z * .25, .105, .02, .17, R.choice(GOODS), 0, (-.15, 0, 0))
    m.done('s_cards')
    m = M(); m.box(0, 0, -.06, .62, 1.22, .06, 'white'); m.box(0, 0, -.068, .56, 1.16, .01, 'lamp'); m.done('s_light')
    m = M(); m.rod((0, 0, -.5), (0, 0, 0), .008, 'black', 5); m.cyl(0, 0, -.72, .19, .22, 'accent', 16, .05); m.ball(0, 0, -.7, .07, .07, .07, 'lamp', 10, 7); m.done('s_pendant')
    m = M(); m.rod((0, 0, -.3), (0, 0, 0), .015, 'black', 6); m.cyl(0, 0, -.4, .1, .1, 'black', 12)
    for i in range(4): a = i * math.pi / 2; m.box(math.cos(a) * .42, math.sin(a) * .42, -.37, .62, .13, .012, 'wood', 0, (.12, 0, a))
    m.done('s_fan')
    m = M(); m.box(0, 0, 0, 1.6, 1, .015, 'black'); m.box(0, 0, .012, 1.5, .9, .006, 'grey'); m.done('s_mat')
    m = M(); m.box(0, -.02, 0, .62, .03, .3, 'black')
    bar = lambda x, z, w, h: m.box(x, -.042, z, w, .012, h, 'lamp')
    for x, letter in ((-.21, 'O'), (-.07, 'P'), (.07, 'E'), (.21, 'N')):
        bar(x - .04, .07, .018, .16)
        if letter in 'ON': bar(x + .04, .07, .018, .16)
        if letter in 'OPE': bar(x, .212, .08, .018)
        if letter in 'OE': bar(x, .07, .08, .018)
        if letter in 'PE': bar(x, .14, .08, .018)
        if letter == 'P': bar(x + .04, .14, .018, .09)
        if letter == 'N': m.box(x, -.042, .07, .02, .012, .16, 'lamp', 0, (0, -.5, 0))
    m.done('s_open')
    m = M(); m.box(0, -.03, 0, .9, .05, .7, 'dark', .01); m.box(0, -.06, .04, .82, .01, .62, R.choice(['teal', 'navy']))
    m.ball(.1, -.066, .4, .18, .004, .16, 'orange', 12, 8); m.box(-.12, -.068, .06, .5, .006, .2, 'green'); m.box(.22, -.07, .1, .14, .006, .32, 'cream'); m.done('s_art')
    m = M(); m.box(0, 0, 0, .5, .5, 1, 'white'); m.ball(0, 0, 1.18, .15, .13, .19, 'gold', 10, 8); m.ball(.02, 0, 1.45, .09, .09, .11, 'gold', 10, 8); m.done('s_statue')
    m = M()  # bicycle
    for y in (-.52, .52):
        for i in range(18): a = i * math.tau / 18; b = a + math.tau / 18; m.rod((0, y + math.cos(a) * .33, .34 + math.sin(a) * .33), (0, y + math.cos(b) * .33, .34 + math.sin(b) * .33), .016, 'black', 5)
        for i in range(6): a = i * math.pi / 6; m.rod((0, y - math.cos(a) * .32, .34 - math.sin(a) * .32), (0, y + math.cos(a) * .32, .34 + math.sin(a) * .32), .003, 'steel', 3)
    for a, b in (((0, .52, .34), (0, .08, .3)), ((0, .08, .3), (0, .2, .8)), ((0, .52, .34), (0, .18, .76)), ((0, .08, .3), (0, -.36, .7)), ((0, .19, .74), (0, -.38, .8)), ((0, -.52, .34), (0, -.36, .92))): m.rod(a, b, .02, 'accent', 7)
    m.rod((-.24, -.36, .95), (.24, -.36, .95), .014, 'black'); m.box(0, .22, .84, .12, .24, .05, 'black', .02); m.done('s_bike')


def build():
    for n, k in (('box', 'box'), ('can', 'can'), ('bottle', 'bottle'), ('toy', 'toy'), ('jar', 'jar')): gondola('s_gon_' + n, k)
    gondola('s_gon_shoe', 'shoe', 1.2, 3, 1.2)
    for n, k in (('box', 'box'), ('bottle', 'bottle'), ('book', 'book'), ('paint', 'paint'), ('jar', 'jar'), ('shoe', 'shoe'), ('bread', 'bread'), ('toy', 'toy')): wallshelf('s_wall_' + n, k, 1.2, 6 if k == 'book' else 4 if k in ('shoe', 'bread', 'bottle') else 5, 2.1, 'wood' if k in ('book', 'bread', 'bottle') else 'white')
    fridge('s_fridge'); freezer(); counter('s_counter')
    for k in ('jewel', 'phone', 'pastry', 'ammo', 'deli'): showcase('s_case_' + k, k)
    register(); candy(); rails(); mannequin('s_man1', 'accent', 'navy'); mannequin('s_man2', 'pink', 'white', True); mirror_(); barber(); laundry(); eat(); more()
