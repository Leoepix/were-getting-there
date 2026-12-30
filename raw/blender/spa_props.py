"""spa_props.py - the furniture of the med spa, all of it past its best. Each prop stands on z = 0 and faces -y (the game turns that to +z)."""
from sculpt import *
import bmesh
from mathutils.bvhtree import BVHTree
R = np.random.default_rng(5); ST, DK, PV, WD, RU = '#aab2b4', '#2a3033', '#e3ded2', '#8a6a52', '#7a4526'

class Prop:
    def __init__(s): s.L = []
    def add(s, v, n, i, c, g=0): s.L.append(dict(v=np.asarray(v, np.float32), n=np.asarray(n, np.float32), i=np.asarray(i), c=np.broadcast_to(hexc(c) if isinstance(c, str) else c, (len(v), 3)).astype(np.float32), g=np.full(len(v), g, np.float32), w=np.ones((len(v), 1), np.float32)))
    def bm(s, bm, c, g=0, sharp=.7):
        bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.normal_update(); v, n, I = [], [], []
        for f in bm.faces:
            for l in f.loops:
                m = Vector((0, 0, 0))
                for q in l.vert.link_faces:
                    if q.normal.dot(f.normal) > sharp: m += q.normal * q.calc_area()
                v.append(l.vert.co[:]); n.append(m.normalized()[:])
            I.append((len(v) - 3, len(v) - 2, len(v) - 1))
        bm.free(); s.add(v, n, I, c, g); return s
    def box(s, c, r, col, b=.012, rot=(0, 0, 0), g=0, seg=2):
        """middle, half sizes"""
        bm = bmesh.new(); M = Matrix.Translation(c) @ Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Diagonal((*[q * 2 for q in r], 1)); bmesh.ops.create_cube(bm, size=1, matrix=M); b = min(b, min(r) * .8)
        if b > .001: bmesh.ops.bevel(bm, geom=bm.edges[:], offset=b, segments=seg, affect='EDGES', profile=.5)
        return s.bm(bm, col, g, .8)
    def turn(s, a, b, prof, col, seg=22, g=0): q = Bits(['x']); q.turn(a, b, prof, col, 'x', seg, g); o = q.out(); s.add(o['v'], o['n'], o['i'], o['c'], g); return s
    def cyl(s, a, b, r, col, seg=20, g=0, r1=None):
        r1 = r if r1 is None else r1; L = float(np.linalg.norm(A(*b) - A(*a))); q = min(.2, .006 / L); return s.turn(a, b, [(0, 0), (r * .9, 0), (r, q), (r1, 1 - q), (r1 * .9, 1), (0, 1)], col, seg, g)
    def pipe(s, pts, r, col, seg=8, n=0):
        P = [A(*p) for p in pts]
        if n: # a smooth line through the points
            Q = [P[0]] + P + [P[-1]]; o = []
            for i in range(1, len(Q) - 2):
                for t in np.linspace(0, 1, n, endpoint=False): a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
            P = o + [P[-1]]
        for a, b in zip(P, P[1:]): s.turn(a, b, [(r, -.02), (r, 1.02)], col, seg)
        return s
    def ball(s, c, r, col, seg=18, rings=12, g=0): q = Bits(['x']); q.ball(c, r, col, 'x', seg, rings, g); o = q.out(); s.add(o['v'], o['n'], o['i'], o['c'], g); return s
    def soft(s, S, vox, tris, disp=None, paint=None): m = S.build('soft', vox, tris, disp, paint, tau=.03, ctau=.004); s.L.append({k: m[k] for k in 'vnicwg'}); s.L[-1]['ao'] = 1; return s
    def out(s, dirt=.35, rays=20):
        M = join(s.L); T = BVHTree.FromPolygons([Vector(q) for q in M['v']], [tuple(map(int, q)) for q in M['i']]); D = norm(R.normal(size=(rays, 3))).astype(np.float32); ao = np.ones(len(M['v']))
        for k, (v, n) in enumerate(zip(M['v'], M['n'])):
            h = 0; o = Vector(v + n * .004)
            for d in D:
                d = d if d @ n > 0 else -d; q = T.ray_cast(o, Vector(d), .5); t = q[3] if q[3] is not None else (o.z / -d[2] if d[2] < -.05 and o.z / -d[2] < .5 else None)
                if t is not None: h += 1 - t / .5
            ao[k] = 1 - .85 * h / rays
        gl = M['g'] > 0; ao = np.where(gl, 1, ao); f = fbm(M['v'], 5) ; c = M['c'] * ao[:, None]; low = sstep(.5, 0, M['v'][:, 2]); t = np.clip(sstep(.05, .5, f + .25 * low) * dirt + low * dirt * .35, 0, .8) * ~gl; M['c'] = np.clip(mix(c, c * hexc('#a08050') * .8 + hexc('#0c0804'), t), 0, 1); return M
