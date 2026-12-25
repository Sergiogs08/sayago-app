"""Cabeza de MakeHuman (CC0) sobre el atleta: cuello fundido, pelo corto degradado, cejas e iris.
uso: 5e-cabeza.py atleta.npz base.npz salida.npz"""
import sys, bpy, numpy as np
from scipy import sparse; from scipy.spatial import cKDTree
D = dict(np.load(sys.argv[1])); B = np.load(sys.argv[2]); s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
W = B['W0']; W = np.c_[W[:, 0], -W[:, 2], W[:, 1]]; Q = B['Q']; ojo0 = B['OJ_V'] > .5; BAJA = .012
def malla(v, q):
    u, i = np.unique(q, return_inverse=True); return v[u], i.reshape(-1, 4), u
def sub(v, q, n):
    m = bpy.data.meshes.new('m'); m.from_pydata(v.tolist(), [], q.tolist()); o = bpy.data.objects.new('o', m); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('s', 'SUBSURF'); d.levels = d.render_levels = n; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    p = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', p); t = np.empty(len(e.loops), int); e.loops.foreach_get('vertex_index', t); t = t.reshape(-1, 4); return p.reshape(-1, 3), np.r_[t[:, [0, 1, 2]], t[:, [0, 2, 3]]]
def ady(n, f): a = sparse.coo_matrix((np.ones(3 * len(f)), (f.ravel(), np.roll(f, 1, 1).ravel())), (n, n)).tocsr(); a = ((a + a.T) > 0).astype(float); return sparse.diags(1 / np.maximum(np.asarray(a.sum(1)).ravel(), 1)) @ a
def normal(p, f): q = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); N = np.stack([sum(np.bincount(f[:, i], q[:, e], len(p)) for i in range(3)) for e in range(3)], 1); return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
bpy.ops.wm.read_factory_settings(use_empty=True)
med = np.median(np.linalg.norm(W[Q[:, 0]] - W[Q[:, 1]], axis=1)[(W[Q[:, 0], 2] > 1.6)]); print('lado de malla', med)
# altura sobre el corte del cuello: baja por delante hacia la clavícula y sube hacia el trapecio
incl = lambda p: p[..., 2] + .30 * np.clip(-(p[..., 1] + .02), -.05, .05) - .55 * np.clip(np.hypot(p[..., 0], p[..., 1] + .02) - .062, 0, 1)
qc = Q[(incl(W[Q]) > 1.436 + BAJA).all(1) & (np.abs(W[Q][:, :, 0]) < .125).all(1) & ~ojo0[Q].any(1)]; qo = Q[ojo0[Q].all(1)]
cv, cq, _ = malla(W, qc); cv, cf = sub(cv, cq, 2 if med < .004 else 3); ov, oq, _ = malla(W, qo); ov, of = sub(ov, oq, 2)
cv[:, 2] -= BAJA; ov[:, 2] -= BAJA
# nariz algo más corta
pn = cv[np.argmin(cv[:, 1])]; w = np.exp(-(((cv - pn) / [.017, .022, .026]) ** 2).sum(1)); cv[:, 1] += .0045 * w; cv[:, 2] += .0022 * w; print('nariz', pn, 'cabeza', cv.max(0), cv.min(0), 'ojos', ov.mean(0), ov.max(0), ov.min(0))
x, y, z = cv.T; cen = np.array([0, -.035]); fi = np.degrees(np.arctan2(np.abs(x), -(y - cen[1])))  # 0 de frente, 180 nuca
top = z.max(); linea = np.interp(fi, [0, 22, 40, 52, 60, 66, 71, 80, 86, 93, 104, 116, 128, 142, 160, 180], top - np.array([.046, .045, .049, .058, .072, .098, .128, .130, .106, .092, .092, .104, .142, .166, .178, .180]))
r = np.random.default_rng(3)
def ruido(p, e, sem=0):
    q = p * e + sem * 17.3; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); h = lambda a: ((np.sin((a * [127.1, 311.7, 74.7]).sum(1)) * 43758.5453) % 1); o = 0
    for k in range(8): c = np.array([k & 1, k >> 1 & 1, k >> 2 & 1]); o = o + h(i + c) * np.prod(np.where(c, t, 1 - t), 1)
    return o
