"""Piel fotográfica, ojos y zapatillas sobre el maniquí de 6-maniqui.py. La malla conserva el orden de caras de MakeHuman, así que sus texturas (CC0 desde la versión 1.2) caen en su sitio.
uso: 10-piel-real.py atleta.bin carpeta_piel base.obj datos_makehuman carpeta_salida"""
import sys, json, gzip, os, numpy as np
from scipy import sparse; from scipy.spatial import cKDTree; from scipy.ndimage import distance_transform_edt, map_coordinates, gaussian_filter; from PIL import Image, ImageDraw
BIN, PIEL, OBJ, MH, SAL = sys.argv[1:6]; LA = 2048; AQ = os.path.dirname(os.path.abspath(__file__)); s = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# ——— la malla de MakeHuman, subdividida como en 4-esqueleto.py ———
V, F, FT, UV, OJ, g = [], [], [], [], [], None
for l in open(OBJ):
    if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
    elif l.startswith('vt '): UV.append([float(x) for x in l.split()[1:3]])
    elif l.startswith('g '): g = l[2:].strip()
    elif l.startswith('f ') and g in ('body', 'helper-l-eye', 'helper-r-eye'): k = [x.split('/') for x in l.split()[1:]]; F.append([int(x[0]) - 1 for x in k]); FT.append([int(x[1]) - 1 for x in k]); OJ.append(g != 'body')
V, F, FT, UV, OJ = map(np.array, (V, F, FT, UV, OJ)); us = np.unique(F); re = -np.ones(len(V), int); re[us] = np.arange(len(us))
src = open(AQ + '/4-esqueleto.py').read(); exec(src[src.index('def subdivide'):src.index('M, Q = subdivide')]); M, Q = subdivide(re[F], len(us)); Xb = M @ V[us]
c = UV[FT]; m = c.mean(1); h = [(c[:, i] + c[:, (i + 1) % 4]) / 2 for i in range(4)]; QT = np.concatenate([np.stack([c[:, i], h[i], m, h[(i + 3) % 4]], 1) for i in range(4)]); T0 = np.r_[Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]; TT = np.r_[QT[:, [0, 1, 2]], QT[:, [0, 2, 3]]]; esojo = np.tile(OJ, 8)
# ——— el maniquí ———
b = open(BIN, 'rb').read(); n = int.from_bytes(b[:4], 'little'); C = json.loads(b[4:4 + n]); o = 4 + n; nv = C['v']
def lee(t, k):
    global o
    a = np.frombuffer(b, t, nv * k, o).reshape(nv, k).copy(); o += a.nbytes; return a
