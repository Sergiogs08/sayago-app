"""Manos de verdad: quince falanges por mano en vez de un puño de una pieza. La malla queda en reposo con la mano abierta de MakeHuman (CC0) y aquí se calculan, por contacto,
los agarres que usa la app: los dedos se cierran falange a falange hasta tocar la barra y el pulgar cruza por encima.
uso: 12-manos.py atleta.bin carpeta_makehuman salida.bin [radio de la barra en dm]"""
import sys, json, gzip, os, numpy as np
from scipy import sparse; from scipy.spatial import cKDTree; from scipy.optimize import minimize
BIN, MH, SAL = sys.argv[1:4]; RB = float(sys.argv[4]) if len(sys.argv) > 4 else .155; AQ = os.path.dirname(os.path.abspath(__file__))
# la malla de MakeHuman con las mismas formas y el mismo puño que 4-esqueleto.py: V0 es la mano abierta y V la cerrada
D = MH; src = open(AQ + '/4-esqueleto.py').read(); exec(src[src.index('V, F, FT'):src.index('# ——— huesos que se mueven')]); FIN = [f'finger{f}-{k}' for f in range(1, 6) for k in (1, 2, 3)]
us = np.unique(F); re = -np.ones(len(V), int); re[us] = np.arange(len(us)); exec(src[src.index('def subdivide'):src.index('M, Q = subdivide')]); M, Q = subdivide(re[F], len(us))
w0 = np.zeros((len(V), 32)); ix = {f'{b}.{l}': i + 16 * (l == 'R') for l in 'LR' for i, b in enumerate(FIN + ['mano'])}
for b, w in W.items():
    n, l = (b.rsplit('.', 1) + [''])[:2]; c = ix.get(b) if n in FIN else ix[f'mano.{l}'] if n.startswith(('metacarpal', 'wrist')) else None
    if c is not None:
        for i, k in w: w0[int(i), c] += k
A_, B_, WF = M @ V0[us], M @ V[us], M @ w0[us]
# ——— el atleta ———
b = open(BIN, 'rb').read(); n = int.from_bytes(b[:4], 'little'); C = json.loads(b[4:4 + n]); o = 4 + n; nv = C['v']
def lee(t, k):
    global o
    a = np.frombuffer(b, t, nv * k, o).reshape(nv, k).copy(); o += a.nbytes; return a
pos, peso, trato, dato, uvq = lee('<i2', 4), lee('u1', 8), lee('u1', 4), lee('i1', 4), lee('<u2', 2); f = np.frombuffer(b, '<u2' if C['ancho'] == 2 else '<u4', C['t'] * 3, o).reshape(-1, 3).astype(int); P = pos[:, :3] * C['escala'] / 32767; HU = C['huesos']; J = {k: np.array(v) for k, v in C['juntas'].items()}
PE = np.zeros((nv, len(HU) + 30))
for c_ in range(4): np.add.at(PE, (np.arange(nv), peso[:, c_]), peso[:, 4 + c_] / 255)
NU = [f'd{q[6]}{q[8]}.{l}' for l in 'LR' for q in FIN]
for s, l in enumerate('LR'):
    im = HU.index('mano.' + l); k = np.flatnonzero(PE[:, im] > .02); src_ = np.flatnonzero(WF[:, 16 * s:16 * s + 16].sum(1) > .01); d, i = cKDTree(B_[src_]).query(P[k]); j = src_[i]; print('mano', l, len(k), 'puntos, distancia', np.percentile(d, [50, 99, 100]).round(4))
    w = WF[j, 16 * s:16 * s + 15]; ok = d < .06; w = w * ok[:, None]; mueve = (A_[j] - B_[j]) * ok[:, None]; P[k] += mueve; q = PE[k, im].copy(); t = np.minimum(w.sum(1), q); w = w * (t / np.maximum(w.sum(1), 1e-9))[:, None]; PE[k, im] -= t; PE[np.ix_(k, np.arange(len(HU) + 15 * s, len(HU) + 15 * s + 15))] = w
