"""Quita rótulos mal formados de una foto generada: busca lo claro dentro de cada zona (lo oscuro, con umbral negativo) y lo rellena con lo de alrededor.
   python tools/foto/borra.py original.png salida.png x,y,ancho,alto[,umbral] ..."""
import sys
import cv2
import numpy as np
im = cv2.imread(sys.argv[1]); m = np.zeros(im.shape[:2], np.uint8)
for z in sys.argv[3:]:
    x, y, w, h, *u = map(int, z.split(',')); g = cv2.cvtColor(im[y:y + h, x:x + w], cv2.COLOR_BGR2GRAY)
    fondo = cv2.medianBlur(g, 31).astype(int); k = u[0] if u else 14; m[y:y + h, x:x + w] |= ((g - fondo > k) if k > 0 else (fondo - g > -k)).astype(np.uint8) * 255
m = cv2.dilate(m, np.ones((5, 5), np.uint8)); sal = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA)
r = np.random.default_rng(1).normal(0, 2.2, im.shape[:2])[..., None]; sal = np.where(m[..., None] > 0, np.clip(sal + r, 0, 255), sal).astype(np.uint8)  # el mismo grano que el resto
cv2.imwrite(sys.argv[2], sal)