pos, peso, trato, dato, uvq = lee('<i2', 4), lee('u1', 8), lee('u1', 4), lee('i1', 4), lee('<u2', 2); f = np.frombuffer(b, '<u4' if C['ancho'] == 4 else '<u2', C['t'] * 3, o).reshape(-1, 3).astype(int); P = pos[:, :3] * C['escala'] / 32767; uv = uvq / 65535
# ——— proporciones de persona ———
sys.path.insert(0, AQ); from natural import forma, natural
mv = np.full(nv, -1); mv[f.ravel()] = T0.ravel(); PE = np.zeros((nv, len(C['huesos'])))
for c_ in range(4): np.add.at(PE, (np.arange(nv), peso[:, c_]), peso[:, 4 + c_] / 255)
PE /= PE.sum(1, keepdims=True); ANTES = P; P = natural(P, f, PE, (M @ forma(V, MH)[us])[mv], C['huesos'])
if os.environ.get('CAMBIO'): np.savez(os.environ['CAMBIO'], antes=ANTES, luego=P, mv=mv); sys.exit()
ig = np.unique(np.round(P * 4000).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); fi = ig[f]; nf = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]); nn = np.stack([sum(np.bincount(fi[:, i], nf[:, e], ig.max() + 1) for i in range(3)) for e in range(3)], 1); nn /= np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12
VIEJA = dato[:, :3].copy(); dato = dato.copy(); dato[:, :3] = np.round(nn[ig] * 127).astype('i1'); print('normal, cambio medio en grados', np.degrees(np.arccos(np.clip((VIEJA / 127. * nn[ig]).sum(1), -1, 1))).mean().round(1))
src = open(AQ + '/6-maniqui.py').read(); exec(src[src.index('def raster'):src.index('T, Bc = raster')]); T, Bc = raster(uv, f, LA); yy, xx = np.nonzero(T >= 0); t_ = T[yy, xx]; b_ = Bc[yy, xx].astype(float); p_ = (P[f[t_]] * b_[..., None]).sum(1)
gris = lambda k: np.asarray(Image.open(f'{PIEL}/{k}.webp').convert('L')).astype(float) / 255
# ——— piel ———
sk = np.asarray(Image.open(MH + '/skins/textures/young_lightskinned_male_diffuse2.png').convert('RGB')).astype(float) / 255; w = (TT[t_] * b_[..., None]).sum(1); H = sk.shape[0]; q = np.stack([(1 - w[:, 1]) * H - .5, w[:, 0] * H - .5]); col = np.stack([map_coordinates(sk[..., e], q, order=1, mode='nearest') for e in range(3)], 1)
lin = lambda x: np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4); sr = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.clip(x, 0, None) ** (1 / 2.4) - .055)
col = lin(col); lu = col @ [.3, .59, .11]; me = np.median(col, 0); print('tono medio', me.round(3), 'luz', np.percentile(lu, [5, 50, 95]).round(3))
# cabeza de la malla, en su sitio: de aquí se saca dónde hay pelo (del horno), ojos y labios
pelo = (trato[f[t_], 2].astype(float) * b_).sum(1) / 200; ti = gris('piel-t')[yy, xx]; ojo = esojo[t_]
u = np.random.default_rng(2); man = gaussian_filter(u.standard_normal((LA, LA)), 60); man = (man / man.std())[yy, xx]
# el torso de la foto está mucho más claro que las piernas: se iguala lo grande (rejilla de 1 dm difuminada) y se conserva lo fino
def ancho(x, e=.35, sg=2.6):
    g = np.round((p_ - p_.min(0)) / e).astype(int); fo = g.max(0) + 1; k = np.ravel_multi_index(g.T, fo); n = gaussian_filter(np.bincount(k, minlength=fo.prod()).reshape(fo).astype(float), sg); q = ((p_ - p_.min(0)) / e).T
    return np.stack([map_coordinates(gaussian_filter(np.bincount(k, x[:, c], fo.prod()).reshape(fo), sg) / (n + 1e-6), q, order=1, mode='nearest') for c in range(3)], 1)
