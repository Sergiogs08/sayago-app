"""Mandos y botón con material real. uso: controles.py carpeta"""
import bpy, sys, math, numpy as np
from mathutils import Vector
C = sys.argv[1]
def limpiar():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; r = s.render; r.engine = 'CYCLES'; s.cycles.samples = 96; s.cycles.use_denoising = True; r.film_transparent = True; r.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Punchy'; s.view_settings.exposure = .25
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; return s
def mat(c, metal, rug, capa=0., veta=None):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rug; b.inputs['Coat Weight'].default_value = capa; b.inputs['Coat Roughness'].default_value = .08
    if veta:
        co = t.nodes.new('ShaderNodeTexCoord'); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .9; n.inputs['Detail'].default_value = 6; n.inputs['Distortion'].default_value = 1.2; mr = t.nodes.new('ShaderNodeValToRGB'); mr.color_ramp.elements[0].color = (*c, 1); mr.color_ramp.elements[1].color = (*veta, 1); mr.color_ramp.elements[0].position = .4; mr.color_ramp.elements[1].position = .68
        t.links.new(co.outputs['Object'], n.inputs[0]); t.links.new(n.outputs[0], mr.inputs[0]); t.links.new(mr.outputs[0], b.inputs['Base Color'])
    return m
def anillos(s, contornos, m, tapa=True):
    n = len(contornos[0]); v = [p for c in contornos for p in c]; f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(contornos) - 1) for j in range(n)]
    me = bpy.data.meshes.new('a'); 
    if tapa: f.append(tuple(range((len(contornos) - 1) * n, len(contornos) * n)))
    me.from_pydata(v, [], f); me.update(); [setattr(p, 'use_smooth', len(p.vertices) == 4) for p in me.polygons]; me.materials.append(m); o = bpy.data.objects.new('a', me); s.collection.objects.link(o); return o
def torno(s, perfil, m, tapa=True): return anillos(s, [[(r * math.cos(a), r * math.sin(a), z) for a in np.linspace(0, math.tau, 180, endpoint=False)] for r, z in perfil], m, tapa)
def recta(w, h, r, z, n=24):
    p = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)): p += [(cx + r * math.cos(math.radians(a0 + q)), cy + r * math.sin(math.radians(a0 + q)), z) for q in np.linspace(0, 90, n)]
    return p
def luz(s, p, tam, e, c):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.color = c; l.shape = 'RECTANGLE'; l.size, l.size_y = tam; q = bpy.data.objects.new('l', l); s.collection.objects.link(q); q.location = p; q.rotation_euler = (Vector((0, 0, 0)) - q.location).to_track_quat('-Z', 'Y').to_euler()
def camara(s, w, h, esc):
    c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c; c.data.type = 'ORTHO'; c.data.ortho_scale = max(w, h); c.location = (0, 0, 20); s.render.resolution_x = int(w * 10 * esc); s.render.resolution_y = int(h * 10 * esc)
ORO = (.90, .60, .22)
for tema in ('claro', 'oscuro'):
    osc = tema == 'oscuro'
    # mando: aro de oro torneado y plato cóncavo (unidad = 10 pt)
    s = limpiar(); bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.35, .45, .7, 1) if osc else (1, .93, .82, 1); bg.inputs[1].default_value = .25 if osc else .55
    aro = [(3.47 + .11 * math.cos(a), .24 + .11 * math.sin(a)) for a in np.linspace(-.6, math.pi + .5, 24)]; torno(s, aro, mat(ORO, 1, .34), False)
    plato = [(3.40, -.1), (3.385, .10)] + [(3.36 * k, .17 - .62 * (1 - k ** 2) ** 1.1) for k in np.linspace(1, .02, 40)]
    torno(s, plato, mat((.012, .030, .082), 0, .42, .25) if osc else mat((.95, .80, .55), 0, .55, .1))
    luz(s, (-2.5, 8, 6), (9, 4), 1500 if osc else 900, (1, .92, .80)); luz(s, (3, -8, 4), (8, 3), 420 if osc else 120, (.6, .75, 1.) if osc else (1, .95, .9)); camara(s, 7.6, 7.6, 4); s.view_settings.exposure = .7 if osc else 1.25; s.render.filepath = f'{C}/mando-{tema}.png'; bpy.ops.render.render(write_still=True)
    # botón: barra de 346 × 64 pt con canto redondeado
    s = limpiar(); bg = s.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, .85, .62, 1) if osc else (.6, .72, 1., 1); bg.inputs[1].default_value = .35 if osc else .3
    W, H, R = 34.6, 6.4, 2.0; B = .26
    cs = [recta(W - 2 * B * (1 - math.sin(a)) , H - 2 * B * (1 - math.sin(a)), R - B * (1 - math.sin(a)), 0) for a in ()]
    cs = [recta(W, H, R, -.5)] + [recta(W - 2 * B * (1 - math.cos(a)), H - 2 * B * (1 - math.cos(a)), R - B * (1 - math.cos(a)), B * math.sin(a)) for a in np.linspace(0, math.pi / 2, 16)]
    if osc: anillos(s, cs, mat(ORO, 1, .42))
    else:
        anillos(s, cs, mat((.0085, .022, .066), 0, .40, .3))
        hilo = [recta(W + d * 2, H + d * 2, R + d, z) for d, z in ((.0, -.4), (.09, .06), (.0, .16), (-.05, .1))]; anillos(s, hilo, mat(ORO, 1, .25), False)
    luz(s, (-1, 12, 9), (50, 6), 6200 if osc else 4200, (1, .91, .76)); luz(s, (4, -10, 5), (44, 3), 900 if osc else 500, (1, .74, .44) if osc else (.6, .74, 1))
    camara(s, 35.2, 7., 4); s.view_settings.exposure = 1.05 if osc else .6; s.render.filepath = f'{C}/boton-{tema}.png'; bpy.ops.render.render(write_still=True)
