"""Estatua que se mueve: cuerpo articulado de MakeHuman (CC0) con la anatomía de nuestra escultura esculpida encima.
La forma se envuelve sobre la escultura y su relieve fino se graba en mapas (normales, luz ambiente y músculo).
uso: maniqui.py carpeta_makehuman escultura.npz carpeta_salida
Unidades: decímetros, Y arriba, mira a +Z, izquierda en +X."""
import sys, json, numpy as np
from scipy import sparse
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator
D, NPZ, SAL = sys.argv[1:4]; ANCHO = 1.045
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
Z = np.load(NPZ); z = Z['v'].astype(float); hz = z[:, 2]; ss = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((t - a) / (b - a), 0, 1))
# a la escultura se le deshace la torsión
z[:, 0] -= .012 * np.sin(np.clip((hz - .1) / 1.3, 0, 1) * np.pi); z[:, 2] -= z[:, 0] * .055 * ss(.95, 1.3, hz); an = -(np.radians(11) * ss(.86, 1.32, hz) - np.radians(3)); x, y = z[:, 0].copy(), z[:, 1].copy(); z[:, 0] = x * np.cos(an) - y * np.sin(an); z[:, 1] = x * np.sin(an) + y * np.cos(an)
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
    fy = PchipInterpolator([0, .075, .462, .80, 1.335, 1.474], [0, jy['footL'], jy['lowerleg01L'], iM, jy['upperarm01L'], jy['upperarm01L'] + .145]); zz = np.c_[z[:, 0] * ANCHO, fy(z[:, 1]), z[:, 2] * ANCHO]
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
fz = Z['f']; nz = normales(zz, fz); mitad = zz[:, 0] > -.012; ZZ, NZ, IZ = zz[mitad], nz[mitad], Z['id'][mitad].astype(int); HZ = Z['hueco'][mitad]; arbol = cKDTree(ZZ)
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
# ——— pelo de escultura clásica: rizos en espiral sobre el cráneo ———
CR = np.array([0, 8.2, .55]); fi = np.arange(190); f_ = np.arccos(1 - 2 * (fi + .5) / 190); g_ = np.pi * (1 + 5 ** .5) * fi; azar = np.random.default_rng(8); DR = np.c_[np.cos(g_) * np.sin(f_), np.cos(f_), np.sin(g_) * np.sin(f_)] + azar.normal(0, .045, (190, 3)); DR /= np.linalg.norm(DR, axis=1, keepdims=True); GR = azar.choice([-1, 1], 190); FR = azar.uniform(0, 6.28, 190)
def linea(p):
    """1 dentro del pelo"""
    fi_ = np.degrees(np.arctan2(np.abs(p[:, 0]), p[:, 2] - .45)); y = np.interp(fi_, [0, 14, 34, 52, 66, 76, 88, 100, 118, 150, 180], [8.93, 8.98, 9.0, 8.84, 8.55, 8.12, 8.12, 8.3, 7.72, 7.5, 7.46]) + .035 * np.sin(fi_ * .31) + .025 * np.sin(fi_ * .83 + 1)
    m = paso(-.03, .10, p[:, 1] - y); d = np.sqrt(((np.abs(p[:, 0]) - .80) / .30) ** 2 + ((p[:, 1] - 8.02) / .38) ** 2 + ((p[:, 2] - .40) / .30) ** 2); return m * paso(1., 1.25, d)
def rizo(p):
    d = p - CR; d = d / np.linalg.norm(d, axis=1, keepdims=True); c = d @ DR.T; o = np.argpartition(-c, 3, 1)[:, :3]; h = np.zeros(len(p)); H_ = np.full(len(p), -9.)
    for k in range(3):
        q = o[:, k]; D_ = DR[q]; t1 = np.cross(D_, [.3, 1, .2]); t1 /= np.linalg.norm(t1, axis=1, keepdims=True); t2 = np.cross(D_, t1); u, v = (d * t1).sum(1), (d * t2).sum(1); r = np.hypot(u, v) / .19; th = np.arctan2(v, u) * GR[q] + FR[q]
        dom = np.sqrt(np.clip(1 - (r * .82) ** 2, 0, 1)); es_ = np.sin(2 * th + r * 9.5); mech = np.sin(6 * th + r * 27); g = .17 * dom + (.030 * es_ + .007 * mech) * paso(.03, .3, r) * paso(1.25, .9, r); H_ = np.maximum(H_, g)
    return H_ + .02
