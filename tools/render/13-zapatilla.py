"""Zapatilla de entrenar modelada por SAYAGO: entresuela de espuma, suela, pala de punto con refuerzos, puntera, talonera, lengüeta y cordones de verdad. Sustituye a la horma de MakeHuman; el calcetín se queda.
uso: 13-zapatilla.py atleta.bin salida.bin zapato.webp"""
import sys, json, gzip, os, numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter; from scipy.spatial import cKDTree; from PIL import Image, ImageDraw, ImageFont
BIN, SAL, TEX = sys.argv[1:4]; AQ = os.path.dirname(os.path.abspath(__file__)); s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
b = open(BIN, 'rb').read(); n = int.from_bytes(b[:4], 'little'); C = json.loads(b[4:4 + n]); o = 4 + n; nv = C['v']
def lee(t, k):
    global o
    a = np.frombuffer(b, t, nv * k, o).reshape(nv, k).copy(); o += a.nbytes; return a
pos, peso, trato, dato, uvq = lee('<i2', 4), lee('u1', 8), lee('u1', 4), lee('i1', 4), lee('<u2', 2); f = np.frombuffer(b, '<u2' if C['ancho'] == 2 else '<u4', C['t'] * 3, o).reshape(-1, 3).astype(int); SU = C['suelo']; E_ = C['escala']
uv = uvq / 65535; zap = (trato[:, 2] == 228) & ~((uv[:, 0] > .76) & (uv[:, 1] > .84)); f = f[~zap[f].all(1)]
# el calcetín: dentro de la zapatilla se recoge, y arriba queda por fuera de la pierna. El pelo, más corto y pegado al cráneo
P_ = pos[:, :3] * E_ / 32767; cal_ = (trato[:, 2] == 228) & (uv[:, 0] > .76) & (uv[:, 1] > .84)
for l in (1, -1):
    k = np.flatnonzero(cal_ & (P_[:, 0] * l > 0)); y_ = P_[k, 1] - SU; den_ = s(1.02, .78, y_)[:, None]; P_[k] += (np.c_[np.full(len(k), 2.0 * l), P_[k, 1], np.full(len(k), .22 + 0 * y_)] - P_[k]) * den_ * .42; ce_ = np.array([np.median(P_[k[y_ > 1.6], 0]), 0, np.median(P_[k[y_ > 1.6], 2])]); r_ = (P_[k] - ce_) * [1, 0, 1]; P_[k] += r_ / (np.linalg.norm(r_, axis=1, keepdims=True) + 1e-9) * (.045 * s(1.5, 2.2, y_))[:, None]
pe_ = (trato[:, 2] <= 200) * trato[:, 2] / 200. * (P_[:, 1] > 7.55); P_ -= dato[:, :3] / 127. * (pe_ * .042 * s(8.0, 8.7, P_[:, 1]))[:, None]
pos[:, :3] = np.round(P_ / E_ * 32767)
# ——— planta ———
Z0, Z1 = -.56, 2.50; L = Z1 - Z0; K = 84; KT = [0, .012, .05, .13, .28, .45, .60, .72, .84, .93, .98, 1]
cx = lambda t: 2.0 + .03 * s(.1, .6, t) - .10 * s(.62, 1, t); fue = lambda t: np.interp(t, KT, [0, .15, .29, .37, .385, .44, .555, .59, .52, .36, .19, 0]); den = lambda t: np.interp(t, KT, [0, .15, .29, .36, .355, .345, .42, .49, .47, .37, .21, 0])
def contorno(cre=0.):
    t = .5 - .5 * np.cos(np.linspace(0, np.pi, 200)); x = np.r_[cx(t) + fue(t), (cx(t) - den(t))[::-1][1:-1]]; z = np.r_[Z0 + t * L, (Z0 + t * L)[::-1][1:-1]]; p = np.c_[x, z]
    for _ in range(6): p = .25 * np.roll(p, 1, 0) + .5 * p + .25 * np.roll(p, -1, 0)
    d = np.r_[0, np.cumsum(np.linalg.norm(np.roll(p, -1, 0) - p, axis=1))]; q = np.linspace(0, d[-1], K + 1)[:-1]; pp = np.vstack([p, p[:1]]); p = np.c_[np.interp(q, d, pp[:, 0]), np.interp(q, d, pp[:, 1])]; ta = np.roll(p, -1, 0) - np.roll(p, 1, 0); no = np.c_[ta[:, 1], -ta[:, 0]]; no /= np.linalg.norm(no, axis=1, keepdims=True); no *= np.sign(((p - p.mean(0)) * no).sum(1).mean()); return p + no * cre, no
