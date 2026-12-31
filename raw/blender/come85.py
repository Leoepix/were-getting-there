"""come85.py - version 8.5: street furniture, more house and building types, furniture for homes, and the pieces that fill the landmarks you can walk into.
Everything here is written in the game's own axes (x right, y up, z towards the viewer) and turned into Blender's by the small helpers below.
prop slots: 0 red 1 dark metal 2 wood 3 blue 4 yellow 5 green 6 grey 7 white 8 orange 9 pink 10 warm light 11 straw 12 black. house slots: 0 wall 1 roof 2 glass 3 trim 4 door 5 brick 6 shutters 7 stone 8 concrete"""
import math, bmesh
from mathutils import Matrix, Vector
from kit import cube, cyl, ball, obj_from_bm, Mesh, decimate, HQ, hq
from things import loft
import six6
bm = None
RED, MET, WOOD, BLUE, YEL, GRN, GREY, WHT, ORG, PINK, LIT, STR, BLK = range(13)
def ax(rx=0, ry=0, rz=0): return Matrix.Rotation(-rz, 4, 'Y') @ Matrix.Rotation(ry, 4, 'Z') @ Matrix.Rotation(rx, 4, 'X')
def b(x, y, z, sx, sy, sz, m=0, ry=0, rx=0, rz=0, bev=0): cube(bm, x, -z, y, sx, sz, sy, ax(rx, ry, rz) if rx or ry or rz else None, bev, m)          # box about its middle
def s(x, y, z, sx, sy, sz, m=0, **k): b(x, y + sy / 2, z, sx, sy, sz, m, **k)                                                                          # box standing on y
def c(p, q, r0, r1=None, m=0, n=10, cap=True): cyl(bm, (p[0], -p[2], p[1]), (q[0], -q[2], q[1]), r0, r0 if r1 is None else r1, n, m, cap)               # cylinder from p to q
def v(x, y, z, r, h, m=0, n=10, r1=None): c((x, y, z), (x, y + h, z), r, r1, m, n)                                                                    # upright cylinder
def o(x, y, z, rx, ry, rz, m=0, u=10, w=7): ball(bm, x, -z, y, rx, rz, ry, u, w, m)
def ring(x, y, z, R, r, m=0, n=14, axis='y', a0=0, a1=math.tau):
    n = n * 2 if HQ[0] and n < 24 else n; P = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n; p = (math.cos(a) * R, math.sin(a) * R); P.append((x + p[0], y, z + p[1]) if axis == 'y' else (x + p[0], y + p[1], z) if axis == 'z' else (x, y + p[0], z + p[1]))
    for i in range(n): c(P[i], P[i + 1], r, r, m, 4 if HQ[0] and r < .015 else 6, False)
def poly(rows, m=0, smooth=False):
    fs = loft(bm, [[(x, -z, y) for x, y, z in r] for r in rows], m)
    for f in fs: f.smooth = smooth
def lathe(x, z, prof, m=0, n=14, smooth=True):
    """a turned shape: [(radius, height)..]"""
    n = n * 2 if HQ[0] and smooth and n < 24 else n
    vs = [[bm.verts.new((x + math.cos(i / n * math.tau) * r, -z + math.sin(i / n * math.tau) * r, y)) for i in range(n)] for r, y in prof]
    for a, d in zip(vs, vs[1:]):
        for i in range(n): f = bm.faces.new((a[i], a[(i + 1) % n], d[(i + 1) % n], d[i])); f.material_index = m; f.smooth = smooth
    for r, k in ((vs[0][::-1], 0), (vs[-1], 1)):
        if (prof[0] if k == 0 else prof[-1])[0] > .004: f = bm.faces.new(r); f.material_index = m
def man(x, y, z, h, m, arms=((-.24, .8, .02), (.24, .8, .02)), robe=False, hat=0, lean=0, seated=0):
    """a statue: a clothed figure in one material. h is its height; arms are where the hands are, as shares of the height"""
    k = h; hip = .34 if seated else .5
    if robe: lathe(x, z, [(.17 * k, y), (.15 * k, y + .2 * k), (.105 * k, y + .55 * k), (.13 * k, y + .75 * k), (.1 * k, y + .82 * k), (.045 * k, y + .85 * k)], m, 14)
    elif seated:
        for e in (-1, 1): c((x + e * .07 * k, y + .3 * k, z), (x + e * .09 * k, y + .3 * k, z + .24 * k), .062 * k, .055 * k, m); c((x + e * .09 * k, y + .3 * k, z + .24 * k), (x + e * .09 * k, y, z + .24 * k), .05 * k, .04 * k, m); o(x + e * .09 * k, y + .025 * k, z + .29 * k, .045 * k, .03 * k, .08 * k, m)
        lathe(x, z, [(.12 * k, y + .24 * k), (.115 * k, y + .4 * k), (.135 * k, y + .56 * k), (.1 * k, y + .63 * k), (.045 * k, y + .66 * k)], m, 12)
    else:
        for e in (-1, 1): c((x + e * .055 * k, y + .5 * k, z), (x + e * .065 * k, y + .03 * k, z), .062 * k, .04 * k, m); o(x + e * .065 * k, y + .02 * k, z + .03 * k, .035 * k, .025 * k, .07 * k, m)
        lathe(x, z, [(.105 * k, y + .46 * k), (.095 * k, y + .58 * k), (.13 * k, y + .76 * k), (.1 * k, y + .82 * k), (.045 * k, y + .85 * k)], m, 12)
    top = .66 if seated else .85; sh = .59 if seated else .79
    o(x, y + (top + .075) * k, z + lean * k, .055 * k, .078 * k, .062 * k, m, 10, 8)
    for e, (ax_, ay, az) in zip((-1, 1), arms):
        S = Vector((x + e * .13 * k, y + sh * k, z)); H = Vector((x + ax_ * k, y + ay * k, z + az * k)); E = (S + H) / 2 + Vector((e * .035 * k, -.03 * k, -.03 * k)); c(S, E, .04 * k, .034 * k, m, 8); c(E, H, .034 * k, .026 * k, m, 8); o(H.x, H.y, H.z, .032 * k, .032 * k, .032 * k, m, 7, 5)
    if hat: v(x, y + (top + .1) * k, z, .1 * k, .012 * k, m, 14); v(x, y + (top + .11) * k, z, .058 * k, .07 * k, m, 12)

# ---------------------------------------------------------------- the street
def news():
    for i, m in enumerate((RED, BLUE, YEL)): x = (i - 1) * .52; s(x, .22, 0, .46, .78, .4, m, bev=.02); s(x, 0, 0, .1, .22, .1, MET); b(x, .74, .205, .34, .3, .02, WHT); b(x, .74, .21, .28, .24, .02, BLK); s(x, 1.0, -.05, .46, .12, .3, m, rx=.3); b(x + .15, .5, .21, .06, .08, .03, GREY)
def hydrant(): v(0, 0, 0, .17, .05, YEL, 12); v(0, .05, 0, .12, .5, YEL, 12); lathe(0, 0, [(.14, .55), (.14, .6), (.11, .68), (.04, .74)], BLUE, 12); v(0, .74, 0, .03, .05, BLUE, 6); c((-.22, .42, 0), (.22, .42, 0), .055, m=BLUE); c((0, .38, 0), (0, .38, .22), .075, m=BLUE); c((0, .38, .22), (0, .38, .25), .03, m=MET)
def dumpster():
    poly([[(x, .18, -.6), (x, .18, .55), (x, 1.1, .75), (x, 1.35, -.6)] for x in (-1.0, 1.0)], GRN); [b(x, .75, .7, .07, .8, .06, GRN, rx=-.2) for x in (-.8, -.4, 0, .4, .8)]; b(-.5, 1.26, .08, .96, .05, 1.42, BLK, rx=.18); b(.5, 1.29, .06, .96, .05, 1.42, BLK, rx=.2); [b(e * 1.06, .8, 0, .1, .16, 1, MET) for e in (-1, 1)]; [c((x - .05, .09, z), (x + .05, .09, z), .09, m=BLK) for x in (-.8, .8) for z in (-.4, .4)]
def bench():
    [b(0, .45, z, 1.7, .04, .09, WOOD) for z in (-.16, -.04, .08, .2)]; [b(0, y, -.24 - (y - .5) * .2, 1.7, .09, .04, WOOD) for y in (.62, .76, .9)]
    for x in (-.78, 0, .78): b(x, .22, .16, .06, .44, .06, MET); b(x, .22, -.18, .06, .44, .06, MET); b(x, .7, -.28, .05, .56, .05, MET, rx=-.2); b(x, .62, .02, .05, .04, .46, MET)
def bigbelly(): s(0, .05, 0, .68, 1.3, .66, GRN, bev=.03); b(0, 1.38, 0, .7, .06, .7, MET, rx=.12); b(0, 1.42, 0, .56, .03, .56, BLK, rx=.12); b(0, 1.02, .335, .5, .22, .03, MET); b(0, .55, .335, .54, .5, .02, WHT); b(0, .55, .345, .3, .3, .02, GRN)
def planter():
    s(0, 0, 0, 1.3, .52, .52, GREY, bev=.03); s(0, .5, 0, 1.18, .04, .4, BLK)
    for i, x in enumerate((-.45, -.2, .05, .28, .5)): o(x, .68 + (i % 2) * .05, (i % 3 - 1) * .08, .17, .17, .17, GRN, 8, 5); [o(x + math.cos(a) * .11, .8 + (i % 2) * .05, (i % 3 - 1) * .08 + math.sin(a) * .11, .045, .04, .045, (PINK, YEL, WHT)[(i + j) % 3], 6, 4) for j, a in enumerate((0, 2, 4))]
def pretzelcart():
    s(0, .45, 0, 1.5, .55, .8, WHT, bev=.03); b(0, .72, .41, 1.3, .3, .02, RED); s(0, 1.0, 0, 1.56, .05, .86, MET)
    for x in (-.72, .72): [v(x, 1.0, z, .02, 1.15, MET, 6) for z in (-.36, .36)]; ring(x, .33, 0, .3, .035, BLK, 16, 'x'); [c((x, .33 + math.sin(a) * .28, math.cos(a) * .28), (x, .33 - math.sin(a) * .28, -math.cos(a) * .28), .012, m=GREY, n=5) for a in (0, .8, 1.6, 2.4)]
    for i in range(6): poly([[(q * .95, y + .2 * (1 - q * q), z) for y, z in ((2.14, -.62), (2.14, .62), (2.1, .62), (2.1, -.62))] for q in (-.95 + i * 1.9 / 6, -.95 + (i + 1) * 1.9 / 6)], (RED, WHT)[i % 2])
    for k in range(5): x = -.52 + k * .26; [ring(x + e * .045, 1.19 + j * .1, .2, .048, .022, WOOD, 8, 'z') for e in (-1, 1) for j in range(2)]
    c((-.6, 1.12, .2), (.6, 1.12, .2), .012, m=GREY, n=5); s(.5, 1.05, -.12, .3, .3, .3, LIT); b(.5, 1.38, -.12, .36, .04, .36, MET)
