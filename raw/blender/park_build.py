"""park_build.py: builds one park from raw/parks/parks.json.gz in Blender, in metres with the park's middle at the origin.

Run: python3 raw/blender/park_build.py "Rittenhouse Square" out.glb   (pip install bpy shapely)
build() returns what it placed. Statues are simple shapes, not checked against photographs."""
import sys, os, gzip, json, math, random, collections as C
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import shapely as sh, numpy as np
import trees as T, trees_philly as TP
from kit import bpy, bmesh, Vector, Matrix
RAW = os.path.join(HERE, '..'); MATS = {}
REC = None   # park_pack.py sets this to {'plants': [], 'col': [], 'ground': []} to collect instead of planting
def solid(x, y, hw, hd, a, top):
    if REC is not None: REC['col'].append((x, y, hw, hd, a, top))
TREES = {**TP.LOOK, 'pear': (10, '5f9a35', '5a4638'), 'plane': (16, '7fa045', 'c9c0a2'), 'maple': (12, '3f7d34', '5b4a3e'), 'oak': (17, '4a7a30', '54463a'), 'spruce': (12, '2f5f3a', '4a3b30'), 'bush': (1.1, '4f8f3a', '4a3b30')}

def mat(h, rough=.95):
    if h not in MATS:
        m = bpy.data.materials.new(h); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs[0].default_value = TP.srgb(h) + [1]; b.inputs['Roughness'].default_value = rough; MATS[h] = m
    return MATS[h]