P0, N0 = contorno(); tt = (P0[:, 1] - Z0) / L
base = lambda t: .22 * s(.77, 1.02, t) ** 1.3 + .15 * s(.17, -.01, t) ** 1.3; alto = lambda t: np.interp(t, [0, .1, .3, .5, .7, .85, 1], [.47, .46, .40, .345, .315, .335, .40]); 
mallas = []  # (v, uv, tri, tela) — cada una con sus normales suaves
def rejilla(V, U, cierra=True, vuelta=False):
    """V: filas x columnas x 3"""
    r, c = V.shape[:2]; i = np.arange(r * c).reshape(r, c); a, b_, d, e = i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]; t = np.r_[np.c_[a.ravel(), b_.ravel(), d.ravel()], np.c_[a.ravel(), d.ravel(), e.ravel()]]; mallas.append((V.reshape(-1, 3), U.reshape(-1, 2), t[:, ::-1] if vuelta else t))
cie = lambda a: np.concatenate([a, a[:1]], 0); uk = np.linspace(0, 1, K + 1)
# ——— entresuela: abajo entra, a media altura abomba con dos surcos y arriba recoge el pie ———
PER = [(.0, -.055), (.015, -.02), (.05, .015), (.20, .045), (.34, .035), (.40, .012), (.46, .032), (.70, .036), (.88, .012), (.97, -.02), (1.0, -.05)]; tal = s(.30, .02, tt); fil = []
for h, x in PER: q = P0 + N0 * (x + .05 * tal * np.sin(np.pi * min(1, h * 1.2)) + .02)[:, None] if np.ndim(x + tal) else 0; y = base(tt) + (alto(tt) - base(tt)) * h; fil.append(np.c_[q[:, 0], y, q[:, 1]])
W = np.stack([cie(q) for q in fil]); rejilla(W, np.stack([np.c_[uk, np.full(K + 1, .615 - .125 * h)] for h, _ in PER]))
# suela y tapa
for k, (fi, v_) in enumerate(((fil[0], 0), (fil[-1], 1))):
    ce = np.c_[cx(np.clip(tt, .06, .94)), fi[:, 1] - (.012 if k else 0), Z0 + np.clip(tt, .06, .94) * L]; V = np.stack([cie(fi), cie(fi * .5 + ce * .5), cie(ce)]); U = np.stack([.01 + (V[..., 2] - Z0 + .05) / (L + .1) * .66, .665 + (V[..., 0] - 1.35) / 1.35 * .33], -1); rejilla(V, U, vuelta=not k)
