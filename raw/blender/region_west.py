"""West Philadelphia street facades. +Z faces the street, Y is height.

Build with the regional Blender exporter. The entry stairs, bay and porch
all fit inside the lot. Adjacent row houses can share the two side walls.
"""
from math import atan2, hypot

BRICK = '#974f3b'
CLAY = '#ae6946'
PARCHMENT = '#e7d7af'
ASH = '#8a8479'
GLASS = '#374c59'
BLUE = '#50727e'
SLATE = '#424852'
COPPER = '#40665e'
IRON = '#30373c'
BERRY = '#703332'
OAK = '#784633'
STONE = '#b9a590'
GOLD = '#dca759'


class House:
    def __init__(self):
        self.parts = []

    def block(self, x, y, z, w, h, d, color):
        self.parts.append((x, y, z, w, h, d, color))

    def beam(self, x1, y1, x2, y2, z, thickness, depth, color):
        self.parts.append(((x1+x2)/2, (y1+y2)/2, z, hypot(x2-x1, y2-y1),
                           thickness, depth, color, atan2(y2-y1, x2-x1)))

    def sash(self, x, y, front, width, height, trim=PARCHMENT, glass=GLASS):
        b = self.block
        b(x, y, front+.035, width, height, .07, trim)
        b(x, y, front+.085, width-.14, height-.17, .04, glass)
        b(x, y+.08, front+.12, width-.11, .065, .035, trim)
        b(x, y-height/2, front+.11, width+.16, .11, .23, STONE)

    def entry(self, x, floor, front, color):
        b = self.block
        b(x, floor+1.24, front+.05, 1.22, 2.48, .10, PARCHMENT)
        b(x, floor+1.09, front+.12, 1.02, 2.18, .06, color)
        b(x, floor+2.31, front+.11, 1.03, .16, .04, GLASS)
        b(x, floor+1.5, front+.17, .73, .96, .05, BLUE)
        b(x+.37, floor+.94, front+.19, .095, .1, .11, GOLD)

    def stoop(self, x, width, height, start, count):
        run = (5.98-start)/count
        for i in range(count):
            rise = height*(count-i)/count
            self.block(x, rise/2, start+(i+.5)*run, width, rise, run, ASH)

    def porch(self, trim, floor, canopy):
        b = self.block
        b(0, floor/2, 4.22, 5.84, floor, 1.64, ASH)
        b(0, floor-.07, 4.24, 5.93, .14, 1.72, STONE)
        self.stoop(-1.72, 1.54, floor, 5.10, 4)
        b(0, canopy, 4.29, 5.98, .23, 1.78, SLATE)
        b(0, canopy-.18, 5.03, 5.93, .17, .21, trim)
        for x in (-2.66, -.72, 2.66):
            b(x, (canopy+floor)/2, 4.85, .17, canopy-floor, .17, trim)
            b(x, floor+.39, 4.85, .39, .78, .39, BRICK)
            b(x, floor+.82, 4.85, .43, .10, .43, STONE)
            b(x, canopy-.34, 4.85, .34, .22, .34, trim)
        b(.97, floor+.91, 4.85, 3.4, .11, .16, trim)
        for i in range(9):
            b(-.36+i*.33, floor+.43, 4.85, .064, .86, .064, trim)


def porch_row():
    h = House()
    b = h.block
    b(0, 4.28, -1.3, 6, 8.56, 9.4, BRICK)
    h.entry(-1.72, .8, 3.4, COPPER)
    h.porch(PARCHMENT, .8, 4.13)
    for x in (-.2, 1.02, 2.24):
        h.sash(x, 2.39, 3.4, 1.07, 2.04)
    # A projecting second-floor bay with a painted apron and cornice.
    b(.92, 5.94, 3.92, 3.72, 3.4, 1.05, COPPER)
    b(.92, 7.64, 3.96, 3.96, .21, 1.24, SLATE)
    b(.92, 7.44, 4.45, 3.76, .14, .19, PARCHMENT)
    for x in (-.27, .92, 2.11):
        h.sash(x, 6.16, 4.45, 1.04, 1.99, glass=BLUE)
        b(x, 4.72, 4.46, .95, .44, .08, '#678980')
    h.sash(-1.72, 6.16, 3.4, 1.12, 2.04)
    b(0, 8.46, 3.43, 6, .28, .32, PARCHMENT)
    b(0, 8.64, -1.24, 6, .17, 9.52, SLATE)
    b(-2.49, 9.22, -4.5, .58, 1.54, .82, BRICK)
    b(-2.49, 9.9, -4.5, .70, .2, .94, ASH)
    return h.parts


