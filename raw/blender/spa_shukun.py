"""spa_shukun.py - Shukun, a friend's cameo, sculpted by measure from a drawing sheet that is not in this repo.
Four meshes on one skeleton: body and boots, hair, hat with glasses and eyes, and the face, which carries a picture painted here by formula (face_picture)."""
from sculpt import *
from spa_people import BN
JS = dict(root=(0, 0, .98), chest=(0, 0, 1.13), head=(0, .005, 1.45), jaw=(0, -.03, 1.52), armL=(.152, 0, 1.372), foreL=(.243, .012, 1.13), handL=(.318, -.03, .905), armR=(-.152, 0, 1.372), foreR=(-.243, .012, 1.13), handR=(-.318, -.03, .905), legL=(.08, 0, .93), shinL=(.098, -.008, .52), footL=(.104, .014, .15), legR=(-.08, 0, .93), shinR=(-.098, -.008, .52), footR=(-.104, .014, .15), lips=(0, -.09, 1.54), padL=(.1, 0, .97), padR=(-.1, 0, .97), cheek=(0, -.08, 1.565))
C = A(0, -.012, 1.578); SK = '#dfa38b'; FX, FZ0, FZ1 = .085, -.125, .0875  # the face picture covers this much, seen from the front

def tube(B, pts, r, col, bone, seg=6, shut=False):
    """one smooth thread through all the points: wire, laces"""
    P = np.asarray(pts, np.float32); T = norm(np.roll(P, -1, 0) - np.roll(P, 1, 0) if shut else np.gradient(P, axis=0)); a = norm(np.cross(T, A(.13, .21, .97))); b = np.cross(T, a); u = np.arange(seg) / seg * math.tau; D = a[:, None] * np.cos(u)[:, None] + b[:, None] * np.sin(u)[:, None]; m = len(P); I = []
    for i in range(m if shut else m - 1):
        x, y = i * seg, (i + 1) % m * seg
        for h in range(seg): k = (h + 1) % seg; I += [(x + h, x + k, y + k), (x + h, y + k, y + h)]
    B.put((P[:, None] + D * r).reshape(-1, 3), D.reshape(-1, 3), I, col, bone)

def ridge(v, f, sc, p=2.5):
    """creases in cloth: sharp where two folds meet, soft between"""
    q = v * A(*sc); q = q + .035 * np.stack([noise(v + i * 3.1, 6) for i in range(3)], -1); a = 1 - np.minimum(1, np.abs(noise(q, f)) * 2.4); b = 1 - np.minimum(1, np.abs(noise(q + 5, f * 2.1)) * 2.4); return a ** p + .45 * b ** p

