"""Estudio de la marca SAYAGO: el isotipo en metal, el disco grabado, el trofeo y las portadas sin personas.
Se traza con Cycles en el procesador. Uso, con bpy instalado (pip install bpy):
  python tools/marca/estudio.py ESCENA SALIDA.png [ancho alto muestras]
Las letras salen de Archivo (OFL). ANCHA y ESTRECHA: rutas de las dos instancias en ttf. Todo es geometría propia."""
import bpy, math, os, random, sys
from mathutils import Vector
A = sys.argv[1:] if __name__ == '__main__' else ['', 'x.png', '512', '512', '64']; ESC, SAL = A[0], os.path.abspath(A[1]); W, H, N = (int(q) for q in (A[2:5] + ['832', '1040', '160'][len(A) - 2:]))
LETRA = {'a': os.environ['ANCHA'], 'e': os.environ['ESTRECHA']}
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = bpy.context.collection
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = N; S.cycles.use_adaptive_sampling = True; S.cycles.adaptive_threshold = .02; S.cycles.use_denoising = True; S.cycles.max_bounces = 7; S.cycles.caustics_reflective = False; S.cycles.caustics_refractive = False
S.render.resolution_x, S.render.resolution_y, S.render.resolution_percentage = W, H, 100; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
S.render.image_settings.file_format = 'PNG'; S.render.filepath = SAL
def lin(h): h = h.lstrip('#'); return tuple((lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1,)
OBS, GRA, TIT, MAR, FUE, PLA = '#090A0C', '#141619', '#26292E', '#F5F3EE', '#FF641F', '#B8BEC7'
def mundo(c='#0b0d10', f=.35):
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = lin(c); b.inputs[1].default_value = f
def mat(n, c, met=1., rug=.3, em=None, grano=0., esc=60., aniso=0., capa=0., cepillo=0.):
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = lin(c) if isinstance(c, str) else c; b.inputs['Metallic'].default_value = met; b.inputs['Roughness'].default_value = rug; b.inputs['Anisotropic'].default_value = aniso; b.inputs['Coat Weight'].default_value = capa; b.inputs['Coat Roughness'].default_value = .12
    if em: b.inputs['Emission Color'].default_value = lin(em[0]); b.inputs['Emission Strength'].default_value = em[1]
    if grano:
        co = t.nodes.new('ShaderNodeTexCoord'); no = t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = esc; no.inputs['Detail'].default_value = 8; ma = t.nodes.new('ShaderNodeMapping'); ma.inputs['Scale'].default_value = (1, 1 + cepillo, 1); t.links.new(co.outputs['Object'], ma.inputs['Vector']); t.links.new(ma.outputs['Vector'], no.inputs['Vector'])
        bu = t.nodes.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = grano; bu.inputs['Distance'].default_value = .01; t.links.new(no.outputs['Fac'], bu.inputs['Height']); t.links.new(bu.outputs['Normal'], b.inputs['Normal'])
        ra = t.nodes.new('ShaderNodeMapRange'); ra.inputs['To Min'].default_value = max(.04, rug - .09); ra.inputs['To Max'].default_value = min(1, rug + .13); t.links.new(no.outputs['Fac'], ra.inputs['Value']); t.links.new(ra.outputs['Result'], b.inputs['Roughness'])
    return m
def luz(x, y, z, a, tx, ty, tz, c='#ffffff', w=1., h=1.):
    d = bpy.data.lights.new('l', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = w, h; d.energy = a; d.color = lin(c)[:3]; o = bpy.data.objects.new('l', d); C.objects.link(o); o.location = (x, y, z); o.rotation_euler = (Vector((tx, ty, tz)) - o.location).to_track_quat('-Z', 'Y').to_euler(); return o
def camara(pos, mira, mm=70, f=None, foco=None):
    c = bpy.data.cameras.new('c'); c.lens = mm; o = bpy.data.objects.new('c', c); C.objects.link(o); o.location = pos; o.rotation_euler = (Vector(mira) - o.location).to_track_quat('-Z', 'Y').to_euler(); S.camera = o
    if f: c.dof.use_dof = True; c.dof.aperture_fstop = f; c.dof.focus_distance = (Vector(foco or mira) - o.location).length
    return o
def malla(n, vs, fs, m, liso=False):
    d = bpy.data.meshes.new(n); d.from_pydata(vs, [], fs); d.update(); o = bpy.data.objects.new(n, d); C.objects.link(o); d.materials.append(m)
    if liso: d.shade_smooth()
    return o
def bisel(o, w, s=4, ang=30):
    b = o.modifiers.new('b', 'BEVEL'); b.width = w; b.segments = s; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(ang); b.harden_normals = True; o.data.shade_smooth(); return o
def prisma(n, p, z0, z1, m, bi=.0):
    k = len(p); a = sum(p[i][0] * p[(i + 1) % k][1] - p[(i + 1) % k][0] * p[i][1] for i in range(k)); p = p if a > 0 else p[::-1]
    o = malla(n, [(x, y, z0) for x, y in p] + [(x, y, z1) for x, y in p], [tuple(range(k))[::-1], tuple(range(k, 2 * k))] + [(i, (i + 1) % k, (i + 1) % k + k, i + k) for i in range(k)], m); return bisel(o, bi) if bi else o
def torno(n, perfil, m, seg=160, bi=0.):
    """perfil cerrado de (radio, z) que gira alrededor de z"""
    vs, fs, k = [], [], len(perfil)
    for i in range(seg):
        a = 2 * math.pi * i / seg
        vs += [(r * math.cos(a), r * math.sin(a), z) for r, z in perfil]
    for i in range(seg):
        for j in range(k): fs.append((i * k + j, ((i + 1) % seg) * k + j, ((i + 1) % seg) * k + (j + 1) % k, i * k + (j + 1) % k))
    o = malla(n, vs, fs, m); o.data.update(); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    return bisel(o, bi, 3, 20) if bi else o
# ——— el isotipo, en una caja de 1 × 1 centrada ———
def dibujo(d):
    """un trazado recto de identidad.ts (M, H, V, L y pares), en puntos"""
    import re
    ps, x, y, q, c = [], 0, 0, re.findall(r'[MHVLZ]|-?[\d.]+', d), 'M'; i = 0
    while i < len(q):
        if q[i].isalpha(): c = q[i]; i += 1; continue
        if c == 'H': x = float(q[i]); i += 1
        elif c == 'V': y = float(q[i]); i += 1
        else: x, y = float(q[i]), float(q[i + 1]); i += 2
        ps.append((x, y))
    return ps
TS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../src/ui/identidad.ts'), encoding='utf8').read(); import re as _re
CUAL = os.environ.get('MARCA') or _re.search(r"MARCA: [^=]+= '(\w+)'", TS)[1]; _m = _re.search(CUAL + r": \{ caja: \[(\d+), (\d+)\], a: '([^']+)', b: '([^']+)'", TS); CAJA = float(_m[1]), float(_m[2]); PIEZAS = dibujo(_m[3]), dibujo(_m[4])
SUYAS = dict(_re.findall(r"([SAYGO]): '(M[^']+)'", TS)) if CUAL != 'encaje' else {}
def iso(m1, m2, esp=.2, bi=.016, t=1.):
    k = max(CAJA); f = lambda ps: [((x - CAJA[0] / 2) / k * t, (CAJA[1] / 2 - y) / k * t) for x, y in ps]; g = vacio(); a, b = prisma('i1', f(PIEZAS[0]), 0, esp, m1, bi), prisma('i2', f(PIEZAS[1]), 0, esp, m2, bi); a.parent = b.parent = g; return g
def propia(c, m, tam, alto):
    """una letra del logotipo. La O, que tiene hueco, va en dos mitades"""
    e = tam * .72 / 100; P = dibujo(SUYAS[c]); an = max(x for x, _ in P); f = lambda ps: [((x - an / 2) * e, (100 - y) * e) for x, y in ps]; g = vacio()
    for q in ([P] if c != 'O' else [[(50, 0), (22, 0), (2, 20), (2, 80), (22, 100), (50, 100), (50, 74), (39, 74), (31, 66), (31, 34), (39, 26), (50, 26)], [(50, 0), (78, 0), (98, 20), (98, 80), (78, 100), (50, 100), (50, 74), (61, 74), (69, 66), (69, 34), (61, 26), (50, 26)]]): o = prisma('p' + c, f(q), 0, alto * 2, m, tam * .012); o.parent = g
    g['an'] = an * e; return g
def vacio(): o = bpy.data.objects.new('g', None); C.objects.link(o); return o
FINO = 2 # curvas de las letras: para girarlas en el móvil basta con menos
def letras(t, r, m, tam, alto=.012, z=0., abajo=False, sep=.16, l='a'):
    f = bpy.data.fonts.load(LETRA[l], check_existing=True); os_ = []
    suya = t == 'SAYAGO' and SUYAS and l == 'a'
    for c in t:
        if suya: os_.append(propia(c, m, tam, alto)); continue
        d = bpy.data.curves.new('t', 'FONT'); d.body = c; d.font = f; d.size = tam; d.extrude = alto; d.bevel_depth = tam * .018; d.bevel_resolution = FINO; d.resolution_u = 4 + 4 * FINO; d.align_x = 'CENTER'; d.materials.append(m); o = bpy.data.objects.new('t', d); C.objects.link(o); os_.append(o)
    bpy.context.view_layer.update(); an = [(o['an'] + tam * .1 if suya else max(o.dimensions.x, tam * .28) + tam * sep) for o in os_]; g = vacio()
    if suya: an = [w - (tam * .13 if t[i] in 'AY' else 0) for i, w in enumerate(an)] # las diagonales se acercan
    if r is None:
        x = -sum(an) / 2
        for o, w in zip(os_, an): o.location = (x + w / 2, 0, z); x += w; o.parent = g
        return g
    s = -1 if not abajo else 1; ang = (math.pi / 2 if not abajo else -math.pi / 2) - s * sum(an) / r / 2
    for o, w in zip(os_, an): ang += s * w / r / 2; q = r - (tam * .36 if not abajo else -tam * .36); o.location = (q * math.cos(ang), q * math.sin(ang), z); o.rotation_euler = (0, 0, ang - math.pi / 2 if not abajo else ang + math.pi / 2); ang += s * w / r / 2; o.parent = g
    return g
def disco(R=1., g=.2, peso='20', goma=None, acero=None, letra=None, marca=None):
    """Disco de goma con cubo de acero, SAYAGO en relieve y el isotipo en el cubo"""
    goma = goma or mat('goma', '#0d0e10', 0, .55, grano=.5, esc=90); acero = acero or mat('acero', PLA, 1, .24, grano=.1, esc=30); letra = letra or mat('letra', MAR, 0, .5); h = g / 2; G = vacio()
    c = torno('d', [(.30, -h * .82), (.30, h * .82), (.42, h * .82), (.47, h * .52), (.80, h * .52), (.845, h), (.985, h), (1, h * .84), (1, -h * .84), (.985, -h), (.845, -h), (.80, -h * .52), (.47, -h * .52), (.42, -h * .82)], goma, 200, .012)
    b = torno('cubo', [(.125, -h * .95), (.125, h * .95), (.27, h * .95), (.305, h * .84), (.305, -h * .84), (.27, -h * .95)], acero, 120, .008); aro = torno('aro', [(.868, h - .004), (.868, h + .006), (.878, h + .006), (.878, h - .004)], marca or mat('fuego', FUE, .2, .4), 200)
    for o in (c, b, aro): o.parent = G
    for q in (letras('SAYAGO', .755, letra, .165, .006, h * .52 + .004), letras(f'{peso} KG', .755, letra, .165, .006, h * .52 + .004, True)): q.parent = G
    G.scale = (R, R, R); return G
def suelo(m=None, z=0., t=30): return malla('s', [(-t, -t, z), (t, -t, z), (t, t, z), (-t, t, z)], [(0, 1, 2, 3)], m or mat('caucho', '#0a0b0d', 0, .38, grano=.35, esc=240))
def barra(L, m, r=.028, x=0., eje='X'):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=L); o = bpy.context.object; o.data.materials.append(m); o.data.shade_smooth(); o.rotation_euler = (0, math.pi / 2, 0); return o
def hombre_no(): pass
plata, fuego = mat('plata', '#c9ced6', 1, .24, grano=.05, esc=6, aniso=.5, cepillo=60), mat('fuego', '#ff5206', .5, .34, em=('#ff5a08', .16), grano=.04, esc=6, cepillo=60, capa=.35)
def estudio(k=1.):
    mundo('#10141a', .25); luz(-3, -3.2, 4.2, 420 * k, 0, 0, .4, '#eef3ff', 2.4, 1.2); luz(3.4, 2.2, 1.9, 170 * k, 0, 0, .5, '#ff7a35', .5, 2.6); luz(.4, 3.4, 3.2, 160 * k, 0, 0, .4, '#dfe8ff', 3.2, .5); luz(0, -4, .3, 26 * k, 0, 0, .4, '#ffffff', 3, 1)
# ——— escenas ———
NEUTRO = 'Khronos PBR Neutral'
def neutro(): S.view_settings.view_transform = NEUTRO; S.view_settings.look = 'None'
def e_iso():
    """transparente, para la app"""
    neutro(); S.render.film_transparent = True; estudio(.8); g = iso(plata, fuego, .24, .02); g.rotation_euler = (math.radians(74), 0, math.radians(-22)); camara((0, -4.2, .28), (0, 0, 0), 105)
def e_icono():
    neutro(); mundo('#0d1014', .3); luz(-2.4, 2.6, 3.4, 170, 0, 0, 0, '#eef3ff', 2.4, 1.2); luz(2.8, -2.4, 1.6, 120, 0, 0, 0, '#ff7a35', 1.2, 2.4); luz(0, 0, 5, 24, 0, 0, 0, '#ffffff', 3, 3); suelo(mat('p', '#0b0c0f', .55, .42, grano=.12, esc=160)); g = iso(plata, fuego, .13, .018); camara((0, 0, 4.4), (0, 0, 0), 110)
def e_disco():
    estudio(1.15); suelo(); d = disco(1, .2); d.rotation_euler = (math.radians(90 - 7), 0, math.radians(24)); d.location = (.12, .3, 1.0); q = disco(.82, .2, '10'); q.rotation_euler = (math.radians(4), 0, .7); q.location = (-.75, -1.05, .085); camara((-1.0, -6.3, 1.15), (0, 0, .62), 62, 4, (0, .1, 1))
def e_barra():
    """una barra cargada, a ras de suelo"""
    estudio(1.1); suelo(); ac = mat('ac', '#cfd4db', 1, .16, grano=.05, esc=40); m = barra(5.2, ac, .036); m.location = (1.55, 0, .92); torno_g = torno('m', [(.02, -.62), (.066, -.62), (.066, .62), (.02, .62)], ac, 64, .004); torno_g.rotation_euler = (0, math.pi / 2, 0); torno_g.location = (-1.55, 0, .92)
    for i, (R, p, x) in enumerate(((.92, '20', -1.12), (.92, '20', -1.33), (.62, '10', -1.52))): d = disco(R, .2, p); d.rotation_euler = (math.radians(90), 0, math.radians(-90)); d.location = (x, 0, .92)
    c = torno('cierre', [(.06, -.05), (.12, -.05), (.12, .05), (.06, .05)], fuego, 64, .01); c.rotation_euler = (0, math.pi / 2, 0); c.location = (-1.72, 0, .92); camara((-4.7, -3.4, 1.0), (-1.05, .1, .78), 58, 3.4, (-1.6, -.3, 1))
def trofeo(z=0., m1=None, m2=None, base=None):
    base = base or mat('obs', '#0b0c0f', .1, .16, grano=.04, esc=20, capa=.6); hx = lambda r: [(r * math.cos(i * math.pi / 3), r * math.sin(i * math.pi / 3)) for i in range(6)]
    prisma('b1', hx(.62), z, z + .16, base, .02); prisma('b2', hx(.5), z + .16, z + .3, base, .02); a = torno('anillo', [(.27, z + .3), (.34, z + .3), (.34, z + .335), (.27, z + .335)], fuego, 96, .006); prisma('col', hx(.2), z + .3, z + .52, plata, .012)
    g = iso(m1 or plata, m2 or fuego, .22, .02, 1.25); g.rotation_euler = (math.radians(90), 0, math.radians(-20)); g.location = (.04, .11, z + 1.09); t = letras('SAYAGO', None, mat('rot', '#e9ebee', .3, .35, em=('#ffffff', .12)), .1, .004, 0, sep=.2); t.rotation_euler = (math.radians(90), 0, 0); t.location = (0, -.62 * math.cos(math.pi / 6) - .004, z + .046); return g
def e_trofeo():
    """la vitrina de Arena"""
    mundo('#0b0e13', .3); luz(-2.2, -2.8, 4.4, 330, 0, 0, 1, '#eef3ff', 1.2, 1.2); luz(2.8, 1.4, 2.2, 260, 0, 0, 1, os.environ.get('TIRA', '#ff7a35'), .4, 3); luz(0, 2.6, 4.2, 220, 0, 0, 1, '#dbe6ff', 3, .4); suelo(mat('piso', '#08090b', .2, .2, grano=.1, esc=120)); trofeo()
    lama = mat('lama', '#0e1013', .4, .45); col = os.environ.get('TIRA', '#ff5a16'); tira = mat('tira', col, 0, .5, em=(col, 7)) # cada temporada, su luz
    for i in range(-7, 8):
        x = i * .62; prisma('l', [(x - .22, 3.1), (x + .22, 3.1), (x + .22, 3.32), (x - .22, 3.32)], 0, 5, lama, .02)
    for s in (-1, 1): prisma('t', [(s * 2.02 - .02, 2.9), (s * 2.02 + .02, 2.9), (s * 2.02 + .02, 2.94), (s * 2.02 - .02, 2.94)], 0, 5, tira)
    camara((0, -7.2, 1.35), (0, 0, .82), 92, 5, (0, -.2, 1.1))
def e_peana():
    """la sala del museo, con la peana vacía: la pieza la pone la app encima"""
    mundo('#0b0e13', .3); luz(-2.2, -2.8, 4.4, 300, 0, 0, .9, '#eef3ff', 1.2, 1.2); luz(2.8, 1.4, 2.2, 220, 0, 0, 1, '#ff7a35', .4, 3); luz(0, 2.6, 4.2, 240, 0, 0, 1, '#dbe6ff', 3, .4); suelo(mat('piso', '#08090b', .2, .2, grano=.1, esc=120)); base = mat('obs', '#0d0e11', .1, .2, grano=.05, esc=20, capa=.5); hx = lambda r: [(r * math.cos(i * math.pi / 3), r * math.sin(i * math.pi / 3)) for i in range(6)]
    prisma('b1', hx(.92), 0, .12, base, .02); prisma('b2', hx(.74), .12, .82, base, .025); a = prisma('an', hx(.77), .82, .85, fuego, .006); prisma('b3', hx(.8), .85, .93, base, .02); g = iso(plata, fuego, .03, .006, .26); g.rotation_euler = (math.radians(90), 0, 0); g.location = (0, -.74 * math.cos(math.pi / 6) + .004, .47)
    lama = mat('lama', '#0e1013', .4, .45); tira = mat('tira', '#ff5a16', 0, .5, em=('#ff5a16', 7))
    for i in range(-7, 8): x = i * .62; prisma('l', [(x - .22, 3.1), (x + .22, 3.1), (x + .22, 3.32), (x - .22, 3.32)], 0, 5, lama, .02)
    for s in (-1, 1): prisma('t', [(s * 2.02 - .02, 2.9), (s * 2.02 + .02, 2.9), (s * 2.02 + .02, 2.94), (s * 2.02 - .02, 2.94)], 0, 5, tira)
    camara((0, -7.6, 1.75), (0, 0, 1.18), 66, 5.6, (0, -.6, 1))
def e_objetivo():
    """un trofeo en el suelo del gimnasio, con magnesio"""
    estudio(1.0); suelo(); trofeo(0); d = disco(.9, .2); d.rotation_euler = (math.radians(74), 0, math.radians(-38)); d.location = (1.35, 1.5, .84); camara((-1.5, -6.0, .95), (.18, 0, .78), 60, 3.2, (0, -.2, 1))
def e_oposicion():
    """cronómetro, cono y cuerda: lo que se mide en unas pruebas físicas"""
    estudio(1.05); suelo(mat('tartan', '#5a1709', 0, .78, grano=1., esc=420)); li = mat('linea', '#e9e6df', 0, .7, grano=.6, esc=300)
    for x in (-2.35, .62): malla('li', [(x - .055, -12, .003), (x + .055, -12, .003), (x + 1.4, 26, .003), (x + 1.29, 26, .003)], [(0, 1, 2, 3)], li)
    ne, ac = mat('ne', '#101215', .2, .35, grano=.1, esc=80, capa=.5), mat('acc', '#ccd2da', 1, .18, grano=.05, esc=40); G = vacio()
    c = torno('caja', [(0, -.11), (.60, -.11), (.66, -.05), (.66, .05), (.60, .11), (.53, .11), (.50, .075), (0, .075)], ne, 160, .012); e = torno('bi', [(.505, .08), (.545, .12), (.60, .12), (.60, .1), (.52, .07)], ac, 160, .004); es = torno('es', [(0, .076), (.5, .076), (.5, .079), (0, .079)], mat('esf', '#0a0b0d', 0, .5), 120); ps = [c, e, es]
    for i in range(60):
        a = i * math.pi / 30; L, w = (.075, .009) if i % 5 == 0 else (.035, .004); o = prisma('m', [(.475 - L, -w), (.475, -w), (.475, w), (.475 - L, w)], .079, .083, fuego if i in (0, 5, 10) else li); o.rotation_euler = (0, 0, math.pi / 2 - a); ps.append(o)
    for i, n in enumerate(('60', '15', '30', '45')):
        t = letras(n, None, li, .13, .001, .083, l='e', sep=.02); a = math.pi / 2 - i * math.pi / 2; t.location = (.31 * math.cos(a), .31 * math.sin(a) - .045, 0); ps.append(t)
    ag = prisma('ag', [(-.09, -.011), (.42, -.004), (.42, .004), (-.09, .011)], .088, .096, fuego, .001); ag.rotation_euler = (0, 0, math.radians(52)); ce = torno('ce', [(0, .084), (.03, .084), (.03, .102), (0, .102)], ac, 40); ps += [ag, ce]
    for a, r, l in ((90, .07, .17), (45, .05, .11), (135, .05, .11)):
        k = torno('co', [(0, 0), (r, 0), (r, l), (0, l)], ac if a == 90 else fuego, 40, .01); k.rotation_euler = (math.pi / 2, 0, math.radians(a + 90) ); k.rotation_euler = (0, math.pi / 2, math.radians(a)); k.location = (.62 * math.cos(math.radians(a)), .62 * math.sin(math.radians(a)), 0); ps.append(k)
    for o in ps: o.parent = G
    G.rotation_euler = (math.radians(62), 0, math.radians(14)); G.location = (-.25, -.1, .72); s = torno('peana', [(0, 0), (.3, 0), (.26, .12), (0, .12)], ne, 80, .01); s.location = (-.25, .12, 0)
    for i in range(4): k = torno('cono', [(0, 0), (.24, 0), (.24, .02), (.15, .02), (.035, .55), (0, .55)], mat('nar', '#ff4a0c', 0, .5), 48, .006); k.location = (1.15 + i * .55, 2.0 + i * 2.6, 0)
    camara((-.5, -5.6, .98), (.05, 0, .72), 60, 2.8, (-.25, -.3, .8))
def e_piscina():
    """calles de una piscina, de noche"""
    mundo('#0a1016', .25); ag = bpy.data.materials.new('agua'); ag.use_nodes = True; t = ag.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.35, .72, .85, 1); b.inputs['Roughness'].default_value = .02; b.inputs['Transmission Weight'].default_value = 1; b.inputs['IOR'].default_value = 1.33
    co, n1, bu = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeTexNoise'), t.nodes.new('ShaderNodeBump'); n1.inputs['Scale'].default_value = 1.5; n1.inputs['Detail'].default_value = 3; n1.inputs['Distortion'].default_value = .5; bu.inputs['Strength'].default_value = .55; bu.inputs['Distance'].default_value = .16; t.links.new(co.outputs['Object'], n1.inputs['Vector']); t.links.new(n1.outputs['Fac'], bu.inputs['Height']); t.links.new(bu.outputs['Normal'], b.inputs['Normal'])
    malla('agua', [(-14, -6, 0), (14, -6, 0), (14, 40, 0), (-14, 40, 0)], [(0, 1, 2, 3)], ag); fo = mat('azulejo', '#0c3947', 0, .5); malla('fondo', [(-14, -6, -1.8), (14, -6, -1.8), (14, 40, -1.8), (-14, 40, -1.8)], [(0, 1, 2, 3)], fo); ne = mat('raya', '#04080a', 0, .6)
    for x in (-2.5, 0, 2.5): malla('r', [(x - .16, -6, -1.79), (x + .16, -6, -1.79), (x + .16, 40, -1.79), (x - .16, 40, -1.79)], [(0, 1, 2, 3)], ne)
    na, bl = mat('na', '#ff4a0c', 0, .35), mat('bl', '#efece6', 0, .35)
    for x in (-1.25, 1.25):
        for i in range(150):
            bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=.075, depth=.13, location=(x, -3.2 + i * .17, .03 + .012 * math.sin(i * .5)), rotation=(math.pi / 2, 0, 0)) if i < 90 or not i % 1 else None; o = bpy.context.object; o.data.materials.append(na if (i // 6) % 2 else bl); o.data.shade_smooth()
    for y in (4, 12, 20): luz(0, y, -1.5, 90, 0, y, 3, '#7fe3ff', 5, .5)
    luz(-5, 9, 5, 260, 0, 7, 0, '#dfeaff', .5, 6); luz(5, 15, 5, 300, 0, 8, 0, '#ff8a4a', .5, 7); camara((.0, -4.6, 1.25), (0, 4.4, -.1), 36, 5, (0, 2, 0))
# ——— objetos sueltos, sin fondo: para que asomen por fuera de su caja ———
def suelto(k=1.): neutro(); S.render.film_transparent = True; mundo('#1a2028', .7); luz(-3, -3.4, 4.2, 330 * k, 0, 0, 0, '#f2f6ff', 2.6, 1.4); luz(3.6, 1.8, 1.4, 130 * k, 0, 0, 0, '#ff7a35', .6, 3); luz(-.6, -5.4, 1.6, 230 * k, 0, 0, 0, '#ffffff', 3.4, 2); luz(.4, 3.4, 3.2, 200 * k, 0, 0, 0, '#dfe8ff', 3.2, .5)
def e_s_disco(): suelto(); d = disco(1, .2); d.rotation_euler = (math.radians(74), 0, math.radians(30)); camara((0, -7, .5), (0, 0, 0), 112)
def mancuerna():
    G = vacio(); ne, ac = mat('nm', '#0e1013', 0, .5, grano=.4, esc=110), mat('am', '#cfd4db', 1, .22, grano=.5, esc=160)
    hx = [(.46 * math.cos(math.pi / 6 + i * math.pi / 3), .46 * math.sin(math.pi / 6 + i * math.pi / 3)) for i in range(6)]
    for s in (-1, 1):
        a = prisma('h', hx, .42, .98, ne, .05); b = prisma('c', [(x * .74, y * .74) for x, y in hx], .97, 1.0, mat('an', '#ff5206', .3, .35, em=('#ff5a08', .1)), .008); c = prisma('c2', [(x * .7, y * .7) for x, y in hx], .99, 1.012, ne, .004); g = iso(plata, fuego, .02, .004, .42); g.location = (0, 0, 1.01); H = vacio()
        for o in (a, b, c, g): o.parent = H
        H.rotation_euler = (0, math.pi if s < 0 else 0, 0); H.parent = G
    m = torno('mango', [(.0, -.46), (.105, -.46), (.12, -.3), (.135, 0), (.12, .3), (.105, .46), (0, .46)], ac, 96); m.parent = G; return G
def e_s_mancuerna(): suelto(1.1); g = mancuerna(); g.rotation_euler = (math.radians(66), math.radians(38), math.radians(18)); camara((0, -7, .6), (0, 0, 0), 100)
def e_s_barra():
    suelto(1.1); ac = mat('ac', '#cfd4db', 1, .16, grano=.05, esc=40); G = vacio(); b = barra(3.2, ac, .036); b.location = (1.9, 0, 0); t = torno('m', [(.02, -.62), (.066, -.62), (.066, .62), (.02, .62)], ac, 64, .004); t.rotation_euler = (0, math.pi / 2, 0); t.location = (-.2, 0, 0); c = torno('ci', [(.06, -.05), (.12, -.05), (.12, .05), (.06, .05)], fuego, 64, .01); c.rotation_euler = (0, math.pi / 2, 0); c.location = (-.36, 0, 0)
    for o in (b, t, c): o.parent = G
    for R, p, x in ((.92, '20', .24), (.92, '20', .03), (.62, '10', -.17)): d = disco(R, .2, p); d.rotation_euler = (math.radians(90), 0, math.radians(-90)); d.location = (x, 0, 0); d.parent = G
    G.rotation_euler = (0, math.radians(-8), math.radians(38)); camara((0, -7.4, .7), (.25, 0, 0), 96)
def e_s_pesa():
    suelto(1.1); ne = mat('np', '#101215', .2, .42, grano=.35, esc=120); G = vacio(); bpy.ops.mesh.primitive_uv_sphere_add(segments=96, ring_count=64, radius=.72, location=(0, 0, 0)); o = bpy.context.object; o.data.materials.append(ne); o.data.shade_smooth(); o.scale = (1, 1, .96); o.parent = G; b = torno('ba', [(0, -.7), (.42, -.7), (.42, -.6), (0, -.6)], ne, 80, .02); b.parent = G
    c = bpy.data.curves.new('as', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .105; c.bevel_resolution = 8; c.materials.append(mat('aa', '#cfd4db', 1, .24, grano=.3, esc=120)); q = c.splines.new('BEZIER'); ps = [(-.34, .5), (-.46, .98), (0, 1.24), (.46, .98), (.34, .5)]; q.bezier_points.add(4)
    for a, (x, z) in zip(q.bezier_points, ps): a.co = (x, 0, z); a.handle_left_type = a.handle_right_type = 'AUTO'
    k = bpy.data.objects.new('as', c); C.objects.link(k); k.parent = G; aro = torno('ar', [(.60, .40), (.625, .40), (.605, .43), (.585, .43)], fuego, 120); aro.parent = G; g = iso(plata, fuego, .05, .008, .62); g.rotation_euler = (math.radians(90), 0, 0); g.location = (0, -.70, .02); g.parent = G; G.location = (0, 0, -.2); G.rotation_euler = (math.radians(6), 0, math.radians(-20)); camara((0, -7, .6), (0, 0, .05), 100)
if __name__ == '__main__': globals()['e_' + ESC](); bpy.ops.render.render(write_still=True); print('HECHO', SAL)
