"""Gesto de la cara: dos formas guardadas por punto, apretar (el esfuerzo) y cerrar los párpados. Salen de las unidades de expresión de MakeHuman (CC0), movidas con su propio esqueleto.
Se guardan detrás de los triángulos, seis bytes por punto, solo de los puntos que se mueven.
uso: 15-gesto.py atleta.bin carpeta_makehuman carpeta_poseunits salida.bin"""
import bpy, sys, json, gzip, os, re as rx, numpy as np
from scipy import sparse; from scipy.spatial import cKDTree
BIN, MH, PU, SAL = sys.argv[1:5]; AQ = os.path.dirname(os.path.abspath(__file__)); D = MH
src = open(AQ + '/4-esqueleto.py').read(); exec(src[src.index('V, F, FT'):src.index('# ——— huesos que se mueven')])
us = np.unique(F); re = -np.ones(len(V), int); re[us] = np.arange(len(us)); exec(src[src.index('def subdivide'):src.index('M, Q = subdivide')]); M, Q = subdivide(re[F], len(us))
sk = json.load(open(MH + '/default.mhskel')); BO = sk['bones']; jun = lambda n: V0[np.array(sk['joints'][n])].mean(0)
# unidades de expresión: un fotograma por gesto, giros en ejes del mundo
t = open(PU + '/face-poseunits.bvh').read(); nom, can = [], []
for m in rx.finditer(r'(ROOT|JOINT)\s+(\S+)|CHANNELS\s+(\d)\s+([^\n]+)', t[:t.index('MOTION')]):
    if m[2]: nom.append(m[2])
    else: can.append(m[4].split())
fr = [np.array(l.split(), float) for l in t[t.index('Frame Time'):].split('\n')[1:] if l.strip()]; UN = [q.strip() for q in json.load(open(PU + '/face-poseunits.json'))['framemapping']]
from scipy.spatial.transform import Rotation as Ro
def giros(i):
    o, r = 0, {}
    for n_, c in zip(nom, can): v = fr[i][o:o + len(c)]; o += len(c); k = [j for j, q in enumerate(c) if 'rot' in q]; r[n_] = Ro.from_euler(''.join(c[j][0] for j in k).upper(), v[k], degrees=True)
    return r
R0 = giros(0); US = {u: giros(i) for i, u in enumerate(UN)}
orden = []; 
def mete(n_):
    if n_ in orden: return
    if BO[n_]['parent']: mete(BO[n_]['parent'])
    orden.append(n_)
for n_ in BO: mete(n_)
def forma(g):
    G = {}
    for n_ in orden:
        q = Ro.identity()
        for u, w in g.items():
            if n_ in US[u]: q = Ro.from_rotvec((US[u][n_] * R0[n_].inv()).as_rotvec() * w) * q
        h = jun(BO[n_]['head']); L = np.eye(4); L[:3, :3] = q.as_matrix(); L[:3, 3] = h - L[:3, :3] @ h; G[n_] = (G[BO[n_]['parent']] if BO[n_]['parent'] else np.eye(4)) @ L
    v = np.zeros_like(V0); s_ = np.zeros(len(V0))
    for b_, w in W.items():
        if b_ not in G: continue
        i = np.array([int(a) for a, _ in w]); k = np.array([c for _, c in w]); v[i] += (V0[i] @ G[b_][:3, :3].T + G[b_][:3, 3]) * k[:, None]; s_[i] += k
    ok = s_ > .5; r = np.zeros_like(V0); r[ok] = v[ok] / s_[ok, None] - V0[ok]; return M @ r[us]
