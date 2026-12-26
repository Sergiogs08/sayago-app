"""Barba, cejas y sienes hebra a hebra para el retrato: nacen donde la textura del entrenador ya es más oscura que la piel de alrededor. uso: vello.py AQ -> AQ/vello.npy"""
import sys, os, json, struct, numpy as np, cv2
AQ = sys.argv[1]; b = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../public/maniqui/atleta16.bin'), 'rb').read(); n = struct.unpack('<I', b[:4])[0]; C = json.loads(b[4:4 + n]); o = 4 + n; nv = C['v']; r = {}
for k, t, c in (('pos', '<i2', 4), ('peso', 'u1', 8), ('trato', 'u1', 4), ('dato', 'i1', 4), ('uv', '<u2', 2)): r[k] = np.frombuffer(b, t, nv * c, o).reshape(nv, c); o += r[k].nbytes
f = np.frombuffer(b, '<u2', C['t'] * 3, o).reshape(-1, 3).astype(int); uv = r['uv'] / 65535; P = r['pos'][:, :3] * C['escala'] / 32767; f = f[(r['trato'][:, 2] < 30)[f].all(1)]; print('alto', P[f].max((0, 1)), 'suelo', C['suelo'])
top = P[f][..., 1].max(); f = f[P[f][..., 1].min(1) > top - 2.6]; A, B, D = P[f[:, 0]], P[f[:, 1]], P[f[:, 2]]; N = np.cross(B - A, D - A); ar = np.linalg.norm(N, axis=1); N /= ar[:, None] + 1e-9
im = cv2.imread(AQ + '/tex/c4.png').astype('f4').mean(2); H, W = im.shape; ra = np.random.default_rng(4); M = 900000; t = ra.choice(len(f), M, p=ar / ar.sum()); a, c = ra.random((2, M)); m = a + c > 1; a[m], c[m] = 1 - a[m], 1 - c[m]
mz = lambda X, Y, Z: X[t] * (1 - a - c)[:, None] + Y[t] * a[:, None] + Z[t] * c[:, None]; p = mz(A, B, D); u = mz(uv[f[:, 0]], uv[f[:, 1]], uv[f[:, 2]]); g = N[t]; L = cv2.GaussianBlur(im, (0, 0), 3)[np.clip((u[:, 1] * H).astype(int), 0, H - 1), np.clip((u[:, 0] * W).astype(int), 0, W - 1)]
np.savez(AQ + '/vello_puntos.npz', p=p, g=g, L=L); y = p[:, 1] - top; print('claro', np.percentile(L, [5, 25, 50, 75, 95]))
fr = p[:, 2] > 0; img = np.full((520, 400), 255, 'u1')
for q, l in zip(p[fr], L[fr]): img[min(519, int((top - q[1]) * 200)), int(np.clip(200 + q[0] * 200, 0, 399))] = l
cv2.imwrite(AQ + '/vello_ver.png', img)
X, Y = np.abs(p[:, 0]), (top - p[:, 1]); lis = lambda a, b, v: np.clip((v - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b - a), 0, 1)); osc = np.clip(1 - L / 148, 0, 1); azar = ra.random(len(p))
boca = (np.abs(X) / .47) ** 2 + ((Y - 1.735) / .10) ** 2 < 1; nariz = (X < .24) & (Y < 1.42)
BAR = (Y > 1.36) & (Y < 2.32) & (p[:, 2] > -.05) & ~boca & ~nariz & (azar < .085 * lis(.10, .42, osc) * (1 - lis(2.12, 2.3, Y)))
CEJ = (X > .13) & (X < .60) & (Y > .72) & (Y < .93) & (p[:, 2] > .2) & (L < 112) & (azar < .30 * lis(.22, .42, osc))
ali = (P[r['trato'][:, 2] == 120]); SIE = (X > .60) & (Y > .42) & (Y < 1.12) & (p[:, 2] < .42) & (azar < .16 * (1 - lis(.62, 1.10, Y))) & (np.abs(g[:, 0]) > .35)
def tan(d, n): d = d - (d * n).sum(1)[:, None] * n; return d / (np.linalg.norm(d, axis=1)[:, None] + 1e-6)
sal, rad = [], []
for K, d, lar, gor, alza, NP in ((BAR, lambda q: np.c_[q[:, 0] * .5, -np.ones(len(q)), .25 * np.ones(len(q))], (.020, .046), 42, .42, 8), (CEJ, lambda q: np.c_[np.sign(q[:, 0]) * lis(.12, .3, np.abs(q[:, 0])), 1.1 - 2.2 * lis(.12, .50, np.abs(q[:, 0])), 0 * q[:, 0]], (.045, .085), 44, .16, 8), (SIE, lambda q: np.c_[0 * q[:, 0], -np.ones(len(q)), -.35 * np.ones(len(q))], (.014, .030), 40, .35, 8)):
    q, n_ = p[K], g[K]; k = len(q); print(k); e = tan(d(q) + ra.normal(0, .22, (k, 3)), n_); l = ra.uniform(*lar, k)[:, None]; s = np.linspace(0, 1, NP)[None, :, None]; cu = alza * s * (1 - .55 * s)
    sal.append(q[:, None] - n_[:, None] * .002 + (e[:, None] * s + n_[:, None] * cu) * l[:, None]); rad.append(gor * 1e-6 * ra.uniform(.75, 1.15, k))
np.savez(AQ + '/vello.npz', h=np.concatenate(sal).astype('f4'), r=np.concatenate(rad).astype('f4'), t=np.concatenate([np.full(len(s), i) for i, s in enumerate(sal)]))
