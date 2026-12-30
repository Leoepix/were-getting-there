"""hq.py - the extra shapes the detailed models are built from. kit.HQ switches them on (buildhq.py does); the everyday builds never call any of this."""
import bmesh, math
from mathutils import Matrix, Vector

def turn(bm, M, prof, seg, mat, caps=(True, True), start=0.0):
    """a turned shape about M's z axis: [(radius, height)..]. A vertex always lies at the angle start"""
    R = [[bm.verts.new(M @ Vector((math.cos(start + i / seg * math.tau) * r, math.sin(start + i / seg * math.tau) * r, z))) for i in range(seg)] for r, z in prof]; new = [v for r in R for v in r]
    for a, b in zip(R, R[1:]):
        for i in range(seg): f = bm.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i])); f.material_index = mat; f.smooth = True
    for k, r in ((0, R[0][::-1]), (1, R[-1])):
        if caps[k]: f = bm.faces.new(r); f.material_index = mat
    return new

def along(a, b):
    a, b = Vector(a), Vector(b); return Matrix.Translation(a) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4(), (b - a).length

def capsule(bm, a, b, r0, r1, seg=8, mat=0):
    M, L = along(a, b); return turn(bm, M, [(r0 * .75, 0), (r0, r0 * .5), (r1, L - r1 * .5), (r1 * .7, L)], seg, mat)

def torus(bm, x, y, z, R, r, seg=20, n=6, mat=0, ky=1.0, tilt=0):
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Diagonal((1, ky, 1, 1)); V = [[bm.verts.new(M @ Vector(((R + math.cos(b) * r) * math.cos(a), (R + math.cos(b) * r) * math.sin(a), math.sin(b) * r))) for b in (j / n * math.tau for j in range(n))] for a in (i / seg * math.tau for i in range(seg))]; new = [v for r_ in V for v in r_]
    for i in range(seg):
        for j in range(n): f = bm.faces.new((V[i][j], V[(i + 1) % seg][j], V[(i + 1) % seg][(j + 1) % n], V[i][(j + 1) % n])); f.material_index = mat; f.smooth = True
    return new

# ---------------------------------------------------------------- car bodies
def pchip(x, y, q):
    """a smooth curve through the points that never overshoots them, so a bonnet stays flat where it was flat"""
    n = len(x); h = [x[i + 1] - x[i] for i in range(n - 1)]; d = [(y[i + 1] - y[i]) / h[i] for i in range(n - 1)]; m = [d[0]] + [0 if d[i - 1] * d[i] <= 0 else 3 * (h[i - 1] + h[i]) / ((2 * h[i] + h[i - 1]) / d[i - 1] + (h[i] + 2 * h[i - 1]) / d[i]) for i in range(1, n - 1)] + [d[-1]]
    k = next((i for i in range(n - 1) if q <= x[i + 1]), n - 2); t = (q - x[k]) / h[k]; return (1 + 2 * t) * (1 - t) ** 2 * y[k] + t * (1 - t) ** 2 * h[k] * m[k] + t * t * (3 - 2 * t) * y[k + 1] + t * t * (t - 1) * h[k] * m[k + 1]

def dense(rings, floor, step=.2, across=2):
    """more rings along a lofted car body and more points round each. floor: the edge that runs along the underside, left straight"""
    ys = [r[0][1] for r in rings]; Q = [ys[0]]
    for a, b in zip(ys, ys[1:]): k = max(1, min(6, round((b - a) / step))); Q += [a + (b - a) * j / k for j in range(1, k + 1)]
    n = len(rings[0]); R = []
    for q in Q:
        P = [(pchip(ys, [r[i][0] for r in rings], q), pchip(ys, [r[i][2] for r in rings], q)) for i in range(n)]; S = []
        for i in range(n):
            a, b, c, d = P[i - 1], P[i], P[(i + 1) % n], P[(i + 2) % n]; S.append((b[0], q, b[1])); k = 1 if i == floor else across + (1 if i == n - 1 else 0)
            for j in range(1, k):
                t = j / k; e_ = [.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3) for e in (0, 1)]; m = max(abs(b[0]), abs(c[0])); S.append((max(-m, min(m, e_[0])), q, e_[1]))
        R.append(S)
    return R

