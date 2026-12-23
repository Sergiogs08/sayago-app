"""Convierte el modelo por piezas (tiras sueltas) en una escultura continua: volumen, cierre de huecos, hipertrofia, suavizado y extracción de superficie.
uso: esculpir.py cuerpo.glb salida.npz [voxel_mm]"""
import sys, time, numpy as np, bpy
from scipy import ndimage as nd
from skimage import measure
ent, sal = sys.argv[1:3]; h = float(sys.argv[3]) / 1000 if len(sys.argv) > 3 else .002
t0 = time.time(); dec = lambda *a: print(f'{time.time()-t0:5.1f}s', *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ent)
# milímetros que crece cada grupo (culturista natural, no anatomía de lámina)
CRECE = dict(pecho_medio=9, pecho_superior=9, deltoides_anterior=9, deltoides_lateral=12, deltoides_posterior=9, biceps=11, triceps=11, braquial=5, dorsal=9, trapecio_superior=10, serrato=2.5, oblicuos=1.5, abdomen=3.5, antebrazo=5, cuadriceps=8)
Z0, Z1 = .90, 1.62  # de la cadera al cuello
lo = np.array([-.37, -.22, Z0 - .02]); hi = np.array([.37, .11, Z1 + .02]); N = np.ceil((hi - lo) / h).astype(int); dec('volumen', N, N.prod() / 1e6, 'M')
def muestras(o):
    me = o.data; me.calc_loop_triangles(); M = np.array(o.matrix_world)
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', v); v = v.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    t = np.empty(len(me.loop_triangles) * 3, int); me.loop_triangles.foreach_get('vertices', t); t = v[t.reshape(-1, 3)]
    t = t[(t[:, :, 2].max(1) > Z0 - .03) & (t[:, :, 2].min(1) < Z1 + .03)]
    if not len(t): return t.reshape(-1, 3)
    lado = np.linalg.norm(t - np.roll(t, 1, 1), axis=2).max(1); k = np.clip(np.ceil(lado / (h * .8)).astype(int), 1, 60); P = []
    for n in np.unique(k):
        q = t[k == n]; a, b = np.meshgrid(np.arange(n + 1), np.arange(n + 1)); m = a + b <= n; a, b = a[m] / n, b[m] / n
        P.append((q[:, None, 0] * (1 - a - b)[None, :, None] + q[:, None, 1] * a[None, :, None] + q[:, None, 2] * b[None, :, None]).reshape(-1, 3))
    return np.concatenate(P)
capas = {}
for o in bpy.data.objects:
    if o.type != 'MESH' or 'cosph' in o.name: continue
    if o.name in ('_craneo', '_cara', '_manos', '_tendon'): continue
    p = muestras(o); capas.setdefault(o.name, []).append(p)
capas = {k: np.concatenate(v) for k, v in capas.items() if sum(map(len, v))}
dec('piezas', {k: len(v) for k, v in capas.items()})
def dist(p):
    g = np.ones(N, bool); i = np.floor((p - lo) / h).astype(int); i = i[((i >= 0) & (i < N)).all(1)]; g[i[:, 0], i[:, 1], i[:, 2]] = False
    return nd.distance_transform_edt(g, sampling=h * 1000).astype(np.float32)
# una distancia por nivel de crecimiento; el pecho aparte, para la costura del oro
pec = [k for k in capas if k.startswith('pecho')]; d0p = dist(np.concatenate([capas[k] for k in pec])); dp = d0p - 9; dec('pecho')
niveles = {}
for k in capas:
    if k not in pec: niveles.setdefault(CRECE.get(k, 0), []).append(k)
from concurrent.futures import ThreadPoolExecutor
def capa(c): return c, dist(np.concatenate([capas[k] for k in niveles[c]]))
dr = d0r = None
with ThreadPoolExecutor(2) as ex:
    for cr, d in ex.map(capa, sorted(niveles)):
        d0r = d.copy() if d0r is None else np.minimum(d0r, d, out=d0r); d -= cr; dr = d if dr is None else np.minimum(dr, d, out=dr)
dec('resto', niveles)
d = np.minimum(dp, dr)
# columna del cuello: la lámina no trae laringe y dejaría un pozo entre los esternocleidomastoideos
ej = [lo[i] + (np.arange(N[i]) + .5) * h for i in range(3)]; X, Y, Z = np.meshgrid(*ej, indexing='ij', sparse=True)
tubo = (np.sqrt(X ** 2 + (Y - (-.047 + (Z - 1.40) * .16)) ** 2) - .043) * 1000 + np.clip(1.405 - Z, 0, 1) * 2500
d = np.minimum(d, tubo.astype(np.float32)); del tubo
mm = h * 1000; edt = lambda b: nd.distance_transform_edt(b, sampling=mm).astype(np.float32)
def cerrar(d, R):
    """Cierre morfológico de radio R (mm): rellena lo que una bola de ese radio no alcanza desde fuera. Devuelve distancia con signo (dentro > 0)."""
    et, _ = nd.label(d > R); fuera = et == et[0, 0, d.shape[2] // 2]; del et
    a = edt(~fuera); a -= R; b = edt(fuera); np.negative(b, out=b); b -= R
    return np.where(fuera, b, a)
phi = cerrar(d, 8.); dec('cierre')
# Cuello y clavícula: cierre más amplio, con transición suave hacia el pecho
kz = int((1.36 - lo[2]) / h); z = lo[2] + (np.arange(kz, N[2]) + .5) * h
cu = cerrar(d[:, :, kz:], 30.) - np.clip((1.440 - z) / .045, 0, 1).astype(np.float32) * 30
phi[:, :, kz:] = np.maximum(phi[:, :, kz:], cu); del cu, d; dec('cuello')
sig = 1 / (h * 1000)
g = lambda a, mmm: nd.gaussian_filter(a, mmm * sig, truncate=3)
f1, f2, f3 = g(phi, 4.1), g(phi, 11), g(phi, 6.5); dec('filtros')
co = np.clip(d0r - d0p, -16, 16); costura = g(co, 7.5); xs = (lo[0] + (np.arange(N[0]) + .5) * h) * 1000; costura -= (16 * np.exp(-(xs / 4.2) ** 2)).astype(np.float32)[:, None, None]; oro = np.clip(costura / 5 + .3, 0, 1)
fi = (f1 + .95 * (f3 - f2)) * (1 - oro) + (f3 * .72 + f1 * .28 + .3 * (f3 - f2)) * oro
fi[:, :, -2:] = -5; fi[:, :, :2] = -5; fi[:, -2:] = -5
v, c, nn, _ = measure.marching_cubes(fi, 0.); dec('malla', len(v), len(c))
muestra = lambda g: nd.map_coordinates(g, v.T, order=1)
from scipy import sparse
def alisar(a, n):
    i = np.concatenate([c[:, 0], c[:, 1], c[:, 2]]); j = np.concatenate([c[:, 1], c[:, 2], c[:, 0]]); A = sparse.coo_matrix((np.ones(len(i), np.float32), (i, j)), (len(v),) * 2).tocsr(); A = A + A.T; gr = np.asarray(A.sum(1)).ravel()
    for _ in range(n): a = .4 * a + .6 * (A @ a) / gr
    return a
cs = alisar(muestra(costura).astype(np.float32), 25); hu = alisar(muestra(f2).astype(np.float32), 6)
np.savez(sal, v=(v + .5) * h + lo, f=c[:, ::-1], costura=cs, hueco=hu); dec('listo')
