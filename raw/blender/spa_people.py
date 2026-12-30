"""spa_people.py - the Injector (an invented monster: nobody's likeness), sculpted for the med spa in Fairmount. Shukun is in spa_shukun.py."""
from sculpt import *
rnd = np.random.default_rng(41)
BN = ['root', 'chest', 'head', 'jaw', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR', 'lips', 'padL', 'padR', 'cheek']

def hand(S, bone, s, w, d, col, spread=1.0, curl=0.0, L=1.0):
    """palm and five fingers from the wrist w, pointing along d; s is the side"""
    w = A(*w); d = norm(A(*d)[None])[0]; out = A(s, 0, 0); side = norm(np.cross(d, out)[None])[0]; pal = norm(np.cross(side, d)[None])[0]  # side: across the knuckles, pal: out of the back of the hand
    if side[1] > 0: side = -side
    P = lambda a, b, c: tuple(w + d * a * L + side * b * L + pal * c * L)
    S.cap(bone, col, P(.0, 0, 0), P(.07, 0, 0), .027 * L, .036 * L, k=.02, flat=None); S.cap(bone, col, P(.05, -.02, 0), P(.085, .024, 0), .021 * L, .021 * L, k=.018)
    for i in range(4):
        b = (-1.5 + i) * .021; l = (.082, .094, .088, .068)[3 - i] * 1.0; g = curl; k = P(.09, b, 0); a1 = P(.09 + l * .5 * math.cos(g), b * (1 + .25 * spread), -l * .5 * math.sin(g) * s); a2 = P(.09 + l * .5 * math.cos(g) + l * .5 * math.cos(2.1 * g), b * (1 + .45 * spread), (-l * .5 * math.sin(g) - l * .5 * math.sin(2.1 * g)) * s); S.cap(bone, col, k, a1, .0125 * L, .0115 * L, k=.006); S.cap(bone, col, a1, a2, .0113 * L, .0085 * L, k=.004)
    S.cap(bone, col, P(.025, .028, 0), P(.062, .058, -.012 * s), .0155 * L, .013 * L, k=.012); S.cap(bone, col, P(.062, .058, -.012 * s), P(.1, .066, -.02 * s), .0125 * L, .0095 * L, k=.004)
    return P

# ------------------------------------------------------------------ the Injector
SKIN, RAW, SMOCK, GLOVE, CORSET = '#d9b8a2', '#b0503f', '#7f9f97', '#4d6f86', '#d3bd9b'
H = A(0, -.17, 2.0)
JI = dict(root=(0, 0, 1.05), chest=(.02, -.01, 1.3), head=(.01, -.09, 1.83), jaw=(0, -.15, 1.965), armL=(.27, 0, 1.63), foreL=(.5, .03, 1.31), handL=(.69, -.05, 1.0), armR=(-.27, 0, 1.71), foreR=(-.52, .03, 1.38), handR=(-.7, -.06, 1.06), legL=(.13, 0, .98), shinL=(.16, -.03, .54), footL=(.16, .02, .11), legR=(-.12, 0, .98), shinR=(-.15, -.03, .54), footR=(-.15, .02, .11), lips=(0, -.27, 1.93), padL=(.13, .03, 1.02), padR=(-.12, .03, .95), cheek=(0, -.2, 1.99))

def injector():
    S = Sculpt(BN)
    # trunk: a wasp waist strapped into a clinic corset, one shoulder too high
    S.ell('root', SMOCK, (0, .01, 1.03), (.17, .13, .14), k=.05).ell('chest', CORSET, (.01, -.005, 1.2), (.118, .098, .12), k=.05).ell('chest', SMOCK, (.02, -.02, 1.44), (.185, .118, .23), k=.08).cap('chest', SMOCK, (.25, 0, 1.62), (-.25, 0, 1.7), .072, .078, k=.07).ell('chest', SMOCK, (.03, .08, 1.62), (.17, .1, .14), k=.07)
    S.cap('head', SKIN, (.015, -.03, 1.7), (.005, -.12, 1.9), .062, .056, k=.03).tor('chest', '#a9c0b8', (.018, -.05, 1.735), (.098, .092), .017, k=.02, rot=(.42, .1, 0))
    # the padding: put in by somebody in a hurry, on one side more than on the other
    S.ell('padL', SMOCK, (.225, .085, .985), (.205, .235, .225), k=.05, rot=(0, .25, 0)).ell('padL', SMOCK, (.3, .16, .87), (.115, .13, .115), k=.05).ell('padR', SMOCK, (-.165, .1, .885), (.135, .165, .15), k=.05)
    S.ell('armR', SMOCK, (-.27, .05, 1.79), (.1, .1, .085), k=.05).ell('chest', SMOCK, (.13, -.1, 1.34), (.075, .06, .07), k=.05)
    # the smock hangs over the legs
    for s, b, w in ((1, 'legL', .125), (-1, 'legR', .112)): S.cap(b, SMOCK, (s * .1, .01, .95), (s * .125, .0, .6), w + .02, w * 1.34, k=.09)
    for s, L in ((1, 'L'), (-1, 'R')):
        S.cap('leg' + L, SKIN, (s * .125, 0, .9), (s * .155, -.03, .54), .088, .056, k=.02).cap('shin' + L, SKIN, (s * .155, -.03, .54), (s * .158, .02, .13), .056, .036, k=.02).ell('shin' + L, SKIN, (s * .158, .03, .38), (.05, .062, .12), k=.03)
        S.ell('foot' + L, '#dcdcd4', (s * .165, -.06, .06), (.062, .135, .062), k=.02).bx('foot' + L, '#3f4a4e', (s * .165, -.045, .018), (.062, .15, .02), e=.018, k=.004)
        j = lambda n: JI[n + L]
        S.cap('arm' + L, SMOCK, j('arm'), tuple(A(*j('arm')) * .45 + A(*j('fore')) * .55), .083, .078, k=.045).cap('arm' + L, SKIN, j('arm'), j('fore'), .052, .043, k=.01).cap('fore' + L, SKIN, j('fore'), tuple(A(*j('fore')) * .5 + A(*j('hand')) * .5), .046, .04, k=.02).cap('fore' + L, GLOVE, tuple(A(*j('fore')) * .55 + A(*j('hand')) * .45), j('hand'), .0475, .033, k=.004)
        d = norm((A(*j('hand')) - A(*j('fore')))[None])[0]; hand(S, 'hand' + L, s, j('hand'), d, GLOVE, 1.5 if s > 0 else .3, .35 if s > 0 else 1.05, 1.22)
    def disp(v, n):
        x, y, z = v.T; ax = abs(x); d = .0016 * fbm(v, 40); W = ((z > 1.09) & (z < 1.3) & (ax < .2)); d += np.where(W, .0035 * np.sin(z * 170), 0)
        sm = ((z > .42) & (z < 1.09) & (ax < .5)) | ((z > 1.3) & (z < 1.75) & (ax < .24)); d += np.where(sm, .013 * np.sin(np.arctan2(y, x) * 9 + fbm(v, 5) * 5 + z * 7) * sstep(1.02, .7, z) + .007 * fbm(v * A(2.2, 2.2, .7), 9), 0)
        leg = (z > .12) & (z < .42) & (ax < .3); d += np.where(leg, .003 * np.abs(np.sin(z * 95 + x * 22 + np.sin(y * 30))), 0); g = ax > .56; d += np.where(g, .0022 * np.sin(z * 160 + x * 60) * sstep(1.0, 1.12, z), 0); return d
    def paint(v, n, c, ao):
        x, y, z = v.T; ax = abs(x); sk = np.exp(-((c - hexc(SKIN)) ** 2).sum(1) * 90); b = fbm(v, 7); c = mix(c, hexc('#8a4a5e'), sk * sstep(.18, .6, b) * .7); c = mix(c, hexc('#d8c25a'), sk * sstep(.2, .6, fbm(v + 4, 6)) * .4)
        leg = (z > .12) & (z < .42) & (ax < .3); c = np.where(leg[:, None], hexc('#d9d0b8') * (.82 + .18 * np.abs(np.sin(z * 95 + x * 22 + np.sin(y * 30))))[:, None], c); c = mix(c, hexc('#8d2f2a'), leg * sstep(.25, .6, fbm(v + 2, 9)) * .8)
        W = (z > 1.09) & (z < 1.3) & (ax < .2); c = np.where((W & (abs(x - .01) < .013) & (y < 0))[:, None], hexc('#6b5a48'), c)
        apr = (y < -.02) & (n[:, 1] < -.12) & (ax < .17 + .06 * sstep(1.2, .7, z)) & (z > .5) & (z < 1.6) & ~W; c = np.where(apr[:, None], hexc('#d8d2b4'), c)
        cl = ((z > .42) & (ax < .5) & (sk < .5) & ~W); s = fbm(v + 11, 4); c = mix(c, hexc('#8c7a3c'), cl * sstep(.15, .5, s) * .55); c = mix(c, hexc('#7a1f1c'), (apr | cl) * sstep(.3, .52, fbm(v * A(1, 1, .45) + 21, 8)) * (.85 * apr + .35)); c = mix(c, hexc('#4a4238'), cl * sstep(.85, .6, z) * .5)
        c = mix(c, hexc('#8d2f2a'), (ax > .62) * sstep(.2, .5, fbm(v + 31, 9)) * .7); return c * (.93 + .1 * fbm(v, 30))[:, None]
    body = S.build('injector_body', .0075, 21000, disp, paint, tau=.022, ctau=.0022)

    # ---- the head
    F = Sculpt(BN); F.at = H.copy(); L_, U_ = '#c2475a', '#b83c52'
    F.ell('head', SKIN, (0, .02, .05), (.096, .118, .112), k=.02).ell('head', SKIN, (0, -.03, -.025), (.079, .08, .105), k=.04).cap('head', SKIN, (.005, .05, -.17), (0, .035, -.05), .058, .058, k=.04).cap('jaw', SKIN, (.06, .01, -.065), (.02, -.065, -.12), .029, .024, k=.035).cap('jaw', SKIN, (-.058, .01, -.065), (-.012, -.065, -.12), .029, .024, k=.035)
    F.ell('jaw', SKIN, (.02, -.088, -.152), (.031, .034, .046), k=.018, rot=(.2, .25, 0))  # a chin that has started to travel
    F.ell('cheek', SKIN, (.063, -.076, -.002), (.041, .034, .031), k=.012, rot=(0, .5, 0)).ell('cheek', SKIN, (-.06, -.07, -.032), (.034, .031, .029), k=.012)
    F.cap('head', SKIN, (-.062, -.082, .058), (-.012, -.1, .05), .015, .014, k=.02).cap('head', SKIN, (.062, -.078, .085), (.012, -.1, .056), .015, .014, k=.02)
    F.ell('head', '#7a3a48', (.039, -.112, .031), (.031, .026, .024), k=.014, sub=True).ell('head', '#7a3a48', (-.037, -.11, .02), (.027, .024, .015), k=.012, sub=True)
    F.cap('head', '#c48a82', (.012, -.108, .054), (.063, -.09, .064), .0075, .006, k=.006).cap('head', '#b57d80', (-.012, -.108, .036), (-.06, -.09, .03), .0105, .009, k=.006).cap('head', '#c48a82', (.012, -.106, .008), (.06, -.09, .014), .006, .006, k=.006).cap('head', '#c48a82', (-.012, -.106, .006), (-.058, -.088, .008), .006, .006, k=.006)
    F.cap('head', SKIN, (0, -.1, .045), (.004, -.125, -.004), .0095, .0085, k=.014).ell('head', '#c77f77', (.005, -.128, -.01), (.0115, .011, .0085), k=.007)
    for s in (-1, 1): F.ell('head', SKIN, (.005 + s * .0125, -.118, -.013), (.0072, .010, .0062), k=.005).ell('head', '#3a1518', (.005 + s * .0065, -.128, -.019), (.0036, .006, .005), k=.003, sub=True)
    # lips
    F.ell('lips', U_, (.026, -.125, -.045), (.036, .033, .021), k=.012, rot=(.25, .28, 0)).ell('lips', U_, (-.023, -.122, -.049), (.034, .03, .0185), k=.01, rot=(.25, -.32, 0)).ell('lips', L_, (.004, -.132, -.093), (.056, .04, .0265), k=.014, rot=(-.15, .13, 0)).ell('lips', L_, (.032, -.14, -.092), (.033, .034, .028), k=.012).cap('lips', L_, (.062, -.09, -.064), (.05, -.11, -.055), .012, .014, k=.014).cap('lips', L_, (-.058, -.088, -.07), (-.045, -.108, -.062), .011, .013, k=.014)
    F.ell('lips', '#2a0a10', (.002, -.145, -.0695), (.05, .055, .0068), k=.006, rot=(0, .06, 0), sub=True)
    for s in (-1, 1): F.ell('head', SKIN, (s * .099, .018, .015), (.012, .024, .036), k=.01, rot=(0, s * -.22, s * .35)).ell('head', '#8a4a48', (s * .108, .012, .017), (.006, .013, .021), k=.006, sub=True)
    lines = [((.03, -.1, .1), (.085, -.045, .055)), ((-.03, -.1, .1), (-.085, -.045, .055)), ((.095, -.04, .03), (.07, -.06, -.1)), ((-.095, -.04, .03), (-.07, -.055, -.1)), ((.0, -.115, .11), (.0, -.11, .062)), ((.09, -.05, -.02), (.045, -.11, -.02)), ((-.09, -.05, -.05), (-.04, -.1, -.03))]
    def hd(v, n):
        p = v - H; z = p[:, 2]; up = sstep(.05, .075, z); d = .0007 * fbm(v, 70, 3); d -= .0013 * up * np.maximum(0, np.sin(p[:, 0] * 260 + fbm(v, 12) * 3)) * (p[:, 1] < 0) * sstep(.14, .1, z); lip = np.exp(-((p - A(0, -.14, -.07)) ** 2 / A(.055, .05, .04) ** 2).sum(1)); d -= .0016 * lip * np.maximum(0, np.sin(p[:, 0] * 430 + fbm(v, 25) * 2.5)) ** 3; nk = (z < -.1) & (p[:, 1] > -.035); d += nk * .0016 * np.sin(z * 260 + p[:, 0] * 30); return d
    def hp(v, n, c, ao):
        p = v - H; x, y, z = p.T; lipk = np.exp(-(((c - hexc(L_)) ** 2).sum(1)) * 30); c = mix(c, hexc('#7d1f3c'), lipk * sstep(.0, .5, fbm(v, 26)) * .55); c = mix(c, hexc('#f0a0a4'), lipk * sstep(.45, .95, n[:, 2]) * .45)
        sk = 1 - lipk; c = mix(c, hexc('#94506a'), sk * sstep(.12, .5, fbm(v + 3, 13)) * .55); c = mix(c, hexc('#cfae52'), sk * sstep(.2, .55, fbm(v + 7, 11)) * .4)
        for q in ((.063, -.095, .0), (-.06, -.09, -.032), (.0, -.13, -.05), (.02, -.11, -.15)): c = mix(c, hexc('#c0555a'), sk * np.exp(-(((p - A(*q)) / .034) ** 2).sum(1)) * .55)
        for s, zz in ((.039, .031), (-.037, .02)): c = mix(c, hexc('#5a2338'), sk * np.exp(-(((p - A(s, -.1, zz)) / A(.034, .04, .025)) ** 2).sum(1)) * .8)
        vein = np.abs(fbm(v * A(1, 1, .6) + 5, 16, 3)); c = mix(c, hexc('#5f5a8a'), sk * (vein < .035) * sstep(.02, .09, abs(x)) * .5)
        return c * (.95 + .07 * fbm(v, 60))[:, None]
    head = F.build('injector_head', .0033, 26000, hd, hp, tau=.011, ctau=.0016)

    # ---- hair: what is left of it, bleached and pulled up as tight as the face
    R = Sculpt(BN); R.at = H.copy(); HC = '#d8c892'; R.ell('head', HC, (0, .03, .056), (.1, .118, .112), k=.01).ell('head', HC, (.024, .045, .195), (.05, .048, .042), k=.02).ell('head', HC, (-.012, .07, .21), (.036, .036, .034), k=.015).cap('head', HC, (.01, .03, .15), (.018, .04, .19), .036, .03, k=.02); R.ell('head', HC, (0, -.13, .02), (.2, .1, .112), k=.012, sub=True).ell('head', HC, (0, .02, -.09), (.2, .2, .1), k=.012, sub=True).ell('head', HC, (-.085, -.02, .11), (.036, .05, .034), k=.01, sub=True)
    for i in range(16):
        a = rnd.uniform(-2.6, .5); x, y = math.cos(a) * .088, -math.sin(a) * .1 + .035; z = rnd.uniform(.01, .06); l = rnd.uniform(.05, .17); R.cap('head', HC, (x, y, z), (x * 1.18, y * 1.1 + .01, z - l), .0055, .002, k=.004)
    hair = R.build('injector_hair', .0036, 9000, lambda v, n: .0022 * np.sin(np.arctan2((v - H)[:, 0], (v - H)[:, 1] - .03) * 46 + fbm(v, 14) * 3), lambda v, n, c, ao: mix(c, hexc('#5a4a34'), np.clip(.45 + .7 * fbm(v * A(3, 3, .5), 16) + sstep(.08, .02, (v - H)[:, 2]) * .4, 0, 1) * .75), tau=.02)

    # ---- eyes, veneers, staples, stitches, tape, the syringe
    B = Bits(BN)
    def eye(dx, dz, big):
        look = norm(A(dx, -1, dz)[None])[0]
        def f(d):
            a = np.arccos(np.clip(d @ look, -1, 1)); c = np.where((a < big)[:, None], hexc('#050505'), np.where((a < .62)[:, None], hexc('#b8d8a0'), hexc('#efe3c8'))); red = (a > .66) & (np.abs(np.sin(np.arctan2(d[:, 0], d[:, 2]) * 9 + d[:, 1] * 5)) < .3); return np.where(red[:, None], hexc('#c0392f'), c)
        return dict(colf=f, look=look)
    B.ball(H + A(.039, -.088, .032), .0235, bone='head', seg=30, rings=40, glow=.08, **eye(.0, .02, .16)); B.ball(H + A(-.037, -.087, .02), .022, bone='head', seg=30, rings=40, glow=.08, **eye(.12, -.12, .3))
    for i in range(8): B.box(H + A(-.031 + i * .0088, -.121 - .012 * math.cos((i - 3.5) * .33), -.0655 + rnd.uniform(-.0015, .0015)), (.0042, .003, .0085), '#f4f2ea', 'head', (0, rnd.uniform(-.06, .06), (i - 3.5) * .16))
    def staples(SS, pts, inward, bone, w=.011, r=.0017, col='#c8ccd0', at=None, every=1):
        q = [SS.snap(p, inward(p)) for p in pts]
        for i, (p, n) in enumerate(q):
            t = q[min(i + 1, len(q) - 1)][0] - q[max(i - 1, 0)][0]; x = norm(np.cross(n, t)[None])[0]; a, b = p + x * w + n * r, p - x * w + n * r; B.rod(a, b, r, col, bone, 5); B.rod(a, a - n * .005, r, col, bone, 5); B.rod(b, b - n * .005, r, col, bone, 5)
        for a, b in zip(q, q[1:]): B.rod(a[0] + a[1] * .0004, b[0] + b[1] * .0004, .0013, '#6a1c20', bone, 4)
    to = lambda c: (lambda p: A(*c) - A(*p))
    staples(F, [(math.sin(t) * .14, -.13 * math.cos(t) - .02, .118 - .035 * abs(t)) for t in np.linspace(-1.25, 1.25, 17)], to((0, .02, .05)), 'head', .008)
    staples(F, [(.17, -.01 - .02 * i / 6, .03 - .15 * i / 6) for i in range(7)], to((0, .0, -.03)), 'head', .007); staples(F, [(-.17, -.0 - .02 * i / 6, .03 - .14 * i / 6) for i in range(7)], to((0, .0, -.03)), 'head', .007)
    staples(S, [(.47, .06 + .22 * i / 10, 1.13 - .26 * i / 10) for i in range(11)], to((.2, .09, .98)), 'padL', .02, .003); staples(S, [(-.36, .0 + .2 * i / 7, .96 - .05 * i / 7) for i in range(8)], to((-.16, .09, .9)), 'padR', .018, .003)
    for i in range(6): z = 1.115 + i * .031; B.rod((-.012, -.112, z), (.034, -.112, z), .004, '#b9a06a', 'chest'); B.ball((-.012, -.113, z), .006, '#8a7440', 'chest', 8, 6); B.ball((.034, -.113, z), .006, '#8a7440', 'chest', 8, 6)
    p, n = F.snap((.12, -.13, -.0), (-.4, .4, .0)); B.box(p + n * .001, (.021, .0012, .008), '#e8d6b8', 'cheek', frame(n, (1, 0, .4))); B.box(p + n * .0012, (.0205, .0012, .008), '#e8d6b8', 'cheek', frame(n, (-.3, 0, 1)))
    for a, b in lines:  # surgeon's marker, dashed
        a, b = A(*a), A(*b); m = max(2, int(np.linalg.norm(b - a) / .012)); q = [F.snap(tuple((a + (b - a) * t / m) * 1.5), tuple(-(a + (b - a) * t / m))) for t in range(m + 1)]
        for k in range(0, m, 2): B.rod(q[k][0], q[k + 1][0], .0017, '#33257e', 'head', 5)
    # name badge, turned over
    p, n = S.snap((.1, -.5, 1.5), (0, 1, 0)); B.box(p + n * .006, (.04, .004, .025), '#f0ede2', 'chest', frame(n, (1, 0, -.12))); B.box(p + n * .0105 + A(0, 0, .009), (.036, .001, .006), '#c43a4e', 'chest', frame(n, (1, 0, -.12)))
    # a syringe the size of a bicycle pump, held like a dagger that knows where it is going
    w = A(*JI['handR']); d = norm((w - A(*JI['foreR']))[None])[0]; o = w + d * .115; ax = norm(A(.1, -.98, .12)[None])[0]; X = lambda t: o + ax * t
    B.turn(X(-.17), X(.2), [(.0, 0), (.036, .0), (.038, .02), (.038, .97), (.034, 1), (0, 1)], '#bfe8c8', 'handR', 20, .12); B.turn(X(-.1), X(.196), [(.0, 0), (.0385, .0), (.0386, 1), (0, 1)], '#a8f03c', 'handR', 20, 1.1)
    for i in range(9): B.box(X(-.08 + i * .03) + A(-.036, 0, .012), (.004, .0012, .009 if i % 2 else .015), '#22302a', 'handR')
    B.turn(X(.2), X(.27), [(.034, 0), (.02, .3), (.012, .45), (.01, 1)], '#d8dcd8', 'handR', 16); B.turn(X(.27), X(.56), [(.0042, 0), (.0036, .95), (.0002, 1)], '#e8eef2', 'handR', 10); B.box(X(-.172), (.078, .007, .022), '#e4e8e4', 'handR', frame(ax, (0, 0, 1))); B.turn(X(-.36), X(-.1), [(.0, 0), (.013, 0), (.013, 1)], '#e4e8e4', 'handR', 12); B.turn(X(-.375), X(-.36), [(0, 0), (.036, .0), (.036, 1), (0, 1)], '#e4e8e4', 'handR', 18); B.ball(X(.565), .006, '#c8ff5a', 'handR', 10, 8, 2)
    return join([body, head, hair, B.out()]), JI
