"""La estatua de portada toma las proporciones de persona que natural.py da al maniquí: lo que cambia cada punto del maniquí vuelve a la postura de la estatua y se lleva a la escultura, que conserva todo su relieve.
Antes: CAMBIO=cambio.npz 10-piel-real.py … (guarda el maniquí antes y después).   uso: 11-estatua-natural.py cabeza.npz base.npz cambio.npz salida.npz"""
import sys, numpy as np
from scipy import sparse; from scipy.spatial import cKDTree
AC, BA, CA, SAL = sys.argv[1:5]; s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
B, K, D = np.load(BA), np.load(CA), dict(np.load(AC)); V0, RT, X = B['V0'], B['RT'], B['X']; mv = K['mv']; HU = [str(x) for x in B['huesos']]; PE = B['P']
print('vértices', len(V0), mv.max() + 1, len(mv)); a, l = K['antes'], K['luego']; of = np.median(V0[mv] - a, 0); d = np.linalg.norm(V0[mv] - a - of, axis=1); print('origen', of.round(3), 'separación', np.percentile(d, [50, 90, 99]).round(3))
ir = np.transpose(RT, (0, 2, 1))[mv]; p = X[mv] + np.einsum('nij,nj->ni', ir, a + of - V0[mv]) / 10; dp = np.einsum('nij,nj->ni', ir, l - a) / 10; print('cambio mm', np.percentile(np.linalg.norm(dp, axis=1), [50, 90, 99]).round(4) * 1000)
def nor(v, f): n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); N = np.stack([sum(np.bincount(f[:, i], n[:, e], len(v)) for i in range(3)) for e in range(3)], 1); return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
Q = B['Q']; T = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]; pb = X.copy(); pb[mv] = p; nb = nor(pb, T); db = np.zeros_like(X); db[mv] = dp
v = D['v'].astype(float); f = D['f'].astype(int); S0 = np.c_[v[:, 0], v[:, 2], -v[:, 1]]; N0 = nor(S0, f); di, i = cKDTree(pb).query(S0, k=12, workers=-1); print('a la escultura mm', (np.percentile(di[:, 0], [50, 90, 99]) * 1000).round(1))
# el brazo pegado al costado no contagia al torso: solo cuentan los vecinos que miran hacia el mismo lado
c = np.clip((nb[i] * N0[:, None]).sum(2), 0, 1) ** 2 + 1e-4; w = c / (di + .004) ** 2; w /= w.sum(1, keepdims=True); q = (db[i] * w[..., None]).sum(1)
E = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); A = sparse.coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (len(v),) * 2).tocsr(); A = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
for _ in range(60): q = .5 * q + .5 * (A @ q)
S1 = S0 + q; D['v'] = np.c_[S1[:, 0], -S1[:, 2], S1[:, 1]].astype('f4'); np.savez(SAL, **D); print('hecho', np.percentile(np.linalg.norm(q, axis=1) * 1000, [50, 90, 99]).round(1))
