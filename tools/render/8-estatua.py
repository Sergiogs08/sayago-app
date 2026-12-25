"""Estatua giratoria v2: por ángulo, tres pases (grafito, músculo encendido y máscara), a partir de la piel de piel.py.
uso: estatua.py piel.npz carpeta alto muestras pases(mox) fotogramas  (32 por vuelta)"""
import bpy, os, sys, math, numpy as np
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from fibras import coordenadas
npz, C, H, mu, pases, gr = sys.argv[1:7]; H = int(H); mu = int(mu); gr = [int(g) for g in gr.split(',')]; os.makedirs(C, exist_ok=True)
AN, AL, ZC, PICADO = .84, 1.92, .865, 3.  # encuadre en metros; lo usa también src/escena/motor.ts
D = np.load(npz); v, f = D['v'], D['f']; PA = [str(x) for x in D['pa']]
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
me = bpy.data.meshes.new('t'); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(f.size); me.loops.foreach_set('vertex_index', f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set('loop_start', np.arange(0, f.size, 3, dtype=np.int32)); me.update(calc_edges=True); me.polygons.foreach_set('use_smooth', np.ones(len(f), bool))
ide = D['id'].astype(int)
me.attributes.new('ident', 'FLOAT', 'FACE').data.foreach_set('value', np.median(ide[f], axis=1).astype('f4'))
# lejos del límite entre músculos: ahí la dirección de la fibra salta y brillaría
import scipy.sparse as sp
E_ = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); A_ = sp.coo_matrix((np.ones(2 * len(E_)), (np.r_[E_[:, 0], E_[:, 1]], np.r_[E_[:, 1], E_[:, 0]])), (len(v),) * 2).tocsr(); A_ = sp.diags(1 / np.maximum(np.asarray(A_.sum(1)).ravel(), 1)) @ A_
dentro = np.ones(len(v)); e_ = E_[ide[E_[:, 0]] != ide[E_[:, 1]]].ravel(); dentro[e_] = 0; dentro[ide == 0] = 0
for _ in range(2): dentro = np.minimum(dentro, A_ @ dentro)
uw = coordenadas(v, ide, PA); me.attributes.new('uw', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.c_[uw, ide * 3.7].astype('f4').ravel())
# el glúteo se enciende a través del pantalón: en el pase encendido, ahí no hay tela. Se pasa un poco del borde, que lo recorta la máscara
glu = np.isin(ide, [k + 1 for k, p in enumerate(PA) if p in ('gluteo_mayor', 'gluteo_medio', 'tensor')]) * 1.
for _ in range(5): glu = np.maximum(glu, np.minimum(1, A_ @ glu * 3))
for k, a in (('glu', glu), ('pelo', D['pelo']), ('tela', D['tela']), ('tinte', D['tinte'] if 'tinte' in D.files else np.ones(len(v))), ('ojo', D['ojo'] if 'ojo' in D.files else np.zeros(len(v))), ('carne', (ide > 0) * 1.), ('dentro', dentro)): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', a.astype('f4'))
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
def fibras(q):
    # haces y fibrillas a lo largo de cada músculo (fibras.py da la dirección); 0 en el surco, 1 en la cresta
    a = q.n('ShaderNodeAttribute', attribute_name='uw').outputs['Vector']
    def r(fu, fw, det, dist):
        v = q.n('ShaderNodeVectorMath', operation='MULTIPLY'); v.inputs[1].default_value = (fu, fw, 1); q.L(a, v.inputs[0]); x = q.n('ShaderNodeTexNoise', _Scale=1, _Detail=det, _Distortion=dist); q.L(v.outputs[0], x.inputs['Vector']); return x.outputs[0]
    return q.op('ADD', q.op('MULTIPLY', q.rango(r(230, 7, 1.5, .4), .30, .66), .75), q.op('MULTIPLY', q.rango(r(720, 16, 2, .3), .25, .75), .25))
