"""La cabeza del maniquí: un hombre cualquiera, con el pelo corto a máquina, cejas naturales y sombra de barba. No se parece a nadie.
uso: 17-cabeza.py atleta.bin cambio.npz base.obj makehuman/data piel-c.webp salida.bin salida-c.webp   (deja también los mapas piel-{u,v,f,t,m}.webp junto a la salida)"""
import sys, os, json, gzip, numpy as np
from scipy import sparse; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates; from PIL import Image
BIN, CAM, OBJ, MH, PC, SAL, SALC = sys.argv[1:8]; AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
DOS = lambda n, k: [(n.replace('*', l), k) for l in 'lr']
RASGOS = [('head/head-oval', .15), ('chin/chin-bones-incr', .30), ('chin/chin-prominent-incr', .20), ('chin/chin-height-incr', .15), ('eyebrows/eyebrows-trans-down', .25), ('mouth/mouth-lowerlip-volume-incr', .20), ('head/head-fat-decr', .15), ('mouth/mouth-angles-up', .14), ('mouth/mouth-scale-horiz-decr', .25), ('nose/nose-scale-horiz-decr', .10), *DOS('cheek/*-cheek-bones-incr', .12), *DOS('eyes/*-eye-height2-decr', .15)]
def suma(V, receta):
    d = np.zeros_like(V)
    for n, k in receta:
        for l in open(f'{MH}/targets/{n}.target'):
            a = l.split()
            if len(a) == 4 and l[0] != '#': d[int(a[0])] += k * np.array([float(x) for x in a[1:]])
    return d
V, F, OJ, g = [], [], [], None
for l in open(OBJ):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('g '): g = l[2:].strip()
    elif l.startswith('f ') and g in ('body', 'helper-l-eye', 'helper-r-eye'): F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]]); OJ.append(g != 'body')
V, F = np.array(V), np.array(F); us = np.unique(F); re = -np.ones(len(V), int); re[us] = np.arange(len(us)); src = open(AQ + '/4-esqueleto.py').read(); exec(src[src.index('def subdivide'):src.index('M, Q = subdivide')]); M, Q = subdivide(re[F], len(us))
from natural import forma, encaja
X = (M @ forma(V, MH)[us]); DX = M @ suma(V, RASGOS)[us]; EO = np.zeros(len(X), bool); EO[np.unique(Q[np.tile(OJ, 4)])] = True
# los rasgos se suavizan un punto (Taubin: alisa sin encoger), menos los párpados
eo = X[EO]; oy, oz = eo[:, 1].mean(), eo[:, 2].max(); ox = np.abs(eo[:, 0]).mean(); X2 = X + DX; ax, ay = np.abs(X[:, 0]), X[:, 1] - oy
E2 = np.r_[Q[:, [0, 1]], Q[:, [1, 2]], Q[:, [2, 3]], Q[:, [3, 0]]]; E2 = np.r_[E2, E2[:, ::-1]]; Ad = sparse.csr_matrix((np.ones(len(E2)), (E2[:, 0], E2[:, 1])), (len(X), len(X))); Ad.data[:] = 1; gd = np.asarray(Ad.sum(1)).ravel().clip(1)
fr = s(oz - .75, oz - .35, X[:, 2]); w = fr * np.clip(.30 - .30 * np.exp(-((ax - ox) / .24) ** 2 - (ay / .16) ** 2) + .15 * np.exp(-(ax / .34) ** 2 - ((ay + .78) / .18) ** 2), 0, 1) * s(-1.35, -1.0, ay) * ~EO
for _ in range(int(os.environ.get('LISO', 14))):
    for k in (.55, -.56): X2 += k * w[:, None] * (Ad @ X2 / gd[:, None] - X2)
