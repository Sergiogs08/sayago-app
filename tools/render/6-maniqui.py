"""Maniquí articulado: la piel de piel.py movida por el esqueleto de MakeHuman.
uso: vivo2.py piel.npz base.npz carpeta_salida triangulos"""
import sys, json, os, gzip, numpy as np, fast_simplification as fs
from scipy import sparse; from scipy.spatial import cKDTree; from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from fibras import coordenadas
D = np.load(sys.argv[1]); B = np.load(sys.argv[2]); SAL = sys.argv[3]; NT = int(sys.argv[4]); s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
UW = coordenadas(D['v'], D['id'].astype(int), [str(x) for x in D['pa']])
V, RT, W0, P, Q, HU = B['V'], B['RT'], B['W0'], B['P'], B['Q'], [str(x) for x in B['huesos']]; J = json.loads(str(B['juntas'])); CAB = json.loads(str(B['cabezas'])); H = lambda *b: sum(P[:, i] for i, n in enumerate(HU) if n.split('.')[0] in b)
def normales(v, f):
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); N = np.stack([sum(np.bincount(f[:, i], n[:, e], len(v)) for i in range(3)) for e in range(3)], 1); return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def ady(n, f): a = sparse.coo_matrix((np.ones(3 * len(f)), (f.ravel(), np.roll(f, 1, 1).ravel())), (n, n)).tocsr(); a = ((a + a.T) > 0).astype(float); return sparse.diags(1 / np.maximum(np.asarray(a.sum(1)).ravel(), 1)) @ a
T_ = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]; NW = normales(W0, T_); mano = H('mano')
v0 = D['v'].astype(float); S0 = np.c_[v0[:, 0], v0[:, 2], -v0[:, 1]]; F0 = D['f'].astype(int); N0 = normales(S0, F0)
muy = W0[(mano > .4) & (mano < .6), 1].mean(); quita = (np.abs(S0[:, 0]) > .2) & (S0[:, 1] < muy + .010); F0 = F0[~quita[F0].any(1)]
# piel, cara y pies, y pelo se simplifican por separado, con más detalle donde se mira
nc, co = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(2 * len(F0)), (np.r_[F0[:, 0], F0[:, 1]], np.r_[F0[:, 1], F0[:, 2]])), (len(S0),) * 2)); cf = co[F0[:, 0]]; cu = np.bincount(cf); area = np.bincount(cf, np.linalg.norm(np.cross(S0[F0[:, 1]] - S0[F0[:, 0]], S0[F0[:, 2]] - S0[F0[:, 0]]), axis=1)); gran = area.argmax()
NVV = normales(V, T_); sal = []; tot = 0; alt = np.bincount(cf, S0[F0[:, 0], 1]) / cu; esp = np.bincount(cf, D['pelo'][F0[:, 0]] > .97) / cu; den = np.where(np.arange(len(area)) == gran, 1., np.where((alt > 1.4) & (esp < .5), np.where(area < .003, 9., 6.), 2.6)) * area; den = NT * den / den.sum()
aw = H('bra1', 'bra2', 'ant1', 'ant2', 'mano'); lj = H('ant1', 'ant2', 'mano')
def agranda(p):
    """cabeza y pies se agrandan antes de simplificar, para que les toquen más triángulos"""
    p = p.copy(); y = p[:, 1].copy(); c = 1 + 1.7 * s(1.47, 1.55, y); p[:, 0] *= c; p[:, 2] *= c; p[:, 1] = np.where(y > 1.47, 1.47 + (y - 1.47) * c, y); e = 1 + 0 * y; cx = np.sign(p[:, 0]) * .1; m = y < .12; p[m, 0] = (cx + (p[:, 0] - cx) * e)[m]; p[m, 2] *= e[m]; p[m, 1] = (.12 - (.12 - y) * e)[m]; return p