# ——— pala: del borde de la entresuela a la boca, una curva por cada dirección ———
CB = np.array([2.005, .20]); an = np.arctan2(P0[:, 0] - 2.0, P0[:, 1] - .35); boca = np.c_[CB[0] + .405 * np.sin(an), CB[1] + np.where(np.cos(an) > 0, .60, .60) * np.cos(an)]; fre, tra = s(.25, .95, np.cos(an)), s(.35, .98, -np.cos(an)); hb = 1.00 + .30 * fre + .34 * tra; pu = P0 + N0 * -.028; h0 = alto(tt) - .05; d = np.linalg.norm(pu - boca, axis=1); u = (boca - pu) / d[:, None]
B1 = np.c_[-.035 - .05 * tra + .0 * fre, h0 + .30 + .20 * tra - .02 * fre]; B2 = np.c_[d * (.42 - .30 * (1 - fre)) - .02 * tra, .80 + .14 * tra + .0 * fre + .10 * (1 - fre)]; B3 = np.c_[d, hb]; B0 = np.c_[0 * d, h0]; NV = 18; vv = np.linspace(0, 1, NV); fil = []
pala = lambda v: (1 - v) ** 3 * B0 + 3 * v * (1 - v) ** 2 * B1 + 3 * v * v * (1 - v) * B2 + v ** 3 * B3
for v in vv: q = pala(v); p = pu + u * q[:, :1]; fil.append(np.c_[p[:, 0], q[:, 1], p[:, 1]])
# acolchado de la boca, que vuelve hacia dentro
for dx, dy in ((.020, .030), (.055, .034), (.085, .005), (.095, -.06), (.10, -.30)): fil.append(np.c_[boca[:, 0] + u[:, 0] * dx, hb + dy, boca[:, 1] + u[:, 1] * dx])
W = np.stack([cie(q) for q in fil]); NF = len(fil); rejilla(W, np.stack([np.c_[uk, np.full(K + 1, .455 * (1 - i / (NF - 1)) + .005)] for i in range(NF)])); PALA = W
ARR = cKDTree(np.concatenate(fil[:NV])[:, [0, 2]]); TOD = np.concatenate(fil[:NV])
def sobre(x, z): d_, i = ARR.query(np.c_[x, z], 5); w = 1 / (d_ + .01) ** 2; return (TOD[i][..., 1] * w).sum(1) / w.sum(1)
# ——— lengüeta ———
r_, c_ = 14, 9; zz = np.linspace(1.42, .72, r_); V = np.zeros((r_, c_, 3))
for i, z in enumerate(zz):
    k = i / (r_ - 1); an_ = .17 + .05 * k; x = np.linspace(-1, 1, c_); zt = max(z, .80) - .14 * max(0, k - .84) / .16; ho = sobre(np.full(c_, 1.985), np.full(c_, max(z, .84))) + .012 + .30 * s(.70, 1, k) * np.ones(c_); V[i] = np.c_[1.985 + an_ * x, ho - .055 * x ** 2 - .02 * (np.abs(x) > .95), np.full(c_, zt)]
U = np.stack(np.broadcast_arrays(.725 + .27 * np.linspace(0, 1, c_)[None], .645 + .075 * np.linspace(0, 1, r_)[:, None]), -1); rejilla(V, U); rejilla(V - [0, .05, 0.03], U, vuelta=True)
# ——— cordones ———
def tubo(p, r, uv_, m=6):
    p = np.asarray(p, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); a = np.cross(t, [0, 1, 0]); a /= np.linalg.norm(a, axis=1, keepdims=True) + 1e-9; c = np.cross(a, t); g = np.linspace(0, 2 * np.pi, m + 1); V = p[:, None] + r * (np.cos(g)[None, :, None] * a[:, None] * 1.5 + np.sin(g)[None, :, None] * c[:, None] * .8); rejilla(V, np.broadcast_to(np.array(uv_, float), V.shape[:2] + (2,)).copy() + np.stack(np.broadcast_arrays(np.linspace(0, .02, len(p))[:, None], np.linspace(0, .008, m + 1)[None]), -1), vuelta=True)
CO, OJ = (.735, .75), []
fz = np.linspace(1.40, .88, 6)
for i, z in enumerate(fz):
    a = .19 + .012 * i; OJ += [(1.985 - a, z), (1.985 + a, z)]
    for sg in (1, -1):
        if i == len(fz) - 1: break
        q = np.linspace(0, 1, 8); x = 1.985 + sg * a * (1 - 2 * q); zc = z + (fz[i + 1] - z) * q; y = sobre(x, zc) + .030 + .022 * np.sin(np.pi * q) * (1 if sg > 0 else .4); tubo(np.c_[x, y, zc], .017, CO)