def roof(bm, a, b, mat=0, crown=.03, nx=8, ny=5):
    """the panel between the tops of two windows. a, b: (y, half width, height)"""
    V = []
    for j in range(ny + 1):
        t = j / ny; y = a[0] + (b[0] - a[0]) * t; w = a[1] + (b[1] - a[1]) * t; z = a[2] + (b[2] - a[2]) * t + .02 * math.sin(math.pi * t); V.append([bm.verts.new(((2 * i / nx - 1) * w, y, z + crown * (1 - abs(2 * i / nx - 1) ** 3))) for i in range(nx + 1)])
    for p, q in zip(V, V[1:]):
        for i in range(nx): f = bm.faces.new((p[i], p[i + 1], q[i + 1], q[i])); f.material_index = mat; f.smooth = True

def wheel(bm, s, y, wr, W, spokes=5):
    """tyre with shoulders and tread grooves, a dished rim, split spokes, hub and nuts. The two edges of the tread touch the ground at y = 0 in the game, which is how it finds the wheels"""
    x = s * (W + .014); M = Matrix.Translation((x, y, wr)) @ Matrix.Rotation(s * math.pi / 2, 4, 'Y'); seg = 24; a0 = 0.0
    for k in range(4):  # start the ring at the ground
        if (M @ Vector((math.cos(k * math.pi / 2), math.sin(k * math.pi / 2), 0))).z < wr - .9: a0 = k * math.pi / 2
    g = wr * .97; turn(bm, M, [(wr * .7, -.2), (wr * .95, -.2), (wr, -.17), (wr, .0), (wr * .95, .03), (wr * .74, .03)], seg, 5, (True, False), a0)
    turn(bm, M, [(wr * .74, .03), (wr * .73, .042), (wr * .68, .04), (wr * .6, .016)], seg, 3, (False, False), a0); turn(bm, M, [(wr * .6, .016), (wr * .1, .012)], 12, 5, (False, True))
    for k in range(spokes):
        a = k / spokes * math.tau + .3
        for e in (-1, 1): d = Matrix.Rotation(a + e * .1, 4, 'Z') @ Matrix.Translation((wr * .43, 0, .03)) @ Matrix.Rotation(.06, 4, 'Y') @ Matrix.Diagonal((wr * .56, wr * .085, .022, 1)); box(bm, M @ d, 3)
        box(bm, M @ Matrix.Rotation(a + math.pi / spokes, 4, 'Z') @ Matrix.Translation((wr * .22, 0, .036)) @ Matrix.Diagonal((.016, .016, .02, 1)), 7)
    turn(bm, M, [(wr * .2, .01), (wr * .2, .04), (wr * .14, .055)], 12, 7, (False, True))

def box(bm, M, mat):
    r = bmesh.ops.create_cube(bm, size=1, matrix=M)
    for f in {f for v in r['verts'] for f in v.link_faces}: f.material_index = mat

def arch(bm, s, y, wr, W):
    """a rolled lip over the wheel instead of a flat black disc"""
    n = 14; V = []
    for i in range(n + 1): a = math.radians(-8 + 196 * i / n); V.append([bm.verts.new((s * (W + dx), y + math.cos(a) * r, wr + .02 + math.sin(a) * r)) for dx, r in ((-.05, wr + .03), (.012, wr + .03), (.018, wr + .05), (.0, wr + .08))])
    for a, b in zip(V, V[1:]):
        for i in range(3): f = bm.faces.new((a[i], a[i + 1], b[i + 1], b[i])[::s]); f.material_index = 5; f.smooth = True
    turn(bm, Matrix.Translation((s * (W - .1), y, wr + .02)) @ Matrix.Rotation(s * math.pi / 2, 4, 'Y'), [(wr + .06, 0), (wr + .06, .114)], 18, 5, (False, True))

def side(C, y):
    return next((a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]) for a, b in zip(C, C[1:]) if a[0] <= y <= b[0]), C[-1][1])

