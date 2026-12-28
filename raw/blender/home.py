"""home.py — version 5: furniture for the homes you can buy. Every piece stands on z = 0, back at -y, front to +y.
slots: 0 main colour 1 second colour 2 wood 3 dark 4 white 5 metal 6 warm light"""
from kit import *
from things import loft
R = lambda a, ax='X': Matrix.Rotation(a, 4, ax)

def legs(bm, w, d, h, m=2, r=.03):
    for a in (-1, 1):
        for b in (-1, 1): cyl(bm, (a * w, b * d, 0), (a * w * .96, b * d * .96, h), r * .7, r, 8, m)

def piece(k):
    bm = bmesh.new()
    if k in ('sofa', 'arm'):
        n = 3 if k == 'sofa' else 1; w = n * .68 + .36
        cube(bm, 0, 0, .25, w, .86, .22, bevel=.05); cube(bm, 0, -.36, .55, w, .2, .62, R(.12), bevel=.08)
        for s in (-1, 1): cube(bm, s * (w / 2 - .02), .02, .4, .2, .9, .46, bevel=.08)
        for i in range(n): x = (i - (n - 1) / 2) * .68; cube(bm, x, .06, .43, .66, .7, .18, bevel=.06); cube(bm, x, -.2, .72, .64, .2, .46, R(.2), bevel=.08)
        if n > 1: cube(bm, -.7, -.02, .68, .4, .14, .38, R(.35) @ R(.2, 'Z'), bevel=.06, mat=1); cube(bm, .78, -.02, .68, .38, .14, .36, R(.35) @ R(-.25, 'Z'), bevel=.06, mat=1)
        legs(bm, w / 2 - .1, .34, .15)
    if k == 'bed':  # 1.7 x 2.1, head at -y
        cube(bm, 0, .02, .22, 1.74, 2.12, .2, bevel=.03, mat=2); cube(bm, 0, .04, .43, 1.64, 2.02, .26, bevel=.09, mat=4); cube(bm, 0, .4, .5, 1.72, 1.34, .2, bevel=.09); cube(bm, 0, -.22, .585, 1.72, .26, .08, bevel=.035, mat=1)
        for s in (-1, 1): cube(bm, s * .42, -.68, .64, .7, .44, .18, R(.22), bevel=.08, mat=4)
        cube(bm, 0, -1.06, .72, 1.84, .1, 1.1, bevel=.05, mat=2); legs(bm, .78, .95, .14, 3)
    if k == 'piano':  # a baby grand, keys at +y
        out = [(-.74, .62), (-.74, -.35), (-.62, -.72), (-.3, -.92), (.05, -.86), (.25, -.55), (.42, -.2), (.74, .0), (.74, .62)]
        loft(bm, [[(x, y, z) for x, y in out] for z in (.62, .94)], 3); bm.normal_update()
        for f in bm.faces: f.smooth = False
        for z, q in ((.62, out), (.94, out[::-1])): f = bm.faces.new([bm.verts.new((x, y, z)) for x, y in q]); f.material_index = 3 if z < .8 else 2
        lid = [bm.verts.new((x * 1.02, y * 1.02 - 0, .98 + (x + .74) * .78)) for x, y in out if y < .3]; f = bm.faces.new(lid[::-1]); f.material_index = 3; g = bm.faces.new([bm.verts.new(v.co + Vector((-.02, 0, .03))) for v in lid]); g.material_index = 3
        cyl(bm, (.55, -.12, .94), (.35, -.16, 1.82), .014, .014, 6, 5); cube(bm, 0, .7, .72, 1.46, .24, .07, bevel=.02, mat=3); cube(bm, 0, .71, .765, 1.3, .16, .03, mat=4)
        for i in range(21):
            if i % 7 not in (2, 6): cube(bm, -.6 + i * .06, .67, .79, .03, .09, .025, mat=3)
        cube(bm, 0, .52, 1.12, .7, .03, .26, R(-.25), mat=3); [cyl(bm, (x, y, 0), (x, y, .64), .035, .07, 10, 3) for x, y in ((-.6, .5), (.6, .5), (-.25, -.7))]
        cube(bm, 0, 1.25, .48, .8, .34, .09, bevel=.03, mat=0); [cyl(bm, (a * .34, 1.25 + b * .12, 0), (a * .34, 1.25 + b * .12, .44), .02, .025, 6, 3) for a in (-1, 1) for b in (-1, 1)]
    if k == 'chand':  # hangs from z = 0
        cyl(bm, (0, 0, -.7), (0, 0, 0), .015, .015, 6, 5); ball(bm, 0, 0, -.82, .1, .1, .16, mat=5)
        for n, r, z in ((10, .78, -.86), (6, .42, -.62)):
            for i in range(n):
                a = i / n * math.tau; x, y = math.cos(a) * r, math.sin(a) * r; cyl(bm, (0, 0, z - .1), (x, y, z), .012, .012, 5, 5); cyl(bm, (x, y, z), (x, y, z + .13), .025, .02, 6, 4); ball(bm, x, y, z + .19, .035, .035, .07, 6, 5, mat=6); ball(bm, x, y, z - .08, .025, .025, .06, 5, 4, mat=4)
    if k == 'fridge': cube(bm, 0, 0, .95, .8, .7, 1.86, bevel=.04, mat=0); cube(bm, 0, .355, 1.28, .76, .03, .02, mat=3); [cube(bm, -.32, .39, z, .035, .05, h, bevel=.012, mat=5) for z, h in ((1.55, .4), (.85, .6))]; cube(bm, .1, .355, 1.6, .16, .01, .2, mat=1); cube(bm, .24, .355, 1.42, .1, .01, .12, mat=4)
    if k == 'stove':
        cube(bm, 0, 0, .46, .76, .66, .9, bevel=.02, mat=0); cube(bm, 0, .335, .42, .58, .02, .36, mat=3); cube(bm, 0, .37, .68, .6, .04, .035, bevel=.01, mat=5); cube(bm, 0, -.3, 1.02, .76, .06, .22, mat=0); cube(bm, 0, 0, .915, .72, .6, .02, mat=3)
        [cyl(bm, (x, y, .92), (x, y, .945), .1, .1, 12, 5) for x in (-.18, .18) for y in (-.13, .15)]; [cyl(bm, (x, .33, .82), (x, .37, .82), .025, .02, 8, 3) for x in (-.27, -.13, .13, .27)]; cyl(bm, (.18, -.13, .945), (.18, -.13, 1.06), .1, .13, 12, 1); cyl(bm, (.18, -.13, 1.04), (.18, .2, 1.1), .014, .014, 6, 3)
    if k == 'lounge':  # pool chair
        cube(bm, 0, .3, .3, .66, 1.2, .1, bevel=.04, mat=4); cube(bm, 0, -.55, .5, .66, .66, .1, R(-.7), bevel=.04, mat=4); cube(bm, 0, -.7, .7, .5, .16, .1, R(-.7), bevel=.04, mat=0); [cube(bm, s * .33, .1, .22, .05, 1.7, .05, mat=2) for s in (-1, 1)]; legs(bm, .31, .7, .22)
    if k == 'scope':  # telescope
        for i in range(3): a = i / 3 * math.tau; cyl(bm, (math.cos(a) * .42, math.sin(a) * .42, 0), (0, 0, 1.1), .018, .025, 6, 2)
        cyl(bm, (0, -.45, 1.0), (0, .5, 1.42), .05, .075, 12, 4); cyl(bm, (0, .46, 1.4), (0, .56, 1.445), .09, .09, 12, 5); cyl(bm, (0, -.52, .97), (0, -.44, 1.0), .035, .035, 10, 3)
    if k == 'lamp': cyl(bm, (0, 0, 0), (0, 0, .03), .16, .14, 14, 3); cyl(bm, (0, 0, .03), (0, 0, 1.4), .014, .014, 8, 5); cyl(bm, (0, 0, 1.32), (0, 0, 1.62), .22, .13, 16, 6)
    if k == 'plantpot':
        cyl(bm, (0, 0, 0), (0, 0, .36), .15, .21, 14, 4)
        for i in range(11):
            a = i * 2.4; l = .5 + (i % 4) * .13; t = .35 + (i % 3) * .22; c, s = math.cos(a), math.sin(a); p = [(0, .02, .3), (.05, .5, .35 + l * .6), (0, 1, .35 + l * math.cos(t))]; V = []
            for w, u, z in p: d = u * l * math.sin(t); V.append((bm.verts.new((c * d - s * (w + .015), s * d + c * (w + .015), z)), bm.verts.new((c * d + s * (w + .015), s * d - c * (w + .015), z))))
            for A, B in zip(V, V[1:]):
                f = bm.faces.new((A[0], A[1], B[1], B[0])); f.material_index = 1; f = bm.faces.new([bm.verts.new(v.co) for v in (B[0], B[1], A[1], A[0])]); f.material_index = 1
    bm.normal_update(); return obj_from_bm(bm, 'fur_' + k)

ALL = ('sofa', 'arm', 'bed', 'piano', 'chand', 'fridge', 'stove', 'lounge', 'scope', 'lamp', 'plantpot')
def build():
    for k in ALL: Mesh().add(piece(k), lambda c, f: f.material_index).save('fur_' + k)
