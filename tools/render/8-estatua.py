"""Estatua giratoria v2: por ángulo, tres pases (mármol, oro y máscara), a partir de la piel de piel.py.
uso: estatua.py piel.npz carpeta alto muestras pases(mox) fotogramas  (32 por vuelta)"""
import bpy, os, sys, math, numpy as np
from mathutils import Vector
npz, C, H, mu, pases, gr = sys.argv[1:7]; H = int(H); mu = int(mu); gr = [int(g) for g in gr.split(',')]; os.makedirs(C, exist_ok=True)
AN, AL, ZC, PICADO = .84, 1.92, .865, 3.  # encuadre en metros; lo usa también src/escena/motor.ts
D = np.load(npz); v, f = D['v'], D['f']; PA = [str(x) for x in D['pa']]
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
me = bpy.data.meshes.new('t'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
ide = D['id'].astype(int)
me.attributes.new('ident', 'FLOAT', 'FACE').data.foreach_set('value', np.median(ide[f], axis=1).astype('f4'))
for k, a in (('pelo', D['pelo']), ('tela', D['tela']), ('carne', (ide > 0) * 1.)): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', a.astype('f4'))
o = bpy.data.objects.new('t', me); s.collection.objects.link(o)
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
        x = q.n('ShaderNodeMix', data_type='RGBA'); (setattr(x.inputs[0], 'default_value', t) if isinstance(t, float) else q.L(t, x.inputs[0]))
        for k, y in ((6, a), (7, b)): (setattr(x.inputs[k], 'default_value', (*y, 1)) if isinstance(y, tuple) else q.L(y, x.inputs[k]))
        return x.outputs[2]
    def ruido(q, esc, det, dist=0): x = q.n('ShaderNodeTexNoise', _Scale=esc, _Detail=det, _Distortion=dist); q.L(q.co, x.inputs['Vector']); return x.outputs[0]
    def veta(q, esc, det, dist, gros): return q.rango(q.op('ABSOLUTE', q.op('SUBTRACT', q.ruido(esc, det, dist), .5)), 0, gros, 1, 0)
    def ao(q, d, g): x = q.n('ShaderNodeAmbientOcclusion', samples=12); x.inputs['Distance'].default_value = d; return q.op('POWER', x.outputs['AO'], g)
def tejido(q, c, base, tono):
    # pantalón con cinturilla y filete; el hueco se oscurece con la oclusión del propio render
    t = q.at('tela'); c = q.mez(q.rango(t, -.12, .12), c, base); return q.mez(q.op('MULTIPLY', q.rango(t, .5, .75), q.rango(t, 2.8, 3.05, 1, 0)), c, tono)
def marmol():
    q = Mat('marmol'); c = q.mez(q.ruido(5, 5), (.63, .555, .465), (.70, .625, .53)); c = q.mez(q.op('MULTIPLY', q.veta(1.5, 4, .7, .012), .16), c, (.40, .36, .33)); c = q.mez(q.op('MULTIPLY', q.at('pelo'), .88), c, (.11, .072, .045)); c = q.mez(q.rango(q.ao(.05, 1.4), .25, 1, .55, 0), c, (.20, .12, .075))
    # la cara se proyecta de frente, solo sobre lo que mira hacia delante
    se = q.n('ShaderNodeSeparateXYZ'); q.L(q.co, se.inputs[0]); X, Y, Z = se.outputs; un = q.n('ShaderNodeCombineXYZ'); q.L(q.op('DIVIDE', q.op('ADD', X, .07), .14), un.inputs[0]); q.L(q.op('DIVIDE', q.op('SUBTRACT', Z, .6900 + .8178), .14), un.inputs[1]); im = q.n('ShaderNodeTexImage', extension='CLIP', interpolation='Cubic'); im.image = bpy.data.images.load(os.path.abspath(os.path.join(os.path.dirname(npz) or '.', 'cara.png'))); q.L(un.outputs[0], im.inputs[0]); c = q.mez(q.op('MULTIPLY', im.outputs['Alpha'], q.op('LESS_THAN', Y, -.088)), c, im.outputs['Color'])
    c = tejido(q, c, (.010, .020, .058), (.85, .56, .20)); fi = q.op('MULTIPLY', q.rango(q.at('tela'), .5, .75), q.rango(q.at('tela'), 2.8, 3.05, 1, 0)); te = q.rango(q.at('tela'), -.12, .12); p = q.n('ShaderNodeBsdfPrincipled'); q.L(c, p.inputs['Base Color']); q.L(q.op('ADD', .38, q.op('MULTIPLY', q.op('SUBTRACT', te, fi), .22)), p.inputs['Roughness']); q.L(fi, p.inputs['Metallic']); q.L(q.op('MULTIPLY', q.op('SUBTRACT', 1., te), .10), p.inputs['Subsurface Weight']); p.inputs['Subsurface Radius'].default_value = (1., .6, .38); p.inputs['Subsurface Scale'].default_value = .004; q.L(q.op('MULTIPLY', q.op('SUBTRACT', 1., te), .2), p.inputs['Coat Weight']); p.inputs['Coat Roughness'].default_value = .2; q.L(p.outputs[0], q.sal.inputs[0]); return q.m
def oro():
    q = Mat('oro'); p = q.n('ShaderNodeBsdfPrincipled'); p.inputs['Metallic'].default_value = 1; c = q.mez(q.rango(q.ao(.05, 1.4), .25, 1, .75, 0), (1., .585, .17), (.31, .15, .045)); q.L(c, p.inputs['Base Color']); q.L(q.rango(q.ruido(60, 4), .3, .7, .27, .32), p.inputs['Roughness']); q.L(p.outputs[0], q.sal.inputs[0]); return q.m
def mascara():
    # R: parte · G: hay músculo · B: profundidad, para girar sin saltos
    q = Mat('mascara'); g = q.at('carne')
    cam = q.n('ShaderNodeCameraData').outputs['View Z Depth']; x = q.n('ShaderNodeCombineColor'); q.L(q.op('DIVIDE', q.at('ident'), 63.75), x.inputs[0]); q.L(g, x.inputs[1]); q.L(q.op('SUBTRACT', 4.5, cam), x.inputs[2]); e = q.n('ShaderNodeEmission'); q.L(x.outputs[0], e.inputs[0]); q.L(e.outputs[0], q.sal.inputs[0]); return q.m
def torno(perfil, m):
    N = 256; a = np.linspace(0, math.tau, N, endpoint=False); vs = [(r * math.cos(t), r * math.sin(t), z) for r, z in perfil for t in a]; k = len(perfil); fs = [(i * N + j, (i + 1) * N + j, (i + 1) * N + (j + 1) % N, i * N + (j + 1) % N) for i in range(k - 1) for j in range(N)]; fs.append(tuple(range((k - 1) * N, k * N))); q = bpy.data.meshes.new('p'); q.from_pydata(vs, [], fs); [setattr(x, 'use_smooth', len(x.vertices) == 4) for x in q.polygons]; q.materials.append(m); w = bpy.data.objects.new('p', q); s.collection.objects.link(w); return w
def piedra():
    q = Mat('piedra'); c = q.mez(q.veta(2.2, 6, 1.1, .02), (.010, .020, .055), (.55, .42, .22)); p = q.n('ShaderNodeBsdfPrincipled'); q.L(c, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .16; p.inputs['Coat Weight'].default_value = .6; q.L(p.outputs[0], q.sal.inputs[0]); return q.m
def dorado(): q = Mat('filete'); p = q.n('ShaderNodeBsdfPrincipled'); p.inputs['Metallic'].default_value = 1; p.inputs['Base Color'].default_value = (.9, .6, .23, 1); p.inputs['Roughness'].default_value = .22; q.L(p.outputs[0], q.sal.inputs[0]); return q.m
R = .27; can = lambda r, z0, z1, b: [(r, z0)] + [(r - b * (1 - math.cos(a)), z1 - b + b * math.sin(a)) for a in np.linspace(0, math.pi / 2, 8)]
zs = v[:, 2].min() + .002; ped = [torno(can(R, zs - .05, zs, .006), piedra()), torno([(R + .004, zs - .028), (R + .007, zs - .026), (R + .007, zs - .020), (R + .004, zs - .018)], dorado())]
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = AL; pi = math.radians(PICADO); T = Vector((0, 0, ZC)); cam.location = T + Vector((0, -4 * math.cos(pi), 4 * math.sin(pi))); cam.rotation_euler = (math.pi / 2 - pi, 0, 0)
def luz(p, tam, e, c, a=(0, 0, .95)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = c; l.shape = 'RECTANGLE'; l.size, l.size_y = tam; q = bpy.data.objects.new('l', l); s.collection.objects.link(q); q.location = p; q.rotation_euler = (Vector(a) - q.location).to_track_quat('-Z', 'Y').to_euler(); q.visible_camera = False; return q
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
luces = [luz((-1.25, -1.6, 2.9), (.6, .8), 88, (1, .90, .77)), luz((-1.9, -.35, 1.2), (.3, 1.9), 12, (1, .88, .70)), luz((1.7, .8, 1.1), (.35, 2.1), 62, (.60, .73, 1.)), luz((-1.35, 1., 1.2), (.3, 2.0), 30, (1, .84, .62)), luz((1.6, -2.3, 1.1), (1., 2.2), 9, (.72, .85, 1.)), luz((0, -1.2, 3.2), (2.0, .4), 11, (1, .9, .75)), luz((0, -2.6, .1), (2.2, .4), 5, (1, .82, .62))]
oro_extra = luz((-.4, -3.2, 1.5), (2.6, .5), 13, (1, .90, .72))
r = s.render; r.engine = 'CYCLES'; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('HILOS', 4)); s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02; s.cycles.use_auto_tile = False; r.use_persistent_data = True; s.cycles.max_bounces = 3; s.cycles.sample_clamp_indirect = 5; r.film_transparent = True; r.resolution_y = H; r.resolution_x = round(H * AN / AL); r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'
if os.environ.get('RECORTE'): R_ = bpy.context.scene.render; R_.use_border = R_.use_crop_to_border = True; R_.border_min_x, R_.border_max_x, R_.border_min_y, R_.border_max_y = [float(x) for x in os.environ['RECORTE'].split(',')]
MATS = dict(m=marmol, o=oro, x=mascara); me.materials.append(None)
for q_ in pases:
    me.materials[0] = MATS[q_](); x = q_ == 'x'
    for q in luces: q.hide_render = x
    bg.inputs[1].default_value = .13 if q_ == 'o' else .12; bg.inputs[0].default_value = (1, .86, .68, 1) if q_ == 'o' else (.42, .48, .60, 1); oro_extra.hide_render = q_ != 'o'
    for q in ped: q.hide_render = x
    s.cycles.samples = 1 if x else mu; s.cycles.use_denoising = not x; s.cycles.pixel_filter_type = 'BOX' if x else 'BLACKMAN_HARRIS'; s.cycles.filter_width = .01 if x else 1.5
    s.view_settings.view_transform = 'Raw' if x else 'AgX'; s.view_settings.look = 'None' if x else 'AgX - Medium High Contrast'; s.view_settings.exposure = 0 if x else .2
    for g in gr:
        if os.path.exists(f'{C}/{q_}{g:02d}.png'): continue
        o.rotation_euler = (0, 0, g * math.tau / 32); r.filepath = f'{C}/{q_}{g:02d}.png'; bpy.ops.render.render(write_still=True)
print('partes', PA)