q = np.linspace(0, 1, 10); z = fz[-1]; tubo(np.c_[1.985 + .25 * (1 - 2 * q), sobre(1.985 + .25 * (1 - 2 * q), np.full(10, z)) + .05, np.full(10, z)], .018, CO); 
for sg in (1, -1):  # la lazada, caída a los lados, y las puntas
    q = np.linspace(0, 1, 13); g = q * 2 * np.pi; x = 1.985 + sg * (.02 + .17 * (1 - np.cos(g)) / 2 * 1.5); zc = z + .02 + .085 * np.sin(g) + .05 * (1 - np.cos(g)) / 2; tubo(np.c_[x, sobre(x, zc) + .055 + .02 * np.sin(np.pi * q), zc], .015, CO); q = np.linspace(0, 1, 9); x = 1.985 + sg * (.01 + .20 * q); zc = z + .06 + .20 * q; tubo(np.c_[x, sobre(x, zc) + .04, zc], .014, CO)
x = 1.985; tubo([[x - .05, float(sobre([x], [z])[0]) + .07, z + .01], [x, float(sobre([x], [z])[0]) + .085, z + .015], [x + .05, float(sobre([x], [z])[0]) + .07, z + .01]], .030, CO)
# tirador del talón
q = np.linspace(-1, 1, 9); V = np.stack([np.c_[2.0 + .085 * q, 1.26 + dy + 0 * q, Z0 + dz + .02 * q ** 2] for dy, dz in ((-.10, .015), (.0, .02), (.12, .055), (.17, .085), (.13, .115), (.02, .10))]); rejilla(V, np.stack([np.c_[.90 + .04 * (q + 1), np.full(9, .74 + .015 * i)] for i in range(6)]), vuelta=True)
# ——— todo junto, con normales suaves dentro de cada pieza ———
vs, us, ts, ns, m0 = [], [], [], [], 0
for v, u_, t in mallas:
    g = np.unique(np.round(v * 2000).astype(int), axis=0, return_inverse=True)[1].ravel(); nn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); N = np.stack([sum(np.bincount(g[t[:, i]], nn[:, e], g.max() + 1) for i in range(3)) for e in range(3)], 1)[g]; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12; sg_ = np.sign((N * (v - np.array([2.0, .45 if len(vs) < 4 else -9, .9 if len(vs) < 4 else v[:, 2].mean()]))).sum(1).mean()); N *= sg_; t = t if sg_ > 0 else t[:, ::-1]; vs.append(v); us.append(u_); ts.append(t + m0); ns.append(N); m0 += len(v)
v, u_, t, N = np.concatenate(vs), np.concatenate(us), np.concatenate(ts), np.concatenate(ns)
v[:, 1] += SU
HU = C['huesos']; todo = []; nn_ = nv
def une(l):
    e = np.array([l, 1, 1]); vv_ = v * e; de = s(1.30, 1.78, vv_[:, 2]) * (1 - .5 * s(-7.55, -7.2, vv_[:, 1])); x = 'L' if l > 0 else 'R'; w = np.zeros((len(v), 8), int); w[:, 0] = HU.index('pie.' + x); w[:, 1] = HU.index('dedos.' + x); w[:, 5] = np.round(de * 255); w[:, 4] = 255 - w[:, 5]; return vv_, N * e, w, t if l > 0 else t[:, ::-1]
P2 = pos[:, :3] * E_ / 32767; ESC = max(E_, float(np.abs(v).max())); bl = [[np.c_[np.round(P2 / ESC * 32767), pos[:, 3]]], [peso], [trato], [dato], [uvq]]; F = [f]
for l in (1, -1):
    a, n_, w, t_ = une(l); bl[0].append(np.c_[np.round(a / ESC * 32767), np.zeros(len(a))]); bl[1].append(w); bl[2].append(np.c_[np.full(len(a), 255), np.zeros(len(a)), np.full(len(a), 228), np.zeros(len(a))]); bl[3].append(np.c_[np.round(n_ * 127), np.zeros(len(a))]); bl[4].append(np.round(np.clip(u_, 0, 1) * 65535)); F.append(t_ + nn_); nn_ += len(a)
