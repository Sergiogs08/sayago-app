"""Retrato del entrenador en color, con pelo hebra a hebra. uso: retrato.py AQ carpeta_postura carpeta_png alto muestras ángulos(coma)   entorno: CENTRO, ESCALA, RECORTE=x0,x1,y0,y1"""
import bpy, sys, os, math, json, pickle, struct, numpy as np; from mathutils import Vector
AQ, PO, CAR, ALTO, MU, ANG = sys.argv[1:7]; ALTO, MU = int(ALTO), int(MU); os.makedirs(CAR, exist_ok=True); E = lambda k, d: float(os.environ.get(k, d))
b = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/maniqui/atleta16.bin'), 'rb').read(); n = struct.unpack('<I', b[:4])[0]; C = json.loads(b[4:4 + n]); o = 4 + n; nv = C['v']; r = {}
for k, t, c in (('pos', '<i2', 4), ('peso', 'u1', 8), ('trato', 'u1', 4), ('dato', 'i1', 4), ('uv', '<u2', 2)): r[k] = np.frombuffer(b, t, nv * c, o).reshape(nv, c); o += r[k].nbytes
f = np.frombuffer(b, '<u2', C['t'] * 3, o).reshape(-1, 3).astype(int); uv = r['uv'] / 65535; tip = r['trato'][:, 2]; P0 = r['pos'][:, :3] * C['escala'] / 32767
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; a3 = lambda v: np.c_[v[:, 0], -v[:, 2], v[:, 1]] / 10
raiz = bpy.data.objects.new('r', None); S.collection.objects.link(raiz)
def mat(n, col=(.5, .5, .5), ru=.5, img=None, **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; T = m.node_tree; q = T.nodes['Principled BSDF']; q.inputs['Base Color'].default_value = (*col, 1); q.inputs['Roughness'].default_value = ru
    for a, v in k.items(): q.inputs[a.replace('_', ' ')].default_value = v
    return m, T, q
def tex(T, ruta, dato=False): i = T.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(ruta); i.interpolation = 'Cubic'; dato and setattr(i.image.colorspace_settings, 'name', 'Non-Color'); return i.outputs[0]
mp, T, q = mat('piel', Subsurface_Weight=.32, Subsurface_Scale=.006, Coat_Weight=.05, Coat_Roughness=.35); q.inputs['Subsurface Radius'].default_value = (1, .3, .15); L = T.links.new
ga = T.nodes.new('ShaderNodeGamma'); ga.inputs[1].default_value = E('TONO', 1.10); L(tex(T, AQ + '/tex/c4.png'), ga.inputs[0]); L(ga.outputs[0], q.inputs['Base Color']); mr = T.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = E('MATE', .56); mr.inputs[4].default_value = .05; L(tex(T, AQ + '/tex/ojo4.png', True), mr.inputs[0]); L(mr.outputs[0], q.inputs['Roughness'])
nm = T.nodes.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = E('RELIEVE', 1.35); L(tex(T, AQ + '/tex/n.png', True), nm.inputs['Color']); co = T.nodes.new('ShaderNodeTexCoord'); po = T.nodes.new('ShaderNodeTexNoise'); po.inputs['Scale'].default_value = 1500; po.inputs['Detail'].default_value = 3; L(co.outputs['Object'], po.inputs['Vector']); bu = T.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = E('PORO', .45); bu.inputs['Distance'].default_value = .0005; L(po.outputs[0], bu.inputs['Height']); L(nm.outputs[0], bu.inputs['Normal']); L(bu.outputs[0], q.inputs['Normal'])
mt, T, q = mat('tela', (.010, .0105, .013), .82, Sheen_Weight=.35, Sheen_Roughness=.4); L = T.links.new; at = T.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'cin'; mx = T.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs[6].default_value = (.010, .0105, .013, 1); mx.inputs[7].default_value = (.62, .38, .17, 1); ab = T.nodes.new('ShaderNodeMath'); ab.operation = 'COMPARE'; ab.inputs[1].default_value = -3.4; ab.inputs[2].default_value = .16; L(at.outputs['Fac'], ab.inputs[0]); L(ab.outputs[0], mx.inputs[0]); L(mx.outputs[2], q.inputs['Base Color']); L(ab.outputs[0], q.inputs['Metallic']); rg = T.nodes.new('ShaderNodeMapRange'); rg.inputs[3].default_value = .82; rg.inputs[4].default_value = .32; L(ab.outputs[0], rg.inputs[0]); L(rg.outputs[0], q.inputs['Roughness'])
co = T.nodes.new('ShaderNodeTexCoord'); mg = T.nodes.new('ShaderNodeMapping'); mg.inputs['Scale'].default_value = (700, 700, 900); L(co.outputs['Object'], mg.inputs[0]); wv = T.nodes.new('ShaderNodeTexNoise'); wv.inputs['Scale'].default_value = 1; L(mg.outputs[0], wv.inputs['Vector']); bu = T.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = .35; bu.inputs['Distance'].default_value = .0008; L(wv.outputs[0], bu.inputs['Height']); L(bu.outputs[0], q.inputs['Normal'])
def malla(cual, m, sub):
    # un punto por sitio, para que la subdivisión no abra las costuras del atlas
    k = cual[f].all(1); g = f[k]; us = np.unique(g); q_, ig = np.unique(np.round(P0[us] * 4000).astype(int), axis=0, return_inverse=True); ig = ig.ravel(); re = np.zeros(nv, int); re[us] = ig; h = re[g]; ok = (h[:, 0] != h[:, 1]) & (h[:, 1] != h[:, 2]) & (h[:, 0] != h[:, 2]); h, g = h[ok], g[ok]; pr = np.zeros(len(q_), int); pr[ig] = us
    me = bpy.data.meshes.new('m'); me.from_pydata(a3(P0[pr]).tolist(), [], h.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(h), bool)); w = uv[g.ravel()].copy(); w[:, 1] = 1 - w[:, 1]; me.uv_layers.new(name='uv').data.foreach_set('uv', w.astype('f4').ravel()); alt = P0[pr, 1] - .02 * P0[pr, 2]; me.attributes.new('cin', 'FLOAT', 'POINT').data.foreach_set('value', ((alt - alt.max()) * 10).astype('f4')); me.materials.append(m); ob = bpy.data.objects.new('m', me); S.collection.objects.link(ob); ob.parent = raiz
    if sub: s = ob.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub; s.subdivision_type = 'SIMPLE' if m == mt else 'CATMULL_CLARK'
    return me, pr
