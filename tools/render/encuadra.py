"""Mide cada músculo en la piel: altura, tamaño y desde qué ángulo se ve más. uso: encuadra.py piel.npz partes.ts"""
import sys, re, numpy as np
D=np.load(sys.argv[1]); v,f,ide=D['v'],D['f'],D['id'].astype(int); PA=[str(x) for x in D['pa']]
de=dict(re.findall(r"(\w+): p\('[^']*', '(\w+)'",open(sys.argv[2]).read()))
a,b,c=v[f[:,0]],v[f[:,1]],v[f[:,2]]; n=np.cross(b-a,c-a)/2; m=(a+b+c)/3; fi=np.median(ide[f],axis=1).astype(int)
gs=np.arange(32)*11.25; r=np.radians(gs)
for M in dict.fromkeys(de.values()):
    ks=[i+1 for i,p in enumerate(PA) if de.get(p)==M]; q=np.isin(fi,ks)
    if not q.any(): print(M,'-'); continue
    ar=np.linalg.norm(n[q],axis=1); z=np.repeat(m[q][:,2],1); o=np.argsort(z); w=np.cumsum(ar[o])/ar.sum(); lo,me,hi=[z[o][np.searchsorted(w,x)] for x in (.03,.5,.97)]
    # cámara a la derecha del modelo al girar: se prueban los dos sentidos con la dirección de vista
    d=np.c_[np.sin(r),-np.cos(r),r*0]; vis=np.maximum(0,n[q]@d.T).sum(0); vis/=vis.max(); vis2=np.maximum(0,n[q]@(d*[-1,1,1]).T).sum(0)
    print(f"{M:20s} z {lo:.2f} {me:.2f} {hi:.2f}  mejor {gs[vis.argmax()]:.0f}  >.93: {[int(g) for g in gs[vis>.93]]}")
