"""North Philadelphia infill. Metres, +Z street, all details inside a 6 × 10 × 12 lot."""

BRICK, BROWN, PALE = '#a55840', '#704335', '#e5d5b6'
SLATE, IVY, GLASS = '#41434a', '#24514b', '#34495b'
STONE, IRON, HONEY = '#b79c7e', '#302e30', '#d39b60'


def build(emit):
    parts = []

    def box(x, y, z, w, h, d, c):
        parts.append((x, y, z, w, h, d, c))

    def shell(color, front, roof):
        depth = front + 5.84
        box(0, roof / 2, front - depth / 2, 5.98, roof, depth, color)
        box(0, roof + .09, front - depth / 2, 5.96, .18, depth, SLATE)
        # Party walls, a brick flue and rear windows visible from the alley.
        for side in (-1, 1):
            box(2.89 * side, roof + .2, front - depth / 2, .2, .4, depth, color)
            for y in (1.84, 4.64, 7.44):
                box(1.47 * side, y, -5.875, 1.22, 1.61, .08, GLASS)
                box(1.47 * side, y - .81, -5.92, 1.4, .1, .14, STONE)
        box(-2.32, roof + .38, -3, .65, .76, .87, BROWN)
        box(-2.32, roof + .81, -3, .78, .1, 1, STONE)

    def sash(x, y, z, w, h, trim, pane=GLASS):
        box(x, y, z + .036, w, h, .09, trim)
        box(x, y, z + .091, w - .15, h - .17, .05, pane)
        box(x, y + .09, z + .122, w - .12, .068, .034, trim)
        box(x, y - h / 2, z + .105, w + .16, .12, .23, STONE)

    def entry(x, z, floor, door):
        box(x, floor + 1.18, z + .05, 1.31, 2.36, .13, PALE)
        box(x, floor + 1.04, z + .13, 1.1, 2.08, .08, door)
        box(x, floor + 2.195, z + .13, 1.11, .16, .06, GLASS)
        box(x, floor + 1.45, z + .18, .82, .86, .045, GLASS)
        box(x + .41, floor + .93, z + .212, .074, .13, .078, HONEY)

    # Strawberry Mansion. Painted porch, second-floor projecting bay and corbels.
    shell(BRICK, 4.35, 9.1)
    box(0, .25, 4.88, 5.93, .50, 1.1, BROWN)
    for i in range(2):
        box(1.78, .08 * (2 - i), 5.57 + i * .28, 1.52, .16 * (2 - i), .28, STONE)
    for x in (-2.7, .82, 2.72):
        box(x, 1.73, 5.2, .20, 2.46, .20, PALE)
        box(x, .81, 5.2, .38, .63, .38, BRICK)
        box(x, 2.86, 5.2, .34, .22, .34, PALE)
    box(-.94, 1.32, 5.22, 3.55, .092, .12, IVY)
    for i in range(9):
        box(-2.37 + .36 * i, .90, 5.22, .055, .80, .055, IVY)
    box(0, 3.03, 4.9, 5.97, .22, 1.28, IVY)
    entry(1.78, 4.35, .5, IVY)
    for x in (-1.72, -.12):
        sash(x, 1.82, 4.35, 1.34, 1.85, PALE)
    box(-.93, 4.51, 4.67, 3.66, 2.81, .67, PALE)
    for i in (-1, 0, 1):
        sash(-.93 + i * 1.12, 4.52, 5.01, 1.01, 1.86, IVY)
    box(-.93, 5.95, 4.75, 3.82, .16, .93, IVY)
    sash(1.78, 4.52, 4.35, 1.28, 1.88, PALE)
    for x in (-1.8, 0, 1.8):
        sash(x, 7.44, 4.35, 1.24, 1.84, PALE)
        box(x, 8.45, 4.44, 1.44, .14, .22, STONE)
    for i in range(10):
        box(-2.7 + i * .60, 8.82, 4.52, .17, .36, .34, IVY)
    box(0, 9.08, 4.57, 5.99, .18, .51, PALE)
    emit('north_row', parts)

    # An apartment wing with a glazed stair hall and light concrete bands.
    parts = []
    shell('#9d624b', 5.25, 9.06)
    box(0, 4.55, 5.38, 1.57, 9.10, .29, BROWN)
    for i in range(3):
        y = 1.58 + 3 * i
        for x in (-1.82, 1.82):
            sash(x, y, 5.25, 1.74, 1.59, PALE)
            box(x, y, 5.40, .074, 1.45, .055, PALE)
        if i:
            sash(0, y - .55, 5.53, 1.04, 2.14, SLATE, '#829ea1')
        box(0, y + 1.39, 5.28, 5.99, .135, .16, STONE)
    entry(0, 5.53, 0, IRON)
    box(0, 2.51, 5.63, 2.29, .18, .73, HONEY)
    for side in (-1, 1):
        for y in (1.58, 4.58, 7.58):
            for z in (-3.2, .05, 3.3):
                box(2.99 * side, y, z, .02, 1.6, 1.33, GLASS)
    box(.34, 9.57, -.7, 2.32, .82, 2.84, STONE)
    emit('north_apartment', parts)

    # Diamond Street. Brownstone trim, contrasting belt courses and a dormer.
    parts = []
    shell(BROWN, 4.75, 8.28)
    for i in range(4):
        box(-1.75, .1 * (4 - i), 4.91 + i * .3, 1.74, .2 * (4 - i), .30, STONE)
    entry(-1.75, 4.75, .8, IVY)
    for y in (.77, 3.29, 6.07):
        box(0, y, 4.8, 5.96, .12, .17, STONE)
    for x in (-2.79, -.71, 2.8):
        box(x, 3.37, 4.80, .20, 5.20, .18, '#956747')
        box(x, 5.94, 4.87, .37, .20, .32, STONE)
    box(1.05, 3.42, 5.02, 3.08, 5.30, .63, '#95513f')
    for y in (2.03, 4.72):
        for x in (.28, 1.82):
            sash(x, y, 5.34, 1.24, 1.92, PALE)
        box(1.05, y + 1.1, 5.4, 3.14, .16, .26, HONEY)
    sash(-1.75, 4.72, 4.75, 1.25, 1.9, PALE)
    box(1.05, 6.11, 5.1, 3.34, .18, .94, IVY)
    for x in (-1.76, .27, 1.83):
        sash(x, 7.17, 4.75, 1.1, 1.42, STONE)
    for i in range(12):
        box(-2.75 + i * .5, 8.16, 4.92, .18, .28, .37, HONEY)
    box(0, 8.4, 4.96, 5.98, .22, .57, IVY)
    for i in range(5):
        box(1.05, 8.65 + i * .28, 4.84, 3.12 - .56 * i, .28, .47, IVY)
    box(1.05, 8.99, 5.09, .55, .56, .05, STONE)
    box(1.05, 8.99, 5.13, .39, .40, .05, GLASS)
    emit('north_ornate', parts)
