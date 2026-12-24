"""Escultura de cuerpo entero a partir del modelo por piezas: volumen, cierre de huecos, hipertrofia, superficie continua, surcos, fibra y reparto por músculo.
uso: cuerpo.py cuerpo.glb salida.npz [voxel_mm]"""
import sys, time, numpy as np, bpy
from scipy import ndimage as nd, sparse
from scipy.spatial import cKDTree
from skimage import measure
ent, sal = sys.argv[1:3]; h = float(sys.argv[3]) / 1000 if len(sys.argv) > 3 else .0026
t0 = time.time(); dec = lambda *a: print(f'{time.time()-t0:5.1f}s', *a, flush=True)
# mismo orden que MUSCULOS en src/dominio/tipos.ts: el índice + 1 es el identificador de la máscara
MUS = 'pecho_superior pecho_medio dorsal trapecio_medio trapecio_superior lumbar manguito deltoides_anterior deltoides_lateral deltoides_posterior biceps braquial triceps antebrazo abdomen oblicuos serrato gluteo_mayor gluteo_medio cuadriceps isquios aductores gemelos soleo tibial'.split()
CRECE = dict(pecho_medio=9, pecho_superior=9, deltoides_anterior=9, deltoides_lateral=14, deltoides_posterior=9, biceps=10, triceps=10, braquial=5, dorsal=14, trapecio_superior=12, trapecio_medio=5, lumbar=5, manguito=4, serrato=2.5, oblicuos=1.5, abdomen=3.5, antebrazo=4, cuadriceps=8, gluteo_mayor=9, gluteo_medio=6, isquios=7, aductores=5, gemelos=7, soleo=3, tibial=3, _manos=1.5, _tendon=2, _musculo=1, _hueso=1)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ent)
CU = 1.452  # por aquí se rompe el cuello, como en un torso antiguo
lo = np.array([-.50, -.24, -.03]); hi = np.array([.50, .16, CU + .06]); N = np.ceil((hi - lo) / h).astype(int); mm = h * 1000; dec('volumen', N, N.prod() / 1e6, 'M')
def muestras(o):
    me = o.data; me.calc_loop_triangles(); M = np.array(o.matrix_world); v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    t = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', t); t = v[t.reshape(-1, 3)]; t = t[t[:, :, 2].min(1) < CU + .09]
    if not len(t): return np.zeros((0, 3))
    k = np.clip(np.ceil(np.linalg.norm(t - np.roll(t, 1, 1), axis=2).max(1) / (h * .8)).astype(int), 1, 60); P = []
    for n in np.unique(k):
        q = t[k == n]; a, b = np.meshgrid(np.arange(n + 1), np.arange(n + 1)); m = a + b <= n; a, b = a[m] / n, b[m] / n
        P.append((q[:, None, 0] * (1 - a - b)[None, :, None] + q[:, None, 1] * a[None, :, None] + q[:, None, 2] * b[None, :, None]).reshape(-1, 3))
    return np.concatenate(P)
capas, gr = {}, {}
for o in bpy.data.objects:
    if o.type != 'MESH' or o.name in ('_craneo', '_cara') or 'cosph' in o.name: continue
    capas.setdefault(CRECE.get(o.name, 0), []).append(muestras(o))
    m = np.array(o.matrix_world); k = len(o.data.vertices); p = np.empty(k * 3, np.float32); o.data.vertices.foreach_get('co', p); p = p.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]; q = np.zeros((k, 3), np.float32)
    if '_FIBRA' in o.data.attributes: b = np.empty(k * 3, np.float32); o.data.attributes['_FIBRA'].data.foreach_get('vector', b); q = b.reshape(-1, 3)
    gr[o.name] = (p, q)
edt = lambda b: nd.distance_transform_edt(b, sampling=mm).astype(np.float32)
d = None
for cr, ps in sorted(capas.items()):
    p = np.concatenate(ps); g = np.ones(N, bool); i = np.floor((p - lo) / h).astype(int); i = i[((i >= 0) & (i < N)).all(1)]; g[i[:, 0], i[:, 1], i[:, 2]] = False
    q = edt(g); q -= cr; d = q if d is None else np.minimum(d, q, out=d); del q, g
