"""Render de estudio con Cycles. uso: escena.py torso.npz salida.png claro|oscuro muestras ancho [arcilla|mascara|marmol]"""
import bpy, sys, math, numpy as np
from mathutils import Vector
npz, out, tema, mu, ancho = sys.argv[1:6]; mu = int(mu); W = int(ancho); arc = 'arcilla' in sys.argv; osc = tema == 'oscuro'
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
D = np.load(npz); v, f = D['v'], D['f']
me = bpy.data.meshes.new('t'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype=np.int32)); me.update(calc_edges=True)
me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
for k in ('costura', 'hueco', 'surco', 'musculo'): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', D[k].astype(np.float32))
me.attributes.new('fibra', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', D['fibra'].astype(np.float32).ravel())
o = bpy.data.objects.new('t', me); s.collection.objects.link(o)
sm = o.modifiers.new('sm', 'SMOOTH'); sm.factor = .5; sm.iterations = 4
# ——— Materiales ———
def nodo(t, tipo, **k):
    n = t.nodes.new(tipo)
    for a, b in k.items():
        if a.startswith('_'): n.inputs[a[1:].replace('_', ' ')].default_value = b
        else: setattr(n, a, b)
    return n
def material():
    m = bpy.data.materials.new('piedra'); m.use_nodes = True; t = m.node_tree; L = t.links.new; t.nodes.clear(); sal = t.nodes.new('ShaderNodeOutputMaterial')
    if arc:
        b = nodo(t, 'ShaderNodeBsdfPrincipled'); b.inputs['Base Color'].default_value = (.6, .55, .48, 1); b.inputs['Roughness'].default_value = .45; L(b.outputs[0], sal.inputs[0]); return m
    co = nodo(t, 'ShaderNodeTexCoord'); at = nodo(t, 'ShaderNodeAttribute', attribute_name='costura')
    # mármol: vetas finas deformadas por ruido
    def veta(esc, det, dist, gros):
        w = nodo(t, 'ShaderNodeTexNoise', _Scale=esc, _Detail=det, _Roughness=.55, _Distortion=dist); L(co.outputs['Object'], w.inputs['Vector'])
        r = nodo(t, 'ShaderNodeMath', operation='SUBTRACT'); L(w.outputs[0], r.inputs[0]); r.inputs[1].default_value = .5
        a = nodo(t, 'ShaderNodeMath', operation='ABSOLUTE'); L(r.outputs[0], a.inputs[0])
        q = nodo(t, 'ShaderNodeMapRange', interpolation_type='SMOOTHERSTEP'); L(a.outputs[0], q.inputs[0]); q.inputs[1].default_value = 0; q.inputs[2].default_value = gros; q.inputs[3].default_value = 1; q.inputs[4].default_value = 0; return q
    v1, v2 = veta(1.7, 4, .7, .016), veta(3.6, 5, .9, .008)
    nube = nodo(t, 'ShaderNodeTexNoise', _Scale=5., _Detail=5); L(co.outputs['Object'], nube.inputs['Vector'])
    base = nodo(t, 'ShaderNodeMix', data_type='RGBA'); base.inputs[6].default_value = (.74, .63, .485, 1); base.inputs[7].default_value = (.84, .74, .59, 1); L(nube.outputs[0], base.inputs[0])
    g1 = nodo(t, 'ShaderNodeMath', operation='MULTIPLY'); L(v1.outputs[0], g1.inputs[0]); g1.inputs[1].default_value = .3
    g2 = nodo(t, 'ShaderNodeMath', operation='MULTIPLY'); L(v2.outputs[0], g2.inputs[0]); g2.inputs[1].default_value = .07
    c1 = nodo(t, 'ShaderNodeMix', data_type='RGBA'); L(g1.outputs[0], c1.inputs[0]); L(base.outputs[2], c1.inputs[6]); c1.inputs[7].default_value = (.36, .33, .31, 1)
    c2 = nodo(t, 'ShaderNodeMix', data_type='RGBA'); L(g2.outputs[0], c2.inputs[0]); L(c1.outputs[2], c2.inputs[6]); c2.inputs[7].default_value = (.50, .38, .24, 1)
    hu = nodo(t, 'ShaderNodeAttribute', attribute_name='hueco'); hm = nodo(t, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); su = nodo(t, 'ShaderNodeAttribute', attribute_name='surco'); sx = nodo(t, 'ShaderNodeMath', operation='MULTIPLY_ADD'); L(su.outputs['Fac'], sx.inputs[0]); sx.inputs[1].default_value = 4.2; L(hu.outputs['Fac'], sx.inputs[2]); L(sx.outputs[0], hm.inputs[0]); hm.inputs[1].default_value = .0; hm.inputs[2].default_value = 6.; hm.inputs[4].default_value = .45
    c3 = nodo(t, 'ShaderNodeMix', data_type='RGBA'); L(hm.outputs[0], c3.inputs[0]); L(c2.outputs[2], c3.inputs[6]); c3.inputs[7].default_value = (.36, .23, .13, 1)
    p = nodo(t, 'ShaderNodeBsdfPrincipled'); L(c3.outputs[2], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .34; p.inputs['Subsurface Weight'].default_value = .18; p.inputs['Subsurface Radius'].default_value = (1., .75, .5); p.inputs['Subsurface Scale'].default_value = .003; p.inputs['Coat Weight'].default_value = .25; p.inputs['Coat Roughness'].default_value = .16
    # oro pulido con un satinado levísimo
    r = nodo(t, 'ShaderNodeTexNoise', _Scale=60., _Detail=4); L(co.outputs['Object'], r.inputs['Vector']); rr = nodo(t, 'ShaderNodeMapRange'); L(r.outputs[0], rr.inputs[0]); rr.inputs[3].default_value = .27; rr.inputs[4].default_value = .34
    or_ = nodo(t, 'ShaderNodeBsdfPrincipled'); or_.inputs['Base Color'].default_value = (.86, .56, .21, 1); or_.inputs['Metallic'].default_value = 1; L(rr.outputs[0], or_.inputs['Roughness'])
    fa = nodo(t, 'ShaderNodeAttribute', attribute_name='fibra'); mu_ = nodo(t, 'ShaderNodeAttribute', attribute_name='musculo')
    def hebra(esc, det): n = nodo(t, 'ShaderNodeTexNoise', _Scale=esc, _Detail=det, _Roughness=.5); L(fa.outputs['Vector'], n.inputs['Vector']); return n
    fino, grueso = hebra(520, 2), hebra(150, 2)
    def op(o, a, b, c=None):
        n = nodo(t, 'ShaderNodeMath', operation=o)
        for k, q in enumerate((a, b, c)):
            if q is None: continue
            if isinstance(q, (int, float)): n.inputs[k].default_value = q
            else: L(q, n.inputs[k])
        return n.outputs[0]
    alt = op('MULTIPLY', op('MULTIPLY_ADD', fino.outputs[0], .45, grueso.outputs[0]), mu_.outputs['Fac'])
    bu = nodo(t, 'ShaderNodeBump'); bu.inputs['Strength'].default_value = 1; bu.inputs['Distance'].default_value = .00125; L(alt, bu.inputs['Height'])
    for q in (p, or_): L(bu.outputs[0], q.inputs['Normal'])
    L(bu.outputs[0], p.inputs['Coat Normal'])
    borde = op('ADD', at.outputs['Fac'], op('MULTIPLY', op('SUBTRACT', op('MULTIPLY_ADD', fino.outputs[0], .5, grueso.outputs[0]), .76), 15.))
    mk = nodo(t, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); L(borde, mk.inputs[0]); mk.inputs[1].default_value = .2; mk.inputs[2].default_value = 3.6
    if 'marmol' in sys.argv: mk.inputs[1].default_value, mk.inputs[2].default_value = 900, 999  # sin oro
    # la piedra se calienta al acercarse al oro
    ca = nodo(t, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); L(at.outputs['Fac'], ca.inputs[0]); ca.inputs[1].default_value = -15; ca.inputs[2].default_value = 1; ca.inputs[4].default_value = 0 if 'marmol' in sys.argv else .55
    c4 = nodo(t, 'ShaderNodeMix', data_type='RGBA'); L(ca.outputs[0], c4.inputs[0]); L(c3.outputs[2], c4.inputs[6]); c4.inputs[7].default_value = (.66, .42, .17, 1); L(c4.outputs[2], p.inputs['Base Color'])
    og = nodo(t, 'ShaderNodeMix', data_type='RGBA'); L(hm.outputs[0], og.inputs[0]); og.inputs[6].default_value = (.86, .56, .21, 1); og.inputs[7].default_value = (.42, .20, .05, 1); L(og.outputs[2], or_.inputs['Base Color'])
    mx = nodo(t, 'ShaderNodeMixShader'); L(mk.outputs[0], mx.inputs[0]); L(p.outputs[0], mx.inputs[1]); L(or_.outputs[0], mx.inputs[2]); L(mx.outputs[0], sal.inputs[0])
    return m
me.materials.append(material())
# ——— Cámara: 390 × 336 pt de escena (la zona sobre el panel) ———
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens = 85; cam.data.sensor_width = 36
o.rotation_euler = (0, 0, math.radians(28))
T = Vector((.008, -.02, 1.205)); cam.location = T + Vector((0, -1.40, -.02)); cam.rotation_euler = (T - cam.location).to_track_quat('-Z', 'Y').to_euler()
# ——— Luz de estudio ———
def luz(p, tam, e, c, a=T, forma=None):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = c; l.shape = 'RECTANGLE'; l.size, l.size_y = tam; q = bpy.data.objects.new('l', l); s.collection.objects.link(q); q.location = p; q.rotation_euler = (Vector(a) - q.location).to_track_quat('-Z', 'Y').to_euler(); return q
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
def pared(c):
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, .62, 1.2), rotation=(math.radians(90), 0, 0)); q = bpy.context.object; m = bpy.data.materials.new('pared'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = .9; b.inputs['Specular IOR Level'].default_value = .2; q.data.materials.append(m)
if osc:
    pared((.006, .014, .040)); bg.inputs[0].default_value = (.08, .13, .28, 1); bg.inputs[1].default_value = .16
    luz((-.48, -.66, 2.38), (.34, .40), 29, (1, .87, .70)); luz((-1.3, -.25, 1.5), (.2, .9), 3, (1, .85, .66)); luz((1.25, .40, 1.55), (.25, 1.4), 24, (.48, .64, 1.)); luz((-1.1, .45, 1.45), (.2, 1.3), 6, (1, .82, .6))
    luz((1.2, -1.6, 1.5), (.7, 1.6), 1.6, (.70, .80, 1.)); luz((0, -1.0, 2.6), (1.8, .3), 5, (1, .9, .75)); luz((-.2, -1.9, .3), (2.2, .4), 1.1, (1, .78, .5))
    luz((-.75, .1, 1.95), (.3, .3), 2.6, (.38, .54, 1), a=(.30, .62, 1.30))
else:
    pared((.56, .455, .325)); bg.inputs[0].default_value = (1, .88, .72, 1); bg.inputs[1].default_value = .13
    luz((-.48, -.66, 2.40), (.36, .42), 40, (1, .90, .74)); luz((-1.3, -.25, 1.5), (.2, .9), 2.5, (1, .92, .78)); luz((1.25, .40, 1.55), (.25, 1.4), 6, (.93, .95, 1.)); luz((1.2, -1.6, 1.4), (.7, 1.5), .9, (.95, .96, 1.)); luz((0, -1.0, 2.6), (1.8, .3), 5, (1, .95, .86)); luz((-.2, -1.9, .3), (2.2, .4), 1., (1, .86, .66))
    luz((-.9, -.3, 2.3), (.8, .8), 12, (1, .93, .80), a=(.2, .62, 1.35))
r = s.render; r.engine = 'CYCLES'; s.cycles.samples = mu; s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .04 if mu < 100 else .012; s.cycles.use_auto_tile = False; r.use_persistent_data = True; s.cycles.max_bounces = 8; s.cycles.sample_clamp_indirect = 6; r.film_transparent = False; r.resolution_x = W; r.resolution_y = int(W * 440 / 390); r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'
s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.view_settings.exposure = .35
if 'mascara' in sys.argv:  # solo la forma del oro, para el destello al guardar
    m = bpy.data.materials.new('mk'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); a = nodo(t, 'ShaderNodeAttribute', attribute_name='costura'); q = nodo(t, 'ShaderNodeMath', operation='GREATER_THAN'); q.inputs[1].default_value = 0; e = nodo(t, 'ShaderNodeEmission'); x = nodo(t, 'ShaderNodeOutputMaterial'); t.links.new(a.outputs['Fac'], q.inputs[0]); t.links.new(q.outputs[0], e.inputs['Strength']); t.links.new(e.outputs[0], x.inputs[0]); me.materials[0] = m
    for q in list(s.collection.all_objects):
        if q.type == 'LIGHT' or q.name.startswith('Plane'): bpy.data.objects.remove(q)
    bg.inputs[1].default_value = 0; s.view_settings.view_transform = 'Raw'; s.view_settings.look = 'None'; s.view_settings.exposure = 0; s.cycles.use_denoising = False
r.filepath = out; bpy.ops.render.render(write_still=True)
