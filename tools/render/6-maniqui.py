"""Maniquí articulado: la malla de MakeHuman (CC0: axilas, puños y pies limpios, hecha para moverse) envuelta sobre la escultura, y el relieve fino
(venas, fibra, pelo, cara) horneado en un atlas: piel-u/v (pendientes), piel-f (fibra) y piel-t (tinte).
uso: 6-maniqui.py cabeza.npz base.npz carpeta_salida [lado del atlas]"""
import sys, json, os, gzip, numpy as np
from scipy import sparse; from scipy.sparse.linalg import splu; from scipy.spatial import cKDTree; from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'entrenador')); from fibras import coordenadas
D = np.load(sys.argv[1]); B = np.load(sys.argv[2]); SAL = sys.argv[3]; LA = int(sys.argv[4]) if len(sys.argv) > 4 else 2048; s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
UW = coordenadas(D['v'], D['id'].astype(int), [str(x) for x in D['pa']])
V, RT, W0, P, Q, HU = B['V0'], B['RT'], B['X'], B['P'], B['Q'], [str(x) for x in B['huesos']]; J = json.loads(str(B['juntas'])); CAB = json.loads(str(B['cabezas'])); H = lambda *b: sum(P[:, i] for i, n in enumerate(HU) if n.split('.')[0] in b); OJ = B['OJ_V'] > .5
def normales(v, f):
    n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); N = np.stack([sum(np.bincount(f[:, i], n[:, e], len(v)) for i in range(3)) for e in range(3)], 1); return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
def ady(n, f): a = sparse.coo_matrix((np.ones(3 * len(f)), (f.ravel(), np.roll(f, 1, 1).ravel())), (n, n)).tocsr(); a = ((a + a.T) > 0).astype(float); return sparse.diags(1 / np.maximum(np.asarray(a.sum(1)).ravel(), 1)) @ a
T_ = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]; mano = H('mano')
v0 = D['v'].astype(float); S0 = np.c_[v0[:, 0], v0[:, 2], -v0[:, 1]]; F0 = D['f'].astype(int); N0 = normales(S0, F0)
# vecino de cada punto y cuánto se mezcla con él: justo la mitad en la frontera, para que el límite salga liso
E_ = np.vstack([F0[:, [0, 1]], F0[:, [1, 2]], F0[:, [2, 0]]]); L_ = np.linalg.norm(S0[E_[:, 0]] - S0[E_[:, 1]], axis=1) + 1e-7; I_ = D['id'].astype(int); oj_ = D['ojo'] > .5; c_ = E_[I_[E_[:, 0]] != I_[E_[:, 1]]]; otro_ = np.zeros(len(S0), int); otro_[c_[:, 0]] = I_[c_[:, 1]]; otro_[c_[:, 1]] = I_[c_[:, 0]]
d_, _, src = sparse.csgraph.dijkstra(sparse.coo_matrix((np.r_[L_, L_], (np.r_[E_[:, 0], E_[:, 1]], np.r_[E_[:, 1], E_[:, 0]])), (len(S0),) * 2).tocsr(), directed=False, indices=np.unique(c_), min_only=True, limit=.02, return_predecessors=True)
hay = np.isfinite(d_) & (src >= 0); ID2 = I_.copy(); ID2[hay] = otro_[src[hay]]; ID2[ID2 == I_] = I_[ID2 == I_]; MEZ = np.where(hay, .5 * (1 - s(0, .006, np.where(hay, d_, 1))), 0)
# envolver: rayos hacia los dos lados de la piel; donde la escultura tiene el brazo pegado al costado no hay dato y se rellena con lo de alrededor
esc_ = rs.EmbreeScene(); TriangleMesh(esc_, S0[F0].astype('f4')); AT = ady(len(W0), T_)
def suave(x, k):
    for _ in range(k): x = .5 * x + .5 * (AT @ x)
    return x
