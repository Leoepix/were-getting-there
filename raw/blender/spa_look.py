"""spa_look.py - a quick picture of a figure: python spa_look.py out.png injector|shukun [zoom] (Cycles, vertex colours)"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
from sculpt import *; import spa_people, pickle
def scene(M, out, cam=(1.5, -4.2, 1.7), at=(0, 0, 1.12), lens=60, res=(900, 1200), dark=1, spp=48):
    me = bpy.data.meshes.new('m'); me.from_pydata(M['v'].tolist(), [], M['i'].tolist()); o = bpy.data.objects.new('m', me); sc = bpy.context.scene
    for q in list(sc.collection.objects): q.hide_render = True
    sc.collection.objects.link(o)
    for p in me.polygons: p.use_smooth = True
    me.normals_split_custom_set_from_vertices(M['n'].tolist()); a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); L = np.where(M['c'] < .04045, M['c'] / 12.92, ((M['c'] + .055) / 1.055) ** 2.4); a.data.foreach_set('color', np.concatenate([L, np.ones((len(L), 1))], 1).astype(np.float32).ravel()); g = me.attributes.new('g', 'FLOAT', 'POINT'); g.data.foreach_set('value', M['g'])
    m = bpy.data.materials.new('m'); m.use_nodes = True; N = m.node_tree; b = N.nodes['Principled BSDF']; c = N.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'c'; N.links.new(c.outputs[0], b.inputs['Base Color']); N.links.new(c.outputs[0], b.inputs['Emission Color']); t = N.nodes.new('ShaderNodeAttribute'); t.attribute_name = 'g'; N.links.new(t.outputs['Fac'], b.inputs['Emission Strength']); b.inputs['Roughness'].default_value = .5; me.materials.append(m)
    def li(loc, e, col, size): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = col; l.size = size; q = bpy.data.objects.new('l', l); q.location = loc; q.rotation_euler = (Vector(at) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q)
    if dark: li((1.2, -2.6, 3), 110, (1, .93, .82), .6); li((-2.4, -.4, 1.4), 70, (.4, 1, .75), 1); li((1.5, 2.4, 2.4), 110, (1, .3, .3), .8)
    else: li((1.6, -3, 3), 190, (1, .95, .88), 1.6); li((-2.6, -1.6, 1.8), 80, (.8, .88, 1), 2); li((.5, 2.6, 2.6), 130, (1, .85, .8), 1)
    bpy.ops.mesh.primitive_plane_add(size=30); fl = bpy.context.object; fm = bpy.data.materials.new('f'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.03, .035, .035, 1) if dark else (.5, .46, .48, 1); fl.data.materials.append(fm)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.006, .009, .01, 1) if dark else (.35, .33, .36, 1)
    k = bpy.data.cameras.new('c'); k.lens = lens; q = bpy.data.objects.new('c', k); q.location = cam; q.rotation_euler = (Vector(at) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(q); sc.camera = q; sc.render.engine = 'CYCLES'; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = res; sc.render.filepath = out; sc.view_settings.view_transform = 'AgX'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    out, who = sys.argv[1:3]; bpy.ops.wm.read_factory_settings(use_empty=True); p = f'/tmp/{who}.pkl'
    if '--new' in sys.argv or not os.path.exists(p): M, J = getattr(spa_people, who)(); pickle.dump((M, J), open(p, 'wb'))
    else: M, J = pickle.load(open(p, 'rb'))
    z = {'injector': [((1.3, -4.4, 1.75), (0, 0, 1.12), 60), ((.55, -1.5, 2.05), (0, -.15, 1.97), 70), ((3.4, 2.6, 1.7), (0, 0, 1.1), 60)], 'shukun': [((.9, -3.9, 1.35), (0, 0, .88), 65), ((.3, -1.15, 1.62), (0, 0, 1.56), 65)]}[who]
    for i, (c, a, l) in enumerate(z):
        for q in list(bpy.context.scene.collection.objects): bpy.data.objects.remove(q)
        scene(M, out.replace('.png', f'{i}.png'), c, a, l, (720, 960), who == 'injector', 24)