GRIP = (.093, .031, .066)  # where thumb and finger meet: along the hand, towards the thumb, out of the palm. js/spa.js holds a lock of hair there
def hands():
    """slim hands with the fingers closed on the thumb, as if round a lock of hair; finer than the body, so they are built on their own"""
    H = Sculpt(BN); K, T, NL = '#e0a48b', '#dc957e', '#efc0b2'
    for s, L in ((1, 'L'), (-1, 'R')):
        b = 'hand' + L; a, h = A(*JS['fore' + L]), A(*JS[b]); d = norm((h - a)[None])[0]; t = A(0, -1, 0); t = norm((t - d * (t @ d))[None])[0]; q = np.cross(t, d); q = q if q[0] * s < 0 else -q
        P = lambda f, u=0, v=0: tuple(h + d * f + t * u + q * v)
        H.cap(b, K, P(-.024), P(.004), .0195, .019, k=.01).cap(b, K, P(.004, .006), P(.022, .009, .001), .0185, .016, k=.014).cap(b, K, P(.004, -.006), P(.022, -.01, .001), .0185, .016, k=.014)
        for u, f, l, g in ((.0265, .09, (.041, .0255, .019), (.82, 1.05, .42)), (.0085, .094, (.045, .029, .02), (.86, 1.08, .46)), (-.0095, .09, (.041, .027, .0195), (.8, 1.0, .46)), (-.0265, .08, (.032, .02, .017), (.62, .9, .42))):
            r = .0086 if u > -.02 else .0074; H.cap(b, K, P(.014, u * .55, .001), P(f - .006, u, -.001), .0132, .0108, k=.013); p, w, x = (f, u), 0, 0; z = [P(f, u, x)]; lean = (.0265 - u) * .28
            for i in range(3):
                w += g[i]; f += l[i] * math.cos(w); x += l[i] * math.sin(w); z.append(P(f, u + lean * (i + 1) / 3, x)); rr = r * (1, .93, .84, .74)[i]; H.cap(b, K if i < 2 else T, z[-2], z[-1], rr, r * (1, .93, .84, .74)[i + 1], k=.0035 if i else .008)
            e = norm((A(*z[3]) - A(*z[2]))[None])[0]; o = np.cross(e, t); o = o if o @ (A(*z[2]) - A(*z[1])) > 0 and o @ q > -2 else -o; o = -o if o @ (A(*P(.05, 0, .04)) - A(*z[3])) > 0 else o; m = A(*z[3]) + o * r * .5; H.cap(b, NL, tuple(m - e * .0055), tuple(m + e * .0035), r * .42, r * .4, k=.0012)
        th = [P(.02, .02, .008), P(.05, .044, .026), P(.077, .049, .044), P(.091, .036, .06)]
        for i, (r0, r1) in enumerate(((.0165, .0112), (.0104, .0096), (.0098, .0078))): H.cap(b, K if i < 2 else T, th[i], th[i + 1], r0, r1, k=.012 if not i else .004)
        e = norm((A(*th[3]) - A(*th[2]))[None])[0]; o = norm((t - e * (t @ e))[None])[0]; m = A(*th[3]) + o * .0042; H.cap(b, NL, tuple(m - e * .006), tuple(m + e * .004), .0042, .004, k=.0012)
        H.cap(b, K, P(.03, .02, .01), P(.052, .026, .013), .0135, .011, k=.012).cap(b, K, P(.028, -.02, .008), P(.058, -.024, .008), .0125, .0105, k=.012)
    return H.build('sh_hands', .0021, 17000, None, lambda v, n, c, ao: c / np.maximum(ao, .05)[:, None] ** .35, tau=.01, ctau=.0011)