dos = lambda u, w: {'Left' + u: w, 'Right' + u: w}
APRIETA = {**dos('BrowDown', 1.0), 'NoseWrinkler': .6, **dos('UpperLidClosed', .34), **dos('LowerLidUp', 1.0), **dos('CheekUp', .9), 'NasolabialDeepener': .6, 'MouthLeftPlatysma': .7, 'MouthRightPlatysma': .7, 'MouthLeftPullSide': .2, 'MouthRightPullSide': .2, 'lowerLipUp': .35}
CIERRA = {**dos('UpperLidClosed', 1.0), **dos('LowerLidUp', .25)}
FO = [forma(APRIETA), forma(CIERRA)]; A_ = M @ V0[us]; print('mueve', [np.linalg.norm(q, axis=1).max().round(3) for q in FO])
b = open(BIN, 'rb').read(); n = int.from_bytes(b[:4], 'little'); C = json.loads(b[4:4 + n]); o = 4 + n; nv = C['v']; C.pop('gesto', None)
cu = b[o:o + nv * 28 + C['t'] * 3 * C['ancho']]; P = np.frombuffer(b, '<i2', nv * 4, o).reshape(nv, 4)[:, :3] * C['escala'] / 32767; tr = np.frombuffer(b, 'u1', nv * 4, o + nv * 16).reshape(nv, 4)
k = np.flatnonzero((P[:, 1] > 6.6) & (tr[:, 2] != 228) & (tr[:, 2] <= 245) & (np.abs(P[:, 0]) < 1.2)); arb = cKDTree(A_ - [0, .12, 0]); d, i = arb.query(P[k], 4); print('distancia a la cara de MakeHuman', np.percentile(d[:, 0], [50, 90, 99]).round(3)); w = 1 / (d + .01) ** 2; w /= w.sum(1, keepdims=True); G = [(q[i] * w[..., None]).sum(1) for q in FO]

# el interior de la boca no se ve nunca, pero al apretar asomaría por la mejilla: se quitan los triángulos que no ve ningún rayo desde fuera
f = np.frombuffer(b, '<u2' if C['ancho'] == 2 else '<u4', C['t'] * 3, o + nv * 28).reshape(-1, 3).astype(int); from mathutils.bvhtree import BVHTree
ce = P[f].mean(1); caj = np.flatnonzero((np.abs(ce[:, 0]) < .5) & (ce[:, 1] > 7.05) & (ce[:, 1] < 7.62) & (ce[:, 2] > .3)); arbol = BVHTree.FromPolygons(P.tolist(), f[(P[f][..., 1] > 6.6).all(1)].tolist()); dirs = [np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)]) for a in np.radians(np.arange(-80, 81, 16)) for e in np.radians([-50, -25, 0, 25, 50])]
oc_ = np.array([all(arbol.ray_cast(tuple(ce[q] + d * .004), tuple(d), 5)[0] is not None for d in dirs) for q in caj]); fuera = np.zeros(len(f), bool); fuera[caj[oc_]] = True; print('interior de la boca', oc_.sum(), 'de', len(caj)); f = f[~fuera]; C['t'] = len(f); cu = cu[:nv * 28] + f.astype('<u2' if C['ancho'] == 2 else '<u4').tobytes()
sol = np.unique(np.round(P * 4000).astype(int), axis=0, return_inverse=True)[1].ravel()
def nor(p): q = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); n_ = np.stack([sum(np.bincount(sol[f[:, i]], q[:, e], sol.max() + 1) for i in range(3)) for e in range(3)], 1)[sol]; return n_ / (np.linalg.norm(n_, axis=1, keepdims=True) + 1e-12)
P1 = P.copy(); P1[k] += G[0]; DN = np.clip((nor(P1) - nor(P))[k], -1, 1)
mu = max(np.abs(q).max() for q in G); usa = np.max([np.linalg.norm(q, axis=1) for q in G], 0) > mu * .004; k = k[usa]; d8 = np.concatenate([np.round(q[usa] / mu * 127) for q in G] + [np.round(DN[usa] * 127)], 1).astype('i1')
oj = P[tr[:, 2] > 245]; oj = oj[oj[:, 0] > 0]; C['gesto'] = dict(n=len(k), escala=float(mu), ojo=[float((oj[:, e].max() + oj[:, e].min()) / 2) for e in range(3)]); print('puntos', len(k), 'escala', round(float(mu), 3), C['gesto'])
h = json.dumps(C, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 8); bi = len(h).to_bytes(4, 'little') + h + cu; bi += b'\0' * (-len(bi) % 4) + k.astype('<u4').tobytes() + d8.tobytes(); open(SAL, 'wb').write(bi); open(SAL.replace('.bin', '.sgz'), 'wb').write(gzip.compress(bi, 9, mtime=0)); print(len(bi) // 1024, 'KB')
