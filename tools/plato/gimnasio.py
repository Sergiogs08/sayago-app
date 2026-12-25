"""El gimnasio que se ve detrás de las demostraciones: una vista esférica trazada con luz real guardada con toda su luz (EXR).
Uso: python tools/plato/gimnasio.py <carpeta de piezas.mts> <salida.exr> [ancho] [muestras] [letra.ttf]
Coordenadas del motor (y arriba); aquí se pasan a z arriba."""
import sys, math, random, numpy as np, bpy
from mathutils import Matrix, Vector
D, SAL = sys.argv[1:3]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 1024; N = int(sys.argv[4]) if len(sys.argv) > 4 else 48; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; R = 78.0; ALTO = 40.0
def mat(n, col, ru=.5, me=0., em=None, fu=0., grano=0., esc=1.):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = ru; b.inputs['Metallic'].default_value = me
    if em: b.inputs['Emission Color'].default_value = (*em, 1); b.inputs['Emission Strength'].default_value = fu
    if grano:
        c = t.nodes.new('ShaderNodeTexCoord'); z = t.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = esc; z.inputs['Detail'].default_value = 6; r = t.nodes.new('ShaderNodeMix'); r.data_type = 'RGBA'; r.inputs[6].default_value = (*[x * (1 - grano) for x in col], 1); r.inputs[7].default_value = (*[x * (1 + grano) for x in col], 1); t.links.new(c.outputs['Object'], z.inputs['Vector']); t.links.new(z.outputs['Fac'], r.inputs[0]); t.links.new(r.outputs[2], b.inputs['Base Color'])
        q = t.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = .25; t.links.new(z.outputs['Fac'], q.inputs['Height']); t.links.new(q.outputs['Normal'], b.inputs['Normal'])
    return m
PIE = [mat('vinilo', (.018, .018, .02), .45), mat('oscuro', (.04, .042, .047), .6), mat('acero', (.6, .62, .65), .25, 1), mat('cinta', (.7, .25, .03), .5), mat('bastidor', (.16, .165, .175), .38), mat('goma', (.012, .012, .012), .7), mat('plastico', (.025, .026, .03), .6), mat('rotulo', (.03, .03, .033), .55), mat('moleteado', (.45, .47, .5), .4, 1)]
def piezas(n):
    f = np.fromfile(f'{D}/{n}.f32', np.float32).reshape(-1, 4); v = np.stack([f[:, 0], -f[:, 2], f[:, 1]], 1); k = len(v) // 3; me = bpy.data.meshes.new(n); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(len(v)); me.loops.foreach_set('vertex_index', np.arange(len(v))); me.polygons.add(k); me.polygons.foreach_set('loop_start', np.arange(k) * 3)
    for m in PIE: me.materials.append(m)
    me.polygons.foreach_set('material_index', np.clip(np.round(f[::3, 3]).astype(int), 0, 8)); me.update(); return me
CACHE = {}
def pon(n, x, z, giro=0, y=0, extra=None):
    """x, z del motor; giro en grados alrededor de la vertical"""
    if n not in CACHE: CACHE[n] = piezas(n)
    o = bpy.data.objects.new(n, CACHE[n]); M = Matrix.Translation((x, -z, y)) @ Matrix.Rotation(math.radians(giro), 4, 'Z'); o.matrix_world = M @ extra if extra else M; sc.collection.objects.link(o); return o
def caja(c, s, m, giro=0, bisel=.12):
    """centro y medios lados en ejes del motor"""
    bpy.ops.mesh.primitive_cube_add(size=2, location=(c[0], -c[2], c[1])); o = bpy.context.object; o.scale = (s[0], s[2], s[1]); o.rotation_euler[2] = math.radians(giro); o.data.materials.append(m); return o
def luz(c, s, col, w, mira=(0, 0, 0)):
    d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = s; d.color = col; d.energy = w; o = bpy.data.objects.new('l', d); o.location = (c[0], -c[2], c[1]); o.rotation_euler = (Vector((mira[0], -mira[2], mira[1])) - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); return o