VIN = '#d99aa6'
def wear(v, n, c, ao):
    c = c * (.93 + .09 * fbm(v, 30))[:, None]; c = mix(c, hexc('#8a5a4a'), sstep(.22, .5, fbm(v, 6)) * .55); crack = np.abs(fbm(v, 14, 3)); c = mix(c, hexc('#3a2620'), (crack < .025) * .7); return mix(c, hexc('#6a1a18'), sstep(.36, .52, fbm(v + 9, 5)) * .8)
tuft = lambda v, n: .0025 * fbm(v, 16)
def chair():
    P = Prop(); S = Sculpt(['x']); a = -.62
    S.bx('x', VIN, (0, -.08, .62), (.29, .32, .07), e=.05, k=.02).bx('x', VIN, (0, .5, .86), (.27, .38, .065), e=.05, k=.02, rot=(.72, 0, 0)).bx('x', VIN, (0, -.66, .5), (.25, .3, .055), e=.045, k=.02, rot=(.42, 0, 0)).bx('x', '#c98794', (0, .83, 1.19), (.15, .1, .055), e=.045, k=.01, rot=(.72, 0, 0))
    for s in (-1, 1): S.bx('x', '#c98794', (s * .37, .02, .8), (.05, .27, .035), e=.03, k=.01)
    P.soft(S, .0125, 5200, tuft, wear)
    for s in (-1, 1): P.box((s * .37, .02, .74), (.022, .2, .025), ST); P.pipe([(s * .37, .12, .73), (s * .33, .14, .56), (s * .2, .1, .5)], .018, ST, 8, 5); P.box((s * .372, -.12, .845), (.052, .02, .006), '#4a3a30', .003)
    P.box((0, 0, .5), (.24, .36, .035), DK).cyl((0, .02, .06), (0, .02, .48), .075, ST, 24).cyl((0, .02, .2), (0, .02, .36), .1, DK, 24).box((0, .02, .035), (.3, .42, .035), PV, .025); P.box((.2, -.4, .07), (.06, .05, .02), DK, .008)
    return P.out()
def lamp():
    P = Prop()
    for i in range(5): a = i / 5 * math.tau; P.box((.2 * math.cos(a), .2 * math.sin(a), .07), (.2, .022, .018), ST, .008, (0, 0, a)); P.cyl((.39 * math.cos(a) - .012, .39 * math.sin(a), .03), (.39 * math.cos(a) + .012, .39 * math.sin(a), .03), .03, DK, 14)
    P.cyl((0, 0, .06), (0, 0, 1.75), .024, ST).cyl((0, 0, .06), (0, 0, .2), .05, PV).cyl((0, 0, 1.15), (0, 0, 1.22), .038, DK).pipe([(0, 0, 1.74), (0, -.1, 1.94), (0, -.4, 2.02), (0, -.62, 1.92)], .02, ST, 10, 6).ball((0, 0, 1.74), .036, DK)
    c, d = A(0, -.66, 1.86), norm(A(0, -.32, -1)[None])[0]; P.turn(c, c + d * .13, [(0, 0), (.1, .02), (.22, .4), (.27, .85), (.262, 1), (0, .94)], PV, 32); u = A(1, 0, 0); w = np.cross(d, u)
    for i in range(7): a = i / 6 * math.tau; r = 0 if i == 6 else .155; q = c + d * .118 + (u * math.cos(a) + w * math.sin(a)) * r; P.cyl(q, q + d * .016, .055, '#fff6d8' if i not in (2, 4) else '#6a675a', 18, 2.2 if i not in (2, 4) else 0)
    P.cyl(c + d * .13, c + d * .22, .014, PV); return P.out(.25)
