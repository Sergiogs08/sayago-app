"""Último repaso de la piel: quita grietas del antebrazo y de la palma, la raya del costado, y alisa el borde entre músculos.
uso: 5c-pulir.py piel.npz salida.npz"""
import sys, numpy as np
from scipy import sparse
D = dict(np.load(sys.argv[1])); v, f = D['v'].astype(float), D['f']; PA = D['pa']; s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
piel = D['pelo'] < .02; a = sparse.coo_matrix((np.ones(3 * len(f)), (f.ravel(), np.roll(f, 1, 1).ravel())), (len(v),) * 2).tocsr(); a = ((a + a.T) > 0).astype(float); a = (sparse.diags(1 / np.maximum(np.asarray(a.sum(1)).ravel(), 1)) @ a).tocsr()
x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]
def normales(v): n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); m = np.stack([sum(np.bincount(f[:, i], n[:, e], len(v)) for i in range(3)) for e in range(3)], 1); return m / (np.linalg.norm(m, axis=1, keepdims=True) + 1e-12)
# lo rugoso: donde la normal cambia mucho respecto a su media en unos milímetros
def rugoso(v, k=6):
    n = normales(v); m = n
    for _ in range(k): m = a @ m
    return 1 - np.linalg.norm(m, axis=1)
br = (D['brazo'] > .5) & (x > .17); ant = br * s(.80, .86, z) * (1 - s(1.10, 1.16, z)); palma = br * s(.745, .775, z) * (1 - s(.85, .89, z)); torso = (D['brazo'] < .5) * s(1.005, 1.02, z) * (1 - s(1.27, 1.31, z)) * s(.07, .10, x)
def aplana(v, w, n, fuerte=.6):
    q = np.flatnonzero(w > .001); vec = a[q]; w = w[q, None]
    for _ in range(n):
        for lam in (fuerte, -fuerte * 1.04): v[q] += lam * w * (vec @ v - v[q])
    return v
r0 = rugoso(v); print('rugoso antes', [round(float(np.percentile(r0[m > .5], 99)), 4) for m in (ant, palma, torso)])
v = aplana(v, np.maximum(ant, torso) * piel, 60)
for vuelta in range(4):  # y a fondo solo donde sigue rugoso
    r = rugoso(v); m = s(.02, .06, r) * np.maximum.reduce([ant, palma, torso]) * piel
    for _ in range(6): m = np.maximum(m, a @ m)
    q = np.flatnonzero(m > .01); vec = a[q]
    for _ in range(30): v[q] += (.7 * m[q, None]) * (vec @ v - v[q])
# en la mano, solo lo justo: los dedos son finos y al alisar se afilan
d_ = v - D['v']; dl = np.linalg.norm(d_, axis=1); mano = br & (z < .84); v[mano] = (D['v'] + d_ * np.minimum(1, .0016 / (dl + 1e-9))[:, None])[mano]; q = np.flatnonzero(mano & piel); vec = a[q]
for _ in range(12):
    for lam in (.5, -.52): v[q] += lam * (vec @ v - v[q])
# la raya del costado y la grieta del antebrazo se rehacen: la superficie más tersa que une sus bordes (biarmónica)
from scipy.sparse.linalg import spsolve
Lp = (a - sparse.identity(len(v), format='csr')).tocsr()
def crece(m, k):
    for _ in range(k): m = m | ((a @ m.astype(float)) > 0)
    return m
def rehace(v, m):
    q = np.flatnonzero(m); fil = np.flatnonzero(crece(m, 1)); A = Lp[fil]; Aq = A[:, q].tocsc(); r = v.copy(); r[q] = 0; v[q] = spsolve((Aq.T @ Aq + 1e-9 * sparse.identity(len(q))).tocsc(), -(Aq.T @ (A @ r))); return v
x, z = np.abs(v[:, 0]), v[:, 2]; n = normales(v); cos = (D['brazo'] < .5) & piel & (z > 1.006) & (z < 1.33) & (np.abs(n[:, 1]) > .35)
# dónde está la raya: el salto de la normal al cruzar una x fija
r = rugoso(v, 3); H = np.array([r[cos & (np.abs(x - q) < .001)].mean() for q in np.arange(.08, .15, .001)]); X0 = .08 + .001 * int(H.argmax()); print('raya en', round(X0, 3), 'fuerza', round(float(H.max() / np.median(H)), 2))
v = rehace(v, cos & (np.abs(x - X0) < .013))
fa = br & (z > .87) & (z < 1.06) & piel; v = rehace(v, crece(fa & (rugoso(v, 8) > .012), 7) & fa)
# el tobillo y la nuca, donde se juntaban la piel y los pies o la cabeza
x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; to = (z > .074) & (z < .135) & piel; v = aplana(v, s(.074, .084, z) * (1 - s(.125, .14, z)) * piel, 50); v = rehace(v, crece(to & (rugoso(v, 8) > .012), 6) & to)
nu = (z > 1.455) & (z < 1.556) & (y > -.035) & (x < .06) & (D['pelo'] < .8); v = rehace(v, crece(nu & (rugoso(v, 8) > .012), 6) & nu)
# motas: triángulos doblados
for vuelta in range(14):
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-15; nv = normales(v); m = nv
    for _ in range(4): m = a @ m
    m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-12; mal = np.zeros(len(v), bool); mal[f[(n * m[f[:, 0]]).sum(1) < (.35 if vuelta < 4 else .1)].ravel()] = True; mal &= piel & ((z > .88) & (z < 1.40) | (z > .074) & (z < .14) | nu | br & (z > .73) & (z < .89)) & (np.abs(D['tela']) > 1.5); print('motas', int(mal.sum()))
    if not mal.any(): break
    v = rehace(v, crece(mal, 2 + vuelta // 3) & piel)
r1 = rugoso(v); print('después', [round(float(np.percentile(r1[m_ > .5], 99)), 4) for m_ in (ant, palma, torso)], 'movido', round(float(np.linalg.norm(v - D['v'], axis=1).max() * 1000), 1), 'mm')
D['v'] = v.astype('f4')
# bordes: se difunde a qué músculo pertenece cada punto, unos 6 mm
O = np.zeros((len(v), len(PA) + 1), 'f4'); O[np.arange(len(v)), D['id'].astype(int)] = 1; u = np.flatnonzero(piel); af = a[u].astype('f4'); c0 = np.bincount(D['id'].astype(int), minlength=len(PA) + 1)
for _ in range(80): O[u] = af @ O
# los músculos pequeños no pueden perder sitio al alisar: cada uno conserva su superficie
pes = np.ones(len(PA) + 1, 'f4'); U = O[u]
for _ in range(40): c = np.bincount((U * pes).argmax(1), minlength=len(pes)); pes *= np.clip((np.bincount(D['id'][u].astype(int), minlength=len(pes)) + 5) / (c + 5), .5, 2) ** .25
O[u] = U * pes
e1 = O[u].argmax(1); m1 = O[u, e1]; O[u, e1] = -1; e2 = O[u].argmax(1); m2 = np.maximum(O[u, e2], 0); D['id'][u] = e1; D['id2'][u] = e2; D['mez'][u] = m2 / (m1 + m2)
c1 = np.bincount(D['id'].astype(int), minlength=len(PA) + 1); print([(str(PA[k - 1]), int(c0[k]), int(c1[k])) for k in range(1, len(PA) + 1) if c1[k] < c0[k] * .75])
np.savez(sys.argv[2], **D)