def body():
    PK, PS, BT, SO = '#f8babf', '#f6b3ba', '#ee8aa0', '#ef96aa'; S = Sculpt(BN); LN, B = (A(0, 0, 0), Bits(BN))
    # sweatshirt: full length and soft, the wide neck folded over on itself
    S.ell('chest', PK, (0, .004, 1.275), (.128, .094, .165), k=.05).cap('chest', PK, (.115, .006, 1.375), (-.115, .006, 1.375), .047, .047, k=.05).cap('root', PK, (0, .002, 1.17), (0, .002, 1.055), .117, .128, k=.05, flat=(1, .8, 1)).tor('root', '#f4aeb5', (0, .002, 1.026), (.1265, .101), .0125, k=.01)
    S.cap('head', '#db9f87', (0, .012, 1.36), (0, .0, 1.53), .049, .041, k=.02).ell('chest', '#dfa68e', (0, -.004, 1.405), (.088, .06, .03), k=.02).tor('chest', PK, (0, -.012, 1.41), (.093, .07), .011, k=.006, rot=(.32, .05, 0)).tor('chest', '#f6b4ba', (0, -.02, 1.392), (.103, .08), .0115, k=.012, rot=(.42, -.06, 0))
    for s in (-1, 1): S.cap('chest', '#e4ad95', (s * .012, -.058, 1.408), (s * .075, -.03, 1.425), .0075, .006, k=.012)  # collarbones
    # sweatpants
    S.tor('root', '#f3adb5', (0, .002, .994), (.12, .094), .0125, k=.01).ell('root', PS, (0, .006, .895), (.132, .103, .108), k=.04)
    for s, L in ((1, 'L'), (-1, 'R')):
        j = lambda n: JS[n + L]; P = lambda t: tuple(A(*j('fore')) * (1 - t) + A(*j('hand')) * t)
        S.cap('arm' + L, PK, j('arm'), j('fore'), .052, .046, k=.045).cap('fore' + L, PK, j('fore'), P(.6), .047, .044, k=.03).cap('fore' + L, PK, P(.6), P(.88), .044, .036, k=.02).cap('fore' + L, '#f4aeb5', P(.89), P(.985), .031, .0295, k=.008)
        S.cap('leg' + L, PS, (s * .078, .004, .9), (s * .096, -.004, .6), .087, .078, k=.045).cap('leg' + L, PS, (s * .096, -.004, .6), (s * .1, .0, .5), .078, .08, k=.03).cap('shin' + L, PS, (s * .1, .0, .5), (s * .103, .006, .445), .081, .071, k=.03)
        w = (0, s * .05, s * -.28); S.bx('leg' + L, '#f4b0b8', (s * .157, -.012, .715), (.019, .06, .078), e=.012, k=.006, rot=w).bx('leg' + L, '#f1a9b2', (s * .163, -.012, .79), (.0175, .066, .021), e=.007, k=.002, rot=w).cap('leg' + L, '#e59ba6', (s * .176, -.016, .76), (s * .173, -.016, .65), .0045, .0045, k=.005)
        S.tor('shin' + L, '#f293a6', (s * .103, .008, .407), (.056, .058), .0185, k=.006)
    def disp(v, n):
        x, y, z = v.T; ax = abs(x); leg = z < .99; arm = ax > .15 + (z > 1.3) * .03; fuzz = (z < .432) & leg; d = np.zeros(len(v), np.float32)
        low = sstep(.66, .48, z); d += leg * (.0045 + .0085 * low) * (ridge(v, 7, (1, 1, 1.5 + 1.4 * 1)) - .35)
        d += (~leg) * (.0026 + .0045 * np.exp(-((z - 1.12) / .07) ** 2) * arm + .003 * sstep(1.13, 1.045, z) * (~arm)) * (ridge(v + 2, 8, (1, 1, 2.0)) - .35)
        rib = (abs(z - .994) < .012) & (~arm) & (ax < .16); d += np.where(rib, .0014 * np.sin(np.arctan2(y, x) * 90), 0); d = np.where(fuzz, .0055 * noise(v, 70) + .004 * noise(v, 150), d); skin = (z > 1.385) & (ax < .1) | (z < .905) & (ax > .28); return np.where(skin, 0, d)
    def paint(v, n, c, ao):
        x, y, z = v.T; skin = c[:, 2] < c[:, 1]; f = ridge(v, 7, (1, 1, 2.9)); k = c * (.93 + .07 * np.clip(f, 0, 1))[:, None]; fuzz = (z < .432) & (z > .36); k = np.where(fuzz[:, None], mix(k, hexc('#ffc9d5'), np.clip(.35 + .7 * noise(v, 85), 0, 1)), k)
        s = np.exp(-((abs(x) - .1) / .0016) ** 2) * (z < .87) * (z > .46) * (y > .03); return np.where(skin[:, None], c, mix(k, hexc('#e6a4ae'), s * .5) / np.maximum(ao, .03)[:, None] ** (.5 + .16 * sstep(1.12, .98, z))[:, None])
    bo = S.build('sh_body', .0046, 52000, disp, paint, tau=.018, ctau=.0016)
    # boots: to below the knee, laced all the way, a stitched toe cap, and a thick platform with a notch before the heel
    Q = Sculpt(BN)
    for s, L in ((1, 'L'), (-1, 'R')):
        X = s * .104; a, b = 'shin' + L, 'foot' + L; Q.cap(a, BT, (X, .012, .42), (X, .016, .28), .052, .0485, k=.01).cap(a, BT, (X, .016, .28), (X, .022, .16), .0485, .041, k=.02).ell(b, BT, (X, .026, .118), (.042, .05, .05), k=.03).cap(b, BT, (X, .0, .128), (X + s * .003, -.07, .105), .041, .037, k=.03).ell(b, BT, (X + s * .004, -.092, .098), (.044, .05, .0375), k=.018).cap(a, '#ee9db4', (X, -.041, .415), (X, -.0245, .2), .0135, .0125, k=.01)
        Q.tor(b, '#e788a2', (X + s * .003, -.058, .106), (.0425, .041), .0022, k=.003, rot=(1.15, 0, 0)).bx(b, SO, (X + s * .003, -.066, .046), (.0495, .08, .033), e=.022, k=.004).bx(b, SO, (X, .04, .046), (.045, .043, .046), e=.014, k=.004).bx(b, SO, (X + s * .002, -.01, .062), (.045, .08, .018), e=.01, k=.004).cap(a, '#e78aa4', (X, .062, .16), (X, .0625, .4), .004, .004, k=.005)
        for i in range(9): u = i / 8 * math.pi; Q.ell(b, SO, (X + s * .003 - .047 * math.cos(u), -.078 - .064 * math.sin(u), .014), (.007, .007, .015), k=.003, sub=True)
        for y in (.018, .044, .07): [Q.ell(b, SO, (X + e * .046, y, .008), (.008, .0065, .012), k=.003, sub=True) for e in (-1, 1)]
    def bd(v, n): z = v[:, 2]; return np.where((z > .15), .0026 * (ridge(v, 9, (1, 1, 2.6)) - .3) * (.5 + sstep(.24, .16, z)), 0)
    def bp(v, n, c, ao):
        x, y, z = v.T; ax = abs(x) - .104; st = np.exp(-((z - .0835) / .0014) ** 2) * .55 + np.exp(-(ax / .0014) ** 2) * (y > .03) * (z > .1) * .6 + np.exp(-((y - .012 + (z - .2) * .1) / .0013) ** 2) * (z > .15) * (abs(ax) > .02) * .45; return mix(c * (.96 + .06 * fbm(v, 40))[:, None], hexc('#c9607d'), st)
    boots = Q.build('sh_boots', .0036, 27000, bd, bp, tau=.012, ctau=.0014); LC = '#f8a9b9'
    for s in (-1, 1):
        X = s * .104; b = 'shin' + ('L' if s > 0 else 'R'); Z = [.392 - i * .0262 for i in range(11)]; fr = lambda z, e: Q.snap((X + e * (.022 if z > .19 else .0185), -.4, z), (0, 1, 0))[0] + A(0, -.003, 0); row = [(fr(z, -1), fr(z, 1)) for z in Z]
        for i, (l, r) in enumerate(row):
            bn = b if Z[i] > .155 else b.replace('shin', 'foot')
            for o in (l, r): B.ball(o, .0033, '#d9708c', bn, 7, 5)
            if i < 10:
                for p, q, o in ((l, row[i + 1][1], .0028), (r, row[i + 1][0], .0048)): m = (p + q) / 2 + A(0, -.0035, 0); tube(B, [p - A(0, o, 0), (p + m) / 2 - A(0, o + .001, 0), m - A(0, o, 0), (q + m) / 2 - A(0, o + .001, 0), q - A(0, o, 0)], .0021, LC, bn, 5)
        y = row[0][0][1] - .005; o = X + s * .02
        for e in (-1, 1): B.string([(o, y, .395), (o + e * .018, y - .012, .405), (o + e * .028, y - .01, .392), (o + e * .016, y - .008, .384), (o, y, .393)], .0019, LC, b, 5); B.string([(o, y, .393), (o + e * .01, y - .01, .36), (o + e * .02, y - .008, .32), (o + e * .017, y - .007, .29)], .0018, LC, b, 5)
        for t in (-.055, .03): p, n = S.snap((s * .4, t, .79), (-s, 0, 0)); B.ball(p, (.002, .0045, .0045), '#df98a7', 'leg' + ('L' if s > 0 else 'R'), 10, 6)
    y = float(S.snap((0, -.4, .96), (0, 1, 0))[0][1]) - .004
    for e in (-1, 1): B.string([(0, y, .992), (e * .008, y - .004, .97), (e * .015, y - .004, .935), (e * (.021 if e > 0 else .012), y - .005, .88 if e > 0 else .86)], .0026, '#f8d3da', 'root', 7)
    return join([bo, hands(), boots, B.out()])

