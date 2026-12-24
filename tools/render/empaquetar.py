"""Pasa los renders a lo que descarga el móvil. uso: empaquetar.py carpeta_png public/estatua"""
import sys, os, glob, numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
E, S = sys.argv[1:3]; os.makedirs(S + '/hd', exist_ok=True); H = 1000
def uno(r):
    k = os.path.basename(r)[:3]; im = Image.open(r).convert('RGBA'); W = round(im.width * H / im.height)
    if k[0] == 'x':
        a = np.array(im); g = np.array(Image.fromarray(a[..., 1]).resize((W, H), Image.BOX)); n = np.array(im.resize((W, H), Image.NEAREST)); f = n[..., 3] > 0
        o = np.zeros((H, W, 3), np.uint8); o[..., 0] = np.round(n[..., 0] / 255 * 32) * 8; o[..., 1] = g // 8 * 8; o[..., 2] = np.maximum(n[..., 2], 1); o[~f] = 0  # múltiplos de 8: comprimen la mitad
        Image.fromarray(o).save(f'{S}/{k}.webp', lossless=True, quality=100, method=6); return
    im.save(f'{S}/hd/{k}.webp', quality=80, alpha_quality=85, method=6); q = im.resize((W, H), Image.LANCZOS); q.save(f'{S}/{k}.webp', quality=76, alpha_quality=80, method=6)
    if k[1:] in ('02', '18'): im.resize((round(im.width * 360 / im.height), 360), Image.LANCZOS).save(f'{S}/mini-{k}.webp', quality=84, method=6)
rs = [r for r in sorted(glob.glob(E + '/[mox][0-9][0-9].png')) if not os.path.exists(f'{S}/{os.path.basename(r)[:3]}.webp')]
with ThreadPoolExecutor(3) as ex: list(ex.map(uno, rs))
print(len(rs), 'nuevos')
