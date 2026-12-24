"""Estatua que se mueve: cuerpo articulado de MakeHuman (CC0) con la anatomía de nuestra escultura esculpida encima.
La forma se envuelve sobre la escultura y su relieve fino se graba en mapas (normales, luz ambiente y músculo).
uso: maniqui.py carpeta_makehuman piezas.npz luz.npz carpeta_salida
Unidades: decímetros, Y arriba, mira a +Z, izquierda en +X."""
import sys, json, numpy as np
from scipy import sparse
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator
D, NPZ, LUZ, SAL = sys.argv[1:5]; ANCHO = 1.045
V, F, FT, UV, OJ, g = [], [], [], [], [], None
for l in open(D + '/base.obj'):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('vt '): UV.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('g '): g = l[2:].strip()
    elif l.startswith('f ') and g in ('body', 'helper-l-eye', 'helper-r-eye'): k = [x.split('/') for x in l.split()[1:]]; F.append([int(x[0]) - 1 for x in k]); FT.append([int(x[1]) - 1 for x in k]); OJ.append(g != 'body')
V = np.array(V); F = np.array(F); FT = np.array(FT); UV = np.array(UV); OJ = np.array(OJ)
for n, k in [('caucasian-male-young', 1), ('universal-male-young-maxmuscle-averageweight', .5), ('universal-male-young-maxmuscle-minweight', .5), ('male-young-maxmuscle-averageweight-idealproportions', .4), ('male-young-maxmuscle-minweight-idealproportions', .4), ('torso-vshape-incr', .35), ('torso-muscle-dorsi-incr', .4), ('torso-muscle-pectoral-incr', .35), ('l-upperarm-shoulder-muscle-incr', .4), ('r-upperarm-shoulder-muscle-incr', .4), ('l-upperarm-muscle-incr', .35), ('r-upperarm-muscle-incr', .35), ('l-lowerarm-muscle-incr', .3), ('r-lowerarm-muscle-incr', .3), ('stomach-tone-incr', .8), ('neck-scale-horiz-incr', .9)]:
    for l in open(f'{D}/{n}.target'):
        a = l.split()
        if len(a) == 4 and l[0] != '#': V[int(a[0])] += k * np.array([float(x) for x in a[1:]])
