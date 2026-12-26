"""La sala de la portada, trazada con luz real. Metros, z arriba, el fondo hacia +y.
Uso: python tools/plato/portada.py <piezas de piezas.mts> <letra.ttf> <carpeta> <vertical|apaisada> <alto> <muestras> <vistas: 0,-6..6>"""
import sys, math, random, os, numpy as np, bpy, bmesh
from mathutils import Matrix, Vector
D, TTF, SAL, MODO, H, N, VIS = sys.argv[1:8]; H, N = int(H), int(N); VIS = [float(x) for x in VIS.split(',')]; random.seed(5); os.makedirs(SAL, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
A, F, T = 5.4, 9.0, 5.5  # media anchura, fondo y techo
# ——— materiales ———
def mat(n, col=(.5,) * 3, ru=.5, me=0., em=None, fu=0., **k):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = ru; b.inputs['Metallic'].default_value = me
    if em: b.inputs['Emission Color'].default_value = (*em, 1); b.inputs['Emission Strength'].default_value = fu
    for a, v in k.items(): b.inputs[a.replace('_', ' ')].default_value = v
    return m
def nodos(m): t = m.node_tree; return t, t.nodes['Principled BSDF'], (lambda tipo, **k: [setattr(x := t.nodes.new(tipo), a, v) for a, v in k.items()] and x or t.nodes.new(tipo) if k else t.nodes.new(tipo))
def grano(m, esc, a, b, bump=.2, dist=.002, ru=None, est=(1, 1, 1), det=8):
    """variación de color, brillo y relieve con un mismo ruido"""
    t = m.node_tree; p = t.nodes['Principled BSDF']; c = t.nodes.new('ShaderNodeTexCoord'); g = t.nodes.new('ShaderNodeMapping'); g.inputs['Scale'].default_value = est; z = t.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = esc; z.inputs['Detail'].default_value = det; z.inputs['Roughness'].default_value = .62
    r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .3, .7; r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*a, 1), (*b, 1)
    t.links.new(c.outputs['Object'], g.inputs[0]); t.links.new(g.outputs[0], z.inputs[0]); t.links.new(z.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], p.inputs['Base Color'])
    q = t.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump; q.inputs['Distance'].default_value = dist; t.links.new(z.outputs[0], q.inputs['Height']); t.links.new(q.outputs[0], p.inputs['Normal'])
    if ru: x = t.nodes.new('ShaderNodeMapRange'); x.inputs[1].default_value, x.inputs[2].default_value, x.inputs[3].default_value, x.inputs[4].default_value = .3, .7, *ru; t.links.new(z.outputs[0], x.inputs[0]); t.links.new(x.outputs[0], p.inputs['Roughness'])
    return m
acero_n = grano(mat('acero negro', ru=.36, me=.35), 160, (.013, .0135, .015), (.022, .023, .026), .12, .0006, (.30, .46))
cromo = mat('cromo', (.72, .73, .76), .16, 1.); moleta = grano(mat('moleteado', ru=.36, me=1.), 900, (.38, .39, .41), (.62, .63, .66), .5, .0004)
goma = grano(mat('goma', ru=.55), 300, (.012, .012, .013), (.020, .020, .021), .3, .0006, (.48, .66)); hueso = mat('letra', (.80, .77, .70), .5); oro = mat('naranja', (.85, .27, .03), .42)
suelo = grano(mat('caucho', ru=.4), 220, (.008, .008, .009), (.022, .022, .024), .22, .0005, (.14, .34)); negro = mat('techo', (.008, .008, .009), .8)
horm = grano(mat('hormigon', ru=.8), 1.3, (.055, .054, .054), (.125, .122, .118), .5, .012, (.62, .9)); vinilo = grano(mat('vinilo', ru=.42), 420, (.012, .012, .013), (.018, .018, .019), .25, .0006, (.36, .50))
tira = mat('tira', em=(1, .60, .30), fu=26); led = mat('led', em=(1, .90, .78), fu=20); halo = mat('halo', em=(1, .42, .10), fu=42)
def madera():
    m = mat('roble', ru=.34); t = m.node_tree; p = t.nodes['Principled BSDF']; c = t.nodes.new('ShaderNodeTexCoord'); g = t.nodes.new('ShaderNodeMapping'); g.inputs['Scale'].default_value = (9, .55, 1); z = t.nodes.new('ShaderNodeTexNoise'); z.inputs['Scale'].default_value = 5; z.inputs['Detail'].default_value = 9; z.inputs['Distortion'].default_value = 1.2
    r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .32, .72; r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (.085, .042, .018, 1), (.26, .145, .066, 1)
    b = t.nodes.new('ShaderNodeTexBrick'); b.offset = .37; b.inputs['Scale'].default_value = 1; b.inputs['Brick Width'].default_value = 2.4; b.inputs['Row Height'].default_value = .16; b.inputs['Mortar Size'].default_value = .0018; b.inputs['Color1'].default_value = (.72, .72, .72, 1); b.inputs['Color2'].default_value = (1.12, 1.08, 1.02, 1); b.inputs['Mortar'].default_value = (.12, .12, .12, 1)
    g2 = t.nodes.new('ShaderNodeMapping'); g2.inputs['Rotation'].default_value = (0, 0, math.pi / 2); x = t.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; x.inputs[0].default_value = 1
    for a, d in ((c.outputs['Object'], g.inputs[0]), (g.outputs[0], z.inputs[0]), (z.outputs[0], r.inputs[0]), (c.outputs['Object'], g2.inputs[0]), (g2.outputs[0], b.inputs[0]), (r.outputs[0], x.inputs[6]), (b.outputs[0], x.inputs[7]), (x.outputs[2], p.inputs['Base Color'])): t.links.new(a, d)
    q = t.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = .15; q.inputs['Distance'].default_value = .001; t.links.new(z.outputs[0], q.inputs['Height']); t.links.new(q.outputs[0], p.inputs['Normal']); return m