def foodcart(): s(0, .4, 0, 2.3, .8, 1.2, GREY, bev=.03); [s(x, 1.2, z, .05, 1.2, .05, MET) for x in (-1.08, 1.08) for z in (-.55, .55)]; s(0, 1.2, -.56, 2.2, 1.15, .04, GREY); s(0, 2.35, 0, 2.5, .08, 1.4, GREY); poly([[(x, 2.36, .7), (x, 2.02, 1.4), (x, 1.98, 1.4), (x, 2.32, .7)] for x in (-1.2, 1.2)], RED); b(0, .85, .61, 2.1, .4, .02, YEL); s(-.6, 1.2, .1, .7, .1, .6, BLK); [s(x, 1.2, .3, .09, .24, .09, m) for x, m in ((.2, RED), (.35, YEL), (.5, BLK), (.65, WHT))]; [c((x - .06, .26, z), (x + .06, .26, z), .26, m=BLK, n=14) for x in (-1.0, 1.0) for z in (0,)]; b(0, 1.95, -.2, 1.5, .05, .1, LIT)
def kiosk(): s(0, 0, 0, .34, 1.45, .28, BLUE, bev=.03); b(0, 1.2, .145, .24, .16, .02, LIT); b(0, .98, .145, .22, .1, .02, BLK); s(0, 1.45, 0, .06, .5, .06, MET); b(0, 2.05, 0, .42, .42, .03, BLUE); b(0, 2.05, .017, .3, .3, .01, WHT)
def dock():
    s(0, 0, -.55, 6.2, .06, .5, MET); s(-2.75, 0, -.55, .5, 2.1, .3, BLUE, bev=.02); b(-2.75, 1.4, -.39, .4, .8, .02, WHT); s(2.7, 0, -.55, .06, 2.3, .06, MET); b(2.7, 2.36, -.55, .7, .05, .5, BLK, rx=.3)
    for i in range(5):
        x = -1.9 + i * .95; s(x, .06, -.45, .2, .72, .16, MET)
        if i != 3:
            for z in (-.28, .82): ring(x, .33, z, .31, .028, BLK, 14, 'x')
            c((x, .36, -.28), (x, .4, .3), .035, m=BLUE); c((x, .4, .3), (x, .85, .12), .03, m=BLUE); c((x, .42, .3), (x, .88, .62), .04, m=BLUE); c((x, .88, .6), (x, .33, .82), .028, m=BLUE); b(x, .88, .1, .16, .06, .26, BLK); c((x, .88, .6), (x, 1.05, .55), .02, m=MET); c((x - .24, 1.06, .5), (x + .24, 1.06, .5), .018, m=BLK); b(x, .82, .86, .34, .22, .22, MET)
def drum85(): lathe(0, 0, [(.29, 0), (.29, .08), (.24, .1), (.23, .92), (.2, .98)], ORG, 12); [v(0, y, 0, r, .12, WHT, 12) for y, r in ((.34, .245), (.62, .24))]; b(0, 1.1, 0, .16, .18, .05, LIT)
def barrier(): poly([[(x, 0, -.3), (x, .08, -.3), (x, .3, -.13), (x, .82, -.08), (x, .82, .08), (x, .3, .13), (x, .08, .3), (x, 0, .3)] for x in (-1.5, 1.5)], GREY); [b(x, .72, z, .3, .06, .02, ORG) for x in (-1, 0, 1) for z in (-.1, .1)]
def cafe85():
    v(0, 0, 0, .24, .03, MET, 12); v(0, 0, 0, .025, 2.4, MET, 7); v(0, .72, 0, .42, .03, WHT, 16); lathe(0, 0, [(1.15, 2.05), (.6, 2.32), (.04, 2.5)], RED, 8, False)
    for i in range(3): a = i * 2.1 + .5; x, z = math.sin(a) * .78, math.cos(a) * .78; v(x, .44, z, .19, .03, WOOD, 10); [c((x, .44, z), (x + math.sin(t) * .17, 0, z + math.cos(t) * .17), .012, m=MET, n=5) for t in (0, 1.57, 3.14, 4.71)]; bx, bz = x + math.sin(a) * .18, z + math.cos(a) * .18; b(bx, .72, bz, .34, .2, .03, WOOD, ry=a); [c((bx + math.cos(a) * e * .15, .44, bz - math.sin(a) * e * .15), (bx + math.cos(a) * e * .15, .82, bz - math.sin(a) * e * .15), .012, m=MET, n=5) for e in (-1, 1)]
def scope(): v(0, 0, 0, .2, .06, GREY, 12); v(0, .06, 0, .06, 1.05, GREY, 9); c((-.09, 1.3, -.22), (-.09, 1.36, .3), .085, .1, GREY); c((.09, 1.3, -.22), (.09, 1.36, .3), .085, .1, GREY); b(0, 1.3, -.02, .36, .24, .3, GREY, bev=.05); b(0, 1.1, -.1, .12, .1, .1, YEL)
def cannon():
    c((0, .72, -.7), (0, .8, .95), .19, .13, MET, 12); c((0, .8, .93), (0, .805, 1.0), .16, .16, MET, 12); o(0, .72, -.76, .1, .1, .12, MET); [c((e * .44, .5, -.05), (e * .54, .5, -.05), .06, m=MET) for e in (-1, 1)]; c((-.5, .5, -.05), (.5, .5, -.05), .045, m=WOOD)
    for e in (-1, 1): ring(e * .5, .5, -.05, .47, .05, WOOD, 18, 'x'); [c((e * .5, .5, -.05), (e * .5, .5 + math.sin(a) * .45, -.05 + math.cos(a) * .45), .022, m=WOOD, n=5) for a in [i * math.tau / 10 for i in range(10)]]; b(e * .2, .42, -.75, .08, .16, 1.5, WOOD, rx=-.28)
def horseman():
    s(0, 0, 0, 1.7, 1.9, 3.1, GREY, bev=.05); s(0, 1.9, 0, 1.9, .16, 3.3, GREY); y = 2.06; m = GRN
    o(0, y + 1.42, 0, .36, .4, .82, m, 12, 8); c((0, y + 1.55, .55), (0, y + 2.2, .98), .24, .15, m); o(0, y + 2.26, 1.14, .13, .16, .3, m); [c((e * .06, y + 2.38, 1.0), (e * .07, y + 2.52, .98), .035, .01, m, 5) for e in (-1, 1)]
    [c((x, y + 1.25, z), (x * 1.05, y + .62, z + d), .11, .07, m, 8) for x, z, d in ((-.2, .55, .1), (.2, -.55, -.1), (-.2, -.55, .08))]; [c((x, y + .62, z), (x, y, z + d), .07, .055, m, 8) for x, z, d in ((-.21, .65, -.05), (.21, -.65, .06), (-.21, -.47, -.08))]; c((.2, y + 1.25, .6), (.21, y + .95, 1.05), .1, .07, m, 8); c((.21, y + .95, 1.05), (.21, y + .5, .9), .07, .05, m, 8); c((0, y + 1.5, -.78), (0, y + .8, -1.05), .09, .05, m, 7)
    lathe(0, -.05, [(.2, y + 1.7), (.17, y + 1.95), (.24, y + 2.35), (.1, y + 2.5), (.07, y + 2.54)], m, 12); o(0, y + 2.68, -.03, .1, .14, .11, m); b(0, y + 2.76, .02, .3, .03, .34, m); [c((e * .16, y + 1.72, 0), (e * .42, y + 1.35, .25), .1, .08, m, 8) for e in (-1, 1)]; [c((e * .42, y + 1.35, .25), (e * .42, y + .95, .12), .08, .06, m, 8) for e in (-1, 1)]; c((-.24, y + 2.32, 0), (-.3, y + 1.95, .4), .07, .05, m, 8); c((.24, y + 2.32, 0), (.42, y + 2.5, .5), .07, .05, m, 8)
def container(w=2.44, h=2.6, l=6.1):
    s(0, 0, 0, w, h, l, 0); [b(e * (w / 2 + .02), h / 2, -l / 2 + .3 + i * (l - .6) / 15, .06, h - .3, .14, 0) for e in (-1, 1) for i in range(16)]; [b(x, h / 2, z, .16, h, .16, 0) for x in (-w / 2, w / 2) for z in (-l / 2, l / 2)]; [b(x, y, z, .2, .16, .2, GREY) for x in (-w / 2, w / 2) for z in (-l / 2, l / 2) for y in (.08, h - .08)]; [b(x, h / 2, l / 2 + .04, .04, h - .4, .04, GREY) for x in (-.7, -.3, .3, .7)]; b(0, h / 2, l / 2 + .02, .03, h - .2, .03, BLK)
def spreader(): b(0, .5, 0, .5, .3, 6.1, YEL); [b(0, .32, z, 2.44, .24, .34, YEL) for z in (-2.95, 2.95)]; [b(x, .1, z, .2, .3, .2, MET) for x in (-1.15, 1.15) for z in (-2.95, 2.95)]; b(0, .95, 0, 1.5, .6, 1.9, BLK); [c((x, 1.2, z), (x, 1.6, z), .16, m=MET) for x in (-.5, .5) for z in (-.6, .6)]
def crane():
    """a ship-to-shore gantry crane, a quarter of real size so that it still towers"""
    B = BLUE
    for x in (-4.4, 4.4):
        for z in (-5, 5): s(x, 1.2, z, .9, 21, .9, B); s(x, 0, z, 1.4, 1.2, 2.4, MET); [c((x - .3, .45, z + d), (x + .3, .45, z + d), .42, m=BLK) for d in (-.7, .7)]
        b(x, 11.4, 0, .7, .8, 10, B); b(x, 21.8, 0, .9, 1, 11, B); c((x, 12, -4.8), (x, 21.6, 4.6), .22, m=B, n=7)
    for z in (-5, 5): b(0, 22.2, z, 9.6, .9, .9, B); b(0, 2.2, z, 9.6, .8, .8, B)
    for x in (-1.6, 1.6): b(x, 23.2, 7, .7, 1.2, 38, B); [c((x, 23.7, 26 - i * 9.4), (x * .4, 31.4, 5), .1, m=GREY, n=5) for i in (0, 1)]; c((x, 23.7, -11.6), (x * .4, 31.4, 5), .1, m=GREY, n=5); c((x * 2.6, 22, 5), (x * .4, 31.6, 5), .3, m=B, n=7); c((x * 2.6, 22, -5), (x * .4, 31.4, 5), .24, m=B, n=7)
    b(0, 31.6, 5, 2, .6, .6, B); s(0, 23.8, -8.6, 4.6, 2.8, 5, WHT); [b(0, 23.2, z, 3.6, .3, .3, B) for z in range(-11, 27, 5)]
def pump():
    s(0, 0, 0, .9, .16, .62, GREY); s(0, .16, 0, .72, 1.72, .46, WHT, bev=.03); s(0, 1.88, 0, .8, .34, .54, RED, bev=.03)
    for e in (-1, 1): b(0, 1.42, e * .235, .52, .34, .02, BLK); b(0, 1.48, e * .245, .4, .14, .01, LIT); b(-.18, 1.05, e * .24, .16, .14, .02, YEL); b(.02, 1.05, e * .24, .16, .14, .02, BLUE); b(.22, 1.05, e * .24, .16, .14, .02, GRN); s(.41, .85, e * .1, .08, .32, .1, BLK); c((.42, 1.1, e * .1), (.52, .5, e * .22), .022, m=BLK, n=6); c((.52, .5, e * .22), (.4, .3, e * .16), .022, m=BLK, n=6)
def scaffold():
    for x in (-3, 0, 3):
        for z in (0, 1.1): v(x, 0, z, .035, 6.6, GREY, 6)
        [c((x, y, 0), (x, y, 1.1), .025, m=GREY, n=5) for y in (1.9, 3.9, 5.9)]
    for y in (1.9, 3.9, 5.9): b(0, y + .06, .55, 6.4, .06, .9, WOOD); [c((-3, y + dy, 1.1), (3, y + dy, 1.1), .022, m=GREY, n=5) for dy in (.55, 1.05) if y < 5.5 or dy < 2]
    [c((x, y, 1.1), (x + 3, y + 2, 1.1), .02, m=GREY, n=5) for x, y in ((-3, 0), (0, 2), (-3, 3.9))]
def bucket(): v(0, 0, 0, .15, .32, WHT, 12, .17); v(0, .3, 0, .15, .02, 0, 12); ring(0, .3, 0, .17, .008, GREY, 10, 'z', 0, math.pi); b(.1, .42, 0, .05, .3, .05, WOOD, rz=.4)
def dog(kind=0):
    L, H, m = ((.62, .5, STR), (.4, .22, WOOD), (.5, .56, GREY), (.3, .24, WHT))[kind]; r = (.13, .11, .1, .11)[kind]
    o(0, H + r * .4, 0, r, r * 1.05, L / 2 + .04, m, 10, 7); [c((x * r * .7, H, z), (x * r * .75, 0, z), .034, .026, m, 6) for x in (-1, 1) for z in (-L * .36, L * .36)]; c((0, H + r * .8, L * .42), (0, H + r * 2, L * .6), r * .6, r * .5, m, 8); o(0, H + r * 2.35, L * .66, r * .62, r * .62, r * .75, m, 9, 6); c((0, H + r * 2.2, L * .74), (0, H + r * 2.1, L * .74 + r * .95), r * .32, r * .24, m, 8); o(0, H + r * 2.18, L * .74 + r, r * .1, r * .1, r * .1, BLK, 6, 4)
    [o(e * r * .55, H + r * (2.35 if kind != 2 else 2.9), L * .6, r * .16, r * .42, r * .2, WOOD if kind == 0 else m if kind != 1 else MET, 7, 5) for e in (-1, 1)]; [o(e * r * .28, H + r * 2.5, L * .66 + r * .62, r * .08, r * .08, r * .06, BLK, 6, 4) for e in (-1, 1)]; c((0, H + r, -L * .5), (0, H + r * (2.4 if kind != 1 else 1.6), -L * .72), .03, .014, m, 6); v(0, H + r * 1.35, L * .5, r * .62, .035, (RED, BLUE, GRN, PINK)[kind], 9)
