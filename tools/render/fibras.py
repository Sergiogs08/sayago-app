"""Devuelve la anatomía a la escultura lisa: coordenada de fibra y surcos entre músculos vecinos, tomados del modelo original.
uso: fibras.py cuerpo.glb torso.npz salida.npz"""
import sys, numpy as np, bpy
from scipy.spatial import cKDTree
from scipy import sparse
ent, tor, sal = sys.argv[1:4]
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=ent)
D = np.load(tor); v, f = D['v'].astype(np.float32), D['f']; n = len(v)
UNE = {'pecho_superior': 'pecho_medio', '_hueso': '_otros', '_musculo': '_otros', 'manguito': '_otros', 'lumbar': '_otros'}
gr = {}
for o in bpy.data.objects:
    if o.type != 'MESH' or 'cosph' in o.name or o.name in ('_craneo', '_cara', '_manos', '_tendon'): continue
    m = np.array(o.matrix_world); k = len(o.data.vertices); p = np.empty(k * 3, np.float32); o.data.vertices.foreach_get('co', p); q = np.empty(k * 3, np.float32); o.data.attributes['_FIBRA'].data.foreach_get('vector', q)
    p = p.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]; q = q.reshape(-1, 3); s = (p[:, 2] > .86) & (p[:, 2] < 1.66)
    if s.any(): gr.setdefault(UNE.get(o.name, o.name), []).append((p[s], q[s], np.full(s.sum(), o.name == 'pecho_superior')))
nom = sorted(gr); d1 = np.full(n, 9., np.float32); d2 = d1.copy(); et = np.zeros(n, np.int16); Q = np.zeros((n, 3), np.float32); cl = np.zeros(n, np.float32)
for i, k in enumerate(nom):
    P, q, c = (np.concatenate([a[j] for a in gr[k]]) for j in range(3)); t = cKDTree(P); d, ix = t.query(v, k=10, workers=-1, distance_upper_bound=.05)
    d = d.astype(np.float32); m = d[:, 0]; g = m < d1; d2 = np.where(g, d1, np.minimum(d2, m)); d1 = np.where(g, m, d1); et[g] = i
    ok = ix[g] < len(P); w = np.where(ok, 1 / (d[g] ** 2 + 9e-6), 0); w /= w.sum(1, keepdims=True) + 1e-9; j = np.minimum(ix[g], len(P) - 1); Q[g] = (q[j] * w[..., None]).sum(1); cl[g] = (c[j] * w).sum(1)
i = np.concatenate([f[:, 0], f[:, 1], f[:, 2]]); j = np.concatenate([f[:, 1], f[:, 2], f[:, 0]]); A = sparse.coo_matrix((np.ones(len(i), np.float32), (i, j)), (n, n)).tocsr(); A = A + A.T
G = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
def suave(a, k):
    for _ in range(k): a = .4 * a + .6 * (G @ a)
    return a
# la fibra solo se alisa dentro de su músculo
c = A.tocoo(); mismo = et[c.row] == et[c.col]; B = sparse.coo_matrix((c.data * mismo, (c.row, c.col)), (n, n)).tocsr(); B = sparse.diags(1 / np.maximum(np.asarray(B.sum(1)).ravel(), 1e-6)) @ B
for _ in range(14): Q = .4 * Q + .6 * (B @ Q)
pe = et == nom.index('pecho_medio'); Q[pe, 2] *= .12  # en el pecho manda el abanico visto de frente
otro = nom.index('_otros'); sep = suave((d2 - d1) * 1000, 34); surco = np.exp(-(sep / 4.6) ** 2) * np.where(et == otro, .35, 1); surco = suave(surco.astype(np.float32), 14)
clav = np.exp(-((suave(cl, 6) - .5) / .3) ** 2) * (et == nom.index('pecho_medio')); surco = np.maximum(surco, .45 * suave(clav.astype(np.float32), 6))
N = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); nn = np.zeros_like(v)
for a in range(3): np.add.at(nn, f[:, a], N)
nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12; nn = suave(nn, 4)
v2 = v - nn * (surco * .0032)[:, None]
np.savez(sal, v=v2, f=f, costura=D['costura'], hueco=D['hueco'], surco=surco, fibra=Q, musculo=suave(((et != otro) * np.clip((sep - 3.2) / 5, 0, 1)).astype(np.float32), 10)); print('fibras listas', nom)