dec('distancias')
ej = [lo[i] + (np.arange(N[i]) + .5) * h for i in range(3)]; X, Y, Z = np.meshgrid(*ej, indexing='ij', sparse=True)
tubo = (np.sqrt((X / 1.0) ** 2 + ((Y - (-.032 + (Z - 1.40) * .16)) / 1.12) ** 2) - .053) * 1000 + np.clip(1.405 - Z, 0, 1) * 2500; d = np.minimum(d, tubo.astype(np.float32)); del tubo
def cerrar(d, R):
    et, _ = nd.label(d > R); fuera = et == et[0, 0, d.shape[2] // 2]; del et
    a = edt(~fuera); a -= R; b = edt(fuera); np.negative(b, out=b); b -= R; return np.where(fuera, b, a)
phi = cerrar(d, 8.); dec('cierre')
kz = int((1.36 - lo[2]) / h); z = lo[2] + (np.arange(kz, N[2]) + .5) * h
cu = cerrar(d[:, :, kz:], 30.) - np.clip((1.440 - z) / .045, 0, 1).astype(np.float32) * 30; phi[:, :, kz:] = np.maximum(phi[:, :, kz:], cu); del cu
# pelvis: la lámina deja pozos entre los aductores; ahí el cierre es más amplio, con transición suave
ka, kb = int((.72 - lo[2]) / h), int((1.00 - lo[2]) / h); z = lo[2] + (np.arange(ka, kb) + .5) * h; pe = np.clip(np.maximum((.815 - z) / .05, (z - .93) / .05), 0, 1)
cu = cerrar(d[:, :, ka:kb], 24.) - pe.astype(np.float32) * 26 - (np.clip((np.abs(X) - .07) / .05, 0, 1) * 26).astype(np.float32); phi[:, :, ka:kb] = np.maximum(phi[:, :, ka:kb], cu); del cu, d; dec('zonas')
g = lambda a, s: nd.gaussian_filter(a, s / mm, truncate=3)
f1, f2, f3 = g(phi, 4.1), g(phi, 11), g(phi, 6.5); fi = f1 + .95 * (f3 - f2); del f1, f3
# rotura del cuello: plano inclinado y áspero
r = np.random.default_rng(4); ru = nd.gaussian_filter(r.standard_normal(N[:2]), 9 / mm); ru = ru / ru.std() * 3 + nd.gaussian_filter(r.standard_normal(N[:2]), 3 / mm) * 3
corte = ((CU + Y * -.30 + X * .16 - .012 - Z + np.maximum(np.abs(X) - .055, 0) * 5) * 1000 + ru[:, :, None]).astype(np.float32); fi = np.minimum(fi, corte); del corte
fi[:, :, :2] = -5; fi[:, :, -2:] = -5
et, _ = nd.label(fi > 0); fi[(et > 0) & (et != np.bincount(et[et > 0]).argmax())] = -1; del et
v, c, _, _ = measure.marching_cubes(fi, 0.); hu = nd.map_coordinates(f2, v.T, order=1); v = ((v + .5) * h + lo).astype(np.float32); f = c[:, ::-1]; n = len(v); del phi, f2, fi; dec('malla', n)
# ——— reparto por músculo, fibra y surcos ———
nom = sorted(gr); d1 = np.full(n, 9., np.float32); d2 = d1.copy(); et = np.zeros(n, np.int16); Q = np.zeros((n, 3), np.float32)
for i, k in enumerate(nom):
    P, q = gr[k]; dd, ix = cKDTree(P).query(v, k=10, workers=-1, distance_upper_bound=.05); dd = dd.astype(np.float32); m = dd[:, 0]; w = m < d1; d2 = np.where(w, d1, np.minimum(d2, m)); d1 = np.where(w, m, d1); et[w] = i
    ok = ix[w] < len(P); p = np.where(ok, 1 / (dd[w] ** 2 + 9e-6), 0); p /= p.sum(1, keepdims=True) + 1e-9; Q[w] = (q[np.minimum(ix[w], len(P) - 1)] * p[..., None]).sum(1)
i = np.concatenate([f[:, 0], f[:, 1], f[:, 2]]); j = np.concatenate([f[:, 1], f[:, 2], f[:, 0]]); A = sparse.coo_matrix((np.ones(len(i), np.float32), (i, j)), (n, n)).tocsr(); A = A + A.T
nor = lambda M: sparse.diags(1 / np.maximum(np.asarray(M.sum(1)).ravel(), 1e-6)) @ M; G = nor(A)
def suave(a, k, M=None):
    M = G if M is None else M
    for _ in range(k): a = .4 * a + .6 * (M @ a)
    return a.astype(np.float32)
# cada músculo, una sola mancha limpia: voto por vecindad y fuera las islas
for _ in range(3):
    U = np.stack([suave((et == q).astype(np.float32), 8) for q in range(len(nom))]); et = U.argmax(0).astype(np.int16)
U.partition(len(nom) - 2, axis=0); del U
co = A.tocoo()
mi = et[co.row] == et[co.col]; B = sparse.coo_matrix((co.data * mi, (co.row, co.col)), (n, n)).tocsr(); nc, cc = sparse.csgraph.connected_components(B, directed=False); tam = np.bincount(cc)
isla = tam[cc] < 900; dec('islas', isla.sum())
if isla.any(): et[isla] = et[~isla][cKDTree(v[~isla]).query(v[isla], workers=-1)[1]]
mi = et[co.row] == et[co.col]; B = nor(sparse.coo_matrix((co.data * mi, (co.row, co.col)), (n, n)).tocsr()); Q = suave(Q, 14, B)
pm = np.isin(et, [nom.index('pecho_medio'), nom.index('pecho_superior')]); Q[pm, 2] *= .12
# distancia de cada punto al borde de su músculo, sobre la superficie
bor = np.zeros(n, bool); bor[co.row[~mi]] = True; db = np.full(n, 40., np.float32)
for q in range(len(nom)):
    m = et == q; b = m & bor
    if b.any(): db[m] = np.minimum(cKDTree(v[b]).query(v[m], workers=-1, distance_upper_bound=.04)[0], .04) * 1000
db = suave(db, 12); idm = np.array([MUS.index(k) + 1 if k in MUS else 0 for k in nom])[et]
surco = np.exp(-(db / 3.6) ** 2) * np.where(idm > 0, 1, .4); surco = suave(surco.astype(np.float32), 14)
N_ = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); nn = np.zeros_like(v)
for a in range(3): np.add.at(nn, f[:, a], N_)
nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12; v2 = v - suave(nn, 4) * (surco * .0030)[:, None]
# antebrazos: el modelo trae las palmas al frente; se giran sobre su eje hasta mirar al muslo
for lado in (-1, 1):
    m = (v2[:, 0] * lado > .19) & (v2[:, 2] < 1.12); q = v2[m]; w = (q[:, 2] < .86) & (q[:, 2] > .82); mu = q[w].mean(0); w = (q[:, 2] < 1.10) & (q[:, 2] > 1.06); co_ = q[w].mean(0); e = mu - co_; L_ = np.linalg.norm(e); e /= L_
    t = np.clip(((q - co_) @ e) / L_, 0, 1); a = np.radians(78) * lado * t * t * (3 - 2 * t); r_ = q - co_; ca, sa = np.cos(a)[:, None], np.sin(a)[:, None]; v2[m] = co_ + r_ * ca + np.cross(np.broadcast_to(e, r_.shape), r_) * sa + e * ((r_ @ e)[:, None]) * (1 - ca)