def trolley():
    P = Prop()
    for x in (-.27, .27):
        for y in (-.19, .19): P.cyl((x, y, .06), (x, y, .9), .012, ST, 10); P.cyl((x - .01, y, .03), (x + .01, y, .03), .03, DK, 14)
    for z in (.3, .82):
        P.box((0, 0, z), (.29, .21, .006), ST, .002)
        for s in (-1, 1): P.box((0, s * .205, z + .025), (.29, .004, .022), ST, .002); P.box((s * .285, 0, z + .025), (.004, .2, .022), ST, .002)
    P.pipe([(.29, -.17, .9), (.36, -.12, .92), (.36, .12, .92), (.29, .17, .9)], .01, ST, 8, 5)
    P.turn((-.12, -.04, .83), (-.12, -.04, .88), [(0, .1), (.05, .1), (.075, 1), (.08, 1), (.055, 0), (0, 0)], ST); P.ball((-.12, -.04, .85), (.05, .05, .014), '#7a1a1c')
    for i, (c, h) in enumerate((('#7a4a1e', .12), ('#e8e4d8', .16), ('#5a8a86', .1), ('#7a4a1e', .09), ('#c86a86', .13))): x, y = .04 + (i % 3) * .085, -.09 + (i // 3) * .13; P.turn((x, y, .826), (x, y, .826 + h), [(0, 0), (.03, 0), (.031, .7), (.015, .82), (.015, .9), (.02, .9), (.02, 1), (0, 1)], c, 16)
    for i in range(6): a = R.uniform(-.5, .5); x, y = -.2 + i * .045, .12 + R.uniform(-.03, .03); P.cyl((x, y, .84), (x + math.sin(a) * .1, y + math.cos(a) * .06, .84), .009, '#dfe8e6', 10); P.cyl((x, y, .84), (x - math.sin(a) * .05, y - math.cos(a) * .04, .84), .002, ST, 6)
    P.box((0, .02, .345), (.16, .12, .04), '#dcd6c4', .01).box((.02, .0, .41), (.13, .1, .025), '#9fb8b4', .02, (0, .1, .3)); return P.out()
def laser():
    P = Prop(); P.box((0, 0, .52), (.23, .26, .42), PV, .05).box((0, -.262, .4), (.17, .006, .22), '#b9b4a8', .004).box((0, -.2, 1.02), (.2, .12, .13), PV, .035, (.5, 0, 0)).box((0, -.292, 1.075), (.155, .004, .09), '#38f0c0', .002, (.5, 0, 0), 1.1).box((0, 0, .07), (.26, .3, .04), DK, .02)
    for i in range(6): P.box((0, -.27, .26 + i * .04), (.13, .004, .008), DK, .002)
    for x in (-.2, .2):
        for y in (-.22, .22): P.cyl((x - .015, y, .035), (x + .015, y, .035), .035, DK, 14)
    P.pipe([(.22, .02, .8), (.42, -.02, .95), (.46, -.1, .5), (.38, -.2, .2), (.34, -.26, .62), (.3, -.24, .9)], .021, '#3a4346', 10, 8).turn((.3, -.24, .88), (.28, -.33, 1.08), [(0, 0), (.028, 0), (.03, .4), (.022, .6), (.036, .85), (.036, 1), (0, 1)], '#d9d4c8').ball((.279, -.334, 1.085), .02, '#ff3a5a', g=1.6); P.box((-.12, -.268, .72), (.05, .006, .03), '#d8b030', .003).cyl((.1, -.26, .72), (.1, -.29, .72), .028, '#c8262e', 16); return P.out()
def tan():
    P = Prop(); W = 1.05
    for up in (0, 1):
        S = Sculpt(['x']); C = PV if not up else '#d8b8b4'
        if not up: S.bx('x', C, (0, 0, .42), (W, .4, .16), e=.12, k=.03).ell('x', C, (0, 0, .62), (W * .93, .33, .16), k=.02, sub=True)
        else: S.bx('x', C, (0, .3, 1.2), (W, .42, .13), e=.12, k=.03, rot=(-.75, 0, 0)).ell('x', C, (0, .16, 1.08), (W * .93, .36, .16), k=.02, rot=(-.75, 0, 0), sub=True)
        P.soft(S, .017, 3600, None, lambda v, n, c, ao: c)
    for i in range(7): y = -.22 + i * .073; P.cyl((-.86, y, .5 + abs(i - 3) * .012), (.86, y, .5 + abs(i - 3) * .012), .021, '#7a5cff' if i not in (1, 5) else '#4a4660', 10, 1.5 if i not in (1, 5) else 0)
    for i in range(6): t = -.24 + i * .095; y, z = .2 + t * math.cos(.75) + .04, 1.13 - t * math.sin(.75) + .035; P.cyl((-.86, y, z), (.86, y, z), .021, '#7a5cff' if i != 2 else '#4a4660', 10, 1.5 if i != 2 else 0)
    for s in (-1, 1): P.box((s * .8, .02, .14), (.07, .34, .14), DK, .02).box((s * .98, .36, .8), (.03, .05, .42), ST, .01, (-.12, 0, 0))
    return P.out()
def locker():
    P = Prop(); C = '#6f8f8a'; P.box((0, .24, 1.0), (.5, .012, .95), C, .004).box((0, 0, 1.94), (.5, .25, .015), C, .005).box((0, 0, .06), (.5, .25, .06), DK, .005)
    for x in (-.5, 0, .5): P.box((x, 0, 1.0), (.012, .25, .94), C, .004)
    for k, (x, a) in enumerate(((-.25, 0), (.25, .0))):
        P.box((x, -.25, 1.02), (.232, .012, .9), '#7d9d97', .006).box((x + .17, -.268, 1.0), (.012, .012, .07), ST, .005); P.box((x, -.264, 1.32), (.05, .003, .03), PV, .002)
        for i in range(6): P.box((x, -.266, 1.62 + i * .035), (.14, .006, .006), DK, .002, (.5, 0, 0)); P.box((x, -.266, .3 + i * .035), (.14, .006, .006), DK, .002, (.5, 0, 0))
    return P.out(.6)
def desk():
    P = Prop(); n = 14
    for i in range(n):
        a = (i + .5) / n * 2.2 - 1.1; x, y = math.sin(a) * 1.75, 1.05 - math.cos(a) * 1.35; t = math.atan2(1.35 * math.sin(a), 1.75 * math.cos(a)); P.box((x, y, .52), (.148, .04, .5), '#efd9d6' if i % 2 else '#e4c6c4', .015, (0, 0, t)); P.box((x, y - .0, 1.05), (.16, .13, .02), '#d8d2c8', .012, (0, 0, t)); P.box((x, y + .22, .74), (.14, .24, .015), WD, .008, (0, 0, t)); P.box((x * 1.005, y - .045, .12), (.15, .006, .03), '#c9a24a', .003, (0, 0, t))
    P.box((.45, .15, .9), (.2, .02, .14), DK, .012, (.12, 0, .3)).box((.45, .2, .79), (.05, .05, .03), DK).box((-.5, .1, 1.09), (.09, .06, .02), '#c8ccd0', .01).ball((-.5, .1, 1.115), (.05, .05, .035), '#c9a24a'); P.box((.05, -.2, 1.075), (.1, .13, .006), '#f1ece0', .002, (0, 0, .3)).box((-.02, -.17, 1.085), (.1, .13, .005), '#e8e2d4', .002, (0, 0, -.2)); return P.out(.45)
def sofa():
    P = Prop(); S = Sculpt(['x']); C = '#c9b2c8'; S.bx('x', C, (0, 0, .38), (.38, .36, .1), e=.07, k=.03).bx('x', C, (0, .33, .7), (.38, .1, .33), e=.09, k=.04, rot=(-.14, 0, 0))
    for s in (-1, 1): S.bx('x', C, (s * .42, 0, .48), (.08, .36, .19), e=.07, k=.03)
    P.soft(S, .0135, 4200, tuft, wear)
    for x in (-.36, .36):
        for y in (-.28, .28): P.cyl((x, y, 0), (x * .95, y * .95, .29), .016, '#c9a24a', 10, r1=.024)
    return P.out()
def iv():
    P = Prop()
    for i in range(5): a = i / 5 * math.tau; P.pipe([(0, 0, .1), (.28 * math.cos(a), .28 * math.sin(a), .05)], .012, ST, 8); P.ball((.28 * math.cos(a), .28 * math.sin(a), .025), .024, DK, 10, 8)
    P.cyl((0, 0, .08), (0, 0, 1.95), .013, ST, 12).pipe([(-.16, 0, 1.98), (-.14, 0, 1.92), (0, 0, 1.95), (.14, 0, 1.92), (.16, 0, 1.98)], .008, ST, 8, 4)
    for x, c, g in ((-.14, '#b8f060', .35), (.14, '#e6c8b0', 0)): S = Sculpt(['x']); S.bx('x', c, (x, 0, 1.75), (.065, .022, .11), e=.02, k=.02).cap('x', c, (x, 0, 1.64), (x, 0, 1.6), .016, .01, k=.02); P.soft(S, .007, 700, None, lambda v, n, c, ao: c); P.L[-1]['g'][:] = g; P.box((x, -.026, 1.76), (.045, .002, .05), '#f4f0e4', .001)
    P.pipe([(-.14, 0, 1.6), (-.1, -.1, 1.2), (-.05, -.16, .7), (.1, -.2, .3), (.2, -.24, .03), (.34, -.3, .012)], .0055, '#c8e8a0', 6, 6); return P.out(.2)
def bust():
    P = Prop(); S = Sculpt(['x']); C = '#e9dccb'; S.at = A(0, 0, 1.18); S.ell('x', C, (0, .01, .38), (.078, .097, .115), k=.02).ell('x', C, (0, -.025, .32), (.062, .065, .085), k=.04).cap('x', C, (0, .02, .1), (0, .012, .3), .056, .05, k=.03).ell('x', C, (0, .01, .06), (.2, .1, .075), k=.06).cap('x', C, (0, -.085, .36), (0, -.105, .33), .009, .011, k=.015).ell('x', '#c8465a', (0, -.1, .272), (.044, .03, .022), k=.01)
    for s in (-1, 1): S.ell('x', C, (s * .03, -.092, .365), (.021, .015, .012), k=.012, sub=True)
    def p(v, n, c, ao): q = v - A(0, 0, 1.18); m = ((np.abs(np.abs(q[:, 0]) - .045 - .3 * np.abs(q[:, 2] - .33)) < .003) | (np.abs(q[:, 2] - .42) < .003)) & (q[:, 1] < -.02) & (np.sin(q[:, 2] * 420 + q[:, 0] * 420) > -.2); return np.where(m[:, None], hexc('#4030a0'), c)
    P.soft(S, .0052, 5200, None, p); P.turn((0, 0, 0), (0, 0, 1.19), [(0, 0), (.17, 0), (.17, .03), (.06, .06), (.05, .9), (.13, .97), (.13, 1), (0, 1)], '#d8d2c8', 26); return P.out(.4)
def jars():
    P = Prop()
    for x in (-.62, .62): P.box((x, 0, 1.0), (.018, .16, 1.0), WD, .006)
    for k in range(5): P.box((0, 0, .12 + k * .44), (.62, .16, .014), WD, .005)
    P.box((0, .155, 1.0), (.62, .006, 1.0), '#5a4436', .002)
    for k in range(1, 4):
        for i in range(5):
            x = -.48 + i * .24 + R.uniform(-.03, .03); z = .134 + k * .44; h = R.uniform(.17, .24)
            if R.random() < .16: continue
            f = ('#9adf7a', '#d8e07a', '#7ad8c0')[(i + k) % 3]; P.turn((x, 0, z), (x, 0, z + h), [(0, 0), (.068, 0), (.07, .05), (.07, .85), (.055, .93)], f, 18, .16); P.cyl((x, 0, z + h * .93), (x, 0, z + h + .02), .06, ST, 18); q = z + h * .42; P.ball((x, -.045, q + .012), (.044, .036, .015), '#c8384e', 14, 8); P.ball((x, -.045, q - .012), (.04, .038, .018), '#d8506a', 14, 8)
    for i in range(7): P.box((-.45 + i * .15, 0, .134 + .08), (.055, .1, .08), ('#e8e2d4', '#d8a0a8', '#9fb8b4')[i % 3], .006, (0, 0, R.uniform(-.2, .2)))
    return P.out(.3)
def reta():
    P = Prop(); P.turn((0, 0, 0), (0, 0, .24), [(0, 0), (.017, 0), (.0185, .02), (.0185, .16), (.016, .17), (.016, .7), (.019, .71), (.019, .96), (.016, 1), (0, 1)], '#eef4f6', 24); P.turn((0, 0, .06), (0, 0, .165), [(.0168, 0), (.0168, 1)], '#3adcff', 24, 2.4); P.turn((0, 0, .24), (0, 0, .262), [(0, 0), (.012, 0), (.012, .85), (.009, 1), (0, 1)], '#1a78c8', 18, .6); P.turn((0, 0, -.022), (0, 0, 0), [(0, 0), (.007, 0), (.011, 1)], '#1a78c8', 16, .6); P.turn((0, 0, .175), (0, 0, .2), [(.0192, 0), (.0192, 1)], '#1a78c8', 24, .8); P.box((0, -.0187, .205), (.004, .001, .012), '#1a78c8', 0); return P.out(0)
def tank():
    P = Prop(); P.box((0, 0, .36), (.62, .22, .36), '#cfa8ac', .02).box((.0, -.221, .36), (.56, .004, .3), '#b88e94', .003).box((0, 0, 1.27), (.63, .23, .03), DK, .01).box((0, 0, .76), (.61, .21, .035), '#6a5a3a', .006); 
    for x in (-.61, .61):
        for y in (-.21, .21): P.box((x, y, 1.0), (.01, .01, .26), DK, .002)
    P.box((0, 0, .9), (.6, .2, .1), '#3f5a26', .01, g=.12)
    for i in range(9): x = R.uniform(-.5, .5); P.pipe([(x, R.uniform(-.1, .1), .95), (x + .04, 0, 1.03), (x - .03, .02, 1.1 + R.uniform(0, .06))], .006, '#5a7a2a', 6, 4)
    for x in (-.2, .25): P.ball((x, -.05, 1.0), (.055, .018, .028), '#d8a890', 14, 8); P.ball((x + .035, -.068, 1.005), .006, '#111111', 8, 6)
    return P.out(.5)
def sink():
    P = Prop(); P.box((0, .05, .42), (.7, .24, .4), '#a9bdb8', .01).box((0, .03, .85), (.73, .28, .03), '#e9e3d6', .015)
    for x in (-.46, 0, .46): P.box((x, -.195, .44), (.215, .01, .34), '#b9cbc6', .008); P.box((x + .15, -.212, .62), (.008, .008, .05), ST, .003)
    P.turn((0, 0, .885), (0, 0, .82), [(.22, 0), (.215, .1), (.17, .8), (0, 1)], '#c8c2b2', 26).pipe([(0, .2, .87), (0, .2, 1.08), (0, .08, 1.12), (0, .04, 1.05)], .014, ST, 10, 6); P.box((0, .285, 1.62), (.52, .012, .42), '#c9a24a', .008).box((0, .27, 1.62), (.48, .004, .38), '#8fa6a8', 0)
    for i in range(9): P.ball((-.3 + i * .075, .262, 2.07), .03, '#fff0c8' if i not in (1, 4, 5) else '#5a564a', 12, 8, 1.5 if i not in (1, 4, 5) else 0)
    for x, c in ((.4, '#d88aa0'), (.52, '#e8e2d4'), (-.45, '#5a8a86')): P.turn((x, .05, .88), (x, .05, 1.04), [(0, 0), (.032, 0), (.032, .7), (.012, .8), (.012, 1), (0, 1)], c, 14)
    return P.out(.5)
def drums():
    P = Prop()
    for x, y, c in ((-.33, 0, '#d8b030'), (.32, .06, '#5a8a86'), (.02, -.42, '#c8c2b2')):
        P.turn((x, y, 0), (x, y, .86), [(0, 0), (.27, 0), (.28, .02), (.28, .32), (.292, .335), (.28, .35), (.28, .65), (.292, .665), (.28, .68), (.28, .98), (.27, 1), (.25, .985), (0, .985)], c, 28); P.cyl((x + .1, y, .85), (x + .1, y, .9), .035, DK, 14); P.box((x, y - .281, .5), (.13, .006, .09), '#f1ece0', .003).box((x, y - .288, .53), (.1, .003, .025), '#c8262e', .001)
    P.pipe([(-.23, 0, .9), (-.2, 0, 1.2), (.1, -.1, 1.35), (.4, -.1, 1.1), (.42, .06, .9)], .022, '#a8c860', 10, 7).pipe([(.12, -.42, .9), (.3, -.5, 1.15), (.7, -.5, .9), (.8, -.6, .3), (.9, -.75, .025), (1.2, -.8, .025)], .022, '#a8c860', 10, 7); return P.out(.7)
def curtain():
    P = Prop(); n, m = 60, 10; v = np.array([((i / n - .5) * 1.9, .055 * math.sin(i / n * 44) * (.6 + .5 * j / m) + .02 * math.sin(i * .37 + j), 2.05 - 1.85 * j / m - .03 * math.sin(i * .21)) for j in range(m + 1) for i in range(n + 1)], np.float32).reshape(m + 1, n + 1, 3); d = np.cross(np.gradient(v, axis=1), np.gradient(v, axis=0)); d = norm(d); d = np.where(d[..., 1:2] > 0, -d, d); I = [q for j in range(m) for i in range(n) for a, b, c, e in [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i)] for q in ((a, c, b), (a, e, c))]; V = v.reshape(-1, 3); N = d.reshape(-1, 3); c = np.broadcast_to(hexc('#9fbfb6'), V.shape).copy(); c = mix(c, hexc('#7a1a1a'), sstep(.25, .45, fbm(V * A(1, 1, .4), 5)) * .8)
    P.add(V, N, I, c); P.add(V + A(0, .012, 0), -N, [q[::-1] for q in I], c); P.cyl((-1, 0, 2.09), (1, 0, 2.09), .013, ST, 10)
    for s in (-1, 1): P.cyl((s * 1, 0, 0), (s * 1, 0, 2.11), .017, ST, 12); P.box((s * 1, 0, .02), (.03, .26, .02), DK, .01)
    return P.out(.3)
