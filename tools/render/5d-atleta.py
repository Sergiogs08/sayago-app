"""De modelo a culturista natural: da vientre a cada músculo, marca los surcos entre vecinos y sube el relieve que ya había.
uso: 5d-atleta.py pg.npz atleta.npz"""
import sys, numpy as np
from scipy import sparse; from scipy.sparse.csgraph import dijkstra
D = dict(np.load(sys.argv[1])); v, f, ide = D['v'].astype(float), D['f'], D['id'].astype(int); PA = [str(x) for x in D['pa']]; n = len(v)
# vientre en milímetros y a qué distancia del borde (mm) llega a su altura
M = dict(pec_clavicular=(6, 26), pec_esternal=(9, 34), pec_abdominal=(7, 26), delt_anterior=(7, 22), delt_lateral=(9, 24), delt_posterior=(8, 20), trap_ascendente=(6, 22), trap_transverso=(6, 20), trap_descendente=(9, 26), romboides=(5, 16), dorsal=(10, 40), redondo_mayor=(8, 14), infraespinoso=(8, 20), redondo_menor=(5, 10), erectores=(8, 18),
  biceps_larga=(8, 14), biceps_corta=(8, 14), braquial=(6, 12), braquiorradial=(6, 14), triceps_larga=(10, 18), triceps_lateral=(9, 14), triceps_medial=(5, 12), flexores=(5, 18), extensores=(5, 16), recto_abdominal=(2, 14), oblicuo=(2, 30), serrato=(3, 10), gluteo_mayor=(6, 36), gluteo_medio=(4, 20), tensor=(4, 16),
  recto_femoral=(9, 20), vasto_externo=(12, 26), vasto_interno=(12, 18), vasto_intermedio=(5, 14), biceps_femoral=(10, 18), semitendinoso=(8, 14), semimembranoso=(7, 14), aductor_largo=(5, 16), aductor_mayor=(6, 16), gracil=(3, 10), pectineo=(3, 12), gemelo_interno=(11, 20), gemelo_externo=(10, 18), soleo=(5, 14), tibial=(4, 12))
