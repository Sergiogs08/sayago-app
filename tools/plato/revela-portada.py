"""Revela las vistas de la portada: halo de las luces, curva y grano. Uso: python revela-portada.py <carpeta de .exr> <salida>"""
import sys, glob, os, numpy as np, bpy, cv2
E, S = sys.argv[1:3]; os.makedirs(S, exist_ok=True)
for f in sorted(glob.glob(E + '/*.exr')):
    i = bpy.data.images.load(f); i.colorspace_settings.name = 'Non-Color'; w, h = i.size; a = np.empty(w * h * 4, 'f4'); i.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3].copy(); bpy.data.images.remove(i)
    a = np.minimum(a, 40); u = h / 1000
    br = a * np.clip((a.max(-1, keepdims=True) - .9) / 1.5, 0, 1); br = np.minimum(br, 9)
    hal = sum(cv2.GaussianBlur(br, (0, 0), s * u) * p for s, p in ((4, .10), (16, .050), (50, .022), (130, .008)))
    b = (a + hal) * 1.15
    l = b @ np.array([.21, .72, .07], 'f4'); b = l[..., None] + (b - l[..., None]) * .96
    b = np.maximum(b, 0); b = b * (2.51 * b + .03) / (b * (2.43 * b + .59) + .14); b = np.clip(b, 0, 1) ** (1 / 2.2)
    y, x = np.mgrid[0:h, 0:w].astype('f4'); v = 1 - .22 * np.clip(((x / w - .5) ** 2 + (y / h - .5) ** 2) * 2.2, 0, 1); b *= v[..., None]; b = np.interp(b, [0, .08, .25, .5, .75, 1], [0, .035, .195, .5, .79, 1]).astype('f4')
    b += cv2.GaussianBlur(np.random.default_rng(1).normal(0, 1, (h, w)).astype('f4'), (0, 0), .6)[..., None] * .010
    cv2.imwrite(f'{S}/{os.path.basename(f)[:-4]}.png', (np.clip(b, 0, 1)[..., ::-1] * 255 + .5).astype('u1'))