DX = X2 - X; print('alisado', np.abs(DX).max(0).round(3))
# ——— el maniquí ———
b = open(BIN, 'rb').read(); n = int.from_bytes(b[:4], 'little'); C = json.loads(b[4:4 + n]); o = 4 + n; nv = C['v']; bl = {}
for k, t, c in (('pos', '<i2', 4), ('peso', 'u1', 8), ('trato', 'u1', 4), ('dato', 'i1', 4), ('uv', '<u2', 2)): bl[k] = np.frombuffer(b, t, nv * c, o).reshape(nv, c).copy(); o += bl[k].nbytes
f = np.frombuffer(b, '<u4' if C['ancho'] == 4 else '<u2', C['t'] * 3, o).reshape(-1, 3).astype(int); gesto = b[o + C['t'] * 3 * (4 if C['ancho'] == 4 else 2):]; P = bl['pos'][:, :3] * C['escala'] / 32767; uv = bl['uv'] / 65535
K = np.load(CAM); mv, L0 = K['mv'], K['luego']; cab0 = L0[:, 1] > 6.2; cz = (P[:, 1] > 6.6) & (np.hypot(P[:, 0], P[:, 2]) < 2.2) & (bl['trato'][:, 2] != 228); iz = np.flatnonzero(cz); i = np.flatnonzero(cab0)[cKDTree(L0[cab0]).query(P[iz])[1]]; mz = mv[i]
# el volumen de pelo de antes se quita: el pelo nuevo es otra malla
pel = bl['trato'][iz, 2]; P1 = P.copy(); P1[iz] = np.where((P[iz, 1] > 7.3)[:, None], L0[i], P[iz])
w = s(7.0, 7.6, L0[i, 1]); R, e, a, c = encaja(X[mz], P1[iz], w); print('encaje cabeza', e.round(3), 'resto dm', np.linalg.norm(e * (X[mz] - a) @ R + c - P1[iz], axis=1)[w > .9].mean().round(3))
P1[iz] += (e * DX[mz] @ R) * s(6.6, 7.05, P1[iz, 1])[:, None]; np.savez(os.path.dirname(SAL) + '/campo.npz', DX=DX, EO=EO)
# la mandíbula manda sobre el cuello: arriba, el cuello entra por los lados
yq, zq = P1[iz, 1], P1[iz, 2]; P1[iz, 0] *= 1 - .115 * s(6.65, 7.05, yq) * s(7.72, 7.32, yq) * s(.75, .25, zq - (yq - 7.2) * .5)
# el cráneo: sin el escalón donde nacía el pelo y con la coronilla redonda
g_ = np.unique(np.round(P1[iz] * 4000).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); ng = g_.max() + 1; pg = np.stack([np.bincount(g_, P1[iz][:, e], ng) / np.bincount(g_, minlength=ng) for e in range(3)], 1); re2 = -np.ones(nv, int); re2[iz] = g_; fg = re2[f]; fg = fg[(fg >= 0).all(1)]; ar = np.r_[fg[:, [0, 1]], fg[:, [1, 2]], fg[:, [2, 0]]]; ar = np.r_[ar, ar[:, ::-1]]
A2 = sparse.csr_matrix((np.ones(len(ar)), (ar[:, 0], ar[:, 1])), (ng, ng)); A2.data[:] = 1; gd2 = np.asarray(A2.sum(1)).ravel().clip(1); an_ = np.degrees(np.arctan2(np.abs(pg[:, 0]), pg[:, 2] - .55)); oreja_ = (np.abs(pg[:, 0]) > .74) & (np.abs(pg[:, 1] - 8.03) < .42) & (pg[:, 2] > .05) & (pg[:, 2] < 1.1)
wc = np.maximum(s(8.42, 8.62, pg[:, 1]), s(52, 66, an_) * s(7.35, 7.6, pg[:, 1])); wc = np.where(oreja_, 0, wc)
no_ear = ~oreja_ & (np.abs(pg[:, 1] - 8.42) < .10); X0, ZF, ZB = np.percentile(np.abs(pg[no_ear, 0]), 97), pg[no_ear, 2].max(), pg[no_ear, 2].min(); ce_ = np.array([0, 8.32, (ZF + ZB) / 2]); ra_ = np.array([X0 * 1.005, (pg[:, 1].max() - 8.32) * .925, (ZF - ZB) / 2 * 1.005]); print('cráneo', ra_.round(2)); d_ = (pg - ce_) / ra_; pe_ = 2.25; l_ = (np.abs(d_) ** pe_).sum(1) ** (1 / pe_); arriba = s(8.40, 8.66, pg[:, 1]) * ~oreja_; pg = pg * (1 - arriba[:, None]) + (ce_ + (pg - ce_) / l_[:, None]) * arriba[:, None]
for _ in range(14): pg += .5 * wc[:, None] * (A2 @ pg / gd2[:, None] - pg)
# pelo a máquina: dos dedos arriba, al uno en los lados
NAC = lambda an, y: np.clip((y - np.interp(an, [0, 14, 26, 36, 46, 54, 60, 66, 74, 84, 100, 116, 130, 150, 180], [8.74, 8.75, 8.82, 8.84, 8.70, 8.54, 8.33, 8.10, 7.98, 7.98, 8.10, 7.86, 7.54, 7.36, 7.34])) / np.interp(an, [0, 40, 56, 66, 80, 100, 120, 150, 180], [.10, .10, .16, .45, .72, .66, .70, .78, .80]), 0, 1)
an_ = np.degrees(np.arctan2(np.abs(pg[:, 0]), pg[:, 2] - .55)); cuan = NAC(an_, pg[:, 1]) * ~oreja_; al_ = (.022 * s(.0, .5, cuan) + .085 * s(8.55, 9.05, pg[:, 1]) * s(0, 1, cuan)); fu_ = pg - ce_; fu_ /= np.linalg.norm(fu_, axis=1, keepdims=True); pg += fu_ * al_[:, None]
P1[iz] = pg[g_]
# la luz tapada que se horneó con el pelo puesto: se reparte por la superficie
ao = np.bincount(g_, bl['trato'][iz, 0], ng) / np.bincount(g_, minlength=ng); fo = np.percentile(ao[wc > .9], 85); ao = ao * (1 - wc) + fo * wc
for _ in range(12): ao += .5 * (A2 @ ao / gd2 - ao)
bl['trato'][iz, 0] = np.round(ao[g_])
E_ = max(C['escala'], float(np.abs(P1).max()))
ig = np.unique(np.round(P1 * 4000).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); fi = ig[f]; nf = np.cross(P1[f[:, 1]] - P1[f[:, 0]], P1[f[:, 2]] - P1[f[:, 0]]); nn = np.stack([sum(np.bincount(fi[:, k], nf[:, q], ig.max() + 1) for k in range(3)) for q in range(3)], 1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12; bl['dato'][iz, :3] = np.round(nn[ig][iz] * 127); C['escala'] = E_; bl['pos'][:, :3] = np.round(P1 / E_ * 32767)
# ——— pintura ———
im = np.asarray(Image.open(PC).convert('RGB')).astype(float) / 255; LA = im.shape[0]; k = cz[f].all(1); ft = f[k]; src = open(AQ + '/6-maniqui.py').read(); exec(src[src.index('def raster'):src.index('T, Bc = raster')]); T, B = raster(uv, ft, LA); y, x = np.nonzero(T >= 0); t = ft[T[y, x]]; bc = B[y, x].astype(float); p = (P1[t] * bc[..., None]).sum(1); nz = (nn[ig][t] * bc[..., None]).sum(1)
lin = lambda c: np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4); sr = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, None) ** (1 / 2.4) - .055)
rng = np.random.default_rng(11)
def grano(g): a = gaussian_filter(rng.standard_normal((LA, LA)), g); return (a / a.std())[y, x]
def tupido(q, pas, giro=0.):
    """pelitos: trazos cortos sobre el plano (q0, q1), estirados en q1"""
    h = gaussian_filter(np.random.default_rng(int(pas * 97) + int(giro * 10)).standard_normal((700, 700)), (.75, 4.2)); h /= h.std(); c_, s_ = np.cos(giro), np.sin(giro); a, b_ = q[0] * c_ - q[1] * s_, q[0] * s_ + q[1] * c_; return map_coordinates(h, [(a * pas) % 699, (b_ * pas * .9) % 699], order=1, mode='wrap')