cab = p_[:, 1] > 6.9; OBJ_ = np.array([.345, .172, .104]); ba = ancho(np.where((ojo | (pelo > .2))[:, None], me, col)); fu = np.where(cab, .55, .85)[:, None]; piel = col * (OBJ_ / ba) ** fu * (OBJ_ / me) ** (1 - fu) * (1 + .03 * man[:, None])
# cejas y nacimiento del pelo: castaño muy oscuro
osc = np.where(cab & ~ojo, 1 - s(.25, .85, ti), 0) * (1 - np.clip(pelo, 0, 1)); PEL = np.array([.020, .0125, .0085]); CEJ = np.array([.060, .034, .021]); piel = piel * (1 - .74 * osc[:, None]) + CEJ * (.74 * osc[:, None]); # pelo corto de verdad: mechones finos de delante atrás, frontera deshilachada y degradado en sienes y nuca
hz = np.random.default_rng(9).standard_normal((512, 512)); hz = gaussian_filter(hz, (.8, 9)); hz /= hz.std(); an_ = np.arctan2(p_[:, 0], p_[:, 1] - 7.6); me_h = map_coordinates(hz, [(an_ * 130) % 511, (p_[:, 2] * 46) % 511], order=1, mode='wrap')
deg = .50 + .50 * s(7.75, 8.75, p_[:, 1] + .12 * me_h); pl = (s(.22, .62, pelo + .10 * me_h * (pelo > .02) * (pelo < .9)) * deg)[:, None]; PEL = np.array([.034, .0215, .0145]); piel = piel * (1 - pl) + PEL * np.exp(.42 * me_h)[:, None] * (.75 + .5 * ti[:, None]) * pl
# ojos: esclerótica, iris con anillo y pupila, medidos desde el centro de cada globo
for l in (1, -1):
    k = ojo & (p_[:, 0] * l > 0); vo = np.unique(f[esojo]); vo = vo[P[vo, 0] * l > 0]; ce = (P[vo].max(0) + P[vo].min(0)) / 2; d = p_[k] - ce; d /= np.linalg.norm(d, axis=1, keepdims=True); mira = np.array([.03 * l, -.03, 1]); mira /= np.linalg.norm(mira); an = np.degrees(np.arccos(np.clip(d @ mira, -1, 1))); az = np.arctan2(d[:, 1], d[:, 0]); ra = .5 + .5 * np.sin(az * 23 + 3 * np.sin(az * 7))
    es = np.array([.40, .345, .315]) * (1 - .45 * s(28, 70, an))[:, None] * (1 - .55 * s(.10, .42, d[:, 1]))[:, None]; ir = np.array([.085, .040, .016]) * (.55 + .9 * ra * s(10, 20, an))[:, None]; ir = ir * (1 - .75 * s(23, 27, an))[:, None]; x = es + (ir - es) * (1 - s(26, 28.5, an))[:, None]; x = x * s(9.5, 12, an)[:, None] + .002; x *= (1 - .45 * s(.12, .40, d[:, 1]))[:, None]; piel[k] = x; print('ojo', l, ce.round(2), k.sum())
# lo que hace que una piel sea piel: moteado de sangre a varias escalas, codos y rodillas algo más oscuros, sombra de barba, venas y areolas con su borde
rng = np.random.default_rng(5); mota = lambda sg: (lambda z: (z / z.std())[yy, xx])(gaussian_filter(rng.standard_normal((LA, LA)), sg)); JU = {k: np.array(v) for k, v in C['juntas'].items()}; cuerpo_ = ~ojo & (pelo < .3)
roj = .028 * mota(26) + .030 * mota(9) + .022 * mota(3.2); 
for l in 'LR':
    for h, r_, k_ in (('ant1.', .75, .16), ('pie1.', .95, .13), ('mano.', .9, .12)): roj += k_ * np.exp(-.5 * (np.linalg.norm(p_ - JU[h + l], axis=1) / r_) ** 2)
piel = np.where(cuerpo_[:, None], piel * np.exp(np.c_[roj * .35, -roj * .85, -roj * 1.0]), piel)
pec = mota(1.1) * .5 + mota(.7) * .5; piel = np.where(cuerpo_[:, None], piel * (1 + .030 * pec)[:, None], piel); lun = s(3.75, 4.3, mota(1.7)) * (cuerpo_ & ~cab); piel *= (1 - .45 * lun)[:, None]
bar = s(7.62, 7.30, p_[:, 1] + .20 * np.abs(p_[:, 0])) * s(6.92, 7.08, p_[:, 1]) * s(.25, .60, p_[:, 2]) * (cab & ~ojo); lab = s(.012, .05, piel[:, 0] - 1.0 * piel[:, 1] - .19); bar *= 1 - .9 * np.clip(lab, 0, 1); piel = piel * (1 - bar[:, None] * np.array([.17, .185, .15]) * (1 + .35 * np.clip(mota(.8), -1.5, 1.5))[:, None])
for l in (1, -1):
    z = np.flatnonzero((p_[:, 0] * l > .6) & (p_[:, 0] * l < 2.2) & (p_[:, 1] > 3.6) & (p_[:, 1] < 5.4) & (p_[:, 2] > .4)); r0 = col[z, 0] / col[z, 1] / np.median(col[z, 0] / col[z, 1]); w = np.clip(r0 - np.percentile(r0, 99.3), 0, None); ce = (p_[z] * w[:, None]).sum(0) / w.sum(); d = np.linalg.norm(p_ - ce, axis=1); print('areola', l, ce.round(2))
    ar = 1 - s(.105, .150, d + .008 * mota(4)); bt = np.exp(-.5 * (d / .034) ** 2); fo = 1 - s(.16, .34, d); base = piel[(d > .30) & (d < .5)].mean(0); piel = piel + (base - piel) * fo[:, None]; piel = piel * (1 - ar[:, None] * (1 - np.array([.60, .43, .42]))) * (1 - .22 * bt)[:, None]