CAL, FRI, AMB = (1, .70, .42), (.45, .66, 1), (1, .36, .07)
suelo = mat('suelo', (.020, .020, .022), .38, grano=.35, esc=.6); hormigon = mat('hormigon', (.12, .115, .11), .85, grano=.35, esc=.09); negro = mat('negro', (.012, .012, .014), .5); hierro = mat('hierro', (.03, .031, .034), .45, .6)
def ladrillo():
    m = mat('ladrillo', (.09, .05, .035), .85); t = m.node_tree; b = t.nodes['Principled BSDF']; c = t.nodes.new('ShaderNodeTexCoord'); g = t.nodes.new('ShaderNodeMapping'); g.inputs['Rotation'].default_value = (math.pi / 2, 0, 0); q = t.nodes.new('ShaderNodeTexBrick'); q.inputs['Scale'].default_value = .42; q.inputs['Color1'].default_value = (.10, .055, .038, 1); q.inputs['Color2'].default_value = (.045, .028, .022, 1); q.inputs['Mortar'].default_value = (.03, .027, .025, 1); t.links.new(c.outputs['Object'], g.inputs[0]); t.links.new(g.outputs[0], q.inputs[0]); t.links.new(q.outputs[0], b.inputs['Base Color']); return m
lad = ladrillo(); tira = mat('tira', (0, 0, 0), em=(1, .50, .20), fu=16); tubo = mat('tubo', (0, 0, 0), em=(1, .86, .70), fu=14); neon = mat('neon', (0, 0, 0), em=AMB, fu=14)
caja((0, -.5, 0), (R, .5, R), suelo); caja((0, ALTO + .5, 0), (R, .5, R), negro)
# fondo (z-): ladrillo con el nombre en luz, línea cálida y mancuerneros
caja((0, ALTO / 2, -R), (R, ALTO / 2, .5), lad); caja((0, ALTO / 2, R), (R, ALTO / 2, .5), hormigon); caja((-R, ALTO / 2, 0), (.5, ALTO / 2, R), hormigon)
def rotulo(txt, x, y, z, alto, giro=0, fuente=None):
    c = bpy.data.curves.new('t', 'FONT'); c.body = txt; c.align_x = c.align_y = 'CENTER'; c.size = alto; c.extrude = .18; c.space_character = 1.15
    if fuente: c.font = bpy.data.fonts.load(fuente)
    o = bpy.data.objects.new('t', c); o.location = (x, -z, y); o.rotation_euler = (math.pi / 2, 0, math.radians(giro)); o.data.materials.append(neon); sc.collection.objects.link(o); return o
F = sys.argv[5] if len(sys.argv) > 5 else None
rotulo('SAYAGO', -14, 22, -R + 1.4, 11, fuente=F)
def mancuernero(x, z, giro, n=8):
    a = math.radians(giro); u = lambda i, j: (x + i * math.cos(a) + j * math.sin(a), z - i * math.sin(a) + j * math.cos(a)) # i a lo largo, j hacia fuera
    for h, (y, j) in enumerate([(3.2, 1.6), (6.6, .4), (10., -.8)]):
        c = u(0, j); caja((c[0], y - 1.15, c[1]), (n * 1.35, .16, 1.5), hierro, giro); d = u(0, j + 1.35); caja((d[0], y - 1.5, d[1]), (n * 1.35, .07, .07), tira, giro)
        for i in range(n): c = u((i - (n - 1) / 2) * 2.6, j); pon(['m40', 'm30', 'm22', 'm16', 'm10'][min(4, h * 2 + (i > n / 2))], c[0], c[1], giro, y)
    for s in (-1, 1): c = u(s * n * 1.35, 0); caja((c[0], 5, c[1]), (.3, 5, 1.8), hierro, giro)
for x in (-46, -20, 6): mancuernero(x, -R + 7, 0, 9)
caja((0, 15.6, -R + .9), (R - 4, .16, .16), tira); caja((0, 33, -R + .9), (R - 4, .16, .16), tira)
# lateral de cristal (x+): noche con la ciudad fuera
for i in range(9): caja((R, ALTO / 2, -R + i * (R / 4)), (.7, ALTO / 2, .55), hierro)
for y in (1.5, 14, 27, ALTO - 1): caja((R, y, 0), (.5, .4, R), hierro)
ciudad = [mat(f'c{i}', (0, 0, 0), em=c, fu=f) for i, (c, f) in enumerate([((1, .55, .22), 60), ((1, .8, .55), 70), ((.55, .75, 1), 60), ((1, .28, .10), 50)])]
for _ in range(420):
    z = random.uniform(-260, 260); y = random.triangular(-6, 62, 6); d = random.uniform(150, 300); s = random.uniform(.25, .6); bpy.ops.mesh.primitive_uv_sphere_add(segments=8, ring_count=6, radius=s, location=(R + d, -z, y)); bpy.context.object.data.materials.append(random.choice(ciudad))