def cerca(p, n, lim, acu=.35):
    """lo más cercano de la escultura siguiendo la normal, si mira hacia el mismo lado"""
    mejor = np.full(len(p), 9.); tri = np.full(len(p), -1); ba = np.zeros((len(p), 3))
    for sg in (1, -1):
        o = p - n * sg * .0004; h = esc_.run(o.astype('f4'), (n * sg).astype('f4'), dists=np.full(len(p), lim, 'f4'), output=1); ok = np.flatnonzero(h['primID'] >= 0); k = h['primID'][ok]; b = np.stack([1 - h['u'][ok] - h['v'][ok], h['u'][ok], h['v'][ok]], 1); nn = (N0[F0[k]] * b[..., None]).sum(1); g = (nn * n[ok]).sum(1) > acu; ok, k, b = ok[g], k[g], b[g]; d = np.abs(h['tfar'][ok] - .0004); m = d < mejor[ok]; ok, k, b, d = ok[m], k[m], b[m], d[m]; mejor[ok], tri[ok], ba[ok] = d, k, b
    return tri, ba, mejor
BAJA = .012; y0 = W0[:, 1].copy(); cara = s(1.485, 1.515, y0); p = W0.copy(); p[:, 1] -= BAJA * s(1.44, 1.49, y0); pies = 1 - s(.07, .135, y0); quieto = np.clip(mano * 1.6, 0, 1); q_ = suave(p, 25)
# el pezón de la malla es un pliegue muy apretado: se cambia por un parche liso, tenso desde su borde
def parche(c, r):
    m = np.linalg.norm(W0 - c, axis=1) < r; i = np.flatnonzero(m); K = (sparse.identity(len(W0)) - AT).tocsr()[i]; lu = splu(K[:, i].tocsc()); fu = K[:, np.flatnonzero(~m)]
    def tensa(x): x = x.copy(); x[i] = lu.solve(-(fu @ x[~m])); return x
    return tensa
La = np.zeros(len(p)); np.add.at(La, T_.ravel(), np.linalg.norm(W0[T_] - W0[np.roll(T_, 1, 1)], axis=2).ravel()); La /= np.maximum(np.bincount(T_.ravel(), minlength=len(p)), 1); La = suave(La, 6); PAR = []
for l_ in (1, -1): z_ = np.flatnonzero((y0 > 1.15) & (y0 < 1.36) & (W0[:, 0] * l_ > .04) & (W0[:, 0] * l_ < .16) & (W0[:, 2] > .03) & (H('bra1', 'bra2') < .3)); PAR.append(parche(W0[z_[np.argmin(La[z_])]], .036))
in_ = np.flatnonzero((np.abs(W0[:, 0]) < .004) & (y0 > .6)); PAR.append(parche(W0[in_[np.argmin(y0[in_])]], .040))
for g_ in PAR: q_ = g_(q_)
p = p + (q_ - p) * ((1 - cara) * (1 - pies) * (1 - quieto) * ~OJ)[:, None]
for lim, k, r in ((.060, 60, .5), (.050, 40, .5), (.035, 24, .5), (.030, 12, .4), (.020, 6, .3), (.010, 3, .2), (.006, 1, .1), (.005, 0, 0)):
    n = normales(p, T_); tri, ba, d = cerca(p, n, lim); w = (tri >= 0) & (d < np.where(cara > .5, .010, np.where(pies > .5, .006, 9))) & ~OJ; de = np.where(w[:, None], (S0[F0[tri]] * ba[..., None]).sum(1) - p, 0) * ((1 - quieto) * (1 - pies))[:, None]; w = w * 1.; q = suave(de, k) / np.maximum(suave(w, k), .08)[:, None] if k else de
    relle = suave(np.c_[de, w], 40); q = np.where((suave(w, max(k, 1)) > .08)[:, None], q, relle[:, :3] / np.maximum(relle[:, 3:], .02)); p = p + q * (1 - OJ)[:, None]
    if k > 20:
        for g_ in PAR: p = g_(p)
    if r: l = suave(p, 2) - p; n = normales(p, T_); l -= n * (l * n).sum(1)[:, None]; p = p + l * (r * (1 - cara) * (1 - quieto) * (1 - pies) * ~OJ)[:, None]