pelo_v = linea(V) * H('cuello') * (1 - np.clip(OJ_V, 0, 1)); V = V + normales(suave(V, 8)) * (pelo_v * rizo(V) * .9)[:, None]
# ——— vértices únicos por textura ———
esq = Q.ravel(); tq = QT.reshape(-1, 2); cl = np.c_[esq, np.round(tq * 8192).astype(int)]; _, i1, inv = np.unique(cl, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); QQ = inv.reshape(-1, 4); de_v = esq[i1]; TX = tq[i1]; print('con costuras', len(de_v)); assert len(de_v) < 65536
# ——— grabado ———
R = 2048; T3 = np.r_[QQ[:, [0, 1, 2]], QQ[:, [0, 2, 3]]]; px = np.c_[TX[:, 0], 1 - TX[:, 1]] * R - .5
tri = np.full((R, R), -1, np.int32); ba = np.zeros((R, R, 2), np.float32); a_, b_, c_ = (px[T3[:, i]] for i in range(3)); ar2 = (b_[:, 0] - a_[:, 0]) * (c_[:, 1] - a_[:, 1]) - (b_[:, 1] - a_[:, 1]) * (c_[:, 0] - a_[:, 0])
lo = np.floor(np.minimum(np.minimum(a_, b_), c_)).astype(int); hi = np.ceil(np.maximum(np.maximum(a_, b_), c_)).astype(int); solape = 0
for t in range(len(T3)):
    if abs(ar2[t]) < 1e-9: continue
    x0, y0 = np.maximum(lo[t], 0); x1, y1 = np.minimum(hi[t], R - 1); xx, yy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); A_, B_, C_ = a_[t], b_[t], c_[t]
    u = ((B_[0] - xx) * (C_[1] - yy) - (B_[1] - yy) * (C_[0] - xx)) / ar2[t]; v = ((C_[0] - xx) * (A_[1] - yy) - (C_[1] - yy) * (A_[0] - xx)) / ar2[t]; m = (u >= -.001) & (v >= -.001) & (u + v <= 1.001)
    if m.any(): yy, xx = yy[m], xx[m]; tri[yy, xx] = t; ba[yy, xx, 0] = u[m]; ba[yy, xx, 1] = v[m]
