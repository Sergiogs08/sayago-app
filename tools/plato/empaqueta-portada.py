"""Vistas de la sala a webp y el camino de cada punto entre vecinas (flujo óptico) en una lámina de 4×4.
uso: empaqueta-portada.py <carpeta de .png> <salida> <v|a>"""
import sys, os, glob, numpy as np, cv2; from PIL import Image
CAR, SAL, L_ = sys.argv[1:4]; os.makedirs(SAL, exist_ok=True); FW, FH = (160, 200) if L_ == 'v' else (256, 160); MAXF = 32
fs = sorted(glob.glob(f'{CAR}/{L_}*.png'), key=lambda f: float(os.path.basename(f)[1:-4])); assert len(fs) == 13, len(fs); ims = [np.asarray(Image.open(f).convert('RGB')) for f in fs]
for i, a in enumerate(ims): Image.fromarray(a).save(f'{SAL}/{L_}{i:02d}.webp', quality=80 if i == 6 else 72, method=6)
L = np.full((FH * 4, FW * 4, 3), 128, 'u1'); dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(0); er = []
for i in range(12):
    ga, gb = (cv2.createCLAHE(4, (8, 8)).apply(cv2.cvtColor(x, cv2.COLOR_RGB2GRAY)) for x in ims[i:i + 2]); fl = (dis.calc(ga, gb, None) - dis.calc(gb, ga, None)) / 2; fl = cv2.GaussianBlur(cv2.medianBlur(fl.astype('f4'), 5), (0, 0), 2.5); er.append(np.abs(fl).max()); r = cv2.resize(fl, (FW, FH), interpolation=cv2.INTER_AREA); y, x = i // 4 * FH, i % 4 * FW; L[y:y + FH, x:x + FW, :2] = np.clip(np.round(r / MAXF * 127 + 128), 0, 255)
Image.fromarray(L).save(f'{SAL}/{L_}-camino.png', optimize=True); print('mayor paso', max(er), 'KB', sum(os.path.getsize(f'{SAL}/{k}') for k in os.listdir(SAL) if k[0] == L_) // 1024)