im = np.zeros((LA, LA, 3)); im[yy, xx] = sr(np.clip(piel, 0, 1)); i = distance_transform_edt(T < 0, return_distances=False, return_indices=True); im = im[tuple(i)]; Image.fromarray(np.round(np.clip(im, 0, 1) * 255).astype('u1')).save(SAL + '/piel-c.webp', quality=88, method=6); print('piel-c', os.path.getsize(SAL + '/piel-c.webp') // 1024, 'KB')
# ——— zapatillas: la horma de MakeHuman, calzada por correspondencia con nuestro pie ———
ob = [l.split() for l in open(MH + '/clothes/shoes05/shoes05.obj')]; zt = np.array([[float(x) for x in l[1:3]] for l in ob if l and l[0] == 'vt']); zf = [[[int(y) - 1 for y in x.split('/')[:2]] for x in l[1:]] for l in ob if l and l[0] == 'f']; ref, esc, le = [], {}, False
for l in open(MH + '/clothes/shoes05/shoes05.mhclo'):
    a = l.split()
    if not a or a[0][0] == '#': continue
    if a[0] in ('x_scale', 'y_scale', 'z_scale'): i, j, d = int(a[1]), int(a[2]), float(a[3]); e = 'xyz'.index(a[0][0]); esc[e] = abs(V[i, e] - V[j, e]) / d
    elif a[0] == 'verts': le = True
    elif le and a[0].lstrip('-').isdigit(): ref.append([float(x) for x in a] if len(a) > 1 else [int(a[0])] * 3 + [1, 0, 0, 0, 0, 0])
    elif a[0] == 'delete_verts': le = False
ref = np.array(ref); zi = ref[:, :3].astype(int); zv = (V[zi] * ref[:, 3:6, None]).sum(1) + ref[:, 6:9] * [esc[0], esc[1], esc[2]]
real = np.zeros((len(Xb), 3)); real[T0.ravel()] = P[f.ravel()]; SU = C['suelo']; JT = {k: np.array(v) for k, v in C['juntas'].items()}; ZP = np.zeros_like(zv)
for l in (1, -1):
    k = np.flatnonzero((real[:, 0] * l > 0) & (real[:, 1] < JT['pie.L'][1] + .9)); A = np.c_[Xb[k], np.ones(len(k))]; R = np.linalg.lstsq(A, real[k], rcond=None)[0]; z = np.flatnonzero(zv[:, 0] * l > 0); q0 = np.c_[zv[z], np.ones(len(z))] @ R; res = real[k] - A @ R; d, i = cKDTree(Xb[k]).query(zv[z], 12); w = 1 / (d + .08) ** 2; ZP[z] = q0 + (res[i] * (w / w.sum(1, keepdims=True))[..., None]).sum(1) * .8; print('calce', l, 'residuo dm', np.abs(res).mean().round(3))
# algo más de horma para que el pie no asome, y suela plana
SUELA = SU - ZP[:, 1].min(); print('suela dm', round(float(SUELA), 3), 'alto', ZP[:, 1].min().round(2), ZP[:, 1].max().round(2))
for l in (1, -1):
    k = np.flatnonzero(ZP[:, 0] * l > 0); z = ZP[k, 2]; ta = z < z.min() + .9; mi = ZP[k, 1].min(); baja = ZP[k][ta, 1].min() - mi; ZP[k, 1] -= baja * (1 - s(z.min() + .8, z.min() + 1.6, z)) * (1 - s(.3, 1.2, ZP[k, 1] - mi)); print('talón baja', round(float(baja), 3))
# la pierna cede el grueso de la suela en la espinilla: así ninguna postura ni ningún aparato cambia de sitio
yR, yT = JT['pie1.L'][1], JT['pie.L'][1]; sube = lambda y: SUELA * np.clip((yR - y) / (yR - yT), 0, 1); P2 = P.copy(); P2[:, 1] += sube(P[:, 1]); ZP[:, 1] += sube(ZP[:, 1])
for k in C['juntas']:
    if k.split('.')[0] in ('pie', 'dedos'): C['juntas'][k][1] = round(float(C['juntas'][k][1] + sube(C['juntas'][k][1])), 4)
# el calcetín va siempre por fuera de la pierna, así el borde es el suyo y no el corte de la piel
ct = np.unique([a for q in zf for a, b_ in q if zt[b_, 0] > .76 and 1 - zt[b_, 1] < 1 and zt[b_, 1] < .16]); ct = ct[ZP[ct, 1] > JT['pie.L'][1] - .1]; print('calcetín', len(ct), 'puntos, de', ZP[ct, 1].min().round(2), 'a', ZP[ct, 1].max().round(2))
for l in (1, -1):
    pp = P2[(P2[:, 0] * l > 0) & (P2[:, 1] < ZP[:, 1].max() + .5) & (P2[:, 1] > JT['pie.L'][1] - .4)]; k = ct[ZP[ct, 0] * l > 0]; hi = ZP[k, 1].max(); bo = k[ZP[k, 1] > hi - .22]; ZP[bo, 1] = hi - (hi - ZP[bo, 1]) * .3
    for j in k:
        y = ZP[j, 1]; h = pp[np.abs(pp[:, 1] - y) < .2]; ce = (h.max(0) + h.min(0))[[0, 2]] / 2; q = ZP[j, [0, 2]] - ce; an = np.arctan2(q[1], q[0]); w = h[:, [0, 2]] - ce; da = np.abs((np.arctan2(w[:, 1], w[:, 0]) - an + np.pi) % (2 * np.pi) - np.pi); pe = np.exp(-.5 * (da / .16) ** 2 - .5 * ((h[:, 1] - y) / .07) ** 2)[:, None]; sg = (np.arctan2(w[:, 1], w[:, 0]) - an + np.pi) % (2 * np.pi) - np.pi; rr = np.linalg.lstsq(np.c_[np.ones(len(h)), h[:, 1] - y, sg, sg ** 2] * pe, np.hypot(*w.T) * pe[:, 0], rcond=None)[0][0] + .055; r0 = np.hypot(*q); ZP[j, [0, 2]] = ce + q / r0 * (r0 + (rr - r0) * s(JT['pie.L'][1] + .5, JT['pie.L'][1] + .85, y))
# caras en triángulos, vértice por pareja punto-textura
par, tr = {}, []
for q in zf:
    k = [par.setdefault(tuple(x), len(par)) for x in q]; tr += [[k[0], k[i], k[i + 1]] for i in range(1, len(k) - 1)]
par = np.array(list(par)); tr = np.array(tr); zp, zu = ZP[par[:, 0]], zt[par[:, 1]]
def normales(v, f): n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]); N = np.stack([sum(np.bincount(f[:, i], n[:, e], len(v)) for i in range(3)) for e in range(3)], 1); return N
Nz = normales(ZP, par[tr, 0]); Nz /= np.linalg.norm(Nz, axis=1, keepdims=True) + 1e-9
# la piel que queda dentro no se dibuja: solo asoma lo que sube por encima del calcetín
alto = zp[:, 1].max(); ar = cKDTree(P2); d, i = ar.query(zp, 6); P_ = np.zeros((len(zp), len(C['huesos'])))
for r in range(6):
    for c_ in range(4): np.add.at(P_, (np.arange(len(zp)), peso[i[:, r], c_]), peso[i[:, r], 4 + c_] / (d[:, r] + .05))