ys, xs = np.nonzero(tri >= 0); t = tri[ys, xs]; bb = np.c_[ba[ys, xs], 1 - ba[ys, xs].sum(1)]; vt3 = de_v[T3[t]]; print('téxeles', len(t), len(t) / R / R)
itp = lambda q: (q[vt3] * bb.reshape(len(bb), 3, *([1] * (q.ndim - 1)))).sum(1)
Nw, Nr = normales(W0), normales(V); pw, nw, nr, km = itp(W0), itp(Nw), itp(Nr), itp(KM); nw /= np.linalg.norm(nw, axis=1, keepdims=True); nr /= np.linalg.norm(nr, axis=1, keepdims=True)
sal = [cerca(q, n, 8, .0) for q, n in zip(np.array_split(pw, 12), np.array_split(nw, 12))]; _, nd, va, iz, wz, dz = (np.concatenate(k) for k in zip(*sal))
RTx = np.concatenate([(RT[v3] * b3[:, :, None, None]).sum(1) for v3, b3 in zip(np.array_split(vt3, 20), np.array_split(bb, 20))]); nd = np.einsum('nij,nj->ni', RTx, nd); nd /= np.linalg.norm(nd, axis=1, keepdims=True) + 1e-9
ac = (np.einsum('nij,nj->ni', RTx, nw) * nd).sum(1); kk = km * va * paso(.15, .55, ac) * (1 - paso(.012, .03, dz[:, 0])) * (1 - .8 * itp(pol)) * (1 - itp(lisa)); nf = nr * (1 - kk[:, None]) + nd * kk[:, None]; nf /= np.linalg.norm(nf, axis=1, keepdims=True)
# músculo por téxel: mayoría ponderada
votos = np.zeros((len(t), 26), np.float32); idz = IZ[iz]
for k in range(8): np.add.at(votos, (np.arange(len(t)), idz[:, k]), wz[:, k])
votos[:, 0] *= .8; mu = votos.argmax(1); mu[(km < .5) | ~va] = 0
xs_, zs_ = Jp['L'][0][0] / 10, Jp['L'][0][2] / 10; an = np.degrees(np.arctan2(pw[:, 2] - zs_ + .004, np.abs(pw[:, 0]) - xs_ + .025)); de_ = (mu >= 8) & (mu <= 10); mu[de_] = np.where(an[de_] > 34, 8, np.where(an[de_] < -38, 10, 9))  # el hombro se reparte en tres
PV = itp(V); pm = (itp(H('cuello')) > .5) & (PV[:, 1] > 7.2) & (itp(OJ_V) < .5); pr = np.nonzero(pm)[0]; lp = linea(PV[pr]); pr = pr[lp > .001]; b_ = PV[pr]; e_ = .012; n0 = nr[pr]; t1 = np.cross(n0, [.31, .2, .93]); t1 /= np.linalg.norm(t1, axis=1, keepdims=True); t2 = np.cross(n0, t1); alt = lambda q: linea(q) * rizo(q); g1 = (alt(b_ + t1 * e_) - alt(b_ - t1 * e_)) / (2 * e_); g2 = (alt(b_ + t2 * e_) - alt(b_ - t2 * e_)) / (2 * e_); r_ = b_ - CR; r_ /= np.linalg.norm(r_, axis=1, keepdims=True); mz = linea(b_)[:, None]; bs = n0 * (1 - mz) + r_ * mz; nf[pr] = bs - t1 * g1[:, None] * .85 - t2 * g2[:, None] * .85; nf /= np.linalg.norm(nf, axis=1, keepdims=True)
hon = (HZ[iz] * wz).sum(1) * va; hon = np.clip(1 - np.clip(hon, 0, 24) / 26, .3, 1) * km + 1 - km; hon = hon; hon[pr] *= np.clip(.42 + alt(b_) * 3.6, .35, 1) * mz[:, 0] + 1 - mz[:, 0]
np.savez(SAL + '/paso.npz', V=V, Q=Q, QQ=QQ, de_v=de_v, TX=TX, W0=W0, P=P, KM=KM, OJ_V=OJ_V, ys=ys, xs=xs, nf=nf, mu=mu, hon=hon, pw=pw, km=km, X=X, juntas=json.dumps({k: list(v) for k, v in J.items()}))