HU2 = HU + NU
for l in 'LR':
    for q in FIN: J[f'd{q[6]}{q[8]}.{l}'] = HD[f'{q}.{l}'][0]
# ——— agarres, en la mano izquierda ———
rt = lambda e, a: rot(np.asarray(e, float), a); mc = [HD[f'metacarpal{i}.L'][1] for i in (1, 2, 3, 4)]; anc = mc[0] - mc[3]; anc /= np.linalg.norm(anc); mu = HD['wrist.L'][0]; lar = np.mean(mc, 0) - mu; lar -= anc * (lar @ anc); lar /= np.linalg.norm(lar); pal = np.cross(lar, anc)
im = HU.index('mano.L'); ma = np.flatnonzero(PE[:, im] + PE[:, len(HU):len(HU) + 15].sum(1) > .5); X = P[ma]; WX = np.c_[PE[ma][:, len(HU):len(HU) + 15], 1 - PE[ma][:, len(HU):len(HU) + 15].sum(1)]; print('palma mira a', pal.round(2), 'largo de los dedos a', lar.round(2))
# la barra: apoyada en la raíz de los dedos, sin hundirse en la palma
eje_ = J['eje.L'] / np.linalg.norm(J['eje.L']); eje_ = anc; palma = X[(WX[:, 15] > .8)]; base = np.mean(mc, 0) - lar * .15
def libre(c, r, x): e = x - c; e = e - np.outer(e @ eje_, eje_); return np.linalg.norm(e, axis=1) - r
hs = np.linspace(0, 1.2, 241); hh = next(h for h in hs if np.percentile(np.minimum(libre(base + pal * h, RB, palma[np.abs((palma - base) @ eje_) < .5]), 0), .5) > -.025); BAR = base + pal * hh; print('barra a', round(float(hh), 3), 'dm del hueso; antes', J['agarre.L'].round(3), 'ahora', BAR.round(3))
def cadena(rs):
    """matrices de cada falange, con el giro propio de cada una (en ejes del reposo)"""
    m = []
    for d_ in range(5):
        g_ = np.eye(4)
        for k in range(3): h_ = J[f'd{d_ + 1}{k + 1}.L']; L = np.eye(4); L[:3, :3] = rs[d_ * 3 + k]; L[:3, 3] = h_ - rs[d_ * 3 + k] @ h_; g_ = g_ @ L; m.append(g_)
    return m + [np.eye(4)]
def piel(rs, k=None):
    x = X if k is None else X[k]; w = WX if k is None else WX[k]; h = np.c_[x, np.ones(len(x))]; return sum(w[:, i:i + 1] * (h @ m[:3].T) for i, m in enumerate(cadena(rs)))