ME = [malla(tip < 30, mp, 1), malla((tip > 30) & (tip < 100), mt, 1)]
def hebras(H, r0, mela, rojo, punta=.75):
    cu = bpy.data.hair_curves.new('h'); cu.add_curves([H.shape[1]] * len(H)); ra = cu.attributes.get('radius') or cu.attributes.new('radius', 'FLOAT', 'POINT'); tt = np.tile(np.linspace(0, 1, H.shape[1]), len(H)); ra.data.foreach_set('value', (np.repeat(r0, H.shape[1]) * (1 - punta * tt ** 2)).astype('f4'))
    hm = bpy.data.materials.new('hebra'); hm.use_nodes = True; T = hm.node_tree; T.nodes.clear(); q = T.nodes.new('ShaderNodeBsdfHairPrincipled'); q.parametrization = 'MELANIN'
    for k, v in (('Melanin', mela), ('Melanin Redness', rojo), ('Random Color', .35), ('Roughness', .34)): q.inputs[k].default_value = v
    T.links.new(q.outputs[0], T.nodes.new('ShaderNodeOutputMaterial').inputs[0]); cu.materials.append(hm); ob = bpy.data.objects.new('h', cu); S.collection.objects.link(ob); ob.parent = raiz; return cu, H
su = json.load(open(f"{PO}/{ANG.split(',')[0]}.json"))['suelo']; h0 = np.load(AQ + '/hebras.npy') / 10 + [0, su, 0]; ve = np.load(AQ + '/vello.npz')
PELOS = [hebras(h0, np.full(len(h0), 78e-6), E('MELA', .82), .22)] + [hebras(ve['h'][ve['t'] == k], ve['r'][ve['t'] == k], m_, ro) for k, m_, ro in ((0, .78, .42), (1, .86, .22), (2, .86, .22))]
def pon(a):
    V = np.fromfile(f'{PO}/{a}.f32', '<f4').reshape(-1, 3); J = json.load(open(f'{PO}/{a}.json')); M = np.array(J['cabeza']).reshape(3, 4)
    for me, pr in ME: me.vertices.foreach_set('co', a3(V[pr]).astype('f4').ravel()); me.update()
    for cu, H in PELOS: p = H.reshape(-1, 3) @ M[:, :3].T + M[:, 3]; cu.attributes['position'].data.foreach_set('vector', a3(p).astype('f4').ravel()); cu.update_tag()
ce, esc = E('CENTRO', 1.385), E('ESCALA', .96); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); S.collection.objects.link(cam); S.camera = cam; cam.data.lens = 85; cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 36; cam.location = (0, -esc * 85 / 36, ce + .02); cam.rotation_euler = (Vector((0, 0, ce)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
def luz(p, tam, e, c, a=(0, 0, 1.4)): l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.shape = 'RECTANGLE'; l.size, l.size_y = tam; l.color = c; x = bpy.data.objects.new('l', l); S.collection.objects.link(x); x.location = p; x.rotation_euler = (Vector(a) - x.location).to_track_quat('-Z', 'Y').to_euler()
luz((-1.45, -1.45, 2.6), (.6, .8), 40, (1, .95, .90), (0, 0, 1.45)); luz((1.7, -1.5, 1.5), (1.4, 1.6), 4.5, (.86, .91, 1)); luz((1.15, 1.55, 1.75), (.25, 1.8), 22, (1, .88, .76)); luz((-1.25, 1.55, 1.7), (.25, 1.8), 20, (.80, .89, 1)); luz((0, .5, 2.9), (.7, .4), 16, (1, .93, .85))
luz((-.35, -2.3, 1.75), (.22, .22), 1.6, (1, .97, .94), (0, 0, 1.68))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.10, .105, .12, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .30
R = S.render; R.engine = 'CYCLES'; S.cycles.samples = MU; S.cycles.use_denoising = True; S.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02; R.film_transparent = True; R.image_settings.color_mode = 'RGBA'; R.resolution_y = ALTO; R.resolution_x = round(ALTO * .8); S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = E('LUZ', .38)
if os.environ.get('RECORTE'): R.use_border = R.use_crop_to_border = True; R.border_min_x, R.border_max_x, R.border_min_y, R.border_max_y = [float(x) for x in os.environ['RECORTE'].split(',')]
for a in ANG.split(','):
    p = f'{CAR}/{a}.png'
    if os.path.exists(p) and not os.environ.get('OTRA'): continue
    pon(a); raiz.rotation_euler = (0, 0, math.radians(float(a))); R.filepath = p; bpy.ops.render.render(write_still=True)