class Parts:
    """boxes, balls and slabs collected per colour, so the whole park is a handful of meshes"""
    def __init__(s): s.b = C.defaultdict(bmesh.new)
    def box(s, c, x, y, z, sx, sy, sz, a=0, tilt=0):
        bmesh.ops.create_cube(s.b[c], size=1, matrix=Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(tilt, 4, 'X') @ Matrix.Diagonal((sx, sy, sz, 1)))
    def ball(s, c, x, y, z, rx, ry, rz, a=0, n=1):
        bmesh.ops.create_icosphere(s.b[c], subdivisions=n, radius=1, matrix=Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Diagonal((rx, ry, rz, 1)))
    def rod(s, c, x, y, z0, z1, r0, r1=None, n=8):
        bmesh.ops.create_cone(s.b[c], cap_ends=True, segments=n, radius1=r0, radius2=r0 if r1 is None else r1, depth=z1 - z0, matrix=Matrix.Translation((x, y, (z0 + z1) / 2)))
    def slab(s, c, g, z0, z1):
        if REC is not None and z1 < .2: REC['ground'].append((c, g, z1)); return
        bm = s.b[c]
        for p in sh.get_parts(g):
            if p.geom_type != 'Polygon' or p.area < .05: continue
            for t in sh.get_parts(sh.constrained_delaunay_triangles(p)):
                q = sh.get_coordinates(sh.normalize(t))[:3]; k = [(x, y, z1) for x, y in q]
                if (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0: k.reverse()
                bm.faces.new([bm.verts.new(v) for v in k])
            for r in (p.exterior, *p.interiors):
                q = sh.get_coordinates(r)
                for (ax, ay), (bx, by) in zip(q, q[1:]): bm.faces.new([bm.verts.new(v) for v in ((ax, ay, z0), (bx, by, z0), (bx, by, z1), (ax, ay, z1))])
    def wall(s, c, line, w, h, cap=None):
        g = line.buffer(w / 2, cap_style='flat', join_style='mitre'); s.slab(c, g, 0, h)
        q = sh.get_coordinates(line)
        for (ax, ay), (bx, by) in zip(q, q[1:]): solid((ax + bx) / 2, (ay + by) / 2, math.dist((ax, ay), (bx, by)) / 2, w / 2, math.atan2(by - ay, bx - ax), h)
        if cap: s.slab(cap, line.buffer(w / 2 + .06, cap_style='square', join_style='mitre'), h, h + .08)
    def done(s):
        out = []
        for c, bm in s.b.items():
            me = bpy.data.meshes.new(c); bm.to_mesh(me); bm.free(); me.materials.append(mat(c)); o = bpy.data.objects.new('park_' + c, me); bpy.context.scene.collection.objects.link(o); out.append(o)
        return out

BRONZE, STONE, DARK = '5d6b52', 'c9c2b4', '2f3a35'
def bench(P, x, y, a):
    solid(x, y, .9, .28, a, .9)
    f = lambda dx, dy: (x + dx * math.cos(a) - dy * math.sin(a), y + dx * math.sin(a) + dy * math.cos(a))
    for i in range(3): P.box('8a5a36', *f(0, -.16 + i * .16), .45, 1.8, .13, .05, a)
    for z in (.62, .79): P.box('8a5a36', *f(0, .27), z, 1.8, .05, .12, a)
    for dx in (-.8, 0, .8): P.box(DARK, *f(dx, 0), .22, .06, .5, .44, a); P.box(DARK, *f(dx, .24), .62, .06, .05, .5, a)
def lamp(P, x, y): solid(x, y, .12, .12, 0, 3.6); P.rod(DARK, x, y, 0, .35, .17, .11); P.rod(DARK, x, y, .35, 3.3, .06, .045); P.ball('fff3cf', x, y, 3.55, .22, .22, .28); P.rod(DARK, x, y, 3.78, 3.92, .2, .03)
def bin_(P, x, y, c=DARK): solid(x, y, .3, .3, 0, .93); P.rod(c, x, y, 0, .85, .27, .31, 10); P.rod('1d2422', x, y, .85, .93, .33, .26, 10)
def rack(P, x, y, a):
    for d in (-.35, .35): P.rod('8b9094', x + d * math.cos(a), y + d * math.sin(a), 0, .85, .03)
    P.box('8b9094', x, y, .85, .76, .06, .06, a)
def beast(P, x, y, z, a, s, c, neck=.5, horn=0, mane=0, lying=0):
    """a four-legged animal: chest and hips, legs, neck, head and muzzle"""
    f = lambda dx, sd, dz: (x + (dx * math.cos(a) - sd * math.sin(a)) * s, y + (dx * math.sin(a) + sd * math.cos(a)) * s, z + dz * s); L = .12 if lying else .42
    P.ball(c, *f(.2, 0, L + .16), .32 * s, .19 * s, .23 * s, a, 2); P.ball(c, *f(-.2, 0, L + .14), .34 * s, .18 * s, .2 * s, a, 2)
    for dx in (-.36, .32):
        for sd in (-.11, .11): P.box(c, *f(dx, sd, (L + .1) / 2), .09 * s, .08 * s, (L + .1) * s, a); P.box(c, *f(dx + .04, sd, .03), .14 * s, .09 * s, .06 * s, a)
    h = L + .22 + neck * .55
    for t in (.15, .5, .85): P.ball(c, *f(.4 + .14 * t, 0, L + .22 + (h - L - .22) * t), .13 * s, .11 * s, .17 * s, a)
    P.ball(c, *f(.58, 0, h + .04), .16 * s, .1 * s, .11 * s, a, 2); P.ball(c, *f(.74, 0, h - .01), .1 * s, .065 * s, .065 * s, a); P.ball(c, *f(-.56, 0, L + .16), .1 * s, .04 * s, .05 * s, a)
    for sd in (-.09, .09): P.box(c, *f(.5, sd, h + .13), .05 * s, .04 * s, .1 * s, a)
    if mane: P.ball(c, *f(.42, 0, h - .04), .2 * s, .23 * s, .28 * s, a, 2)
    if horn:
        for sd in (-.05, .05): P.box(c, *f(.52, sd, h + .17), .05 * s, .04 * s, .14 * s, a); P.box(c, *f(.42, sd, h + .23), .2 * s, .04 * s, .05 * s, a)
def statue(P, name, d, x, y, a):
    solid(x, y, .6, .5, a, 2)
    n = (name or '').lower()
    if 'billy' in n or 'goat' in n: P.box(STONE, x, y, .15, 1.3, .7, .3, a); beast(P, x, y, .3, a, 1.05, 'a07c3c', .55, 1)
    elif 'lion' in n: P.box(STONE, x, y, .6, 2.1, 1.1, 1.2, a); beast(P, x, y, 1.2, a, 1.7, BRONZE, .35, 0, 1); P.ball(BRONZE, x + .9 * math.cos(a), y + .9 * math.sin(a), 1.35, .4, .22, .13, a)
    elif 'frog' in n: P.box(STONE, x, y, .1, 1.5, 1.2, .2, a); P.ball('6f7f52', x, y, .6, .65, .5, .42, a, 2); [P.ball('6f7f52', x + .4 * math.cos(a) - sd * .22 * math.sin(a), y + .4 * math.sin(a) + sd * .22 * math.cos(a), 1.0, .13, .12, .13, a) for sd in (-1, 1)]; [P.ball('6f7f52', x - .1 * math.cos(a) - sd * .5 * math.sin(a), y - .1 * math.sin(a) + sd * .5 * math.cos(a), .4, .42, .18, .24, a) for sd in (-1, 1)]
    elif 'greyhound' in n:
        for o in (-1.1, 1.1): P.box(STONE, x - o * math.sin(a), y + o * math.cos(a), .4, 1.5, .5, .8, a); beast(P, x - o * math.sin(a), y + o * math.cos(a), .8, a, 1.0, 'd8d2c4', .5, 0, 0, 1)
    elif 'sundial' in n: P.rod(STONE, x, y, 0, .25, .5, .45, 12); P.rod(STONE, x, y, .25, 1.1, .16, .12, 10); P.rod(BRONZE, x, y, 1.1, 1.18, .32, .32, 14); P.box(BRONZE, x, y, 1.32, .3, .03, .26, a)
    elif d.get('artwork_type') == 'relief': P.box(STONE, x, y, 1.0, 1.9, .3, 2.0, a); P.box(BRONZE, x + .16 * math.sin(a), y - .16 * math.cos(a), 1.1, 1.0, .06, 1.2, a)
    else:
        P.box(STONE, x, y, .5, .9, .9, 1.0, a); P.rod(BRONZE, x, y, 1.0, 1.9, .2, .13); P.ball(BRONZE, x, y, 2.1, .23, .18, .34, a); P.ball(BRONZE, x, y, 2.56, .13, .13, .16)
        for sd in (-1, 1): P.box(BRONZE, x + sd * .27 * math.cos(a), y + sd * .27 * math.sin(a), 2.05, .09, .1, .55, a)
        if 'duck' in n: P.ball(BRONZE, x + .4 * math.cos(a), y + .4 * math.sin(a), 1.95, .2, .11, .13, a)

def build(name, trees=None):
    park = next(p for p in json.load(gzip.open(os.path.join(RAW, 'parks', 'parks.json.gz'))) if p['name'] == name); rng = random.Random(5); P = Parts(); put = C.Counter()
    out = sh.union_all([sh.Polygon(r) for r in park['outline']]); cx, cz = out.centroid.x, out.centroid.y; loc = lambda c: [(x - cx, cz - z) for x, z in c]   # Blender y is north
    out = sh.union_all([sh.Polygon(loc(r)) for r in park['outline']]); poly = lambda d: sh.make_valid(sh.Polygon(loc(d['p'][0]), [loc(r) for r in d['p'][1:]])); area = lambda *k: sh.union_all([poly(d) for d in park['areas'] if d['k'] in k] or [sh.Polygon()])
    ways = [(d, sh.LineString(loc(d['p']))) for d in park['lines'] if d['k'] in ('footway', 'path', 'steps', 'cycleway')]; plaza = area('pedestrian'); water = area('fountain', 'water', 'pond'); lawn = area('grass').difference(water); bed = area('garden').difference(water)
    paths = sh.union_all([g.buffer(float(d.get('width', 2.6)) / 2, cap_style='round') for d, g in ways] or [sh.Polygon()]); paved = sh.union_all([plaza, paths.difference(plaza)]).intersection(out.buffer(1)).difference(sh.union_all([lawn, bed, water]))
    rest = out.difference(sh.union_all([paved, lawn, bed, water])); paved = sh.union_all([paved, rest.difference(rest.buffer(-.9).buffer(1))])   # slivers between a path's guessed width and the mapped lawn are path
    P.slab('6f9a4a', out.difference(sh.union_all([paved, lawn, bed, water])), -.3, .03); P.slab('b5a48c', paved, -.3, .0); P.slab('6a9a45', lawn, -.1, .1); P.slab('4b3b29', bed, -.1, .14)
    edge = sh.union_all([lawn, bed]); P.slab('b7ae9c', edge.buffer(.14, join_style='mitre').difference(edge).intersection(out), 0, .16)   # stone edging
    for g in sh.get_parts(water):
        if g.area > .5: rim = g.buffer(.35, join_style='mitre').difference(g); [solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, math.dist(p, q) / 2, .2, math.atan2(q[1] - p[1], q[0] - p[0]), .5) for r in (sh.get_coordinates(g.exterior),) for p, q in zip(r, r[1:])]; P.slab(STONE, rim, 0, .5); P.slab('4f9fc0', g, 0, .32); put['pools'] += 1
    for d in park['lines']:
        g = sh.LineString(loc(d['p']))
        if d['k'] in ('wall', 'retaining_wall'): P.wall('b9ad98', g, .4, .75, 'd8d0c0'); put['walls'] += 1
        elif d['k'] == 'hedge': P.wall('3f6f33', g, .8, 1.0); put['hedges'] += 1
        elif d['k'] in ('fence', 'guard_rail'):
            for k in range(int(g.length / 1.8) + 1): q = g.interpolate(k * 1.8); P.rod(DARK, q.x, q.y, 0, 1.1, .035)
            P.slab(DARK, g.buffer(.025, cap_style='flat'), 1.0, 1.06); P.slab(DARK, g.buffer(.02, cap_style='flat'), .25, .29); put['fences'] += 1
    net = sh.union_all([g for d, g in ways] or [sh.Point(0, 0)])
    def toward(x, y): q = sh.get_coordinates(sh.shortest_line(sh.Point(x, y), net)); v = q[1] - q[0]; return math.atan2(v[1], v[0]) if np.hypot(*v) > .05 else math.atan2(-y, -x)
    green = sh.union_all([lawn, bed, water])
    def outward(x, y):  # a seat backs onto the nearest planting and looks away from it
        q = sh.get_coordinates(sh.shortest_line(sh.Point(x, y), green.boundary)) if not green.is_empty else np.zeros((2, 2)); v = q[0] - q[1]; d = np.hypot(*v)
        return toward(x, y) if d < .05 or d > 4 or green.contains(sh.Point(x, y)) else math.atan2(v[1], v[0])
    spots = []
    for d in park['points']:
        (x, y), = loc([d['p']]); a = toward(x, y); k = d['k']; spots.append((x, y))
        if k == 'bench': bench(P, x, y, outward(x, y) + math.pi / 2)
        elif k in ('waste_basket', 'recycling'): bin_(P, x, y, '2f6f9f' if k == 'recycling' else DARK)
        elif k == 'bicycle_parking': rack(P, x, y, a)
        elif k == 'street_lamp': lamp(P, x, y)
        elif k == 'artwork': statue(P, d.get('name'), d, x, y, a)
        elif k == 'fountain': P.rod(STONE, x, y, 0, .5, 1.2, 1.2, 14); P.rod('4f9fc0', x, y, .5, .52, 1.0, 1.0, 14); P.rod(STONE, x, y, .5, 1.4, .2, .15)
        elif k == 'drinking_water': P.rod(DARK, x, y, 0, .9, .1, .16)
        elif k == 'information': P.box(DARK, x, y, 1.1, .9, .08, 1.1, a); P.rod(DARK, x, y, 0, .6, .05)
        else: spots.pop(); continue
        put[k] += 1
    for d in park['areas']:
        if d['k'] == 'information': g = poly(d); P.slab('6d7f6a', g, 0, 2.7); [solid((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, math.dist(p, q) / 2, .1, math.atan2(q[1] - p[1], q[0] - p[0]), 2.9) for r in (sh.get_coordinates(g.exterior),) for p, q in zip(r, r[1:])]; P.slab('3e4a40', g.buffer(.4, join_style='mitre'), 2.7, 2.95); put['guard hut'] += 1
    if not put['street_lamp']:  # none are mapped here: stand them along the paths, clear of everything else
        for d, g in ways:
            for k in range(int(g.length // 24)):
                q = g.parallel_offset(1.9, 'left' if k % 2 else 'right').interpolate(12 + k * 24)
                if out.buffer(-2).contains(q) and water.distance(q) > 2 and all(math.dist((q.x, q.y), s) > 11 for s in lamps_at(spots)): lamp(P, q.x, q.y); spots.append((q.x, q.y, 1)); put['lamps (placed by rule)'] += 1
    obs = P.done(); im = [T.image('leaves', T.leaf_atlas()), T.image('leaves_philly', TP.leaf_atlas())]; [i.pack() for i in im]; new = set(TP.SP); T.SP.update(TP.SP); TP.LOOK.update(TREES); TP.SP = dict(T.SP); proto = {}
    def plant(k, x, y, z, s, a, sq=1):
        if REC is not None: REC['plants'].append((k, x, y, z, s, a)); return
        if k not in proto:
            if k == 'bush': T.SP['bush'] = TP.SP['bush']; b, info = T.cards('bush', random.Random(3), 0); b.data.materials.append(TP.leaf_mat('bush_leaf', im[0], TREES[k][1])); proto[k] = [b]
            else: proto[k] = TP.tree(k, 0, im[k in new])[0]
            for o in proto[k]: bpy.context.scene.collection.objects.unlink(o)
        for o in proto[k]: q = bpy.data.objects.new(k, o.data); q.location = (x, y, z); q.rotation_euler = (0, 0, a); q.scale = (s, s, s * sq); bpy.context.scene.collection.objects.link(q)
    soft = sh.union_all([lawn, bed, out.difference(paved)]).buffer(-.5); moved = 0
    for x, z, k, h in trees or []:
        (x, y), = loc([(x, z)]); q = sh.Point(x, y)
        if not soft.contains(q):
            e = sh.shortest_line(q, soft); 
            if e.length < 4: x, y = sh.get_coordinates(e)[1]; moved += 1
            else: continue
        plant(k, x, y, 0, h / TREES[k][0], rng.uniform(0, 6.28)); spots.append((x, y)); put['trees'] += 1
    FL = ['e8557a', 'f2c53d', 'f4f1ea', '9a62c4', 'e4763a']; F = Parts(); GC = '3f6a33'
    for g in sh.get_parts(bed):
        if g.geom_type != 'Polygon': continue
        c = rng.choice(FL); x0, y0, x1, y1 = g.bounds; inner = g.buffer(-.55)
        for i in range(int((x1 - x0) * (y1 - y0) * .75)):
            q = sh.Point(rng.uniform(x0, x1), rng.uniform(y0, y1))
            if inner.contains(q):
                if rng.random() < .4: F.ball(GC, q.x, q.y, .16, rng.uniform(.4, .7), rng.uniform(.4, .7), .16)
                if rng.random() < .4: plant('bush', q.x, q.y, .1, rng.uniform(.7, 1.15), rng.uniform(0, 6.28)); put['shrubs'] += 1
                else: [(F.rod(GC, fx, fy, .1, fz, .04, 0, 3), F.rod(c, fx, fy, fz - .05, fz + .07, 0, .12, 5)) for fx, fy, fz in ((q.x + rng.uniform(-.4, .4), q.y + rng.uniform(-.4, .4), rng.uniform(.34, .5)) for _ in range(3))]; put['flower clumps'] += 1
    detail = F.done()
    if REC is not None: REC.update(main=list(obs), detail=detail, at=(cx, cz))
    obs += detail; put['trees moved off paving'] = moved; return put, out

def lamps_at(spots): return [s[:2] for s in spots if len(s) == 3]

if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); f = os.path.join(RAW, 'trees', 'rittenhouse.json'); t = json.load(open(f))['trees'] if sys.argv[1] == 'Rittenhouse Square' else None; print('PARK', dict(build(sys.argv[1], t)[0]))
    tri = sum(len(p.vertices) - 2 for o in bpy.context.scene.objects if o.name.startswith('park_') for p in o.data.polygons); print('TRIANGLES without plants', tri, 'with', sum(len(p.vertices) - 2 for o in bpy.context.scene.objects if o.type == 'MESH' for p in o.data.polygons))
    if len(sys.argv) > 2: bpy.ops.export_scene.gltf(filepath=sys.argv[2], export_format='GLB', export_vertex_color='ACTIVE')
