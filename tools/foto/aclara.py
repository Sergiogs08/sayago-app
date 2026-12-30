"""Aclara las tomas demasiado oscuras sin levantar el fondo, que tiene que fundirse con la pantalla y dejar leer el texto. Uso: python aclara.py public/foto/1 public/foto/2"""
import sys,os,glob,shutil,numpy as np; from PIL import Image
de,a=sys.argv[1:3]; os.makedirs(a,exist_ok=True); su=lambda x,p,q:(lambda t:t*t*(3-2*t))(np.clip((x-p)/(q-p),0,1))
FUERA={'cuadriceps-3','brazos-4'} # un pie de más; una mano deformada
for f in sorted(glob.glob(de+'/*-832.webp')):
    n=os.path.basename(f)[:-9]
    if n in FUERA: continue
    x=np.asarray(Image.open(f).convert('RGB')).astype('f4'); h,w=x.shape[:2]; l=x@np.array([.3,.59,.11],'f4'); p=float(np.percentile(l[:int(h*.62)],97)); g=float(np.clip((150/max(p,1))-1,0,.75))*.9
    if n=='cuadriceps-1': # la pierna de atrás acababa cortada en seco: se pierde en la sombra antes de llegar
        y=np.arange(h)[:,None]/h; X=np.arange(w)[None]/w; x=11+(x-11)*(1-su(y,.50,.70)*su(X,.60,.66))[...,None]*(1-su(y,.62,.80))[...,None]
    elif g<.12:
        for q in glob.glob(f'{de}/{n}-*'): shutil.copy(q,a)
        continue
    if g>=.12: x*=(1+g*(su(l,13,40)*(1-su(l,110,235))+.75*su(l,14.5,22)*(1-su(l,45,95))))[...,None]
    im=Image.fromarray(np.clip(x,0,255).round().astype('u1')); m=im.resize((480,round(480*h/w)),Image.LANCZOS)
    for k,i in((832,im),(480,m)): i.save(f'{a}/{n}-{k}.webp',quality=76,method=6); i.save(f'{a}/{n}-{k}.avif',quality=50,speed=5)
    print(n,round(p),round(g,2))
