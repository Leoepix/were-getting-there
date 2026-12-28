"""python raw/blender/build85.py (with Blender's bpy module) or blender --background --python raw/blender/build85.py  -> js/meshes85.js and raw/blender/models85.blend"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import kit; kit.clear()
import come85
come85.build()
p = os.path.join(HERE, '..', '..', 'js', 'meshes85.js')
kit.write(p, None, 'meshes85.js: version 8.5 street furniture, houses, buildings, furniture and landmark pieces, modelled in Blender by raw/blender/build85.py')
t = open(p, encoding='utf8').read().replace('const MESHD =', 'const MESHD85 ='); open(p, 'w', encoding='utf8').write(t)
bpy = kit.bpy
for i, o in enumerate([o for o in bpy.context.scene.objects if o.type == 'MESH']): o.location = ((i % 14) * 9, (i // 14) * 12, 0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'models85.blend'), compress=True)
