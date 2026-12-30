"""Reencuadra una foto a 832×1040 y, si hace falta, funde a negro la parte baja (el generador a veces deja ahí una franja con el borde duro).
Uso: encuadra.py original salida x,y,ancho [desde-hasta]   (desde y hasta, en tanto por ciento del alto ya reencuadrado)"""
import sys
import numpy as np
from PIL import Image, ImageFilter
orig, sal, caja, *resto = sys.argv[1:]
x, y, w = map(int, caja.split(',')); im = Image.open(orig).convert('RGB').crop((x, y, x + w, y + round(w * 1.25))).resize((832, 1040), Image.LANCZOS)
if w < 780: im = im.filter(ImageFilter.UnsharpMask(1.6, 55, 2))
if resto:
    a, b = (float(q) / 100 * 1040 for q in resto[0].split('-')); k = np.clip((np.arange(1040) - a) / (b - a), 0, 1); k = 1 - k * k * (3 - 2 * k)
    im = Image.fromarray((np.asarray(im) * k[:, None, None] + np.array([8, 9, 11]) * (1 - k[:, None, None])).astype('uint8'))
im.save(sal)