def southwest_duplex():
    h = House()
    b = h.block
    b(0, 4.75, -.85, 6, 9.5, 10.3, CLAY)
    b(0, 1.27, 4.34, 6, 2.54, .12, ASH)
    b(0, 2.55, 4.38, 6, .16, .28, STONE)
    b(0, 9.54, -.78, 6, .2, 10.44, SLATE)
    b(0, 9.34, 4.4, 6, .2, .3, PARCHMENT)
    # Paired entrances and individual mailboxes beside a garage.
    for x in (-2.25, -.94):
        h.entry(x, .28, 4.4, BERRY)
        b(x, .92, 4.58, .47, .13, .08, GOLD)
    h.stoop(-1.59, 2.65, .28, 4.61, 2)
    b(1.33, 1.16, 4.45, 2.86, 2.32, .12, IRON)
    for i in range(5):
        b(1.33, .225+i*.44, 4.52, 2.68, .404, .07, STONE)
    for x in (.53, 1.33, 2.13):
        b(x, 1.98, 4.58, .59, .24, .06, GLASS)
    for y in (4.18, 7.54):
        b(1.13, y, 4.64, 3.36, 2.56, .70, STONE)
        b(1.13, y+1.29, 4.74, 3.54, .16, 1, SLATE)
        for x in (.10, 1.13, 2.16):
            h.sash(x, y, 5, .96, 1.89, glass=BLUE)
        h.sash(-1.62, y, 4.30, 1.75, 2.32)
        b(-1.59, y-1.27, 4.93, 2.53, .16, 1.26, ASH)
        for x in (-2.72, -2.16, -1.59, -1.02, -.46):
            b(x, y-.75, 5.49, .06, .93, .06, IRON)
        b(-1.59, y-.28, 5.49, 2.38, .08, .12, IRON)
        for x in (-2.72, -.46):
            b(x, y-.28, 4.9, .08, .08, 1.19, IRON)
    return h.parts


def queen_anne():
    h = House()
    b = h.block
    b(0, 3.76, -1.3, 5.94, 7.52, 9.4, BERRY)
    h.porch('#cda069', .66, 3.64)
    h.entry(-1.72, .66, 3.4, OAK)
    for x in (-.25, .93, 2.11):
        h.sash(x, 2.05, 3.4, 1.06, 1.96)
    # A steep offset cross gable and contrasting bargeboards.
    b(0, 7.57, -1.25, 6, .19, 9.5, SLATE)
    b(.94, 5.58, 3.86, 3.73, 3.76, .94, BRICK)
    b(.94, 7.37, 4.36, 3.8, .22, .26, GOLD)
    for i in range(10):
        b(.94, 7.535+.23*i, 2.32, 3.69-.37*i, .23, 4.04, COPPER if i%2 else '#547670')
    for end in (-1.04, 2.92):
        h.beam(end, 7.47, .94, 9.91, 2.38, .16, 4.55, SLATE)
        h.beam(end, 7.45, .94, 9.87, 4.66, .115, .1, PARCHMENT)
    h.sash(.94, 8.35, 4.35, .94, 1.15)
    for x in (-.26, .94, 2.14):
        h.sash(x, 5.63, 4.34, 1, 2.17)
        b(x, 6.40, 4.47, 1, .06, .04, GOLD)
        b(x, 4.12, 4.39, .29, .29, .08, GOLD)
    h.sash(-1.82, 5.58, 3.4, 1.14, 2.1)
    b(-2.11, 8.43, -1.56, .59, 2.23, .81, BRICK)
    b(-2.11, 9.47, -1.56, .73, .22, .95, STONE)
    for x in (-2.66, -.72, 2.66):
        h.beam(x, 3.02, x+(.38 if x<0 else -.38), 3.48, 4.88, .09, .14, GOLD)
    return h.parts


def build(emit):
    emit('west_row', porch_row())
    emit('west_apartment', southwest_duplex())
    emit('west_ornate', queen_anne())