top = np.argsort(-P_, 1)[:, :4]; pq = np.take_along_axis(P_, top, 1); pq /= pq.sum(1, keepdims=True); pq = np.round(pq * 255).astype(int); pq[:, 0] += 255 - pq.sum(1)
CAL = alto - .17; dentro = P2[:, 1] < CAL; qda = ~dentro[f].all(1); print('caras del pie que se quitan', int((~qda).sum()))
f2 = np.r_[f[qda], tr + nv]; ESC = float(max(C['escala'], np.abs(zp).max())); np1 = np.c_[np.round(P2 / ESC * 32767), pos[:, 3]].astype('<i2'); np2 = np.c_[np.round(zp / ESC * 32767), np.zeros(len(zp))].astype('<i2')
# malla de entrenar a medio muslo: el dobladillo baja y cae un poco hacia fuera; solo donde manda la pierna, nunca en el brazo
trato = trato.copy(); HU = C['huesos']; pier = np.isin(np.array(HU)[peso[:, :4]], [h for h in HU if h[:3] == 'mus' or h == 'pelvis']); enp = (pier * peso[:, 4:]).sum(1) > 128; bajo = enp & (P[:, 1] < .1)
trato[bajo, 1] = np.round(128 + np.clip((P[bajo, 1] + 1.95 + .10 * np.abs(P[bajo, 0])) * 310, -124, 124)).astype('u1')
N2 = Nz[par[:, 0]]; NT = np.c_[np.full(len(zp), 255), np.zeros(len(zp)), np.full(len(zp), 228), np.zeros(len(zp))]; usa = np.unique(f2); re = np.full(nv + len(zp), -1); re[usa] = np.arange(len(usa)); f2 = re[f2]
jun = lambda a, b_, t: np.r_[a, b_].astype(t)[usa]; C.update(v=len(usa), t=len(f2), escala=ESC, ancho=4 if len(usa) > 65535 else 2); bl = [jun(np1, np2, '<i2'), jun(peso, np.c_[top, pq], 'u1'), jun(trato, NT, 'u1'), jun(dato, np.c_[np.round(N2 * 127), np.zeros(len(zp))], 'i1'), jun(uvq, np.round(np.clip(np.c_[zu[:, 0], 1 - zu[:, 1]], 0, 1) * 65535), '<u2'), f2.astype('<u4' if C['ancho'] == 4 else '<u2')]
h = json.dumps(C, separators=(',', ':')).encode(); h += b' ' * (-(len(h) + 4) % 8); bi = len(h).to_bytes(4, 'little') + h + b''.join(x.tobytes() for x in bl); open(SAL + '/atleta.bin', 'wb').write(bi); open(SAL + '/atleta.sgz', 'wb').write(gzip.compress(bi, 9, mtime=0)); print('malla', C['v'], C['t'], C['ancho'])
# ——— dibujo propio de la zapatilla: tejido negro, suela clara, cordones y calcetín ———
L = 1024; Tz, Bz = raster(np.c_[zu[:, 0], 1 - zu[:, 1]], tr, L); y, x = np.nonzero(Tz >= 0); t = Tz[y, x]; bz = Bz[y, x].astype(float); pz = (zp[tr[t]] * bz[..., None]).sum(1); nz = (N2[tr[t]] * bz[..., None]).sum(1); lado = np.sign(pz[:, 0]); al = pz[:, 1] - SU; zz = pz[:, 2]; z0, z1 = zp[:, 2].min(), zp[:, 2].max(); fz = (zz - z0) / (z1 - z0)
uu, vv = x / L, y / L; cal = (uu > .76) & (vv > .84); plant = vv < .285; plant &= nz[:, 1] < -.3
tej = .5 + .5 * np.sin(x * .9) * np.sin(y * .9 + (x // 7 % 2) * 1.6); c0 = np.array([.022, .023, .026]) * (.6 + .9 * tej)[:, None]
bor = .30 + .05 * np.cos(fz * 5.2) + .12 * s(.25, 0, fz); mid = 1 - s(-.012, .012, al - bor); bl_ = np.array([.74, .73, .70]) * (1 - .22 * (np.abs(np.modf(al * 9 + .2 * np.sin(fz * 60))[0] - .5) < .07))[:, None]; pie_ = 1 - s(.10, .13, al); cz = c0 * (1 - mid[:, None]) + bl_ * mid[:, None]; cz = cz * (1 - pie_[:, None]) + np.array([.035, .034, .034]) * pie_[:, None]
lin_ = np.exp(-((al - bor - .02) / .012) ** 2); cz *= (1 - .7 * lin_)[:, None]; rel = np.where(mid > .5, .55, .45 + .3 * (tej - .5))
cz[plant] = np.array([.05, .048, .046]) * (1 - .6 * (np.sin(fz[plant] * 95) > .55))[:, None]; cz[cal] = np.array([.70, .69, .67]) * (.82 + .18 * np.sin(x[cal] * .55))[:, None]; rel[cal] = .5 + .4 * np.sin(x[cal] * .55)
im = np.zeros((L, L, 4)); im[y, x, :3] = sr(np.clip(cz, 0, 1)); im[y, x, 3] = rel; i = distance_transform_edt(Tz < 0, return_distances=False, return_indices=True); im = im[tuple(i)]; I = Image.fromarray(np.round(np.clip(im[..., :3], 0, 1) * 255).astype('u1')); G4 = 4; J = I.resize((L * G4, L * G4), Image.LANCZOS); d = ImageDraw.Draw(J); W_ = lambda a, b_: (a * L * G4, b_ * L * G4)
# lengüeta y cordones cruzados, en el mismo hueco de la horma
d.polygon([W_(.432, .50), W_(.568, .50), W_(.535, .725), W_(.465, .725)], fill=(30, 31, 34))
for k in range(6):
    v0 = .525 + k * .034; a = .088 - k * .0065
    for g_, co in ((13, (70, 69, 66)), (9, (226, 224, 218))): d.line([W_(.5 - a, v0), W_(.5 + a, v0 + .024)], fill=co, width=int(g_ * G4 * .8)); d.line([W_(.5 + a, v0), W_(.5 - a, v0 + .024)], fill=co, width=int(g_ * G4 * .8))
    for sx in (-1, 1): X, Y = W_(.5 + sx * (a + .004), v0 + .002); d.ellipse([X - 20, Y - 20, X + 20, Y + 20], fill=(150, 150, 148))
J.resize((L, L), Image.LANCZOS).save(SAL + '/zapato.webp', quality=88, method=6); print('zapato', os.path.getsize(SAL + '/zapato.webp') // 1024, 'KB')
# ——— fronteras entre músculos: cada punto pasa a ser lo que más pesa a su alrededor, y el borde deja de ser dentado ———
m0 = np.asarray(Image.open(f'{PIEL}/piel-m.webp').convert('RGB'))[..., 0].astype(int); va = (T >= 0).astype('f4'); me_ = np.full((LA, LA), -1., 'f4'); mq = m0.copy()
for q in np.unique(m0[T >= 0]):
    g = gaussian_filter(np.where((m0 == q) & (T >= 0), 1, 0).astype('f4'), 7); k = g > me_; me_[k] = g[k]; mq[k] = q
i = distance_transform_edt(T < 0, return_distances=False, return_indices=True); mq = mq[tuple(i)]; Image.fromarray(mq.astype('u1')).convert('RGB').save(SAL + '/piel-m.webp', lossless=True, method=6); print('músculos, puntos que cambian', int(((mq != m0) & (T >= 0)).sum()), os.path.getsize(SAL + '/piel-m.webp') // 1024, 'KB')
