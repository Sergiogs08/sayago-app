"""blender -b --disable-autoexec -P estudio.py -- char.blend directorio_poses resolución"""

import bpy as b, sys, numpy as np, math
from mathutils import Vector
from pathlib import Path

folder = Path(sys.argv[-2])
size = int(sys.argv[-1])
b.ops.wm.read_factory_settings(use_empty=True)
with b.data.libraries.load(sys.argv[-3]) as (files, load):
    load.objects = ["cm_vitruvian"]
b.context.collection.objects.link(load.objects[0])
s = b.context.scene
s.render.engine = "CYCLES"
s.cycles.samples = 32
s.cycles.use_denoising = False
s.render.resolution_x = size
s.render.resolution_y = size
s.render.resolution_percentage = 100
s.render.image_settings.file_format = "PNG"
s.view_settings.view_transform = "AgX"
s.world = b.data.worlds.new("Fondo")
s.world.color = (0.045, 0.052, 0.065)
body = b.data.objects["cm_vitruvian"]
me = body.data
body.modifiers.clear()
body.shape_key_clear()
me.materials.clear()


def mat(name, c, metal=0, rough=0.52):
    m = b.data.materials.new(name)
    m.diffuse_color = (*c, 1)
    m.metallic = metal
    m.roughness = rough
    return m


skin = mat("Piel", (0.43, 0.198, 0.114))
short = mat("Grafito", (0.018, 0.026, 0.046))
shoe = mat("Marfil", (0.7, 0.73, 0.75))
hair = mat("Pelo", (0.023, 0.011, 0.008))
iron = mat("Acero", (0.36, 0.39, 0.45), 0.88, 0.27)
rubber = mat("Goma", (0.014, 0.019, 0.025))
gold = mat("Cobre", (0.85, 0.22, 0.036), 0.5)
for m in [skin, short, shoe, hair, rubber]:
    me.materials.append(m)
v = np.load(folder / "base.npy")
for f in me.polygons:
    x, y, z = v[list(f.vertices)].mean(0)
    x = abs(x)
    f.use_smooth = True
    if 0.758 < z < 1.064 and x < 0.235:
        f.material_index = 1
    if z < 0.121:
        f.material_index = 2
    if z > 1.682 - max(0, y + 0.024) * 0.85 and z > 1.557:
        f.material_index = 3
    if 1.52 < z < 1.565 + x * 0.34 and y < -0.035 and x < 0.067:
        f.material_index = 3


def cyl(loc, r, d, m, rot=True):
    b.ops.mesh.primitive_cylinder_add(
        vertices=64,
        radius=r,
        depth=d,
        location=loc,
        rotation=(0, math.pi / 2 if rot else 0, 0),
    )
    o = b.context.object
    o.data.materials.append(m)
    a = o.modifiers.new("Canto", "BEVEL")
    a.width = min(0.004, d * 0.19)
    a.segments = 3
    return o


def aim(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat("-Z", "Y").to_euler()


cyl((0, 0, -0.013), 500, 0.024, mat("Suelo", (0.046, 0.052, 0.066)), False)
for pos, power, tint in [
    ((-2, -3, 3.8), 245, (1, 0.89, 0.76)),
    ((2, 1.3, 2.4), 320, (0.68, 0.78, 1)),
    ((0, 2, 4), 180, (1, 0.62, 0.34)),
]:
    b.ops.object.light_add(type="AREA", location=pos)
    o = b.context.object
    o.data.energy = power
    o.data.color = tint
    o.data.size = 2
    aim(o, (0, 0, 1))
b.ops.object.camera_add()
cam = b.context.object
s.camera = cam
cam.data.lens = 64
# Suela estable con perfil redondeado y puntera, sobre el plano de apoyo.
for lado in (-1, 1):
    for altura, grosor, material in [(0.005, 0.010, rubber), (0.016, 0.014, shoe)]:
        puntos = []
        for z in [altura - grosor / 2, altura + grosor / 2]:
            for j in range(32):
                a = j * math.tau / 32
                x = 0.061 * math.copysign(abs(math.cos(a)) ** 0.69, math.cos(a))
                y = 0.138 * math.copysign(abs(math.sin(a)) ** 0.7, math.sin(a)) - 0.066
                if y > -0.05:
                    x *= 0.86
                g = lado * math.radians(17)
                puntos.append(
                    (
                        lado * 0.166 + x * math.cos(g) - y * math.sin(g),
                        0.029 + x * math.sin(g) + y * math.cos(g),
                        z,
                    )
                )
        caras = [tuple(range(31, -1, -1)), tuple(range(32, 64))] + [
            (j, (j + 1) % 32, 32 + (j + 1) % 32, j + 32) for j in range(32)
        ]
        m = b.data.meshes.new("Suela")
        m.from_pydata(puntos, [], caras)
        m.materials.append(material)
        o = b.data.objects.new("Suela", m)
        b.context.collection.objects.link(o)
        bevel = o.modifiers.new("Borde", "BEVEL")
        bevel.width = 0.003
        bevel.segments = 2

bars = [cyl((0, 0, 0), 0.014, 2.2, iron)]
for side in [-1, 1]:
    for x, r, d, m in [
        (0.894, 0.025, 0.411, iron),
        (0.69, 0.038, 0.033, iron),
        (0.755, 0.225, 0.087, rubber),
        (0.799, 0.197, 0.004, gold),
        (0.802, 0.189, 0.005, rubber),
        (0.81, 0.057, 0.024, iron),
        (0.839, 0.041, 0.035, rubber),
    ]:
        bars.append(cyl((side * x, 0, 0), r, d, m))
# Marca en el aro exterior, en ambas caras de la barra.
for lado in (-1, 1):
    for j, ch in enumerate("SAYAGO"):
        a = (j - 2.5) * 0.24
        b.ops.object.text_add(
            location=(lado * 0.808, lado * 0.152 * math.sin(a), 0.152 * math.cos(a))
        )
        letra = b.context.object
        letra.data.body = ch
        letra.data.size = 0.043
        letra.data.extrude = 0.001
        letra.data.align_x = "CENTER"
        letra.data.align_y = "CENTER"
        letra.data.materials.append(shoe)
        from mathutils import Matrix

        letra.rotation_euler = (
            Matrix.Rotation(math.pi / 2 * lado, 4, "Z")
            @ Matrix.Rotation(math.pi / 2, 4, "X")
            @ Matrix.Rotation(-a, 4, "Z")
        ).to_euler()
        bars.append(letra)
for obj in bars:
    obj["offset"] = list(obj.location)
ciclo = "--ciclo" in sys.argv
if ciclo:
    s.cycles.samples = 5
for i in (range(60) if ciclo else [2, 0, 1]):
    data = np.load(folder / (f"paso{i:02}.npz" if ciclo else f"pose{i}.npz"))
    me.vertices.foreach_set("co", data["p"].astype("f").ravel())
    me.update()
    for o in bars:
        o.location = Vector(o["offset"]) + Vector(data["bar"])
    for angle in ([0, 90, 42] if ciclo else [42, 0, 90, 180]):
        for o in bars:
            o.hide_render = angle == 90 and o.location.x > 0
        a = math.radians(angle)
        cam.location = (4.46 * math.sin(a), -4.46 * math.cos(a), 1.14)
        aim(cam, (0, 0, 0.88 if ciclo else 0.89 - 0.1 * i))
        s.render.filepath = str(
            folder / (f"ciclo{angle}-{i:02}.png" if ciclo else f"{i}-{angle}.png")
        )
        b.ops.render.render(write_still=True)