# los pliegues sin dato (axila, ingle) se alisan
for k in (30, 15): sd = (cerca(p, normales(p, T_), .004)[0] < 0) * 1.; sd = np.clip(suave(sd, 6) * 2.2, 0, 1) * (1 - cara) * (1 - pies) * (1 - quieto) * (y0 > .6) * ~OJ; p = p + (suave(p, k) - p) * sd[:, None]
n0 = normales(p, T_); tri, ba, d = cerca(p, n0, .004); ok = tri >= 0; print('envuelta: con dato', round(ok.mean(), 3), 'distancia p90 mm', round(np.percentile(d[ok], 90) * 1000, 2))
hs = F0[np.maximum(tri, 0)]; de_ = lambda x: (x[hs] * ba).sum(1); ide = D['id'].astype(int)[hs[np.arange(len(hs)), ba.argmax(1)]]; bien = np.flatnonzero(ok); lej = np.flatnonzero(~ok); ide[(quieto > .5) | OJ] = 0; ide[lej] = -1
PA_ = [''] + [str(x) for x in D['pa']]; DEBR = np.array([k.startswith(('biceps_larga', 'biceps_corta', 'braquial', 'braquior', 'triceps', 'flexor', 'extensor')) for k in PA_]); DELT = np.array([k.startswith('delt') for k in PA_]); CUA = np.array([k.startswith(('vasto', 'recto_fem')) for k in PA_]); brz = H('bra1', 'bra2', 'ant1', 'ant2', 'mano')
def limpia(i, x, yy, b):
    # ni porciones del brazo en el tronco, ni al revés, ni el tendón de la rótula
    i = np.where((DEBR[i] & (b < .35)) | (~DEBR[i] & ~DELT[i] & (i > 0) & (b > .93)) | (CUA[i] & (yy < .468)), 0, i); return i
EV = np.vstack([T_[:, [0, 1]], T_[:, [1, 2]], T_[:, [2, 0]]]); LV = np.linalg.norm(p[EV[:, 0]] - p[EV[:, 1]], axis=1) + 1e-6; GV = sparse.coo_matrix((np.r_[LV, LV], (np.r_[EV[:, 0], EV[:, 1]], np.r_[EV[:, 1], EV[:, 0]])), (len(p),) * 2).tocsr()
def rellena(i):
    # lo que falta toma la porción más cercana andando por la piel, no en línea recta
    so = np.flatnonzero(i >= 0); d, _, sr = sparse.csgraph.dijkstra(GV, directed=False, indices=so, min_only=True, return_predecessors=True); k = (i < 0) & (sr >= 0) & (d < .030); i = i.copy(); i[k] = i[sr[k]]; i[i < 0] = 0; return i
ide = np.where(ide >= 0, limpia(np.maximum(ide, 0), p, p[:, 1], brz), -1); ide = rellena(ide); ide = limpia(ide, p, p[:, 1], brz)
# cada porción es de una pieza en cada lado: los trozos sueltos pasan a su vecina
for z in range(3):
    ig = ide[EV[:, 0]] == ide[EV[:, 1]]; nco, co = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(ig.sum()), EV[ig].T), (len(p),) * 2)); ta = np.bincount(co)
    pr = np.zeros(nco, int); pr[co] = ide; la = np.bincount(co, np.sign(p[:, 0])) >= 0; cl = pr * 2 + la; gm = np.zeros(cl.max() + 1); np.maximum.at(gm, cl, ta); suelto = (ta < gm[cl] * .25) & (ta < 900); ide = rellena(np.where(suelto[co] & (quieto < .5) & ~OJ, -1, ide))
# un músculo pequeño (redondo menor) no puede perderse entre dos vértices: se queda los más cercanos a su sitio en la escultura
hid = D['id'].astype(int)
for i_ in np.unique(hid[hid > 0]):
    for l_ in (1, -1):
        cu = np.flatnonzero((hid == i_) & (S0[:, 0] * l_ > 0))
        if len(cu) < 40 or ((ide == i_) & (p[:, 0] * l_ > 0)).sum() >= 8: continue
        dd = cKDTree(S0[cu]).query(p)[0]; dd[(quieto > .5) | OJ | (p[:, 0] * l_ <= 0)] = 9; ce = np.argsort(dd)[:10]; ide[ce[dd[ce] < .02]] = i_; print('se conserva', PA_[i_], l_, int((dd[ce] < .02).sum()))