E = json.load(open(D + '/default.mhskel')); J = {n: V[i].mean(0) for n, i in E['joints'].items()}; W = json.load(open(D + '/default_weights.mhw'))['weights']
HD = {b: (J[q['head']], J[q['tail']], q['parent']) for b, q in E['bones'].items()}
# ——— puño: se cierran los dedos sobre un eje ———
def rot(e, a):
    e = e / np.linalg.norm(e); K = np.array([[0, -e[2], e[1]], [e[2], 0, -e[0]], [-e[1], e[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
G = {}
def glob(b):
    if b in G: return G[b]
    h, t, p = HD[b]; M = glob(p) if p else np.eye(4); L = np.eye(4)
    if b.startswith('finger') or b.startswith('metacarpal'):
        l = b[-1]; mc = [HD[f'metacarpal{i}.{l}'][1] for i in (1, 2, 3, 4)]; anc = mc[0] - mc[3]; anc /= np.linalg.norm(anc); lar = HD[f'metacarpal2.{l}'][1] - HD[f'wrist.{l}'][0]; lar /= np.linalg.norm(lar); pal = np.cross(lar, anc) * (1 if l == 'L' else -1)
        if b.startswith('finger1'):  # el pulgar cierra por delante de la barra y descansa sobre el índice
            ce = np.mean([HD[f'metacarpal{i}.{l}'][1] for i in (1, 2, 3, 4)] + [(glob(f'finger{i}-2.{l}') @ np.r_[HD[f'finger{i}-2.{l}'][1], 1])[:3] for i in (2, 3, 4, 5)], 0); obj = [ce - lar * .30 + pal * .16 + anc * .42, ce + pal * .34 + anc * .40 + lar * .02, ce + pal * .30 + anc * .20 + lar * .42]
            k = int(b[8]); de = HD[f'finger1-1.{l}'][0]
            for q in range(1, k + 1):
                h0, t0, _ = HD[f'finger1-{q}.{l}']; u = t0 - h0; o = obj[q - 1] - de; o /= np.linalg.norm(o); u1 = u / np.linalg.norm(u); Ro = rot(np.cross(u1, o) + 1e-9, np.arccos(np.clip(u1 @ o, -1, 1))); G[b] = np.eye(4); G[b][:3, :3] = Ro; G[b][:3, 3] = de - Ro @ h0; de = de + Ro @ u
            return G[b]
        elif b.startswith('finger'): L[:3, :3] = rot(np.cross(lar, pal), {'1': 1.2, '2': 1.45, '3': .8}[b[8]])
        L[:3, 3] = h - L[:3, :3] @ h
    G[b] = M @ L; return G[b]
def lbs(P, mats):
    a = np.zeros_like(P); s = np.zeros(len(P)); h = np.c_[P, np.ones(len(P))]
    for b, w in W.items():
        i = np.array([q[0] for q in w], int); k = np.array([q[1] for q in w]); a[i] += k[:, None] * (h[i] @ mats(b)[:3].T); s[i] += k
    m = s > 1e-6; a[m] /= s[m, None]; a[~m] = P[~m]; return a
V0 = V.copy(); V = lbs(V, glob)
for l in 'LR':  # referencia de agarre: centro del puño y eje meñique→índice
    mc = [HD[f'metacarpal{i}.{l}'][1] for i in (1, 2, 3, 4)]; t = [(glob(f'finger{i}-2.{l}') @ np.r_[HD[f'finger{i}-2.{l}'][1], 1])[:3] for i in (2, 3, 4, 5)]
    J['agarre.' + l] = (np.mean(mc, 0) + np.mean(t, 0)) / 2; J['eje.' + l] = mc[0] - mc[3]
# ——— huesos que se mueven ———
HU = ['pelvis', 'esp1', 'esp2', 'esp3', 'cuello'] + [b + '.' + l for l in 'LR' for b in ('clav', 'homb', 'bra1', 'bra2', 'ant1', 'ant2', 'mano', 'mus1', 'mus2', 'pie1', 'pie', 'dedos')]
def dueno(b):
    if b in HU: return b
    n, l = (b.rsplit('.', 1) + [''])[:2]
    m = dict(root='pelvis', pelvis='pelvis', spine05='esp1', spine04='esp1', spine03='esp2', spine02='esp2', spine01='esp3', breast='esp3', neck01='cuello', neck02='cuello', neck03='cuello', clavicle='clav', shoulder01='homb', upperarm01='bra1', upperarm02='bra2', lowerarm01='ant1', lowerarm02='ant2', wrist='mano', upperleg01='mus1', upperleg02='mus2', lowerleg01='pie1', lowerleg02='pie1', foot='pie').get(n)
    if m is None: m = 'mano' if n.startswith(('finger', 'metacarpal')) else 'dedos' if n.startswith('toe') else 'cuello'
    return m + '.' + l if m + '.L' in HU else m
P = np.zeros((len(V), len(HU)))
for b, w in W.items():
    c = HU.index(dueno(b))
    for i, k in w: P[int(i), c] += k
P[P.sum(1) < 1e-6, HU.index('cuello')] = 1; P /= P.sum(1, keepdims=True)

# ——— malla fina con sus coordenadas de textura ———
OJ_V = np.zeros(len(V)); OJ_V[np.unique(F[OJ])] = 1
us = np.unique(F); re = -np.ones(len(V), int); re[us] = np.arange(len(us)); F = re[F]; V, P, OJ_V = V[us], P[us], OJ_V[us]
# ——— Catmull–Clark ———
def subdivide(F, n):
    k = len(F); ar = np.r_[F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 3]], F[:, [3, 0]]]; u, inv, nu = np.unique(np.sort(ar, 1), axis=0, return_inverse=True, return_counts=True); inv = inv.ravel(); fa = np.tile(np.arange(k), 4); m = len(u); S = sparse.csr_matrix
    Pf = S((np.full(4 * k, .25), (np.repeat(np.arange(k), 4), F.ravel())), (k, n)); mid = S((np.full(2 * m, .5), (np.repeat(np.arange(m), 2), u.ravel())), (m, n)); ef = S((1 / nu[inv], (inv, fa)), (m, k)) @ Pf; bd = nu == 1
    Pe = sparse.diags(np.where(bd, 1, .5)) @ mid + sparse.diags(np.where(bd, 0, .5)) @ ef
    val = np.bincount(F.ravel(), minlength=n); vf = S((1 / val[F.ravel()], (F.ravel(), np.repeat(np.arange(k), 4))), (n, k)) @ Pf; ev = np.bincount(u.ravel(), minlength=n); vm = S((1 / ev[u.ravel()], (u.ravel(), np.repeat(np.arange(m), 2))), (n, m)) @ mid
    bv = np.zeros(n, bool); bv[u[bd].ravel()] = True; Pv = sparse.diags(np.where(bv, 0, 1 / val)) @ (vf + 2 * vm) + sparse.diags(np.where(bv, 1, (val - 3) / val))
    a, b, c, d = (inv[i * k:(i + 1) * k] + n + k for i in range(4)); f = np.arange(k) + n
    return sparse.vstack([Pv, Pf, Pe]).tocsr(), np.r_[np.c_[F[:, 0], a, f, d], np.c_[F[:, 1], b, f, a], np.c_[F[:, 2], c, f, b], np.c_[F[:, 3], d, f, c]]
M, Q = subdivide(F, len(V)); V, P, OJ_V = M @ V, M @ P, M @ OJ_V; c = UV[FT]; m = c.mean(1); h = [(c[:, i] + c[:, (i + 1) % 4]) / 2 for i in range(4)]
QT = np.concatenate([np.stack([c[:, i], h[i], m, h[(i + 3) % 4]], 1) for i in range(4)]); QO = np.tile(OJ, 4); print('malla', len(V), len(Q))
ar = np.r_[Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 3]], Q[:, [3, 0]]]; A = sparse.coo_matrix((np.ones(len(ar)), (ar[:, 0], ar[:, 1])), (len(V), len(V))).tocsr(); A = ((A + A.T) > 0).astype(float); G_ = sparse.diags(1 / np.asarray(A.sum(1)).ravel()) @ A
def suave(a, k):
    for _ in range(k): a = .45 * a + .55 * (G_ @ a)
    return a