roble = madera()
# ——— piezas ———
def nuevo(n, me, m, M=None):
    o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); m and me.materials.append(m)
    if M: o.matrix_world = M
    return o
def caja(c, s, m, bis=.004, rot=None):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=[2 * x for x in s], verts=b.verts)
    if bis: bmesh.ops.bevel(b, geom=b.edges[:], offset=min(bis, min(s) * .8), segments=2, affect='EDGES', profile=.6)
    me = bpy.data.meshes.new('c'); b.to_mesh(me); b.free(); o = nuevo('c', me, m, Matrix.Translation(c) @ (rot or Matrix())); return o
def torno(perfil, m, M, n=96):
    """gira un perfil (x a lo largo del eje, r) alrededor de x"""
    v = [(x, r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n)) for x, r in perfil for k in range(n)]; f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(perfil) - 1) for k in range(n)]
    me = bpy.data.meshes.new('t'); me.from_pydata(v, [], f); me.shade_smooth(); o = nuevo('t', me, m, M); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(32); return o
def cil(a, b, r, m, n=48):
    a, b = Vector(a), Vector(b); l = (b - a).length; q = (b - a).to_track_quat('X', 'Z'); bi = min(r * .25, .003); return torno([(0, 0), (0, r - bi), (bi, r), (l - bi, r), (l, r - bi), (l, 0)], m, Matrix.LocRotScale(a, q, None), n)
fuente = bpy.data.fonts.load(TTF)
def texto(txt, alto, fondo, m, M, bis=0., esp=1.):
    c = bpy.data.curves.new('x', 'FONT'); c.body = txt; c.font = fuente; c.align_x = 'CENTER'; c.align_y = 'CENTER'; c.size = alto; c.extrude = fondo; c.bevel_depth = bis; c.bevel_resolution = 2; c.space_character = esp; c.resolution_u = 24; o = bpy.data.objects.new('x', c); o.matrix_world = M; o.data.materials.append(m); sc.collection.objects.link(o); return o
PIE = [vinilo, acero_n, cromo, oro, acero_n, goma, goma, acero_n, moleta]; CA = {}
def pon(n, x, y, giro=0, z=0):
    if n not in CA:
        f = np.fromfile(f'{D}/{n}.f32', np.float32).reshape(-1, 4); v = np.stack([f[:, 0], -f[:, 2], f[:, 1]], 1) * .1; k = len(v) // 3; me = bpy.data.meshes.new(n); me.vertices.add(len(v)); me.vertices.foreach_set('co', v.ravel()); me.loops.add(len(v)); me.loops.foreach_set('vertex_index', np.arange(len(v))); me.polygons.add(k); me.polygons.foreach_set('loop_start', np.arange(k) * 3)
        for m in PIE: me.materials.append(m)
        me.polygons.foreach_set('material_index', np.clip(np.round(f[::3, 3]).astype(int), 0, 8)); me.update(); b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); b.to_mesh(me); b.free(); me.shade_smooth(); CA[n] = me
    o = bpy.data.objects.new(n, CA[n]); sc.collection.objects.link(o); e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(35); o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(giro), 4, 'Z'); return o
