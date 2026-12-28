"""python raw/blender/build6.py (with Blender's bpy module) or blender --background --python raw/blender/build6.py  -> js/meshes6.js and raw/blender/models6.blend"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import kit; kit.clear()
import six6 as six
six.build()
kit.write(os.path.join(HERE, '..', '..', 'js', 'meshes6.js'), None, 'meshes6.js: version 6 vehicles, houses, props and minigame pieces, modelled in Blender by raw/blender/build6.py')
p = os.path.join(HERE, '..', '..', 'js', 'meshes6.js'); t = open(p, encoding='utf8').read().replace('const MESHD =', 'const MESHD6 ='); open(p, 'w', encoding='utf8').write(t)
bpy = kit.bpy; x = 0; row = 0
for i, o in enumerate([o for o in bpy.context.scene.objects if o.type == 'MESH']): o.location = ((i % 14) * 7, (i // 14) * 9, 0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'models6.blend'), compress=True)