AL = np.zeros((len(p), 46), 'f4'); AL[np.arange(len(p)), ide] = 1  # porciones admitidas en cada zona: las suyas y las de alrededor
for _ in range(5): AL = np.maximum(AL, (AT @ AL > 0) * 1.)
mal = np.zeros(len(p), bool); idb = np.where(ok & ~mal, ID2[hs[np.arange(len(hs)), ba.argmax(1)]], ide); mez = np.where(ok, de_(MEZ), 0.); vie = np.where(ok, de_(D['vientre'].astype(float)), 0.) * (1 - quieto)
# a la postura de reposo
re = V + np.einsum('nij,nj->ni', RT, p - W0) * 10; nr = np.einsum('nij,nj->ni', RT, n0); nr /= np.linalg.norm(nr, axis=1, keepdims=True)
PP = P.copy(); cab_ = s(1.455, 1.505, y0)[:, None]
for l_ in 'LR':
    for b1, b2, z1, z0 in (('bra1.', 'bra2.', 1.385, 1.17), ('ant1.', 'ant2.', 1.09, .90)): i1, i2 = HU.index(b1 + l_), HU.index(b2 + l_); su_ = PP[:, i1] + PP[:, i2]; fr = np.clip((z1 - p[:, 1]) / (z1 - z0), 0, 1); PP[:, i1], PP[:, i2] = su_ * (1 - fr), su_ * fr
u_ = np.zeros((1, len(HU))); u_[0, HU.index('cuello')] = 1; PP = PP * (1 - cab_) + u_ * cab_; q = suave(PP, 6); PP = q + (PP - q) * np.maximum(cab_, quieto[:, None])
# cara interna del muslo: la malla de origen pasa de pelvis a muslo en dos filas y al abrir las piernas hacía picos
entre = ((1 - s(.045, .10, np.abs(p[:, 0]))) * s(.64, .72, p[:, 1]) * (1 - s(.90, .97, p[:, 1])))[:, None]; q = suave(PP, 45); PP = PP + (q - PP) * entre; vie = vie * (1 - entre[:, 0])
br = H('bra1', 'bra2', 'ant1', 'ant2', 'mano'); v, n, P2, f = re, nr, PP, T_; q0 = p; zona = np.where(mano > .6, 2, np.where(p[:, 1] > 1.49, 1, 0)); ojo = OJ * 1.; pelo = np.where(ok, de_(D['pelo'].astype(float)), 0); ax_ = np.abs(p[:, 0])
tela = np.where(br > .5, -40, np.clip(np.minimum(p[:, 1] - (.7345 + .02 * s(0, .16, ax_)), 1.0005 - p[:, 1]) * 1000, -40, 40)); id2 = idb
def oclusion(v, f, n, alc, N=48):
    e = rs.EmbreeScene(); TriangleMesh(e, v[f].astype('f4')); r = np.random.default_rng(1); o = np.zeros(len(v))
    for _ in range(N): d = r.standard_normal(v.shape); d /= np.linalg.norm(d, axis=1, keepdims=True); d = d * .999 + n; d /= np.linalg.norm(d, axis=1, keepdims=True); o += np.clip(e.run((v + n * alc * .03).astype('f4'), d.astype('f4'), dists=np.full(len(v), alc, 'f4'), query='DISTANCE') / alc, 0, 1)
    return o / N