borde = linea + (ruido(cv, 420) - .5) * .006; pelo = s(-.003, .005, z - borde)
A = ady(len(cv), cf); N = normal(cv, cf)
largo = .0006 + .0085 * s(.058, .012, (top - z) + .035 * s(.03, .10, y + .06) * 0) * s(-.002, .022, z - linea) + .0022 * s(.115, .06, top - z)
# mechones: se peinan hacia delante y un poco a un lado
u = x * 1.0 + y * .25; g = np.c_[u * 900, (y * 90 + z * 60), z * 200]; mech = ruido(np.c_[u * 330, y * 46, z * 70], 1) * .6 + ruido(np.c_[u * 760, y * 90, z * 150], 1, 2) * .4
lado = s(.03, .07, top - z); corto = ruido(np.c_[np.degrees(np.arctan2(x, -(y + .035))) * 1.6, z * 260, z * 0], 1, 5); veta = mech * (1 - lado) + corto * lado
cv += N * (pelo * (largo + (veta - .5) * (.0030 * (1 - lado) + .0007 * lado)))[:, None]
# cejas: donde el hueso asoma sobre el ojo
oc = np.array([np.abs(ov[:, 0]).mean(), ov[:, 1].min(), (ov[:, 2].max() + ov[:, 2].min()) / 2]); ax = np.abs(cv[:, 0]); d = ax - oc[0]
cj = oc[2] + .0190 + .16 * np.clip(d, -.02, .008) - .0042 * np.where(d > .008, ((d - .008) / .013) ** 2, 0); gr = np.interp(d, [-.0185, -.0165, -.010, .008, .020, .025], [0, .0032, .0042, .0034, .0014, 0]); ceja = s(1.15, .55, np.abs(cv[:, 2] - cj) / np.maximum(gr, 1e-5)) * (cv[:, 1] < oc[1] + .035) * (gr > 0)
cv += N * (ceja * (.0009 + .0011 * (ruido(np.c_[ax * 520 + cv[:, 2] * 500, cv[:, 2] * 160, 0 * ax], 1, 7) - .5)))[:, None]
# el cuello se funde con el del atleta
b0 = D['v'].astype(float); comp = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(len(D['f']) * 2), (D['f'][:, [0, 1]].T.ravel(), D['f'][:, [1, 2]].T.ravel())), (len(b0),) * 2))[1]; cue = np.flatnonzero((comp == comp[0]) & (b0[:, 2] > 1.36) & (b0[:, 2] < 1.53) & (np.hypot(b0[:, 0], b0[:, 1] + .02) < .17)); 
AB = ady(len(b0), D['f']); sv = s(1.400, 1.440, b0[:, 2]) * s(.13, .08, np.hypot(b0[:, 0], b0[:, 1] + .02))
for _ in range(70): b0 += (AB @ b0 - b0) * (.9 * sv)[:, None]
arb = cKDTree(b0[cue]); NB = normal(b0, D['f'])
zf = incl(cv); m = np.flatnonzero(zf < 1.505); w = 1 - s(1.456, 1.502, zf[m]); hunde = .0005 * s(1.462, 1.444, zf[m]); pp = cv[m].copy()
for _ in range(8):
    dd, i = arb.query(pp, k=12); k = 1 / (dd + .002) ** 2; k /= k.sum(1, keepdims=True); pb = (b0[cue][i] * k[..., None]).sum(1); nb = (NB[cue][i] * k[..., None]).sum(1); nb /= np.linalg.norm(nb, axis=1, keepdims=True); pp += nb * ((pb - pp) * nb).sum(1)[:, None]
cv[m] += (pp - nb * hunde[:, None] - cv[m]) * w[:, None]
for _ in range(10): q = A @ cv; ww = np.zeros(len(cv)); ww[m] = np.sin(np.pi * np.clip(w, 0, 1)) ** .5 * .5 * (w < .97); cv += (q - cv) * ww[:, None]
# el cuerpo se queda del cuello para abajo
zb = incl(b0); ar2 = cKDTree(cv); lej, cer = ar2.query(b0); tapa = (zf[cer] > 1.4555) & (b0[:, 2] > 1.38) & ((lej < .02) | (b0[:, 2] > 1.47)); fuera = (comp != comp[0]) | tapa | (b0[:, 2] > 1.50); fb = D['f'][~fuera[D['f']].any(1)]
usa = np.unique(fb); re = -np.ones(len(b0), int); re[usa] = np.arange(len(usa)); nb_, nc_ = len(usa), len(cv); piel = (.92 + .16 * (ruido(cv, 900) - .5))
sombra = s(.018, .006, np.abs(cv[:, 2] - (oc[2] - .072)) * 0 + 1)
tc = 1 - .86 * np.maximum(pelo * (.72 + .28 * s(.0, .02, cv[:, 2] - linea)), ceja * .9)
# iris y pupila
ax = np.abs(ov[:, 0]); eo = np.array([(ax.max() + ax.min()) / 2, 0, (ov[:, 2].max() + ov[:, 2].min()) / 2]); rr = np.hypot(ax - eo[0], ov[:, 2] - eo[2] ); fre = ov[:, 1] < np.median(ov[:, 1]); iris = s(.0063, .0056, rr) * fre; pup = s(.0026, .0021, rr) * fre; to = 1.0 - .62 * iris - .34 * pup + .10 * iris * (1 - pup) * s(.0056, .003, rr)
V = np.r_[b0[usa], cv, ov]; F = np.r_[re[fb], cf + nb_, of + nb_ + nc_]; no = len(ov); sal = dict(v=V.astype('f4'), f=F.astype('i4'), pa=D['pa'], tinte=np.r_[np.ones(nb_), tc, to].astype('f4'), ojo=np.r_[np.zeros(nb_ + nc_), np.ones(no)].astype('f4'), pelo=np.r_[np.zeros(nb_), np.maximum(pelo, ceja * .8), np.zeros(no)].astype('f4'))
for k in ('id', 'id2', 'mez', 'ten', 'brazo', 'vientre'): sal[k] = np.r_[D[k][usa], np.zeros(nc_ + no, D[k].dtype)]
sal['tela'] = np.r_[D['tela'][usa], np.full(nc_ + no, D['tela'].min())].astype('f4'); np.savez(sys.argv[3], **sal); print('vértices', nb_, nc_, no)