E = np.vstack([f[:, [0, 1]], f[:, [1, 2]], f[:, [2, 0]]]); L = np.linalg.norm(v[E[:, 0]] - v[E[:, 1]], axis=1) * 1000
A = sparse.coo_matrix((np.ones(2 * len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr(); A.data[:] = 1; A = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
def normal(p):
    q = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); N = np.stack([sum(np.bincount(f[:, i], q[:, e], n) for i in range(3)) for e in range(3)], 1); return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def alisa(x, k):
    for _ in range(k): x = A @ x
    return x
G = [('pec_',), ('delt_',), ('trap_', 'romboides'), ('biceps_larga', 'biceps_corta'), ('triceps_',), ('flexores', 'braquiorradial', 'extensores'), ('vasto_', 'recto_femoral'), ('biceps_femoral', 'semi'), ('aductor', 'gracil', 'pectineo'), ('gemelo_',), ('redondo_', 'infraespinoso'), ('gluteo_', 'tensor')]
gr = np.array([0] + [next((i + 1 for i, g in enumerate(G) if p.startswith(g)), 100 + k) for k, p in enumerate(PA)])[ide]  # músculos que en el espejo se leen como uno solo
corta = ide[E[:, 0]] != ide[E[:, 1]]; borde = np.unique(E[corta]); W = sparse.coo_matrix((np.r_[L, L], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (n, n)).tocsr()
d = dijkstra(W, directed=False, indices=borde, min_only=True, limit=60.); d[~np.isfinite(d)] = 60.
def lejosde(m, lim): d = dijkstra(W, directed=False, indices=np.unique(E[m]), min_only=True, limit=lim); d[~np.isfinite(d)] = lim; return d
sp = (ide[E[:, 0]] > 0) & (ide[E[:, 1]] > 0); otro = gr[E[:, 0]] != gr[E[:, 1]]; dg = lejosde(otro, 60.); ds, di = lejosde(corta & sp & otro, 30.), lejosde(corta & sp & ~otro, 30.)
alto = np.zeros(n); lejos = np.ones(n) * 20.
for k, p in enumerate(PA, 1): m = ide == k; alto[m], lejos[m] = M[p]
cup = lambda x: np.sqrt(np.clip(1 - (1 - np.clip(x, 0, 1)) ** 2, 0, 1)) ** 1.3
sube = alto * (.68 * cup(dg / (lejos * 1.35)) + .32 * cup(d / lejos))
# cada músculo tiene sus surcos: hondos en la espalda y el hombro, suaves en el muslo y el antebrazo
hondo = np.zeros(n)
for k, p in enumerate(PA, 1): hondo[ide == k] = dict(oblicuo=.3, serrato=.7, flexores=.5, extensores=.5, braquiorradial=.6, tibial=.5, soleo=.6, erectores=.7, dorsal=.8).get(p, 1.)
surco = -(1.15 * np.exp(-(ds / 3.4) ** 2) + .75 * np.exp(-(ds / 9) ** 2) + .55 * np.exp(-(di / 3.6) ** 2)) * alisa(hondo, 25)
z = v[:, 2]; tela = D['tela'] > 0; pie = 1 - np.clip((z - .10) / .06, 0, 1); cab = np.clip((z - 1.46) / .03, 0, 1); libre = (1 - pie) * (1 - cab) * (D['pelo'] < .3)
# bajo el pantalón se nota la forma, no el surco
surco[tela] *= .12; sube = alisa(sube, 90); desp = (sube + alisa(surco, 5)) * libre
# el relieve que ya tenía la escultura, más marcado
N = normal(v); v = v + (alisa(v, 6) - v) * libre[:, None]; fino = ((v - alisa(v, 90)) * N).sum(1) * 1000; fino = alisa(np.clip(fino, -3, 3), 14) * np.where(tela, .15, np.where(np.isin(ide, [PA.index('recto_abdominal') + 1, PA.index('serrato') + 1]), 1.25, .8)); desp += fino * libre
desp = alisa(desp, 4); N = normal(alisa(v, 25)); p = v + N * desp[:, None] / 1000
# cuello de quien entrena, y cintura
s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
cu = s(1.385, 1.43, z) * (1 - s(1.475, 1.53, z)) * s(.13, .07, np.abs(v[:, 0])); p[:, 0] *= 1 + .10 * cu
ci = np.exp(-((z - 1.03) / .075) ** 2) * (np.abs(v[:, 0]) < .19) * (D['brazo'] < .5); ci = alisa(ci, 20); p[:, 0] *= 1 - .035 * ci
D['vientre'] = np.where(alto > 0, alisa(cup(dg / (lejos * 1.35)), 30), 0).astype('f4')
# venas: cada una pasa por puntos (altura, ángulo alrededor del miembro; 0 delante, 90 fuera)
from scipy.spatial import cKDTree
rn = np.random.default_rng(7); N = normal(alisa(p, 4)); ven = np.zeros(n)
def vena(quien, puntos, alto, ancho, lado):
    w = np.flatnonzero(quien & (p[:, 0] * lado > 0)); q = p[w]; zz = np.arange(puntos[0][0], puntos[-1][0], -.0012); P = np.array(puntos); an = np.interp(-zz, -P[:, 0], P[:, 1]); k = np.arange(len(zz)); an = an + 5 * np.sin(k * .11 + rn.uniform(0, 6)) + 3.5 * np.sin(k * .27 + rn.uniform(0, 6)); L = []
    for z0, a in zip(zz, np.radians(an)):
        m = np.abs(q[:, 2] - z0) < .004; r = q[m]
        if len(r) < 8: continue
        c = r[:, :2].min(0) * .5 + r[:, :2].max(0) * .5; d = np.array([np.sin(a) * lado, -np.cos(a)]); e = r[:, :2] - c; e /= np.linalg.norm(e, axis=1, keepdims=True); L.append(r[np.argmax(e @ d)])
    L = np.array(L); g = np.exp(-np.linspace(-3, 3, 13) ** 2 / 2); g /= g.sum(); L = np.stack([np.convolve(np.pad(L[:, i], 6, 'edge'), g, 'valid') for i in range(3)], 1); fino = np.interp(np.arange(len(L)), [0, 14, len(L) - 18, len(L) - 1], [0, 1, 1, 0]); d, i = cKDTree(L).query(q); ven[w] = np.maximum(ven[w], alto * fino[i] * np.exp(-(d / ancho) ** 2))
br = D['brazo'] > .5; pi_ = (np.abs(p[:, 0]) > .02) & (z < .5) & ~br
for l in (1, -1):
    j = lambda a: [(h + rn.uniform(-.006, .006), t + rn.uniform(-7, 7)) for h, t in a]
    vena(br, j([(1.29, 28), (1.22, 24), (1.15, 30), (1.09, 42), (1.02, 62), (.95, 86), (.885, 104)]), 1.15, .0019, l); vena(br, j([(1.135, 32), (1.105, 4), (1.075, -24), (1.03, -30), (.97, -12), (.90, 4)]), 1.05, .0018, l)
    vena(br, j([(1.045, 55), (1.01, 34), (.965, 26), (.91, 32), (.875, 30)]), .85, .0015, l); vena(br, j([(1.0, -28), (.965, -46), (.92, -50), (.885, -38)]), .8, .0015, l); vena(br, j([(.985, 78), (.955, 58), (.92, 60)]), .7, .0014, l)
    vena(pi_, j([(.43, -78), (.36, -66), (.29, -56), (.21, -48), (.15, -40)]), .75, .0018, l); vena(pi_, j([(.36, -100), (.30, -84), (.25, -66)]), .6, .0015, l)
p += N * (alisa(ven, 1) * libre)[:, None] / 1000
# pantalón: cintura elástica, dobladillo y arrugas de tela tirante en la ingle y bajo el glúteo
ta = D['tela'].astype(float); ax = np.abs(p[:, 0]); mm = np.where(tela, np.minimum(ta if np.abs(ta).max() > 1.5 else ta * 1000, 60), 0); cin = s(.955, .962, z) * tela; dob = tela * (z < .80) * s(9, 7, mm) * s(0, 1.5, mm)
on = np.sin((z * 2 + ax * 1.1) * 170 + 2.2 * np.sin(ax * 34 + z * 21)) * .5 + np.sin((z * 1.4 - ax * 2.) * 118 + 1.7 * np.sin(z * 40)) * .5; arr = tela * np.exp(-((z - .80 - ax * .55) / .035) ** 2) * np.exp(-((ax - .085) / .07) ** 2) * (.4 + .6 * (np.abs(v[:, 1]) > .0))
p += N * (alisa(1.0 * cin + .7 * dob + .55 * arr * on * np.clip(.5 + np.sin(ax * 61 + z * 90) * .6 + np.sin(z * 53 - ax * 37) * .5, 0, 1.3), 3))[:, None] / 1000
print('sube de media', round(desp[ide > 0].mean(), 2), 'mm, máximo', round(desp.max(), 1)); D['v'] = p.astype('f4'); np.savez(sys.argv[2], **D)