# sombra propia sin contar los brazos sobre el tronco, que se mueven
esb = P2[:, [i for i, k in enumerate(HU) if k.split('.')[0] in ('bra1', 'bra2', 'ant1', 'ant2', 'mano')]].sum(1); fb = (esb[f] > .5).all(1); ao = np.where(esb > .5, oclusion(v, f[fb], n, .35), oclusion(v, f[~fb], n, .35)); fino = np.where(esb > .5, oclusion(v, f[fb], n, .09, 32), oclusion(v, f[~fb], n, .09, 32)); ao = np.clip(ao, 0, 1) * .5 + np.clip(fino, 0, 1) * .5; ax = np.abs(v[:, 0]); ao = np.maximum(ao, .74 * np.exp(-(((ax - 2.05) / 1.0) ** 2 + ((v[:, 1] - 4.45) / 1.45) ** 2) ** 2));  AF = ady(len(v), f)
for _ in range(3): ao = .5 * ao + .5 * (AF @ ao)
# atlas: la cabeza lleva el doble de definición
import xatlas; from PIL import Image
if os.environ.get('GUARDA'): np.savez(os.environ['GUARDA'] + '.malla.npz', v=v, f=f, n=n, zona=zona)
if os.environ.get('SOLO'): sys.exit()
at = xatlas.Atlas(); at.add_mesh((v * np.where(zona == 1, 2.0, np.where(zona == 2, 1.2, 1.))[:, None]).astype('f4'), f.astype('u4'), n.astype('f4')); co_ = xatlas.ChartOptions(); co_.max_iterations = 4; co_.max_cost = .5; pk = xatlas.PackOptions(); pk.resolution = LA; pk.padding = 6; pk.bilinear = True; at.generate(co_, pk); vm, f, uv = at[0]; f = f.astype(int); print('atlas', at.width, at.height, 'islas', at.chart_count, 'uso', round(float(at.utilization), 2), 'vértices', len(v), '→', len(vm))
uv = uv if uv.max() <= 1.001 else uv / [at.width, at.height]; v, n, P2, tela, ide, pelo, id2, mez, q0, n0, zona, vie, ojo, ao, br, AL = (x[vm] for x in (v, n, P2, tela, ide, pelo, id2, mez, q0, n0, zona, vie, ojo, ao, br, AL))
def raster(uv, f, L):
    """triángulo y coordenadas de cada punto del atlas"""
    T = np.full((L, L), -1, 'i4'); Bc = np.zeros((L, L, 3), 'f4'); p = uv * L - .5; A, B_, C = p[f[:, 0]], p[f[:, 1]], p[f[:, 2]]; lo = np.floor(np.minimum(np.minimum(A, B_), C)).astype(int).clip(0, L - 1); hi = np.ceil(np.maximum(np.maximum(A, B_), C)).astype(int).clip(0, L - 1); de = (B_[:, 0] - A[:, 0]) * (C[:, 1] - A[:, 1]) - (C[:, 0] - A[:, 0]) * (B_[:, 1] - A[:, 1]); ta = (hi - lo).max(1) + 1
    for K in np.unique(ta):
        g = np.flatnonzero((ta == K) & (np.abs(de) > 1e-12)); oy, ox = np.mgrid[:K, :K]; ox, oy = ox.ravel(), oy.ravel()
        for g in np.array_split(g, max(1, len(g) * K * K // 4000000 + 1)):
            X = lo[g, 0, None] + ox; Y = lo[g, 1, None] + oy; d = de[g, None]; b1 = ((X - A[g, 0, None]) * (C[g, 1, None] - A[g, 1, None]) - (C[g, 0, None] - A[g, 0, None]) * (Y - A[g, 1, None])) / d; b2 = ((B_[g, 0, None] - A[g, 0, None]) * (Y - A[g, 1, None]) - (X - A[g, 0, None]) * (B_[g, 1, None] - A[g, 1, None])) / d; b0 = 1 - b1 - b2; m = (np.minimum(np.minimum(b0, b1), b2) > -.02) & (X < L) & (Y < L); t_ = np.broadcast_to(g[:, None], X.shape)[m]; T[Y[m], X[m]] = t_; Bc[Y[m], X[m]] = np.stack([b0[m], b1[m], b2[m]], 1)
    return T, Bc
T, Bc = raster(uv, f, LA); yy, xx = np.nonzero(T >= 0); t_ = T[yy, xx]; b_ = Bc[yy, xx].astype(float); ip = lambda x: (x[f[t_]] * (b_[..., None] if x.ndim > 1 else b_)).sum(1)
p_, m_n = ip(q0), ip(n0); m_n /= np.linalg.norm(m_n, axis=1, keepdims=True); zo = zona[f[t_, 0]]; print('puntos del atlas', len(t_))
tri = np.full(len(p_), -1); bh = np.zeros((len(p_), 3))
for al in (.0015, .005, .012):
    w = np.flatnonzero((tri < 0) & (zo < 2))
    if not len(w): break
    h = esc_.run((p_[w] + m_n[w] * al).astype('f4'), (-m_n[w]).astype('f4'), dists=np.full(len(w), al * 2.2, 'f4'), output=1); ok = h['primID'] >= 0; ok &= (N0[F0[np.maximum(h['primID'], 0), 0]] * m_n[w]).sum(1) > .3; j = w[ok]; tri[j] = h['primID'][ok]; bh[j] = np.stack([1 - h['u'][ok] - h['v'][ok], h['u'][ok], h['v'][ok]], 1)
print('sin tocar', round(float(((tri < 0) & (zo < 2)).mean()), 4)); ha = tri >= 0; tv = F0[tri]; hp = lambda x: (x[tv] * (bh[..., None] if x.ndim > 1 else bh)).sum(1)
nh = np.where(ha[:, None], hp(N0), m_n); nh /= np.linalg.norm(nh, axis=1, keepdims=True)
# donde la escultura deja de llegar (muslos que se tocan, axila) el relieve se apaga en un centímetro: si no, quedaba el borde recortado
sd_ = np.flatnonzero(~ha & (zo < 2)); fi_ = s(.0005, .011, cKDTree(p_[sd_]).query(p_, workers=-1)[0]) if len(sd_) else np.ones(len(p_)); fi_ = np.where(zo < 2, fi_, 1); nh = m_n + (nh - m_n) * fi_[:, None]; nh /= np.linalg.norm(nh, axis=1, keepdims=True)
# base de cada triángulo: hacia dónde crece u y hacia dónde crece v; el sombreador la rehace igual en cualquier postura
e1, e2 = q0[f[t_, 1]] - q0[f[t_, 0]], q0[f[t_, 2]] - q0[f[t_, 0]]; u1, u2 = uv[f[t_, 1]] - uv[f[t_, 0]], uv[f[t_, 2]] - uv[f[t_, 0]]; c2, c1 = np.cross(e2, m_n), np.cross(m_n, e1); si = np.sign((e1 * c2).sum(1))[:, None]; un = lambda x: x / (np.linalg.norm(x, axis=1, keepdims=True) + 1e-20)
TT, BB = un((c2 * u1[:, :1] + c1 * u2[:, :1]) * si), un((c2 * u1[:, 1:] + c1 * u2[:, 1:]) * si); k = np.maximum((nh * m_n).sum(1), .25)[:, None]; r_ = nh / k; r_ -= m_n * (r_ * m_n).sum(1)[:, None]; tb = (TT * BB).sum(1); x1, x2 = (r_ * TT).sum(1), (r_ * BB).sum(1); de = np.maximum(1 - tb * tb, .05); ga, gb = (x1 - tb * x2) / de, (x2 - tb * x1) / de
# fibra
def r2(a): q = np.modf(np.abs(np.stack([a[0], a[1], a[0]], -1) * .1031))[0]; q = q + (q * (q[..., [1, 2, 0]] + 33.33)).sum(-1, keepdims=True); return np.modf((q[..., 0] + q[..., 1]) * q[..., 2])[0]
def ru2(x, y): ix, iy = np.floor(x), np.floor(y); a, b = x - ix, y - iy; a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b); ix, iy = ix + 900, iy + 900; return (r2((ix, iy)) * (1 - a) + r2((ix + 1, iy)) * a) * (1 - b) + (r2((ix, iy + 1)) * (1 - a) + r2((ix + 1, iy + 1)) * a) * b
uw = hp(UW); idt = I_[tv]; mismo = ha & (idt[:, 0] == idt[:, 1]) & (idt[:, 0] == idt[:, 2]) & (idt[:, 0] > 0); K_ = idt[:, 0] * 7.31; sal_ = np.abs(UW[tv] - uw[:, None]).max((1, 2)); mismo &= sal_ < .02
haz = s(.2, .8, ru2(uw[:, 0] * 210 + K_, uw[:, 1] * 5 + K_)); hilo = ru2(uw[:, 0] * 520 + 3 * K_, uw[:, 1] * 9 + K_); mil = ru2(uw[:, 0] * 90 + 5 * K_, uw[:, 1] * 3); fi = np.where(mismo, np.clip(.08 + .34 * haz + .44 * hilo + .20 * mil, 0, 1), .6)
# la fibra se apaga al acercarse a la frontera
fi = .6 + (fi - .6) * s(0, .0035, np.where(ha, hp(np.where(hay, d_, .02)), .02)); ti = np.where(ha, hp(D['tinte'].astype(float)), 1.)
# porción de músculo en cada punto, y 64 si encima hay tela
ib = np.where(ha, I_[tv[np.arange(len(tv)), bh.argmax(1)]], -1); sin = np.flatnonzero(~ha); vb = f[t_[sin], b_[sin].argmax(1)]; ib[sin] = ide[vb]; ib[zo == 2] = 0; ib[ip(ojo) > .5] = 0; vt = ide[f[t_]]; vm_ = vt[np.arange(len(vt)), b_.argmax(1)]; ib = np.where((ib >= 0) & (AL[f[t_, b_.argmax(1)], np.maximum(ib, 0)] > 0), ib, vm_); ib = limpia(ib, p_, p_[:, 1], ip(br)); bt = ip(br)
# el dobladillo es una línea de verdad, calculada en cada punto y no de vértice a vértice
tl = (np.minimum(p_[:, 1] - (.7345 + .02 * s(0, .16, np.abs(p_[:, 0]))), 1.0005 - p_[:, 1]) > 0) & (bt < .5)
# frontera lisa: cada porción se difunde por la piel (sin saltar pliegues) y en cada punto manda la que más pesa; los jirones y las franjas sueltas desaparecen
rn = np.random.default_rng(7); mu_ = rn.permutation(len(p_))[:520000]; Q, NQ = p_[mu_], m_n[mu_]; ar = cKDTree(Q); dq, iq = ar.query(Q, 22, workers=-1); wq = np.exp(-(dq / .0034) ** 2) * ((NQ[iq] * NQ[:, None]).sum(-1) > .35); WQ = sparse.csr_matrix((wq.ravel(), (np.repeat(np.arange(len(Q)), 22), iq.ravel())), (len(Q),) * 2); WQ = WQ + WQ.T; de_q = sparse.diags(1 / np.asarray(WQ.sum(1)).ravel()); WQ = de_q @ WQ @ de_q; WQ = sparse.diags(1 / np.asarray(WQ.sum(1)).ravel()) @ WQ  # sin que influya cuántas muestras caen en cada sitio
def difunde(i, n):
    X = np.zeros((len(i), 46), 'f4'); X[np.arange(len(i)), i] = 1
    for _ in range(n): X = (WQ @ X).astype('f4')
    return X
iq0 = ib[mu_]; FI = difunde(iq0, 4); el = FI.argmax(1)
C_ = WQ.tocoo(); C_ = np.stack([C_.row[C_.data > 0], C_.col[C_.data > 0]])
for _ in range(3):
    ig = el[C_[0]] == el[C_[1]]; nc, co = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(ig.sum()), C_[:, ig]), (len(Q),) * 2)); ta = np.bincount(co); pr = np.zeros(nc, int); pr[co] = el; cl = pr * 2 + (np.bincount(co, np.sign(Q[:, 0])) >= 0); gm = np.zeros(cl.max() + 1); np.maximum.at(gm, cl, ta); fuera = (ta < gm[cl] * .30)[co] & (el > 0)
    print('trozos sueltos', int(fuera.sum())); FI[np.flatnonzero(fuera), el[fuera]] = -1; el = FI.argmax(1)
