"""Estatua giratoria: tres pases por ángulo (mármol, oro y máscara). El oro y el mármol se mezclan en el móvil, músculo a músculo.
uso: estatua.py cuerpo.npz carpeta alto muestras pases(mox) fotograma,fotograma,…  (32 por vuelta)"""
import bpy, os, sys, math, numpy as np
from mathutils import Vector
npz, C, H, mu, pases, gr = sys.argv[1:7]; H = int(H); mu = int(mu); gr = [int(g) for g in gr.split(',')]
AN, AL, ZC, PICADO = .96, 1.62, .705, 4.  # encuadre en metros; lo usa también src/ui/Estatua.tsx
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; D = np.load(npz); v, f = D['v'], D['f']
me = bpy.data.meshes.new('t'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.astype(np.float32).ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.astype(np.int32).ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
for k in ('hueco', 'surco', 'musculo', 'borde'): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', D[k].astype(np.float32))
me.attributes.new('ident', 'FLOAT', 'FACE').data.foreach_set('value', D['id'][f[:, 0]].astype(np.float32)); me.attributes.new('fibra', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', D['fibra'].astype(np.float32).ravel())
o = bpy.data.objects.new('t', me); s.collection.objects.link(o); sm = o.modifiers.new('sm', 'SMOOTH'); sm.factor = .5; sm.iterations = 12
class Mat:
    def __init__(q, n): q.m = bpy.data.materials.new(n); q.m.use_nodes = True; q.t = q.m.node_tree; q.t.nodes.clear(); q.sal = q.t.nodes.new('ShaderNodeOutputMaterial'); q.co = q.n('ShaderNodeTexCoord').outputs['Object']
    def n(q, tipo, **k):
        x = q.t.nodes.new(tipo)
        for a, b in k.items():
            if a.startswith('_'): x.inputs[a[1:].replace('_', ' ')].default_value = b
            else: setattr(x, a, b)
        return x
    def L(q, a, b): q.t.links.new(a, b)
    def at(q, k): return q.n('ShaderNodeAttribute', attribute_name=k).outputs['Fac']
    def op(q, o, *xs):
        x = q.n('ShaderNodeMath', operation=o)
        for k, y in enumerate(xs): (setattr(x.inputs[k], 'default_value', y) if isinstance(y, (int, float)) else q.L(y, x.inputs[k]))
        return x.outputs[0]
    def rango(q, y, a, b, c=0., d=1.):
        x = q.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); q.L(y, x.inputs[0])
        for k, z in zip((1, 2, 3, 4), (a, b, c, d)): x.inputs[k].default_value = z
        return x.outputs[0]
    def mez(q, t, a, b):
        x = q.n('ShaderNodeMix', data_type='RGBA'); q.L(t, x.inputs[0])
        for k, y in ((6, a), (7, b)): (setattr(x.inputs[k], 'default_value', (*y, 1)) if isinstance(y, tuple) else q.L(y, x.inputs[k]))
        return x.outputs[2]
    def ruido(q, esc, det, vec=None, dist=0): x = q.n('ShaderNodeTexNoise', _Scale=esc, _Detail=det, _Distortion=dist); q.L(vec or q.co, x.inputs['Vector']); return x.outputs[0]
    def veta(q, esc, det, dist, gros): return q.rango(q.op('ABSOLUTE', q.op('SUBTRACT', q.ruido(esc, det, None, dist), .5)), 0, gros, 1, 0)
    def fibras(q, dist):
        fa = q.n('ShaderNodeAttribute', attribute_name='fibra').outputs['Vector']; q.hebra = q.op('MULTIPLY_ADD', q.ruido(520, 2, fa), .45, q.ruido(150, 2, fa)); b = q.n('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = dist; q.L(q.op('MULTIPLY', q.hebra, q.at('musculo')), b.inputs['Height']); return b.outputs[0]
    def hondo(q): return q.rango(q.op('MULTIPLY_ADD', q.at('surco'), 4.2, q.at('hueco')), 0, 6., 0, .62)
def marmol():
    q = Mat('marmol'); base = q.mez(q.ruido(5, 5), (.74, .65, .52), (.86, .78, .65)); c = q.mez(q.op('MULTIPLY', q.veta(1.7, 4, .7, .018), .55), base, (.34, .32, .31)); c = q.mez(q.op('MULTIPLY', q.veta(3.6, 5, .9, .008), .16), c, (.50, .38, .24)); c = q.mez(q.hondo(), c, (.34, .22, .13))
    p = q.n('ShaderNodeBsdfPrincipled'); q.L(c, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .34; p.inputs['Subsurface Weight'].default_value = .16; p.inputs['Subsurface Radius'].default_value = (1., .75, .5); p.inputs['Subsurface Scale'].default_value = .003; p.inputs['Coat Weight'].default_value = .3; p.inputs['Coat Roughness'].default_value = .14; b = q.fibras(.0010); q.L(b, p.inputs['Normal']); q.L(b, p.inputs['Coat Normal']); q.L(p.outputs[0], q.sal.inputs[0]); return q.m
def oro():
    q = Mat('oro'); p = q.n('ShaderNodeBsdfPrincipled'); p.inputs['Metallic'].default_value = 1; q.L(q.mez(q.hondo(), (1., .655, .26), (.48, .23, .06)), p.inputs['Base Color']); q.L(q.rango(q.ruido(60, 4), .3, .7, .23, .29), p.inputs['Roughness']); q.L(q.fibras(.0014), p.inputs['Normal']); q.L(p.outputs[0], q.sal.inputs[0]); return q.m
def mascara():
    # R: músculo · G: fuerza del oro, con el borde deshilachado siguiendo la fibra · B: profundidad, para girar sin saltos
    q = Mat('mascara'); q.fibras(.001); g = q.rango(q.op('ADD', q.at('borde'), q.op('MULTIPLY', q.op('SUBTRACT', q.hebra, .72), 9.)), .8, 6.5)
    cam = q.n('ShaderNodeCameraData').outputs['View Z Depth']; x = q.n('ShaderNodeCombineColor'); q.L(q.op('DIVIDE', q.op('ADD', q.at('ident'), .0), 32.), x.inputs[0]); q.L(g, x.inputs[1]); q.L(q.op('SUBTRACT', 4.5, cam), x.inputs[2]); e = q.n('ShaderNodeEmission'); q.L(x.outputs[0], e.inputs[0]); q.L(e.outputs[0], q.sal.inputs[0]); return q.m
# ——— pedestal: mármol azul noche con filete de oro ———
def torno(perfil, m):
    N = 256; a = np.linspace(0, math.tau, N, endpoint=False); vs = [(r * math.cos(t), r * math.sin(t), z) for r, z in perfil for t in a]; k = len(perfil); fs = [(i * N + j, (i + 1) * N + j, (i + 1) * N + (j + 1) % N, i * N + (j + 1) % N) for i in range(k - 1) for j in range(N)]; fs.append(tuple(range((k - 1) * N, k * N))); q = bpy.data.meshes.new('p'); q.from_pydata(vs, [], fs); [setattr(x, 'use_smooth', len(x.vertices) == 4) for x in q.polygons]; q.materials.append(m); w = bpy.data.objects.new('p', q); s.collection.objects.link(w); return w
def piedra():
    q = Mat('piedra'); c = q.mez(q.veta(2.2, 6, 1.1, .02), (.010, .020, .055), (.55, .42, .22)); p = q.n('ShaderNodeBsdfPrincipled'); q.L(c, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .16; p.inputs['Coat Weight'].default_value = .6; q.L(p.outputs[0], q.sal.inputs[0]); return q.m
def dorado(): q = Mat('filete'); p = q.n('ShaderNodeBsdfPrincipled'); p.inputs['Metallic'].default_value = 1; p.inputs['Base Color'].default_value = (.9, .6, .23, 1); p.inputs['Roughness'].default_value = .22; q.L(p.outputs[0], q.sal.inputs[0]); return q.m
R = .30; can = lambda r, z0, z1, b: [(r, z0)] + [(r - b * (1 - math.cos(a)), z1 - b + b * math.sin(a)) for a in np.linspace(0, math.pi / 2, 8)]
zs = v[:, 2].min() + .002; ped = [torno(can(R, zs - .058, zs, .006), piedra()), torno([(R + .004, zs - .030), (R + .007, zs - .028), (R + .007, zs - .022), (R + .004, zs - .020)], dorado())]
# ——— cámara y luz ———
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = AL; pi = math.radians(PICADO); T = Vector((0, 0, ZC)); cam.location = T + Vector((0, -4 * math.cos(pi), 4 * math.sin(pi))); cam.rotation_euler = (math.pi / 2 - pi, 0, 0)
def luz(p, tam, e, c, a=(0, 0, .85)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = c; l.shape = 'RECTANGLE'; l.size, l.size_y = tam; q = bpy.data.objects.new('l', l); s.collection.objects.link(q); q.location = p; q.rotation_euler = (Vector(a) - q.location).to_track_quat('-Z', 'Y').to_euler(); q.visible_camera = False; return q
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (.30, .36, .50, 1); bg.inputs[1].default_value = .085
luces = [luz((-1.15, -1.5, 2.75), (.55, .7) , 78, (1, .87, .71)), luz((-1.9, -.35, 1.1), (.3, 1.8), 10, (1, .86, .66)), luz((1.65, .75, 1.0), (.35, 2.0), 62, (.56, .70, 1.)), luz((-1.35, .95, 1.1), (.3, 1.9), 26, (1, .82, .58)), luz((1.5, -2.2, 1.0), (.9, 2.0), 3.2, (.62, .82, 1.)), luz((0, -1.2, 3.0), (2.0, .4), 11, (1, .9, .75)), luz((0, -2.6, .1), (2.2, .4), 3.5, (1, .78, .5))]
oro_extra = luz((-.4, -3.2, 1.5), (2.6, .5), 12, (1, .90, .72))
r = s.render; r.engine = 'CYCLES'; s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02; s.cycles.use_auto_tile = False; r.use_persistent_data = True; s.cycles.max_bounces = 5; s.cycles.sample_clamp_indirect = 5; r.film_transparent = True; r.resolution_y = H; r.resolution_x = round(H * AN / AL); r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'
MATS = dict(m=marmol, o=oro, x=mascara); me.materials.append(None)
for p in pases:
    me.materials[0] = MATS[p](); x = p == 'x'
    for q in luces: q.hide_render = x
    bg.inputs[1].default_value = .11 if p == 'o' else .07; bg.inputs[0].default_value = (1, .86, .68, 1) if p == 'o' else (.30, .36, .50, 1); oro_extra.hide_render = p != 'o'
    for q in ped: q.hide_render = x
    s.cycles.samples = 1 if x else mu; s.cycles.use_denoising = not x; s.cycles.pixel_filter_type = 'BOX' if x else 'BLACKMAN_HARRIS'; s.cycles.filter_width = .01 if x else 1.5
    s.view_settings.view_transform = 'Raw' if x else 'AgX'; s.view_settings.look = 'None' if x else 'AgX - Medium High Contrast'; s.view_settings.exposure = 0 if x else .22
    if x: s.cycles.filter_width = .01
    for g in gr:
        if os.path.exists(f'{C}/{p}{g:02d}.png'): continue
        o.rotation_euler = (0, 0, g * math.tau / 32); r.filepath = f'{C}/{p}{g:02d}.png'; bpy.ops.render.render(write_still=True)