def scrapbits(k):
    if k == 0: s(0, 0, 0, .7, .88, .68, WHT, bev=.03); v(0, .0, 0, .01, .01, GREY); c((0, .45, .34), (0, .45, .37), .22, m=MET, n=16); c((0, .45, .37), (0, .45, .38), .17, m=BLK, n=16); b(0, .8, .35, .6, .1, .02, GREY)
    if k == 1: [s(-.5 + i * .14, 0, 0, .1, .78, .2, GREY, bev=.03) for i in range(8)]; c((-.6, .1, 0), (.6, .1, 0), .03, m=MET)
    if k == 2: [ring(0, .06 + i * .05, 0, .3 - (i % 2) * .03, .03, ORG, 16) for i in range(5)]
    if k == 3: poly([[(e * .26, .4, -.42), (e * .3, .9, -.48), (e * .3, .9, .46), (e * .22, .5, .4)] for e in (-1, 1)], GREY); b(0, 1.0, -.58, .6, .04, .04, RED); [c((e * .28, .88, -.46), (e * .28, 1.0, -.58), .018, m=GREY, n=5) for e in (-1, 1)]; [c((x - .02, .08, z), (x + .02, .08, z), .08, m=BLK) for x in (-.24, .24) for z in (-.36, .34)]; [c((x, .1, z), (x, .42, z), .015, m=GREY, n=5) for x in (-.24, .24) for z in (-.36, .34)]
def tent85():
    [v(x, 0, z, .04, 2.2, WHT, 6) for x in (-1.45, 1.45) for z in (-1.45, 1.45)]; lathe(0, 0, [(2.18, 2.15), (.05, 3.2)], GRN, 4, False)
