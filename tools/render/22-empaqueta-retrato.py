"""Vistas del retrato a webp y el camino de cada punto entre vistas vecinas (flujo óptico) en una lámina de 5×5.
uso: 22-empaqueta-retrato.py carpeta salida"""
import sys, os, numpy as np, cv2; from PIL import Image
CAR, SAL = sys.argv[1:3]; os.makedirs(SAL, exist_ok=True); N, FW, FH, MAXF = 25, 96, 120, 24; ims = []
for i in range(N):
    im = Image.open(f'{CAR}/{(i - 12) * 2}.png').convert('RGBA'); assert im.size == (960, 1200), im.size; a = np.asarray(im).copy(); a[a[..., 3] == 0] = 0; Image.fromarray(a).save(f'{SAL}/{i:02d}.webp', quality=86, alpha_quality=92, method=6); q = a.astype(float); ims.append((q[..., :3] * q[..., 3:] / 255 + 70 * (1 - q[..., 3:] / 255)).astype('u1'))
L = np.full((FH * 5, FW * 5, 3), 128, 'u1'); dis = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); dis.setFinestScale(1); er = []
for i in range(N - 1):
    ga, gb = (cv2.cvtColor(x, cv2.COLOR_RGB2GRAY) for x in ims[i:i + 2]); fl = (dis.calc(ga, gb, None) - dis.calc(gb, ga, None)) / 2; fl = cv2.GaussianBlur(fl, (0, 0), 5); er.append(np.abs(fl).max()); r = cv2.resize(fl, (FW, FH), interpolation=cv2.INTER_AREA); y, x = i // 5 * FH, i % 5 * FW; L[y:y + FH, x:x + FW, :2] = np.clip(np.round(r / MAXF * 127 + 128), 0, 255)
Image.fromarray(L).save(f'{SAL}/camino.png', optimize=True); print('mayor paso', max(er), 'KB', sum(os.path.getsize(f'{SAL}/{k}') for k in os.listdir(SAL)) // 1024)
