"""Pasa los renders a lo que descarga el móvil. uso: empaquetar.py carpeta_png public/figura
La máscara va sin pérdida: R es el número de porción por 4, G si ahí hay músculo (255) o no (0), B la profundidad.
Alrededor de la figura lleva un margen de unos puntos copiados del borde, marcado en G (191 y 64): al girar, el contorno se busca ahí y sale suavizado en vez de a dientes."""
import sys, os, glob, numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
E, S = sys.argv[1:3]; os.makedirs(S + '/hd', exist_ok=True); H = 1000
def borra(a, s):
    """Desenfoque gaussiano de una máscara 0/1"""
    r = int(3 * s + .5); k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * s * s)).astype(np.float32); k /= k.sum()
    for e in (0, 1): q = np.pad(a, [(r, r) if j == e else (0, 0) for j in (0, 1)], mode='edge'); a = sum(w * np.take(q, range(i, i + a.shape[e]), e) for i, w in enumerate(k))
    return a
def alisa(im, s=4.2):
    """Los límites entre músculos heredan los dientes de los triángulos de la malla: cada punto pasa a ser del músculo que más pesa a su alrededor. Donde una parte tapa a otra (un salto de profundidad) manda el dibujo."""
    n = np.array(im); f = n[..., 3] > 0; q = np.round(n[..., 0] / 4).astype(int) * 2 + (n[..., 1] > 127); q[~f] = -1; mejor = np.full(q.shape, -1., np.float32); nuevo = q.copy()
    for v in np.unique(q[f]):
        y, x = np.where(q == v); c = (slice(max(0, y.min() - 14), y.max() + 15), slice(max(0, x.min() - 14), x.max() + 15)); g = borra((q[c] == v).astype(np.float32), s); m = g > mejor[c]; mejor[c][m] = g[m]; nuevo[c][m] = v
    z = np.where(f, n[..., 2].astype(np.float32), -99); salto = np.zeros(f.shape, np.float32)
    for e in (0, 1): d = np.abs(np.diff(z, axis=e)) > 5; salto[(slice(None, -1), slice(None)) if e == 0 else (slice(None), slice(None, -1))] += d
    cerca = borra((salto > 0).astype(np.float32), 1.6) > .02; usa = f & ~cerca & (nuevo >= 0); q = np.where(usa, nuevo, q)
    n[..., 0] = np.where(f, (q // 2) * 4, 0); n[..., 1] = np.where(f, (q % 2) * 255, 0); return Image.fromarray(n)
def margen(o, f, n):
    """Alarga la figura n puntos hacia fuera copiando el vecino más cercano"""
    lleno = f.copy()
    for _ in range(n):
        antes, base = lleno.copy(), o.copy()
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            v, w = np.roll(antes, (dy, dx), (0, 1)), np.roll(base, (dy, dx), (0, 1)); q = v & ~lleno; o[q] = w[q]; lleno |= q
    borde = lleno & ~f; o[..., 1] = np.where(borde, np.where(o[..., 1] > 127, 191, 64), o[..., 1]); return o
def mascara(im, h, ruta):
    w = round(im.width * h / im.height); n = np.array(im.resize((w, h), Image.NEAREST)); f = n[..., 3] > 0
    o = np.zeros((h, w, 3), np.uint8); o[..., 0] = np.round(n[..., 0] / 4) * 4; o[..., 1] = np.where(n[..., 1] > 127, 255, 0); o[..., 2] = np.maximum(n[..., 2], 1); o[~f] = 0; o = margen(o, f, 3 if h <= H else 5)
    Image.fromarray(o).save(ruta, lossless=True, quality=100, method=6)
def uno(r):
    k = os.path.basename(r)[:3]; im = Image.open(r).convert('RGBA'); W = round(im.width * H / im.height)
    if k[0] == 'x': im = alisa(im); mascara(im, H, f'{S}/{k}.webp'); mascara(im, im.height, f'{S}/hd/{k}.webp'); return
    im.save(f'{S}/hd/{k}.webp', quality=82, alpha_quality=88, method=6); im.resize((W, H), Image.LANCZOS).save(f'{S}/{k}.webp', quality=78, alpha_quality=82, method=6)
    if k[1:] in ('02', '18'): im.resize((round(im.width * 480 / im.height), 480), Image.LANCZOS).save(f'{S}/mini-{k}.webp', quality=84, method=6)
rs = sorted(glob.glob(E + '/[mox][0-9][0-9].png'))
with ThreadPoolExecutor(3) as ex: list(ex.map(uno, rs))
print(len(rs), 'fotogramas')