def tailgate(): s(0, .62, 0, 1.7, .05, .75, WHT); [c((x, .62, z), (x * .8, 0, z), .02, m=GREY, n=5) for x in (-.75, .75) for z in (-.3, .3)]; v(-.55, .67, 0, .2, .14, BLK, 14); [o(-.62 + i * .08, .83, (i % 2) * .1 - .05, .05, .025, .05, WOOD, 7, 4) for i in range(3)]; s(.1, .67, .05, .44, .34, .3, RED, bev=.03); s(.1, 1.01, .05, .46, .06, .32, WHT); [v(.5 + (i % 3) * .1, .67, -.15 + (i // 3) * .14, .035, .13, RED, 8, .045) for i in range(6)]
def teerack(): s(0, .7, 0, 2.2, .05, .8, WOOD); [s(x, 0, z, .06, .7, .06, WOOD) for x in (-1, 1) for z in (-.32, .32)]; [s(-.8 + i * .4, .75, .1, .32, .05 + (i % 3) * .04, .42, (GRN, RED, BLUE, WHT, ORG)[i]) for i in range(5)]; c((-1.1, 2.1, -.45), (1.1, 2.1, -.45), .025, m=GREY, n=6); [c((x, 0, -.45), (x, 2.1, -.45), .025, m=GREY, n=6) for x in (-1.1, 1.1)]; [(b(-.75 + i * .5, 1.72, -.45, .3, .56, .04, m), b(-.75 + i * .5, 1.9, -.45, .52, .18, .04, m), b(-.75 + i * .5, 1.74, -.425, .16, .16, .01, WHT)) for i, m in enumerate((GRN, RED, BLUE, GRN))]
def crates(): [s(x, y, z, .5, .3, .36, WOOD) for x, y, z in ((-.3, 0, 0), (.28, 0, 0), (0, .3, -.02))]; [o(x + math.cos(a) * .12, y, z + math.sin(a) * .08, .07, .07, .07, m, 7, 5) for x, y, z, m in ((-.3, .32, .06, RED), (.28, .32, .06, GRN), (0, .62, 0, ORG)) for a in (0, 1.3, 2.6, 3.9, 5.2)]
def handtruck(): [c((x, .1, 0), (x, 1.2, -.2), .02, m=RED, n=6) for x in (-.18, .18)]; [c((-.18, y, -.02 - y * .16), (.18, y, -.02 - y * .16), .015, m=RED, n=5) for y in (.4, .75, 1.18)]; b(0, .06, .14, .42, .03, .28, MET); [c((x - .03, .12, -.06), (x + .03, .12, -.06), .12, m=BLK, n=12) for x in (-.24, .24)]
def shelter85():
    [s(x, 0, -.62, .1, 2.5, .1, MET) for x in (-1.9, 0, 1.9)]; b(0, 2.56, -.1, 4.3, .1, 1.5, MET, rx=.07); b(0, 2.6, -.1, 4.1, .06, 1.3, BLUE, rx=.07); [b(x, 1.35, -.62, 1.7, 1.7, .03, 13) for x in (-.96, .96)]; b(1.95, 1.3, -.05, .06, 1.9, 1.05, WHT); b(1.92, 1.3, -.05, .04, 1.7, .9, LIT); [b(0, .48, z, 2.6, .05, .1, WOOD) for z in (-.42, -.28, -.14)]; [s(x, 0, -.28, .06, .46, .3, MET) for x in (-1.1, 0, 1.1)]

# ---------------------------------------------------------------- five more kinds of house, one unit wide and deep, scaled by the game
def house(k, lo=False):
    global bm
    def bx(x, y, z, sx, sy, sz, m=0): cube(bm, x, y, z, sx, sy, sz, mat=m)
    def base(x, y, w, d, h, m=0): bx(x, y, h / 2 - .2, w, d, h + .4, m)
    def gab(w, d, z, h, x=0, y=0, al='x', ov=.045, mat=1, wall=0, t=.03):
        A, B = (w / 2 + ov, d / 2 + ov) if al == 'x' else (d / 2 + ov, w / 2 + ov); rot = (lambda p: (p[0] + x, p[1] + y, p[2] + z)) if al == 'x' else (lambda p: (-p[1] + x, p[0] + y, p[2] + z))
        for f in loft(bm, [[rot(p) for p in ((e * A, -B, 0), (e * A, 0, h), (e * A, B, 0), (e * A, B, -t), (e * A, 0, h - t), (e * A, -B, -t))] for e in (-1, 1)], mat): f.smooth = False
        for e in (-1, 1): f = bm.faces.new([bm.verts.new(rot(p)) for p in ((e * (A - ov), -B + ov, -.001), (e * (A - ov), 0, h * (B - ov) / B), (e * (A - ov), B - ov, -.001))]); f.material_index = wall
        if HQ[0] and not lo: hq.courses(bm, rot, A, B, h, mat)
    def win(x, z, y=-.5, w=.1, h=.11, side=0, sh=False):
        if lo:
            q = [(side * abs(y) + side * .004, x + side * a * w / 2, z + e * h / 2) if side else (x + a * w / 2, y - .004, z + e * h / 2) for a, e in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; f = bm.faces.new([bm.verts.new(p) for p in q]); f.material_index = 2; return
        if side: X = side * abs(y); bx(X, x, z, .012, w + .026, h + .026, 3); bx(X + side * .005, x, z, .012, w, h, 2); (HQ[0] and hq.sash(cube, bm, x, y, z, w, h, side)); return
        bx(x, y, z, w + .026, .012, h + .026, 3); bx(x, y - .005, z, w, .012, h, 2); (HQ[0] and hq.sash(cube, bm, x, y, z, w, h)); bx(x, y - .012, z, w, .006, .008, 3)
        if sh: [bx(x + e * (w / 2 + .03), y - .003, z, .03, .012, h + .02, 6) for e in (-1, 1)]
    def door(x, y, z=0, w=.09, h=.23): bx(x, y - .003, z + h / 2 + .01, w + .035, .012, h + .03, 3); bx(x, y - .008, z + h / 2, w, .016, h, 4)
    def garage(x, y, w=.24, h=.2): bx(x, y - .004, h / 2, w + .03, .012, h + .02, 3); bx(x, y - .01, h / 2, w, .012, h, 3 if lo else 8)
    def chim(x, y, z0, z1, q=.075, m=5): bx(x, y, (z0 + z1) / 2, q, q * 1.3, z1 - z0, m)
    def steps(x, y, w=.16, n=2): [bx(x, y - .03 * i, .02 * (n - i) - .06, w, .04, .12, 8) for i in range(n)]
    if k == 11:  # raised ranch: the front door half way between two floors, brick below and siding above
        base(0, 0, .96, .74, .26, 5); bx(0, -.02, .41, .98, .8, .32); gab(.98, .8, .57, .17, 0, -.02); door(-.02, -.43, .13, .1, .26); bx(-.02, -.43, .45, .16, .02, .06, 3); [win(x, .43, -.42, w, .13, sh=True) for x, w in ((-.32, .18), (.2, .12), (.38, .1))]; win(-.32, .16, -.375, .16, .09); garage(.28, -.375, .3, .21); steps(-.02, -.46, .16, 5); chim(.4, .12, .4, .84); [win(y, .42, .49, .1, .11, e) for e in (-1, 1) for y in (-.15, .18)]
    if k == 12:  # Tudor: brick below, timber and plaster above, a steep front gable off to one side
        base(0, .04, .88, .8, .34, 5); bx(0, .04, .47, .88, .8, .28); gab(.88, .8, .6, .36, 0, .04, ov=.03); base(-.22, -.38, .36, .16, .34, 5); bx(-.22, -.38, .47, .36, .16, .28); gab(.36, .5, .6, .4, -.22, -.21, 'y', .025); [bx(-.22 + x, -.463, .47, .016, .01, .28, 1) for x in (-.17, -.06, .06, .17)]; [bx(-.22, -.463, z, .36, .01, .018, 1) for z in (.34, .48, .61)]; [bx(-.22 + e * .07, -.463, .72, .014, .01, .22, 1) for e in (-1, 0, 1)]
        win(-.22, .54, -.465, .13, .11); win(-.22, .17, -.465, .18, .14); [win(x, .5, -.365, .1, .12) for x in (.1, .3)]; win(.28, .17, -.365, .16, .14); door(.06, -.365, .02, .09, .22); cyl(bm, (.06, -.365, .24), (.06, -.38, .24), .055, .055, 10 if not lo else 5, 3); [bx(x, -.363, .47, .014, .008, .28, 1) for x in (.02, .2, .4)]; chim(.36, -.2, .0, 1.04, .1); steps(.06, -.4); [win(y, z, .44, .09, .12, e) for e in (-1, 1) for y in (-.08, .24) for z in (.48, .18)]
    if k == 13:  # farmhouse: tall and white with a porch right across
        base(0, .06, .82, .72, .62); gab(.82, .72, .62, .26, 0, .06); base(.28, .4, .4, .3, .34); gab(.4, .3, .34, .16, .28, .42, 'y'); bx(0, -.4, .02, .9, .22, .08, 8); bx(0, -.41, .3, .94, .25, .022, 1); [bx(x, -.5, .17, .024, .024, .26, 3) for x in (-.42, -.21, 0, .21, .42)]; door(0, -.3, .06, .09, .21); [win(x, .19, -.3, .1, .16, sh=True) for x in (-.27, .27)]; [win(x, .48, -.3, .09, .14, sh=True) for x in (-.27, 0, .27)]; bx(0, -.2, .7, .2, .2, .1); gab(.2, .22, .75, .1, 0, -.2, 'y', .02); win(0, .71, -.31, .07, .08); chim(-.35, .06, .6, 1.0); chim(.35, .06, .6, 1.0); steps(0, -.53, .16, 3); [win(y, z, .41, .08, .14, e) for e in (-1, 1) for y in (-.12, .2) for z in (.48, .19)]
    if k == 14:  # new townhouses: three narrow fronts, each stepped back from the last
        for i, (x, y, m) in enumerate(((-.33, 0, 0), (0, -.05, 5), (.33, .02, 7))):
            base(x, y, .32, .8, .74, m); gab(.32, .8, .74, .16, x, y, 'x' if i != 1 else 'y', .02); garage(x + .06, y - .4, .15, .17); door(x - .1, y - .4, .02, .06, .17); [win(x, z, y - .4, .18, .12) for z in (.36, .6)]; bx(x, y - .42, .27, .3, .05, .018, 3); bx(x, y - .45, .3, .2, .1, .012, 1)
        [win(y, z, .49, .1, .12, e) for e in (-1, 1) for y in (-.15, .2) for z in (.6, .36)]
    if k == 15:  # bungalow: one low roof that comes forward over the porch on two fat posts
        base(0, .08, .9, .76, .3); gab(.94, 1.0, .3, .32, 0, -.02, 'x', .04); bx(0, -.42, .02, .9, .24, .08, 8); [bx(x, -.49, .1, .09, .07, .16, 5) for x in (-.36, -.12, .12, .36)]; [bx(x, -.49, .23, .045, .04, .14, 3) for x in (-.36, -.12, .12, .36)]; bx(0, -.2, .5, .36, .3, .14); gab(.36, .3, .56, .12, 0, -.2, 'x', .04); [win(x, .5, -.352, .08, .09) for x in (-.1, 0, .1)]; door(0, -.3, .05, .1, .21); [win(x, .18, -.3, .17, .13) for x in (-.27, .27)]; steps(0, -.55, .16, 3); chim(.4, .15, 0, .66, .1, 7); [win(y, .18, .45, .12, .12, e) for e in (-1, 1) for y in (-.05, .25)]
    [bx(x, .48 - .02 * (k in (12, 13)), .17, .1, .01, .1, 2) for x in (-.24, .2)]

# rowhouse fronts: laid over the plain brick boxes of the old streets. One unit = one metre here
def bay(lo):  # a two storey bay window with a little roof
    for y0, h in ((.7, 2.2), (3.4, 2.3)):
        poly([[(-1.15, y, 0), (-.72, y, .72), (.72, y, .72), (1.15, y, 0)] for y in (y0, y0 + h)], 3)
        b(0, y0 + h / 2 + .1, .73, 1.05, h * .66, .03, 2); [b(e * .95, y0 + h / 2 + .1, .37, .5, h * .66, .03, 2, ry=e * 1.03) for e in (-1, 1)]
        if not lo: b(0, y0 + h / 2 + .1, .75, .06, h * .66, .04, 3); b(0, y0 + .1, .76, 1.4, .14, .06, 6); b(0, y0 + h - .06, .77, 1.5, .1, .1, 6)
    poly([[(-1.2, y, 0), (-.78, y, .8), (.78, y, .8), (1.2, y, 0)] for y in (2.88, 3.42)], 6); poly([[(-1.25, 5.7, -.02), (-.8, 5.7, .85), (.8, 5.7, .85), (1.25, 5.7, -.02)], [(-.7, 6.3, -.02), (-.4, 6.2, .3), (.4, 6.2, .3), (.7, 6.3, -.02)]], 1); poly([[(-1.1, .7, 0), (-.68, .7, .68), (.68, .7, .68), (1.1, .7, 0)], [(-.8, .1, 0), (-.5, .1, .3), (.5, .1, .3), (.8, .1, 0)]], 6)
def mansard(lo):  # a slate mansard for a house 1 wide: scaled across, its two dormers with it
    poly([[(x, 0, .5), (x, .1, .53), (x, 1.9, .28), (x, 1.98, -.5), (x, 0, -.5)] for x in (-.5, .5)], 1); b(0, .05, .52, 1.02, .16, .1, 3)
    for x in (-.24, .24): b(x, .95, .42, .2, 1.1, .16, 3); b(x, .95, .505, .13, .84, .02, 2); poly([[(x + e * .12, 1.5, z) for e in (-1, 1)] + [(x, 1.74, z)] for z in (.34, .53)], 1)
def cornice(lo):  # a bracketed wooden cornice, one wide
    b(0, .28, .06, 1.02, .5, .14, 3); b(0, .58, .16, 1.04, .12, .4, 3)
    if not lo: [b(x, .34, .16, .04, .34, .2, 6) for x in (-.44, -.22, 0, .22, .44)]
def turret(lo):
    n = 6 if lo else 8; v(0, 3.0, 0, 1.15, 5.6, 0, n); lathe(0, 0, [(.2, 2.0), (1.15, 3.0)], 3, n, False); lathe(0, 0, [(1.4, 8.6), (.7, 10.2), (.03, 12.2)], 1, n, False); v(0, 8.45, 0, 1.25, .2, 3, n); v(0, 5.7, 0, 1.2, .16, 3, n)
    for y in (4.4, 7.1): [b(math.sin(a) * 1.08, y, math.cos(a) * 1.08, .55, 1.5, .06, 2, ry=a) for a in [i * math.tau / 8 + math.tau / 16 for i in range(8)]]
def porch(lo):  # a rowhouse porch with a shed roof, 1 wide
    b(0, .3, .95, .98, .6, 1.9, 8); b(0, 2.95, .95, 1.02, .14, 2.05, 1, rx=.09); [b(x, 1.75, 1.75, .035, 2.3, .16, 3) for x in (-.46, 0, .46)]; b(0, 2.78, 1.8, 1.0, .2, .12, 3); b(0, 1.15, 1.78, .96, .07, .07, 3)
    if not lo: [b(-.45 + i * .06, .85, 1.78, .008, .55, .04, 3) for i in range(16) if not 9 < i < 13]
# ---------------------------------------------------------------- whole buildings, in metres
def wins(xs, ys, z, w, h, side=0, arch=False):
    for x in xs:
        for y in ys:
            if side: b(side * z, y, x, .08, h + .2, w + .2, 3); b(side * (z + .03), y, x, .08, h, w, 2)
            else:
                b(x, y, z, w + .2, h + .2, .08, 3); b(x, y, z + .03, w, h, .08, 2)
                if arch: c((x, y + h / 2, z - .02), (x, y + h / 2, z + .04), w / 2 + .1, m=3, n=12); c((x, y + h / 2, z), (x, y + h / 2, z + .07), w / 2, m=2, n=12)
def gabz(x, y, z, w, h, d, m=1, wall=0, ov=.4):  # ridge runs front to back
    poly([[(x - w / 2 - ov, y - .1, q), (x, y + h, q), (x + w / 2 + ov, y - .1, q), (x + w / 2 + ov, y - .35, q), (x, y + h - .3, q), (x - w / 2 - ov, y - .35, q)] for q in (z - d / 2 - .25, z + d / 2 + .25)], m)
    poly([[(x - w / 2, y - .2, q), (x, y + h - .28, q), (x + w / 2, y - .2, q)] for q in (z - d / 2, z + d / 2)], wall)
def church():
    s(0, -1, -3, 10, 7.6, 17, 0); gabz(0, 6.6, -3, 10, 6, 17); s(-6.4, -1, 3.2, 3.8, 14.6, 3.8, 0); lathe(-6.4, 3.2, [(2.8, 13.6), (.05, 23)], 1, 4, False); s(-6.4, 13.4, 3.2, 4.2, .4, 4.2, 3); v(-6.4, 23, 3.2, .06, 1.5, 6, 6); b(-6.4, 23.9, 3.2, .8, .1, .1, 6)
    c((0, 7.6, 5.4), (0, 7.6, 5.62), 1.9, m=3, n=20); c((0, 7.6, 5.5), (0, 7.6, 5.7), 1.6, m=2, n=20); [b(0, 7.6, 5.72, 3.1, .1, .06, 3, rz=a) for a in (0, .785, 1.57, 2.36)]; b(0, 1.5, 5.6, 2.6, 3.6, .3, 3); b(0, 1.4, 5.72, 1.9, 3.2, .3, 4); poly([[(e * 1.35, 3.3, q) for e in (-1, 1)] + [(0, 5, q)] for q in (5.4, 5.76)], 3); [s(0, -.6 + i * .2, 6.6 - i * .35, 4 - i * .1, .25, .5, 8) for i in range(4)]
    for e in (-1, 1): wins([-9.4, -6.4, -3.4, -.4, 2.6], [3.6], 5, 1.1, 3.2, e); [s(e * 5.25, -1, z, .6, 5.6, .7, 7) for z in (-10.9, -7.9, -4.9, -1.9, 1.1, 4.1)]
    [b(-6.4, 11.4, 3.2 + e * 1.92, 1.2, 2.2, .1, 6) for e in (-1, 1)]; [b(-6.4 + e * 1.92, 11.4, 3.2, .1, 2.2, 1.2, 6) for e in (-1, 1)]; wins([-6.4], [6.4], 5.12, .8, 2)
def firehouse():
    s(0, -1, 0, 11, 9.4, 13, 0); b(0, 8.6, 0, 11.4, .5, 13.4, 3); b(0, 4.3, 6.55, 11, .3, .2, 3); s(-3.8, 8.4, -4, 3, 6, 3, 0); b(-3.8, 14.5, -4, 3.4, .4, 3.4, 3)
    for x in (-2.7, 2.7): b(x, 1.9, 6.5, 4.4, 4.2, .2, 3); b(x, 1.75, 6.56, 3.9, 3.7, .2, 4); [b(x, .5 + i * .9, 6.68, 3.8, .05, .03, 3) for i in range(4)]; [b(x + d, 2.7, 6.68, .8, .6, .04, 2) for d in (-1.3, 0, 1.3)]
    wins([-4, -2, 2, 4], [6.4], 6.5, 1.1, 1.9); b(0, 6.4, 6.6, 1.6, 2, .1, 3); b(0, 6.9, 6.66, 1.0, 1.0, .06, 4); [wins([-4, -1, 2, 4.6], [2.4, 6.4], 5.5, 1.1, 1.8, e) for e in (-1, 1)]; v(4.7, 8.6, 5.8, .05, 4.4, 6, 6); b(5.5, 12.4, 5.8, 1.5, .9, .04, 4)
def school():
    s(0, -1, -2, 26, 13, 12, 0); s(0, -1, 5, 9, 14, 4, 0); b(0, 12.2, -2, 26.4, .5, 12.4, 3); b(0, 13.2, 5, 9.4, .5, 4.4, 3); b(0, .6, -2, 26.3, 1.2, 12.3, 7)
    wins([-11.4, -9.2, -7, 7, 9.2, 11.4], [3, 6.8, 10.3], 4, 1.5, 2.3); wins([-2.8, 0, 2.8], [7.2, 10.6], 7, 1.6, 2.3); [s(x, .6, 7.6, .5, 4.4, .5, 3) for x in (-2.6, -.9, .9, 2.6)]; b(0, 5.2, 7.5, 6.6, .7, 1.4, 3); b(0, 2.2, 7.05, 2.4, 3.2, .1, 4); [s(0, -.4 + i * .22, 9.6 - i * .4, 7, .25, .5, 8) for i in range(5)]; [wins([-6, -3.6, -1.2, 1.4], [3, 6.8, 10.3], 13, 1.4, 2.3, e) for e in (-1, 1)]; v(0, 13.6, 5, .07, 5, 6, 6); b(.9, 17.8, 5, 1.7, 1, .04, 4)
def station85():  # a gas station: canopy, two islands, a shop
    s(0, -.4, -9, 13, 4.4, 7, 0); b(0, 4.1, -9, 13.5, .6, 7.5, 4); b(0, 1.7, -5.45, 11, 2.8, .1, 2); [b(x, 1.7, -5.4, .1, 2.8, .1, 3) for x in (-5.5, -3.3, -1.1, 1.1, 3.3, 5.5)]; b(0, 5.6, 3, 15, .8, 9, 3); b(0, 5.6, 3, 15.1, .3, 9.1, 4); b(0, 5.17, 3, 13, .05, 7, 2)
    for x in (-3.6, 3.6): s(x, 0, 3, 1.1, .2, 6, 8); [s(x, .2, z, .4, 5, .4, 3) for z in (.8, 5.2)]
def strip():  # a small suburban strip of shops
    s(0, -.6, -2, 30, 5.2, 11, 0); b(0, 5.0, 3.2, 30.4, 1.6, 1.6, 3); b(0, 4.1, 4.4, 30.4, .2, 3, 1); [s(-14.6 + i * 5.84, 0, 5.6, .36, 4.1, .36, 3) for i in range(6)]; b(0, 4.75, -2, 30.4, .3, 11.4, 1)
    for i in range(5): x = -12 + i * 6; b(x, 1.7, 3.55, 5, 2.8, .1, 3); b(x - .7, 1.7, 3.6, 3.2, 2.5, .1, 2); b(x + 1.8, 1.5, 3.6, 1.1, 2.6, .1, 2); s(x, -.05, 5, 5.9, .15, 3, 8)
def deck():  # a parking garage
    for i in range(5): y = i * 3; b(0, y + .1, 0, 24, .3, 18, 8); [b(0, y + .75, e * 9, 24, 1, .25, 0) for e in (-1, 1)]; [b(e * 12, y + .75, 0, .25, 1, 18, 0) for e in (-1, 1)]
    [s(x, -1, z, .7, 13.4, .7, 8) for x in (-11.6, -6, 0, 6, 11.6) for z in (-8.6, 0, 8.6)]; s(-10.4, -1, 7.6, 3.4, 17, 3.4, 5); b(-10.4, 14, 9.35, 1.6, 2.6, .1, 2); b(3, 1.7, 9.2, 7, 2.6, .1, 6)
def loftb():  # a mill with a saw-tooth roof
    s(0, -1, 0, 26, 10.4, 15, 0); [poly([[(x, 9.3, -6.5 + i * 4.3), (x, 11.9, -6.3 + i * 4.3), (x, 9.3, -2.6 + i * 4.3)] for x in (-12.8, 12.8)], 1) for i in range(3)]; [b(0, 10.5, -6.45 + i * 4.3, 24.6, 1.8, .06, 2, rx=.08) for i in range(3)]; wins([-11 + i * 3.14 for i in range(8)], [2.6, 6.6], 7.5, 2.1, 2.5); [wins([-5, -1.7, 1.7, 5], [2.6, 6.6], 13, 2.1, 2.5, e) for e in (-1, 1)]; v(10.6, 0, -5.4, 1.2, 21, 5, 12, .8); b(0, 9.35, 7.6, 26.2, .3, .3, 7); b(-11, 1.4, 7.62, 2.8, 3, .1, 4)
def tank85():  # a rooftop style water tower on legs
    [c((x * 2.7, 0, z * 2.7), (x * 1.9, 13, z * 1.9), .16, m=6, n=7) for x in (-1, 1) for z in (-1, 1)]; [ring(0, y, 0, 3.4 - y * .06, .07, 6, 4, a0=.785, a1=.785 + math.tau) for y in (4.2, 8.6)]; [c((x * 2.6, .6, z * 2.6), (z * 2.2, 8.4, -x * 2.2), .05, m=6, n=5) for x, z in ((1, 1), (-1, 1), (-1, -1), (1, -1))]; lathe(0, 0, [(.7, 11.6), (3.3, 13.2), (3.5, 17.4), (3.3, 17.9), (.2, 20.2)], 0, 16); v(0, 0, 0, .35, 12, 6, 8); ring(0, 13.3, 0, 3.9, .05, 6, 18); ring(0, 14.2, 0, 3.9, .04, 6, 18)
# ---------------------------------------------------------------- for your house
def bookcase():
    s(0, 0, -.12, 1.3, 2.05, .04, WOOD); [s(e * .64, 0, .02, .04, 2.05, .3, WOOD) for e in (-1, 1)]; [b(0, y, .02, 1.28, .04, .3, WOOD) for y in (.04, .45, .86, 1.27, 1.68, 2.04)]; k = 0
    for y in (.06, .47, .88, 1.29, 1.7):
        x = -.58
        while x < .5: w = .035 + (k * 37 % 5) * .008; h = .22 + (k * 53 % 7) * .016; s(x, y, .0, w, h, .2, (RED, BLUE, GRN, STR, WHT, BLK, ORG, GREY)[k * 7 % 8]); x += w + .008; k += 1; x += .16 if k % 13 == 0 else 0
def piano(): s(0, 0, -.16, 1.5, 1.28, .34, BLK, bev=.02); b(0, .72, .16, 1.46, .1, .36, BLK); b(0, .785, .2, 1.32, .02, .2, WHT); [b(-.62 + i * .054, .8, .16, .022, .02, .12, BLK) for i in range(24) if i % 7 not in (2, 6)]; b(0, 1.02, .03, .7, .3, .03, WOOD, rx=-.2); b(0, 1.04, .05, .5, .24, .01, WHT, rx=-.2); [s(x, 0, .28, .08, .68, .08, BLK) for x in (-.66, .66)]; s(0, .42, .78, .8, .08, .34, RED, bev=.03); [s(x, 0, z, .04, .42, .04, BLK) for x in (-.34, .34) for z in (.66, .9)]
def pool(): s(0, .62, 0, 1.4, .22, 2.6, WOOD, bev=.03); b(0, .845, 0, 1.2, .02, 2.4, GRN); [b(e * .64, .87, 0, .13, .07, 2.6, WOOD) for e in (-1, 1)]; [b(0, .87, e * 1.24, 1.4, .07, .13, WOOD) for e in (-1, 1)]; [v(x, .86, z, .07, .05, BLK, 9) for x in (-.6, .6) for z in (-1.2, 0, 1.2)]; [s(x, 0, z, .14, .62, .14, WOOD) for x in (-.52, .52) for z in (-1.1, 1.1)]; [o(-.12 + (i % 4) * .075 - (i // 4) * .0, .885, -.75 + (i // 4) * .07, .034, .034, .034, (RED, YEL, BLUE, ORG, GRN, PINK, BLK, WHT)[i % 8], 7, 5) for i in range(10)]; o(.1, .885, .7, .034, .034, .034, WHT, 7, 5); c((-.3, .9, 1.4), (.06, .92, .8), .012, .006, STR, 6)
def desk(): b(0, .74, 0, 1.6, .05, .7, WOOD); [s(e * .74, 0, 0, .05, .74, .66, MET) for e in (-1, 1)]; [b(x, 1.14, -.2, .62, .38, .03, BLK, ry=-x * .4) for x in (-.36, .36)]; [b(x * .985, 1.14, -.18, .56, .32, .02, LIT, ry=-x * .4) for x in (-.36, .36)]; [v(x, .76, -.22, .03, .22, MET, 6) for x in (-.36, .36)]; b(0, .78, .12, .5, .03, .17, BLK); b(.42, .78, .12, .07, .03, .11, RED); s(.56, 0, -.06, .24, .5, .5, BLK); b(.56, .25, .2, .03, .42, .01, PINK); v(0, .06, .62, .28, .04, BLK, 10); v(0, .1, .62, .035, .36, MET, 6); s(0, .44, .62, .5, .1, .5, RED, bev=.04); s(0, .54, .88, .5, .78, .1, BLK, bev=.04); b(0, .95, .82, .26, .5, .06, RED)
def jukebox(): poly([[(x * .42, 0, z) for x in (1, -1)] + [(-.42, 1.0, z)] + [(math.cos(a) * .42, 1.0 + math.sin(a) * .5, z) for a in [math.pi * (1 - i / 10) for i in range(1, 10)]] + [(.42, 1.0, z)] for z in (-.24, .24)], WOOD); ring(0, 1.0, .25, .36, .045, ORG, 12, 'z', 0, math.pi); [c((e * .36, .12, .25), (e * .36, 1.0, .25), .045, m=ORG) for e in (-1, 1)]; ring(0, 1.0, .26, .28, .03, PINK, 12, 'z', 0, math.pi); b(0, 1.08, .245, .5, .4, .02, LIT); b(0, .78, .27, .56, .12, .06, WHT); b(0, .4, .25, .5, .5, .02, YEL); [b(-.2 + i * .1, .4, .265, .03, .46, .01, BLK) for i in range(5)]
def recorder(): s(0, 0, 0, 1.25, .5, .42, WOOD, bev=.02); [b(-.4 + i * .055, .25, .19, .012, .38, .06, (RED, BLUE, WHT, BLK, YEL, GRN)[i % 6]) for i in range(15)]; s(0, .5, 0, .46, .1, .36, BLK); v(-.05, .6, 0, .15, .015, MET, 18); v(-.05, .612, 0, .05, .006, RED, 12); c((.15, .64, -.1), (.02, .63, .06), .008, m=GREY, n=5); [s(e * .44, .5, 0, .26, .46, .28, WOOD, bev=.01) for e in (-1, 1)]; [(c((e * .44, .62, .14), (e * .44, .62, .15), .09, m=BLK, n=14), c((e * .44, .82, .14), (e * .44, .82, .15), .045, m=BLK, n=10)) for e in (-1, 1)]
def weights(): b(0, .46, 0, .34, .1, 1.2, BLK, bev=.02); [s(0, 0, z, .5, .42, .06, GREY) for z in (-.45, .45)]; [v(e * .5, 0, -.45, .03, 1.1, GREY, 6) for e in (-1, 1)]; c((-.95, 1.08, -.42), (.95, 1.08, -.42), .018, m=GREY, n=7); [c((e * (.7 + i * .06), 1.08, -.42), (e * (.74 + i * .06), 1.08, -.42), .24 - i * .05, m=(BLK, RED, BLK)[i], n=16) for e in (-1, 1) for i in range(3)]
def catree(): s(0, 0, 0, .7, .06, .6, STR); v(-.18, .06, -.1, .06, 1.5, STR, 9); v(.2, .06, .1, .06, .8, STR, 9); s(.2, .86, .1, .4, .05, .36, STR); s(-.18, .6, -.1, .42, .36, .38, STR, bev=.03); c((-.18, .78, .08), (-.18, .78, .1), .11, m=BLK, n=12); s(-.18, 1.56, -.1, .42, .05, .38, STR); [s(-.18 + e * .19, 1.6, -.1, .05, .1, .38, STR) for e in (-1, 1)]; c((.34, .86, .24), (.34, .6, .24), .005, m=GREY, n=4); o(.34, .57, .24, .035, .035, .035, PINK, 6, 5); o(-.18, 1.7, -.08, .13, .1, .17, GREY, 9, 6); o(-.18, 1.8, .06, .07, .065, .07, GREY, 8, 6); [c((-.18 + e * .04, 1.84, .06), (-.18 + e * .05, 1.9, .06), .02, .002, GREY, 4) for e in (-1, 1)]
def telescope(): [c((0, 1.02, 0), (math.sin(a) * .42, 0, math.cos(a) * .42), .02, m=WOOD, n=6) for a in (0, 2.09, 4.19)]; c((0, 1.0, -.38), (0, 1.36, .5), .06, .075, WHT, 12); c((0, 1.36, .5), (0, 1.39, .56), .09, .09, BLK, 12); c((0, .98, -.42), (0, 1.06, -.46), .025, m=BLK); v(0, 1.0, 0, .05, .12, MET, 8)
def trainset():
    s(0, .72, 0, 1.9, .08, 1.2, WOOD); [s(x, 0, z, .07, .72, .07, WOOD) for x in (-.86, .86) for z in (-.52, .52)]; b(0, .805, 0, 1.8, .02, 1.1, GRN)
    P = [(math.cos(a) * .72 + .04 * math.cos(2 * a), math.sin(a) * .4) for a in [i * math.tau / 28 for i in range(28)]]
    for i in range(28): (x, z), (x2, z2) = P[i], P[(i + 1) % 28]; c((x, .826, z), (x2, .826, z2), .018, m=BLK, n=4)
    for i, m in ((3, BLUE), (5, GREY), (7, GREY)): (x, z), (x2, z2) = P[i], P[i + 1]; b((x + x2) / 2, .87, (z + z2) / 2, .17, .075, .06, m, ry=math.atan2(-(z2 - z), x2 - x))
    [s(x, .81, z, .13, h, .12, m) for x, z, h, m in ((-.2, -.05, .3, WHT), (.0, -.12, .42, BLUE), (.16, .02, .22, RED), (-.38, .05, .14, STR), (.32, -.08, .17, ORG))]; [o(x, .87, z, .05, .06, .05, GRN, 6, 5) for x, z in ((-.05, .14), (.12, .17), (-.3, .18), (.8, .45), (-.82, -.42), (.78, -.42))]
def dining(): v(0, .72, 0, .62, .05, WOOD, 20); lathe(0, 0, [(.3, 0), (.08, .1), (.07, .6), (.2, .72)], WOOD, 12); [(s(math.sin(a) * .82, .42, math.cos(a) * .82, .42, .05, .42, WOOD, ry=a), b(math.sin(a) * 1.02, .76, math.cos(a) * 1.02, .42, .56, .04, WOOD, ry=a), [c((math.sin(a) * .82 + dx, .42, math.cos(a) * .82 + dz), (math.sin(a) * .82 + dx, 0, math.cos(a) * .82 + dz), .018, m=WOOD, n=5) for dx in (-.15, .15) for dz in (-.15, .15)]) for a in (0, 1.571, 3.142, 4.712)]; v(0, .77, 0, .13, .05, WHT, 12, .17); [o(math.cos(a) * .06, .84, math.sin(a) * .06, .045, .045, .045, m, 7, 5) for a, m in ((0, ORG), (2, RED), (4, YEL))]
def drums(): c((0, .32, -.2), (0, .32, .2), .32, m=RED, n=18); c((0, .32, .2), (0, .32, .21), .29, m=WHT, n=18); [(v(x, .58, z, r, .2, RED, 14), v(x, .78, z, r + .01, .02, WHT, 14)) for x, z, r in ((-.2, -.1, .15), (.2, -.1, .16))]; v(.55, .3, -.45, .2, .34, RED, 14); v(.55, .64, -.45, .21, .02, WHT, 14); v(-.5, .52, -.5, .17, .13, GREY, 14); v(-.5, .65, -.5, .175, .02, WHT, 14); [c((x, 0, z), (x, h, z), .012, m=GREY, n=5) for x, z, h in ((-.62, -.05, 1.15), (.7, .0, 1.25), (-.85, -.45, .85))]; [v(x, h, z, .22, .012, YEL, 16) for x, z, h in ((-.62, -.05, 1.15), (.7, .0, 1.25), (-.85, -.45, .85), (-.85, -.45, .88))]; v(0, .42, -.85, .17, .08, BLK, 12); v(0, 0, -.85, .03, .42, GREY, 6)
def bell85(): lathe(0, 0, [(.46, .3), (.44, .36), (.36, .5), (.27, .78), (.24, .96), (.14, 1.06), (.05, 1.1)], STR, 20); b(.18, .52, .36, .015, .42, .06, BLK, rz=.12, ry=.45); s(0, 1.08, 0, 1.3, .2, .2, WOOD, bev=.03); [s(e * .6, 0, 0, .1, 1.3, .24, WOOD) for e in (-1, 1)]; s(0, 0, 0, 1.5, .06, .6, WOOD); v(0, .2, 0, .05, .14, MET, 8)
def barset(): s(0, 0, 0, 1.6, 1.05, .45, WOOD, bev=.02); s(0, 1.05, .03, 1.75, .06, .6, BLK); [v(-.5 + i * .13, 1.11, -.05, .035, .22 + (i % 3) * .04, (GRN, STR, RED, WHT, ORG)[i % 5], 8) for i in range(8)]; [(v(x, .7, .72, .17, .06, RED, 12), v(x, 0, .72, .03, .7, GREY, 6), v(x, 0, .72, .17, .02, GREY, 12)) for x in (-.45, .45)]; b(0, .55, .23, 1.3, .7, .02, STR)
def tallclock(): s(0, 0, 0, .5, .4, .34, WOOD, bev=.02); s(0, .4, 0, .36, 1.05, .26, WOOD); s(0, 1.45, 0, .5, .52, .34, WOOD, bev=.02); poly([[(-.26, 1.97, z), (0, 2.16, z), (.26, 1.97, z)] for z in (-.17, .18)], WOOD); c((0, 1.71, .17), (0, 1.71, .185), .18, m=WHT, n=20); c((0, 1.71, .185), (0, 1.82, .19), .01, m=BLK, n=4); c((0, 1.71, .185), (.08, 1.68, .19), .01, m=BLK, n=4); b(0, .95, .135, .22, .8, .01, BLK); c((0, 1.2, .145), (.04, .72, .145), .006, m=YEL, n=4); c((.04, .7, .14), (.04, .7, .15), .06, m=YEL, n=12)
def neonbird(): s(0, 0, 0, .9, .05, .3, WOOD); [v(e * .4, .05, 0, .02, .5, MET, 6) for e in (-1, 1)]; P = [(-.5, 1.1), (-.25, 1.2), (0, 1.0), (.25, 1.25), (.52, 1.32), (.3, 1.08), (.42, .95), (.15, .9), (.1, .7), (-.05, .86), (-.3, .86), (-.5, 1.1)]; [c((*p, .0), (*q, .0), .022, m=LIT, n=6) for p, q in zip(P, P[1:])]; b(0, .95, -.05, 1.2, .8, .02, BLK)
# ---------------------------------------------------------------- inside the landmarks
def column():  # marble, one unit tall, thick .075: the game stretches it
    lathe(0, 0, [(.088, 0), (.088, .02), (.076, .035), (.07, .05), (.066, .5), (.06, .87), (.062, .885), (.085, .955), (.092, .97)], WHT, 18); b(0, .985, 0, .19, .03, .19, WHT); [o(math.cos(a) * .075, .925, math.sin(a) * .075, .02, .03, .02, YEL if i % 2 else WHT, 6, 4) for i, a in enumerate([i * math.tau / 12 for i in range(12)])]
def chandelier(): v(0, 0, 0, .02, 1.4, YEL, 6); lathe(0, 0, [(.04, -.5), (.16, -.35), (.07, -.1), (.12, 0)], YEL, 12); [ring(0, y, 0, R, .03, YEL, 20) for y, R in ((-.3, .9), (.05, .55))]; [(v(math.cos(a) * R, y, math.sin(a) * R, .025, .14, WHT, 6), o(math.cos(a) * R, y + .2, math.sin(a) * R, .05, .08, .05, LIT, 7, 5), c((0, y - .06, 0), (math.cos(a) * R, y, math.sin(a) * R), .015, m=YEL, n=4)) for R, y, n in ((.9, -.3, 12), (.55, .05, 8)) for a in [i * math.tau / n for i in range(n)]]
def eagle():  # the store's bronze eagle on its granite block
    s(0, 0, 0, 1.7, 1.15, 1.5, GREY, bev=.04); y = 1.15; m = STR; o(0, y + 1.0, 0, .36, .62, .42, m, 12, 9); [poly([[(e * .28, y + 1.45, .1), (e * .3, y + .35, -.05), (e * .26, y + .3, -.55), (e * .24, y + 1.2, -.42)], [(e * .5, y + 1.35, .06), (e * .52, y + .3, -.12), (e * .4, y + .22, -.62), (e * .4, y + 1.1, -.44)]], m) for e in (-1, 1)]; [b(e * .44, y + .5 + i * .16, -.18 - i * .02, .16, .05, .66, m, rx=.5) for e in (-1, 1) for i in range(6)]
    c((0, y + 1.45, .06), (0, y + 1.85, .2), .24, .17, m); o(0, y + 1.96, .24, .17, .18, .21, m); poly([[(e * .05, y + 1.98, .4) for e in (-1, 1)] + [(0, y + 1.9, .4)], [(e * .02, y + 1.9, .6) for e in (-1, 1)] + [(0, y + 1.8, .58)]], YEL); [o(e * .12, y + 2.02, .36, .025, .025, .025, BLK, 6, 4) for e in (-1, 1)]; [c((e * .17, y + .5, .1), (e * .18, y + .06, .18), .11, .06, m) for e in (-1, 1)]; [c((e * .18 + d, y + .06, .18), (e * .18 + d * 1.8, y + .02, .36), .035, .012, m, 6) for e in (-1, 1) for d in (-.05, 0, .05)]; poly([[(-.2, y + .5, -.4), (.2, y + .5, -.4), (.2, y + .42, -.4), (-.2, y + .42, -.4)], [(-.28, y + .04, -.85), (.28, y + .04, -.85), (.28, y, -.8), (-.28, y, -.8)]], m)
def organ():  # a gilded case of pipes, 8 wide
    s(0, 0, -.5, 8.4, 1.5, 1.0, WOOD, bev=.04); b(0, 1.6, -.4, 8.8, .3, 1.3, YEL)
    for i in range(33): x = -4 + i * .25; h = 2.2 + 2.6 * abs(math.cos(i / 32 * math.pi * 2)) ** .8 + (1.2 if 12 < i < 20 else 0); v(x, 1.75, -.25 + .1 * math.cos(i * .39), .1, h, YEL, 9); lathe(x, -.25 + .1 * math.cos(i * .39), [(.02, 1.75), (.1, 2.05)], YEL, 9); b(x, 2.15, -.13 + .1 * math.cos(i * .39), .1, .07, .02, BLK)
    [(s(x, 1.75, -.35, .34, 5.6, .5, WHT), o(x, 7.5, -.3, .22, .22, .22, YEL)) for x in (-4.3, -1.4, 1.4, 4.3)]; b(0, 7.2, -.35, 3.2, .3, .7, YEL)
def angel():  # a winged figure lifting a fallen man, in dark bronze, on black granite
    s(0, 0, 0, 2.2, 1.4, 1.6, BLK, bev=.03); y = 1.4; m = MET; man(0, y, -.1, 4.4, m, ((-.13, .52, .13), (.13, .52, .13)), robe=True)
    for e in (-1, 1): poly([[(e * .25, y + 3.6, -.35), (e * .3, y + 1.6, -.4), (e * .3, y + 1.6, -.5), (e * .25, y + 3.6, -.48)], [(e * .75, y + 5.2, -.5), (e * .62, y + 1.0, -.45), (e * .62, y + 1.0, -.55), (e * .75, y + 5.2, -.6)], [(e * .95, y + 7.4, -.55), (e * .8, y + 1.6, -.5), (e * .8, y + 1.6, -.58), (e * .95, y + 7.4, -.62)]], m)
    lathe(0, .52, [(.2, y + 1.55), (.26, y + 2.2), (.32, y + 2.7), (.14, y + 2.9)], m, 10); o(.08, y + 3.08, .6, .17, .22, .2, m); [c((e * .14, y + 1.6, .52), (e * .16, y + .3, .62), .15, .09, m, 8) for e in (-1, 1)]; [c((e * .3, y + 2.65, .52), (e * .42, y + 1.5, .7), .09, .06, m, 8) for e in (-1, 1)]
def franklin():  # the seated Franklin, white marble
    s(0, 0, 0, 3.0, 1.5, 3.2, GREY, bev=.05); s(0, 1.5, -.35, 1.8, 1.35, 1.5, WHT, bev=.05); s(0, 2.8, -.95, 1.8, 1.7, .35, WHT, bev=.05); [s(e * .9, 1.5, -.2, .3, 2.05, 1.7, WHT, bev=.05) for e in (-1, 1)]; man(0, 1.55, -.2, 4.3, WHT, ((-.2, .46, .14), (.2, .46, .14)), seated=1); o(0, 4.78, -.3, .29, .22, .28, WHT); [o(e * .22, 4.55, -.32, .12, .3, .18, WHT) for e in (-1, 1)]
def diana():  # the archer on one toe: a gilded figure in a short tunic
    v(0, 0, 0, .55, .9, GREY, 16, .5); o(0, 1.05, 0, .22, .22, .22, YEL); m = YEL; y = 1.2; c((0, y + 1.85, 0), (.04, y + .95, .06), .15, .1, m); c((.04, y + .95, .06), (0, y + .02, 0), .1, .05, m); c((0, y + 1.85, 0), (-.06, y + 1.1, -.45), .15, .1, m); c((-.06, y + 1.1, -.45), (-.06, y + .75, -1.15), .09, .05, m); lathe(0, 0, [(.34, y + 1.55), (.24, y + 1.95), (.2, y + 2.25), (.26, y + 2.65), (.2, y + 2.85), (.08, y + 2.95)], m, 12); o(0, y + 3.18, .02, .13, .17, .15, m); o(0, y + 3.28, -.12, .09, .09, .09, m); c((.2, y + 2.78, 0), (.12, y + 2.78, .95), .075, .045, m); c((-.2, y + 2.78, 0), (-.5, y + 2.85, -.2), .075, .06, m); c((-.5, y + 2.85, -.2), (-.02, y + 2.82, .1), .06, .045, m); ring(.12, y + 2.78, .55, .95, .025, m, 12, 'x', -.95, .95); c((-.02, y + 2.82, .05), (.12, y + 2.78, 1.4), .014, m=m, n=5)
def heart():  # the giant heart, 2 wide: chambers, the big vessels, and veins over it
    o(0, .95, 0, .92, .98, .74, RED, 20, 14); o(-.42, 1.55, .1, .52, .5, .5, RED, 16, 10); o(.45, 1.6, 0, .5, .46, .5, RED, 16, 10); o(.12, .35, .1, .6, .5, .5, RED, 14, 10); c((-.1, 1.7, .1), (-.15, 2.5, 0), .24, .22, RED, 14); ring(.1, 2.45, 0, .27, .2, RED, 8, 'z', 0, math.pi); c((.37, 2.45, 0), (.4, 1.7, -.3), .2, .2, RED, 12); c((.1, 1.7, .32), (.5, 2.25, .28), .2, .17, BLUE, 12); c((-.55, 1.6, -.1), (-.6, 2.6, -.1), .18, .17, BLUE, 12); c((-.5, .9, -.3), (-.55, -.05, -.35), .17, .17, BLUE, 12)
    for a in (-.9, -.3, .35, 1.0): P = [(math.sin(a + t * .35) * .9 * math.sin(.5 + t * 1.9) + .02, 1.75 - t * 1.45, .12 + math.cos(a + t * .35) * .72 * math.sin(.55 + t * 1.75)) for t in [i / 7 for i in range(8)]]; [c(p, q, .028, .022, BLUE if a > 0 else 8, 5) for p, q in zip(P, P[1:])]
def waitbench(): [s(x, 0, 0, .1, .95, 1.3, WOOD, bev=.02) for x in (-1.6, 1.6)]; s(0, .2, 0, 3.2, .75, .08, WOOD); [s(0, .4, e * .32, 3.2, .07, .56, WOOD, bev=.02) for e in (-1, 1)]; [s(0, 0, e * .1, 3.1, .4, .1, WOOD) for e in (-1, 1)]; b(0, 1.0, 0, 3.4, .08, .24, WOOD)
def infodesk(): lathe(0, 0, [(1.7, 0), (1.7, 1.0), (1.85, 1.02), (1.85, 1.1), (1.35, 1.1)], STR, 8, False); v(0, 0, 0, .3, 2.6, YEL, 8); [c((0, 2.9, z), (0, 2.9, z * 1.35), .42, m=WHT, n=20) for z in (-.18, .18)]; c((0, 2.9, -.2), (0, 2.9, .2), .46, m=YEL, n=20); [c((0, 2.9, .25), p, .018, m=BLK, n=4) for p in ((0, 3.22, .26), (.2, 2.8, .26))]
def stall():  # a market stall: counter with a glass case, posts and a sign board the game letters
    s(0, 0, 0, 3.6, .85, .9, WHT); s(0, .85, .1, 3.6, .5, .66, 13); s(0, 1.35, .05, 3.7, .05, .8, GREY); [s(e * 1.78, 0, -1.4, .1, 3.2, .1, MET) for e in (-1, 1)]; [s(e * 1.78, 0, .4, .1, 3.2, .1, MET) for e in (-1, 1)]; b(0, 2.95, .45, 3.7, .6, .08, 0); s(0, 0, -1.45, 3.6, 2.6, .1, WHT); b(0, 1.8, -1.38, 3.3, .06, .3, WOOD); b(0, .35, .46, 3.6, .3, .02, 0); [c((x, 3.1, .1), (x, 2.55, .1), .01, m=BLK, n=4) for x in (-1, 0, 1)]; [lathe(x, .1, [(.16, 2.45), (.03, 2.6)], MET, 10) for x in (-1, 0, 1)]; [o(x, 2.44, .1, .06, .05, .06, LIT, 7, 5) for x in (-1, 0, 1)]
def fillmeat(): [b(-1.45 + i * .42, .92, .1 + (j - .5) * .28, .3, .09, .2, (RED, PINK, RED, 13)[(i + j) % 4] if (i + j) % 4 != 3 else WHT, bev=.03) for i in range(8) for j in range(2)]; [c((-1.3 + i * .37, 2.35, -1.3), (-1.3 + i * .37, 1.95, -1.3), .05, .06, (RED, WOOD)[i % 2], 8) for i in range(8)]
def fillfruit(): [o(-1.55 + i * .24, .95 + (j % 2) * .05, -.05 + j * .17, .085, .085, .085, (RED, ORG, GRN, YEL, 13, PINK)[i // 3 % 6] if i // 3 % 6 != 4 else GRN, 7, 5) for i in range(14) for j in range(3)]
def fillsweet(): [(v(-1.5 + i * .33, .87, .12, .11, .03, WHT, 10), o(-1.5 + i * .33, .95, .12, .09, .06, .09, (PINK, WOOD, WHT, YEL)[i % 4], 8, 5)) for i in range(10)]; [v(-1.4 + i * .25, 1.84, -1.36, .08, .26, (PINK, RED, YEL, GRN, BLUE, ORG)[i % 6], 9) for i in range(12)]
def fillbread(): [o(-1.5 + (i % 10) * .33, .93 + (i // 10) * .09, .02 + (i // 10) * .1, .15, .07, .08, (STR, WOOD)[i % 3 == 0], 8, 5) for i in range(18)]; [c((-1.4 + i * .3, 1.86, -1.3), (-1.36 + i * .3, 2.25, -1.36), .05, .04, STR, 7) for i in range(10)]
def pig(): s(0, 0, 0, 1.2, .3, .7, GREY); o(0, .82, 0, .3, .32, .56, YEL, 14, 9); o(0, .98, .55, .2, .2, .2, YEL, 10, 7); c((0, .95, .7), (0, .94, .82), .1, .1, YEL, 10); [c((x, .7, z), (x, .3, z), .09, .07, YEL, 8) for x in (-.18, .18) for z in (-.34, .34)]; [poly([[(e * .1, 1.12, .5), (e * .2, 1.1, .5), (e * .16, 1.1, .42)], [(e * .14, 1.3, .6), (e * .19, 1.28, .6), (e * .17, 1.27, .57)]], YEL) for e in (-1, 1)]; ring(0, .9, -.58, .06, .02, YEL, 8, 'x')
def stool(): v(0, .7, 0, .18, .07, RED, 14); v(0, 0, 0, .03, .7, GREY, 7); v(0, 0, 0, .19, .02, GREY, 14); ring(0, .28, 0, .15, .012, GREY, 12)
def booth(): [(s(0, 0, e * .95, 1.5, .44, .55, WOOD), s(0, .44, e * .92, 1.46, .1, .5, RED, bev=.03), s(0, .44, e * 1.17, 1.5, .85, .12, WOOD), s(0, .56, e * 1.09, 1.4, .6, .08, RED, bev=.03)) for e in (-1, 1)]; b(0, .74, 0, 1.35, .05, .8, WOOD); s(0, 0, 0, .14, .72, .14, WOOD); [s(x, .765, 0, .05, .16, .05, m) for x, m in ((-.55, RED), (-.47, YEL))]
def barback(): s(0, 0, 0, 5, .95, .5, WOOD); b(0, .98, .04, 5.1, .06, .6, WOOD); s(0, 1.0, -.2, 5, 2.4, .1, WOOD); b(0, 2.0, -.13, 3.4, 1.7, .02, 13); [s(x, 1.0, -.05, .16, 2.5, .3, WOOD) for x in (-2.45, -1.75, 1.75, 2.45)]; b(0, 3.5, -.05, 5.2, .22, .5, WOOD); [b(0, y, -.05, 4.7, .04, .24, WOOD) for y in (1.36, 1.78)]; [v(-2.2 + i * .15, (1.38 if i % 2 else 1.8) if abs(-2.2 + i * .15) < 5 else 0, -.04, .036, .2 + (i % 4) * .025, (GRN, STR, WHT, RED, ORG, BLUE)[i * 5 % 6], 7) for i in range(30)]
def bar(): s(0, 0, 0, 1, 1.02, .6, WOOD); b(0, 1.06, .05, 1.0, .07, .82, WOOD); b(0, .55, .31, .8, .6, .02, STR); c((-.5, .18, .42), (.5, .18, .42), .025, m=YEL, n=7)
def taps(): v(0, 0, 0, .05, .3, YEL, 9); c((-.42, .34, 0), (.42, .34, 0), .05, m=YEL); [(c((-.35 + i * .14, .34, .04), (-.35 + i * .14, .26, .13), .014, m=YEL, n=6), v(-.35 + i * .14, .39, 0, .02, .2, (GRN, RED, WHT, BLUE, ORG, BLK)[i], 7, .03)) for i in range(6)]
def grill85(): s(0, 0, 0, 2.6, .8, .85, GREY, bev=.02); b(0, .83, 0, 2.5, .05, .78, BLK); [b(-.9 + i * .3, .88, -.05 + (i % 2) * .16, .26, .05, .2, WOOD, ry=i * .6) for i in range(5)]; [o(.65 + math.cos(i * 1.7) * .22, .87, math.sin(i * 2.3) * .2, .05, .015, .035, WHT, 5, 4) for i in range(16)]; s(0, 1.9, -.2, 2.8, .6, 1.0, GREY); s(0, .86, -.4, 2.6, 1.1, .05, GREY); [c((-1.0 + i * .5, .7, .43), (-1.0 + i * .5, .7, .47), .04, m=RED, n=8) for i in range(5)]
def dais():  # the speaker's desk and tall chair
    s(0, 0, 0, 3.2, .3, 2.4, WOOD); s(0, .3, .6, 1.7, .76, .7, GRN); b(0, 1.08, .6, 1.8, .05, .8, GRN); b(-.2, 1.13, .6, .5, .05, .35, WHT); s(.45, 1.1, .55, .3, .06, .16, GREY); [v(.38 + i * .1, 1.14, .55, .03, .08, GREY, 8) for i in range(3)]; c((.45, 1.2, .55), (.62, 1.5, .5), .008, .02, WHT, 5); s(0, .3, -.4, .75, .5, .6, WOOD); s(0, .3, -.68, .75, 1.75, .1, WOOD); poly([[(-.38, 2.05, z), (-.2, 2.25, z), (.2, 2.25, z), (.38, 2.05, z)] for z in (-.73, -.63)], WOOD); c((0, 2.1, -.62), (0, 2.1, -.6), .11, m=YEL, n=12); [b(math.cos(a) * .17, 2.1 + math.sin(a) * .17, -.61, .1, .015, .01, YEL, rz=a) for a in (.3, .9, 1.57, 2.24, 2.84)]; [s(e * .36, .8, -.38, .07, .28, .56, WOOD) for e in (-1, 1)]
def table76():  # a green-covered table with its Windsor chairs
    s(0, .02, 0, 1.7, .74, .8, GRN); b(0, .77, 0, 1.74, .03, .84, GRN); [b(x, .79, z, .26, .012, .18, WHT, ry=r) for x, z, r in ((-.45, .1, .2), (.2, -.1, -.3), (.5, .14, .5))]; v(-.1, .78, .15, .035, .2, YEL, 7); v(-.1, .98, .15, .012, .12, WHT, 6); c((.0, .8, -.15), (.1, 1.05, -.2), .004, .014, WHT, 4); [(v(x, .43, -.75, .22, .04, WOOD, 12), [c((x + math.cos(a) * .1, .43, -.75 + math.sin(a) * .1), (x + math.cos(a) * .2, 0, -.75 + math.sin(a) * .2), .015, m=WOOD, n=5) for a in (.785, 2.36, 3.93, 5.5)], [c((x + math.cos(a) * .2, .45, -.75 + math.sin(a) * .2), (x + math.cos(a) * .24, .95, -.78 + math.sin(a) * .26), .01, m=WOOD, n=4) for a in (3.5, 3.9, 4.3, 4.71, 5.1, 5.5, 5.9)], ring(x, .96, -.79, .25, .018, WOOD, 8, 'y', 3.3, 6.1)) for x in (-.42, .42)]
def celldoor(): [c((-.5 + i * .125, 0, 0), (-.5 + i * .125, 2.0, 0), .022, m=MET, n=6) for i in range(9)]; [b(0, y, 0, 1.08, .06, .05, MET) for y in (.1, .8, 1.3, 1.95)]; b(.42, 1.05, .03, .16, .24, .08, MET)
def cot(): s(0, .36, 0, .8, .1, 1.9, GREY); s(0, .3, 0, .84, .05, 1.96, MET); [s(x, 0, z, .05, .7 if z < 0 else .5, .05, MET) for x in (-.4, .4) for z in (-.95, .95)]; s(0, .46, -.68, .6, .1, .36, WHT, bev=.03); s(0, .455, .3, .84, .04, 1.2, WOOD)
def capone():  # his furnished cell: desk with a lamp, a radio, a rug's worth of comfort
    s(0, 0, 0, 1.2, .74, .55, WOOD, bev=.02); b(0, .76, 0, 1.3, .05, .62, WOOD); v(-.4, .78, 0, .07, .03, YEL, 10); v(-.4, .8, 0, .015, .3, YEL, 6); lathe(-.4, 0, [(.16, 1.08), (.1, 1.28)], LIT, 12); poly([[(-.18 + .35, .785, z), (.18 + .3, .785, z), (.18 + .3, 1.05, z), (.12 + .3, 1.17, z), (-.12 + .33, 1.17, z), (-.18 + .35, 1.05, z)] for z in (-.12, .1)], WOOD); c((.32, 1.02, .1), (.32, 1.02, .12), .08, m=STR, n=12); s(.0, .43, .62, .5, .06, .5, RED, bev=.03); s(0, .47, .86, .5, .55, .06, WOOD); [s(x, 0, z, .05, .43, .05, WOOD) for x in (-.2, .2) for z in (.42, .84)]
def escalator():  # climbs 5 over 9
    n = 22; [b(0, .1 + i * 5 / n, 4.5 - i * 9 / n, 1.0, .24, .44, MET) for i in range(n + 1)]; [poly([[(e * .56 + d, -.1, 5.2), (e * .56 + d, .9, 5.2), (e * .56 + d, 1.0, 4.4), (e * .56 + d, 6.0, -4.6), (e * .56 + d, 5.9, -5.4), (e * .56 + d, 4.9, -5.4), (e * .56 + d, 4.6, -4.6)] for d in (-.03, .03)], GREY) for e in (-1, 1)]; [(c((e * .56, 1.02, 4.4), (e * .56, 6.02, -4.6), .06, m=BLK, n=6), c((e * .56, 1.02, 4.4), (e * .56, .92, 5.2), .06, m=BLK, n=6), c((e * .56, 6.02, -4.6), (e * .56, 5.92, -5.4), .06, m=BLK, n=6)) for e in (-1, 1)]; [b(0, y, z, 1.2, .08, .9, GREY) for y, z in ((.02, 5.2), (5.0, -5.3))]
def storefront():  # a shop in a mall, 6 wide, the game letters it
    s(-2.95, 0, 0, .3, 4, .5, WHT); s(2.95, 0, 0, .3, 4, .5, WHT); b(0, 3.55, .05, 5.7, .9, .5, 0); [b(e * 1.9, 1.5, .1, 1.9, 3, .06, 13) for e in (-1, 1)]; [b(e * .95, 1.5, .1, .06, 3, .1, GREY) for e in (-1, 1)]; s(0, 0, -3, 5.8, 4, .1, WHT); [s(e * 2.95, 0, -1.5, .1, 4, 3, WHT) for e in (-1, 1)]; b(0, .02, -1.5, 5.8, .04, 3, WOOD); b(0, 3.98, -1.5, 5.8, .04, 3, WHT); b(0, 3.9, -1.4, 4, .06, .3, LIT)
def mannequin(m=RED): man(0, .12, 0, 1.75, WHT); v(0, 0, 0, .25, .06, MET, 12); lathe(0, 0, [(.21, .95), (.19, 1.15), (.25, 1.45), (.19, 1.57), (.1, 1.6)], m, 12); [c((e * .235, 1.5, 0), (e * .31, 1.2, .0), .085, .07, m, 8) for e in (-1, 1)]
def rack(): c((-.7, 1.35, 0), (.7, 1.35, 0), .018, m=GREY, n=6); [c((e * .7, 0, 0), (e * .7, 1.35, 0), .018, m=GREY, n=6) for e in (-1, 1)]; [c((e * .7, .03, -.25), (e * .7, .03, .25), .018, m=GREY, n=5) for e in (-1, 1)]; [b(-.6 + i * .092, .95, 0, .04, .72, .42, (RED, BLK, BLUE, WHT, GRN, PINK, STR)[i * 3 % 7]) for i in range(14)]
def palm(): v(0, 0, 0, .5, .6, GREY, 14, .6); v(0, .56, 0, .52, .05, BLK, 14); c((0, .6, 0), (.12, 2.6, .05), .08, .06, WOOD, 8); [[c(p, q, .05 * (1 - i / 5), .05 * (1 - (i + 1) / 5), GRN, 4) or b((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, .34 * (1 - i / 6), .012, .24, GRN, ry=-a) for i, (p, q) in enumerate(zip(P, P[1:]))] for a, P in [(a, [(.12 + math.cos(a) * t * 1.35, 2.6 + .5 * math.sin(t * 2.3) - t * t * .75, .05 + math.sin(a) * t * 1.35) for t in [i / 5 for i in range(6)]]) for a in [i * math.tau / 9 for i in range(9)]]]
def fountain85(): lathe(0, 0, [(2.6, 0), (2.6, .5), (2.4, .55), (2.4, .3), (.5, .28)], WHT, 24); v(0, .3, 0, 2.38, .08, BLUE, 24); lathe(0, 0, [(.35, .3), (.2, .6), (.2, 1.4), (1.1, 1.75), (1.15, 1.85), (1.0, 1.82), (.15, 1.7)], WHT, 18); v(0, 1.72, 0, .98, .05, BLUE, 18); v(0, 1.7, 0, .06, .9, WHT, 8, .02)
def penn():  # William Penn, hat and all, holding out his hand
    v(0, 0, 0, 1.5, .5, GREY, 16); m = GREY; man(0, .5, 0, 7.4, m, ((-.2, .47, .06), (.27, .56, .22)), hat=1); lathe(0, 0, [(1.25, 1.9), (1.0, 3.2), (.98, 4.4), (1.05, 5.6)], m, 14); b(-1.35, 3.4, .5, .5, 1.1, .1, m, rz=.1); o(0, 7.05, -.12, .52, .46, .42, m); s(-.75, .5, -.55, .6, 1.5, .5, m)
def flipboard(): s(0, 0, 0, 5.4, .24, .9, MET); [s(x, .2, 0, .24, 2.4, .3, MET) for x in (-2, 2)]; s(0, 2.4, 0, 6.6, 2.6, .5, BLK, bev=.03); b(0, 3.7, .26, 6.2, 2.2, .02, MET)
def desk85(): s(0, 0, 0, 2.2, .78, 1.0, WOOD, bev=.02); b(0, .8, 0, 2.4, .06, 1.15, WOOD); b(0, .835, .05, .9, .01, .6, GRN); [s(e * .62, .05, .51, .6, .68, .03, WOOD) for e in (-1, 1)]; v(.85, .83, -.2, .09, .03, YEL, 10); v(.85, .86, -.2, .015, .3, YEL, 6); c((.72, 1.2, -.2), (.98, 1.2, -.2), .07, m=GRN); s(-.7, .83, .1, .34, .06, .26, RED); s(0, .45, -.95, .62, .1, .6, RED, bev=.04); s(0, .5, -1.24, .62, .95, .12, RED, bev=.05); v(0, 0, -.95, .05, .45, MET, 6)
def velvet(): [(v(x, 0, 0, .16, .03, YEL, 12), v(x, 0, 0, .025, .95, YEL, 8), o(x, .98, 0, .05, .05, .05, YEL, 8, 5)) for x in (-.9, .9)]; P = [(-.9 + i * .225, .88 - .26 * (1 - ((i - 4) / 4) ** 2), 0) for i in range(9)]; [c(p, q, .03, m=RED, n=6) for p, q in zip(P, P[1:])]
def frame(): b(0, 0, 0, 1.2, 1.5, .08, YEL); b(0, 0, .03, 1.0, 1.3, .06, 0)
def armor(): v(0, 0, 0, .4, .2, WOOD, 14); m = GREY; [c((e * .11, .95, 0), (e * .13, .2, 0), .09, .07, m) for e in (-1, 1)]; [o(e * .12, .6, .02, .085, .07, .09, m, 8, 5) for e in (-1, 1)]; [o(e * .13, .25, .07, .06, .05, .14, m, 8, 5) for e in (-1, 1)]; lathe(0, 0, [(.24, .85), (.17, 1.1), (.23, 1.4), (.17, 1.58), (.07, 1.62)], m, 14); o(0, 1.76, 0, .115, .15, .13, m, 12, 8); b(0, 1.77, .11, .16, .02, .06, BLK); [o(e * .26, 1.5, 0, .1, .1, .11, m, 9, 6) for e in (-1, 1)]; [c((e * .28, 1.48, 0), (e * .33, 1.0, .1), .06, .05, m) for e in (-1, 1)]; c((.36, .2, .16), (.36, 2.5, .16), .018, m=WOOD, n=6); poly([[(.36, 2.5, .13), (.36, 2.5, .19), (.5, 2.36, .16)], [(.36, 2.8, .16), (.361, 2.8, .16), (.362, 2.79, .16)]], m)

STREET = dict(news=news, hydrant=hydrant, dumpster=dumpster, bench=bench, bigbelly=bigbelly, planter=planter, pretzel=pretzelcart, foodcart=foodcart, kiosk=kiosk, dock=dock, drum=drum85, barrier=barrier, cafe=cafe85, scope=scope, cannon=cannon, horseman=horseman, container=container, spreader=spreader, crane=crane, pump=pump, scaffold=scaffold, bucket=bucket, tent=tent85, tailgate=tailgate, teerack=teerack, crates=crates, handtruck=handtruck, shelter=shelter85)
HOME = dict(books=bookcase, piano=piano, pool=pool, desk=desk, juke=jukebox, vinyl=recorder, weights=weights, catree=catree, scope2=telescope, trains=trainset, dining=dining, drums=drums, bell=bell85, bar=barset, clock=tallclock, neon=neonbird)
INSIDE = dict(column=column, chandelier=chandelier, eagle=eagle, organ=organ, angel=angel, franklin=franklin, diana=diana, heart=heart, waitbench=waitbench, infodesk=infodesk, stall=stall, meat=fillmeat, fruit=fillfruit, sweet=fillsweet, bread=fillbread, pig=pig, stool=stool, booth=booth, barback=barback, barrun=bar, taps=taps, grill=grill85, dais=dais, table76=table76, celldoor=celldoor, cot=cot, capone=capone, escalator=escalator, storefront=storefront, mannequin=mannequin, rack=rack, palm=palm, fountain=fountain85, penn=penn, board=flipboard, mdesk=desk85, velvet=velvet, frame=frame, armor=armor)
BUILD = dict(church=church, firehouse=firehouse, school=school, gas=station85, strip=strip, deck=deck, loft=loftb, tank=tank85)
FRONT = dict(bay=bay, mansard=mansard, cornice=cornice, turret=turret, porch=porch)

def make(f, *a):
    global bm
    bm = bmesh.new(); f(*a); bm.normal_update(); return bm
def build():
    global bm
    mi = lambda c_, f: f.material_index
    def sv(n, f, *a, flat=False): bm_ = make(f, *a); ob = obj_from_bm(bm_, n); Mesh().add(ob, mi, flat=flat).save(n); return ob
    for k, f in STREET.items(): sv('q_' + k, f)
    for i in range(4): sv(f'q_dog{i}', dog, i); sv(f'q_scrap{i}', scrapbits, i)
    for k, f in HOME.items(): sv('f_' + k, f)
    for k, f in INSIDE.items(): sv('i_' + k, f)
    if HQ[0]: HQ[0] = 2
    for k in range(11, 16): sv(f'house{k}', house, k, flat=True); sv(f'house{k}b', house, k, True, flat=True)
    if HQ[0]: HQ[0] = 1
    for k, f in FRONT.items(): sv('r_' + k, f, False); sv('r_' + k + 'b', f, True)
    for k, f in BUILD.items(): sv('b_' + k, f)
