"""python3 raw/blender/build_stores.py (pip install bpy)  -> js/meshesstores.js and raw/blender/modelsstores.blend"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import kit; kit.clear()
import stores
stores.build()
COLORS = dict(accent='#3f6b8c', trim='#d8d2c4', wood='#a9794c', dark='#3b2a20', white='#eeece6', black='#1d1f22', steel='#a9b0b5', grey='#7d8286', glass='#9fc4d2', screen='#7fd0ff', lamp='#fff1cf', red='#c23a34', blue='#2f62ab', yellow='#e6bb35', green='#3f8a52',
              orange='#dd7a2c', purple='#77509b', pink='#e79bb2', cream='#efe1bf', brown='#6f4629', teal='#2c8c8c', leaf='#4d8a42', skin='#dccfbd', mirror='#b9cdd6', tan='#c79d63', gold='#d2a640', navy='#263654', tile='#cfd4d4')
p = os.path.join(HERE, '..', '..', 'js', 'meshesstores.js')
kit.write(p, {'colors': [COLORS[n] for n in stores.S]}, 'meshesstores.js: shelves, counters, chairs and machines for the shops, modelled in Blender by raw/blender/build_stores.py')
t = open(p, encoding='utf8').read().replace('const MESHD =', 'window.MESHDSTORES ='); open(p, 'w', encoding='utf8').write(t)
bpy = kit.bpy
for i, o in enumerate([o for o in bpy.context.scene.objects if o.type == 'MESH']): o.location = ((i % 12) * 3, (i // 12) * 3, 0)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'modelsstores.blend'), compress=True)