def relieve(q, h, fuerza, alto): b = q.n('ShaderNodeBump', _Strength=fuerza, _Distance=alto); q.L(h, b.inputs['Height']); return b.outputs[0]
def mezcla(q, t, a, b): x = q.n('ShaderNodeMixShader'); q.L(t, x.inputs[0]); q.L(a, x.inputs[1]); q.L(b, x.inputs[2]); return x.outputs[0]
def ropa(q, piel, luce=False):
    # pantalón técnico negro; el pelo, más mate que el cuerpo
    t = q.n('ShaderNodeBsdfPrincipled', _Base_Color=(.011, .012, .015, 1), _Roughness=.72, _Sheen_Weight=.25, _Sheen_Roughness=.4); q.L(relieve(q, q.ruido(900, 1), .25, .0008), t.inputs['Normal'])
    c = q.n('ShaderNodeBsdfPrincipled', _Base_Color=(.008, .0085, .010, 1), _Roughness=.58, _Specular_IOR_Level=.3); return mezcla(q, q.at('pelo'), mezcla(q, q.op('MULTIPLY', q.rango(q.at('tela'), -.12, .12), q.op('SUBTRACT', 1, q.at('glu')) if luce else 1), piel, t.outputs[0]), c.outputs[0])
def grafito():
    q = Mat('grafito'); p = q.n('ShaderNodeBsdfPrincipled', _Roughness=.37, _Coat_Weight=.45, _Coat_Roughness=.24); ao = q.op('MAXIMUM', q.rango(q.ao(.05, 1.2), .2, 1, .45, 1), q.op('MULTIPLY', q.op('SUBTRACT', 1, q.at('carne')), .85))
    q.L(q.mez(q.at('tinte'), (.008, .0085, .010), q.mez(ao, (.020, .021, .024), (.076, .080, .090))), p.inputs['Base Color']); q.L(q.rango(q.at('ojo'), .4, .9, .37, .08), p.inputs['Roughness']); carne = q.rango(q.at('dentro'), .5, 1); h = q.op('ADD', q.op('MULTIPLY', q.op('MULTIPLY', fibras(q), carne), .5), q.op('MULTIPLY', q.ruido(420, 3), .12)); q.L(relieve(q, h, .42, .0018), p.inputs['Normal'])
    q.L(ropa(q, p.outputs[0]), q.sal.inputs[0]); return q.m
def oro():
    q = Mat('oro'); p = q.n('ShaderNodeBsdfPrincipled', _Metallic=.9, _Roughness=.34); h = fibras(q); r = q.n('ShaderNodeValToRGB'); q.L(h, r.inputs[0]); e = r.color_ramp.elements
    e[0].position, e[0].color = .05, (.10, .022, .004, 1); e[1].position, e[1].color = .85, (1, .52, .13, 1); e.new(.45).color = (.72, .27, .045, 1)
    q.L(q.mez(q.at('tinte'), (.05, .014, .004), r.outputs[0]), p.inputs['Base Color']); q.L(relieve(q, h, .55, .0022), p.inputs['Normal']); q.L(ropa(q, p.outputs[0], True), q.sal.inputs[0]); return q.m
def mascara():
    # R: parte · G: hay músculo · B: profundidad, para girar sin saltos
    q = Mat('mascara'); g = q.at('carne')
    cam = q.n('ShaderNodeCameraData').outputs['View Z Depth']; x = q.n('ShaderNodeCombineColor'); q.L(q.op('DIVIDE', q.at('ident'), 63.75), x.inputs[0]); q.L(g, x.inputs[1]); q.L(q.op('SUBTRACT', 4.5, cam), x.inputs[2]); e = q.n('ShaderNodeEmission'); q.L(x.outputs[0], e.inputs[0]); q.L(e.outputs[0], q.sal.inputs[0]); return q.m
def torno(perfil, m):
    N = 256; a = np.linspace(0, math.tau, N, endpoint=False); vs = [(r * math.cos(t), r * math.sin(t), z) for r, z in perfil for t in a]; k = len(perfil); fs = [(i * N + j, (i + 1) * N + j, (i + 1) * N + (j + 1) % N, i * N + (j + 1) % N) for i in range(k - 1) for j in range(N)]; fs.append(tuple(range((k - 1) * N, k * N))); q = bpy.data.meshes.new('p'); q.from_pydata(vs, [], fs); [setattr(x, 'use_smooth', len(x.vertices) == 4) for x in q.polygons]; q.materials.append(m); w = bpy.data.objects.new('p', q); s.collection.objects.link(w); return w
