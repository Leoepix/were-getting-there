"""spa_people.py - the Injector (an invented monster: nobody's likeness) and Shukun, sculpted for the med spa in Fairmount."""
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

# ------------------------------------------------------------------ Shukun
JS = dict(root=(0, 0, .98), chest=(0, 0, 1.13), head=(0, .005, 1.45), jaw=(0, -.03, 1.53), armL=(.158, 0, 1.372), foreL=(.255, .012, 1.13), handL=(.33, -.03, .9), armR=(-.158, 0, 1.372), foreR=(-.255, .012, 1.13), handR=(-.33, -.03, .9), legL=(.083, 0, .93), shinL=(.1, -.008, .53), footL=(.104, .014, .15), legR=(-.083, 0, .93), shinR=(-.1, -.008, .53), footR=(-.104, .014, .15), lips=(0, -.09, 1.55), padL=(.1, 0, .97), padR=(-.1, 0, .97), cheek=(0, -.08, 1.57))
def shukun():
    PK, PS, SK, HC, BT, FL, SO = '#f0bcc5', '#eeb2be', '#dfae8e', '#1d1715', '#ec92ab', '#f29cb4', '#ee9db8'; S = Sculpt(BN); C = A(0, -.012, 1.6); rg = np.random.default_rng(5)
    # sweatshirt: full length, soft, with a wide folded collar; the hem sits on the hips, over the waistband
    S.ell('chest', PK, (0, .002, 1.27), (.132, .1, .17), k=.05).cap('chest', PK, (.122, .004, 1.378), (-.122, .004, 1.378), .05, .05, k=.05).cap('root', PK, (0, .0, 1.17), (0, .002, 1.02), .121, .139, k=.05, flat=(1, .8, 1)).tor('root', '#edb4be', (0, .002, .985), (.137, .11), .0145, k=.01)
    S.cap('head', SK, (0, .012, 1.37), (0, .002, 1.53), .042, .04, k=.012).ell('chest', SK, (0, -.004, 1.408), (.085, .058, .03), k=.02).tor('chest', PK, (0, -.012, 1.412), (.09, .068), .0135, k=.008, rot=(.3, 0, 0)).tor('chest', '#eebfc6', (0, -.018, 1.394), (.104, .08), .013, k=.012, rot=(.36, .05, 0))
    # sweatpants: a gathered waistband, roomy legs, big flapped pockets on the thighs, bunched up over the boots
    S.tor('root', '#e9aeba', (0, .002, .958), (.124, .097), .013, k=.01).ell('root', PS, (0, .004, .875), (.136, .105, .09), k=.04)
    for s, L in ((1, 'L'), (-1, 'R')):
        j = lambda n: JS[n + L]; P = lambda t: tuple(A(*j('fore')) * (1 - t) + A(*j('hand')) * t)
        S.cap('arm' + L, PK, j('arm'), j('fore'), .055, .047, k=.045).cap('fore' + L, PK, j('fore'), P(.82), .049, .043, k=.03).cap('fore' + L, PK, P(.8), P(.9), .044, .036, k=.012).tor('fore' + L, '#e8a9b5', P(.95), (.03, .031), .0085, k=.008, rot=(.17, s * -.3, 0))
        d = norm((A(*j('hand')) - A(*j('fore')))[None])[0]; hand(S, 'hand' + L, s, tuple(A(*j('hand')) + d * .012), d, SK, .4, .35, .78)
        S.cap('leg' + L, PS, (s * .082, .002, .9), (s * .1, -.006, .55), .091, .083, k=.045).cap('shin' + L, PS, (s * .1, -.006, .56), (s * .102, .002, .505), .085, .084, k=.03).tor('shin' + L, PS, (s * .102, .002, .508), (.062, .064), .024, k=.02)
        w = (0, s * .05, 0); S.bx('leg' + L, '#edb8c2', (s * .172, .004, .66), (.02, .062, .078), e=.014, k=.012, rot=w).bx('leg' + L, '#e9b0bb', (s * .1785, .004, .722), (.0195, .067, .023), e=.009, k=.004, rot=w).cap('leg' + L, '#e6a9b5', (s * .195, .004, .688), (s * .19, .004, .595), .005, .005, k=.006)
    def disp(v, n):
        x, y, z = v.T; ax = abs(x); leg = z < .955; arm = ax > .155 + (z > 1.3) * .03; q = v * A(1.1, 1.1, 2.4); r = 1 - np.abs(fbm(q, 8)) * 2.4; d = .0052 * (np.clip(r, 0, 1) ** 2.2 - .4) * np.where(leg, 1, .8) + .0016 * fbm(v, 26)
        # cloth bunches where it is held: over the boots, behind the knees, at the elbows and above the hem
        b = sstep(.62, .5, z) * leg + sstep(1.09, 1.0, z) * (~leg) * (~arm) + arm * (np.exp(-((z - 1.12) / .07) ** 2) + sstep(1.02, .94, z)) * (z > .9); d += b * (.0046 * np.sin(z * 105 + fbm(v, 7) * 7) + .002 * np.sin(z * 190 + fbm(v, 9) * 6))
        rib = (abs(z - .985) < .018) & (~arm) | (abs(z - .962) < .012) & (~arm); d += np.where(rib, .0016 * np.sin(np.arctan2(y, x) * 84), 0); return np.where((z > 1.375) & (ax < .11) | (z < .905) & (ax > .28), .0, d)
    def paint(v, n, c, ao):
        x, y, z = v.T; skin = (z > .9) & (c[:, 1] < c[:, 0] * .8); h = .5 + .5 * fbm(v * A(1, 1, 1.4), 30, 4); f = 1 - np.abs(fbm(v * A(1.1, 1.1, 2.4), 7)) * 2.2; k = mix(c * (.9 + .1 * np.clip(f, 0, 1))[:, None], hexc('#fbe6e6'), np.clip(h - .32, 0, 1) * .62); c = np.where(skin[:, None], c, k)
        # seams: down the outside and inside of the legs, round the pocket flaps
        s = np.exp(-(((abs(x) - .1) + .0) / .0022) ** 2) * (z < .87) * (z > .52) * (y > .03); return mix(c, hexc('#d998a6'), s * .55)
    body = S.build('shukun_body', .0056, 26000, disp, paint, tau=.018, ctau=.002)
    # the boots: knee high, laced to the top, on a thick lugged sole with a block heel
    Q = Sculpt(BN)
    for s, L in ((1, 'L'), (-1, 'R')):
        X = s * .103; a, b = 'shin' + L, 'foot' + L; Q.cap(a, BT, (X, .012, .47), (X, .016, .29), .061, .054, k=.01).cap(a, BT, (X, .016, .3), (X, .02, .16), .054, .043, k=.02).ell(b, BT, (X, .022, .118), (.044, .054, .05), k=.03).cap(b, BT, (X, .0, .125), (X + s * .003, -.075, .098), .043, .038, k=.03).ell(b, BT, (X + s * .004, -.092, .096), (.046, .052, .036), k=.02).cap(a, '#f0a3bd', (X, -.05, .455), (X, -.028, .2), .0145, .0135, k=.01)
        Q.bx(b, SO, (X + s * .003, -.066, .046), (.0475, .078, .03), e=.02, k=.006).bx(b, SO, (X, .036, .046), (.0425, .042, .042), e=.012, k=.006).bx(b, SO, (X + s * .002, -.02, .062), (.045, .08, .012), e=.008, k=.006).tor(a, '#f7b4c6', (X, .011, .47), (.063, .065), .022, k=.01)
        for i in range(6): y = -.13 + i * .023; [Q.bx(b, SO, (X + e * .036 + s * .003, y, .012), (.0185, .0085, .011), e=.003, k=.006) for e in (-1, 1)]
        for y in (.01, .036, .062): Q.bx(b, SO, (X, y, .01), (.0425, .0095, .009), e=.003, k=.003)
    def bdisp(v, n): z = v[:, 2]; return np.where(abs(z - .47) < .036, .006 * noise(v, 62) + .004 * noise(v, 130), np.where(z > .14, .0009 * np.sin(z * 120 + fbm(v, 9) * 5) * (fbm(v, 11) > -.1), 0))
    def bpaint(v, n, c, ao):
        x, y, z = v.T; ax = abs(x) - .103; c = c * (.97 + .05 * fbm(v, 40))[:, None]; c = mix(c, hexc('#ffd6e0'), (abs(z - .47) < .036) * np.clip(.45 + .5 * noise(v, 78), 0, 1)); st = np.exp(-((z - .079) / .0016) ** 2) * .6 + np.exp(-(ax / .0016) ** 2) * (y > .02) * (z > .1) * (z < .43) * .7; return mix(c, hexc('#c9678a'), st)
    boots = Q.build('shukun_boots', .0044, 14000, bdisp, bpaint, tau=.012, ctau=.0016)
    # head
    F = Sculpt(BN); F.at = C.copy(); LP = '#c8716c'
    F.ell('head', SK, (0, .014, .035), (.077, .094, .092), k=.02).ell('head', SK, (0, -.026, -.008), (.0665, .066, .076), k=.04).cap('jaw', SK, (.043, -.004, -.043), (.0, -.054, -.069), .0225, .0175, k=.034).cap('jaw', SK, (-.043, -.004, -.043), (.0, -.054, -.069), .0225, .0175, k=.034).cap('head', SK, (0, .02, -.16), (0, .02, -.03), .041, .042, k=.03)
    for s in (-1, 1):
        F.ell('cheek', SK, (s * .037, -.061, -.017), (.025, .021, .022), k=.024).ell('head', SK, (s * .0305, -.09, .0108), (.0195, .013, .0082), k=.01, sub=True).cap('head', '#d3a083', (s * .0125, -.087, .0154), (s * .0485, -.0752, .0176), .0052, .0042, k=.006).cap('head', '#d6a288', (s * .0135, -.0848, .0036), (s * .046, -.0752, .0064), .0038, .0032, k=.007)
        F.cap('head', '#6a4d40', (s * .0165, -.0915, .0325), (s * .033, -.0882, .0352), .0012, .0016, k=.002).cap('head', '#6a4d40', (s * .033, -.0882, .0352), (s * .051, -.0765, .032), .0016, .0009, k=.002)
        F.ell('head', SK, (s * .0072, -.092, -.0165), (.0042, .0052, .0036), k=.006).ell('head', '#8a5244', (s * .0038, -.0968, -.0198), (.0014, .0024, .0013), k=.002, sub=True).ell('head', SK, (s * .079, .014, .002), (.009, .017, .027), k=.008, rot=(0, s * -.15, s * .35))
    F.cap('head', SK, (0, -.08, .02), (0, -.0945, -.012), .0064, .0068, k=.016).ell('head', SK, (0, -.0955, -.0145), (.0068, .0066, .0056), k=.01)
    F.ell('lips', LP, (.0065, -.0858, -.0425), (.0118, .0062, .0036), k=.004, rot=(0, .13, .22)).ell('lips', LP, (-.0065, -.0858, -.0425), (.0118, .0062, .0036), k=.004, rot=(0, -.13, -.22)).ell('lips', LP, (0, -.0852, -.0492), (.0142, .0074, .0045), k=.004)
    def hp(v, n, c, ao):
        p = v - C; x, y, z = p.T
        for s in (-1, 1): c = mix(c, hexc('#dd8574'), np.exp(-(((p - A(s * .045, -.07, -.016)) / .023) ** 2).sum(1)) * .34); c = mix(c, hexc('#a8705c'), np.exp(-(((p - A(s * .034, -.083, .017)) / A(.02, .02, .0055)) ** 2).sum(1)) * .3)
        c = mix(c, hexc('#6d3033'), np.exp(-((z + .0458 - 3.0 * x * x) / .0011) ** 2) * (abs(x) < .0185) * (y < -.07) * .85)
        return mix(c, hexc('#d98f78'), np.exp(-(((p - A(0, -.104, -.014)) / .012) ** 2).sum(1)) * .3) / (np.maximum(ao, .3) ** .45)[:, None]
    # an even mesh, not a thinned one: thin triangles make the lips and chin look ragged. What the hat and hair cover is left out
    head = F.build('shukun_head', .0026, 1e9, None, hp, tau=.011, ctau=.0008); p = head['v'] - C; on = (p[:, 2] < .062) & (p[:, 1] < .022) & ((p[:, 2] > -.115) | (p[:, 2] < -.2)); I = head['i'][on[head['i']].all(1)]; u, k = np.unique(I, return_inverse=True); head = {**{a: head[a][u] for a in 'vncwg'}, 'i': k.reshape(-1, 3)}
    # long dark hair: a smooth body of it for the shape, and a couple of hundred single locks laid over that for the look
    R = Sculpt(BN); R.at = C.copy(); R.ell('head', HC, (0, .02, .038), (.087, .1, .096), k=.01)
    def curve(pts, m):
        p = [A(*q) for q in pts]; p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]; out = []
        for t in np.linspace(0, len(pts) - 1 - 1e-4, m): i = int(t); u = t - i; a, b, c, d = p[i:i + 4]; out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
        return out
    def side(s, t):  # t: 0 at the face, 1 behind the ear
        f = max(0, 1 - t * 1.6); return [(s * (.072 + .008 * t), -.052 + .11 * t, .045), (s * (.092 + .008 * t), -.058 + .13 * t, -.06), (s * (.112 + .02 * t), -.082 * f + .06 * t, -.16), (s * (.108 + .03 * t), -.124 * f + .105 * t, -.26), (s * (.082 + .046 * t), -.134 * f + .118 * t, -.37), (s * (.058 + .056 * t), -.136 * f + .112 * t, -.46)]
    def back(u): return [(u * .07, .1 - .035 * u * u, .03), (u * .094, .118 - .034 * u * u, -.09), (u * .122, .132 - .03 * u * u, -.2), (u * .128, .13 - .024 * u * u, -.31), (u * .112, .124 - .02 * u * u, -.42), (u * .088, .116 - .016 * u * u, -.52 + .05 * u * u)]
    for s in (-1, 1):
        for i in range(9): q = curve(side(s, i / 8), 11); [R.cap('head' if j < 3 else 'chest', HC, a, b, .013 * (1 - .055 * j), .013 * (1 - .055 * (j + 1)), k=.03) for j, (a, b) in enumerate(zip(q, q[1:]))]
    for i in range(10): q = curve(back(i / 4.5 - 1), 11); [R.cap('head' if j < 3 else 'chest', HC, a, b, .02 * (1 - .055 * j), .02 * (1 - .055 * (j + 1)), k=.03) for j, (a, b) in enumerate(zip(q, q[1:]))]
    R.ell('head', HC, (0, -.078, -.012), (.057, .082, .09), k=.012, sub=True)
    hv = lambda v: np.arctan2(v[:, 0], v[:, 1] + .02) * 70 + fbm(v * A(1, 1, .3), 8) * 5
    hair = R.build('shukun_hair', .0042, 9000, lambda v, n: .0014 * np.sin(hv(v)), lambda v, n, c, ao: mix(c, hexc('#3a2b24'), np.clip(.5 + .5 * np.sin(hv(v)), 0, 1) * .4), tau=.045)
    HB = Bits(BN); wh, wc = (np.eye(len(BN), dtype=np.float32)[BN.index(q)] for q in ('head', 'chest')); m = 12
    for i in range(230):
        w = rg.uniform(-1, 1, 8); base = back(w[0]) if i < 105 else side(1 if i % 2 else -1, abs(w[0]) ** 1.3); q = curve(base, m); fl = i > 212; q = np.array(q); t = np.linspace(0, 1, m)[:, None]; mid = A(0, .02, 0); o = q - mid; o[:, 2] = 0; o = norm(o)
        q = q + o * ((.0155 if i < 105 else .0165) * (1 - .4 * t) + .004 * w[1] + (.014 * t if fl else 0)) + np.cross(o, A(0, 0, 1)) * (.009 * np.sin(t * (5 + 2.5 * w[2]) + w[3] * 3) * t + .006 * w[4] * t); q[:, 2] -= (t[:, 0] ** 3) * (.05 * w[5] - .01); q = q + C
        r0 = .0052 + .0022 * w[6]; tan = norm(np.gradient(q, axis=0)); sd = norm(np.cross(tan, o)); V, N, I = [], [], []
        for j in range(m):
            r = r0 * math.sin(math.pi * min(1, .3 + j / (m - 1) * .72)) ** .7 + .0002; V += [q[j] - sd[j] * r * 1.5, q[j] + o[j] * r * .6, q[j] + sd[j] * r * 1.5, q[j] - o[j] * r * .5]; N += [-sd[j] + o[j] * .6, o[j], sd[j] + o[j] * .6, -o[j]]
            if j: a, b = (j - 1) * 4, j * 4; I += [z for e in range(4) for z in ((a + e, a + (e + 1) % 4, b + (e + 1) % 4), (a + e, b + (e + 1) % 4, b + e))]
        zz = np.repeat(q[:, 2] - C[2], 4); f = sstep(-.03, -.17, zz)[:, None]; HB.put(V, N, I, mix(np.tile(hexc(HC), (m * 4, 1)), hexc('#5a4335'), np.full(m * 4, .12 + .3 * max(0, w[7]))), wh * (1 - f) + wc * f)
    # the hat: a deep sherpa bucket with a fat rolled brim, tipped back off the face
    T = Sculpt(BN); T.at = C + A(0, .008, .022); CR = '#eedfbd'; T.ell('head', CR, (0, .026, .115), (.104, .115, .092), k=.03).tor('head', CR, (0, .024, .112), (.092, .102), .024, k=.014, rot=(.16, 0, 0)).tor('head', CR, (0, .014, .068), (.097, .11), .0315, k=.007, rot=(.16, 0, 0)).ell('head', CR, (0, .02, .0), (.083, .098, .058), k=.01, sub=True)
    curl = lambda v: np.abs(noise(v, 84)) + .7 * np.abs(noise(v + 3, 150))
    hat = T.build('shukun_hat', .0036, 15000, lambda v, n: 0.0068 * (curl(v) - .35), lambda v, n, c, ao: mix(c * .9, hexc('#fffaf0'), np.clip(curl(v) * 1.1, 0, 1)), tau=.02)
    B = Bits(BN)
    def eye(d):
        a = np.arccos(np.clip(d @ A(0, -1, 0), -1, 1)); hi = np.arccos(np.clip(d @ norm(A(.22, -1, .28)[None])[0], -1, 1)); return np.where((hi < .12)[:, None], hexc('#ffffff'), np.where((a < .3)[:, None], hexc('#0c0806'), np.where((a < .68)[:, None], hexc('#3f271b'), hexc('#f3ede6'))))
    GL = '#a59b97'
    for s in (-1, 1):
        B.ball(C + A(s * .0305, -.0752, .0106), .0134, eye, 'head', 30, 38, .04); B.string([C + A(s * (.0125 + .037 * t), -.0898 + .0145 * t * t - .0012, .0118 + .0036 * math.sin(math.pi * min(1, t * .85 + .12)) + .0034 * t) for t in np.linspace(0, 1, 8)], .0011, '#1a110e', 'head', 5)
        q = [C + A(s * .0345 + .0275 * math.cos(a) * (1 + .05 * math.cos(2 * a)), -.1075 + .014 * ((s * .0345 + .0275 * math.cos(a)) / .062) ** 2, .0065 + .0235 * math.sin(a)) for a in np.linspace(0, math.tau, 29)]; B.string(q, .00085, GL, 'head', 6); B.rod(C + A(s * .062, -.094, .013), C + A(s * .084, .012, .012), .0012, GL, 'head', 5); B.rod(C + A(s * .0095, -.1055, -.002), C + A(s * .0085, -.098, -.006), .0011, GL, 'head', 5)
        X = s * .103; b = 'shin' + ('L' if s > 0 else 'R'); fr = lambda z, e: (X + e * (.021 if z > .2 else .018), Q.snap((X + e * .021, -.4, z), (0, 1, 0))[0][1] - .0035, z); Z = [.432 - i * .0265 for i in range(12)]; row = [(fr(z, -1), fr(z, 1)) for z in Z]
        for i, (l, r) in enumerate(row):
            bn = b if Z[i] > .16 else b.replace('shin', 'foot')
            for o in (l, r): B.ball(o, .0036, '#fbdbe4', bn, 8, 6)
            if i < 11: B.rod(A(*l) - A(0, .003, 0), A(*row[i + 1][1]) - A(0, .003, 0), .0024, '#fbe3ea', bn, 6); B.rod(A(*r) - A(0, .0045, 0), A(*row[i + 1][0]) - A(0, .0045, 0), .0024, '#fbe3ea', bn, 6)
        y = row[0][0][1] - .006
        for e in (-1, 1): B.string([(X, y, .434), (X + e * .022, y - .012, .45), (X + e * .032, y - .01, .436), (X + e * .02, y - .008, .426), (X, y, .432)], .0022, '#fbe3ea', b, 6); B.string([(X, y, .432), (X + e * .014, y - .01, .4), (X + e * .024, y - .006, .36), (X + e * .022, y - .006, .335)], .0021, '#fbe3ea', b, 6)
        for t in (-.04, .048): p, n = S.snap((s * .4, t, .722), (-s, 0, 0)); B.ball(p, (.002, .005, .005), '#e2a0af', 'leg' + ('L' if s > 0 else 'R'), 10, 6)
    B.string([C + A(-.0085, -.107, .0105), C + A(0, -.1095, .0145), C + A(.0085, -.107, .0105)], .0012, GL, 'head', 6)
    y = float(S.snap((0, -.4, .93), (0, 1, 0))[0][1]) - .003
    for e in (-1, 1): B.string([(0, y - .002, .955), (e * .01, y - .004, .935), (e * .016, y - .003, .9), (e * (.02 if e > 0 else .012), y - .004, .855 if e > 0 else .84)], .0029, '#fff0f3', 'root', 7); B.ball((e * (.02 if e > 0 else .012), y - .004, .853 if e > 0 else .838), .0042, '#fff0f3', 'root', 8, 6)
    return join([body, boots, head, hair, HB.out(), hat, B.out()]), JS