F = np.concatenate(F); usa = np.unique(F); re = np.full(nn_, -1); re[usa] = np.arange(len(usa)); F = re[F]; bl = [np.concatenate(q)[usa] for q in bl]; C.update(v=len(usa), t=len(F), escala=ESC, ancho=4 if len(usa) > 65535 else 2); print('malla', C['v'], C['t'], 'zapatilla', len(v), 'puntos')
ca = os.path.dirname(BIN) + '/calor12.bin'; q = np.r_[np.fromfile(ca, 'u1'), np.zeros(nn_ - nv, 'u1')][usa] if os.path.exists(ca) and os.path.getsize(ca) == nv else None
if q is not None: q.tofile(os.path.dirname(SAL) + '/calor14.bin'); print('calor', len(q))
h = json.dumps(C, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 8); bi = len(h).to_bytes(4, 'little') + h + b''.join(x.astype(q).tobytes() for x, q in zip(bl, ('<i2', 'u1', 'u1', 'i1', '<u2'))) + F.astype('<u4' if C['ancho'] == 4 else '<u2').tobytes(); open(SAL, 'wb').write(bi); open(SAL.replace('.bin', '.sgz'), 'wb').write(gzip.compress(bi, 9, mtime=0))
# ——— dibujo: se pinta cada punto del atlas según el sitio del pie en que cae ———
T = 1024; src = open(AQ + '/6-maniqui.py').read(); exec(src[src.index('def raster'):src.index('T, Bc = raster')]); Tz, Bz = raster(u_, t, T); y, x = np.nonzero(Tz >= 0); q = Tz[y, x]; w = Bz[y, x].astype(float); p = (v[t[q]] * w[..., None]).sum(1); nz = (N[t[q]] * w[..., None]).sum(1); al = p[:, 1] - SU; zz = p[:, 2]; U_, V_ = (x + .5) / T, (y + .5) / T; tz = (zz - Z0) / L; lad = p[:, 0] - cx(tz)
rng = np.random.default_rng(4); mot = lambda g: (lambda a: (a / a.std())[y, x])(gaussian_filter(rng.standard_normal((T, T)), g))
col = np.zeros((len(p), 3)); rel = np.full(len(p), .5); NEG, GRA, BLA, BRA = (np.array(c) for c in ([.017, .0175, .019], [.050, .052, .056], [.70, .69, .665], [.86, .20, .025]))
pa_ = V_ < .47; pun = .5 + .5 * np.sin(zz * 92 + 2.4 * np.sin(al * 60)) * np.sin(al * 88 + lad * 40); col[pa_] = (NEG * (.7 + .9 * pun[:, None]))[pa_]; rel[pa_] = (.40 + .16 * pun)[pa_]
def capa(m, c, r, bor=None):
    m = np.clip(m, 0, 1) * pa_; col[:] = col * (1 - m[:, None]) + np.asarray(c) * m[:, None]; rel[:] = rel * (1 - m) + r * m
fu = GRA * (1 + .10 * mot(1.2))[:, None]; pt = s(.020, -.020, al - (.80 - .36 * s(.98, .74, tz) + .02)) * s(.735, .755, tz + .05 * (al - .5)); capa(pt, fu, .62)  # puntera
gu = s(.012, -.012, al - (.60 - .16 * s(.15, .55, tz))) * s(.76, .73, tz); capa(gu, fu * .8, .60)  # refuerzo bajo
co_ = s(.012, -.012, tz - (.20 - .10 * (al - .5))) * s(1.24, 1.20, al); capa(co_, fu * 1.1, .64)  # talonera
oj = s(.02, -.02, np.abs(p[:, 0] - 1.985) - .30) * s(.02, -.02, .145 - np.abs(p[:, 0] - 1.985)) * s(1.60, 1.54, zz) * s(.74, .80, zz); capa(oj, fu * .75, .60); gar = s(.012, -.012, np.abs(p[:, 0] - 1.985) - .15) * s(1.52, 1.47, zz) * s(.70, .76, zz) * (al > .7); capa(gar, NEG * .6, .30)
for (ox, oz) in OJ: d_ = np.hypot(p[:, 0] - ox, zz - oz); capa(s(.032, .026, d_) * (al > .7), GRA * 3.2, .75); capa(s(.016, .011, d_) * (al > .7), NEG * .3, .2)
for k in range(2):  # dos trazos en brasa, por fuera y por dentro
    c0 = .43 + k * .085 - .24 * (al - .75); m = s(.020, .014, np.abs(tz - c0) * 1.0 - .006) * s(.46, .50, al) * s(1.02, .97, al) * (np.abs(lad) > .22); capa(m, BRA, .68)