azul = mat('cielo', (0, 0, 0), em=(.05, .10, .22), fu=.55); caja((R + 340, 40, 0), (1, 130, 480), azul)
# lateral de racks (x-): jaulas, multipower, barra con discos
for z in (-48, -20, 8, 36):
    for dx in (0, 9):
        for dz in (-5.2, 5.2): caja((-R + 6 + dx, 13, z + dz), (.42, 13, .42), hierro)
    for y in (25.6, 1):
        for dz in (-5.2, 5.2): caja((-R + 10.5, y, z + dz), (5, .42, .42), hierro)
    for dx in (0, 9): caja((-R + 6 + dx, 25.6, z), (.42, .42, 5.4), hierro)
    pon('sentadilla', -R + 17, z, 90, -1.5 if z < 0 else -9.5); caja((-R + .9, 29, z), (.16, .16, 9), tira)
    for k in range(3): pon('d20', -R + 6, z + 5.9 + k * .5, 90, 6)
caja((-R + .8, 9, 0), (.12, .12, R - 6), tubo)
# máquinas en fila y pantalla de frente (z+)
for i, (n, x) in enumerate([('jalon', -56), ('prensa', -36), ('press-convergente', -16), ('hack', 4), ('remo-t', 24), ('cruce-polea-alta', 50)]): pon(n, x, R - 18, 180)
caja((0, 24, R - .9), (R - 6, .2, .16), tubo); caja((0, 6, R - .9), (R - 6, .14, .14), tira)
# máquinas junto al cristal
for n, z, g in [('extension-cuad', -52, -90), ('pendulo', -28, -100), ('pullover-maquina', -2, -90), ('press-inclinado-maquina', 24, -80), ('remo-polea', 48, -90)]: pon(n, R - 20, z, g)
# techo: vigas y líneas de luz
for x in range(-60, 61, 30): caja((x, ALTO - 2, 0), (.8, 1.4, R), hierro); caja((x + 8, ALTO - 4.5, 0), (.28, .12, R - 12), tubo)
for x in range(-52, 60, 26):
    for z in (-44, 44): luz((x, ALTO - 5, z), (14, 5), (1, .82, .62), 5200, (x, 0, z))
luz((R - 3, 22, 0), (110, 30), FRI, 14000, (0, 4, 0)); luz((0, 34, -R + 6), (120, 3), CAL, 6500, (0, 6, -R)); luz((-R + 5, 34, 0), (3, 120), CAL, 6000, (-R, 5, 0))
# bombillas colgadas: desenfocadas se vuelven discos de luz
bomba = mat('bomba', (0, 0, 0), em=(1, .58, .24), fu=95); import itertools
def cuelga(x, y, z):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=.5, location=(x, -z, y)); bpy.context.object.data.materials.append(bomba); caja((x, (y + ALTO) / 2 + .8, z), (.05, (ALTO - y) / 2 - .8, .05), negro)
for i in (0, 1, 2, 8, 9, 10, 11, 12): cuelga(-66 + i * 11, 19.5 + 2.2 * math.sin(i * 1.7), -R + 15) # ninguna delante del nombre
for i in range(13): cuelga(-66 + i * 11, 20.5 + 2 * math.sin(i * 2.1), R - 9)
for i in range(11): cuelga(-R + 14 + 2 * math.sin(i), 21 + 2 * math.sin(i * 1.9), -60 + i * 12)
for i in range(9): cuelga(R - 10, 24 + 1.6 * math.sin(i * 2.3), -56 + i * 14)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.010, .013, .020, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1
k = bpy.data.cameras.new('c'); k.type = 'PANO'; k.panorama_type = 'EQUIRECTANGULAR';
o = bpy.data.objects.new('c', k); o.location = (0, 0, 9); o.rotation_euler = (math.pi / 2, 0, 0); sc.collection.objects.link(o); sc.camera = o
sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = N; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 5; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.sample_clamp_indirect = 8
sc.render.resolution_x = W; sc.render.resolution_y = W // 2; sc.render.use_border = True; sc.render.use_crop_to_border = True; sc.render.border_min_x, sc.render.border_max_x = 0, 1; sc.render.border_min_y, sc.render.border_max_y = .25, .75
sc.render.filepath = SAL; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'; bpy.ops.render.render(write_still=True)