base = lin(im[y, x]); eo = P1[iz][EO[mz]]; ojo = (bl['trato'][t, 2] * bc).sum(1) > 245; X_, Y_, Z_ = p.T; ax = np.abs(X_); an = np.degrees(np.arctan2(ax, Z_ - .55)); OY = (eo[:, 1].max() + eo[:, 1].min()) / 2
pelo0 = (np.minimum(bl['trato'][t, 2], 200) * bc).sum(1) / 200 * ~ojo
# ——— piel limpia donde había pelo, cejas o patilla de antes ———
frente = (ax < .5) & (Y_ > OY + .32) & (Y_ < OY + .62) & (Z_ > .9) & (pelo0 < .02); TONO = np.median(base[frente], 0); lu = base @ [.3, .59, .11]; print('tono', TONO.round(3), 'frente', frente.sum())
ce0 = (np.abs(Y_ - (OY + .19)) < .13) & (ax > .05) & (ax < .60) & (Z_ > .9); sucio = np.clip(np.maximum(s(.02, .10, pelo0), s(.75, .55, lu / (TONO @ [.3, .59, .11])) * ((ce0 | ((an > 32) & (Y_ > OY - .45)))) * (np.hypot(ax - .32, Y_ - OY) > .15)), 0, 1) * ~ojo; sucio = np.maximum(sucio, s(78, 96, an) * s(6.75, 7.05, Y_) * ~ojo); sucio *= 1 - s(.95, .8, Z_ + ax * 0) * (np.abs(Y_ - 8.05) < .32) * (ax > .80)  # la oreja se queda como está
lim = np.flatnonzero((sucio < .01) & ~ojo & (Y_ > OY - .75) & (nz[:, 2] > -.2) & (np.abs(Y_ - OY) > .13)); lim = lim[(lu[lim] > .75 * (TONO @ [.3, .59, .11]))]; lim = rng.choice(lim, min(12000, len(lim)), False); su_ = np.flatnonzero(sucio > 0); d, i = cKDTree(p[lim]).query(p[su_], 120); w = 1 / (d + .06) ** 2; rel = np.tile(TONO, (len(p), 1)); rel[su_] = (base[lim][i] * w[..., None]).sum(1) / w.sum(1)[:, None]
limpia = rel * np.exp(np.c_[.02 * grano(9) + .03 * grano(2.5), -.03 * grano(9), -.03 * grano(9)]) * (1 + .03 * grano(.8))[:, None]; c = base * (1 - sucio[:, None]) + limpia * sucio[:, None]
cu_ = (np.hypot((ax - .29) / .27, (Y_ - OY - .02) / .17) < 1.25) & ~ojo & (Z_ > .8); lc = c @ [.3, .59, .11]; ga = np.clip((.72 * (TONO @ [.3, .59, .11]) / np.maximum(lc, 1e-3)), 1, 2.6) ** (.9 * s(1.25, .8, np.hypot((ax - .29) / .27, (Y_ - OY - .02) / .17))); c = np.where(cu_[:, None], c * ga[:, None], c)
or_ = (ax > .80) & (np.abs(Y_ - 8.03) < .36) & (Z_ > .15) & (Z_ < 1.0) & (sucio < .5); q = c[or_]; lq = q @ [.3, .59, .11]; c[or_] = (q * .55 + TONO * .45 * (lq / np.median(lq))[:, None]) * ((TONO @ [.3, .59, .11]) * .90 / np.median(lq)) ** 1.0 * np.array([1.02, .97, .96])
# piel pareja: ni nariz roja ni labios pintados; el volumen lo dibuja la luz
c *= np.array([1.22, 1.22, 1.25]); lisa = s(6.85, 7.35, Y_ + .25 * (1 - s(.2, .9, Z_))); uni = TONO * np.array([1.17, 1.18, 1.21]) * (1 + .020 * grano(6) + .018 * grano(1.2))[:, None]
BO = OY - .775; lab = s(.02, .07, base[:, 0] - base[:, 1] - .19) * (ax < .34) * (np.abs(Y_ - BO) < .17) * (Z_ > 1.); lab = gaussian_filter(np.bincount(y * LA + x, lab, LA * LA).reshape(LA, LA), 1.5)[y, x]
c = c * (1 - .72 * lisa * ~ojo)[:, None] + uni * (.72 * lisa * ~ojo)[:, None]; c *= np.exp(np.c_[-.10 * lab, -.42 * lab, -.34 * lab])
# pelo
OSC = np.array([.030, .020, .0135]); lad = np.arctan2(X_, Z_ - .35) * .85; sub = NAC(an, Y_ + .012 * tupido((lad, Y_), 260) + .010 * tupido((lad, Y_), 30)); arriba_ = s(.35, .75, nz[:, 1]); hz = (tupido((lad, Y_), 210) * .6 + tupido((lad, Y_), 250, .3) * .4) * (1 - arriba_) + (tupido((X_, Z_), 210, .15) * .6 + tupido((X_, Z_), 250, -.35) * .4) * arriba_
oreja = (ax > .80) & (np.abs(Y_ - 8.03) < .33) & (Z_ > .2) & (Z_ < .95); den = np.where(sub > 0, .10 + .87 * s(.04, .62, sub), 0) * s(0, .12, sub); den = np.clip(den * (1 + .34 * hz * (1 - .75 * s(.6, 1, sub))), 0, .97) * ~oreja * ~ojo; c = c * (1 - den[:, None]) + (OSC * np.exp(.30 * hz)[:, None]) * den[:, None]
# cejas: finas, con el pelo suelto en los bordes
u = (ax - .10) / .44; yc = OY + .125 + .060 * np.sin(np.clip(u, 0, 1) * 2.1) - .020 * s(.7, 1.05, u); gr = np.interp(u, [-.06, .06, .35, .65, .9, 1.04], [0, .030, .046, .040, .022, 0]); pe = tupido((ax * .6 + Y_ * 1.4, ax * 1.2 - Y_ * .5), 170, .25)
cej = s(1.45, .25, np.abs(Y_ - yc) / np.maximum(gr, 1e-4) + .22 * pe) * (gr > 0) * (Z_ > .8) * ~ojo; cej = np.clip(cej * (.78 + .16 * pe), 0, .92); c = c * (1 - cej[:, None]) + np.array([.036, .023, .015]) * cej[:, None]
# sombra de barba, afeitado de ayer
MEN = P1[iz][P1[iz, 2] > 1.1][:, 1].min(); borde = np.interp(ax, [0, .15, .30, .45, .58, .70, .80, .90], [BO - .10, BO - .08, BO + .03, BO + .10, BO + .20, BO + .36, BO + .62, BO + .9]); man_ = s(-.12, .20, borde - Y_) * s(-.16, .10, Y_ - np.interp(ax, [0, .3, .5, .7, .9], [MEN - .03, MEN, MEN + .10, MEN + .30, MEN + .55])) * s(.10, .70, Z_)
bi_ = np.exp(-((Y_ - (BO + .165 - .30 * np.clip(ax - .10, 0, 1) ** 1.3)) / .085) ** 2) * s(.40, .22, ax) * (Z_ > 1.1); bar = np.clip(np.maximum(man_, bi_), 0, 1) * (1 - np.clip(lab, 0, 1)) * ~ojo; pu = tupido((lad, Y_), 230, .1); c *= np.exp(-bar[:, None] * np.array([.30, .23, .17]) * (1 + .22 * pu)[:, None])
# ojos castaños y línea de pestañas
for l in (1, -1):
    k = ojo & (X_ * l > 0); vo = eo[eo[:, 0] * l > 0]; ce = (vo.max(0) + vo.min(0)) / 2; d = p[k] - ce; d /= np.linalg.norm(d, axis=1, keepdims=True); m = np.array([.03 * l, -.02, 1]); m /= np.linalg.norm(m); a = np.degrees(np.arccos(np.clip(d @ m, -1, 1))); az = np.arctan2(d[:, 1], d[:, 0]); ra = .5 + .5 * np.sin(az * 27 + 3 * np.sin(az * 7)); q = np.array([.31, .275, .25]) * (1 - .40 * s(30, 70, a))[:, None]; ir = np.array([.088, .047, .023]) * (.55 + .75 * ra * s(11, 20, a) + .25 * s(20, 12, a))[:, None]; ir = ir * (1 - .72 * s(19.5, 24, a))[:, None]; q = q + (ir - q) * (1 - s(23.5, 26, a))[:, None]; q = q * s(7.5, 9.5, a)[:, None] + .002; c[k] = q * (1 - .50 * s(.10, .42, d[:, 1]))[:, None]