cos_ = lambda e: np.exp(-((e) / .006) ** 2) * (np.sin(zz * 70 + al * 70) > -.3)
for e in (al - (.60 - .16 * s(.15, .55, tz)) + .035, tz * L - (.20 - .10 * (al - .5)) * L + .04): m = cos_(e) * pa_ * (al < 1.2) * .6; col[:] = col * (1 - m[:, None]) + GRA * 2.6 * m[:, None]; rel[:] -= .10 * m
bo = pa_ & (V_ < .455 * (1 - (NV - 1) / (NF - 1)) + .02); col[bo] = NEG * .8 * (1 + .2 * mot(.8)[bo])[:, None]; rel[bo] = .5
en_ = (V_ > .475) & (V_ < .64) & (U_ <= 1); hh = (.615 - V_) / .125; col[en_] = (BLA * (1 + .015 * mot(1.0))[:, None])[en_]; rel[en_] = .5
su_ = en_ & (hh < .115); col[su_] = NEG * 1.3; m = np.exp(-((hh - .125) / .018) ** 2) * en_; col *= (1 - .55 * m)[:, None]; m = np.exp(-((hh - .40) / .02) ** 2) * en_; col *= (1 - .35 * m)[:, None]
ta_ = en_ & (tz < .30) & (hh > .5) & (hh < .80); ra = np.sin((zz * 26 + np.abs(lad) * 0)) ; m = s(.75, .95, ra) * ta_; rel -= .22 * m; col *= (1 - .30 * m)[:, None]; m = np.exp(-((hh - .93) / .022) ** 2) * en_; col[:] = col * (1 - m[:, None]) + BRA * m[:, None]
pl = (V_ >= .66) & (U_ < .69); go = .5 + .5 * np.tanh(6 * np.sin(zz * 26 + 6 * np.abs(p[:, 0] - 2))); col[pl] = (NEG * (1.0 + .8 * go)[:, None])[pl]; rel[pl] = (.35 + .3 * go)[pl]; m = pl & (np.abs(tz - .5) < .09) & (np.abs(lad) < .2); col[m] = BRA * .5
le = (U_ > .70) & (V_ > .64) & (V_ < .725); col[le] = (NEG * (1 + .8 * pun)[:, None])[le]; cd = (U_ > .72) & (V_ > .735) & (V_ < .775) & (U_ < .80); col[cd] = BLA * .92; tr_ = (U_ > .88) & (V_ > .73) & (V_ < .835); col[tr_] = BRA * .9
im = np.zeros((T, T, 4)); sr = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 0, None) ** (1 / 2.4) - .055); im[y, x, :3] = sr(np.clip(col, 0, 1)); im[y, x, 3] = np.clip(rel, 0.02, 1); i = distance_transform_edt(Tz < 0, return_distances=False, return_indices=True); im = im[tuple(i)]
# calcetín: canalé blanco con dos aros
Y, X = np.mgrid[int(.84 * T):T, int(.75 * T):T]; v0 = (Y / T - .84) / .16; ca = np.sin(X * .40); c = BLA * .86 * (.93 + .07 * ca)[..., None]; r0 = .5 + .16 * ca; im[int(.84 * T):T, int(.75 * T):T, :3] = sr(np.clip(c, 0, 1)); im[int(.84 * T):T, int(.75 * T):T, 3] = r0
Image.fromarray(np.round(np.clip(im, 0, 1) * 255).astype('u1'), 'RGBA').save(TEX, quality=90, method=6, exact=True); print(TEX, os.path.getsize(TEX) // 1024, 'KB')