def carbits(bm, cube, cyl, W, L, belt, cab, wb, wr, doors=2):
    """seams, handles, wipers, grille bars, lamp glass, an aerial and an exhaust: what the eye looks for on a car from two metres"""
    lo = .34; f, r = max(cab[0][0] + .1, wb[0] + wr + .12), min(cab[-1][0] - .2, wb[1] - wr - .12); mid = (f + r) / 2; ys = [f, mid, r] if doors > 1 else [f, r]
    for s in (-1, 1):
        for y in ys: z = side(belt, y) - .1; cube(bm, s * (W + .004), y, (lo + z) / 2 + .03, .012, .012, z - lo - .05, mat=5)
        cube(bm, s * (W + .004), (f + r) / 2, lo + .07, .012, r - f, .012, mat=5)
        for y in ys[1:]: z = side(belt, y) - .2; cube(bm, s * (W + .014), y - .15, z, .022, .15, .024, bevel=.006, mat=7)
        y0, w0, z0 = cab[0]; y1, w1, z1 = cab[1]; p = lambda u, v: (s * u * (w0 + (w1 - w0) * v), y0 + (y1 - y0) * v - .02, z0 + (z1 - z0) * v + .014); cyl(bm, p(.62, .06), p(.08, .3), .007, .005, 5, 5)
        cube(bm, s * (cab[1][1] + .0), (cab[1][0] + cab[2][0]) / 2, (cab[1][2] + cab[2][2]) / 2 + .004, .02, cab[2][0] - cab[1][0], .018, mat=5)
    z = belt[1][1] - .12
    for i in range(4): cube(bm, 0, -L - .012, z - .05 + i * .034, W * .66, .012, .012, mat=7)
    cube(bm, 0, -L - .045, .42, .3, .012, .1, mat=4); cyl(bm, (-W * .55, L - .12, .27), (-W * .55, L + .07, .27), .032, .032, 8, 7); cyl(bm, (W * .4, cab[2][0] - .05, cab[2][2]), (W * .42, cab[2][0] + .1, cab[2][2] + .3), .006, .003, 5, 5)

# ---------------------------------------------------------------- people
def headshape(bm, H, b):
    """a skull with a brow, cheeks and a chin, and a face on it. Same size as the plain head, so all the hair still fits"""
    from kit import ball, cube
    bmesh.ops.create_uvsphere(bm, u_segments=30, v_segments=22, radius=1, matrix=Matrix.Translation((0, 0, H)) @ Matrix.Diagonal((.079, .096, .117, 1))); g = lambda x, z, cx, cz, sx, sz: math.exp(-((x - cx) / sx) ** 2 - ((z - cz) / sz) ** 2)
    for v in bm.verts:
        d = v.co.z - H; x = v.co.x
        if d < 0: k = -d / .117; v.co.x *= 1 - .3 * k * k; v.co.y = v.co.y * (1 - .16 * k * k) - .012 * k
        if v.co.y > 0 and d > 0: v.co.y *= 1.06
        if v.co.y < -.02: ax = abs(x); v.co.y -= .0045 * g(ax, d, .026, .036, .024, .011) - .0035 * g(ax, d, .031, .01, .013, .011) + .0035 * g(ax, d, .046, -.022, .02, .02) + .007 * g(ax, d, 0, -.092, .024, .017) - .003 * g(ax, d, 0, -.07, .02, .008) + .003 * g(ax, d, 0, -.048, .024, .012)
    for f in bm.faces: f.material_index = 0; f.smooth = True
    turn(bm, Matrix.Translation((0, .012, 1.46)), [(b['neck'] * 1.12, 0), (b['neck'] * .98, .03), (b['neck'] * .9, .07), (b['neck'] * .9, .125)], 18, 0, (False, False))
    capsule(bm, (0, -.083, H + .02), (0, -.1005, H - .02), .0065, .0098, 10, 0); ball(bm, 0, -.1, H - .0225, .0105, .0105, .0085, 6, 5, 0)
    for s in (-1, 1):
        ball(bm, s * .0085, -.0945, H - .0245, .0065, .0085, .0058, 5, 4, 0); ball(bm, s * .031, -.0835, H + .012, .0125, .007, .0085, 7, 5, 6); ball(bm, s * .031, -.0885, H + .012, .0062, .0045, .0068, 6, 4, 5)
        old = set(bm.verts); ball(bm, s * .031, -.0833, H + .0125, .0142, .0082, .0102, 8, 6, 0); lid = [v for v in bm.verts if v not in old]; bmesh.ops.delete(bm, geom=[f for f in {f for v in lid for f in v.link_faces} if -.0045 < f.calc_center_median().z - H - .0125 < .0052 and f.calc_center_median().y < -.0835], context='FACES')
        for i in range(4): cube(bm, s * (.0205 + i * .0075), -.0915 + i * i * .0008, H + .0325 + (.0022, .0036, .0034, .0012)[i], .0085, .006, .0055, Matrix.Rotation(s * (-.3, -.1, .1, .4)[i], 4, 'Y'), mat=4)
        ball(bm, s * .079, .008, H - .002, .008, .018, .026, 6, 5, 0)
        for v in torus(bm, s * .0855, .009, H + .002, .0155, .0038, 14, 5, 0):  # stand the ear's rim up beside the head
            q = v.co - Vector((s * .0855, .009, H + .002)); v.co = Vector((s * .0855 + q.z * s, .009 + q.y, H + .002 + q.x * 1.45))
    ball(bm, 0, -.0885, H - .0445, .0185, .0065, .0042, 8, 5, 10); ball(bm, 0, -.0885, H - .0515, .0165, .0072, .0052, 8, 5, 10)

