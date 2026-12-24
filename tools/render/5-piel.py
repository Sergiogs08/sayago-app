"""Viste de piel las piezas anatómicas: una sola superficie lisa y cerrada, con el relieve de los músculos por debajo, y un pantalón corto.
uso: piel.py pz.npz luz.npz salida.npz [mm de vóxel]"""
import sys, time, numpy as np
from multiprocessing import Pool
import edt, cc3d
from scipy import ndimage as nd, sparse; from scipy.spatial import cKDTree; from skimage.measure import marching_cubes
D = np.load(sys.argv[1]); L = np.load(sys.argv[2]); h = float(sys.argv[4]) / 1000 if len(sys.argv) > 4 else .002; t0 = time.time(); EDT = lambda m: edt.edt(np.ascontiguousarray(m), black_border=False, parallel=2)
V, F, p, te = D['v'].astype('f8'), D['f'].astype(int), D['p'].astype(int), D['t']; nomb = [str(x) for x in D['nomb']]; grupo = [str(x) for x in D['grupo']]; I = lambda *k: [nomb.index(x) for x in k]

# puntos sobre toda la superficie: los triángulos grandes se siembran por área, para que no queden poros
T3 = V[F]; ar = np.linalg.norm(np.cross(T3[:, 1] - T3[:, 0], T3[:, 2] - T3[:, 0]), axis=1) / 2; lad = np.linalg.norm(T3 - np.roll(T3, 1, 1), axis=2).max(1); gr_ = np.flatnonzero(lad > h * .8); nn_ = np.ceil(ar[gr_] / (h * .35) ** 2 + lad[gr_] / (h * .5)).astype(int); ii = np.repeat(gr_, nn_); rg = np.random.default_rng(0); r1, r2 = np.sqrt(rg.random(len(ii)))[:, None], rg.random(len(ii))[:, None]; SI = T3[ii, 0] * (1 - r1) + T3[ii, 1] * r1 * (1 - r2) + T3[ii, 2] * r1 * r2
P = np.r_[V, T3.mean(1), SI]; pp = np.r_[p, p[F[:, 0]], p[F[ii, 0]]]; ok = ~np.isin(pp, I('pelo')); P, pp = P[ok], pp[ok]; ax = np.abs(P[:, 0]); z = P[:, 2]
BR = I('biceps_larga', 'biceps_corta', 'braquial', 'braquiorradial', 'triceps_larga', 'triceps_lateral', 'triceps_medial', 'flexores', 'extensores'); DE = I('delt_anterior', 'delt_lateral', 'delt_posterior'); RE = I('hueso', 'tendon', 'piel', 'fondo', 'relleno')
bra = np.isin(pp, BR) | (np.isin(pp, RE) & (ax > .175) & (z > .7) & (z < 1.33)); de = np.isin(pp, DE)
PARTES = {'braL': (bra | de) & (P[:, 0] > 0), 'braR': (bra | de) & (P[:, 0] < 0), 'pieL': ~bra & (P[:, 0] > 0) & (z < .86), 'pieR': ~bra & (P[:, 0] < 0) & (z < .86), 'tor': ~bra | de}
o0 = P.min(0) - .03; dim = np.ceil((P.max(0) + .03 - o0) / h).astype(int); s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def campo(k, tapon=None):
    q = P[PARTES[k]]; a = np.maximum(np.floor((q.min(0) - o0) / h).astype(int) - 18, 0); b = np.minimum(np.ceil((q.max(0) - o0) / h).astype(int) + 18, dim); m = np.zeros(b - a, bool); i = np.round((q - o0) / h).astype(int) - a; m[tuple(i.T)] = True
    if tapon is not None: m |= tapon[tuple(slice(x, y) for x, y in zip(a, b))]  # la pierna se cierra por arriba con el propio cuerpo
    R = (.014 if k == 'tor' else .013 if k[0] == 'p' else .006) / h; e = EDT(~m) > R; lab = cc3d.connected_components(e, connectivity=6); fuera = lab == lab[0, 0, 0]; d = EDT(~fuera) - R - .0; sol = d > 0
    f = EDT(sol) - EDT(~sol); 
    if k != 'braL' and k != 'braR':  # cabeza y pies: cierre fino
        r2 = .004 / h; e = EDT(~m) > r2; lab = cc3d.connected_components(e, connectivity=6); d = EDT(lab != lab[0, 0, 0]) - r2; g = EDT(d > 0) - EDT(~(d > 0)); zz = o0[2] + (a[2] + np.arange(m.shape[2])) * h; w = (np.maximum(s(1.44, 1.50, zz), 1 - s(.10, .16, zz)) if k == 'tor' else 1 - s(.10, .16, zz))[None, None]; f = f * (1 - w) + g * w
    return k, a, b, f.astype('f4')