LK = lambda x: (-.0492 + .0102 * (1 - np.clip(abs(x) / .0225, 0, 1) ** 1.7) - .0014 * np.exp(-(x / .0034) ** 2), -.0492 - .0168 * (1 - np.clip(abs(x) / .021, 0, 1) ** 2.3))
def face_picture(W=1024, H=1280):
    """skin, brows, lashes and lips, drawn with formulas in the face's own metres. Nothing here comes from a photograph"""
    x, z = np.meshgrid(np.linspace(-FX, FX, W, dtype=np.float32), np.linspace(FZ1, FZ0, H, dtype=np.float32)); p = np.stack([x, z, z * 0], -1); ax = abs(x); g = lambda cx, cz, rx, rz: np.exp(-((ax - cx) / rx) ** 2 - ((z - cz) / rz) ** 2); c = np.broadcast_to(hexc(SK), (H, W, 3)).copy(); N = lambda f, n=3: fbm(p.reshape(-1, 3), f, n).reshape(H, W)
    edge = sstep(.066, .05, ax) * sstep(-.1, -.082, z)
    c = mix(c, hexc('#efbca4'), edge * (.35 * g(0, .03, .04, .03) + .5 * g(0, -.005, .006, .03) + .35 * g(.026, -.004, .014, .009) + .3 * g(0, -.076, .012, .008)))
    c = mix(c, hexc('#e08474'), edge * (.5 * g(.04, -.017, .018, .014) + .3 * g(0, -.019, .012, .009))); c = mix(c, hexc('#b57a64'), edge * (.4 * g(.0305, .0205, .02, .0048) + .22 * g(.029, .0, .016, .0035) + .22 * g(.0095, -.0235, .003, .0035) + .22 * g(0, -.066, .014, .003) + .25 * g(0, -.034, .0026, .006)))
    c = c * (1 + .035 * N(260, 2) + .03 * N(60))[..., None]
    # lids: a soft fold above, a dark line of lashes along the edge
    t = np.clip((ax - .0165) / .029, 0, 1); up = .0098 + .0051 * np.sin(np.pi * t ** .85) + .0035 * t; on = sstep(.0150, .0175, ax) * sstep(.0478, .0450, ax); c = mix(c, hexc('#8e5a48'), .55 * on * np.exp(-((z - up - .0035) / .0007) ** 2)); c = mix(c, hexc('#22140f'), .88 * on * np.clip(1.15 * np.exp(-((z - up) / (.0006 + .0005 * t)) ** 2), 0, 1)); lo = .0098 - .0042 * np.sin(np.pi * t) + .003 * t; c = mix(c, hexc('#7d4b3c'), .5 * on * np.exp(-((z - lo) / .0006) ** 2))
    # brows: hairs that lean outward, soft at the inner end
    u = np.clip((ax - .013) / .042, 0, 1); mid = .0318 + .0036 * np.sin(np.pi * u * .72) - .0035 * u ** 3; h = .0038 * (1 - .5 * u ** 2); m = np.exp(-((z - mid) / h) ** 4) * sstep(.0105, .026, ax) ** .7 * sstep(.057, .044, ax); hair = .5 + .5 * np.sin((ax * 1.0 - z * (1.1 - 1.4 * u)) * 5200 + 5 * N(120, 2)); c = mix(c, hexc('#43312a'), np.clip(m * (.68 + .14 * hair), 0, .82))
    # lips
    a, b = LK(x); dl = np.minimum(a - z, z - b); lip = sstep(-.0007, .0009, dl) * (ax < .0225); col = mix(np.broadcast_to(hexc('#bf6d66'), c.shape), hexc('#d98f86'), np.clip(.9 * np.exp(-((z + .0595) / .0028) ** 2) * np.exp(-(x / .011) ** 2) + .35 * np.exp(-((z + .0425) / .002) ** 2), 0, 1)) * (1 + .022 * np.sin(x * 5200 + 3 * N(150, 2)) * np.exp(-((z + .054) / .01) ** 2) + .04 * N(200, 2))[..., None]; c = mix(c, col, lip * .9); c = mix(c, hexc('#5a2320'), .8 * np.exp(-((z + .0505) / .0008) ** 2) * sstep(.0232, .0205, ax))
    # a few faint marks, so it is skin and not wax
    r = np.random.default_rng(3)
    for _ in range(26): X, Z = r.uniform(-.05, .05), r.uniform(-.075, .03); c = mix(c, hexc('#a86a54'), r.uniform(.08, .28) * np.exp(-((x - X) ** 2 + (z - Z) ** 2) / r.uniform(.0003, .0007) ** 2))
    return np.clip(c, 0, 1)