def hands(bm, b):
    x0 = b['sh'] + .058
    from kit import ball
    for s in (-1, 1):
        ball(bm, s * (x0 - .001), -.038, .815, .016, .04, .04, 7, 5, 0)
        for i, (y, l) in enumerate(((-.066, .062), (-.047, .074), (-.027, .072), (-.008, .058))): capsule(bm, (s * x0, y, .795), (s * (x0 - .004), y - .003, .795 - l * .62), .0098, .0088, 8, 0); capsule(bm, (s * (x0 - .004), y - .003, .799 - l * .62), (s * (x0 - .016), y - .008, .795 - l), .0088, .007, 8, 0)
        capsule(bm, (s * (x0 - .004), -.07, .835), (s * (x0 - .014), -.093, .8), .012, .01, 8, 0); capsule(bm, (s * (x0 - .014), -.093, .803), (s * (x0 - .02), -.1, .775), .01, .0075, 8, 0)

# ---------------------------------------------------------------- houses, in units of the house's own width
def sash(cube, bm, x, y, z, w, h, side=0):
    """glazing bars, a meeting rail, a sill and a head over a window"""
    t = .007
    if side: X = side * abs(y); q = lambda dx, u, v, a, b, m: cube(bm, X + side * dx, x + u, z + v, .008, a, b, mat=m)
    else: q = lambda dx, u, v, a, b, m: cube(bm, x + u, y - dx, z + v, a, .008, b, mat=m)
    q(.011, 0, 0, w, t * .7, 3); q(.01, 0, 0, t * .55, h, 3)
    if side: cube(bm, X + side * .012, x, z - h / 2 - .016, .03, w + .05, .012, mat=3); cube(bm, X + side * .009, x, z + h / 2 + .02, .022, w + .045, .014, mat=3)
    else: cube(bm, x, y - .012, z - h / 2 - .016, w + .05, .03, .012, mat=3); cube(bm, x, y - .009, z + h / 2 + .02, w + .045, .022, .014, mat=3)

def courses(bm, rot, a, b, h, mat, trim=3, n=9):
    """a gabled roof laid in overlapping courses, with a ridge cap and a gutter. rot puts a point of the roof in place, a: half length, b: half span"""
    for s in (-1, 1):
        for i in range(n):
            t0, t1 = i / n, (i + 1.12) / n; p = lambda t, up: (s * b * (1 - min(t, 1)), h * min(t, 1) + up); (y0, z0), (y1, z1) = p(t0, .0065), p(t1, .001); y2, z2 = p(t0, -.001); A = [bm.verts.new(rot(q)) for q in ((-a, y0, z0), (a, y0, z0), (a, y1, z1), (-a, y1, z1))]; B = [bm.verts.new(rot(q)) for q in ((-a, y2, z2), (a, y2, z2))]
            for q in ((A[0], A[1], A[2], A[3])[::-s], (B[0], B[1], A[1], A[0])[::-s]): f = bm.faces.new(q); f.material_index = mat
        P = [(0, 0), (.012, 0), (.012, -.016), (0, -.016)]; R = [[bm.verts.new(rot((x, s * (b + dy), dz - .003))) for dy, dz in P] for x in (-a, a)]
        for i in range(4): f = bm.faces.new((R[0][i], R[0][(i + 1) % 4], R[1][(i + 1) % 4], R[1][i])[::s]); f.material_index = trim
    R = [[bm.verts.new(rot((x, y, h + z))) for y, z in ((-.022, -.008), (-.008, .012), (.008, .012), (.022, -.008))] for x in (-a, a)]
    for i in range(3): f = bm.faces.new((R[0][i], R[1][i], R[1][i + 1], R[0][i + 1])); f.material_index = mat