def disco(kg, r, g, x, y, z, lado, color=None):
    """disco de caucho: aro grueso, plato hundido, buje de acero y las letras en relieve"""
    h = g / 2; M = Matrix.Translation((x, y, z)) @ (Matrix.Rotation(math.pi, 4, 'Z') if lado < 0 else Matrix())
    torno([(-h, .026), (-h, r * .97), (-h * .86, r), (h * .86, r), (h, r * .975), (h, r * .80), (h * .62, r * .765), (h * .5, r * .40), (h * .74, r * .37), (h * .74, .052), (h * .98, .05), (h * .98, .026)], goma, M, 128)
    torno([(h * .70, .049), (h * 1.03, .049), (h * 1.06, .046), (h * 1.06, .026)], cromo, M); color and torno([(h * .995, r * .955), (h * 1.012, r * .952), (h * 1.012, r * .925), (h * .995, r * .922)], color, M, 128)
    for txt, base, al in (('SAYAGO', math.pi / 2, .055), (f'{kg} KG', -math.pi / 2, .055)):
        n = len(txt); paso = al * .86 / (r * .585)
        for i, ch in enumerate(txt):
            if ch == ' ': continue
            a = base - (i - (n - 1) / 2) * paso * (1 if base > 0 else -1); R0 = r * .585; gi = a - math.pi / 2 if base > 0 else a + math.pi / 2
            L = Matrix.Translation((h * .60, math.cos(a) * R0, math.sin(a) * R0)) @ Matrix.Rotation(gi, 4, 'X') @ Matrix(((0, 0, 1, 0), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1))); texto(ch, al, .004, hueso, M @ L, .0006)
# ——— la sala ———
caja((0, F / 2 - 3, -.05), (A, F / 2 + 4, .05), suelo, 0); caja((0, F / 2 - 3, T + .05), (A + .1, F / 2 + 4, .05), negro, 0)
for x in np.arange(-A, A, 1.0): caja((x, F / 2 - 3, .0005), (.0022, F / 2 + 4, .0006), negro, 0)
for y in np.arange(-6, F, 1.0): caja((0, y, .0005), (A, .0022, .0006), negro, 0)
# fondo de hormigón encofrado: paños, juntas y taladros
P = 1.3
for i in range(-4, 5):
    for j in range(5):
        caja((i * P, F + .1, .58 + j * 1.16), (P / 2 - .004, .1 + random.uniform(-.002, .002), .576), horm, .005)
        for sx in (-.42, .42): cil((i * P + sx, F - .001, .58 + j * 1.16), (i * P + sx, F + .02, .58 + j * 1.16), .013, negro, 24)
# el nombre: letras de chapa clara separadas del muro, con la luz por detrás
ZR = 3.98; al = 1.74 if MODO == 'vertical' else 1.6; giro = Matrix.Rotation(math.pi / 2, 4, 'X')
XR = 0.
rot = texto('SAYAGO', al, .035, hueso, Matrix.Translation((XR, F - .15, ZR)) @ giro, .003, 1.02); bpy.context.view_layer.update(); print('rotulo', rot.dimensions[:])
# luz de detrás: la misma letra, algo más pequeña, mirando al muro
hal = texto('SAYAGO', al, .004, halo, Matrix.Translation((XR, F - .075, ZR)) @ giro, 0, 1.02); hal.data.offset = -.012
# laterales de listones negros con luz rasante
for s in (-1, 1):
    for y in np.arange(-2.5, F, .075): caja((s * (A + .02), y, T / 2), (.03, .021, T / 2), acero_n, .002)
    caja((s * (A + .08), F / 2 - 2, T / 2), (.02, F / 2 + 3, T / 2), negro, 0)
