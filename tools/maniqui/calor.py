"""Calor de cada músculo en el maniquí: 0 en su borde y 255 en el centro del vientre, un byte por vértice. Con eso el músculo arde por dentro en vez de verse pintado.
uso: calor.py atleta.bin piel-m.webp calor.bin"""
import sys, json, numpy as np
from PIL import Image; from scipy.spatial import cKDTree; from scipy import sparse
b = open(sys.argv[1], 'rb').read(); n = int.from_bytes(b[:4], 'little'); C = json.loads(b[4:4 + n]); o = 4 + n; V, T = C['v'], C['t']
def lee(t, k):
    global o; a = np.frombuffer(b, t, V * k, o).reshape(V, k); o += a.nbytes; return a
P = lee(np.int16, 4)[:, :3] / 32767. * C['escala']; lee(np.uint8, 8); tr = lee(np.uint8, 4); lee(np.int8, 4); uv = lee(np.uint16, 2) / 65535.; f = np.frombuffer(b, np.uint32 if C['ancho'] == 4 else np.uint16, T * 3, o).reshape(-1, 3).astype(int)
M = np.asarray(Image.open(sys.argv[2]).convert('RGB'))[..., 0]; H, W = M.shape; ide = (M[np.clip((uv[:, 1] * H).astype(int), 0, H - 1), np.clip((uv[:, 0] * W).astype(int), 0, W - 1)] & 63).astype(int)
# los puntos repetidos en las costuras del atlas son el mismo sitio del cuerpo
_, ju = np.unique(np.round(P * 2000).astype(int), axis=0, return_inverse=True); ju = ju.ravel(); N = ju.max() + 1; Q = np.zeros((N, 3)); Q[ju] = P; voto = np.zeros((N, 64)); np.add.at(voto, (ju, ide), 1); el = voto.argmax(1); F = ju[f]
E = np.vstack([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = E[E[:, 0] != E[:, 1]]; A = sparse.coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (N, N)).tocsr(); A.data[:] = 1; A = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
bo = np.zeros(N, bool); bo[E[el[E[:, 0]] != el[E[:, 1]]].ravel()] = True; ca = np.zeros(N)
for k in range(1, 46):
    for s in (-1, 1):
        q = (el == k) & (np.sign(Q[:, 0] + 1e-9) == s); d = Q[q & bo]
        if len(d) < 3: continue
        x = cKDTree(d).query(Q[q])[0]; ca[q] = np.clip(x / max(np.percentile(x, 92), 1e-6), 0, 1)
for _ in range(3): ca = .45 * ca + .55 * (A @ ca)
ca = np.clip(ca / .92, 0, 1); (ca[ju] * 255).round().astype(np.uint8).tofile(sys.argv[3]); print(V, 'vértices', N, 'sitios', 'media', ca[el > 0].mean().round(2))
