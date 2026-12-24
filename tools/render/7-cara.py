"""Dibuja cejas, ojos y labios (las mismas fórmulas que src/maniqui/motor.ts) para la estatua. uso: cara.py salida.png"""
import sys, numpy as np
from PIL import Image
N = 2048; X0, X1, Y0, Y1 = -.7, .7, 6.9, 8.3; s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
x, y = np.meshgrid(X0 + (np.arange(N) + .5) / N * (X1 - X0), Y1 - (np.arange(N) + .5) / N * (Y1 - Y0)); C = np.zeros((N, N, 3)); A = np.zeros((N, N)); w = .003
def pon(col, k):
    global C, A
    k = np.clip(k, 0, 1); a = k + A * (1 - k); C = np.where(a[..., None] > 1e-6, (np.asarray(col) * k[..., None] + C * (A * (1 - k))[..., None]) / np.maximum(a, 1e-6)[..., None], C); A = a
ax = np.abs(x); ex, ey = ax - .32, y - 7.722; t = ex / .122; k = np.maximum(0, 1 - t * t); up, lo = .058 * k, -.044 * k
b = (ax - .11) / .43; yb = 7.945 + .035 * np.sin(np.clip(b, 0, 1) * 2.3); gb = .034 * s(-.06, .18, b) * (1 - .72 * s(.45, 1.02, b)); pon((.11, .072, .045), .86 * (1 - s(gb - w, gb + w + .008, np.abs(y - yb))) * (b > -.06) * (b < 1.03))
ojo = (np.abs(t) < 1) * s(-w, w, up - ey) * s(-w, w, ey - lo); d = np.hypot(ex, ey - .006); g = np.ones((N, N, 3)) * (.60, .56, .51); pon((.60, .56, .51), ojo); pon((.075, .038, .018), ojo * (1 - s(.050 - w, .050 + w, d))); pon((.004, .004, .004), ojo * (1 - s(.022 - w, .022 + w, d))); pon((.02, .012, .008), ojo * .5 * (1 - s(0, .035, up - ey))); pon((.9, .9, .9), ojo * (1 - s(.009, .014, np.hypot(ax - .302, y - 7.742))))
pon((.025, .014, .008), .9 * (np.abs(t) < 1.04) * (1 - s(.006, .011, np.abs(ey - up - .003)))); pon((.20, .13, .09), .4 * (np.abs(t) < 1) * (1 - s(.003, .007, np.abs(ey - lo + .002))))
lx, ly = ax / .255, y - 7.135; u = np.maximum(0, 1 - lx * lx); sup = (.052 + .018 * s(0, .16, lx) * (1 - s(.16, .5, lx))) * u; inf = -.085 * u * (.55 + .45 * u); pon((.44, .20, .14), .5 * s(-.012, .012, sup - ly) * s(-.014, .014, ly - inf) * (lx < 1))
srgb = np.where(C < .0031308, C * 12.92, 1.055 * np.maximum(C, 1e-9) ** (1 / 2.4) - .055); Image.fromarray(np.dstack([srgb, A]).clip(0, 1).__mul__(255).round().astype('u1'), 'RGBA').save(sys.argv[1])