def face():
    F = Sculpt(BN); F.at = C.copy(); K = '#ffffff'
    F.ell('head', K, (0, .014, .035), (.071, .092, .09), k=.02).ell('head', K, (0, -.022, -.008), (.0605, .063, .07), k=.036).cap('head', K, (0, .02, -.16), (0, .018, -.03), .0425, .0425, k=.03).ell('head', K, (0, -.058, .034), (.05, .028, .02), k=.03)
    for s in (-1, 1):
        F.cap('jaw', K, (s * .037, -.002, -.03), (s * .0045, -.0585, -.0645), .018, .0133, k=.03).ell('cheek', K, (s * .028, -.047, -.036), (.022, .0225, .021), k=.034).ell('cheek', K, (s * .035, -.057, -.011), (.025, .0215, .022), k=.028).ell('head', K, (s * .072, .014, -.004), (.0085, .016, .027), k=.008, rot=(0, s * -.15, s * .35)).ell('head', K, (s * .0775, .008, -.002), (.0045, .008, .016), k=.004, rot=(0, s * -.15, s * .35), sub=True)
        F.ell('head', K, (s * .031, -.0945, .0115), (.021, .0095, .0105), k=.014, sub=True).ell('head', K, (s * .0308, -.0725, .0108), (.0168, .0152, .0138), k=.008).ell('head', K, (s * .031, -.0915, .0108), (.0143, .0105, .0047), k=.0022, rot=(0, s * -.13, 0), sub=True)
    F.cap('head', K, (0, -.077, .018), (0, -.0915, -.011), .006, .0072, k=.017).ell('head', K, (0, -.0945, -.018), (.0081, .0078, .0072), k=.01)
    for s in (-1, 1): F.ell('head', K, (s * .0086, -.0878, -.0208), (.005, .0074, .005), k=.006)
    for s in (-1, 1): F.ell('head', K, (s * .0047, -.0945, -.0264), (.0024, .004, .0016), k=.002, sub=True)
    F.ell('jaw', K, (0, -.0665, -.051), (.027, .02, .021), k=.02)
    for s in (-1, 1): F.ell('lips', K, (s * .0072, -.0857, -.0447), (.0125, .0064, .0046), k=.004, rot=(0, s * .2, s * .22))
    F.ell('jaw', K, (0, -.0848, -.0578), (.0155, .0074, .0066), k=.005).ell('jaw', K, (0, -.092, -.0503), (.0165, .012, .0027), k=.0018, sub=True)
    for s in (-1, 1): F.cap('jaw', K, (s * .0175, -.082, -.0506), (s * .024, -.076, -.0512), .0012, .0012, k=.006, sub=True)
    f = F.build('sh_face', .0019, 1e9, None, None, tau=.011, ctau=.001); q = f['v'] - C; on = (q[:, 2] < .066) & (q[:, 1] < .034) & (q[:, 2] > -.112); f['i'] = f['i'][on[f['i']].all(1)]
    # the picture gives the colour; the points only keep the soft shade between brow, nose and neck
    u, k = np.unique(f['i'], return_inverse=True); f = {**{a: f[a][u] for a in 'vncwg'}, 'i': k.reshape(-1, 3)}; q = f['v'] - C; f['c'] = np.clip(f['c'], 0, 1) ** .28; f['uv'] = np.stack([(q[:, 0] + FX) / (2 * FX), (q[:, 2] - FZ0) / (FZ1 - FZ0)], 1); return f