di = lambda d_, k: (lambda a, b_: (b_ - a) / np.linalg.norm(b_ - a))(HD[f'finger{d_}-{k}.L'][0], HD[f'finger{d_}-{k}.L'][1])
FLEX = [np.cross(di(d_, k), pal) for d_ in range(1, 6) for k in (1, 2, 3)]; FLEX = [e / np.linalg.norm(e) for e in FLEX]
def cierra(dist, junta):
    """los tres giros de cada dedo a la vez: cada falange apoya su cara de dentro sin hundirse más de lo que cede la carne"""
    rs = [np.eye(3)] * 15
    for d_ in range(2, 6):
        u = di(d_, 1); u = u - pal * (u @ pal); ad = rt(pal, np.arctan2(np.cross(u, lar) @ pal, u @ lar) * junta); i = (d_ - 1) * 3; ve = []
        for k in range(3): h0, t0 = HD[f'finger{d_}-{k + 1}.L'][:2]; al = (X - h0) @ (t0 - h0) / ((t0 - h0) @ (t0 - h0)); ve.append(np.flatnonzero((WX[:, i + k] > .5) & (al > (.55, .2, .1)[k]) & (al < 1.2)))
        def pon(v): r = list(rs); r[i] = rt(FLEX[i], v[0]) @ ad; r[i + 1] = rt(FLEX[i + 1], v[1]); r[i + 2] = rt(FLEX[i + 2], v[2]); return r
        def co(v):
            r = pon(v); c = 0
            for k in range(3): d = np.sort(dist(piel(r, ve[k]))); m_ = d[:max(3, len(d) // 20)].mean(); c += (m_ + .018) ** 2 * (150 if m_ < -.018 else 60) * (1, 1, 1.4)[k]
            return c + .012 * (v[2] - .7 * v[1]) ** 2 + 3 * (np.clip(.15 - v, 0, None) ** 2).sum() + 3 * (np.clip(v - [1.2, 1.3, 1.2], 0, None) ** 2).sum()
        m_ = min((minimize(co, x0, method='Nelder-Mead', options=dict(maxiter=400, xatol=1e-3, fatol=1e-6)) for x0 in ([.8, .8, .7], [.5, .6, .8], [.3, .7, .9])), key=lambda q: q.fun); print('  dedo', d_, np.degrees(m_.x).round(), round(m_.fun, 4)); rs = pon(m_.x)
    return rs
def pulgar(rs, meta, dist, x0=(.3, .5, .3, .3), peso_meta=1.):
    e1 = FLEX[0]; ve = np.flatnonzero(WX[:, :3].sum(1) > .5); otros = piel(rs, np.flatnonzero(WX[:, 3:15].sum(1) > .5)); T = cKDTree(otros); ye = np.flatnonzero((WX[:, 2] > .7)); u3 = di(1, 3)
    def pon(v): r = list(rs); r[0] = rt(lar, v[1]) @ rt(e1, v[0]) @ rt(anc, v[4]); r[1] = rt(FLEX[1], v[2]); r[2] = rt(FLEX[2], v[3]); return r
    def co(v): x = piel(pon(v), ve); d = dist(x); dd = T.query(x)[0]; y = piel(pon(v), ye).mean(0); return 60 * np.clip(-.01 - d, 0, None).sum() + 6 * np.clip(.035 - dd, 0, None).sum() + 8 * peso_meta * np.linalg.norm(y - meta) + .25 * (np.clip(np.abs(v) - 1.0, 0, None) ** 2).sum() + 4 * (np.clip(-.15 - v[2], 0, None) + np.clip(-.15 - v[3], 0, None)) + .02 * (v ** 2).sum()
    rg = np.random.default_rng(3); mej = min((minimize(co, z, method='Powell', options=dict(maxiter=40, xtol=2e-3, ftol=1e-4)) for z in [np.r_[x0, 0]] + [rg.uniform([-.8, -1, -.1, -.1, -.8], [1, 1, .8, .8, .8]) for _ in range(4)]), key=lambda r: r.fun); m_ = piel(pon(mej.x), ye).mean(0); print('  pulgar', np.degrees(mej.x).round(), 'coste', round(mej.fun, 3), 'yema a', round(float(np.linalg.norm(m_ - meta)), 3)); return pon(mej.x)
AG = {}
cil = lambda c, r: lambda x: libre(c, r, x)
# puño sobre la barra: el pulgar monta sobre la falange media del índice
r_ = cierra(cil(BAR, RB), .9); y = piel(r_); ind = y[(WX[:, 5] > .6)].mean(0); cor = y[(WX[:, 8] > .6)].mean(0); s_ = (ind * .75 + cor * .25) - BAR; s_ -= eje_ * (s_ @ eje_); s_ /= np.linalg.norm(s_); AG['puno'] = pulgar(r_, ind * .6 + cor * .4 + s_ * .15, cil(BAR, RB), peso_meta=2.)
# palma en el suelo: dedos abiertos y planos
sue = np.percentile(palma @ pal, 99); plano = lambda x: sue - x @ pal; r_ = [np.eye(3)] * 15
for d_ in range(2, 6):
    i = (d_ - 1) * 3; r_[i + 1] = rt(FLEX[i + 1], -.04); r_[i + 2] = rt(FLEX[i + 2], -.03); ve = np.flatnonzero(WX[:, i:i + 3].sum(1) > .8)
    for an in np.linspace(-.6, .9, 150):
        r_[i] = rt(FLEX[i], an)
        if np.percentile(plano(piel(r_, ve)), 2) < -.015: break
    print('  abierta', d_, round(np.degrees(an)))
mej = min(((abs(np.percentile(plano(piel([rt(lar, a) @ rt(FLEX[0], q)] + r_[1:], np.flatnonzero(WX[:, 1:3].sum(1) > .8))), 3) + .01) + .02 * abs(a) + .02 * abs(q), a, q) for a in np.linspace(-.8, .8, 17) for q in np.linspace(-.6, .6, 13))); r_[0] = rt(lar, mej[1]) @ rt(FLEX[0], mej[2]); print('  pulgar abierto', np.degrees(mej[1:]).round()); AG['abierta'] = r_
# mano suelta, colgando
r_ = [np.eye(3)] * 15
for d_ in range(2, 6):
    u = di(d_, 1); u = u - pal * (u @ pal); ad = rt(pal, np.arctan2(np.cross(u, lar) @ pal, u @ lar) * .7)
    for k in range(3): i = (d_ - 1) * 3 + k; r_[i] = rt(FLEX[i], (.42, .62, .35)[k] * (.75 + .14 * d_)) @ (ad if k == 0 else np.eye(3))
r_[0] = rt(lar, .25) @ rt(FLEX[0], .1); r_[1] = rt(FLEX[1], .15); r_[2] = rt(FLEX[2], .25); AG['suelta'] = r_
def cuat(R):
    from scipy.spatial.transform import Rotation as Ro; return [round(float(x), 4) for x in Ro.from_matrix(R).as_quat()]
SUELO = pal * sue; pc = X[(WX[:, 15] > .8) & (X @ pal > sue - .12)].mean(0); pc = pc + pal * (sue - pc @ pal)
for l, s in (('L', 1), ('R', -1)): e = np.array([s, 1, 1]); J['agarre.' + l] = BAR * e; J['eje.' + l] = eje_ * e; J['palma.' + l] = pc * e; J['cara.' + l] = pal * e; J['larga.' + l] = lar * e
C['agarres'] = {k: [cuat(R) for R in v] for k, v in AG.items()}
# ——— se guarda ———
ig = np.unique(np.round(P * 4000).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); fi = ig[f]; nf = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]); nn = np.stack([sum(np.bincount(fi[:, i], nf[:, e], ig.max() + 1) for i in range(3)) for e in range(3)], 1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
to = PE[:, len(HU):].sum(1) > .001; dato[to, :3] = np.round(nn[ig][to] * 127); top = np.argsort(-PE, 1)[:, :4]; pq = np.take_along_axis(PE, top, 1); pq /= pq.sum(1, keepdims=True); pq = np.round(pq * 255).astype(int); pq[:, 0] += 255 - pq.sum(1)
pos[:, :3] = np.round(P / C['escala'] * 32767); C['huesos'] = HU2; C['juntas'] = {k: [round(float(x), 4) for x in v] for k, v in J.items()}
h = json.dumps(C, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 8); bi = len(h).to_bytes(4, 'little') + h + b''.join(x.tobytes() for x in (pos.astype('<i2'), np.c_[top, pq].astype('u1'), trato, dato.astype('i1'), uvq, f.astype('<u2' if C['ancho'] == 2 else '<u4'))); open(SAL, 'wb').write(bi); open(SAL.replace('.bin', '.sgz'), 'wb').write(gzip.compress(bi, 9, mtime=0)); print(SAL, len(bi) // 1024, 'KB')
