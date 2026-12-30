"""East and Northeast Philadelphia. All geometry stays inside the street lot."""

from math import atan2, hypot


def build(emit):
    brick, buff, mortar = '#a2523d', '#be8359', '#d8c5ab'
    slate, glass, honey = '#383e48', '#385263', '#d4a365'
    paint, marble, stone = '#224847', '#f1e7d4', '#907965'
    parts = []

    def box(x, y, z, w, h, d, color, angle=0):
        parts.append((x, y, z, w, h, d, color, angle))

    def core(c, h, face):
        depth = face + 5.82
        box(0, h/2, face-depth/2, 5.96, h, depth, c)
        box(0, h+.07, face-depth/2, 5.98, .14, depth, slate)
        for x in (-1.46, 1.46):
            for y in (1.74, 4.5, 7.23):
                box(x, y, -5.86, 1.26, 1.38, .09, glass)
                box(x, y-.70, -5.89, 1.40, .11, .17, mortar)

    def sash(x, y, z, w, h, tint=glass):
        box(x, y, z+.04, w, h, .09, marble)
        box(x, y, z+.10, w-.13, h-.17, .05, tint)
        box(x, y, z+.139, w-.12, .068, .04, marble)
        box(x, y-h/2, z+.10, w+.19, .12, .26, mortar)

    # Fishtown worker's row. Low attic sashes, marble stoop, transom and
    # painted cornice brackets distinguish the continuous brick street wall.
    core(brick, 8.72, 5.05)
    box(0, .31, 5.09, 5.95, .62, .10, stone)
    for x in (-1.54, 1.54):
        sash(x, 4.94, 5.05, 1.34, 1.87, honey if x>0 else glass)
        sash(x, 7.41, 5.05, 1.24, 1.18)
        for y in (5.92, 8.08):
            box(x, y, 5.11, 1.55, .15, .14, mortar)
    for x in (.20, 1.87):
        sash(x, 2.06, 5.05, 1.20, 1.89)
    box(-1.74, 1.76, 5.11, 1.49, 2.76, .14, marble)
    box(-1.74, 1.60, 5.20, 1.21, 2.27, .07, paint)
    box(-1.74, 2.93, 5.21, 1.21, .26, .06, honey)
    box(-1.74, 2.14, 5.25, .93, .79, .05, glass)
    box(-1.33, 1.41, 5.28, .10, .10, .09, buff)
    for i in range(3):
        box(-1.74, .09+.18*i, 5.80-.27*i, 1.65, .18, .28, marble)
    box(0, 8.43, 5.15, 5.98, .19, .23, paint)
    for i in range(12):
        box(-2.75+.50*i, 8.66, 5.24, .14, .29, .41, mortar)
    box(0, 8.90, 5.20, 5.99, .21, .50, paint)
    box(-2.21, 9.15, -3.91, .71, 1.04, .78, brick)
    box(-2.21, 9.72, -3.91, .84, .13, .90, mortar)
    emit('east_row', parts)
    parts = []

    # A repeatable Fox Chase garden apartment wing. Leave the exterior
    # courtyard to the map. The stair bay divides paired picture windows.
    core('#9d5745', 9.15, 5.08)
    box(0, 4.38, 5.19, 1.31, 8.76, .24, buff)
    for i in range(3):
        for x in (-1.79, 1.79):
            y = 1.73 + i*2.93
            sash(x, y, 5.08, 1.84, 1.56, honey if (i==0 and x<0) else glass)
            box(x+.35, y, 5.22, .065, 1.53, .06, marble)
            box(x, y+.91, 5.14, 2.02, .13, .15, mortar)
            if (i==0 and x>0) or (i==1 and x<0):
                box(x+.34, y-.58, 5.36, .55, .35, .43, mortar)
                for j in range(3):
                    box(x+.34, y-.66+j*.08, 5.58, .42, .04, .026, slate)
    for y in (3.81, 6.74):
        sash(0, y, 5.31, .84, 2.26, honey)
    box(0, 1.14, 5.34, 1.04, 2.28, .10, slate)
    box(0, 1.43, 5.40, .78, 1.35, .036, glass)
    box(0, 2.41, 5.57, 1.78, .19, .78, '#386357')
    for x in (-.79,.79):
        box(x, 1.16, 5.86, .06, 2.32, .06, '#386357')
    for y in (8.92, 9.18):
        box(0, y, 5.12, 5.98, .16, .30, mortar)
    box(1.2, 9.52, -2.56, 1.75, .47, 1.15, stone)
    emit('east_apartment', parts)
    parts = []

    # Narrow Gothic Revival institutional hall. Stone lancets and a stepped
    # parapet avoid front or rear overhangs even on attached parcels.
    core('#816b5f', 8.23, 5.20)

    def lancet(x, bottom, width, high, c):
        y = bottom + high
        box(x, bottom+high/2, 5.27, width, high, .15, c)
        for i in range(5):
            box(x, y+width*(i+.5)*.14, 5.27, width*(1-i*.2), width*.14, .15, c)
        for side in (-1, 1):
            box(x+side*.50*width, bottom+high/2, 5.36, .13, high, .33, mortar)
            box(x+side*.25*width, y+.35*width, 5.36, hypot(.5,.7)*width+.09,
                .16, .33, mortar, -side*atan2(.7,.5))
        box(x, y+.70*width, 5.42, .19, .32, .27, marble)

    for side in (-1,1):
        x = 2.63*side
        for y,w,h,z in ((.46,.69,.92,5.58),(3.75,.52,5.68,5.51),(7.56,.38,1.94,5.43)):
            box(x, y, z, w, h, z*2-10.38, stone)
            box(x, y+h/2, z, w+.04, .13, z*2-10.34, mortar)
    for x in (-1.30,0,1.30):
        lancet(x, 4.21, .92, 2.39 if x else 2.93, '#334d66')
        box(x, 5.34, 5.38, .065, 2.27, .08, mortar)
        box(x, 5.87, 5.38, .91, .064, .09, mortar)
    lancet(0, .23, 1.86, 2.24, '#4b3028')
    box(0, 1.35, 5.35, .08, 2.24, .13, slate)
    box(0, .12, 5.55, 2.35, .24, .84, mortar)
    box(0, 4.14, 5.30, 5.92, .14, .29, mortar)
    for i in range(4):
        box(0, 8.44+.35*i, 5.08, 4.7-i*1.04, .39, .47, stone)
        box(0, 8.64+.35*i, 5.08, 4.76-i*1.04, .10, .57, mortar)
    emit('east_ornate', parts)