def top():
    HC = '#1e1512'; rg = np.random.default_rng(12); R = Sculpt(BN); R.at = C.copy(); B = Bits(BN)
    def curve(pts, m):
        p = [A(*q) for q in pts]; p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]; out = []
        for t in np.linspace(0, len(pts) - 1 - 1e-4, m): i = int(t); u = t - i; a, b, c, d = p[i:i + 4]; out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
        out = np.array(out); g = 1 + .13 * sstep(-.05, -.25, out[:, 2]); out[:, 0] *= g; out[:, 1] *= 1 + (g - 1) * .5; return out
    F0 = [(.068, -.046, .04), (.077, -.053, -.045), (.092, -.062, -.12), (.112, -.09, -.19), (.12, -.114, -.27), (.113, -.12, -.345), (.1, -.118, -.41)]; F1 = [(.079, .05, .03), (.097, .056, -.05), (.117, .062, -.12), (.137, .07, -.19), (.146, .085, -.27), (.142, .092, -.35), (.13, .088, -.42)]
    side = lambda s, t: [(s * (a[0] + (b[0] - a[0]) * t - .006 * (a[2] < -.2)), a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t) for a, b in zip(F0, F1)]
    back = lambda u: [(u * .072, .098 - .035 * u * u, .02), (u * .096, .112 - .034 * u * u, -.07), (u * .122, .12 - .03 * u * u, -.15), (u * .142, .124 - .024 * u * u, -.23), (u * .144, .124 - .022 * u * u, -.31), (u * .13, .12 - .02 * u * u, -.37), (u * .11, .114 - .016 * u * u, -.43)]
    R.ell('head', HC, (0, .02, .036), (.082, .098, .092), k=.01)
    def lay(q, r): [R.cap('head' if j < 3 else 'chest', HC, a, b, r * (1 - .07 * j), r * (1 - .07 * (j + 1)), k=.028) for j, (a, b) in enumerate(zip(q, q[1:]))]
    for s in (-1, 1): [lay(curve(side(s, i / 6), 11)[:7], .0075 if i < 3 else .011) for i in range(7)]
    for i in range(10): lay(curve(back(i / 4.5 - 1), 11)[:8], .0165)
    R.ell('head', HC, (0, -.078, -.012), (.061, .082, .09), k=.01, sub=True)
    hv = lambda v: np.arctan2(v[:, 0], v[:, 1] + .02) * 80 + fbm(v * A(1, 1, .3), 8) * 5
    hairs = B; B = Bits(BN); base = R.build('sh_hair', .0042, 9000, lambda v, n: .0032 * np.sin(hv(v) * .7), lambda v, n, c, ao: mix(c, hexc('#36271f'), np.clip(.5 + .5 * np.sin(hv(v)), 0, 1) * .4), tau=.045)
    # locks: each a handful of strands that wave together and draw to one point, no two the same length
    wh, wc = (np.eye(len(BN), dtype=np.float32)[BN.index(q)] for q in ('head', 'chest')); m = 14; t = np.linspace(0, 1, m)[:, None]
    for i in range(118):
        w = rg.uniform(-1, 1, 10); bk = i < 54; q0 = curve(back(-1 + 2 * (i % 27 + .5) / 27) if bk else side(1 if i % 2 else -1, ((i - 54) // 2 % 16) / 15), m); ln = 1 + .06 * w[8] - .3 * abs(w[0]) ** 1.5; q0 = np.stack([np.interp(np.minimum(1, t[:, 0] * ln), t[:, 0], q0[:, k]) for k in range(3)], 1); o = q0 - A(0, .02, 0); o[:, 2] = 0; o = norm(o); sd = norm(np.cross(o, A(0, 0, 1)))
        ph = 6 * w[1]; q0 = q0 + sd * (.022 * np.sin(t * (8 + 2.5 * w[2]) + ph) * t ** .9 + .02 * w[3] * t) + o * (.013 + .006 * w[4] + .013 * np.sin(t * (6 + 2 * w[5]) + ph) * t + .02 * max(0, w[6]) * t ** 2)
        for j in range(8):
            e = rg.uniform(-1, 1, 5); q = q0 + sd * (e[0] * .017 * (1 - .6 * t ** 1.6)) + o * (e[1] * .0045 * (1 - .5 * t)) + sd * .006 * np.sin(t * 11 + e[2] * 4) * t; q[:, 2] += .05 * e[3] * t[:, 0] ** 3; q = q + C; tn = norm(np.gradient(q, axis=0)); a = norm(np.cross(tn, o)); r0 = .0027 + .0012 * e[4]; V, N, I = [], [], []
            for l in range(m):
                r = r0 * math.sin(math.pi * min(1, .34 + l / (m - 1) * .67)) ** .8 + .00015; V += [q[l] - a[l] * r * 1.6, q[l] + o[l] * r * .7, q[l] + a[l] * r * 1.6, q[l] - o[l] * r * .5]; N += [-a[l] + o[l] * .5, o[l], a[l] + o[l] * .5, -o[l]]
                if l: x, y = (l - 1) * 4, l * 4; I += [z for h in range(4) for z in ((x + h, x + (h + 1) % 4, y + (h + 1) % 4), (x + h, y + (h + 1) % 4, y + h))]
            f = sstep(-.03, -.17, np.repeat(q[:, 2] - C[2], 4))[:, None]; hairs.put(V, N, I, mix(np.tile(hexc(HC), (m * 4, 1)), hexc('#5c4438'), np.full(m * 4, np.clip(.2 + .25 * w[7] + .25 * e[2], 0, .7))), wh * (1 - f) + wc * f)
    # hat: pushed back, so the brim rides high over the brows and low behind the ears
    T = Sculpt(BN); T.at = C.copy(); CR = '#ffdfb2'; tl = -.36; ax = A(0, math.sin(-tl), math.cos(tl)); o = A(0, .016, .032); at = lambda h: tuple(o + ax * h)
    T.ell('head', CR, at(.055), (.111, .122, .097), k=.03, rot=(tl, 0, 0)).tor('head', CR, at(.043), (.099, .11), .0185, k=.022, rot=(tl, 0, 0)).tor('head', CR, at(.0), (.103, .116), .029, k=.01, rot=(tl, 0, 0)).ell('head', CR, at(-.045), (.086, .103, .058), k=.01, rot=(tl, 0, 0), sub=True)
    curl = lambda v: np.abs(noise(v, 88)) + .7 * np.abs(noise(v + 3, 170)); hat = T.build('sh_hat', .0034, 24000, lambda v, n: .0052 * (curl(v) - .35), lambda v, n, c, ao: mix(c * .92, hexc('#ffeed0'), np.clip(curl(v) * 1.15, 0, 1)) / np.maximum(ao, .05)[:, None] ** .5, tau=.02)
    for i in rg.choice(len(hat['v']), 3000, replace=False):  # wisps, so its edge is wool and not plaster
        v, n = hat['v'][i], hat['n'][i]; a = norm((np.cross(n, rg.normal(size=3)))[None])[0]; b = v - n * .001; l = rg.uniform(.0025, .0052); B.put([b - a * .0014, b + a * .0014, b + n * l * .7 + a * .0016 + np.cross(n, a) * l * .3, b + n * l + np.cross(n, a) * l * .75], [n] * 4, [(0, 1, 2), (0, 2, 1), (1, 2, 3), (1, 3, 2)], hexc('#ffeccb') * rg.uniform(.9, 1), 'head')
    # eyes, teeth, glasses
    def eye(d):
        g = norm(A(.05, -1, .17)[None])[0]; a = np.arccos(np.clip(d @ g, -1, 1)); hi = np.arccos(np.clip(d @ norm(A(-.13, -1, .36)[None])[0], -1, 1)); s = .5 + .5 * np.sin(np.arctan2(d[:, 0], d[:, 2]) * 17); c = np.where((a < .47)[:, None], mix(np.tile(hexc('#33241d'), (len(d), 1)), hexc('#75584a'), (.35 + .3 * s) * sstep(.18, .42, a)), hexc('#efe6df')); c = np.where(((a > .43) & (a < .5))[:, None], hexc('#1c110c'), c); c = np.where((a < .19)[:, None], hexc('#070404'), c); return np.where((hi < .105)[:, None], hexc('#ffffff'), c)
    for s in (-1, 1): B.ball(C + A(s * .0308, -.0722, .0108), .0134, eye, 'head', 44, 70, .06)
    B.ball(C + A(0, -.073, -.051), (.017, .006, .0048), '#32110f', 'head', 14, 8); [B.box(C + A(x, -.0825 + 14 * x * x, -.0484), (.00305, .0014, .0025), '#ddd1c6', 'head', None, .05) for x in np.linspace(-.0115, .0115, 5)]
    GL = '#d9d5d2'
    for s in (-1, 1):
        a = np.linspace(0, math.tau, 48, endpoint=False); X = .0322 + .0248 * np.cos(a) * (1 + .06 * np.sin(a)); Z = .0045 + .0218 * np.sin(a) * (1 - .06 * np.sin(a)) * (1 + .05 * np.cos(2 * a)); Y = -.1015 + .013 * (X / .06) ** 2; tube(B, [C + A(s * p, q, r) for p, q, r in zip(X, Y, Z)], .0007, GL, 'head', 6, True); B.string([C + A(s * .0575, -.0895, .009), C + A(s * .064, -.0855, .0105), C + A(s * .078, .012, .0085)], .00095, GL, 'head', 6); B.string([C + A(s * .0092, -.1005, .001), C + A(s * .0088, -.0945, -.0035)], .0007, GL, 'head', 5); B.ball(C + A(s * .0088, -.0932, -.0045), (.0014, .0014, .0026), '#e9d8cd', 'head', 8, 6)
    tube(B, [C + A(x, -.1035 + 12 * x * x, .0095 + .0022 * (1 - (x / .0085) ** 2)) for x in np.linspace(-.0085, .0085, 7)], .00095, GL, 'head', 6)
    return join([base, hairs.out()]), join([hat, B.out()])