def encoge(q, sg):
    yy = np.linspace(-.02, 1.8, 40001); py = agranda(np.c_[yy * 0, yy, yy * 0])[:, 1]; y = np.interp(q[:, 1], py, yy); q = q.copy(); q[:, 1] = y; e = 1 + 0 * y; m = y < .12; cx = sg * .1; q[m, 0] = (cx + (q[:, 0] - cx) / e)[m]; q[m, 2] /= e[m]; c = 1 + 1.7 * s(1.47, 1.55, y); q[:, 0] /= c; q[:, 2] /= c; return q
def pesos(q, n, arb, su):
    """media de los vértices cercanos de MakeHuman que miran hacia el mismo lado; brazo y tronco no se mezclan"""
    x = np.abs(q[:, 0]); d, i = arb.query(q, k=36, workers=4); w = np.exp(-(d / (np.maximum(d[:, :1], .006) + .010)) ** 2) * np.clip((n[:, None] * NW[su[i]]).sum(2) + .25, .02, 1) ** 2 + 1e-12; w /= w.sum(1, keepdims=True); return su[i], w
SU = [np.flatnonzero(m & (B['OJ_V'] < .5)) for m in (aw > .30, aw < .60, aw > -1)]; AR = [cKDTree(W0[i]) for i in SU]
for k in np.unique(cf):
    g = F0[cf == k]
    if len(g) < 12: continue
    u, inv = np.unique(g, return_inverse=True); g = inv.reshape(-1, 3); p = S0[u]; nt = int(max(40, den[k])); pa_ = agranda(p) if k == gran else p
    q, g2 = fs.simplify(pa_.astype('f4'), g.astype('i4'), target_count=nt, agg=2) if nt < len(g) * .95 else (pa_, g); q = q.astype(float); d, i = cKDTree(pa_).query(q, k=5, workers=4); w = 1 / (d + 6e-4) ** 2; w /= w.sum(1, keepdims=True); q = encoge(q, np.sign(p[i[:, 0], 0])) if k == gran else q; i = u[i]; mz = lambda x, i=i, w=w: (x[i] * w).sum(1)
    n = (N0[i] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; ide = D['id'][i[:, 0]]; pel = mz(D['pelo'].astype(float)); A2 = ady(len(q), g2); br = mz(D['brazo'].astype(float)); arr = s(1.275, 1.315, q[:, 1]); br = np.where(q[:, 1] > 1.29, s(.185, .215, np.abs(q[:, 0])), br)
    for _ in range(3): br = .5 * br + .5 * (A2 @ br)
    mezcla = np.c_[br * (1 - arr), (1 - br) * (1 - arr), arr]; W_ = [pesos(q, n, a, u__) for a, u__ in zip(AR, SU)]; PP = sum(np.einsum('nk,nkj->nj', w, P[j]) * m_[:, None] for (j, w), m_ in zip(W_, mezcla.T)); cab_ = s(1.46, 1.50, q[:, 1])[:, None]
    if k != gran and q[:, 1].mean() > 1.4: cab_ = np.maximum(cab_, s(1.44, 1.47, q[:, 1])[:, None])
    # el giro del brazo se reparte de hombro a codo, y el del antebrazo de codo a muñeca: sin estrangulamientos
    for l_ in 'LR':
        for b1, b2, z1, z0 in (('bra1.', 'bra2.', 1.385, 1.17), ('ant1.', 'ant2.', 1.09, .90)): i1, i2 = HU.index(b1 + l_), HU.index(b2 + l_); su_ = PP[:, i1] + PP[:, i2]; fr = np.clip((z1 - q[:, 1]) / (z1 - z0), 0, 1); PP[:, i1], PP[:, i2] = su_ * (1 - fr), su_ * fr
    u_ = np.zeros((1, len(HU))); u_[0, HU.index('cuello')] = 1; PP = PP * (1 - cab_) + u_ * cab_
    for _ in range(4): PP = .4 * PP + .6 * (A2 @ PP)
    re = sum((np.einsum('nk,nkef,nkf->ne', w, RT[j], q[:, None] - W0[j]) * 10 + np.einsum('nk,nke->ne', w, V[j])) * m_[:, None] for (j, w), m_ in zip(W_, mezcla.T)); de = re - q * 10
    dl = de.copy()
    for _ in range(1): dl = .4 * dl + .6 * (A2 @ dl)
    re = q * 10 + dl; nr = sum(np.einsum('nk,nkef,nf->ne', w, RT[j], n) * m_[:, None] for (j, w), m_ in zip(W_, mezcla.T)); nr /= np.linalg.norm(nr, axis=1, keepdims=True) + 1e-9
    if k == gran:  # el antebrazo acaba justo sobre el puño
        mu_ = (np.abs(q[:, 0]) > .2) & (q[:, 1] < muy + .085); iq = np.flatnonzero(mu_); d, i4 = cKDTree(V).query(re[iq], k=8); w4 = 1 / (d + .01) ** 2; w4 /= w4.sum(1, keepdims=True); pu = (V[i4] * w4[..., None]).sum(1); nu = (NVV[i4] * w4[..., None]).sum(1); nu /= np.linalg.norm(nu, axis=1, keepdims=True); x4 = 1 - s(muy + .018, muy + .080, q[iq, 1]); re[iq] += nu * (((pu - re[iq]) * nu).sum(1) * x4 + x4 * (.012 - .075 * (1 - s(muy + .010, muy + .024, q[iq, 1]))))[:, None]; nr[iq] = nr[iq] * (1 - x4)[:, None] + nu * x4[:, None]; nr[iq] /= np.linalg.norm(nr[iq], axis=1, keepdims=True)
    if k == gran: np.savez(SAL + '/dep.npz', q=q, re=re, g=g2, PP=PP, br=br, hu=HU)
    # la fibra solo se promedia entre puntos del mismo músculo
    wm = w * (D['id'][i] == ide[:, None]); wm /= wm.sum(1, keepdims=True); uw = (UW[i] * wm[..., None]).sum(1)
    sal.append(dict(uw=uw, v=re, n=nr, P=PP, f=g2 + tot, tela=np.where(br > .5, -40, np.clip(np.minimum(q[:, 1] - (.7345 + .02 * s(0, .16, np.abs(q[:, 0]))), 1.0005 - q[:, 1]) * 1000, -40, 40)) if k == gran else np.full(len(q), -40.), id2=D['id2'][i[:, 0]], mez=D['mez'][i[:, 0]], cuello=np.zeros(len(q)), id=ide, pelo=pel, ten=mz(D['ten'].astype(float)))); tot += len(q)
print('piel', tot, sum(len(x['f']) for x in sal), 'partes', len(sal))
def oclusion(v, f, n, alc, N=48):
    e = rs.EmbreeScene(); TriangleMesh(e, v[f].astype('f4')); r = np.random.default_rng(1); o = np.zeros(len(v))
    for _ in range(N): d = r.standard_normal(v.shape); d /= np.linalg.norm(d, axis=1, keepdims=True); d = d * .999 + n; d /= np.linalg.norm(d, axis=1, keepdims=True); o += np.clip(e.run((v + n * alc * .03).astype('f4'), d.astype('f4'), dists=np.full(len(v), alc, 'f4'), query='DISTANCE') / alc, 0, 1)
    return o / N
NV = normales(V, T_); sel = (mano[T_] > .12).all(1); u, inv = np.unique(T_[sel], return_inverse=True); enc = np.clip((.55 - mano[u]) / .4, 0, 1)[:, None]; a = V[u] - NV[u] * .045 * enc; g = inv.reshape(-1, 3)
q, g2 = fs.simplify(a.astype('f4'), g.astype('i4'), target_count=min(len(g) - 1, 15000), agg=2); i = u[cKDTree(a).query(q)[1]]; sal.append(dict(uw=np.zeros((len(q), 2)), v=q.astype(float), n=NV[i], P=P[i], f=g2 + tot, tela=np.full(len(q), -40.), id2=np.zeros(len(q), int), mez=np.zeros(len(q)), cuello=np.zeros(len(q)), id=np.zeros(len(q), int), pelo=np.zeros(len(q)), ten=np.zeros(len(q)))); tot += len(q); print('puños', len(g), len(g2))
v, n, P2, tela, ide, pelo, ten = (np.concatenate([x[k] for x in sal]) for k in ('v', 'n', 'P', 'tela', 'id', 'pelo', 'ten')); uw = np.concatenate([x['uw'] for x in sal]); id2, mez, cue = (np.concatenate([x[k] for x in sal]) for k in ('id2', 'mez', 'cuello')); f = np.concatenate([x['f'] for x in sal]); brazo = H('bra1', 'bra2', 'ant1', 'ant2')
# sombra propia sin contar los brazos sobre el tronco, que se mueven
esb = P2[:, [i for i, k in enumerate(HU) if k.split('.')[0] in ('bra1', 'bra2', 'ant1', 'ant2', 'mano')]].sum(1); fb = (esb[f] > .5).all(1); ao = np.where(esb > .5, oclusion(v, f[fb], n, .35), oclusion(v, f[~fb], n, .35)); fino = np.where(esb > .5, oclusion(v, f[fb], n, .09, 32), oclusion(v, f[~fb], n, .09, 32)); ao = np.clip(ao, 0, 1) * .5 + np.clip(fino, 0, 1) * .5; ax = np.abs(v[:, 0]); ao = np.maximum(ao, .74 * np.exp(-(((ax - 2.05) / 1.0) ** 2 + ((v[:, 1] - 4.45) / 1.45) ** 2) ** 2));  AF = ady(len(v), f)
for _ in range(3): ao = .5 * ao + .5 * (AF @ ao)
top = np.argsort(-P2, 1)[:, :4]; pq = np.take_along_axis(P2, top, 1); pq /= pq.sum(1, keepdims=True); pq = np.round(pq * 255).astype(int); pq[:, 0] += 255 - pq.sum(1); esc = np.abs(v).max(); jt = lambda b: np.round(J[CAB[b]], 4).tolist()
cab = dict(v=len(v), t=len(f), ancho=4 if len(v) > 65535 else 2, escala=float(esc), suelo=float(V[:, 1].min()), huesos=HU, juntas={**{k: jt(b) for k, b in dict(pelvis='root', esp1='spine05', esp2='spine03', esp3='spine01', cuello='neck01').items()}, **{f'{k}.{l}': jt(f'{b}.{l}') for l in 'LR' for k, b in dict(clav='clavicle', homb='shoulder01', bra1='upperarm01', bra2='upperarm02', ant1='lowerarm01', ant2='lowerarm02', mano='wrist', mus1='upperleg01', mus2='upperleg02', pie1='lowerleg01', pie='foot', dedos='toe2-1').items()}, **{f'{k}.{l}': np.round(J[f'{k}.{l}'], 4).tolist() for l in 'LR' for k in ('agarre', 'eje')}})
h = json.dumps(cab, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 8)
# trato: sombra, tela (128 = dobladillo), pelo, parte; la parte vecina va en pos.w y su mezcla en la normal
bl = [np.c_[np.round(v / esc * 32767), id2].astype('<i2'), np.c_[top, pq].astype('u1'), np.c_[np.round(np.clip(ao, 0, 1) * 255), np.round(128 + np.clip(tela, -40, 40) * 3.1).clip(0, 255), pelo * 255, ide].astype('u1'), np.c_[np.round(n * 127), np.round(mez * 127)].astype('i1'), np.round(np.clip(uw, -.999, .999) * 32767).astype('<i2'), f.astype('<u4' if len(v) > 65535 else '<u2')]
bi = len(h).to_bytes(4, 'little') + h + b''.join(b.tobytes() for b in bl); open(SAL + '/atleta.bin', 'wb').write(bi); open(SAL + '/atleta.sgz', 'wb').write(gzip.compress(bi, 9, mtime=0)); print('malla', len(v), len(f), len(bi) // 1024, os.path.getsize(SAL + '/atleta.sgz') // 1024, 'KB')