# postura: caja más profunda, talle más fino y una torsión leve, para que no parezca una lámina
z = v2[:, 2]; ss = lambda a, b: np.clip((z - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((z - a) / (b - a), 0, 1))
v2[:, 1] = -.03 + (v2[:, 1] + .03) * (1 + .10 * ss(1.08, 1.28)); tr = np.clip((.20 - np.abs(v2[:, 0])) / .04, 0, 1); v2[:, 0] *= 1 + .055 * ss(1.08, 1.32); v2[:, 0] *= 1 - .075 * np.exp(-((z - 1.03) / .07) ** 2) * tr
an = np.radians(11) * ss(.86, 1.32) - np.radians(3); x, y = v2[:, 0].copy(), v2[:, 1] + .0; v2[:, 0] = x * np.cos(an) - y * np.sin(an); v2[:, 1] = x * np.sin(an) + y * np.cos(an)
v2[:, 2] += v2[:, 0] * .055 * ss(.95, 1.3); v2[:, 0] += .012 * np.sin(np.clip((z - .1) / 1.3, 0, 1) * np.pi)
np.savez(sal, v=v2, f=f, id=idm.astype(np.int16), borde=db, hueco=suave(hu, 6), surco=surco, fibra=Q, musculo=suave(((idm > 0) * np.clip((db - 2) / 6, 0, 1)).astype(np.float32), 6)); dec('listo', {k: int((idm == i + 1).sum()) for i, k in enumerate(MUS)})
