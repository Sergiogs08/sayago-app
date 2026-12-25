"""Cara de cerca: línea de pestañas, patillas y nacimiento del pelo rasurado en degradado, sobre la piel a color.
uso: 14-cara.py atleta.bin piel-c.webp salida.webp"""
import sys, json, os, numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt; from scipy.spatial import cKDTree; from PIL import Image
BIN, PC, SAL = sys.argv[1:4]; AQ = os.path.dirname(os.path.abspath(__file__)); s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
b = open(BIN, 'rb').read(); n = int.from_bytes(b[:4], 'little'); C = json.loads(b[4:4 + n]); o = 4 + n; nv = C['v']
def lee(t, k):
    global o
    a = np.frombuffer(b, t, nv * k, o).reshape(nv, k); o += a.nbytes; return a
P = lee('<i2', 4)[:, :3] * C['escala'] / 32767; lee('u1', 8); tr = lee('u1', 4); lee('i1', 4); uv = lee('<u2', 2) / 65535; f = np.frombuffer(b, '<u2' if C['ancho'] == 2 else '<u4', C['t'] * 3, o).reshape(-1, 3).astype(int)
k = (P[f][..., 1] > 6.9).all(1) & (tr[f, 2] != 228).all(1); f = f[k]; im = np.asarray(Image.open(PC).convert('RGB')).astype(float) / 255; LA = im.shape[0]
src = open(AQ + '/6-maniqui.py').read(); exec(src[src.index('def raster'):src.index('T, Bc = raster')]); T, B = raster(uv, f, LA); y, x = np.nonzero(T >= 0); t = T[y, x]; w = B[y, x].astype(float); p = (P[f[t]] * w[..., None]).sum(1); ojo = (tr[f[t], 2] * w).sum(1) > 245; pelo = (np.minimum(tr[f[t], 2], 200) * w).sum(1) / 200
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); sr = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055); c = lin(im[y, x]); eo = p[ojo]; print('ojos', eo.min(0).round(2), eo.max(0).round(2), 'pelo', p[pelo > .5].min(0).round(2), p[pelo > .5].max(0).round(2))
d, _ = cKDTree(eo).query(p); arriba = s(-.02, .05, p[:, 1] - eo[:, 1].mean()); pes = np.exp(-(d / .030) ** 2) * ~ojo; c *= (1 - pes * (.55 + .35 * arriba))[:, None]
# párpado: un punto más oscuro alrededor, y el blanco del ojo, menos blanco
c *= (1 - .22 * np.exp(-(d / .12) ** 2) * ~ojo)[:, None]; c[ojo] *= .80
r = np.random.default_rng(5); pto = (lambda a: a / a.std())(gaussian_filter(r.standard_normal((LA, LA)), .8))[y, x]; an = np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2] + .2)); alt = p[:, 1]
# línea de nacimiento por ángulo: entra en la sien, baja por la patilla delante de la oreja
li = np.interp(an, [0, 20, 34, 41, 47, 52, 58, 64, 72, 92], [8.64, 8.62, 8.50, 8.20, 7.90, 7.74, 7.74, 7.85, 8.1, 8.2]); so = s(-.02, .16, alt - li) * s(84, 74, an) * (1 - ojo) * (p[:, 2] > -.6); den = np.clip(so * (.62 + .10 * pto), 0, .9) * s(.02, .06, c[:, 0]); PE = np.array([.030, .019, .013]); c = c * (1 - den[:, None]) + PE * den[:, None]
bo = np.exp(-((pelo - .35) / .3) ** 2) * (pelo > .03) * .35 * (1 + .4 * pto); c = c * (1 - np.clip(bo, 0, .7)[:, None]) + PE * np.clip(bo, 0, .7)[:, None]
out = im.copy(); out[y, x] = sr(np.clip(c, 0, 1)); fue = (T < 0); i = distance_transform_edt(fue, return_distances=True, return_indices=True); cer = fue & (i[0] < 4) ; out[cer] = out[tuple(i[1])][cer]; Image.fromarray(np.round(np.clip(out, 0, 1) * 255).astype('u1')).save(SAL, quality=88, method=6); print(SAL, os.path.getsize(SAL) // 1024, 'KB')
