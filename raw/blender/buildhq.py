"""python raw/blender/buildhq.py (with Blender's bpy module, pip install bpy)  -> js/mesheshq.js
The same models as build.py, build6.py and build85.py with several times the shapes, for what stands close to you. The game lays them over the plain ones; phones and the Low setting never load them."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.dont_write_bytecode = True
import kit; kit.clear(); kit.HQ[0] = 1
import people, trees, things, rides, home, six6, come85
people.build(); things.build(); rides.build(); home.build(); trees.build(); six6.build(); come85.build()
p = os.path.join(HERE, '..', '..', 'js', 'mesheshq.js'); kit.write(p, None, 'mesheshq.js: the close-up versions of the models, modelled in Blender by raw/blender/buildhq.py')
t = open(p, encoding='utf8').read().replace('const MESHD =', 'var MESHDHQ ='); open(p, 'w', encoding='utf8').write(t)
if '--blend' in sys.argv: kit.bpy.ops.wm.save_as_mainfile(filepath=sys.argv[-1], compress=True)
