"""El gemelo baja hacia el tendón sin escalón: por detrás, bajo los dos vientres, la malla hacía un surco y un segundo bulto. Se alisa el perfil a lo largo de la pierna y se conserva la separación entre las dos cabezas.
uso: gemelo.py entrada.npz salida.npz  (m1.npz de musculo.py, en cm)"""
import sys, numpy as np
E, S = sys.argv[1:3]; D = dict(np.load(E)); V = D['V'].astype(float); su = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
for lado in (-1, 1):
    k = np.flatnonzero((V[:, 0] * lado > 0) & (V[:, 1] > 9) & (V[:, 1] < 58)); P = V[k]; ys = np.arange(10, 58, 1.); ce = np.array([(lambda q: (q.max(0) + q.min(0)) / 2)(P[np.abs(P[:, 1] - y) < 1.4][:, [0, 2]]) for y in ys]); ce = np.stack([np.convolve(np.pad(c, 3, 'edge'), np.ones(7) / 7, 'valid') for c in ce.T], 1)
    c = np.stack([np.interp(P[:, 1], ys, ce[:, i]) for i in (0, 1)], 1); d = P[:, [0, 2]] - c; r = np.linalg.norm(d, axis=1); a = np.degrees(np.arctan2(d[:, 0] * lado, -d[:, 1]))
    da = (a[:, None] - a[None] + 180) % 360 - 180; dy = P[:, 1][:, None] - P[:, 1][None]; nu = lambda sy, sa: (lambda w: w @ r / w.sum(1))(np.exp(-dy ** 2 / 2 / sy ** 2 - da ** 2 / 2 / sa ** 2))
    w = su(105, 60, np.abs(a)) * su(18, 24, P[:, 1]) * su(47, 40, P[:, 1]); cae = 1 - .07 * np.exp(-((P[:, 1] - 28) / 4.) ** 2)
    r2 = r + w * (nu(4.2, 13) * cae - nu(.9, 9)); V[k[:, None], [0, 2]] = c + d * (r2 / r)[:, None]; print('gemelo', lado, 'mueve hasta %.2f cm' % np.abs(r2 - r).max())
D['V'] = V.astype(D['V'].dtype); np.savez(S, **D)
