"""Four original Center City towers. Fit the complete 10-high shape to tip height.

X and Z are normalized independently for the lot. Each prism uses the shared
region exporter. The long face with its lobby faces local +Z.
"""
from math import atan2, hypot

SILVER = '#c2d5e0'
STEEL = '#8da6b6'
DARK = '#294259'
LIGHT = '#ecf7fc'
WARM = '#e7c88b'
LOBBY = '#456477'


def build(emit):
    for name in ('comcast', 'tech', 'one', 'two'):
        parts = []

        def prism(x, low, z, width, high, depth, color):
            parts.append((x, (low+high)/2, z, width, high-low, depth, color))

        def diagonal(x1, y1, x2, y2, z, color, width=.052):
            dx, dy = x2-x1, y2-y1
            parts.append(((x1+x2)/2, (y1+y2)/2, z, hypot(dx, dy),
                          width, .055, color, atan2(dy, dx)))

        def bands(bottom, top, w, d, n, color):
            for j in range(n):
                y = bottom + j*(top-bottom)/n
                prism(0, y, 0, w+.034, y+.025, d+.046,
                      SILVER if j and j % 12 == 0 else color)

        def lobby(w, d, h):
            prism(0, 0, 0, w, h, d, LOBBY)
            for i in range(-5, 6):
                prism(i*w/12, 0, 0, .057, h, d+.09, STEEL)
            for i in (-1, 1):
                prism(0, 0, i*(d/2+.066), 1.27, h*.45, .06, DARK)
                for x in (-.37, .37):
                    prism(x, .01, i*(d/2+.102), .36, h*.38, .035, WARM)
            prism(0, h*.47, 0, 2.52, h*.51, 11.91, SILVER)
            prism(0, h-.045, 0, w+.12, h, d+.14, SILVER)

        if name == 'comcast':
            lobby(5.76, 10.94, 1.2)
            # Broad, bright corners and a silvery notched crown.
            for i in range(4):
                w, d = 5.78-.25*i, 10.91-.37*i
                base = 1.2+1.95*i
                top = base+1.95
                prism(0, base, 0, w, top, d, '#7598ad')
                bands(base, top, w, d, 12, '#55778b')
                for side in (-1, 1):
                    prism(side*(w/2-.18), base, 0, .392, top, d+.11, '#a7c3d3')
                    prism(0, base, side*(d/2-.48), w+.085, top, .85, '#9bb7c9')
                if i < 3:
                    prism(0, base+.20, d/2+.07, 2.63, base+.73, .10, DARK)
                    for x in (-.81, 0, .81):
                        prism(x, base+.23, d/2+.14, .76, base+.70, .06, '#75abbf')
            prism(0, 9, 0, 4.84, 10, 9.34, '#517384')
            for x in (-1.69, 1.69):
                prism(x, 9, 0, 1.58, 10, 9.74, SILVER)
                for dx in (-.52, 0, .52):
                    prism(x+dx, 9, 0, .048, 10, 9.80, LIGHT)
            prism(0, 9.955, 0, 5.0, 10, 9.81, LIGHT)

        elif name == 'tech':
            lobby(5.79, 11.06, .62)
            prism(0, .62, 0, 5.58, 6.76, 10.84, '#587786')
            bands(.62, 6.76, 5.58, 10.84, 42, DARK)
            for x in (-2.70, -1.34, 0, 1.34, 2.70):
                prism(x, .62, 0, .10, 6.76, 11.0, STEEL)
            for i in range(7):
                y = .62 + .875*i
                for sign in (-1, 1):
                    for side in (-1, 1):
                        diagonal(1.35*side, y, 2.70*side, y+.875,
                                 sign*5.55, SILVER)
                        diagonal(1.35*side, y, 0, y+.875,
                                 sign*5.55, SILVER)
                prism(0, y, 0, 5.75, y+.045, 11.14, SILVER)
            # The hotel steps back from the offices. The service spine
            # continues into a small illuminated glass lantern at the tip.
            prism(0, 6.76, 0, 5.12, 8.68, 9.94, '#82a3b0')
            bands(6.76, 8.68, 5.12, 9.94, 14, LOBBY)
            for i in range(-5, 6):
                prism(.48*i, 6.76, 0, .058, 8.68, 10.01, SILVER)
            prism(0, 8.68, 0, 5.19, 8.73, 10.02, SILVER)
            prism(-2.32, .62, 0, 1.20, 8.92, 3.18, STEEL)
            prism(-2.83, .62, 0, .25, 8.92, 1.67, DARK)
            prism(-2.47, 8.92, 0, .78, 10, 1.51, LIGHT)
            for x in (-2.86, -2.08):
                prism(x, 8.92, 0, .055, 10, 1.60, SILVER)

        else:
            one = name == 'one'
            lobby(5.8, 11.4, .52)
            base = 7.32 if one else 7.94
            glass = '#486c95' if one else '#496782'
            # Interlocking shafts give the long faces projecting ribs.
            prism(0, .52, 0, 5.60, base, 10.30, glass)
            prism(0, .52, 0, 3.82, base, 11.22, '#537fa4')
            prism(0, .52, 0, 5.91, base, 7.06, '#537fa4')
            for w, d in ((5.63, 10.33), (3.86, 11.28), (5.94, 7.10)):
                bands(.52, base, w, d, 48 if one else 50, DARK)
            for side in (-1, 1):
                for x, d in ((2.71, 10.46), (1.86, 11.39), (.36, 11.40)):
                    prism(side*x, .52, 0, .095, base, d, SILVER)
                for z in (3.43, 1.04):
                    prism(0, .52, side*z, 5.99, base, .14, SILVER)
            # Nested blue-glass pyramids. Two has a wider blunt top.
            end = 8.86 if one else 9.88
            tip = .46 if one else 1.55
            for level in range(4):
                a = base + (end-base)*level/4
                b = base + (end-base)*(level+1)/4
                w = 5.63 - (5.63-tip)*level/4
                u = 5.63 - (5.63-tip)*(level+1)/4
                for j in range(6):
                    r = w-(w-u)*j/6
                    prism(0, a+(b-a)*j/6, 0, r, a+(b-a)*(j+1)/6,
                          r*1.87, SILVER if j == 0 else '#5885a7')
                for side in (-1, 1):
                    for face in (-1, 1):
                        diagonal(side*w*.47, a, side*u*.47, b,
                                 face*w*.94, LIGHT, .056)
            prism(0, end, 0, tip, end+.09, tip*1.85, SILVER)
            if one:
                prism(0, 8.95, 0, .21, 9.43, .40, STEEL)
                prism(0, 9.43, 0, .11, 9.98, .20, LIGHT)
                prism(0, 9.98, 0, .14, 10, .24, '#f0554e')
            else:
                prism(0, 9.97, 0, 1.23, 10, 2.41, STEEL)
        emit('tower_' + name, parts)