# techo: vigas, conductos y líneas de luz que fugan al rótulo
for y in np.arange(-1, F, 2.2): caja((0, y, T - .16), (A, .07, .15), acero_n, .006)
for x in (-3.55, 3.55): cil((x, -4, T - .55), (x, F, T - .55), .19, acero_n, 40)
for x in (-1.9, 1.9): caja((x, F / 2 - 1.2, T - .42), (.034, F / 2 + .9, .03), acero_n, .004); caja((x, F / 2 - 1.2, T - .455), (.024, F / 2 + .88, .006), led, 0)
for s in (-1, 1): caja((s * (A - .03), F / 2 - 2, .04), (.012, F / 2 + 2.5, .012), tira, 0)
caja((0, F - .03, .04), (A, .012, .012), tira, 0)
# ——— el rack, con la barra cargada ———
RY = 4.35; W2, PR = .565, 1.15; ALT = 2.32
def poste(x, y):
    caja((x, y, ALT / 2 + .03), (.0375, .0375, ALT / 2), acero_n, .006)
    for z in np.arange(.22, ALT - .06, .05):
        cil((x, y - .0379, z), (x, y - .036, z), .0125, negro, 20); s = 1 if x < 0 else -1; cil((x + s * .036, y, z), (x + s * .0379, y, z), .0125, negro, 20)
    caja((x, y, .036), (.075, .075, .006), acero_n, .003)
    for a, b in ((-.055, -.055), (.055, -.055), (-.055, .055), (.055, .055)): cil((x + a, y + b, .04), (x + a, y + b, .052), .011, cromo, 6)
for x in (-W2, W2):
    for y in (RY, RY + PR): poste(x, y)
    for z in (.12, ALT - .02): caja((x, RY + PR / 2, z), (.03, PR / 2 - .036, .0375), acero_n, .005)
    caja((x, RY + PR / 2 - .02, .72), (.024, PR / 2 + .06, .034), acero_n, .005); caja((x, RY + PR / 2 - .02, .757), (.02, PR / 2 - .045, .006), goma, .003) # seguros
    s = 1 if x > 0 else -1; caja((x, RY - .055, 1.33), (.034, .012, .085), acero_n, .004); caja((x, RY - .10, 1.262), (.034, .05, .011), oro, .004); caja((x, RY - .148, 1.297), (.034, .009, .045), oro, .004)
caja((0, RY, ALT - .02), (W2 - .037, .03, .06), acero_n, .006); caja((0, RY + PR, ALT - .02), (W2 - .037, .03, .0375), acero_n, .006); caja((0, RY + PR, .12), (W2 - .037, .03, .0375), acero_n, .006)
texto('SAYAGO', .098, .002, hueso, Matrix.Translation((0, RY - .032, ALT - .02)) @ giro, 0, 1.06); cil((-W2, RY + .22, ALT - .02), (W2, RY + .22, ALT - .02), .016, moleta)
BZ, BY = 1.3, RY - .10
for a, b, r, m in ((-.655, -.20, .014, moleta), (-.20, .20, .014, moleta), (.20, .655, .014, moleta)): cil((a, BY, BZ), (b, BY, BZ), r, m)
for s in (-1, 1):
    cil((s * .652, BY, BZ), (s * .682, BY, BZ), .036, cromo); cil((s * .68, BY, BZ), (s * 1.10, BY, BZ), .0252, cromo); x = .684
    for kg, r, g, c in ((25, .225, .062, oro), (25, .225, .062, oro), (20, .225, .054, None)): disco(kg, r, g, s * (x + g / 2), BY, BZ, s, c); x += g + .002
    cil((s * x, BY, BZ), (s * (x + .035), BY, BZ), .041, acero_n)
# tarima: roble en el centro y caucho a los lados
caja((0, RY - .15, .012), (.98, 1.62, .012), roble, .003); [caja((s * 1.48, RY - .15, .012), (.49, 1.62, .012), goma, .003) for s in (-1, 1)]
for s in (-1, 1): caja((s * 1.985, RY - .15, .014), (.012, 1.64, .015), acero_n, .003)
caja((0, RY - 1.785, .014), (2., .012, .015), acero_n, .003)
# banco plano, listo para acercarlo
def banco(x, y, giro):
    Q = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(giro), 4, 'Z')
    for c, s, m, b in (((0, 0, .405), (.135, .56, .034), vinilo, .022), ((0, 0, .362), (.10, .50, .010), acero_n, .003), ((0, 0, .30), (.035, .42, .035), acero_n, .006), ((0, -.40, .15), (.035, .03, .15), acero_n, .006), ((0, .40, .15), (.035, .03, .15), acero_n, .006), ((0, -.42, .02), (.26, .035, .02), acero_n, .006), ((0, .42, .02), (.20, .035, .02), acero_n, .006)): o = caja(c, s, m, b); o.matrix_world = Q @ o.matrix_world