def office():
    P = Prop(); P.box((0, 0, .75), (.8, .4, .022), WD, .01)
    for s in (-1, 1): P.box((s * .56, .02, .37), (.2, .34, .36), '#7a5c46', .01); [P.box((s * .56, -.335, .16 + k * .22), (.18, .01, .095), WD, .008) or P.box((s * .56, -.352, .16 + k * .22), (.05, .008, .008), '#c9a24a', .003) for k in range(3)]
    P.box((.35, .12, .98), (.24, .02, .16), DK, .015, (.1, 0, -.3)).box((.345, .099, .985), (.215, .003, .135), '#2ad0a0', .001, (.1, 0, -.3), .9).box((.35, .13, .79), (.08, .07, .02), DK).box((.3, -.14, .785), (.2, .07, .01), '#3a4043', .005, (0, 0, -.1))
    for i in range(7): P.box((-.45 + R.uniform(-.12, .12), R.uniform(-.2, .15), .78 + i * .007), (.105, .148, .003), ('#f1ece0', '#e6dcc4', '#f0d8dc')[i % 3], 0, (0, 0, R.uniform(-.6, .6)))
    P.cyl((-.08, .2, .775), (-.08, .2, .88), .04, '#e8c8cc', 18); return P.out(.45)
ALL = dict(chair=chair, lamp=lamp, trolley=trolley, laser=laser, tan=tan, locker=locker, desk=desk, sofa=sofa, iv=iv, bust=bust, jars=jars, reta=reta, tank=tank, sink=sink, drums=drums, curtain=curtain, office=office)
