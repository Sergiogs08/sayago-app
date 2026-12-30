"""Las medallas de Arena: las mismas piezas en foto (miniaturas) y en geometría (para girarlas).
  python tools/marca/medallas.py datos.json SALIDA foto|glb [parte/partes]
`datos.json` sale de `node tools/marca/datos.ts`: así la forma, el dibujo y el metal son siempre los de la app."""
import json, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from estudio import *
from svgelements import Path
import estudio
ARG = sys.argv[1:]; D = json.load(open(ARG[0])); OUT = os.path.abspath(ARG[1]); QUE = ARG[2]; K, DE = (int(q) for q in (ARG[3] if len(ARG) > 3 else '0/1').split('/')); os.makedirs(OUT, exist_ok=True)
estudio.FINO = 2 if QUE == 'foto' else 0; neutro(); S.render.film_transparent = True; S.render.resolution_x = S.render.resolution_y = 384; S.cycles.samples = 72
METAL = {'hierro': ('#6d727a', .42, 1.), 'bronce': ('#b06a35', .3, 1.), 'plata': ('#ccd1d8', .22, 1.), 'oro': ('#e8a63a', .2, 1.), 'fuego': ('#1b1d21', .26, .9)}
# el esmalte dice la familia; el metal, el grado
ESMALTE = {'semanas': '#0c1013', 'dias': '#0d1a22', 'racha': '#2a0c05', 'records': '#1c0f22', 'avance': '#0b1f1a', 'banca': '#14161a', 'jefes': '#26090c', 'temporadas': '#0a1a2c', 'revisiones': '#12202a', 'descargas': '#0c1230', 'saber': '#1f1a0a', 'tecnica': '#0a2020', 'objetivos': '#2a1206', 'anos': '#171326', 'firma': '#0c0d10'}
def poli(n, r, a0=0.): return [(r * math.cos(a0 + 2 * math.pi * i / n), r * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]
def forma(f, k=1.):
    if f == 'disco': p = poli(120, .97)
    elif f == 'hexagono': p = poli(6, 1.02, 0)
    elif f == 'octogono': p = poli(8, 1.0, math.pi / 8)
    elif f == 'estrella': p = [(r * math.cos(a), r * math.sin(a)) for i in range(16) for r, a in ((1.02 if i % 2 == 0 else .86, math.pi / 2 + i * math.pi / 8),)]
    elif f == 'engranaje':
        p = []
        for i in range(16):
            a = i * math.pi / 8
            for d, r in ((-.115, .87), (-.075, 1.0), (.075, 1.0), (.115, .87)): p.append((r * math.cos(a + d), r * math.sin(a + d)))
    else:
        d = [(-.82, .80), (-.42, .86), (0, .95), (.42, .86), (.82, .80)]; q = [(.82 * math.cos(t) ** .72 if t < 1.55 else 0, -.98 * math.sin(t) ** 1.12 + .06) for t in [i * math.pi / 2 / 22 for i in range(1, 23)]]; p = d + [(.82, .4)] + q + [(-x, y) for x, y in q[::-1][1:]] + [(-.82, .4)]
    a = sum(p[i][0] * p[(i + 1) % len(p)][1] - p[(i + 1) % len(p)][0] * p[i][1] for i in range(len(p))); return [(x * k, y * k) for x, y in (p if a > 0 else p[::-1])] # siempre en el mismo sentido: el borde une cada punto con el suyo
def encoge(p, d):
    """el contorno hacia dentro una distancia fija: así el borde mide lo mismo en todas partes"""
    k = len(p); a = sum(p[i][0] * p[(i + 1) % k][1] - p[(i + 1) % k][0] * p[i][1] for i in range(k)); p = p if a > 0 else p[::-1]; r = []
    for i in range(k):
        a, b, c = Vector(p[i - 1]), Vector(p[i]), Vector(p[(i + 1) % k]); u, v = (b - a).normalized(), (c - b).normalized(); n1, n2 = Vector((-u.y, u.x)), Vector((-v.y, v.x)); m = (n1 + n2); m = m.normalized() if m.length > 1e-6 else n1; r.append(tuple(b + m * d / max(.45, m.dot(n1))))
    return r
def corona(n, a, b, z0, z1, m, bi):
    k = len(a); vs = [(x, y, z0) for x, y in a] + [(x, y, z1) for x, y in a] + [(x, y, z1) for x, y in b] + [(x, y, z0) for x, y in b]; fs = []
    for i in range(k):
        j = (i + 1) % k
        for q in range(4): fs.append((q * k + i, q * k + j, ((q + 1) % 4) * k + j, ((q + 1) % 4) * k + i))
    return bisel(malla(n, vs, fs, m), bi, 4, 24)
def glifo(d, m, esc, y, z, g=.047):
    """el trazo del dibujo, acuñado: tubo aplastado"""
    c = bpy.data.curves.new('g', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = g; c.bevel_resolution = 1 + estudio.FINO; c.materials.append(m)
    subs = []
    for q in Path(d):
        n = type(q).__name__
        if n == 'Move': subs.append([q.end]); continue
        k = 1 if n in ('Line', 'Close') else max(4, min(60, int(q.length(error=1e-3) * 1.7))); subs[-1] += [q.point(i / k) if i < k else q.end for i in range(1, k + 1)]
    for ps in subs:
        ps = [p for i, p in enumerate(ps) if not i or abs(p - ps[i - 1]) > 1e-3]
        if len(ps) < 2: ps = [ps[0], ps[0] + .01]
        ci = len(ps) > 3 and abs(ps[0] - ps[-1]) < .05; ps = ps[:-1] if ci else ps
        s = c.splines.new('POLY'); s.points.add(len(ps) - 1); s.use_cyclic_u = ci
        for a, b in zip(s.points, ps): a.co = ((b.x - 12) / 12 * esc, (12 - b.y) / 12 * esc, 0, 1)
    c.use_fill_caps = True; o = bpy.data.objects.new('glifo', c); C.objects.link(o); o.location = (0, y, z); o.scale = (1, 1, .62); return o
def texto(t, m, tam, y, z, ancho):
    d = bpy.data.curves.new('n', 'FONT'); d.body = t; d.font = bpy.data.fonts.load(LETRA['e'], check_existing=True); d.size = tam; d.extrude = .018; d.bevel_depth = .009; d.bevel_resolution = estudio.FINO; d.resolution_u = 4 + 4 * estudio.FINO; d.align_x = 'CENTER'; d.materials.append(m); o = bpy.data.objects.new('cifra', d); C.objects.link(o); bpy.context.view_layer.update(); k = min(1, ancho / o.dimensions.x); o.scale = (k, k, 1); o.location = (0, y - tam * k * .36, z); return o
def cuerpo(fa, m1, esm, m2, nom):
    p = forma(fa['forma']); redondo = lambda k: [(k * x / math.hypot(x, y), k * y / math.hypot(x, y)) for x, y in p]; q, r = (redondo(.79), redondo(.752)) if fa['forma'] == 'engranaje' else (encoge(p, .115), encoge(p, .15)); ob = [corona('borde', p, q, -.085, .085, m1, .022), corona('cordon', q, r, -.06, .055, m2, .01), prisma('campo', r, -.05, .025, esm, 0), prisma('dorso', redondo(.80) if fa['forma'] == 'engranaje' else encoge(p, .10), -.075, -.045, m1, .008)]
    RL = .60 if fa['forma'] in ('estrella', 'engranaje') else .68
    if fa['forma'] != 'escudo':
        ob += list(letras('SAYAGO', RL, m2, .088, .008, .026, False, .3).children); ob += list(letras(nom.upper(), RL, m2, .078 if len(nom) < 17 else .066, .008, .026, True, .22).children)
    i = iso(m2, m2, .02, .004, .62); i.rotation_euler = (0, math.pi, 0); i.location = (0, .1, -.074); ob += list(i.children)
    return ob
def limpia():
    for o in list(bpy.data.objects):
        if o.type in ('MESH', 'CURVE', 'FONT', 'EMPTY'): bpy.data.objects.remove(o, do_unlink=True)
def cara(fa, cifra, m, g=None):
    es = fa['forma'] == 'escudo'; dy = .06 if es else 0
    return ([glifo(fa['d'], m, .27 if cifra else .38, (.25 if cifra else .0) + dy, .03, .044 if cifra else .056)] if fa['d'] else []) + ([texto(cifra, m, .58, -.245 + dy, .03, .8)] if cifra else [])
if QUE == 'foto':
    mundo('#1b2129', .8); luz(-1.6, 2.6, 6.2, 330, 0, 0, 0, '#f4f7ff', 5.5, 2.2); luz(-2.6, 2.4, 3.6, 90, 0, 0, 0, '#f2f6ff', 2.2, 1.1); luz(4.3, 2.3, 4.3, 82, 0, 0, 0, '#ffffff', 1.7, 2.0); luz(2.6, -2.6, .7, 26, 0, 0, 0, '#ff7a35', .4, 2.4); luz(.4, -3.2, 2.2, 34, 0, 0, 0, '#ffffff', 2.6, .7); luz(0, 3.4, .6, 60, 0, 0, 0, '#dfe8ff', 3, .5); camara((0, 0, 6.6), (0, 0, 0), 105)
    base = [(f, g) for f in D for g in f['grados']]
    for n, (f, g) in enumerate(base):
        if n % DE != K or os.path.exists(f"{OUT}/{f['id']}-{g['n']}.png"): continue
        limpia(); c, r, k = METAL[g['metal']]; m1 = mat('m1', c, k, r + .06, grano=.10 if g['metal'] == 'hierro' else .04, esc=30 if g['metal'] == 'hierro' else 7, cepillo=0 if g['metal'] == 'hierro' else 50); fg = g['metal'] == 'fuego'; m2 = mat('m2', '#ff5208' if fg else c, .2 if fg else k, max(.12, r - .06), em=('#ff5a0c', .5) if fg else None); esm = mat('es', '#050506' if fg else ESMALTE.get(f['id'], ESMALTE['firma']), 0, .62, grano=.10, esc=260)
        esm.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .22
        G = vacio()
        for o in cuerpo(f, m1, esm, m2, f['nombre']) + cara(f, g['cifra'], m2): o.parent = G
        G.rotation_euler = (math.radians(-9), math.radians(20), 0); S.render.filepath = f"{OUT}/{f['id']}-{g['n']}.png"; bpy.ops.render.render(write_still=True); print('HECHO', f['id'], g['n'], flush=True)
else:
    for f in D[K::DE]:
        limpia(); m1, m2, esm = mat('metal', '#cccccc'), mat('vivo', '#dddddd'), mat('esmalte', ESMALTE.get(f['id'], ESMALTE['firma']), .1, .3); ob = cuerpo(f, m1, esm, m2, f['nombre']); caras = []
        for i, g in enumerate(f['grados']):
            for o in cara(f, g['cifra'], m2) if i == 0 else [texto(g['cifra'], m2, .58, -.245 + (.06 if f['forma'] == 'escudo' else 0), .03, .8)] if g['cifra'] else []: caras.append((o, g['n']))
        def junta(os_, n):
            bpy.ops.object.select_all(action='DESELECT')
            for o in os_: o.select_set(True)
            bpy.context.view_layer.objects.active = os_[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; o.parent = None; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); o.name = n; o.data.name = n; return o
        for o in ob:
            w = o.matrix_world.copy(); o.parent = None; o.matrix_world = w
        gl, ci = [o for o, n in caras if o.name.startswith('glifo')], [(o, n) for o, n in caras if not o.name.startswith('glifo')]
        junta(ob + gl, 'pieza')
        for o, n in ci: junta([o], f'c{n}')
        bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=f"{OUT}/{f['id']}.glb", export_format='GLB', use_selection=True, export_apply=True, export_texcoords=False, export_cameras=False, export_lights=False, export_animations=False); print('HECHO', f['id'], flush=True)