def normales(v, f=None):
    f = Q if f is None else f; N = np.zeros_like(v)
    n = np.cross(v[f[:, 2]] - v[f[:, 0]], v[f[:, 3]] - v[f[:, 1]]) if f.shape[1] == 4 else np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for i in range(f.shape[1]):
        for e in range(3): N[:, e] += np.bincount(f[:, i], n[:, e], len(v))
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)
# ——— los dos cuerpos, en la misma postura: se gira cada hueso hasta que su tramo cae en el centro del de la escultura ———
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d as gau
def R2(a, b): a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); return rot(np.cross(a, b) + 1e-9, np.arccos(np.clip(a @ b, -1, 1)))
H = lambda *b: sum(P[:, HU.index(x)] for q in b for x in ([q] if q in HU else [q + '.L', q + '.R'])); jo = lambda n: J[E['bones'][n]['head']]
def postura(di):
    X = V.copy(); RT = np.zeros((len(V), 3, 3)); tot = np.zeros(len(V)); ju = {}
    for l, s in (('L', 1), ('R', -1)):
        es = np.array([s, 1, 1]); h = lambda b: P[:, HU.index(b + '.' + l)]
        for (a, m, f), (d1, d2), w1, w2, w3 in ((('upperarm01', 'lowerarm01', 'wrist'), di['brazo'], h('bra1') + h('bra2') + .5 * h('homb'), h('ant1') + h('ant2') + h('mano'), 0 * h('bra1')), (('upperleg01', 'lowerleg01', 'foot'), di['pierna'], h('mus1') + h('mus2'), h('pie1'), h('pie') + h('dedos'))):
            A_, M_, F_ = (jo(f'{x}.{l}') for x in (a, m, f)); R1 = R2(M_ - A_, d1 * es); m1 = A_ + R1 @ (M_ - A_); Rb = R2(R1 @ (F_ - M_), d2 * es) @ R1; f1 = m1 + Rb @ (F_ - M_)
            X += w1[:, None] * (A_ + (V - A_) @ R1.T - V) + w2[:, None] * (m1 + (V - M_) @ Rb.T - V) + w3[:, None] * (f1 - F_)
            RT += w1[:, None, None] * R1.T + w2[:, None, None] * Rb.T + w3[:, None, None] * np.eye(3); tot += w1 + w2 + w3; ju[a + l], ju[m + l], ju[f + l] = A_, m1, f1
    return X, RT + (1 - tot)[:, None, None] * np.eye(3), ju