FI = difunde(el, 7); FM = mismo[mu_].astype('f4')
for _ in range(2): FM = WQ @ FM
fm = np.zeros(len(p_)); mano_ = (zo == 2) | (ip(ojo) > .5)
for g in np.array_split(np.arange(len(p_)), 24):
    dq, iq = ar.query(p_[g], 16, workers=-1); wq = np.exp(-(dq / .0032) ** 2) * ((NQ[iq] * m_n[g][:, None]).sum(-1) > .2) + 1e-9; ib[g] = (FI[iq] * wq[..., None]).sum(1).argmax(1); fm[g] = (FM[iq] * wq).sum(1) / wq.sum(1)
ib[mano_] = 0
if os.environ.get('GUARDA'): np.savez(os.environ['GUARDA'], p=p_, ib=ib, yy=yy, xx=xx, fi=fi, fm=fm, ga=ga, gb=gb, nh=nh, mn=m_n)
# donde cambia de golpe el dibujo de la fibra no hay costura: se apaga poco a poco
fi = .6 + (fi - .6) * s(.60, .97, fm)
# la cintura del pantalón tapa lo de arriba: solo glúteo, muslo y aductor se encienden sobre la tela
ib[tl & (p_[:, 1] > .93) & ~np.isin(ib, [i for i, q in enumerate(PA_) if any(w in str(q) for w in ('gluteo', 'recto_femoral', 'vasto', 'tensor', 'aductor', 'biceps_fem', 'semi', 'sartorio'))])] = 0
# donde la escultura no llega, el tono es el de alrededor y no un parche
fa = np.flatnonzero(~ha & (zo < 2)); si_ = np.flatnonzero(ha)[::3]; dq, iq = cKDTree(p_[si_]).query(p_[fa], 24, workers=-1); wq = 1 / (dq + .002); ti[fa] = (ti[si_][iq] * wq).sum(1) / wq.sum(1); fi[fa] = .6
im = np.zeros((LA, LA), 'u1'); im[yy, xx] = ib + 64 * tl
from scipy.ndimage import distance_transform_edt; im = im[tuple(distance_transform_edt(T < 0, return_distances=False, return_indices=True))]; Image.fromarray(im, 'L').convert('RGB').save(f'{SAL}/piel-m.webp', lossless=True, quality=100, method=6); print('piel-m', os.path.getsize(f'{SAL}/piel-m.webp') // 1024, 'KB')
def guarda(nom, x, q):
    from scipy.ndimage import distance_transform_edt
    im = np.zeros((LA, LA)); im[yy, xx] = x; i = distance_transform_edt(T < 0, return_distances=False, return_indices=True); im = im[tuple(i)]; Image.fromarray(np.round(np.clip(im, 0, 1) * 255).astype('u1'), 'L').save(f'{SAL}/{nom}.webp', quality=q, method=6); print(nom, os.path.getsize(f'{SAL}/{nom}.webp') // 1024, 'KB')
print('pendiente p99', np.percentile(np.abs(ga), [50, 95, 99])); guarda('piel-u', .5 + ga * .5, 84); guarda('piel-v', .5 + gb * .5, 84); guarda('piel-f', fi, 72); guarda('piel-t', ti, 80)
top = np.argsort(-P2, 1)[:, :4]; pq = np.take_along_axis(P2, top, 1); pq /= pq.sum(1, keepdims=True); pq = np.round(pq * 255).astype(int); pq[:, 0] += 255 - pq.sum(1); esc = np.abs(v).max(); jt = lambda b: np.round(J[CAB[b]], 4).tolist()
cab = dict(v=len(v), t=len(f), ancho=4 if len(v) > 65535 else 2, escala=float(esc), suelo=float(V[:, 1].min()), huesos=HU, juntas={**{k: jt(b) for k, b in dict(pelvis='root', esp1='spine05', esp2='spine03', esp3='spine01', cuello='neck01').items()}, **{f'{k}.{l}': jt(f'{b}.{l}') for l in 'LR' for k, b in dict(clav='clavicle', homb='shoulder01', bra1='upperarm01', bra2='upperarm02', ant1='lowerarm01', ant2='lowerarm02', mano='wrist', mus1='upperleg01', mus2='upperleg02', pie1='lowerleg01', pie='foot', dedos='toe2-1').items()}, **{f'{k}.{l}': np.round(J[f'{k}.{l}'], 4).tolist() for l in 'LR' for k in ('agarre', 'eje')}})
h = json.dumps(cab, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 8)
# trato: sombra, tela (128 = dobladillo), pelo, parte; la parte vecina va en pos.w y su mezcla en la normal
bl = [np.c_[np.round(v / esc * 32767), id2 + 64 * np.round(np.clip(vie, 0, 1) * 511)].astype('<i2'), np.c_[top, pq].astype('u1'), np.c_[np.round(np.clip(ao, 0, 1) * 255), np.round(128 + np.clip(tela, -40, 40) * 3.1).clip(0, 255), np.where(ojo > .5, 255, pelo * 200), ide].astype('u1'), np.c_[np.round(n * 127), np.round(mez * 127)].astype('i1'), np.round(np.clip(uv, 0, 1) * 65535).astype('<u2'), f.astype('<u4' if len(v) > 65535 else '<u2')]
bi = len(h).to_bytes(4, 'little') + h + b''.join(b.tobytes() for b in bl); open(SAL + '/atleta.bin', 'wb').write(bi); open(SAL + '/atleta.sgz', 'wb').write(gzip.compress(bi, 9, mtime=0)); print('malla', len(v), len(f), len(bi) // 1024, os.path.getsize(SAL + '/atleta.sgz') // 1024, 'KB')
