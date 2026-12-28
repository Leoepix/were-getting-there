"""blender --background --python raw/blender/build.py   -> js/meshes.js and raw/blender/models.blend"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import kit; kit.clear()
import people, trees, things, rides, home
people.build(); things.build(); rides.build(); home.build(); atlas = trees.build()
kit.write(os.path.join(HERE, '..', '..', 'js', 'meshes.js'), {'atlas': atlas}, 'meshes.js: people, trees, cars, houses and street furniture, modelled in Blender by raw/blender/build.py')
# lay everything out in labelled rows, coloured, for anyone opening the file
bpy = kit.bpy; bpy.context.scene.view_settings.view_transform = 'Standard'; PAL = {
    'people': ['#c68a63', '#1d4f91', '#3b4a63', '#23262b', '#3a2417', '#17130f', '#eeeae2', '#d9b04a', '#c68a63', '#3b4a63', '#a5544c'], 'cars': ['#8d1f22', '#141b22', '#b81a14', '#9aa0a6', '#f0ecdc', '#141416', '#fff2c8', '#c8ccd0'],
    'furniture': ['#3f6b78', '#d6a02a', '#8a5a34', '#22252a', '#f2efe6', '#b9bec4', '#ffd9a0'], 'rail': ['#19a7a0', '#141b22', '#f2f4f6', '#23262a', '#a7abb0', '#fff2c8', '#b81a14', '#ffd9a0'], 'houses': ['#e9e2d0', '#4a4038', '#6d8494', '#f1ece0', '#7a2a24', '#8a5140', '#22302a', '#8a857a', '#b0aa9c'], 'street': ['#c8302a', '#23262a', '#8a6242', '#234f9a', '#d9ab22', '#4c7a3f', '#a49e92', '#f0ece2'], 'trees': []}
def mat(h):
    m = bpy.data.materials.get(h)
    if not m: m = bpy.data.materials.new(h); c = [(int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5)] + [1]; m.diffuse_color = c; m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = c
    return m
def group(n):
    b = n.split('.')[0]
    return 'cars' if b in things.CARS or b in rides.RIDES or b in ('moto', 'quad') else 'rail' if b in ('nose_bullet', 'nose_sky', 'pylon', 'cap', 'ring', 'canopy', 'bench2') else 'furniture' if b.startswith('fur_') else 'houses' if b.startswith('house') else 'trees' if b in ('leaves', 'trunk', 't') else 'street' if b in ('hydrant', 'bench', 'bin', 'mailbox', 'newsbox', 'planter', 'rack', 'cone') else 'people'
rows = {k: [0, i * -9.0] for i, k in enumerate(('people', 'street', 'cars', 'rail', 'furniture', 'trees', 'houses'))}; prev = None
for o in list(bpy.context.scene.objects):
    if o.type != 'MESH': continue
    g = group(o.name); o.hide_render = False; o.name = g + ' ' + o.name; c = bpy.data.collections.get(g)
    if not c: c = bpy.data.collections.new(g); bpy.context.scene.collection.children.link(c)
    c.objects.link(o); bpy.context.scene.collection.objects.unlink(o)
    if PAL[g] and not o.data.materials:
        for h in PAL[g]: o.data.materials.append(mat(h))
        if 'body_' in o.name:
            people.KIND['k'] = o.name.split('body_')[1][0]
            for f in o.data.polygons: f.material_index = people.slot(f.center, f)
    if g == 'houses': o.scale = (9, 9, 6)
    w = max(.6, o.dimensions.x * (9 if g == 'houses' else 1)); r = rows[g]
    if g == 'trees' and 'leaves' in o.name and prev is not None: o.location = prev  # leaves go on the trunk just made
    else: r[0] += w / 2; o.location = (r[0], r[1], 0); r[0] += w / 2 + (1.8 if g == 'trees' else .5)
    prev = o.location.copy() if g == 'trees' and 'leaves' not in o.name else None
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'models.blend'), compress=True)