# de las piezas solo sirve lo que se ve: las capas de dentro confundirían al envolver
Z = np.load(NPZ); LZ = np.load(LUZ); no_ = [str(x) for x in Z['nomb']]; PA = [k for k, g_ in zip(no_, Z['grupo']) if str(g_)]; NP = len(PA) + 1; ide = np.array([PA.index(k) + 1 if str(g_) else 0 for k, g_ in zip(no_, Z['grupo'])])[Z['p']]; piel_ = np.isin(Z['p'], [i for i, k in enumerate(no_) if k in ('piel', 'pelo')])
z = Z['v'].astype(float); hz = z[:, 2]; visto = (LZ['lejos'] > .16) & (LZ['cerca'] > .22); ss = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1))
z = np.c_[z[:, 0], z[:, 2], -z[:, 1]]; z[:, 1] -= z[:, 1].min()
en = lambda p: p[(np.abs(p[:, 0]) < .012) & (p[:, 1] < 1.05) & (p[:, 1] > .6)][:, 1].min()
def corte(p, h_, brazo):
    q = p[np.abs(p[:, 1] - h_) < .008]; q = q[q[:, 0] > .004]; u = .5
    if h_ > .6:
        k = np.sort(q[:, 0]); k = k[(k > .10) & (k < .5)]; d = np.diff(k)
        if len(d) and d.max() > .004: u = k[d.argmax()] + 1e-4
    q = q[q[:, 0] > u] if brazo else q[q[:, 0] < u]
    if not brazo and h_ > iM: q = q[q[:, 0] < .08]
    return (q.min(0) + q.max(0)) / 2 if len(q) > 15 else np.full(3, np.nan)
di = dict(brazo=[np.array([.16, -1, -.02]), np.array([.10, -1, .04])], pierna=[np.array([.02, -1, 0]), np.array([.02, -1, 0])])
for vuelta in range(9):
    Xd, RT, ju = postura(di); suelo = Xd[:, 1].min(); X = np.c_[Xd[:, 0], Xd[:, 1] - suelo, Xd[:, 2]] / 10; jy = {k: (v[1] - suelo) / 10 for k, v in ju.items()}; iM = en(X)
    fy = PchipInterpolator([0, .075, .435, .795, 1.385, 1.524], [0, jy['footL'], jy['lowerleg01L'], iM, jy['upperarm01L'], jy['upperarm01L'] + .145]); zz = np.c_[z[:, 0] * ANCHO, fy(z[:, 1]), z[:, 2] * ANCHO]
    YS = np.linspace(iM + .03, jy['upperarm01L'] - .06, 22); dz = gau(np.array([corte(X, h, 0)[2] - corte(zz, h, 0)[2] for h in YS]), 2, mode='nearest'); zz[:, 2] += np.interp(zz[:, 1], YS, dz)
    for g, (j1, j2, j3), br in (('brazo', ('upperarm01', 'lowerarm01', 'wrist'), 1), ('pierna', ('upperleg01', 'lowerleg01', 'foot'), 0)):
        er = []
        for t in (0, 1):
            y0, y1 = jy[(j1, j2)[t] + 'L'], jy[(j2, j3)[t] + 'L']; hs = [y0 + (y1 - y0) * f for f in ((.55, .75, .95) if t == 0 else (.5, .75, 1.))]; e = np.nanmean([(corte(zz, h, br) - corte(X, h, br)) / f for h, f in zip(hs, (.55, .75, .95) if t == 0 else (.5, .75, 1.))], 0) * [1, 0, 1] * 10
            if t: e = e - er[0]
            er.append(e)
        for t in (0, 1): d = di[g][t] / np.linalg.norm(di[g][t]); L = np.linalg.norm(ju[(j2, j3)[t] + 'L'] - ju[(j1, j2)[t] + 'L']); n = d * L + np.nan_to_num(er[t]) * .7; di[g][t] = n / np.linalg.norm(n)
        if vuelta in (0, 8): print(g, 'desvío mm', [(e * 10).round(1).tolist() for e in er], [d.round(3).tolist() for d in di[g]])
Jp = {l: (ju['upperarm01' + l], ju['lowerarm01' + l], ju['wrist' + l]) for l in 'LR'}
fz = Z['f']; nz = normales(zz, fz); mitad = (zz[:, 0] > -.012) & visto; ZZ, NZ, IZ = zz[mitad], nz[mitad], ide[mitad].astype(int); HZ = LZ['cerca'][mitad]; TZ = Z['t'][mitad]; arbol = cKDTree(ZZ)
esp = np.array([1., 1, 1])
def cerca(p, n, k=10, umbral=.2):
    """punto y normal de la escultura junto a p, trabajando siempre en el lado izquierdo"""
    s = np.where(p[:, 0] < 0, -1., 1.)[:, None] * [1, 0, 0] + [0, 1, 1]; p, n = p * s, n * s
    d, i = arbol.query(p, k=k, workers=-1); c = (NZ[i] * n[:, None]).sum(2); w = np.where(c > umbral, 1 / (d + .0015) ** 2 * np.clip(c, 0, 1), 0); t = w.sum(1); v = (c > umbral).mean(1) > .2; w[t > 0] /= t[t > 0, None]; w[~v] = 0
    return ((ZZ[i] * w[..., None]).sum(1)) * s, ((NZ[i] * w[..., None]).sum(1)) * s, v, i, w, d
