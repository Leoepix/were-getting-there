"""Original South Philadelphia row modules for the shared Blender exporter.

Local metres, front +Z. Sills, steps and canopies stay inside the lot.
The mapper fits this 6 x 10 x 12 envelope to a cleared building rectangle.
"""

STONE = '#d7cbb4'
WHITE = '#f1ead7'
ZINC = '#474747'
BLACK = '#20252b'
PAINT = '#20453e'
GLASS = '#344959'
SKY = '#547280'


def build(emit):
    for kind in ('row', 'apartment', 'ornate'):
        parts = []

        def box(x, y, z, w, h, d, color):
            parts.append((x, y, z, w, h, d, color))

        def face(x, y, w, h, color, offset=.02, depth=.06):
            box(x, y, 5.18 + offset, w, h, depth, color)

        def sash(x, y, w, h, color, colonial=False):
            face(x, y, w+.16, h+.18, WHITE if colonial else STONE)
            face(x, y, w, h, color, .065)
            face(x, y-.03, w+.03, .082, WHITE, .105)
            if colonial:
                face(x, y, .054, h, WHITE, .11)
                face(x, y+h*.57, w+.30, .16, STONE, .08, .17)
            face(x, y-h*.5-.10, w+.34, .135, STONE, .085, .21)

        def door(x, base, top, color):
            h = top - base
            face(x, base+h*.5, 1.35, h+.16, STONE)
            face(x, base+h*.5, 1.13, h, color, .07)
            face(x, top-.30, .94, .38, SKY, .112)
            face(x, top-.57, 1.07, .1, WHITE, .112)
            face(x+.36, base+.95, .12, .16, '#d29f56', .156)
            if base > .1:
                for i in range(3):
                    depth = .75 - .21*i
                    box(x, (i+.5)*base/3, 5.18+depth/2, 1.59, base/3, depth, WHITE)

        # Walls meet their neighbors at the party line. The rear retains
        # a clear strip for windows and a service entrance inside the parcel.
        wall = {'row': '#a9553c', 'apartment': '#805041', 'ornate': '#8f4035'}[kind]
        box(0, 4.77, -.31, 6, 9.54, 10.98, wall)
        box(0, 9.60, -.31, 6, .12, 10.98, ZINC)
        box(0, 9.75, 5.07, 6, .50, .30, wall)
        box(0, 9.75, -5.64, 6, .45, .32, wall)
        for side in (-1, 1):
            box(side*2.91, 9.75, -.31, .18, .45, 10.36, wall)
        box(1.82, 9.81, -2.25, 1.25, .30, 1.36, '#777a76')
        box(-1.45, 1.23, -5.84, 1.18, 2.46, .10, PAINT)
        for y in ([6.6] if kind == 'row' else [4.65, 7.83]):
            for x in (-1.47, 1.47):
                box(x, y, -5.84, 1.29, 1.96, .10, GLASS)
                box(x, y-.99, -5.86, 1.42, .1, .19, STONE)

        if kind == 'row':
            # Flat-topped two-storey side-door row, with a deep first-floor
            # picture window and a striped metal hood over the marble stoop.
            face(0, .53, 6, 1.06, '#baac9e')
            door(-1.75, .74, 3.88, PAINT)
            sash(.99, 2.63, 2.81, 2.22, GLASS)
            for x in (.17, 1.81):
                face(x, 2.63, .09, 2.25, WHITE, .12)
            face(.99, .56, 1.45, .46, BLACK, .07)
            for i in range(7):
                box(-2.53+i*.26, 4.11, 5.535, .26, .13, .77,
                    '#507772' if i % 2 == 0 else WHITE)
            for x in (-1.48, 1.48):
                sash(x, 6.91, 1.55, 2.32, SKY)
            face(0, 9.19, 6, .42, PAINT, .09, .21)
            face(0, 9.53, 6, .22, WHITE, .16, .38)
            for i in range(9):
                face(-2.68+i*.67, 9.02, .17, .34, STONE, .18, .20)

        elif kind == 'apartment':
            # South 9th Street shop conversion, upper flats and a separate
            # stair door. No brand or shop name is baked into the mesh.
            face(0, 1.52, 6, 3.04, PAINT)
            door(2.1, .08, 2.69, '#733a2a')
            face(-.81, 1.60, 4.02, 2.22, GLASS, .08)
            for x in (-2.77, -1.53, -.24, 1.14):
                face(x, 1.47, .10, 2.68, STONE, .13)
            face(-.81, 2.31, 4, .09, STONE, .14)
            face(.46, .31, 1.18, .58, GLASS, .09)
            face(-.81, 2.98, 4.25, .39, '#b9492f', .32, .77)
            for i in range(6):
                face(-2.52+.68*i, 2.81, .34, .24, WHITE, .70, .06)
            for y in (4.60, 7.68):
                for x in (-1.89, 0, 1.89):
                    sash(x, y, 1.14, 1.83, SKY if x else GLASS)
            for x in (-2.81, 2.81):
                face(x, 6.26, .28, 6.16, '#a1664c', .055, .13)
            face(0, 9.30, 6, .36, STONE, .10, .26)
            face(0, 9.78, 6, .20, PAINT, .14, .31)

        else:
            # Queen Village townhouse. Three aligned bays, diminishing
            # upper sashes, paneled surround, frieze and projecting cornice.
            face(0, .38, 6, .76, '#887266')
            door(-1.83, .59, 3.06, '#27394b')
            for x in (-2.51, -1.15):
                face(x, 1.83, .17, 2.61, WHITE, .12, .19)
            face(-1.83, 3.20, 1.78, .21, WHITE, .18, .44)
            for y, h in ((2.03, 1.84), (5.24, 1.79), (8.01, 1.41)):
                for x in (-1.83, 0, 1.83):
                    if x < 0 and y < 3:
                        continue
                    sash(x, y, .98, h, GLASS, colonial=True)
            face(0, 3.56, 6, .12, '#c38c69', .055, .15)
            face(0, 6.75, 6, .12, '#c38c69', .055, .15)
            face(0, 9.44, 6, .32, STONE, .08, .21)
            face(0, 9.76, 6, .22, WHITE, .18, .40)
            for i in range(12):
                face(-2.75+i*.5, 9.39, .18, .20, WHITE, .20, .14)

        emit('south_' + kind, parts)