# ——— luz ambiente: Cycles, con el cuerpo en reposo ———
import bpy
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter
bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; v = V[de_v]; me = bpy.data.meshes.new('a'); me.from_pydata([(x, -z_, y) for x, y, z_ in v], [], QQ.tolist()); me.polygons.foreach_set('use_smooth', np.ones(len(QQ), bool)); uv = me.uv_layers.new(name='u'); uv.data.foreach_set('uv', TX[QQ.ravel()].astype(np.float32).ravel()); o = bpy.data.objects.new('a', me); s.collection.objects.link(o)
im = bpy.data.images.new('ao', 1024, 1024, float_buffer=True); mt = bpy.data.materials.new('m'); mt.use_nodes = True; nt = mt.node_tree.nodes.new('ShaderNodeTexImage'); nt.image = im; mt.node_tree.nodes.active = nt; me.materials.append(mt); s.world = bpy.data.worlds.new('w'); s.world.light_settings.distance = 1.3; s.render.engine = 'CYCLES'; s.cycles.samples = 24; o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO', margin=8); ao = np.array(im.pixels, np.float32).reshape(1024, 1024, 4)[::-1, :, 0]; ao = gaussian_filter(ao, .9); ao = np.asarray(Image.fromarray(ao).resize((R, R), Image.BICUBIC)); print('luz', ao[ys, xs].mean())
hay = np.zeros((R, R), bool); hay[ys, xs] = True; ds, (iy, ix_) = distance_transform_edt(~hay, return_indices=True)
def llena(q, fondo=0): m = np.full((R, R), fondo, np.uint8); m[ys, xs] = q; m = m[iy, ix_]; m[ds > 14] = fondo; return m
g_ = np.zeros((R, R), np.float32); g_[ys, xs] = hon; g_ = gaussian_filter(np.where(hay, g_, g_[iy, ix_]), 2.5); hon = np.where(itp(H('cuello')) > .5, hon, g_[ys, xs])
capas = [llena(np.round(nf[:, e] * 127 + 128), 128) for e in range(3)] + [llena(np.round(np.clip(np.maximum(np.clip(ao[ys, xs], 0, 1) ** .9, .62 * itp(H('cuello')) * (1 - .5 * itp(H('cuello')) * (pw[:, 1] < cu_y + .06))) * hon, 0, 1) * 255), 255)]
Image.fromarray(np.vstack([np.hstack(capas[:2]), np.hstack(capas[2:])])).save(SAL + '/relieve.webp', quality=86, method=5); m2 = llena(mu)[::2, ::2]; h2 = (ds < 14)[::2, ::2]; mejor = np.zeros((R // 2, R // 2), np.float32); mL = np.zeros((R // 2, R // 2), np.uint8); h3 = gaussian_filter(h2.astype(np.float32), 5) + 1e-3
for k in range(26):  # bordes limpios entre músculos
    g_ = gaussian_filter((m2 == k).astype(np.float32) * h2, 5) / h3; c_ = g_ > mejor; mL[c_] = k; mejor[c_] = g_[c_]
Image.fromarray(mL * 10).save(SAL + '/musculo.webp', lossless=True, method=6); Image.fromarray(np.dstack(capas[:3])).save(SAL + '/n.png', compress_level=1)
import os; print({f: os.path.getsize(SAL + '/' + f) // 1024 for f in ('relieve.webp', 'musculo.webp')})

# ——— malla ———
tx = np.clip((np.c_[TX[:, 0], 1 - TX[:, 1]] * R).astype(int), 0, R - 1); mm = mL[tx[:, 1] // 2, tx[:, 0] // 2].astype(int); idv = np.zeros(len(V), int); idv[de_v] = mm; uno = suave(np.eye(26)[idv], 9); cen = uno[np.arange(len(V)), idv]; idv[P[:, HU.index('cuello')] > .5] = 0
top4 = np.argsort(-P, 1)[:, :4]; pq = np.take_along_axis(P, top4, 1); pq /= pq.sum(1, keepdims=True); pq = np.round(pq * 255).astype(int); pq[:, 0] += 255 - pq.sum(1)
NV = normales(V); T3 = np.r_[QQ[:, [0, 1, 2]], QQ[:, [0, 2, 3]]]; ce = V[de_v][T3].mean(1); fondo = (np.abs(ce[:, 0]) < .30) & (ce[:, 1] > 7.45) & (ce[:, 1] < 7.95) & (ce[:, 2] < 1.15) & (ce[:, 2] > .3); T3 = T3[~fondo]; print('boca por dentro', fondo.sum())
or_ = np.lexsort((T3[:, 0],)); esc = np.abs(V).max(); jt = lambda b: jo(b).round(4).tolist()
cab = dict(v=len(de_v), t=len(T3), escala=float(esc), suelo=float(V[:, 1].min()), huesos=HU, juntas={**{k: jt(b) for k, b in dict(pelvis='root', esp1='spine05', esp2='spine03', esp3='spine01', cuello='neck01').items()}, **{f'{k}.{l}': jt(f'{b}.{l}') for l in 'LR' for k, b in dict(clav='clavicle', homb='shoulder01', bra1='upperarm01', bra2='upperarm02', ant1='lowerarm01', ant2='lowerarm02', mano='wrist', mus1='upperleg01', mus2='upperleg02', pie1='lowerleg01', pie='foot', dedos='toe2-1').items()}, **{f'{k}.{l}': np.round(J[f'{k}.{l}'], 4).tolist() for l in 'LR' for k in ('agarre', 'eje')}})
ht = json.dumps(cab, separators=(',', ':')).encode(); ht += b' ' * (-(len(ht) + 4) % 4); d_ = de_v
bl = [np.c_[np.round(V[d_] / esc * 32767), np.round(cen[d_] * 32767)].astype('<i2'), np.c_[top4, pq][d_].astype('u1'), np.round(np.c_[TX[:, 0], 1 - TX[:, 1]] * 65535).astype('<u2'), np.c_[np.round(NV[d_] * 127), idv[d_]].astype('i1'), T3[or_].astype('<u2')]
bi = len(ht).to_bytes(4, 'little') + ht + b''.join(b.tobytes() for b in bl); open(SAL + '/cuerpo.bin', 'wb').write(bi); import gzip; open(SAL + '/cuerpo.sgz', 'wb').write(gzip.compress(bi, 9, mtime=0)); print('malla', len(bi) // 1024, os.path.getsize(SAL + '/cuerpo.sgz') // 1024)