def piedra(): q = Mat('peana'); p = q.n('ShaderNodeBsdfPrincipled', _Base_Color=(.012, .013, .016, 1), _Roughness=.34); q.L(p.outputs[0], q.sal.inputs[0]); return q.m
def dorado(): q = Mat('filete'); p = q.n('ShaderNodeBsdfPrincipled'); p.inputs['Metallic'].default_value = 1; p.inputs['Base Color'].default_value = (.9, .6, .23, 1); p.inputs['Roughness'].default_value = .22; q.L(p.outputs[0], q.sal.inputs[0]); return q.m
R = .27; can = lambda r, z0, z1, b: [(r, z0)] + [(r - b * (1 - math.cos(a)), z1 - b + b * math.sin(a)) for a in np.linspace(0, math.pi / 2, 8)]
zs = v[:, 2].min() + .002; ped = [torno(can(R, zs - .05, zs, .006), piedra()), torno([(R + .004, zs - .028), (R + .007, zs - .026), (R + .007, zs - .020), (R + .004, zs - .018)], dorado())]
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(cam); s.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = AL; pi = math.radians(PICADO); T = Vector((0, 0, ZC)); cam.location = T + Vector((0, -4 * math.cos(pi), 4 * math.sin(pi))); cam.rotation_euler = (math.pi / 2 - pi, 0, 0)
def luz(p, tam, e, c, a=(0, 0, .95)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = c; l.shape = 'RECTANGLE'; l.size, l.size_y = tam; q = bpy.data.objects.new('l', l); s.collection.objects.link(q); q.location = p; q.rotation_euler = (Vector(a) - q.location).to_track_quat('-Z', 'Y').to_euler(); q.visible_camera = False; return q
w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']
luces = [luz((-1.8, -.9, 2.2), (.5, 1.6), 130, (1, .95, .88)), luz((1.75, .9, 1.25), (.25, 2.3), 85, (.80, .88, 1.)), luz((-1.5, 1.2, 1.2), (.25, 2.2), 42, (1, .90, .78)), luz((0, .45, 3.0), (.8, .4), 45, (1, .95, .9)), luz((1.3, -2.4, 1.2), (1.4, 2.0), 7, (.9, .93, 1.))]
r = s.render; r.engine = 'CYCLES'; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('HILOS', 4)); s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .02; s.cycles.use_auto_tile = False; r.use_persistent_data = True; s.cycles.max_bounces = 3; s.cycles.sample_clamp_indirect = 5; r.film_transparent = True; r.resolution_y = H; r.resolution_x = round(H * AN / AL); r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '8'
if os.environ.get('RECORTE'): R_ = bpy.context.scene.render; R_.use_border = R_.use_crop_to_border = True; R_.border_min_x, R_.border_max_x, R_.border_min_y, R_.border_max_y = [float(x) for x in os.environ['RECORTE'].split(',')]
MATS = dict(m=grafito, o=oro, x=mascara); me.materials.append(None)
for q_ in pases:
    me.materials[0] = MATS[q_](); x = q_ == 'x'
    for q in luces: q.hide_render = x
    bg.inputs[1].default_value = .03; bg.inputs[0].default_value = (.5, .55, .65, 1)
    for q in ped: q.hide_render = x
    s.cycles.samples = 1 if x else mu; s.cycles.use_denoising = not x; s.cycles.pixel_filter_type = 'BOX' if x else 'BLACKMAN_HARRIS'; s.cycles.filter_width = .01 if x else 1.5
    s.view_settings.view_transform = 'Raw' if x else 'AgX'; s.view_settings.look = 'None' if x else 'AgX - Medium High Contrast'; s.view_settings.exposure = 0 if x else .3
    for g in gr:
        if os.path.exists(f'{C}/{q_}{g:02d}.png'): continue
        o.rotation_euler = (0, 0, g * math.tau / 32); r.filepath = f'{C}/{q_}{g:02d}.png'; bpy.ops.render.render(write_still=True)
print('partes', PA)