eoy = cKDTree(eo).query(p)[0]; c *= (1 - .66 * np.exp(-(eoy / .024) ** 2) * ~ojo * (.62 + .38 * s(-.03, .05, Y_ - OY)))[:, None]
out = im.copy(); resto = np.ones((LA, LA), bool); resto[y, x] = False; tz = trz = None
cu = lin(out); cu *= np.where(resto[..., None], np.array([1.22, 1.22, 1.25]), 1); out = sr(np.clip(cu, 0, 1)); out[y, x] = sr(np.clip(c, 0, 1)); q = distance_transform_edt(T < 0, return_distances=True, return_indices=True); cer = (T < 0) & (q[0] < 14) & resto; ocupa = np.zeros((LA, LA), bool); Tt, _ = raster(uv, f[(bl['trato'][f, 2] != 228).all(1)], LA)  # la zapatilla tiene su propia imagen: su hueco del atlas no se usa
cer &= Tt < 0; out[cer] = out[tuple(q[1])][cer]
Image.fromarray(np.round(np.clip(out, 0, 1) * 255).astype('u1')).save(SALC, quality=90, method=6); print(SALC, os.path.getsize(SALC) // 1024, 'KB')
va = np.degrees(np.arctan2(np.abs(P1[iz, 0]), P1[iz, 2] - .55)); vo_ = (np.abs(P1[iz, 0]) > .80) & (np.abs(P1[iz, 1] - 8.03) < .36) & (P1[iz, 2] > .15) & (P1[iz, 2] < 1.); bl['trato'][iz, 2] = np.where(EO[mz], bl['trato'][iz, 2], np.round(135 * s(.35, .95, NAC(va, P1[iz, 1])) * ~vo_))
ma = np.asarray(Image.open(PC.replace('piel-c', 'piel-m')).convert('RGB')).copy(); v = ma[y, x]; u_, n_ = np.unique(v[frente], axis=0, return_counts=True); print('músculo de la cara', u_, n_); q = ma.copy(); k = lisa > .5; q[y[k], x[k]] = u_[n_.argmax()]; d_ = distance_transform_edt(T < 0, return_distances=False, return_indices=True); q[cer] = q[tuple(d_)][cer]; Image.fromarray(q).save(os.path.join(os.path.dirname(SAL), 'piel-m.webp'), lossless=True)
# el relieve de pelo y cejas también se va de los mapas
for k in 'uvft':
    a = np.asarray(Image.open(PC.replace('piel-c', 'piel-' + k)).convert('RGB')).astype(float); v = a[y, x]; no = 128. if k in 'uv' else np.median(v[frente], 0); q = a.copy(); q[y, x] = v * (1 - lisa[:, None]) + no * lisa[:, None]; d_ = distance_transform_edt(T < 0, return_distances=False, return_indices=True); q[cer] = q[tuple(d_)][cer]; Image.fromarray(np.round(q).astype('u1')).save(os.path.join(os.path.dirname(SAL), f'piel-{k}.webp'), quality=92, method=6)

h = json.dumps(C, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 8); bi = len(h).to_bytes(4, 'little') + h + b''.join(bl[k].tobytes() for k in ('pos', 'peso', 'trato', 'dato', 'uv')) + f.astype('<u4' if C['ancho'] == 4 else '<u2').tobytes() + gesto; open(SAL, 'wb').write(bi); open(SAL.replace('.bin', '.sgz'), 'wb').write(gzip.compress(bi, 9, mtime=0)); print('malla', C['v'], C['t'])