# dónde manda la escultura: ni cabeza, ni manos, ni dedos de los pies
paso = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1))
cu_y = (jo('neck01')[1] - suelo) / 10; mu_y = (Jp['L'][2][1] - suelo) / 10; brazo = np.clip(H('ant1', 'ant2', 'mano', 'bra2'), 0, 1)
sg_y = jy['upperarm01L']; mezcla = brazo * 0 + np.clip(H('bra1') + H('bra2') + .5 * H('homb'), 0, 1); axila = np.exp(-((mezcla - .5) / .3) ** 2) * paso(.05, .09, sg_y - X[:, 1]) * (np.abs(X[:, 0]) > .08) * (X[:, 1] > iM + .2); axila = np.clip(suave(axila, 12) * 1.5, 0, 1)
nuca = 1 - paso(.06, .115, np.abs(X[:, 0])); alto = cu_y - .02 - .055 * nuca
KM = (1 - paso(0, 1, (X[:, 1] - alto) / .06)) * (1 - paso(.0, .05, (mu_y + .045 - X[:, 1])) * (brazo > .5)) * paso(.05, .15, X[:, 1]) * (1 - H('mano')) * (1 - np.clip(OJ_V, 0, 1)) * (1 - .9 * axila); KM = np.clip(suave(KM, 10), 0, 1)
# ——— envolver: el cuerpo se pega a la escultura, cada vez con más detalle ———
W0 = X.copy(); pol = 1 - paso(.05, .11, np.hypot(np.hypot(X[:, 0] / 1.0, X[:, 1] - iM), (X[:, 2]) * .8))  # el pliegue de la ingle no se copia
for it, k in enumerate([60] * 6 + [30] * 6 + [14] * 6 + [6] * 5 + [3] * 3):
    n = normales(W0); p, _, v, _, _, d = cerca(W0, n); v = v & (d[:, 0] < .05); w = (KM * v)[:, None]; de = (p - W0) * w; de = suave(de, k) / np.maximum(suave(w, k), .15) * KM[:, None]; W0 = W0 + de * .8
p, _, v, _, _, d = cerca(W0, normales(W0)); q = d[KM > .9, 0] * 1000; print('separación mm', np.percentile(q, [50, 90, 99]))
W0 = W0 * (1 - .6 * pol[:, None]) + suave(W0, 30) * .6 * pol[:, None]
lisa = np.zeros(len(V)); I0, I1 = A.nonzero(); larg = lambda q: np.linalg.norm(q[I0] - q[I1], axis=1)
def alisa(m_, k):
    global W0, lisa
    m_ = np.clip(suave(m_, 5), 0, 1); lisa = np.maximum(lisa, m_); W0 = W0 * (1 - m_[:, None]) + suave(W0, k) * m_[:, None]
alisa(np.exp(-((X[:, 1] - alto - .03) / .045) ** 2) * (np.abs(X[:, 0]) < .15) * (H('bra1') < .2) * 1.2, 45); alisa(axila * 1.3, 90)
for _ in range(3):  # donde la malla quedó estirada o arrugada, se vuelve al cuerpo articulado
    ra = larg(W0) / larg(X); mx = np.zeros(len(V)); np.maximum.at(mx, I0, np.where((ra > 2.1) | (ra < .33), 1., 0)); mx *= (KM > .05) * (H('mano') < .1) * (X[:, 1] > .15) * (np.linalg.norm(dv := W0 - X, axis=1) > .004); print('estirados', int(mx.sum())); alisa(np.clip(suave(mx, 6) * 4, 0, 1), 60)
es = cKDTree(X).query(X * [-1, 1, 1])[1]; dW = W0 - X; dW = (dW + dW[es] * [-1, 1, 1]) / 2; W0 = X + dW
# de vuelta a la postura de reposo
V0 = V.copy(); V = V + np.einsum('nij,nj->ni', RT, dW) * 10
np.savez(SAL + '/base.npz', V=V, V0=V0, RT=RT, X=X, W0=W0, P=P, Q=Q, KM=KM, OJ_V=OJ_V, zz=zz.astype('f4'), alto=alto, juntas=json.dumps({k: list(v) for k, v in J.items()}), huesos=HU, cabezas=json.dumps({b: E['bones'][b]['head'] for b in E['bones']})); print('base')