if __name__ == '__main__':
    zz = (o0[2] + np.arange(dim[2]) * h)[None, None, :]; xx = (o0[0] + np.arange(dim[0]) * h)[:, None, None]
    cz = sys.argv[3] + '.campo.npz'
    if '--cache' in sys.argv: GT, GA, brz0 = (lambda c: (c['GT'].astype('f4'), c['GA'].astype('f4'), c['brz0']))(np.load(cz))
    else:
        todo = lambda q: (lambda M: (M.__setitem__(tuple(slice(x, y) for x, y in zip(q[1], q[2])), q[3]), M)[1])(np.full(dim, -30., 'f4'))
        with Pool(3) as po:
            br = po.map_async(campo, ['braL', 'braR'], chunksize=1); W = todo(campo('tor')); tp = (W > 0) & (zz > .815) & (zz < .86); pi_ = [po.apply_async(campo, (k, tp & (xx * l > 0))) for k, l in (('pieL', 1), ('pieR', -1))]; R = [None, *br.get(), *[x.get() for x in pi_]]
        pie = np.maximum(todo(R[3]), todo(R[4])); m_ = s(.785, .815, zz).astype('f4'); GT = W * m_ + np.maximum(pie, -30) * (1 - m_); GA = np.full(dim, -30., 'f4')
        for q in R[1:3]: GA = np.maximum(GA, todo(q))
        print('campo', GT.shape, time.time() - t0)
        brz0 = np.zeros(dim, bool)
        for k, a, b, f_ in R[1:3]: brz0[tuple(slice(x, y) for x, y in zip(a, b))] |= f_ > -1.2
        np.savez(cz, GT=GT.astype('f2'), GA=GA.astype('f2'), brz0=brz0)
    G = np.maximum(GT, GA)
    mm = .001 / h
    fino, med = (nd.gaussian_filter(G, x * mm).astype('f4') for x in (2.2, 5.)); gor = nd.gaussian_filter(GT, 15 * mm).astype('f4'); print('suave', time.time() - t0)
    cab = s(1.535, 1.575, zz) + (1 - s(.04, .07, zz)) ; mano = (1 - s(.83, .87, zz)) * (np.abs(xx) > .2) * (zz > .6); wf = np.clip(cab + mano, 0, 1).astype('f4')
    # brazo y costado, separados por debajo de la axila: al levantar el brazo no arrastra la piel
    zc = slice(0, int((1.34 - o0[2]) / h)); sA, sT = (nd.gaussian_filter(q[:, :, zc], 5 * mm) for q in (GA, GT)); mT = np.full(dim, 0., 'f4'); mT[:, :, zc] = sA + 1.8; AB = np.maximum(sA, np.minimum(nd.gaussian_filter(np.minimum(sT, -sA - 4.4), 3.), -sA - 2.4 + 8 * s(1.285, 1.312, zz[:, :, zc]))) + 1.6 * mm * 0; med2 = med.copy(); med2[:, :, zc] = AB; kz = 1 - s(1.285, 1.32, zz); med = (med * (1 - kz) + med2 * kz).astype('f4')
    # el hombro, la axila y la ingle, algo más suaves
    e_ = lambda x, y, z, r: np.exp(-(((np.abs(xx) - x) ** 2 + ((o0[1] + np.arange(dim[1]) * h)[None, :, None] - y) ** 2 + (zz - z) ** 2) / r ** 2)); wg = np.clip(1.1 * e_(.175, .0, 1.42, .05), 0, .8).astype('f4'); med = med * (1 - wg) + nd.gaussian_filter(G, 9 * mm) * wg
    H = med + 1.6 * mm * (1 - kz * (np.abs(xx) > .12) * (zz > .90) * .75); H = H * (1 - wf) + (fino - .2 * mm) * wf
    # pantalón: tela lisa, algo separada, con dobladillo
    yy = (o0[1] + np.arange(dim[1]) * h)[None, :, None]; brz = brz0
    bajo = .735 + .02 * s(0, .16, np.abs(xx)); alto_ = 1.0
    tela = (zz > bajo) & (zz < alto_) & ~brz; G2 = np.minimum(gor, 40) + 12 * mm * np.exp(-(xx / .016) ** 2) * s(.79, .83, zz) * (np.abs(yy - .0) < .06); T = np.maximum(G2 + 4.2 * mm, med + 1.6 * mm); T = nd.gaussian_filter(T.astype('f4'), 6 * mm); H = np.where(tela, np.maximum(H, T), H);  H = nd.gaussian_filter(H, .45)
    lib = (zz < 1.30) & (np.abs(xx) > .10); H = np.where(lib & (mT > 0) | ~lib, H, np.minimum(H, -(mT - 1.8) - 2.9 + 8 * s(1.285, 1.312, zz)))
    v, f, _, _ = marching_cubes(H, 0.); f = f[:, ::-1]; nc, co = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(2 * len(f)), (np.r_[f[:, 0], f[:, 1]], np.r_[f[:, 1], f[:, 2]])), (len(v),) * 2)); g = np.argmax(np.bincount(co)); f = f[co[f[:, 0]] == g]; u, inv = np.unique(f, return_inverse=True); v = v[u] * h + o0; f = inv.reshape(-1, 3)
    vol = np.einsum('ij,ij->i', v[f[:, 0]], np.cross(v[f[:, 1]], v[f[:, 2]])).sum(); f = f if vol > 0 else f[:, ::-1]; print('malla', len(v), len(f), time.time() - t0)
    a = sparse.coo_matrix((np.ones(3 * len(f)), (f.ravel(), np.roll(f, 1, 1).ravel())), (len(v),) * 2).tocsr(); a = ((a + a.T) > 0).astype(float); a = sparse.diags(1 / np.asarray(a.sum(1)).ravel()) @ a
    def nor(v):
        n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); m = np.stack([sum(np.bincount(f[:, i], n[:, e], len(v)) for i in range(3)) for e in range(3)], 1); return m / (np.linalg.norm(m, axis=1, keepdims=True) + 1e-12)
    # cara, manos y pies: la misma piel, llevada punto a punto hasta la forma original. Una sola capa: sin costuras
    fk = F[(p[F] == nomb.index('piel')).all(1)]; A3 = V[fk]; nk = np.cross(A3[:, 1] - A3[:, 0], A3[:, 2] - A3[:, 0]); ak = np.linalg.norm(nk, axis=1); nk /= ak[:, None] + 1e-15; ns = np.maximum(1, np.ceil(ak / 2 / .0007 ** 2)).astype(int); ik = np.repeat(np.arange(len(fk)), ns); r1, r2 = np.sqrt(rg.random(len(ik)))[:, None], rg.random(len(ik))[:, None]; B3 = A3[ik]; PO = B3[:, 0] * (1 - r1) + B3[:, 1] * r1 * (1 - r2) + B3[:, 2] * r1 * r2; NO = nk[ik]; tk = cKDTree(PO)
    zona = np.maximum.reduce([s(1.485, 1.512, v[:, 2]), 1 - s(.070, .105, v[:, 2]), (1 - s(.845, .885, v[:, 2])) * (np.abs(v[:, 0]) > .235) * (v[:, 2] > .6)]); e = np.sort(np.r_[fk[:, [0, 1]], fk[:, [1, 2]], fk[:, [2, 0]]], 1); e, ce_ = np.unique(e, axis=0, return_counts=True); bo = V[np.unique(e[ce_ == 1])]; bo = bo[(bo[:, 2] > 1.44) & (bo[:, 2] < 1.52)]; zona *= s(.006, .022, cKDTree(bo).query(v, workers=4)[0]); q = np.flatnonzero(zona > 0)
    for paso in range(3):
        nn = nor(v)[q]; d, i = tk.query(v[q], k=14, workers=4); w = np.exp(-(d / (d[:, :1] + .0012)) ** 2) * np.clip((NO[i] * nn[:, None]).sum(2) - .15, 1e-4, 1) ** 2; bu = w.sum(1); w /= bu[:, None]; de_ = np.zeros(len(v)); de_[q] = np.clip((((PO[i] * w[..., None]).sum(1) - v[q]) * nn).sum(1), -.005, .005) * zona[q] * (bu > .02)
        for _ in range((5, 3, 1)[paso]): de_ = .4 * de_ + .6 * (a @ de_)
        v = v + nor(v) * de_[:, None]
    for _ in range(2):  # un planchado que no encoge
        for lam in (.45, -.47): v = v + (lam * np.minimum(1, zona))[:, None] * (a @ v - v)
    ban = s(1.452, 1.470, v[:, 2]) * (1 - s(1.498, 1.518, v[:, 2])); qb = np.flatnonzero(ban > 0); at = a[qb]
    for _ in range(24):  # la mandíbula, donde se juntan las dos formas
        for lam in (.6, -.28): v[qb] += (lam * ban[qb])[:, None] * (at @ v - v[qb])
    # a qué músculo pertenece cada punto de la piel: el que se ve debajo, con bordes limpios
    PA = [x for x, y in zip(nomb, grupo) if y]; ide = np.array([PA.index(x) + 1 if y else 0 for x, y in zip(nomb, grupo)])[p]; ve = np.flatnonzero((L['lejos'] > .07) & ~np.isin(p, I('pelo', 'relleno', 'fondo'))); d, i = cKDTree(V[ve]).query(v, k=1, workers=4); et = ide[ve[i]]; ten = te[ve[i]].astype(float)
    O = sparse.coo_matrix((np.ones(len(v)), (np.arange(len(v)), et)), (len(v), len(PA) + 1)).toarray().astype('f4'); a4 = a.astype('f4')
    for _ in range(30): O = a4 @ O; ten = a @ ten
    LB = nd.map_coordinates(mT, ((v - o0) / h).T, order=1) > 0; LB = (LB & (v[:, 2] < 1.32)) | (np.abs(v[:, 0]) > .184) & (v[:, 2] < 1.13); LB = LB.astype(float)
    O[(v[:, 2] > 1.10) & (v[:, 2] < 1.37) & (np.abs(v[:, 0]) < .13), 0] = 0
    et = O.argmax(1); O2 = O.copy(); O2[np.arange(len(v)), et] = -1; e2 = O2.argmax(1); mz_ = O[np.arange(len(v)), e2]; mz_ = mz_ / (mz_ + O[np.arange(len(v)), et]); iv = np.clip(np.round((v - o0) / h).astype(int), 0, dim - 1); tl = np.where(LB > .5, -10, np.clip(np.minimum(v[:, 2] - (.7345 + .02 * s(0, .16, np.abs(v[:, 0]))), 1.0005 - v[:, 2]) * 1000, -10, 10))  # milímetros hasta el dobladillo
    # el pelo va aparte; las cejas no se modelan (se pintan) y el cuero cabelludo lleva su color, para que no asome piel
    fh = F[p[F[:, 0]] == nomb.index('pelo')]; ce = (V[:, 1] < -.122) & (V[:, 2] > 1.605) & (V[:, 2] < 1.662) & (np.abs(V[:, 0]) < .056); nh, ch = sparse.csgraph.connected_components(sparse.coo_matrix((np.ones(2 * len(fh)), (np.r_[fh[:, 0], fh[:, 1]], np.r_[fh[:, 1], fh[:, 2]])), (len(V),) * 2)); tod = np.bincount(ch[np.unique(fh)], ce[np.unique(fh)], nh) / np.maximum(np.bincount(ch[np.unique(fh)], minlength=nh), 1); esce = tod[ch[fh[:, 0]]] > .95
    cj = V[np.unique(fh[esce])]; print('cejas', len(cj)); [print(round(x, 3), (cj[np.abs(np.abs(cj[:, 0]) - x) < .002, 2].min().round(4), cj[np.abs(np.abs(cj[:, 0]) - x) < .002, 2].max().round(4))) for x in np.arange(.010, .055, .006) if (np.abs(np.abs(cj[:, 0]) - x) < .002).any()]
    fp = fh[~esce]; pn = np.zeros(len(v)); qa = np.flatnonzero(v[:, 2] > 1.5); pn[qa] = 1 - s(.0040, .0085, cKDTree(V[np.unique(fp)]).query(v[qa], workers=4)[0]); pn = a @ (a @ pn)
    u, inv = np.unique(fp, return_inverse=True); nv = len(v)
    np.savez(sys.argv[3], v=np.r_[v, V[u]].astype('f4'), f=np.r_[f, inv.reshape(-1, 3) + nv].astype('i4'), id=np.r_[et, np.zeros(len(u), int)], brazo=np.r_[LB, np.abs(V[u][:, 0]) > .2].astype('f4'), id2=np.r_[e2, np.zeros(len(u), int)], mez=np.r_[mz_, np.zeros(len(u))].astype('f4'), ten=np.r_[ten, np.zeros(len(u))].astype('f4'), tela=np.r_[tl, np.full(len(u), -10.)].astype('f4'), pelo=np.r_[pn, np.ones(len(u))].astype('f4'), pa=PA); print('listo', nv, len(u), time.time() - t0)
