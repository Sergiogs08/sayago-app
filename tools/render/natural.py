"""Un cuerpo de persona, no de escultura: la envoltura inflada (pecho en globo, cuello de columna, piernas arqueadas) cede hacia la anatomía de MakeHuman (CC0, varón joven musculado).
La forma de MakeHuman se lleva a nuestra postura hueso a hueso, así que articulaciones, posturas y aparatos no cambian de sitio."""
import numpy as np
from scipy import sparse
RECETA = [('macrodetails/caucasian-male-young', 1), ('macrodetails/universal-male-young-maxmuscle-averageweight', .8), ('macrodetails/universal-male-young-maxmuscle-minweight', .2),
          ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions', .8), ('stomach/stomach-tone-incr', .8), ('torso/torso-vshape-incr', .35), ('torso/torso-muscle-dorsi-incr', .5), ('torso/torso-muscle-pectoral-incr', .3),
          ('armslegs/l-upperarm-shoulder-muscle-incr', .5), ('armslegs/r-upperarm-shoulder-muscle-incr', .5), ('armslegs/l-upperarm-muscle-incr', .5), ('armslegs/r-upperarm-muscle-incr', .5), ('armslegs/l-lowerarm-muscle-incr', .3), ('armslegs/r-lowerarm-muscle-incr', .3)]
def forma(V, datos):
    V = V.copy()
    for n, k in RECETA:
        for l in open(f'{datos}/targets/{n}.target'):
            a = l.split()
            if len(a) == 4 and l[0] != '#': V[int(a[0])] += k * np.array([float(x) for x in a[1:]])
    return V
def encaja(X, P, w):
    """semejanza (giro, escala, sitio) que mejor lleva X a P con pesos w"""
    w = w / w.sum(); a, b = w @ X, w @ P; A, B = X - a, P - b; U, D, Vt = np.linalg.svd((A * w[:, None]).T @ B); d = np.sign(np.linalg.det(U @ Vt)); R = (U * [1, 1, d]) @ Vt; e = (D * [1, 1, d]).sum() / (w @ (A ** 2).sum(1)); return R, e, a, b
def lleva(X, P, W):
    q = np.zeros_like(P)
    for b in range(W.shape[1]):
        w = W[:, b]
        if w.max() < .3: q += w[:, None] * P; continue
        R, e, a, c = encaja(X, P, w ** 1.5); q += w[:, None] * (e * (X - a) @ R + c)
    return q
def vecinos(n, f):
    a = sparse.coo_matrix((np.ones(3 * len(f)), (f.ravel(), np.roll(f, 1, 1).ravel())), (n, n)).tocsr(); a = ((a + a.T) > 0).astype(float); return sparse.diags(1 / np.maximum(np.asarray(a.sum(1)).ravel(), 1)) @ a
def natural(P, f, W, X, HU):
    """P con la forma de X mezclada por zonas. La cara, el pelo, las manos y los pies no se tocan"""
    W = W.copy(); ix = {h: i for i, h in enumerate(HU)}
    for l in 'LR':  # clavícula y punta del hombro mueven muy poca piel: no dan para encajar solas
        for h in ('clav.', 'homb.'): W[:, ix['esp3']] += W[:, ix[h + l]]; W[:, ix[h + l]] = 0
    # los vértices repetidos por la costura del atlas tienen que moverse juntos
    k = np.unique(np.round(P * 2000).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); n = k.max() + 1; A = vecinos(n, k[f]); cu = np.maximum(np.bincount(k, minlength=n), 1); junta = lambda x: np.stack([np.bincount(k, x[:, c], n) / cu for c in range(3)], 1)
    d = junta(lleva(X, P, W) - P)
    for _ in range(10): d = .5 * d + .5 * (A @ d)
    CUANTO = {'pelvis': .36, 'esp1': .46, 'esp2': .58, 'esp3': .62, 'bra1': .5, 'bra2': .5, 'ant1': .5, 'ant2': .45, 'mus1': .55, 'mus2': .6, 'pie1': .55, 'cuello': .5}
    s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); q = junta(P)
    a = sum(junta(np.repeat(W[:, i:i + 1], 3, 1))[:, 0] * CUANTO.get(h.split('.')[0], 0) for h, i in ix.items()); a *= 1 - s(6.75, 7.2, q[:, 1] + .35 * np.clip(-q[:, 2], 0, 1)); a *= s(-7.3, -6.6, q[:, 1])
    pe = s(3.2, 3.9, q[:, 1]) * s(6.4, 5.7, q[:, 1]) * s(.3, .9, q[:, 2]) * s(2.5, 1.9, np.abs(q[:, 0])); a = a + (.86 - a) * pe * (a > .3)  # el pecho es lo que más se había inflado
    for _ in range(12): a = .5 * a + .5 * (A @ a)
    return P + (d * a[:, None])[k]
