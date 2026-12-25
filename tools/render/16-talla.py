"""Talla de persona: el cuerpo venía de un atlas inflado (43 cm entre hombros, 122 de pecho, brazo corto). Aquí el hombro entra, el brazo recupera su largo y pecho, brazo y antebrazo pierden volumen.
Codo, mano, cadera y pierna no se mueven: posturas, agarres y aparatos siguen valiendo. Va el último.
uso: 16-talla.py atleta.bin calor.bin salida.bin salida-calor.bin"""
import sys, json, gzip, numpy as np
from scipy import sparse
ENT, CAL, SAL, SCA = sys.argv[1:5]
b = open(ENT, 'rb').read(); n = int.from_bytes(b[:4], 'little'); C = json.loads(b[4:4 + n]); nv = C['v']; o = 4 + n; cu = b[o:]; J = C['juntas']; HU = C['huesos']
pos = np.frombuffer(cu, '<i2', nv * 4).reshape(-1, 4).copy(); pe = np.frombuffer(cu, 'u1', nv * 8, nv * 8).reshape(-1, 8); trato = np.frombuffer(cu, 'u1', nv * 4, nv * 16).reshape(-1, 4); dato = np.frombuffer(cu, 'i1', nv * 4, nv * 20).reshape(-1, 4).copy()
tri = np.frombuffer(cu, '<u2' if C['ancho'] == 2 else '<u4', C['t'] * 3, nv * 28).reshape(-1, 3).astype(int)
P = pos[:, :3] / 32767 * C['escala']; W = np.zeros((nv, len(HU))); np.add.at(W, (np.arange(nv)[:, None], pe[:, :4]), pe[:, 4:] / 255.); W /= W.sum(1, keepdims=True); ix = {h: i for i, h in enumerate(HU)}
s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); j = lambda h: np.array(J[h])
HOMBRO = np.array([-.27, .05, 0]); BRAZO, ANTE, FONDO = .91, .94, .93
D = np.zeros((nv, 3)); y = P[:, 1]
# tronco: se estrecha poco a poco desde la cintura hasta los hombros; el fondo del pecho, algo menos
wt = W[:, [ix[h] for h in ('esp1', 'esp2', 'esp3', 'cuello', 'clav.L', 'clav.R', 'homb.L', 'homb.R')]].sum(1); al = s(1.9, 4.9, y) * (1 - s(6.35, 7., y)); k = np.clip(np.abs(P[:, 0]) / j('bra1.L')[0], 0, 1.15)
D[:, 0] += wt * al * np.sign(P[:, 0]) * HOMBRO[0] * k; D[:, 1] += wt * al * HOMBRO[1] * k; D[:, 2] -= wt * al * (1 - FONDO) * (P[:, 2] - J['esp3'][2])
for l, g in (('L', 1), ('R', -1)):
    a, c, m = j('bra1.' + l), j('ant1.' + l), j('mano.' + l); m0 = HOMBRO * [g, 1, 1]
    def eje(a, c): d = c - a; L = np.linalg.norm(d); u = d / L; t = (P - a) @ u; return t / L, P - a - t[:, None] * u
    t, r = eje(a, c); w = W[:, ix['bra1.' + l]] + W[:, ix['bra2.' + l]]; D += w[:, None] * ((1 - np.clip(t, 0, 1))[:, None] * m0 - (1 - (BRAZO + (ANTE - BRAZO) * np.clip(t, 0, 1)))[:, None] * r)
    t, r = eje(c, m); w = W[:, ix['ant1.' + l]] + W[:, ix['ant2.' + l]]; D -= (w * (1 - ANTE) * (1 - s(.55, 1., t)))[:, None] * r
    for h, q in (('homb', j('homb.' + l)[0] / a[0]), ('clav', j('clav.' + l)[0] / a[0])): J[f'{h}.{l}'] = [round(x, 4) for x in j(f'{h}.{l}') + m0 * q]
    J['bra2.' + l] = [round(x, 4) for x in j('bra2.' + l) + m0 * (1 - np.linalg.norm(j('bra2.' + l) - a) / np.linalg.norm(c - a))]; J['bra1.' + l] = [round(x, 4) for x in a + m0]
# los puntos repetidos por la costura se mueven juntos, y el cambio no deja escalones
k = np.unique(np.round(P * 2000).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); m = k.max() + 1; cuantos = np.bincount(k, minlength=m); f = k[tri]; A = sparse.coo_matrix((np.ones(3 * len(f)), (f.ravel(), np.roll(f, 1, 1).ravel())), (m, m)).tocsr(); A = ((A + A.T) > 0).astype(float); A = sparse.diags(1 / np.maximum(np.asarray(A.sum(1)).ravel(), 1)) @ A
junta = lambda x: np.stack([np.bincount(k, x[:, c], m) / cuantos for c in range(3)], 1); d = junta(D); fijo = np.linalg.norm(d, axis=1) < 1e-5
for _ in range(14): d = .5 * d + .5 * (A @ d); d[fijo] = 0
Q = P + d[k]
# la normal gira lo que gira la superficie: se conserva la horneada
def normales(X): x = junta(X); q = np.zeros((m, 3)); c = np.cross(x[f[:, 1]] - x[f[:, 0]], x[f[:, 2]] - x[f[:, 0]]); [np.add.at(q, f[:, i], c) for i in range(3)]; return q / np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9)
N = dato[:, :3] / 127.; N2 = N + (normales(Q) - normales(P))[k]; N2 /= np.linalg.norm(N2, axis=1, keepdims=True); mueve = np.linalg.norm(d[k], axis=1) > 1e-4; dato[mueve, :3] = np.round(N2[mueve] * 127)
pos[:, :3] = np.round(Q / C['escala'] * 32767); print('cambia', mueve.sum(), 'de', nv, 'puntos; lo que más,', round(float(np.linalg.norm(d, axis=1).max()), 3), 'dm')
# el tríceps arde en el vientre, no en el tendón: con el codo encendido parecía una lesión
ca = np.frombuffer(open(CAL, 'rb').read(), 'u1').astype(float).copy(); TRI = [int(x) for x in sys.argv[5].split(',')] if len(sys.argv) > 5 else []
for l in 'LR':
    a, c = j('bra1.' + l), j('ant1.' + l); u = c - a; t = (Q - a) @ u / (u @ u); q = np.isin(trato[:, 3], TRI) & (W[:, ix['bra1.' + l]] + W[:, ix['bra2.' + l]] + W[:, ix['ant1.' + l]] > .5); ca[q] *= 1 - s(.62, .88, t[q])
np.round(ca).astype('u1').tofile(SCA)
h = json.dumps(C, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 8); bi = len(h).to_bytes(4, 'little') + h + pos.tobytes() + cu[nv * 8:nv * 20] + dato.tobytes() + cu[nv * 24:]
open(SAL, 'wb').write(bi); open(SAL.replace('.bin', '.sgz'), 'wb').write(gzip.compress(bi, 9, mtime=0)); print(len(bi) // 1024, 'KB')