# mancuerneros en las dos paredes, en fuga
def mancuernero(x, y0, n, s):
    for h, (z, dx) in enumerate(((.36, .20), (.70, .08), (1.04, -.04))):
        c = x - s * dx; caja((c, y0 + n * .24 / 2 * 1, z - .10), (.16, n * .12 + .06, .010), acero_n, .003, Matrix.Rotation(-s * .2, 4, 'Y')); caja((c - s * .165, y0 + n * .12, z - .115), (.004, n * .12 + .05, .005), tira, 0)
        for i in range(n): pon(('m40', 'm30', 'm22')[h] if i < n // 2 else ('m30', 'm22', 'm16')[h], c, y0 + .12 + i * .24, 90, z)
    for y in (y0 - .08, y0 + n * .24 + .08): caja((x + s * .02, y, .58), (.17, .025, .58), acero_n, .006)
mancuernero(-4.72, .2, 14, -1); mancuernero(4.72, .2, 10, 1)
for n, x, y, g in (('jalon', -2.75, 7.5, 180), ('press-convergente', 2.75, 7.2, 0), ('cruce-polea-alta', 99, 6, 0), ('extension-cuad', 4.1, 5.0, -58), ('prensa', -4.1, 5.0, 62)):
    if x < 50: pon(n, x, y, g)
for i, k in enumerate(('k24', 'k24', 'k16', 'k16')): pon(k, -2.62 + (i % 2) * .30, 2.5 + (i // 2) * .30, 90, .285)
for y, x in ((3.0, 2.5), (3.06, 2.5), (3.12, 2.5)): disco(20, .225, .054, x, y, .235, 1) if False else None
banco(2.55, 2.2, 14)
# ——— luces ———
def area(c, s, col, w, mira):
    d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = s; d.color = col; d.energy = w; o = bpy.data.objects.new('l', d); o.location = c; o.rotation_euler = (Vector(mira) - Vector(c)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); o.visible_camera = False; return o
area((0, RY + .3, T - .5), (1.5, .5), (1, .90, .78), 120, (0, RY - .2, 0)); area((-2.4, 1.6, 3.4), (.4, 1.4), (1, .84, .66), 40, (0, RY, 1.1)); area((3.0, 2.4, 3.2), (.4, 1.2), (.62, .76, 1), 26, (.3, RY, 1.2))
for s in (-1, 1): area((s * 4.3, 6.2, 3.7), (.4, 1.4), (1, .80, .58), 34, (s * 3.7, 5.6, .5)); area((s * 4.2, 1.8, 3.6), (.3, 2.6), (1, .80, .58), 24, (s * 4.75, 1.8, .7))
area((0, F - 1.1, T - .2), (7.5, .1), (1, .72, .46), 40, (0, F, 1.6)); area((0, F - 3.4, T - .7), (7, .3), (1, .95, .88), 75, (0, F, ZR))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.006, .007, .010, 1)
# ——— cámara: se desplaza en arco y nunca deja de mirar al rack ———
k = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', k); sc.collection.objects.link(o); sc.camera = o; k.sensor_width = k.sensor_height = 36; k.sensor_fit = 'HORIZONTAL'; k.clip_start = .05
if MODO == 'vertical': W = round(H * .80); pos, mira, k.lens, k.shift_y, k.shift_x = Vector((0, -2.0, 1.02)), Vector((0, RY, 1.02)), 39, .135, 0
else: W = round(H * 1.6); pos, mira, k.lens, k.shift_y, k.shift_x = Vector((-1.5, -1.75, 1.0)), Vector((-.2, RY, 1.0)), 25, .10, .13
k.dof.use_dof = True; k.dof.focus_distance = RY - .1 - pos.y; k.dof.aperture_fstop = 2.8
c = sc.cycles; sc.render.engine = 'CYCLES'; c.samples = N; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'; c.max_bounces = 6; c.sample_clamp_indirect = 6; sc.render.use_persistent_data = True
sc.render.resolution_x, sc.render.resolution_y = W, H; pass
sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '16'
for a in VIS: o.location = pos + Vector((a, 0, 0)); d = mira - o.location; o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{SAL}/{MODO[0]}{a:+.3f}.exr'; bpy.ops.render.render(write_still=True)
