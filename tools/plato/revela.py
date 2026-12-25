"""Desenfoca la vista del gimnasio como un objetivo (cada luz, un disco) y la revela.
Uso: python tools/plato/revela.py <entrada.exr> <salida.png> [radio en grados] [exposición]"""
import sys, numpy as np, bpy
# el suelo se apaga aquí y no en la escena para que conserve sus reflejos
E, S = sys.argv[1:3]; G = float(sys.argv[3]) if len(sys.argv) > 3 else .7; X = float(sys.argv[4]) if len(sys.argv) > 4 else 1.
i = bpy.data.images.load(E); w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); a = a.reshape(h, w, 4)[::-1, :, :3]; a = np.minimum(a, 60)
r = G * w / 360; m = int(r * 3) + 2; p = np.pad(a, ((m, m), (0, 0), (0, 0)), 'edge'); H = p.shape[0]
y, x = np.mgrid[-H // 2:H - H // 2, -w // 2:w - w // 2]; d = np.hypot(x, y); k = np.clip(r + .5 - d, 0, 1) * (.82 + .18 * np.clip(d / r, 0, 1) ** 3) # el borde del disco, algo más vivo, como en un objetivo de verdad
F = np.fft.rfft2(np.fft.ifftshift(k / k.sum())); b = np.stack([np.fft.irfft2(np.fft.rfft2(p[..., c]) * F, s=(H, w)) for c in range(3)], -1)[m:-m] * X
q = np.clip((np.arange(h) / h - .53) / .12, 0, 1)[:, None, None]; b *= 1 - .42 * q; b = b + (b @ np.array([.3, .5, .2]))[..., None] * .55 * q - b * .55 * q # el suelo, más oscuro y neutro: es goma
s = b.max(-1, keepdims=True) * .35 + b @ np.array([.21, .72, .07])[:, None] * .65; b = s + (b - s) * 1.06; b = np.maximum(b, 0); b = b * (2.51 * b + .03) / (b * (2.43 * b + .59) + .14)
o = bpy.data.images.new('o', w, h); q = np.ones((h, w, 4), np.float32); q[..., :3] = np.clip(b, 0, 1) ** (1 / 2.2); o.pixels.foreach_set(q[::-1].ravel()); o.filepath_raw = S; o.file_format = 'PNG'; o.save()
